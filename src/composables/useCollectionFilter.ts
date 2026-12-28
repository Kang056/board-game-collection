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

/** 合法排序鍵白名單（用於防禦異常網址 Query 參數） */
const VALID_SORTS: readonly SortKey[] = ['index', 'rating', 'rank', 'weight', 'time', 'year'];
/** 合法重量區間白名單 */
const VALID_WEIGHTS: readonly WeightBucket[] = ['', '1', '2', '3'];
/** 合法檢視模式白名單 */
const VALID_VIEWS: readonly ViewMode[] = ['cards', 'table'];

/** 從 Vue Router query 欄位中安全提取單一字串值 */
function getSingleQuery(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === 'string') {
    return value[0];
  }
  return '';
}

/** 將網址 sort 參數安全解析為合法 SortKey，非法時退回預設年份排序 */
function parseSort(raw: string): SortKey {
  return VALID_SORTS.includes(raw as SortKey) ? (raw as SortKey) : DEFAULT_SORT_KEY;
}

/** 將網址 weight 參數安全解析為合法重量區間 */
function parseWeight(raw: string): WeightBucket {
  return VALID_WEIGHTS.includes(raw as WeightBucket) ? (raw as WeightBucket) : '';
}

/** 將網址 view 參數安全解析為合法檢視模式 */
function parseView(raw: string): ViewMode {
  return VALID_VIEWS.includes(raw as ViewMode) ? (raw as ViewMode) : 'cards';
}

/** 將網址 players 參數解析為 1–13 的有效整數人數，非法時回傳 null */
function parsePlayers(raw: string): number | null {
  if (!raw) {
    return null;
  }
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 13 ? parsed : null;
}

/** 將路由 query 物件正規化為非空字串鍵值表，便於比對是否有實質異動 */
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

/** 淺層比對兩個正規化 Query 物件是否完全相等 */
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
 * - 支援分享目前篩選網址與直接開啟指定桌遊之繁中玩法指南彈窗（?guide=index）
 * - 內建防循環回寫鎖（isSyncingFromRoute / lastPushedQuery）避免快速操作競態
 */
export function useCollectionFilter() {
  const route = useRoute();
  const router = useRouter();

  /** 響應式篩選與檢視狀態 */
  const filters = reactive<FilterState>(createDefaultFilterState());
  let isSyncingFromRoute = false;
  let lastPushedQuery: Record<string, string> | null = null;

  /** 由目前網址 Query 參數同步寫入本地響應式 filters */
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

  /** 將目前非預設值之篩選狀態序列化並以 router.replace 寫回網址 Query */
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

  /** 全館原始桌遊清單（唯讀） */
  const allGames = computed<readonly BoardGame[]>(() => BOARD_GAMES);
  /** 不重複且依繁體中文排序的遊戲類型下拉選項 */
  const availableTypes = computed<readonly string[]>(() => extractAvailableTypes(BOARD_GAMES));
  /** 全館核心統計摘要 */
  const summary = computed(() => computeCollectionSummary(BOARD_GAMES));
  /** 經多條件交集篩選與排序後的顯示清單 */
  const filteredGames = computed<readonly BoardGame[]>(() =>
    filterAndSortGames(BOARD_GAMES, filters),
  );

  /** 目前透過 URL Query ?guide= 開啟中的繁中玩法指南目標桌遊 */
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

  /** 透過網址參數開啟指定序號桌遊的繁中玩法指南彈窗 */
  const openGuide = (gameIndex: number) => {
    void router.replace({
      query: {
        ...route.query,
        guide: String(gameIndex),
      },
    });
  };

  /** 移除網址 guide 參數以關閉繁中玩法指南彈窗 */
  const closeGuide = () => {
    const nextQuery = { ...route.query };
    delete nextQuery.guide;
    void router.replace({ query: nextQuery });
  };

  /** 將所有篩選與排序條件重設為預設值（保留目前檢視模式） */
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
