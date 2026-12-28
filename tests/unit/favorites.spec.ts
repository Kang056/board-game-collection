import { describe, expect, it } from 'vitest';
import { BOARD_GAMES } from '@/data/games';
import {
  filterFavoriteGames,
  parseFavoriteIds,
  serializeFavoriteIds,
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
});
