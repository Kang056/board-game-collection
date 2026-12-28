/**
 * BGG 官方資料非破壞性同步腳本（scripts/sync-bgg.mjs）
 *
 * 使用方式：
 *   npm run sync:bgg                   # 更新 BGG 統計、分類、機制、設計師與美術（僅缺圖時補下載）
 *   npm run sync:bgg -- --force-images # 同時強制重新下載 BGG 代表封面圖
 *   npm run sync:bgg -- --dry-run      # 僅試跑並輸出比對報告，不寫回檔案
 *
 * 若有 BGG XML API2 Bearer Token，可透過環境變數 BGG_API_TOKEN 傳入；
 * 若無 Token 或 XML API 回傳 401，會自動降級嘗試讀取公開頁面預載資料（GEEK.geekitemPreload）。
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const GAMES_JSON_PATH = path.join(ROOT_DIR, 'src', 'data', 'games.json');
const COVERS_DIR = path.join(ROOT_DIR, 'public', 'img', 'covers');

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has('--dry-run');
const FORCE_IMAGES = args.has('--force-images');
const BGG_TOKEN = process.env.BGG_API_TOKEN ?? '';

/** 單次請求延遲（毫秒），遵守 BGG 節流禮儀 */
const REQUEST_DELAY_MS = 1200;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getTodayTaipei() {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

/**
 * 以重試與節流機制發送 HTTP GET 請求
 */
async function fetchWithRetry(url, headers = {}, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent':
            'BoardGameCollectionSync/2.0 (+https://github.com/Kang056/board-game-collection)',
          Accept: 'application/xml, text/html, application/json;q=0.9,*/*;q=0.8',
          ...headers,
        },
      });
      if (response.status === 202 || response.status === 429) {
        await sleep(REQUEST_DELAY_MS * attempt * 2);
        continue;
      }
      return response;
    } catch (error) {
      if (attempt === retries) {
        throw error;
      }
      await sleep(REQUEST_DELAY_MS * attempt);
    }
  }
  throw new Error(`無法完成請求：${url}`);
}

/**
 * 解析 XML API2 單筆 <item> 片段（零外部依賴輕量解析）
 */
function parseXmlItem(xmlBlock) {
  const attr = (tag, name) => {
    const regex = new RegExp(`<${tag}[^>]*\\s${name}="([^"]*)"`, 'i');
    return regex.exec(xmlBlock)?.[1] ?? null;
  };
  const decodeXml = (str) =>
    str
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/&#39;/g, "'");

  const collectLinks = (type) => {
    const regex = new RegExp(`<link\\s+type="${type}"[^>]*value="([^"]+)"`, 'g');
    const results = [];
    let match = regex.exec(xmlBlock);
    while (match !== null) {
      if (match[1]) {
        results.push(decodeXml(match[1]));
      }
      match = regex.exec(xmlBlock);
    }
    return results;
  };

  const imageMatch = /<image>([^<]+)<\/image>/i.exec(xmlBlock);
  const average = Number(attr('average', 'value'));
  const bayesaverage = Number(attr('bayesaverage', 'value'));
  const usersrated = Number(attr('usersrated', 'value'));
  const numcomments = Number(attr('numcomments', 'value'));
  const averageweight = Number(attr('averageweight', 'value'));
  const numweights = Number(attr('numweights', 'value'));

  const rankRegex = /<rank\s+[^>]*friendlyname="([^"]+)"[^>]*value="([^"]+)"/g;
  const ranks = [];
  let rankMatch = rankRegex.exec(xmlBlock);
  while (rankMatch !== null) {
    const friendly = rankMatch[1] ?? '';
    const val = rankMatch[2] ?? '';
    const nameMap = {
      'Board Game Rank': 'Overall',
      'Strategy Game Rank': 'Strategy',
      'Thematic Rank': 'Thematic',
      'Family Game Rank': 'Family',
      'Party Game Rank': 'Party',
      "Children's Game Rank": "Children's",
      'Abstract Game Rank': 'Abstracts',
      'Customizable Rank': 'Customizable',
    };
    const mappedName = nameMap[friendly] ?? friendly.replace(/\s*Game Rank$|\s*Rank$/i, '');
    const numericRank = Number(val);
    ranks.push({
      name: mappedName,
      rank: Number.isFinite(numericRank) && numericRank > 0 ? numericRank : null,
    });
    rankMatch = rankRegex.exec(xmlBlock);
  }

  return {
    rating: Number.isFinite(average) && average > 0 ? Number(average.toFixed(3)) : null,
    geek:
      Number.isFinite(bayesaverage) && bayesaverage > 0 ? Number(bayesaverage.toFixed(5)) : null,
    rated: Number.isFinite(usersrated) && usersrated > 0 ? usersrated : null,
    comments: Number.isFinite(numcomments) && numcomments >= 0 ? numcomments : null,
    weight:
      Number.isFinite(averageweight) && averageweight > 0 ? Number(averageweight.toFixed(4)) : null,
    weightvotes: Number.isFinite(numweights) && numweights >= 0 ? numweights : null,
    ranks: ranks.length > 0 ? ranks : null,
    designer: collectLinks('boardgamedesigner'),
    artist: collectLinks('boardgameartist'),
    publishers: collectLinks('boardgamepublisher'),
    categories: collectLinks('boardgamecategory'),
    mechanismsEn: collectLinks('boardgamemechanic'),
    imageUrl: imageMatch?.[1] ? decodeXml(imageMatch[1]) : null,
  };
}

/**
 * 嘗試透過 XML API2 批次取得（每批最多 20 款）
 */
async function fetchBatchFromXmlApi(ids) {
  const url = `https://boardgamegeek.com/xmlapi2/thing?id=${ids.join(',')}&stats=1`;
  const headers = BGG_TOKEN ? { Authorization: `Bearer ${BGG_TOKEN}` } : {};
  const response = await fetchWithRetry(url, headers);
  if (!response.ok) {
    return { ok: false, status: response.status, items: new Map() };
  }
  const xmlText = await response.text();
  const items = new Map();
  const itemRegex = /<item\s+type="[^"]+"\s+id="(\d+)">([\s\S]*?)<\/item>/g;
  let match = itemRegex.exec(xmlText);
  while (match !== null) {
    const id = Number(match[1]);
    const body = match[2] ?? '';
    items.set(id, parseXmlItem(body));
    match = itemRegex.exec(xmlText);
  }
  return { ok: true, status: response.status, items };
}

