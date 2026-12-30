import type { BoardGame } from '@/types/game';
import {
  ALL_GAMES_LIST_ID,
  DEFAULT_SECOND_HAND_DISCOUNT,
  type ApplyGameBundleMembershipParams,
  type CreateSecondHandBundleParams,
  type ParseImportedSecondHandListResult,
  type ResetBundleSellingPriceParams,
  type ResolvedBasePrice,
  type SecondHandBundle,
  type SecondHandBundleItem,
  type SecondHandListExportPayload,
  type SecondHandPersistedState,
  type SecondHandPricingConfig,
  type UpdateBundleSellingPriceParams,
  type UpdateGameConfigParams,
} from '@/types/secondHand';

/**
 * Layer 1：二手開價計算機純函式引擎
 * 嚴禁依賴 src/data/、Vue 響應式 API 或直接讀寫 localStorage / DOM。
 */

/** localStorage 持久化儲存鍵值（Schema v1） */
export const SECOND_HAND_STORAGE_KEY = 'tree-of-life-library:second-hand:v1' as const;

/** 判斷數值是否為有效正數金額 */
function isValidPositivePrice(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/** 判斷數值是否為有效非負有限數 */
function isValidNonNegativeFinite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

/** 判斷數值是否為有效非負整數 */
function isValidNonNegativeInteger(value: unknown): value is number {
  return (
    typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value) && value >= 0
  );
}

/** 型別守衛：確認未知值為非陣列之一般物件 */
function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 解析單款桌遊的二手計算基準原價
 * 優先採用官方發售價；若無發售價或標記 releasePriceFallback 為真（以購入價代用），則優先改用購入價。
 */
export function resolveSecondHandBasePrice(game: BoardGame): ResolvedBasePrice {
  if (isValidPositivePrice(game.releasePriceTWD) && !game.releasePriceFallback) {
    return {
      amount: Math.round(game.releasePriceTWD),
      source: 'release',
    };
  }
  if (isValidPositivePrice(game.purchasePriceTWD)) {
    return {
      amount: Math.round(game.purchasePriceTWD),
      source: 'purchase',
    };
  }
  if (isValidPositivePrice(game.releasePriceTWD)) {
    return {
      amount: Math.round(game.releasePriceTWD),
      source: 'release',
    };
  }
  return {
    amount: 0,
    source: 'none',
  };
}

/**
 * 依原價與折扣百分比計算二手價（消除 IEEE 754 浮點尾差後無條件捨去至整數）
 */
export function calculateSecondHandPrice(basePrice: number, discountPercent: number): number {
  if (
    !Number.isFinite(basePrice) ||
    !Number.isFinite(discountPercent) ||
    basePrice <= 0 ||
    discountPercent <= 0
  ) {
    return 0;
  }
  const exactProduct = Number(((basePrice * discountPercent) / 100).toPrecision(12));
  const floored = Math.floor(exactProduct);
  return floored <= 0 ? 0 : floored;
}

/**
 * 正規化折扣百分比（非有限數或負數降級為 0，支援整數與小數）
 */
export function normalizeDiscountPercent(raw: number): number {
  if (!Number.isFinite(raw) || raw < 0) {
    return 0;
  }
  return raw === 0 ? 0 : raw;
}

/**
 * 正規化台幣價格（非有限數或負數降級為 0，無條件捨去為非負整數）
 */
export function normalizePriceTWD(raw: number): number {
  if (!Number.isFinite(raw) || raw < 0) {
    return 0;
  }
  const floored = Math.floor(raw);
  return floored === 0 ? 0 : floored;
}

/**
 * 解析輸入框中的非負數值字串（供編輯過渡態驗證；空白或非法字串回傳 null）
 */
export function parseNonNegativeInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }
  return parsed === 0 ? 0 : parsed;
}

/**
 * 建立單款桌遊的預設二手定價配置（預設 80% 折扣搭配基準價無條件捨去）
 */
export function createDefaultPricingConfig(game: BoardGame): SecondHandPricingConfig {
  const basePrice = resolveSecondHandBasePrice(game);
  return {
    discountPercent: DEFAULT_SECOND_HAND_DISCOUNT,
    secondHandPrice: calculateSecondHandPrice(basePrice.amount, DEFAULT_SECOND_HAND_DISCOUNT),
  };
}

/**
 * 自配置映射表讀取指定桌遊的二手定價設定；若尚未自訂則回傳預設 80% 設定
 */
