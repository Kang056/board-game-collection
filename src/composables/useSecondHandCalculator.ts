import { computed, getCurrentInstance, onBeforeUnmount, onMounted, readonly, ref } from 'vue';
import { BOARD_GAMES } from '@/data/games';
import type { BoardGame } from '@/types/game';
import {
  ALL_GAMES_LIST_ID,
  type SecondHandBundle,
  type SecondHandPersistedState,
  type SecondHandPricingConfig,
} from '@/types/secondHand';
import {
  applyGameBundleMembership,
  buildSecondHandExportFilename,
  buildSecondHandListExportPayload,
  calculateBundleSuggestedPrice,
  createEmptySecondHandState,
  createSecondHandBundle,
  getPricingConfigForGame,
  parseImportedSecondHandList,
  parseSecondHandState,
  resetBundleSellingPriceToSuggested,
  resolveBundleSellingPrice,
  resolveUniqueImportedBundleName,
  SECOND_HAND_STORAGE_KEY,
  serializeSecondHandListExport,
  serializeSecondHandState,
  updateBundleSellingPrice,
  updateGameConfigInState,
  validateBundleName,
} from '@/utils/secondHand';

/** 二手開價計算機畫面單列展示項目 */
interface SecondHandDisplayedGame {
  /** 桌遊完整唯讀資料 */
  readonly game: BoardGame;
  /** 於目前作用中清單之獨立二手定價設定 */
  readonly config: SecondHandPricingConfig;
}

/** 建立二手組合清單動作之結果型別 */
type CreateBundleResult =
  | { readonly ok: true; readonly bundle: SecondHandBundle }
  | { readonly ok: false; readonly error: string };

/** 匯入二手清單 JSON 動作之結果型別 */
type ImportBundleResult =
  | { readonly ok: true; readonly bundle: SecondHandBundle; readonly renamed: boolean }
  | { readonly ok: false; readonly error: string };

/** 匯出目前顯示二手清單 JSON 之結果型別 */
interface ExportActiveListResult {
  /** 建議下載檔名 */
  readonly filename: string;
  /** 格式化後之 JSON 字串 */
  readonly content: string;
  /** 匯出清單名稱 */
  readonly listName: string;
}

/** 依館藏流水序號升冪排列之桌遊基準清單 */
const SORTED_BOARD_GAMES: readonly BoardGame[] = [...BOARD_GAMES].sort((a, b) => a.index - b.index);

/** 館藏合法 BGG ID 集合（反序列化與寫入防呆使用） */
const VALID_GAME_IDS: ReadonlySet<number> = new Set(SORTED_BOARD_GAMES.map((game) => game.id));

/** BGG ID 快速查找映射表 */
const GAMES_BY_ID: ReadonlyMap<number, BoardGame> = new Map(
  SORTED_BOARD_GAMES.map((game) => [game.id, game]),
);

