import type { BoardGame } from '@/types/game';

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
    const seen = new Set<number>();
    const result: number[] = [];
    for (const item of parsed) {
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