export function getPricingConfigForGame(
  configs: Readonly<Record<string, SecondHandPricingConfig>>,
  game: BoardGame,
): SecondHandPricingConfig {
  const existing = configs[String(game.id)];
  if (!existing) {
    return createDefaultPricingConfig(game);
  }
  return {
    discountPercent: normalizeDiscountPercent(existing.discountPercent),
    secondHandPrice: normalizePriceTWD(existing.secondHandPrice),
  };
}

/**
 * 計算二手組合清單的建議售價（加總清單內所有桌遊各自二手價）
 */
export function calculateBundleSuggestedPrice(items: readonly SecondHandBundleItem[]): number {
  return items.reduce((sum, item) => sum + normalizePriceTWD(item.secondHandPrice), 0);
}

/**
 * 解析二手組合清單目前對外售價（未手動覆寫時與建議售價同步）
 */
export function resolveBundleSellingPrice(
  bundle: Pick<SecondHandBundle, 'items' | 'sellingPrice' | 'isSellingPriceCustom'>,
): number {
  if (bundle.isSellingPriceCustom) {
    return normalizePriceTWD(bundle.sellingPrice);
  }
  return calculateBundleSuggestedPrice(bundle.items);
}

/**
 * 建立新的二手組合清單（各桌遊初始定價複寫自「所有桌遊」目前配置，並依館藏 index 升冪排列）
 */
export function createSecondHandBundle(params: CreateSecondHandBundleParams): SecondHandBundle {
  const { id, name, gameIds, gamesById, allGamesConfigs, createdAt } = params;
  const seenGameIds = new Set<number>();
  const matchedGames: BoardGame[] = [];

  for (const gameId of gameIds) {
    if (seenGameIds.has(gameId)) {
      continue;
    }
    const game = gamesById.get(gameId);
    if (game) {
      seenGameIds.add(gameId);
      matchedGames.push(game);
    }
  }

  matchedGames.sort((a, b) => a.index - b.index);

  const items: SecondHandBundleItem[] = matchedGames.map((game) => {
    const config = getPricingConfigForGame(allGamesConfigs, game);
    return {
      gameId: game.id,
      discountPercent: config.discountPercent,
      secondHandPrice: config.secondHandPrice,
    };
  });

  const suggestedPrice = calculateBundleSuggestedPrice(items);

  return {
    id,
    name: name.trim(),
    items,
    sellingPrice: suggestedPrice,
    isSellingPriceCustom: false,
    createdAt,
  };
}

/**
 * 套用單款桌遊於各二手組合清單的勾選歸屬變更：
 * - 新勾選加入之清單：帶入當下草稿設定，並依規則同步建議／對外售價
 * - 維持勾選之清單：保留原清單獨立設定，絕不覆蓋
 * - 取消勾選之清單：移除該桌遊項目，並依規則同步建議／對外售價
 */
export function applyGameBundleMembership(
  params: ApplyGameBundleMembershipParams,
): readonly SecondHandBundle[] {
  const { bundles, gameId, selectedBundleIds, draftConfig } = params;
  const normalizedDraft: SecondHandPricingConfig = {
    discountPercent: normalizeDiscountPercent(draftConfig.discountPercent),
    secondHandPrice: normalizePriceTWD(draftConfig.secondHandPrice),
  };

  return bundles.map((bundle) => {
    const wasIncluded = bundle.items.some((item) => item.gameId === gameId);
    const shouldInclude = selectedBundleIds.has(bundle.id);

    if (!wasIncluded && shouldInclude) {
      const nextItems: SecondHandBundleItem[] = [
        ...bundle.items,
        {
          gameId,
          discountPercent: normalizedDraft.discountPercent,
          secondHandPrice: normalizedDraft.secondHandPrice,
        },
      ];
      const nextSuggestedPrice = calculateBundleSuggestedPrice(nextItems);
      return {
        ...bundle,
        items: nextItems,
        sellingPrice: bundle.isSellingPriceCustom ? bundle.sellingPrice : nextSuggestedPrice,
      };
    }

    if (wasIncluded && !shouldInclude) {
      const nextItems = bundle.items.filter((item) => item.gameId !== gameId);
      const nextSuggestedPrice = calculateBundleSuggestedPrice(nextItems);
      return {
        ...bundle,
        items: nextItems,
        sellingPrice: bundle.isSellingPriceCustom ? bundle.sellingPrice : nextSuggestedPrice,
      };
    }

    return bundle;
  });
}

/**
 * 更新指定清單內單款桌遊的定價設定（各清單配置完全獨立，互不影響）
 */
