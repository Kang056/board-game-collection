import { describe, expect, it } from 'vitest';
import { BOARD_GAMES } from '@/data/games';
import type { BoardGame } from '@/types/game';
import {
  ALL_GAMES_LIST_ID,
  DEFAULT_SECOND_HAND_DISCOUNT,
  type SecondHandBundle,
  type SecondHandPersistedState,
} from '@/types/secondHand';
import {
  applyGameBundleMembership,
  buildSecondHandExportFilename,
  buildSecondHandListExportPayload,
  calculateBundleSuggestedPrice,
  calculateSecondHandPrice,
  createDefaultPricingConfig,
  createEmptySecondHandState,
  createSecondHandBundle,
  formatTimestampSuffix,
  getPricingConfigForGame,
  normalizeDiscountPercent,
  normalizePriceTWD,
  parseImportedSecondHandList,
  parseNonNegativeInput,
  parseSecondHandState,
  resetBundleSellingPriceToSuggested,
  resolveBundleSellingPrice,
  resolveSecondHandBasePrice,
  resolveUniqueImportedBundleName,
  serializeSecondHandListExport,
  serializeSecondHandState,
  updateBundleSellingPrice,
  updateGameConfigInState,
  validateBundleName,
} from '@/utils/secondHand';

/**
 * 依據既有館藏資料建構受測用桌遊物件（覆寫價格與 fallback 欄位供黑箱測試使用）
 */
function buildTestGame(overrides: Partial<BoardGame>): BoardGame {
  const template = BOARD_GAMES[0];
  if (!template) {
    throw new Error('找不到測試基準桌遊資料');
  }
  return {
    ...template,
    ...overrides,
  };
}

