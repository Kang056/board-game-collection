import { describe, expect, it } from 'vitest';
import { BOARD_GAMES } from '@/data/games';
import {
  createDefaultFilterState,
  extractAvailableTypes,
  filterAndSortGames,
  matchesWeightBucket,
  sortBoardGames,
} from '@/utils/collectionFilter';
import { getOverallRank } from '@/utils/formatters';

describe('收藏篩選與排序核心行為（collection-filter）', () => {
  it('支援中英文名稱、機制與擴充名稱模糊搜尋', () => {
    const base = createDefaultFilterState();

    const byChinese = filterAndSortGames(BOARD_GAMES, { ...base, query: '漫威' });
    expect(byChinese.some((g) => g.id === 285774)).toBe(true);

    const byEnglish = filterAndSortGames(BOARD_GAMES, { ...base, query: 'marvel champions' });
    expect(byEnglish.some((g) => g.id === 285774)).toBe(true);

    const byExpansion = filterAndSortGames(BOARD_GAMES, { ...base, query: '金剛狼' });
    expect(byExpansion.some((g) => g.id === 285774)).toBe(true);
  });

  it('支援類型、人數與重量區間多條件交集篩選', () => {
    const base = createDefaultFilterState();
    const types = extractAvailableTypes(BOARD_GAMES);
    expect(types.length).toBeGreaterThan(5);

    const filtered = filterAndSortGames(BOARD_GAMES, {
      ...base,
      type: '合作',
      players: 2,
      weight: '2',
    });

    expect(filtered.length).toBeGreaterThan(0);
    for (const game of filtered) {
      expect(game.types).toContain('合作');
      expect(game.minplayers).toBeLessThanOrEqual(2);
      expect(game.maxplayers).toBeGreaterThanOrEqual(2);
      expect(game.weight).toBeGreaterThanOrEqual(2);
      expect(game.weight).toBeLessThan(3);
    }
  });

  it('重量區間邊界條件判定精準（<2、2–3、≥3）', () => {
    expect(matchesWeightBucket(1.99, '1')).toBe(true);
    expect(matchesWeightBucket(2.0, '1')).toBe(false);
    expect(matchesWeightBucket(2.0, '2')).toBe(true);
    expect(matchesWeightBucket(2.99, '2')).toBe(true);
    expect(matchesWeightBucket(3.0, '2')).toBe(false);
    expect(matchesWeightBucket(3.0, '3')).toBe(true);
  });

  it('六種排序規則行為正確且不變更原始陣列順序', () => {
    const originalFirstId = BOARD_GAMES[0]?.id;

    const byRating = sortBoardGames(BOARD_GAMES, 'rating');
    expect((byRating[0]?.rating ?? 0) >= (byRating[1]?.rating ?? 0)).toBe(true);

    const byWeight = sortBoardGames(BOARD_GAMES, 'weight');
    expect((byWeight[0]?.weight ?? 0) >= (byWeight[1]?.weight ?? 0)).toBe(true);

    const byYear = sortBoardGames(BOARD_GAMES, 'year');
    expect((byYear[0]?.year ?? 0) >= (byYear[1]?.year ?? 0)).toBe(true);

    const byTime = sortBoardGames(BOARD_GAMES, 'time');
    expect((byTime[0]?.maxtime ?? 999) <= (byTime[byTime.length - 1]?.maxtime ?? 0)).toBe(true);

    const byRank = sortBoardGames(BOARD_GAMES, 'rank');
    const firstRank = byRank[0] ? getOverallRank(byRank[0]) : 0;
    expect(firstRank).toBeGreaterThan(0);
    expect(firstRank).toBeLessThan(100);

    // 確認未污染原陣列
    expect(BOARD_GAMES[0]?.id).toBe(originalFirstId);
  });
});