/**
 * 備援：從單款 BGG 公開頁面擷取 GEEK.geekitemPreload JSON
 */
async function fetchSingleFromWebPage(bggUrl) {
  const response = await fetchWithRetry(bggUrl);
  if (!response.ok) {
    return null;
  }
  const html = await response.text();
  const preloadMatch = /GEEK\.geekitemPreload\s*=\s*(\{[\s\S]*?\});\s*\n/.exec(html);
  if (!preloadMatch?.[1]) {
    return null;
  }
  const data = JSON.parse(preloadMatch[1]);
  const item = data?.item;
  if (!item) {
    return null;
  }
  const stats = item.stats ?? {};
  const links = item.links ?? {};
  const rankInfo = Array.isArray(item.rankinfo) ? item.rankinfo : [];

  const ranks = rankInfo
    .map((r) => ({
      name:
        r.veryshortprettyname === 'Overall'
          ? 'Overall'
          : (r.veryshortprettyname ?? r.shortprettyname ?? ''),
      rank: Number(r.rank) > 0 ? Number(r.rank) : null,
    }))
    .filter((r) => r.name);

  return {
    rating: Number(stats.average) > 0 ? Number(Number(stats.average).toFixed(3)) : null,
    geek: Number(stats.baverage) > 0 ? Number(Number(stats.baverage).toFixed(5)) : null,
    rated: Number(stats.usersrated) > 0 ? Number(stats.usersrated) : null,
    comments: Number(stats.numcomments) >= 0 ? Number(stats.numcomments) : null,
    weight: Number(stats.avgweight) > 0 ? Number(Number(stats.avgweight).toFixed(4)) : null,
    weightvotes: Number(stats.numweights) >= 0 ? Number(stats.numweights) : null,
    ranks: ranks.length > 0 ? ranks : null,
    designer: (links.boardgamedesigner ?? []).map((x) => x.name).filter(Boolean),
    artist: (links.boardgameartist ?? []).map((x) => x.name).filter(Boolean),
    publishers: (links.boardgamepublisher ?? []).map((x) => x.name).filter(Boolean),
    categories: (links.boardgamecategory ?? []).map((x) => x.name).filter(Boolean),
    mechanismsEn: (links.boardgamemechanic ?? []).map((x) => x.name).filter(Boolean),
    imageUrl: item.images?.original ?? item.imageurl ?? null,
  };
}

/**
 * 依 AGENTS.md §5 欄位合併契約，僅更新允許自動更新之 BGG 欄位
 */
