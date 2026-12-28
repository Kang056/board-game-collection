import type { BoardGame } from '@/types/game';
import { formatPlayerPoll, getOverallRank } from './formatters';

/**
 * 51 欄標準 CSV 標頭（完全對齊原版 index.html 匯出規格）
 */
export const CSV_HEADERS: readonly string[] = [
  '中文名稱',
  '英文名稱',
  '發售價台幣計入額',
  '發售價顯示',
  '發售價狀態',
  '擴充與項目明細',
  '購入價台幣計入額',
  '購入價顯示',
  '購入價來源',
  '計價備註',
  '價格參考來源',
  'BGG ID',
  '出版年',
  '最少人數',
  '最多人數',
  '社群最佳人數',
  '社群推薦人數',
  '人數投票數',
  '最短分鐘',
  '最長分鐘',
  '年齡',
  '平均評分',
  'Geek Rating',
  '總排名',
  '子類排名',
  '評分人數',
  '重量',
  '重量投票數',
  '評論數',
  '遊戲類型',
  'BGG Type',
  'BGG Category',
  '遊戲機制中文',
  '遊戲機制英文',
  '特色介紹',
  '設計師',
  '美術',
  '所有出版社',
  '版次備註',
  'BGG網址',
  '圖片頁',
  '額外來源',
  'BGG查詢日期',
  '最後更新日期',
  'BGG說明書檔案區',
  '官方規則來源',
  '規則核對狀態',
  '指南設置',
  '指南行動流程',
  '指南勝利方向',
  '指南版次提醒',
];

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * 產生含 UTF-8 BOM 之完整 CSV 字串（純函式，易於單元測試）
 */
export function buildCollectionCsv(games: readonly BoardGame[], lastUpdated: string): string {
  const rows = games.map((g) => [
    g.cn,
    g.en,
    g.releasePriceTWD,
    g.releasePriceText,
    g.priceStatus,
    (g.bundleParts ?? [])
      .map(
        (p) =>
          `[${p.kind}] ${p.name}（發售:${p.releasePriceTWD === null ? '套組' : p.releasePriceTWD}/購入:${p.purchasePriceTWD === null ? '套組' : p.purchasePriceTWD}）${p.content ?? ''}`,
      )
      .join('；'),
    g.purchasePriceTWD,
    g.purchasePriceText,
    g.purchasePriceStatus,
    g.priceNote,
    g.priceSource,
    g.id,
    g.year,
    g.minplayers,
    g.maxplayers,
    formatPlayerPoll(g.best),
    formatPlayerPoll(g.recommended),
    g.playervotes,
    g.mintime,
    g.maxtime,
    g.age,
    g.rating,
    g.geek ?? '',
    getOverallRank(g) || '無有效排名',
    g.ranks
      .filter((x) => x.name !== 'Overall')
      .map((x) => `${x.name}:${x.rank ?? '無有效排名'}`)
      .join('；'),
    g.rated,
    g.weight,
    g.weightvotes,
    g.comments,
    g.types.join('；'),
    g.bggtypes.join('；'),
    g.categories.join('；'),
    g.mechanisms.map((m) => m.zh).join('；'),
    g.mechanisms.map((m) => m.en).join('；'),
    g.intro,
    g.designer.join('；'),
    g.artist.join('；'),
    g.publishers.join('；'),
    g.note,
    g.url,
    g.imagepage,
    g.additional.map((x) => x.url).join('；'),
    g.bggSnapshotDate,
    lastUpdated,
    g.rulesFilesURL,
    g.rulesLinks.map((x) => x.url).join('；'),
    g.rulesStatus,
    g.guide.setup,
    g.guide.flow.join(' → '),
    g.guide.goal,
    g.guide.edition,
  ]);

  const lines = [CSV_HEADERS, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  return `\uFEFF${lines.join('\r\n')}`;
}

/**
 * 觸發瀏覽器下載 CSV 檔案
 */
export function downloadCollectionCsv(
  games: readonly BoardGame[],
  lastUpdated: string,
  filename = 'Boardgame-Collection-Overview.csv',
): void {
  const csv = buildCollectionCsv(games, lastUpdated);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