export function updateGameConfigInState(params: UpdateGameConfigParams): SecondHandPersistedState {
  const { state, listId, gameId, config } = params;
  const normalizedConfig: SecondHandPricingConfig = {
    discountPercent: normalizeDiscountPercent(config.discountPercent),
    secondHandPrice: normalizePriceTWD(config.secondHandPrice),
  };

  if (listId === ALL_GAMES_LIST_ID) {
    return {
      ...state,
      allGamesConfigs: {
        ...state.allGamesConfigs,
        [String(gameId)]: normalizedConfig,
      },
    };
  }

  let hasMatchedBundle = false;
  const nextBundles = state.bundles.map((bundle) => {
    if (bundle.id !== listId) {
      return bundle;
    }
    hasMatchedBundle = true;
    const itemExists = bundle.items.some((item) => item.gameId === gameId);
    if (!itemExists) {
      return bundle;
    }
    const nextItems = bundle.items.map((item) =>
      item.gameId === gameId
        ? {
            gameId,
            discountPercent: normalizedConfig.discountPercent,
            secondHandPrice: normalizedConfig.secondHandPrice,
          }
        : item,
    );
    const nextSuggestedPrice = calculateBundleSuggestedPrice(nextItems);
    return {
      ...bundle,
      items: nextItems,
      sellingPrice: bundle.isSellingPriceCustom ? bundle.sellingPrice : nextSuggestedPrice,
    };
  });

  if (!hasMatchedBundle) {
    return state;
  }

  return {
    ...state,
    bundles: nextBundles,
  };
}

/**
 * 手動調整指定二手組合清單的對外售價（標記為自訂覆寫）
 */
export function updateBundleSellingPrice(
  params: UpdateBundleSellingPriceParams,
): readonly SecondHandBundle[] {
  const { bundles, bundleId, sellingPrice } = params;
  const normalizedSellingPrice = normalizePriceTWD(sellingPrice);

  return bundles.map((bundle) => {
    if (bundle.id !== bundleId) {
      return bundle;
    }
    return {
      ...bundle,
      sellingPrice: normalizedSellingPrice,
      isSellingPriceCustom: true,
    };
  });
}

/**
 * 將指定二手組合清單的對外售價重設為與建議售價自動同步
 */
export function resetBundleSellingPriceToSuggested(
  params: ResetBundleSellingPriceParams,
): readonly SecondHandBundle[] {
  const { bundles, bundleId } = params;

  return bundles.map((bundle) => {
    if (bundle.id !== bundleId) {
      return bundle;
    }
    return {
      ...bundle,
      sellingPrice: calculateBundleSuggestedPrice(bundle.items),
      isSellingPriceCustom: false,
    };
  });
}

/**
 * 驗證新二手組合清單名稱是否合法（回傳錯誤訊息，合法時回傳 null）
 */
export function validateBundleName(
  name: string,
  bundles: readonly SecondHandBundle[],
): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return '請輸入清單名稱';
  }
  if (trimmed === '所有桌遊' || bundles.some((bundle) => bundle.name.trim() === trimmed)) {
    return '清單名稱重複或為保留名稱，請更換名稱';
  }
  return null;
}

/**
 * 建立空的二手開價計算機持久化預設狀態
 */
export function createEmptySecondHandState(): SecondHandPersistedState {
  return {
    version: 1,
    activeListId: ALL_GAMES_LIST_ID,
    allGamesConfigs: {},
    bundles: [],
  };
}

/**
 * 解析並驗證單款桌遊定價設定物件
 */
function parsePricingConfigRecord(raw: unknown): SecondHandPricingConfig | null {
  if (!isPlainRecord(raw)) {
    return null;
  }
  const discountPercent = raw['discountPercent'];
  const secondHandPrice = raw['secondHandPrice'];
  if (!isValidNonNegativeFinite(discountPercent) || !isValidNonNegativeInteger(secondHandPrice)) {
    return null;
  }
  return {
    discountPercent: normalizeDiscountPercent(discountPercent),
    secondHandPrice: normalizePriceTWD(secondHandPrice),
  };
}

/**
 * 自 localStorage JSON 字串安全解析二手開價計算機狀態（Schema v1 防呆與過濾）
 */
