import { computed, reactive, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { BOARD_GAMES, COLLECTION_LAST_UPDATED } from '@/data/games';
import type { BoardGame, FilterState, SortKey, ViewMode, WeightBucket } from '@/types/game';
import {
  createDefaultFilterState,
  DEFAULT_SORT_KEY,
  extractAvailableTypes,
  filterAndSortGames,
} from '@/utils/collectionFilter';
import { computeCollectionSummary } from '@/utils/collectionStats';

const VALID_SORTS: readonly SortKey[] = ['index', 'rating', 'rank', 'weight', 'time', 'year'];
const VALID_WEIGHTS: readonly WeightBucket[] = ['', '1', '2', '3'];
const VALID_VIEWS: readonly ViewMode[] = ['cards', 'table'];

function getSingleQuery(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === 'string') {
    return value[0];
  }
  return '';
}

function parseSort(raw: string): SortKey {
  return VALID_SORTS.includes(raw as SortKey) ? (raw as SortKey) : DEFAULT_SORT_KEY;
}

function parseWeight(raw: string): WeightBucket {
  return VALID_WEIGHTS.includes(raw as WeightBucket) ? (raw as WeightBucket) : '';
}

function parseView(raw: string): ViewMode {
  return VALID_VIEWS.includes(raw as ViewMode) ? (raw as ViewMode) : 'cards';
}

function parsePlayers(raw: string): number | null {
  if (!raw) {
    return null;
  }
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 13 ? parsed : null;
}

function normalizeRouteQuery(query: Record<string, unknown>): Record<string, string> {
  const normalized: Record<string, string> = {};
  for (const [key, rawValue] of Object.entries(query)) {
    const value = getSingleQuery(rawValue);
    if (value) {
      normalized[key] = value;
    }
  }
  return normalized;
}

function areQueriesEqual(
  a: Readonly<Record<string, string>>,
  b: Readonly<Record<string, string>>,
): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) {
    return false;
  }
  return keysA.every((key) => a[key] === b[key]);
}

/**
 * Layer 2：收藏總覽篩選、排序與 URL Query 雙向同步 Composable
 */
export function useCollectionFilter() {
  const route = useRoute();
  const router = useRouter();

  const filters = reactive<FilterState>(createDefaultFilterState());
  let isSyncingFromRoute = false;
  let lastPushedQuery: Record<string, string> | null = null;

  const syncFromRoute = () => {
    isSyncingFromRoute = true;
    try {
      const routeQ = getSingleQuery(route.query.q);
      // 避免使用者輸入詞彙尾端空白時被 .trim() 後的 URL Query 吃掉
      if (filters.query.trim() !== routeQ) {
        filters.query = routeQ;
      }
      filters.type = getSingleQuery(route.query.type);
      filters.players = parsePlayers(getSingleQuery(route.query.players));
      filters.weight = parseWeight(getSingleQuery(route.query.weight));
      filters.sort = parseSort(getSingleQuery(route.query.sort));
      filters.view = parseView(getSingleQuery(route.query.view));
    } finally {
      isSyncingFromRoute = false;
    }
  };

  syncFromRoute();

  watch(
    () => route.query,
    (nextRouteQuery) => {
      const normalized = normalizeRouteQuery(nextRouteQuery);
      // 若為本 Composable 剛剛推送至網址的 Query，不反向回寫，避免快速操作競態
      if (lastPushedQuery && areQueriesEqual(normalized, lastPushedQuery)) {
        lastPushedQuery = null;
        return;
      }
      lastPushedQuery = null;
      syncFromRoute();
    },
  );

  const pushQueryToRoute = () => {
    if (isSyncingFromRoute) {
      return;
    }

    const nextQuery: Record<string, string> = {};
    const trimmedQuery = filters.query.trim();
    if (trimmedQuery) nextQuery.q = trimmedQuery;
    if (filters.type) nextQuery.type = filters.type;
    if (filters.players !== null) nextQuery.players = String(filters.players);
    if (filters.weight) nextQuery.weight = filters.weight;
    if (filters.sort !== DEFAULT_SORT_KEY) nextQuery.sort = filters.sort;
    if (filters.view !== 'cards') nextQuery.view = filters.view;

    const guideParam = getSingleQuery(route.query.guide);
    if (guideParam) {
      nextQuery.guide = guideParam;
    }

    const currentQuery = normalizeRouteQuery(route.query);
    if (!areQueriesEqual(currentQuery, nextQuery)) {
      lastPushedQuery = nextQuery;
      void router.replace({ query: nextQuery });
    }
  };

  watch(
    () => [
      filters.query,
      filters.type,
      filters.players,
      filters.weight,
      filters.sort,
      filters.view,
    ],
    () => {
      pushQueryToRoute();
    },
  );

  const allGames = computed<readonly BoardGame[]>(() => BOARD_GAMES);
  const availableTypes = computed<readonly string[]>(() => extractAvailableTypes(BOARD_GAMES));
  const summary = computed(() => computeCollectionSummary(BOARD_GAMES));
  const filteredGames = computed<readonly BoardGame[]>(() =>
    filterAndSortGames(BOARD_GAMES, filters),
  );

  const activeGuideGame = computed<BoardGame | null>(() => {
    const rawGuide = getSingleQuery(route.query.guide);
    if (!rawGuide) {
      return null;
    }
    const idx = Number(rawGuide);
    if (!Number.isInteger(idx)) {
      return null;
    }
    return BOARD_GAMES.find((g) => g.index === idx) ?? null;
  });

  const openGuide = (gameIndex: number) => {
    void router.replace({
      query: {
        ...route.query,
        guide: String(gameIndex),
      },
    });
  };

  const closeGuide = () => {
    const nextQuery = { ...route.query };
    delete nextQuery.guide;
    void router.replace({ query: nextQuery });
  };

  const resetFilters = () => {
    const defaults = createDefaultFilterState();
    filters.query = defaults.query;
    filters.type = defaults.type;
    filters.players = defaults.players;
    filters.weight = defaults.weight;
    filters.sort = defaults.sort;
  };

  return {
    allGames,
    availableTypes,
    summary,
    filters,
    filteredGames,
    activeGuideGame,
    lastUpdated: COLLECTION_LAST_UPDATED,
    openGuide,
    closeGuide,
    resetFilters,
  };
}
