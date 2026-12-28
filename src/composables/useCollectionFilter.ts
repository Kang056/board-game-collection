import { computed, reactive, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { BOARD_GAMES, COLLECTION_LAST_UPDATED } from '@/data/games';
import type { BoardGame, FilterState, SortKey, ViewMode, WeightBucket } from '@/types/game';
import {
  createDefaultFilterState,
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
  return VALID_SORTS.includes(raw as SortKey) ? (raw as SortKey) : 'index';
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

/**
 * Layer 2：收藏總覽篩選、排序與 URL Query 雙向同步 Composable
 */
export function useCollectionFilter() {
  const route = useRoute();
  const router = useRouter();

  const filters = reactive<FilterState>(createDefaultFilterState());

  const syncFromRoute = () => {
    filters.query = getSingleQuery(route.query.q);
    filters.type = getSingleQuery(route.query.type);
    filters.players = parsePlayers(getSingleQuery(route.query.players));
    filters.weight = parseWeight(getSingleQuery(route.query.weight));
    filters.sort = parseSort(getSingleQuery(route.query.sort));
    filters.view = parseView(getSingleQuery(route.query.view));
  };

  syncFromRoute();

  watch(
    () => route.query,
    () => {
      syncFromRoute();
    },
  );

  const pushQueryToRoute = () => {
    const nextQuery: Record<string, string> = {};
    if (filters.query.trim()) nextQuery.q = filters.query.trim();
    if (filters.type) nextQuery.type = filters.type;
    if (filters.players !== null) nextQuery.players = String(filters.players);
    if (filters.weight) nextQuery.weight = filters.weight;
    if (filters.sort !== 'index') nextQuery.sort = filters.sort;
    if (filters.view !== 'cards') nextQuery.view = filters.view;

    const guideParam = getSingleQuery(route.query.guide);
    if (guideParam) {
      nextQuery.guide = guideParam;
    }

    const currentSerialized = JSON.stringify(route.query);
    const nextSerialized = JSON.stringify(nextQuery);
    if (currentSerialized !== nextSerialized) {
      void router.replace({ query: nextQuery });
    }
  };

  watch(
    () => ({ ...filters }),
    () => {
      pushQueryToRoute();
    },
    { deep: true },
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
