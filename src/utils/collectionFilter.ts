import type { BoardGame, FilterState, SortKey, WeightBucket } from '@/types/game';
import { getOverallRank } from './formatters';

/**
 * 預設排序鍵（年份新至舊）
 */
export const DEFAULT_SORT_KEY: SortKey = 'year';

/**
 * 建立預設篩選狀態
 */
export function createDefaultFilterState(): FilterState {
  return {
    query: '',
    type: '',
    players: null,
    weight: '',
    sort: DEFAULT_SORT_KEY,
    view: 'cards',
  };
}

/**
 * 從桌遊清單提取所有不重複中文類型並依繁體中文排序
 */
export function extractAvailableTypes(games: readonly BoardGame[]): string[] {
  const unique = new Set<string>();
  for (const game of games) {
    for (const typeLabel of game.types) {
      unique.add(typeLabel);
    }
  }
  return [...unique].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
}

/**
 * 判斷遊戲重量是否落在指定篩選區間
 */
export function matchesWeightBucket(weight: number, bucket: WeightBucket): boolean {
  if (bucket === '') {
    return true;
  }
  if (bucket === '1') {
    return weight > 0 && weight < 2;
  }
  if (bucket === '2') {
    return weight >= 2 && weight < 3;
  }
  return weight >= 3;
}

/**
 * 判斷遊戲是否符合關鍵字搜尋（涵蓋中英名稱、類型、機制、分類、設計師、出版社、介紹與備註）
 */
export function matchesSearchQuery(game: BoardGame, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) {
    return true;
  }

  const searchableText = [
    game.cn,
    game.en,
    game.intro,
    game.note,
    ...game.types,
    ...game.categories,
    ...game.designer,
    ...game.publishers,
    ...game.mechanisms.flatMap((m) => [m.zh, m.en]),
    ...(game.bundleParts ?? []).flatMap((p) => [p.name, p.en ?? '', p.content ?? '']),
  ]
    .join(' ')
    .toLowerCase();

  return searchableText.includes(query);
}

/**
 * 依指定排序鍵進行純函式排序（不變更原陣列）
 */
export function sortBoardGames(games: readonly BoardGame[], sortKey: SortKey): BoardGame[] {
  const copy = [...games];
  const comparators: Record<SortKey, (a: BoardGame, b: BoardGame) => number> = {
    index: (a, b) => a.index - b.index,
    rating: (a, b) => b.rating - a.rating || a.index - b.index,
    rank: (a, b) => {
      const rankA = getOverallRank(a) || 999_999;
      const rankB = getOverallRank(b) || 999_999;
      return rankA - rankB || a.index - b.index;
    },
    weight: (a, b) => b.weight - a.weight || a.index - b.index,
    time: (a, b) => a.maxtime - b.maxtime || a.mintime - b.mintime || a.index - b.index,
    year: (a, b) => b.year - a.year || a.index - b.index,
  };
  return copy.sort(comparators[sortKey]);
}

/**
 * 執行多條件篩選與排序
 */
export function filterAndSortGames(
  games: readonly BoardGame[],
  state: Readonly<FilterState>,
): BoardGame[] {
  const filtered = games.filter((game) => {
    if (!matchesSearchQuery(game, state.query)) {
      return false;
    }
    if (state.type && !game.types.includes(state.type)) {
      return false;
    }
    if (
      state.players !== null &&
      (state.players < game.minplayers || state.players > game.maxplayers)
    ) {
      return false;
    }
    if (!matchesWeightBucket(game.weight, state.weight)) {
      return false;
    }
    return true;
  });

  return sortBoardGames(filtered, state.sort);
}