describe('二手開價計算機核心引擎（secondHand）', () => {
  describe('原價基準優先權（resolveSecondHandBasePrice）', () => {
    it('具備有效官方發售價且無 fallback 標記時優先採用發售價（release）', () => {
      const game = buildTestGame({
        id: 900001,
        releasePriceTWD: 2400,
        purchasePriceTWD: 1850,
        releasePriceFallback: false,
      });

      expect(resolveSecondHandBasePrice(game)).toEqual({
        amount: 2400,
        source: 'release',
      });

      const waterdeep = BOARD_GAMES.find((entry) => entry.id === 110327);
      expect(waterdeep).toBeDefined();
      if (waterdeep) {
        expect(resolveSecondHandBasePrice(waterdeep)).toEqual({
          amount: waterdeep.releasePriceTWD,
          source: 'release',
        });
      }
    });

    it('無有效發售價（0 或負數）時降級採用購入價（purchase）', () => {
      const zeroReleaseGame = buildTestGame({
        id: 900002,
        releasePriceTWD: 0,
        purchasePriceTWD: 1680,
      });
      expect(resolveSecondHandBasePrice(zeroReleaseGame)).toEqual({
        amount: 1680,
        source: 'purchase',
      });

      const negativeReleaseGame = buildTestGame({
        id: 900003,
        releasePriceTWD: -100,
        purchasePriceTWD: 950.4,
      });
      expect(resolveSecondHandBasePrice(negativeReleaseGame)).toEqual({
        amount: 950,
        source: 'purchase',
      });
    });

    it('標記 releasePriceFallback 為 true 時改以購入價（purchase）為基準，含實測時代縱橫（id: 462479）', () => {
      const customFallbackGame = buildTestGame({
        id: 900004,
        releasePriceTWD: 2500,
        purchasePriceTWD: 1900,
        releasePriceFallback: true,
      });
      expect(resolveSecondHandBasePrice(customFallbackGame)).toEqual({
        amount: 1900,
        source: 'purchase',
      });

      // 若標記 fallback 但購入價無效，仍可安全退回有效發售價
      const fallbackWithoutPurchase = buildTestGame({
        id: 900005,
        releasePriceTWD: 2100,
        purchasePriceTWD: 0,
        releasePriceFallback: true,
      });
      expect(resolveSecondHandBasePrice(fallbackWithoutPurchase)).toEqual({
        amount: 2100,
        source: 'release',
      });

      // 實測真實館藏：時代縱橫（id: 462479）
      const timespan = BOARD_GAMES.find((entry) => entry.id === 462479);
      expect(timespan).toBeDefined();
      expect(timespan?.releasePriceFallback).toBe(true);
      if (timespan) {
        expect(resolveSecondHandBasePrice(timespan)).toEqual({
          amount: timespan.purchasePriceTWD,
          source: 'purchase',
        });
      }
    });

    it('發售價與購入價皆無效時回傳 amount: 0 與 source: none', () => {
      const unpricedGame = buildTestGame({
        id: 900006,
        releasePriceTWD: 0,
        purchasePriceTWD: 0,
      });
      expect(resolveSecondHandBasePrice(unpricedGame)).toEqual({
        amount: 0,
        source: 'none',
      });

      const nanPricedGame = buildTestGame({
        id: 900007,
        releasePriceTWD: Number.NaN,
        purchasePriceTWD: -50,
      });
      expect(resolveSecondHandBasePrice(nanPricedGame)).toEqual({
        amount: 0,
        source: 'none',
      });
    });
  });

  describe('折扣換算、IEEE 754 浮點精度與數值正規化', () => {
    it('支援預設 80% 計算與小數點無條件捨去', () => {
      expect(DEFAULT_SECOND_HAND_DISCOUNT).toBe(80);
      expect(calculateSecondHandPrice(1234, 80)).toBe(987);
      expect(calculateSecondHandPrice(1000, 80)).toBe(800);
      expect(calculateSecondHandPrice(999, 33)).toBe(329);
      expect(calculateSecondHandPrice(1999, 75.5)).toBe(1509);
    });

    it('精準消除 IEEE 754 浮點數尾差案例', () => {
      expect(calculateSecondHandPrice(1000, 2.3)).toBe(23);
      expect(calculateSecondHandPrice(1000, 8.1)).toBe(81);
      expect(calculateSecondHandPrice(1000, 1.13)).toBe(11);
    });

    it('負數、0、NaN 與 Infinity 等異常數值能安全降級為 0', () => {
      expect(calculateSecondHandPrice(0, 80)).toBe(0);
      expect(calculateSecondHandPrice(1000, 0)).toBe(0);
      expect(calculateSecondHandPrice(-500, 80)).toBe(0);
      expect(calculateSecondHandPrice(1000, -10)).toBe(0);
      expect(calculateSecondHandPrice(Number.NaN, 80)).toBe(0);
      expect(calculateSecondHandPrice(1000, Number.NaN)).toBe(0);
      expect(calculateSecondHandPrice(Number.POSITIVE_INFINITY, 80)).toBe(0);
      expect(calculateSecondHandPrice(1000, Number.POSITIVE_INFINITY)).toBe(0);

      expect(normalizeDiscountPercent(-5)).toBe(0);
      expect(normalizeDiscountPercent(-0)).toBe(0);
      expect(normalizeDiscountPercent(Number.NaN)).toBe(0);
      expect(normalizeDiscountPercent(Number.POSITIVE_INFINITY)).toBe(0);
      expect(normalizeDiscountPercent(72.5)).toBe(72.5);

      expect(normalizePriceTWD(-1)).toBe(0);
      expect(normalizePriceTWD(-0)).toBe(0);
      expect(normalizePriceTWD(Number.NaN)).toBe(0);
      expect(normalizePriceTWD(Number.NEGATIVE_INFINITY)).toBe(0);
      expect(normalizePriceTWD(1299.99)).toBe(1299);
    });

    it('createDefaultPricingConfig 與 getPricingConfigForGame 能正確產生預設與讀取既有設定', () => {
      const game = buildTestGame({
        id: 900010,
        releasePriceTWD: 1234,
        purchasePriceTWD: 1000,
        releasePriceFallback: false,
      });

      expect(createDefaultPricingConfig(game)).toEqual({
        discountPercent: 80,
        secondHandPrice: 987,
      });

      expect(getPricingConfigForGame({}, game)).toEqual({
        discountPercent: 80,
        secondHandPrice: 987,
      });

      const customConfigs = {
        '900010': { discountPercent: 65.5, secondHandPrice: 808.9 },
      };
      expect(getPricingConfigForGame(customConfigs, game)).toEqual({
        discountPercent: 65.5,
        secondHandPrice: 808,
      });
    });
  });

  describe('過渡態輸入驗證與清單名稱驗證', () => {
    it('parseNonNegativeInput 能正確區分過渡態空字串、非法字串與合法非負數值', () => {
      expect(parseNonNegativeInput('')).toBeNull();
      expect(parseNonNegativeInput('   ')).toBeNull();
      expect(parseNonNegativeInput('-1')).toBeNull();
      expect(parseNonNegativeInput('-0.5')).toBeNull();
      expect(parseNonNegativeInput('abc')).toBeNull();
      expect(parseNonNegativeInput('75.')).toBe(75);
      expect(parseNonNegativeInput('NaN')).toBeNull();
      expect(parseNonNegativeInput('Infinity')).toBeNull();

      expect(parseNonNegativeInput('0')).toBe(0);
      expect(parseNonNegativeInput('-0')).toBe(0);
      expect(parseNonNegativeInput('80')).toBe(80);
      expect(parseNonNegativeInput(' 72.5 ')).toBe(72.5);
    });

    it('validateBundleName 能攔截空白、保留名稱與重複名稱，並放行合法名稱', () => {
      const existingBundles: readonly SecondHandBundle[] = [
        {
          id: 'bundle-1',
          name: '派對清倉組',
          items: [],
          sellingPrice: 0,
          isSellingPriceCustom: false,
          createdAt: '2026-12-30T00:00:00.000Z',
        },
      ];

      expect(validateBundleName('', existingBundles)).toBe('請輸入清單名稱');
      expect(validateBundleName('   ', existingBundles)).toBe('請輸入清單名稱');
      expect(validateBundleName('所有桌遊', existingBundles)).toBe(
        '清單名稱重複或為保留名稱，請更換名稱',
      );
      expect(validateBundleName(' 所有桌遊 ', existingBundles)).toBe(
        '清單名稱重複或為保留名稱，請更換名稱',
      );
      expect(validateBundleName('派對清倉組', existingBundles)).toBe(
        '清單名稱重複或為保留名稱，請更換名稱',
      );
      expect(validateBundleName(' 派對清倉組 ', existingBundles)).toBe(
        '清單名稱重複或為保留名稱，請更換名稱',
      );
      expect(validateBundleName('策略精選組合', existingBundles)).toBeNull();
    });
  });

  describe('多清單獨立配置、歸屬套用與組合售價連動', () => {
    const gameA = buildTestGame({
      id: 101,
      index: 1,
      cn: '測試桌遊甲',
      releasePriceTWD: 1000,
      purchasePriceTWD: 900,
      releasePriceFallback: false,
    });
    const gameB = buildTestGame({
      id: 102,
      index: 2,
      cn: '測試桌遊乙',
      releasePriceTWD: 2000,
      purchasePriceTWD: 1800,
      releasePriceFallback: false,
    });
    const gameC = buildTestGame({
      id: 103,
      index: 5,
      cn: '測試桌遊丙',
      releasePriceTWD: 1500,
      purchasePriceTWD: 1400,
      releasePriceFallback: false,
    });
    const gamesById = new Map<number, BoardGame>([
      [gameA.id, gameA],
      [gameB.id, gameB],
      [gameC.id, gameC],
    ]);

    it('建立清單會繼承「所有桌遊」目前設定為獨立複本，且各清單修改互不影響', () => {
      const initialAllConfigs = {
        [String(gameA.id)]: { discountPercent: 70, secondHandPrice: 700 },
      };

      // 故意以亂序與重複 ID 傳入，驗證去重、忽略未知 ID 與依 index 升冪排序
      const bundle1 = createSecondHandBundle({
        id: 'bundle-a',
        name: '  清倉組合 A  ',
        gameIds: [gameB.id, gameA.id, gameB.id, 999999],
        gamesById,
        allGamesConfigs: initialAllConfigs,
        createdAt: '2026-12-30T01:00:00.000Z',
      });

      const bundle2 = createSecondHandBundle({
        id: 'bundle-b',
        name: '精選組合 B',
        gameIds: [gameA.id],
        gamesById,
        allGamesConfigs: initialAllConfigs,
        createdAt: '2026-12-30T01:01:00.000Z',
      });

      expect(bundle1.name).toBe('清倉組合 A');
      expect(bundle1.items).toEqual([
        { gameId: gameA.id, discountPercent: 70, secondHandPrice: 700 },
        { gameId: gameB.id, discountPercent: 80, secondHandPrice: 1600 },
      ]);
      expect(bundle1.sellingPrice).toBe(2300);
      expect(bundle1.isSellingPriceCustom).toBe(false);

      // 建立 0 款空清單亦應合法
      const emptyBundle = createSecondHandBundle({
        id: 'bundle-empty',
        name: '空清單',
        gameIds: [],
        gamesById,
        allGamesConfigs: initialAllConfigs,
        createdAt: '2026-12-30T01:02:00.000Z',
      });
      expect(emptyBundle.items).toEqual([]);
      expect(emptyBundle.sellingPrice).toBe(0);

      let state: SecondHandPersistedState = {
        version: 1,
        activeListId: ALL_GAMES_LIST_ID,
        allGamesConfigs: initialAllConfigs,
        bundles: [bundle1, bundle2],
      };

      // 修改 bundle-a 中 gameA 的定價，不可影響「所有桌遊」或 bundle-b
      state = updateGameConfigInState({
        state,
        listId: 'bundle-a',
        gameId: gameA.id,
        config: { discountPercent: 50, secondHandPrice: 500 },
      });

      expect(state.allGamesConfigs[String(gameA.id)]).toEqual({
        discountPercent: 70,
        secondHandPrice: 700,
      });
      const updatedBundleA = state.bundles.find((b) => b.id === 'bundle-a');
      const untouchedBundleB = state.bundles.find((b) => b.id === 'bundle-b');
      expect(updatedBundleA?.items[0]).toEqual({
        gameId: gameA.id,
        discountPercent: 50,
        secondHandPrice: 500,
      });
      expect(updatedBundleA?.sellingPrice).toBe(2100);
      expect(untouchedBundleB?.items[0]).toEqual({
        gameId: gameA.id,
        discountPercent: 70,
        secondHandPrice: 700,
      });

      // 修改預設「所有桌遊」定價，亦不可污染現有自訂清單
      state = updateGameConfigInState({
        state,
        listId: ALL_GAMES_LIST_ID,
        gameId: gameA.id,
        config: { discountPercent: 90, secondHandPrice: 900 },
      });
      expect(state.bundles.find((b) => b.id === 'bundle-b')?.items[0]).toEqual({
        gameId: gameA.id,
        discountPercent: 70,
        secondHandPrice: 700,
      });
    });

    it('applyGameBundleMembership：新勾選帶入草稿、維持勾選不覆蓋原獨立定價、取消勾選移除並重算售價', () => {
      const bundles: readonly SecondHandBundle[] = [
        {
          id: 'bundle-keep',
          name: '保留原定價組',
          items: [
            { gameId: gameA.id, discountPercent: 60, secondHandPrice: 600 },
            { gameId: gameB.id, discountPercent: 80, secondHandPrice: 1600 },
          ],
          sellingPrice: 2200,
          isSellingPriceCustom: false,
          createdAt: '2026-12-30T01:00:00.000Z',
        },
        {
          id: 'bundle-remove',
          name: '將被移除組',
          items: [
            { gameId: gameA.id, discountPercent: 75, secondHandPrice: 750 },
            { gameId: gameC.id, discountPercent: 80, secondHandPrice: 1200 },
          ],
          sellingPrice: 1950,
          isSellingPriceCustom: false,
          createdAt: '2026-12-30T01:01:00.000Z',
        },
        {
          id: 'bundle-add',
          name: '新加入組',
          items: [{ gameId: gameC.id, discountPercent: 80, secondHandPrice: 1200 }],
          sellingPrice: 1200,
          isSellingPriceCustom: false,
          createdAt: '2026-12-30T01:02:00.000Z',
        },
      ];

      const nextBundles = applyGameBundleMembership({
        bundles,
        gameId: gameA.id,
        selectedBundleIds: new Set(['bundle-keep', 'bundle-add']),
        draftConfig: { discountPercent: 85, secondHandPrice: 850 },
      });

      const kept = nextBundles.find((b) => b.id === 'bundle-keep');
      const removed = nextBundles.find((b) => b.id === 'bundle-remove');
      const added = nextBundles.find((b) => b.id === 'bundle-add');

      // 維持勾選的清單必須保留原有 60% / 600 元設定，不得被 85% / 850 元覆蓋
      expect(kept?.items.find((i) => i.gameId === gameA.id)).toEqual({
        gameId: gameA.id,
        discountPercent: 60,
        secondHandPrice: 600,
      });
      expect(kept?.sellingPrice).toBe(2200);

      // 取消勾選的清單應移除 gameA 並重算建議／對外售價
      expect(removed?.items.map((i) => i.gameId)).toEqual([gameC.id]);
      expect(removed?.sellingPrice).toBe(1200);

      // 新勾選的清單應帶入草稿設定並同步售價
      expect(added?.items).toEqual([
        { gameId: gameC.id, discountPercent: 80, secondHandPrice: 1200 },
        { gameId: gameA.id, discountPercent: 85, secondHandPrice: 850 },
      ]);
      expect(added?.sellingPrice).toBe(2050);
    });

    it('手動覆寫組合售價後調整項目價格或增減桌遊不覆寫售價；重設後恢復與建議售價同步', () => {
      const bundle = createSecondHandBundle({
        id: 'bundle-custom-price',
        name: '自訂售價組',
        gameIds: [gameA.id, gameB.id],
        gamesById,
        allGamesConfigs: {},
        createdAt: '2026-12-30T01:00:00.000Z',
      });

      // 初始建議售價與售價皆為 800 + 1600 = 2400
      expect(calculateBundleSuggestedPrice(bundle.items)).toBe(2400);
      expect(resolveBundleSellingPrice(bundle)).toBe(2400);

      // 手動覆寫組合售價為 2000
      const customPricedBundles = updateBundleSellingPrice({
        bundles: [bundle],
        bundleId: 'bundle-custom-price',
        sellingPrice: 2000,
      });
      expect(customPricedBundles[0]?.isSellingPriceCustom).toBe(true);
      expect(customPricedBundles[0]?.sellingPrice).toBe(2000);

      // 調整清單內桌遊定價，建議售價變為 500 + 1600 = 2100，但手動售價仍保留 2000
      let state: SecondHandPersistedState = {
        version: 1,
        activeListId: 'bundle-custom-price',
        allGamesConfigs: {},
        bundles: customPricedBundles,
      };
      state = updateGameConfigInState({
        state,
        listId: 'bundle-custom-price',
        gameId: gameA.id,
        config: { discountPercent: 50, secondHandPrice: 500 },
      });
      const afterItemPriceChange = state.bundles[0];
      expect(afterItemPriceChange).toBeDefined();
      if (afterItemPriceChange) {
        expect(calculateBundleSuggestedPrice(afterItemPriceChange.items)).toBe(2100);
        expect(afterItemPriceChange.sellingPrice).toBe(2000);
        expect(resolveBundleSellingPrice(afterItemPriceChange)).toBe(2000);
      }

      // 透過歸屬加入新桌遊 gameC（二手價 1200），建議售價變為 3300，但手動售價仍保留 2000
      const afterAddBundles = applyGameBundleMembership({
        bundles: state.bundles,
        gameId: gameC.id,
        selectedBundleIds: new Set(['bundle-custom-price']),
        draftConfig: { discountPercent: 80, secondHandPrice: 1200 },
      });
      const afterAdd = afterAddBundles[0];
      expect(afterAdd).toBeDefined();
      if (afterAdd) {
        expect(calculateBundleSuggestedPrice(afterAdd.items)).toBe(3300);
        expect(afterAdd.sellingPrice).toBe(2000);
      }

      // 透過歸屬移除 gameB（二手價 1600），建議售價變為 1700，但手動售價仍保留 2000
      const afterRemoveBundles = applyGameBundleMembership({
        bundles: afterAddBundles,
        gameId: gameB.id,
        selectedBundleIds: new Set(),
        draftConfig: { discountPercent: 80, secondHandPrice: 1600 },
      });
      const afterRemove = afterRemoveBundles[0];
      expect(afterRemove).toBeDefined();
      if (afterRemove) {
        expect(calculateBundleSuggestedPrice(afterRemove.items)).toBe(1700);
        expect(afterRemove.sellingPrice).toBe(2000);
      }

      // 點擊帶回建議售價後，恢復為最新建議售價 1700 且解除自訂標記
      const resetBundles = resetBundleSellingPriceToSuggested({
        bundles: afterRemoveBundles,
        bundleId: 'bundle-custom-price',
      });
      expect(resetBundles[0]?.isSellingPriceCustom).toBe(false);
      expect(resetBundles[0]?.sellingPrice).toBe(1700);
    });
  });

  describe('localStorage 持久化序列化與反序列化防呆', () => {
    const validGameIds = new Set<number>(BOARD_GAMES.map((game) => game.id));

    it('合法持久化狀態能無損往返序列化與反序列化', () => {
      const firstId = BOARD_GAMES[0]?.id ?? 110327;
      const secondId = BOARD_GAMES[1]?.id ?? 285774;

      const state: SecondHandPersistedState = {
        version: 1,
        activeListId: 'bundle-alpha',
        allGamesConfigs: {
          [String(firstId)]: { discountPercent: 75.5, secondHandPrice: 1200 },
        },
        bundles: [
          {
            id: 'bundle-alpha',
            name: '經典雙人組',
            items: [
              { gameId: firstId, discountPercent: 70, secondHandPrice: 1000 },
              { gameId: secondId, discountPercent: 80, secondHandPrice: 1500 },
            ],
            sellingPrice: 2300,
            isSellingPriceCustom: true,
            createdAt: '2026-12-30T02:00:00.000Z',
          },
          {
            id: 'bundle-beta',
            name: '自動計價組',
            items: [{ gameId: secondId, discountPercent: 60, secondHandPrice: 1125 }],
            sellingPrice: 1125,
            isSellingPriceCustom: false,
            createdAt: '2026-12-30T02:05:00.000Z',
          },
        ],
      };

      const serialized = serializeSecondHandState(state);
      const restored = parseSecondHandState(serialized, validGameIds);
      expect(restored).toEqual(state);
    });

    it('空字串、損毀 JSON、非物件或非 v1 版本皆能安全降級為預設空狀態', () => {
      const empty = createEmptySecondHandState();

      expect(parseSecondHandState(null, validGameIds)).toEqual(empty);
      expect(parseSecondHandState('', validGameIds)).toEqual(empty);
      expect(parseSecondHandState('{invalid-json', validGameIds)).toEqual(empty);
      expect(parseSecondHandState('[]', validGameIds)).toEqual(empty);
      expect(parseSecondHandState('"hello"', validGameIds)).toEqual(empty);
      expect(parseSecondHandState('123', validGameIds)).toEqual(empty);
      expect(
        parseSecondHandState(
          JSON.stringify({ version: 2, activeListId: '__all__', allGamesConfigs: {}, bundles: [] }),
          validGameIds,
        ),
      ).toEqual(empty);
    });

    it('無效 gameId、負數或 NaN 設定、重複清單/遊戲 ID 與失效 activeListId 皆能安全清洗', () => {
      const validId1 = BOARD_GAMES[0]?.id ?? 110327;
      const validId2 = BOARD_GAMES[1]?.id ?? 285774;

      const dirtyPayload = {
        version: 1,
        activeListId: 'non-existent-bundle',
        allGamesConfigs: {
          [String(validId1)]: { discountPercent: 75, secondHandPrice: 900 },
          // 無效 gameId（不在館藏中、非正整數、非數字 Key）
          '99999999': { discountPercent: 80, secondHandPrice: 500 },
          '-5': { discountPercent: 80, secondHandPrice: 500 },
          abc: { discountPercent: 80, secondHandPrice: 500 },
          // 負數／小數／null 價格或折扣
          [String(validId2)]: { discountPercent: -10, secondHandPrice: 500 },
          '0110327': { discountPercent: 80, secondHandPrice: 500 },
        },
        bundles: [
          'not-an-object',
          { id: '', name: '缺 ID', items: [], sellingPrice: 0, isSellingPriceCustom: false },
          { id: 'b1', name: '   ', items: [], sellingPrice: 0, isSellingPriceCustom: false },
          {
            id: 'b-valid',
            name: '  清洗後清單  ',
            items: [
              { gameId: validId1, discountPercent: 70, secondHandPrice: 700 },
              // 重複 gameId 應忽略第二筆
              { gameId: validId1, discountPercent: 50, secondHandPrice: 500 },
              // 未知 gameId 與負數價格應被剔除
              { gameId: 99999999, discountPercent: 80, secondHandPrice: 800 },
              { gameId: validId2, discountPercent: 80, secondHandPrice: -100 },
              { gameId: validId2, discountPercent: 80, secondHandPrice: 800.5 },
              { gameId: validId2, discountPercent: 85, secondHandPrice: 1200 },
            ],
            // 負數售價應退回建議售價（700 + 1200 = 1900）並重設 isSellingPriceCustom
            sellingPrice: -50,
            isSellingPriceCustom: true,
            createdAt: 12345,
          },
          // 重複清單 ID 應被忽略
          {
            id: 'b-valid',
            name: '重複 ID 清單',
            items: [],
            sellingPrice: 0,
            isSellingPriceCustom: false,
          },
        ],
      };

      const parsed = parseSecondHandState(JSON.stringify(dirtyPayload), validGameIds);

      expect(parsed.activeListId).toBe(ALL_GAMES_LIST_ID);
      expect(parsed.allGamesConfigs).toEqual({
        [String(validId1)]: { discountPercent: 75, secondHandPrice: 900 },
      });
      expect(parsed.bundles).toEqual([
        {
          id: 'b-valid',
          name: '清洗後清單',
          items: [
            { gameId: validId1, discountPercent: 70, secondHandPrice: 700 },
            { gameId: validId2, discountPercent: 85, secondHandPrice: 1200 },
          ],
          sellingPrice: 1900,
          isSellingPriceCustom: false,
          createdAt: '',
        },
      ]);
    });
  });

  describe('二手清單 JSON 匯出／匯入與同名時間戳規則', () => {
    const validId1 = BOARD_GAMES[0]?.id ?? 285774;
    const validId2 = BOARD_GAMES[1]?.id ?? 463441;
    const validGameIds = new Set<number>([validId1, validId2]);
    const fixedDate = new Date(2026, 11, 30, 11, 15, 8);

    it('formatTimestampSuffix 產出 yyyy-MM-dd HH:mm:ss 且 buildSecondHandExportFilename 過濾非法檔名字元', () => {
      expect(formatTimestampSuffix(fixedDate)).toBe('2026-12-30 11:15:08');
      expect(buildSecondHandExportFilename('策略/精選:組?', fixedDate)).toBe(
        '二手清單-策略-精選-組--2026-12-30.json',
      );
    });

    it('resolveUniqueImportedBundleName：不重複時維持原名；同名或保留名稱「所有桌遊」自動加上 - yyyy-MM-dd HH:mm:ss', () => {
      const existing: readonly SecondHandBundle[] = [
        {
          id: 'b-1',
          name: '派對精選',
          items: [],
          sellingPrice: 0,
          isSellingPriceCustom: false,
          createdAt: '2026-12-30T01:00:00.000Z',
        },
      ];

      expect(resolveUniqueImportedBundleName('全新清單', existing, fixedDate)).toBe('全新清單');
      expect(resolveUniqueImportedBundleName('派對精選', existing, fixedDate)).toBe(
        '派對精選 - 2026-12-30 11:15:08',
      );
      expect(resolveUniqueImportedBundleName('所有桌遊', existing, fixedDate)).toBe(
        '所有桌遊 - 2026-12-30 11:15:08',
      );

      // 同一秒再次匯入同名清單時應再加序號防撞
      const withStamped: readonly SecondHandBundle[] = [
        ...existing,
        {
          id: 'b-2',
          name: '派對精選 - 2026-12-30 11:15:08',
          items: [],
          sellingPrice: 0,
          isSellingPriceCustom: false,
          createdAt: '2026-12-30T03:15:08.000Z',
        },
      ];
      expect(resolveUniqueImportedBundleName('派對精選', withStamped, fixedDate)).toBe(
        '派對精選 - 2026-12-30 11:15:08 (2)',
      );
    });

    it('匯出 JSON 後可無損重新解析，並正確保留手動售價與過濾無效項目', () => {
      const exported = buildSecondHandListExportPayload({
        name: '經典策略組',
        items: [
          { gameId: validId1, discountPercent: 75, secondHandPrice: 6075 },
          { gameId: validId2, discountPercent: 60, secondHandPrice: 330 },
        ],
        sellingPrice: 6000,
        isSellingPriceCustom: true,
        exportedAt: '2026-12-30T03:15:08.000Z',
      });

      expect(exported.suggestedPrice).toBe(6405);
      expect(exported.sellingPrice).toBe(6000);

      const rawJson = serializeSecondHandListExport(exported);
      const parsed = parseImportedSecondHandList(rawJson, validGameIds);

      expect(parsed).toEqual({
        ok: true,
        name: '經典策略組',
        items: [
          { gameId: validId1, discountPercent: 75, secondHandPrice: 6075 },
          { gameId: validId2, discountPercent: 60, secondHandPrice: 330 },
        ],
        sellingPrice: 6000,
        isSellingPriceCustom: true,
      });
    });

    it('匯入非法 JSON 或缺少必要欄位時回傳清楚繁中錯誤訊息', () => {
      const badSyntax = parseImportedSecondHandList('{invalid', validGameIds);
      expect(badSyntax.ok).toBe(false);

      const missingName = parseImportedSecondHandList(
        JSON.stringify({ version: 1, type: 'second-hand-list', items: [] }),
        validGameIds,
      );
      expect(missingName.ok).toBe(false);

      const wrongType = parseImportedSecondHandList(
        JSON.stringify({ version: 1, type: 'other', name: '測試', items: [] }),
        validGameIds,
      );
      expect(wrongType.ok).toBe(false);
    });
  });
});
