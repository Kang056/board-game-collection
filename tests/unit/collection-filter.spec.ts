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
  it('預設排序為年份新至舊，並支援中英文名稱、機制與擴充名稱模糊搜尋', () => {
    const base = createDefaultFilterState();
    expect(base.sort).toBe('year');

    const defaultSorted = filterAndSortGames(BOARD_GAMES, base);
    for (let i = 1; i < defaultSorted.length; i += 1) {
      expect((defaultSorted[i - 1]?.year ?? 0) >= (defaultSorted[i]?.year ?? 0)).toBe(true);
    }

    const byChinese = filterAndSortGames(BOARD_GAMES, { ...base, query: '漫威' });
    expect(byChinese.some((g) => g.id === 285774)).toBe(true);

    const byEnglish = filterAndSortGames(BOARD_GAMES, { ...base, query: 'marvel champions' });
    expect(byEnglish.some((g) => g.id === 285774)).toBe(true);

    const byExpansion = filterAndSortGames(BOARD_GAMES, { ...base, query: '金剛狼' });
    expect(byExpansion.some((g) => g.id === 285774)).toBe(true);

    const byWaterdeepExpansion = filterAndSortGames(BOARD_GAMES, {
      ...base,
      query: '骷髏港惡棍',
    });
    expect(byWaterdeepExpansion.some((g) => g.id === 110327 && g.cn === '深水城領主')).toBe(true);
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

  it('六種排序規則全序列單調性正確（含無排名置底）且不變更原始陣列順序', () => {
    const originalFirstId = BOARD_GAMES[0]?.id;

    const byIndex = sortBoardGames(BOARD_GAMES, 'index');
    for (let i = 1; i < byIndex.length; i += 1) {
      expect((byIndex[i - 1]?.index ?? 0) < (byIndex[i]?.index ?? 0)).toBe(true);
    }

    const byRating = sortBoardGames(BOARD_GAMES, 'rating');
    for (let i = 1; i < byRating.length; i += 1) {
      expect((byRating[i - 1]?.rating ?? 0) >= (byRating[i]?.rating ?? 0)).toBe(true);
    }

    const byWeight = sortBoardGames(BOARD_GAMES, 'weight');
    for (let i = 1; i < byWeight.length; i += 1) {
      expect((byWeight[i - 1]?.weight ?? 0) >= (byWeight[i]?.weight ?? 0)).toBe(true);
    }

    const byYear = sortBoardGames(BOARD_GAMES, 'year');
    for (let i = 1; i < byYear.length; i += 1) {
      expect((byYear[i - 1]?.year ?? 0) >= (byYear[i]?.year ?? 0)).toBe(true);
    }

    const byTime = sortBoardGames(BOARD_GAMES, 'time');
    for (let i = 1; i < byTime.length; i += 1) {
      expect((byTime[i - 1]?.maxtime ?? 0) <= (byTime[i]?.maxtime ?? 0)).toBe(true);
    }

    const byRank = sortBoardGames(BOARD_GAMES, 'rank');
    const firstByRank = byRank[0];
    expect(firstByRank?.cn).toBe('沙丘－起義');
    expect(firstByRank ? getOverallRank(firstByRank) : 0).toBe(4);
    for (let i = 1; i < byRank.length; i += 1) {
      const prev = byRank[i - 1];
      const curr = byRank[i];
      const prevRank = prev ? getOverallRank(prev) || 999_999 : 999_999;
      const currRank = curr ? getOverallRank(curr) || 999_999 : 999_999;
      expect(prevRank).toBeLessThanOrEqual(currRank);
    }
    // 無有效總排名（炸彈競技場）必置於最末
    expect(byRank[byRank.length - 1]?.cn).toBe('炸彈競技場');

    // 確認未污染原陣列
    expect(BOARD_GAMES[0]?.id).toBe(originalFirstId);
  });
});