export function parseSecondHandState(
  raw: string | null,
  validGameIds: ReadonlySet<number>,
): SecondHandPersistedState {
  if (!raw) {
    return createEmptySecondHandState();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return createEmptySecondHandState();
  }

  if (!isPlainRecord(parsed) || parsed['version'] !== 1) {
    return createEmptySecondHandState();
  }

  // 解析預設「所有桌遊」清單各款桌遊配置
  const allGamesConfigs: Record<string, SecondHandPricingConfig> = {};
  const rawConfigs = parsed['allGamesConfigs'];
  if (isPlainRecord(rawConfigs)) {
    for (const [key, value] of Object.entries(rawConfigs)) {
      const numericId = Number(key);
      if (
        String(numericId) !== key ||
        !Number.isInteger(numericId) ||
        numericId <= 0 ||
        !validGameIds.has(numericId)
      ) {
        continue;
      }
      const config = parsePricingConfigRecord(value);
      if (config) {
        allGamesConfigs[key] = config;
      }
    }
  }

  // 解析二手組合清單陣列
  const bundles: SecondHandBundle[] = [];
  const seenBundleIds = new Set<string>();
  const rawBundles = parsed['bundles'];

  if (Array.isArray(rawBundles)) {
    for (const rawBundle of rawBundles) {
      if (!isPlainRecord(rawBundle)) {
        continue;
      }
      const idValue = rawBundle['id'];
      const nameValue = rawBundle['name'];
      if (typeof idValue !== 'string' || typeof nameValue !== 'string') {
        continue;
      }
      const id = idValue.trim();
      const name = nameValue.trim();
      if (id.length === 0 || name.length === 0 || seenBundleIds.has(id)) {
        continue;
      }
      seenBundleIds.add(id);

      const items: SecondHandBundleItem[] = [];
      const seenItemGameIds = new Set<number>();
      const rawItems = rawBundle['items'];

      if (Array.isArray(rawItems)) {
        for (const rawItem of rawItems) {
          if (!isPlainRecord(rawItem)) {
            continue;
          }
          const gameId = rawItem['gameId'];
          if (
            typeof gameId !== 'number' ||
            !Number.isInteger(gameId) ||
            gameId <= 0 ||
            !validGameIds.has(gameId) ||
            seenItemGameIds.has(gameId)
          ) {
            continue;
          }
          const itemConfig = parsePricingConfigRecord(rawItem);
          if (!itemConfig) {
            continue;
          }
          seenItemGameIds.add(gameId);
          items.push({
            gameId,
            discountPercent: itemConfig.discountPercent,
            secondHandPrice: itemConfig.secondHandPrice,
          });
        }
      }

      const suggestedPrice = calculateBundleSuggestedPrice(items);
      const rawSellingPrice = rawBundle['sellingPrice'];
      const rawIsCustom = rawBundle['isSellingPriceCustom'];
      const hasValidSellingPrice = isValidNonNegativeInteger(rawSellingPrice);

      let sellingPrice = suggestedPrice;
      let isSellingPriceCustom = false;

      if (hasValidSellingPrice) {
        const normalizedSellingPrice = normalizePriceTWD(rawSellingPrice);
        if (rawIsCustom === true) {
          sellingPrice = normalizedSellingPrice;
          isSellingPriceCustom = true;
        } else {
          sellingPrice = suggestedPrice;
          isSellingPriceCustom = false;
        }
      }

      const rawCreatedAt = rawBundle['createdAt'];
      const createdAt = typeof rawCreatedAt === 'string' ? rawCreatedAt : '';

      bundles.push({
        id,
        name,
        items,
        sellingPrice,
        isSellingPriceCustom,
        createdAt,
      });
    }
  }

  const rawActiveListId = parsed['activeListId'];
  const activeListId =
    typeof rawActiveListId === 'string' &&
    (rawActiveListId === ALL_GAMES_LIST_ID || seenBundleIds.has(rawActiveListId))
      ? rawActiveListId
      : ALL_GAMES_LIST_ID;

  return {
    version: 1,
    activeListId,
    allGamesConfigs,
    bundles,
  };
}

/**
 * 將二手開價計算機狀態序列化為 JSON 字串
 */
export function serializeSecondHandState(state: SecondHandPersistedState): string {
  return JSON.stringify(state);
}

/** 將兩位數時間片段補零 */
function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * 格式化日期時間為 yyyy-MM-dd HH:mm:ss（本機時間，供同名匯入清單區別用）
 */
export function formatTimestampSuffix(date: Date): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

/**
 * 解析匯入清單之唯一名稱：
 * 若與現有二手組合清單名稱相同（或為保留名稱「所有桌遊」），
 * 自動於名稱後附加「 - yyyy-MM-dd HH:mm:ss」區別；若同一秒仍重複則追加序號。
 */
export function resolveUniqueImportedBundleName(
  rawName: string,
  existingBundles: readonly SecondHandBundle[],
  now: Date = new Date(),
): string {
  const baseName = rawName.trim() || '匯入二手清單';
  const existingNames = new Set(existingBundles.map((bundle) => bundle.name.trim()));
  const isConflict = baseName === '所有桌遊' || existingNames.has(baseName);

  if (!isConflict) {
    return baseName;
  }

  const stampedName = `${baseName} - ${formatTimestampSuffix(now)}`;
  if (!existingNames.has(stampedName)) {
    return stampedName;
  }

  let seq = 2;
  while (existingNames.has(`${stampedName} (${seq})`)) {
    seq += 1;
  }
  return `${stampedName} (${seq})`;
}