function mergeAllowedBggFields(game, bggData, snapshotDate) {
  const next = { ...game };
  if (bggData.rating != null) next.rating = bggData.rating;
  if (bggData.geek != null) next.geek = bggData.geek;
  if (bggData.rated != null) next.rated = bggData.rated;
  if (bggData.comments != null) next.comments = bggData.comments;
  if (bggData.weight != null) next.weight = bggData.weight;
  if (bggData.weightvotes != null) next.weightvotes = bggData.weightvotes;
  // 若有 rankSource（特別版借用一般版排名），保留既有排名結構
  if (bggData.ranks && bggData.ranks.length > 0 && !game.rankSource) {
    next.ranks = bggData.ranks;
  }
  if (bggData.designer && bggData.designer.length > 0) {
    next.designer = bggData.designer;
  }
  if (bggData.artist && bggData.artist.length > 0) {
    next.artist = bggData.artist;
  }
  if (bggData.categories && bggData.categories.length > 0) {
    next.categories = bggData.categories;
  }
  if (bggData.mechanismsEn && bggData.mechanismsEn.length > 0) {
    const existingMap = new Map((game.mechanisms ?? []).map((m) => [m.en, m.zh]));
    next.mechanisms = bggData.mechanismsEn.map((en) => ({
      en,
      zh: existingMap.get(en) ?? en,
    }));
  }
  next.bggSnapshotDate = snapshotDate;
  return next;
}

async function ensureCoverImage(game, imageUrl) {
  if (!imageUrl) return false;
  const currentPath = path.join(ROOT_DIR, 'public', game.image);
  let exists = false;
  try {
    await fs.access(currentPath);
    exists = true;
  } catch {
    exists = false;
  }
  if (exists && !FORCE_IMAGES) {
    return false;
  }
  if (DRY_RUN) {
    return true;
  }
  const response = await fetchWithRetry(imageUrl);
  if (!response.ok) return false;
  const contentType = response.headers.get('content-type') ?? 'image/jpeg';
  const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
  const filename = `bgg-${game.id}.${ext}`;
  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.mkdir(COVERS_DIR, { recursive: true });
  await fs.writeFile(path.join(COVERS_DIR, filename), buffer);
  game.image = `img/covers/${filename}`;
  return true;
}

async function main() {
  const raw = await fs.readFile(GAMES_JSON_PATH, 'utf8');
  const games = JSON.parse(raw);
  const snapshotDate = getTodayTaipei();
  console.log(
    `[sync:bgg] 載入 ${games.length} 款桌遊（dryRun=${DRY_RUN}, forceImages=${FORCE_IMAGES}）`,
  );

  const batchSize = 20;
  const fetchedMap = new Map();
  let xmlApiBlocked = false;

  for (let i = 0; i < games.length; i += batchSize) {
    const batch = games.slice(i, i + batchSize);
    const ids = batch.map((g) => g.id).filter(Boolean);
    const res = await fetchBatchFromXmlApi(ids);
    if (!res.ok) {
      console.warn(`[sync:bgg] XML API2 回傳 HTTP ${res.status}，將切換至公開頁面預載備援模式。`);
      xmlApiBlocked = true;
      break;
    }
    for (const [id, data] of res.items.entries()) {
      fetchedMap.set(id, data);
    }
    console.log(`[sync:bgg] XML API2 批次 ${i + 1}–${i + batch.length} 取得 ${res.items.size} 筆`);
    await sleep(REQUEST_DELAY_MS);
  }

  if (xmlApiBlocked) {
    let consecutiveFail = 0;
    for (const game of games) {
      if (!game.url) continue;
      try {
        const parsed = await fetchSingleFromWebPage(game.url);
        if (parsed) {
          fetchedMap.set(game.id, parsed);
          consecutiveFail = 0;
          console.log(
            `[sync:bgg] 公開頁面更新 #${game.id} ${game.cn}（artist: ${parsed.artist.length}）`,
          );
        } else {
          consecutiveFail++;
        }
      } catch (err) {
        consecutiveFail++;
        console.warn(`[sync:bgg] #${game.id} 擷取失敗：${err.message}`);
      }
      if (consecutiveFail >= 3) {
        console.warn('[sync:bgg] 連續 3 次遭遠端阻擋或無法連線，保留既有已核實資料並中止抓取。');
        break;
      }
      await sleep(REQUEST_DELAY_MS);
    }
  }

  let updatedCount = 0;
  let imageUpdatedCount = 0;
  const nextGames = [];

  for (const game of games) {
    const bggData = fetchedMap.get(game.id);
    if (!bggData) {
      nextGames.push(game);
      continue;
    }
    const merged = mergeAllowedBggFields(game, bggData, snapshotDate);
    if (await ensureCoverImage(merged, bggData.imageUrl)) {
      imageUpdatedCount++;
    }
    nextGames.push(merged);
    updatedCount++;
  }

  if (!DRY_RUN && updatedCount > 0) {
    await fs.writeFile(GAMES_JSON_PATH, `${JSON.stringify(nextGames, null, 2)}\n`, 'utf8');
  }

  console.log(
    `[sync:bgg] 完成：更新 ${updatedCount}/${games.length} 款資料，補下載/更新封面 ${imageUpdatedCount} 張。`,
  );
}

main().catch((err) => {
  console.error('[sync:bgg] 執行發生錯誤：', err);
  process.exitCode = 1;
});
