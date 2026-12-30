import type { BoardGame } from '@/types/game';

/** 收藏清單 JSON 匯出／匯入檔案契約（Schema v1） */
interface FavoritesExportPayload {
  /** 匯出格式版本號 */
  readonly version: 1;
  /** 檔案類型識別碼 */
  readonly type: 'favorites-list';
  /** 匯出時間（ISO 8601 字串） */
  readonly exportedAt: string;
  /** 已收藏桌遊之 BGG ID 清單 */
  readonly gameIds: readonly number[];
  /** 可讀參考摘要（便於人類檢視備份內容） */
  readonly games: readonly {
    readonly id: number;
    readonly cn: string;
    readonly en: string;
  }[];
}

/** 解析匯入收藏清單 JSON 之結果型別 */
type ParseImportedFavoritesResult =
  | { readonly ok: true; readonly gameIds: readonly number[] }
  | { readonly ok: false; readonly error: string };

/** 合併匯入收藏清單（同 ID 直接覆蓋去重）之結果型別 */
interface MergeFavoritesResult {
  /** 合併覆蓋後之唯一 BGG ID 清單 */
  readonly mergedIds: number[];
  /** 本次新增之收藏筆數 */
  readonly addedCount: number;
  /** 本次遇到相同項目直接覆蓋之筆數 */
  readonly overwrittenCount: number;
}

/** 驗證並過濾 BGG ID 陣列（去重、排除非正整數與不存在於館藏的 ID） */
function sanitizeFavoriteIdArray(
  rawItems: readonly unknown[],
  validIds?: ReadonlySet<number>,
): number[] {
  const seen = new Set<number>();
  const result: number[] = [];
  for (const item of rawItems) {
    if (typeof item !== 'number' || !Number.isInteger(item) || item <= 0) {
      continue;
    }
    if (validIds && !validIds.has(item)) {
      continue;
    }
    if (!seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

/**
 * 解析儲存於本機的收藏桌遊 BGG ID 清單
 * 自動過濾非正整數、重複值與不存在於館藏清單的 ID
 */
export function parseFavoriteIds(raw: string | null, validIds?: ReadonlySet<number>): number[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return sanitizeFavoriteIdArray(parsed, validIds);
  } catch {
    return [];
  }
}

/**
 * 將收藏桌遊 ID 清單序列化為 JSON 字串
 */
export function serializeFavoriteIds(ids: readonly number[]): string {
  return JSON.stringify(ids);
}

/**
 * 切換單一桌遊的收藏狀態（純函式，不變更原陣列）
 */
export function toggleFavoriteId(ids: readonly number[], gameId: number): number[] {
  if (ids.includes(gameId)) {
    return ids.filter((id) => id !== gameId);
  }
  return [...ids, gameId];
}

/**
 * 依收藏 ID 集合過濾出已收藏的桌遊清單
 */
export function filterFavoriteGames(
  games: readonly BoardGame[],
  favoriteIdSet: ReadonlySet<number>,
): BoardGame[] {
  if (favoriteIdSet.size === 0) {
    return [];
  }
  return games.filter((game) => favoriteIdSet.has(game.id));
}

/**
 * 建立收藏清單 JSON 匯出結構（Schema v1）
 */
export function buildFavoritesExportPayload(
  favoriteGames: readonly BoardGame[],
  exportedAt: string = new Date().toISOString(),
): FavoritesExportPayload {
  return {
    version: 1,
    type: 'favorites-list',
    exportedAt,
    gameIds: favoriteGames.map((game) => game.id),
    games: favoriteGames.map((game) => ({
      id: game.id,
      cn: game.cn,
      en: game.en,
    })),
  };
}

/**
 * 將收藏清單匯出結構序列化為易讀 JSON 字串
 */
export function serializeFavoritesExport(payload: FavoritesExportPayload): string {
  return JSON.stringify(payload, null, 2);
}

/**
 * 產生收藏清單 JSON 匯出檔名
 */
export function buildFavoritesExportFilename(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `收藏清單-${year}-${month}-${day}.json`;
}

/** 型別守衛：確認未知值為非陣列之一般物件 */
function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 解析匯入之收藏清單 JSON（支援標準 Schema v1 物件與純 BGG ID 陣列）
 */
export function parseImportedFavoritesJson(
  rawJson: string,
  validIds: ReadonlySet<number>,
): ParseImportedFavoritesResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'JSON 格式無效，請確認檔案內容是否正確。' };
  }

  if (Array.isArray(parsed)) {
    return { ok: true, gameIds: sanitizeFavoriteIdArray(parsed, validIds) };
  }

  if (!isPlainRecord(parsed)) {
    return { ok: false, error: '匯入檔案結構錯誤，預期為收藏清單 JSON。' };
  }

  const rawType = parsed['type'];
  if (rawType !== undefined && rawType !== 'favorites-list') {
    return { ok: false, error: '此檔案不是有效的收藏清單匯出格式。' };
  }

  const rawGameIds = parsed['gameIds'];
  if (!Array.isArray(rawGameIds)) {
    return { ok: false, error: '匯入檔案缺少有效的收藏清單欄位（gameIds）。' };
  }

  return {
    ok: true,
    gameIds: sanitizeFavoriteIdArray(rawGameIds, validIds),
  };
}

/**
 * 合併匯入收藏 ID：遇到已存在的相同桌遊直接覆蓋去重，其餘新項目追加加入
 */
export function mergeFavoritesOverwrite(
  existingIds: readonly number[],
  importedIds: readonly number[],
): MergeFavoritesResult {
  const existingSet = new Set(existingIds);
  const mergedSet = new Set(existingIds);
  let addedCount = 0;
  let overwrittenCount = 0;

  for (const id of importedIds) {
    if (existingSet.has(id)) {
      overwrittenCount += 1;
    } else {
      mergedSet.add(id);
      addedCount += 1;
    }
  }

  return {
    mergedIds: [...mergedSet],
    addedCount,
    overwrittenCount,
  };
}