/**
 * 建立單一二手清單之 JSON 匯出結構（同時支援自訂二手組合清單與預設「所有桌遊」清單）
 */
export function buildSecondHandListExportPayload(params: {
  readonly name: string;
  readonly items: readonly SecondHandBundleItem[];
  readonly sellingPrice: number;
  readonly isSellingPriceCustom: boolean;
  readonly exportedAt?: string;
}): SecondHandListExportPayload {
  const normalizedItems: SecondHandBundleItem[] = params.items.map((item) => ({
    gameId: item.gameId,
    discountPercent: normalizeDiscountPercent(item.discountPercent),
    secondHandPrice: normalizePriceTWD(item.secondHandPrice),
  }));
  const suggestedPrice = calculateBundleSuggestedPrice(normalizedItems);
  const sellingPrice = params.isSellingPriceCustom
    ? normalizePriceTWD(params.sellingPrice)
    : suggestedPrice;

  return {
    version: 1,
    type: 'second-hand-list',
    exportedAt: params.exportedAt ?? new Date().toISOString(),
    name: params.name.trim() || '二手清單',
    items: normalizedItems,
    suggestedPrice,
    sellingPrice,
    isSellingPriceCustom: params.isSellingPriceCustom,
  };
}

/**
 * 將單一二手清單匯出結構序列化為易讀之 JSON 字串
 */
export function serializeSecondHandListExport(payload: SecondHandListExportPayload): string {
  return JSON.stringify(payload, null, 2);
}

/**
 * 產生安全的二手清單 JSON 匯出檔名
 */
export function buildSecondHandExportFilename(listName: string, now: Date = new Date()): string {
  const safeName = (listName.trim() || '二手清單').replace(/[\\/:*?"<>|]/g, '-');
  const datePart = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  return `二手清單-${safeName}-${datePart}.json`;
}

/**
 * 自匯入之 JSON 字串安全解析並驗證單一二手清單資料
 */
export function parseImportedSecondHandList(
  rawJson: string,
  validGameIds: ReadonlySet<number>,
): ParseImportedSecondHandListResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'JSON 格式無效，請確認檔案內容是否正確。' };
  }

  if (!isPlainRecord(parsed)) {
    return { ok: false, error: '匯入檔案結構錯誤，預期為二手清單 JSON 物件。' };
  }

  const rawType = parsed['type'];
  if (rawType !== undefined && rawType !== 'second-hand-list') {
    return { ok: false, error: '此檔案不是有效的二手清單匯出格式。' };
  }

  const rawName = parsed['name'];
  if (typeof rawName !== 'string' || rawName.trim().length === 0) {
    return { ok: false, error: '匯入檔案缺少有效的清單名稱（name）。' };
  }

  const rawItems = parsed['items'];
  if (!Array.isArray(rawItems)) {
    return { ok: false, error: '匯入檔案缺少桌遊項目清單（items）。' };
  }

  const items: SecondHandBundleItem[] = [];
  const seenGameIds = new Set<number>();

  for (const rawItem of rawItems) {
    if (!isPlainRecord(rawItem)) {
      continue;
    }
    const gameId = rawItem['gameId'];
    if (
      typeof gameId !== 'number' ||
      !Number.isInteger(gameId) ||
      gameId <= 0 ||
      !validGameIds.has(gameId) ||
      seenGameIds.has(gameId)
    ) {
      continue;
    }
    const itemConfig = parsePricingConfigRecord(rawItem);
    if (!itemConfig) {
      continue;
    }
    seenGameIds.add(gameId);
    items.push({
      gameId,
      discountPercent: itemConfig.discountPercent,
      secondHandPrice: itemConfig.secondHandPrice,
    });
  }

  const suggestedPrice = calculateBundleSuggestedPrice(items);
  const rawSellingPrice = parsed['sellingPrice'];
  const rawIsCustom = parsed['isSellingPriceCustom'];
  const isSellingPriceCustom = rawIsCustom === true && isValidNonNegativeInteger(rawSellingPrice);
  const sellingPrice = isSellingPriceCustom ? normalizePriceTWD(rawSellingPrice) : suggestedPrice;

  return {
    ok: true,
    name: rawName.trim(),
    items,
    sellingPrice,
    isSellingPriceCustom,
  };
}