/** 產生二手組合清單唯一識別 ID */
function generateBundleId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `bundle-${crypto.randomUUID()}`;
  }
  return `bundle-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** 自瀏覽器 localStorage 安全讀取並解析二手開價計算機狀態 */
function readStoredSecondHandState(): SecondHandPersistedState {
  if (typeof window === 'undefined') {
    return createEmptySecondHandState();
  }
  try {
    return parseSecondHandState(
      window.localStorage.getItem(SECOND_HAND_STORAGE_KEY),
      VALID_GAME_IDS,
    );
  } catch {
    return createEmptySecondHandState();
  }
}

/** 將二手開價計算機狀態安全寫入 localStorage（隱私模式或滿載時靜默降級） */
function writeStoredSecondHandState(nextState: SecondHandPersistedState): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(SECOND_HAND_STORAGE_KEY, serializeSecondHandState(nextState));
  } catch {
    // 瀏覽器隱私模式或儲存配額不足時靜默降級為記憶體狀態
  }
}

/** 全站單例響應式狀態 */
const secondHandState = ref<SecondHandPersistedState>(readStoredSecondHandState());

/** 套用新狀態並同步持久化至 localStorage */
function commitState(nextState: SecondHandPersistedState): void {
  secondHandState.value = nextState;
  writeStoredSecondHandState(nextState);
}

/**
 * Layer 2：二手開價計算機全站單例狀態管理 Composable
 * 提供單款獨立定價、自訂二手組合清單管理、localStorage 持久化與跨分頁同步能力。
 */
export function useSecondHandCalculator() {
  /** 已建立之所有二手組合清單 */
  const bundles = computed<readonly SecondHandBundle[]>(() => secondHandState.value.bundles);

  /** 目前作用中清單識別 ID */
  const activeListId = computed<string>(() => secondHandState.value.activeListId);

  /** 目前作用中之自訂二手組合清單；處於「所有桌遊」時為 null */
  const activeBundle = computed<SecondHandBundle | null>(() => {
    const currentId = secondHandState.value.activeListId;
    if (currentId === ALL_GAMES_LIST_ID) {
      return null;
    }
    return secondHandState.value.bundles.find((bundle) => bundle.id === currentId) ?? null;
  });

  /** 目前作用中清單要顯示的桌遊清單與獨立定價（依館藏 index 升冪排列） */
  const displayedGames = computed<readonly SecondHandDisplayedGame[]>(() => {
    const bundle = activeBundle.value;
    if (!bundle) {
      return SORTED_BOARD_GAMES.map((game) => ({
        game,
        config: getPricingConfigForGame(secondHandState.value.allGamesConfigs, game),
      }));
    }

    const entries: SecondHandDisplayedGame[] = [];
    for (const item of bundle.items) {
      const game = GAMES_BY_ID.get(item.gameId);
      if (!game) {
        continue;
      }
      entries.push({
        game,
        config: {
          discountPercent: item.discountPercent,
          secondHandPrice: item.secondHandPrice,
        },
      });
    }
    return entries.sort((a, b) => a.game.index - b.game.index);
  });

  /** 取得指定桌遊於目前作用中清單內的已確認（或預設）定價設定 */
  const getGamePricingInActiveList = (game: BoardGame): SecondHandPricingConfig => {
    const bundle = activeBundle.value;
    if (bundle) {
      const matched = bundle.items.find((item) => item.gameId === game.id);
      if (matched) {
        return {
          discountPercent: matched.discountPercent,
          secondHandPrice: matched.secondHandPrice,
        };
      }
    }
    return getPricingConfigForGame(secondHandState.value.allGamesConfigs, game);
  };

  /** 取得指定桌遊目前已加入之所有二手組合清單 ID 清單 */
  const getBundleIdsForGame = (gameId: number): readonly string[] =>
    secondHandState.value.bundles
      .filter((bundle) => bundle.items.some((item) => item.gameId === gameId))
      .map((bundle) => bundle.id);

  /** 切換目前作用中之檢視清單並持久化 */
  const setActiveListId = (listId: string): void => {
    const isValidTarget =
      listId === ALL_GAMES_LIST_ID ||
      secondHandState.value.bundles.some((bundle) => bundle.id === listId);
    const resolvedId = isValidTarget ? listId : ALL_GAMES_LIST_ID;
    if (resolvedId === secondHandState.value.activeListId) {
      return;
    }
    commitState({
      ...secondHandState.value,
      activeListId: resolvedId,
    });
  };

  /** 確認並儲存指定桌遊於目前作用中清單的二手定價設定 */
  const confirmGamePricing = (gameId: number, config: SecondHandPricingConfig): void => {
    if (!VALID_GAME_IDS.has(gameId)) {
      return;
    }
    const nextState = updateGameConfigInState({
      state: secondHandState.value,
      listId: secondHandState.value.activeListId,
      gameId,
      config,
    });
    commitState(nextState);
  };

  /** 建立新的二手組合清單（帶入驗證與各款初始定價複本） */
  const createBundle = (params: {
    readonly name: string;
    readonly gameIds: readonly number[];
  }): CreateBundleResult => {
    const validationError = validateBundleName(params.name, secondHandState.value.bundles);
    if (validationError !== null) {
      return { ok: false, error: validationError };
    }

    const validSelectedIds = params.gameIds.filter((id) => VALID_GAME_IDS.has(id));
    const newBundle = createSecondHandBundle({
      id: generateBundleId(),
      name: params.name,
      gameIds: validSelectedIds,
      gamesById: GAMES_BY_ID,
      allGamesConfigs: secondHandState.value.allGamesConfigs,
      createdAt: new Date().toISOString(),
    });

    commitState({
      ...secondHandState.value,
      bundles: [...secondHandState.value.bundles, newBundle],
    });

    return { ok: true, bundle: newBundle };
  };

  /** 套用單款桌遊於各二手組合清單的勾選歸屬變更 */
  const applyGameBundles = (params: {
    readonly gameId: number;
    readonly selectedBundleIds: ReadonlySet<string>;
    readonly draftConfig: SecondHandPricingConfig;
  }): void => {
    if (!VALID_GAME_IDS.has(params.gameId)) {
      return;
    }
    const nextBundles = applyGameBundleMembership({
      bundles: secondHandState.value.bundles,
      gameId: params.gameId,
      selectedBundleIds: params.selectedBundleIds,
      draftConfig: params.draftConfig,
    });
    commitState({
      ...secondHandState.value,
      bundles: nextBundles,
    });
  };

  /** 手動設定指定二手組合清單的對外售價 */
  const setBundleSellingPrice = (bundleId: string, price: number): void => {
    const nextBundles = updateBundleSellingPrice({
      bundles: secondHandState.value.bundles,
      bundleId,
      sellingPrice: price,
    });
    commitState({
      ...secondHandState.value,
      bundles: nextBundles,
    });
  };

  /** 將指定二手組合清單的對外售價重設為與建議售價自動同步 */
  const resetBundleSellingPrice = (bundleId: string): void => {
    const nextBundles = resetBundleSellingPriceToSuggested({
      bundles: secondHandState.value.bundles,
      bundleId,
    });
    commitState({
      ...secondHandState.value,
      bundles: nextBundles,
    });
  };

  /** 匯出目前顯示中之二手清單資料（支援自訂二手組合清單與預設「所有桌遊」清單） */
  const exportActiveListJson = (now: Date = new Date()): ExportActiveListResult => {
    const bundle = activeBundle.value;
    if (bundle) {
      const payload = buildSecondHandListExportPayload({
        name: bundle.name,
        items: bundle.items,
        sellingPrice: resolveBundleSellingPrice(bundle),
        isSellingPriceCustom: bundle.isSellingPriceCustom,
        exportedAt: now.toISOString(),
      });
      return {
        filename: buildSecondHandExportFilename(bundle.name, now),
        content: serializeSecondHandListExport(payload),
        listName: bundle.name,
      };
    }

    const allItems = SORTED_BOARD_GAMES.map((game) => {
      const config = getPricingConfigForGame(secondHandState.value.allGamesConfigs, game);
      return {
        gameId: game.id,
        discountPercent: config.discountPercent,
        secondHandPrice: config.secondHandPrice,
      };
    });
    const suggestedPrice = calculateBundleSuggestedPrice(allItems);
    const payload = buildSecondHandListExportPayload({
      name: '所有桌遊',
      items: allItems,
      sellingPrice: suggestedPrice,
      isSellingPriceCustom: false,
      exportedAt: now.toISOString(),
    });
    return {
      filename: buildSecondHandExportFilename('所有桌遊', now),
      content: serializeSecondHandListExport(payload),
      listName: '所有桌遊',
    };
  };

  /** 自 JSON 字串匯入二手清單（同名時自動於名稱後添加 - yyyy-MM-dd HH:mm:ss 區別並切換顯示） */
  const importBundleFromJson = (rawJson: string, now: Date = new Date()): ImportBundleResult => {
    const parsed = parseImportedSecondHandList(rawJson, VALID_GAME_IDS);
    if (!parsed.ok) {
      return parsed;
    }

    const resolvedName = resolveUniqueImportedBundleName(
      parsed.name,
      secondHandState.value.bundles,
      now,
    );
    const newBundle: SecondHandBundle = {
      id: generateBundleId(),
      name: resolvedName,
      items: parsed.items,
      sellingPrice: parsed.sellingPrice,
      isSellingPriceCustom: parsed.isSellingPriceCustom,
      createdAt: now.toISOString(),
    };

    commitState({
      ...secondHandState.value,
      activeListId: newBundle.id,
      bundles: [...secondHandState.value.bundles, newBundle],
    });

    return {
      ok: true,
      bundle: newBundle,
      renamed: resolvedName !== parsed.name,
    };
  };

  /** 監聽其他瀏覽器分頁的 localStorage 變更以即時同步狀態 */
  const handleStorageSync = (event: StorageEvent): void => {
    if (event.key === null) {
      secondHandState.value = createEmptySecondHandState();
      return;
    }
    if (event.key !== SECOND_HAND_STORAGE_KEY) {
      return;
    }
    secondHandState.value = parseSecondHandState(event.newValue, VALID_GAME_IDS);
  };

  if (getCurrentInstance()) {
    onMounted(() => {
      if (typeof window === 'undefined') {
        return;
      }
      secondHandState.value = readStoredSecondHandState();
      window.addEventListener('storage', handleStorageSync);
    });

    onBeforeUnmount(() => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorageSync);
      }
    });
  }

  return {
    games: SORTED_BOARD_GAMES,
    gamesById: GAMES_BY_ID,
    state: readonly(secondHandState),
    bundles,
    activeListId,
    activeBundle,
    displayedGames,
    getGamePricingInActiveList,
    getBundleIdsForGame,
    setActiveListId,
    confirmGamePricing,
    createBundle,
    applyGameBundles,
    setBundleSellingPrice,
    resetBundleSellingPrice,
    exportActiveListJson,
    importBundleFromJson,
  };
}
