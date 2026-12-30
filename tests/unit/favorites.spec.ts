import { describe, expect, it } from 'vitest';
import { BOARD_GAMES } from '@/data/games';
import {
  buildFavoritesExportFilename,
  buildFavoritesExportPayload,
  filterFavoriteGames,
  mergeFavoritesOverwrite,
  parseFavoriteIds,
  parseImportedFavoritesJson,
  serializeFavoriteIds,
  serializeFavoritesExport,
  toggleFavoriteId,
} from '@/utils/favorites';

describe('桌遊收藏清單純函式引擎（favorites）', () => {
  it('能安全解析收藏 ID JSON 並過濾無效值、重複項與未知館藏', () => {
    const validIds = new Set(BOARD_GAMES.map((game) => game.id));

    expect(parseFavoriteIds(null, validIds)).toEqual([]);
    expect(parseFavoriteIds('', validIds)).toEqual([]);
    expect(parseFavoriteIds('not-json', validIds)).toEqual([]);
    expect(parseFavoriteIds('{"id": 110327}', validIds)).toEqual([]);

    const raw = JSON.stringify([110327, 285774, 110327, -5, 0, '285774', 99999999, 1.5]);
    expect(parseFavoriteIds(raw, validIds)).toEqual([110327, 285774]);
  });

  it('toggleFavoriteId 為不可變操作，能正確新增與取消收藏', () => {
    const initial: readonly number[] = [110327];
    const added = toggleFavoriteId(initial, 285774);
    expect(added).toEqual([110327, 285774]);
    expect(initial).toEqual([110327]);

    const removed = toggleFavoriteId(added, 110327);
    expect(removed).toEqual([285774]);
    expect(serializeFavoriteIds(removed)).toBe('[285774]');
  });

  it('filterFavoriteGames 能精準過濾出已收藏的桌遊', () => {
    expect(filterFavoriteGames(BOARD_GAMES, new Set())).toEqual([]);

    const favorites = filterFavoriteGames(BOARD_GAMES, new Set([110327, 285774]));
    expect(favorites.length).toBe(2);
    expect(favorites.map((g) => g.id).sort((a, b) => a - b)).toEqual([110327, 285774]);
  });

  it('收藏清單 JSON 匯出與匯入：支援標準格式與純陣列、非法防呆、遇到相同項目直接覆蓋去重', () => {
    const validIds = new Set(BOARD_GAMES.map((game) => game.id));
    const sampleGames = filterFavoriteGames(BOARD_GAMES, new Set([110327, 285774]));
    const fixedDate = new Date(2026, 11, 30, 17, 45, 0);

    expect(buildFavoritesExportFilename(fixedDate)).toBe('收藏清單-2026-12-30.json');

    const payload = buildFavoritesExportPayload(sampleGames, '2026-12-30T09:45:00.000Z');
    expect(payload.version).toBe(1);
    expect(payload.type).toBe('favorites-list');
    expect(payload.gameIds.length).toBe(2);
    expect(payload.games.length).toBe(2);

    const rawJson = serializeFavoritesExport(payload);
    const parsedStandard = parseImportedFavoritesJson(rawJson, validIds);
    expect(parsedStandard.ok).toBe(true);
    if (parsedStandard.ok) {
      expect([...parsedStandard.gameIds].sort((a, b) => a - b)).toEqual([110327, 285774]);
    }

    // 相容純 ID 陣列
    const parsedArray = parseImportedFavoritesJson(
      JSON.stringify([285774, 99999999, 285774]),
      validIds,
    );
    expect(parsedArray).toEqual({ ok: true, gameIds: [285774] });

    // 非法 JSON 與錯誤格式防呆
    expect(parseImportedFavoritesJson('{broken', validIds).ok).toBe(false);
    expect(
      parseImportedFavoritesJson(
        JSON.stringify({ version: 1, type: 'second-hand-list', gameIds: [285774] }),
        validIds,
      ).ok,
    ).toBe(false);

    // 遇到相同項目直接覆蓋去重並統計新增／覆蓋筆數
    const merged = mergeFavoritesOverwrite([110327, 463441], [110327, 285774]);
    expect(merged.mergedIds).toEqual([110327, 463441, 285774]);
    expect(merged.overwrittenCount).toBe(1);
    expect(merged.addedCount).toBe(1);
  });
});
