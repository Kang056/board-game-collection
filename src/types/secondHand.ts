import type { BoardGame } from './game';

/**
 * Layer 0：二手開價計算機核心型別契約（僅依賴 ./game，零其他外部依賴）
 * 定義基準價解析、單款定價配置、二手組合清單與 localStorage 持久化資料模型。
 */

/** 預設「所有桌遊」清單識別常數 */
export const ALL_GAMES_LIST_ID = '__all__' as const;

/** 預設折扣百分比（8 折） */
export const DEFAULT_SECOND_HAND_DISCOUNT = 80;

/** 原價基準來源（發售價優先，無有效發售價時降級使用購入價，皆無時為 none） */
export type BasePriceSource = 'release' | 'purchase' | 'none';

/** 解析後之原價基準資訊 */
export interface ResolvedBasePrice {
  /** 原價台幣整數金額（無法核實時為 0） */
  readonly amount: number;
  /** 價格採用來源 */
  readonly source: BasePriceSource;
}

/** 單款桌遊於單一清單內的獨立二手定價設定 */
export interface SecondHandPricingConfig {
  /** 折扣百分比（如 80 代表 8 折，支援小數與整數） */
  readonly discountPercent: number;
  /** 二手開價台幣整數金額（無條件捨去後之整數） */
  readonly secondHandPrice: number;
}

/** 自訂二手組合清單內的單款桌遊項目 */
export interface SecondHandBundleItem {
  /** 對應桌遊之唯一 BGG ID */
  readonly gameId: number;
  /** 該清單獨立設定之折扣百分比 */
  readonly discountPercent: number;
  /** 該清單獨立設定之二手價台幣金額 */
  readonly secondHandPrice: number;
}

/** 自訂二手組合清單完整資料模型 */
export interface SecondHandBundle {
  /** 清單唯一識別 ID */
  readonly id: string;
  /** 清單顯示名稱 */
  readonly name: string;
  /** 清單內各桌遊項目與獨立定價配置 */
  readonly items: readonly SecondHandBundleItem[];
  /** 清單對外售價（未手動覆寫時與建議售價自動同步） */
  readonly sellingPrice: number;
  /** 是否曾經由使用者手動調整售價（true 時不因建議售價變動而覆寫） */
  readonly isSellingPriceCustom: boolean;
  /** 建立時間（ISO 8601 字串） */
  readonly createdAt: string;
}

/** localStorage 持久化根結構（Schema v1） */
export interface SecondHandPersistedState {
  /** 資料結構版本號 */
  readonly version: 1;
  /** 目前作用中之清單識別 ID（ALL_GAMES_LIST_ID 或自訂清單 ID） */
  readonly activeListId: string;
  /** 預設「所有桌遊」清單內各款桌遊的獨立定價配置（Key 為 game.id 字串） */
  readonly allGamesConfigs: Readonly<Record<string, SecondHandPricingConfig>>;
  /** 已建立之所有二手組合清單 */
  readonly bundles: readonly SecondHandBundle[];
}

/** 建立二手組合清單純函式之輸入參數 */
export interface CreateSecondHandBundleParams {
  /** 新清單唯一識別 ID */
  readonly id: string;
  /** 新清單名稱 */
  readonly name: string;
  /** 欲加入清單之桌遊 BGG ID 清單 */
  readonly gameIds: readonly number[];
  /** 館藏桌遊索引對照表（Key 為 BGG ID） */
  readonly gamesById: ReadonlyMap<number, BoardGame>;
  /** 預設「所有桌遊」清單之定價配置，用於初始化新清單內各款桌遊複本 */
  readonly allGamesConfigs: Readonly<Record<string, SecondHandPricingConfig>>;
  /** 建立時間（ISO 8601 字串） */
  readonly createdAt: string;
}

/** 批次套用單款桌遊所屬二手組合清單之輸入參數 */
export interface ApplyGameBundleMembershipParams {
  /** 現有所有二手組合清單 */
  readonly bundles: readonly SecondHandBundle[];
  /** 目標桌遊之 BGG ID */
  readonly gameId: number;
  /** 彈窗確認時已勾選的清單 ID 集合 */
  readonly selectedBundleIds: ReadonlySet<string>;
  /** 當下桌遊項目設定的折扣與二手價草稿（僅帶入新勾選加入的清單） */
  readonly draftConfig: SecondHandPricingConfig;
}

/** 更新指定清單內單款桌遊定價設定之輸入參數 */
export interface UpdateGameConfigParams {
  /** 目前完整持久化狀態 */
  readonly state: SecondHandPersistedState;
  /** 目標清單 ID（ALL_GAMES_LIST_ID 或自訂清單 ID） */
  readonly listId: string;
  /** 目標桌遊之 BGG ID */
  readonly gameId: number;
  /** 新的定價設定 */
  readonly config: SecondHandPricingConfig;
}

/** 手動更新自訂二手組合清單對外售價之輸入參數 */
export interface UpdateBundleSellingPriceParams {
  /** 現有所有二手組合清單 */
  readonly bundles: readonly SecondHandBundle[];
  /** 目標二手組合清單 ID */
  readonly bundleId: string;
  /** 使用者手動設定之新售價 */
  readonly sellingPrice: number;
}

/** 將自訂二手組合清單售價重設為建議售價之輸入參數 */
export interface ResetBundleSellingPriceParams {
  /** 現有所有二手組合清單 */
  readonly bundles: readonly SecondHandBundle[];
  /** 目標二手組合清單 ID */
  readonly bundleId: string;
}

/** 單一二手清單 JSON 匯出／匯入檔案契約（Schema v1） */
export interface SecondHandListExportPayload {
  /** 匯出格式版本號 */
  readonly version: 1;
  /** 檔案類型識別碼 */
  readonly type: 'second-hand-list';
  /** 匯出時間（ISO 8601 字串） */
  readonly exportedAt: string;
  /** 清單名稱 */
  readonly name: string;
  /** 清單內各桌遊項目與獨立定價配置 */
  readonly items: readonly SecondHandBundleItem[];
  /** 建議售價（清單內所有桌遊二手價加總） */
  readonly suggestedPrice: number;
  /** 對外售價 */
  readonly sellingPrice: number;
  /** 是否為手動覆寫對外售價 */
  readonly isSellingPriceCustom: boolean;
}

/** 解析匯入之單一二手清單 JSON 結果型別 */
export type ParseImportedSecondHandListResult =
  | {
      readonly ok: true;
      readonly name: string;
      readonly items: readonly SecondHandBundleItem[];
      readonly sellingPrice: number;
      readonly isSellingPriceCustom: boolean;
    }
  | {
      readonly ok: false;
      readonly error: string;
    };
