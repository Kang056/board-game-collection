/**
 * Layer 0：全站核心型別契約（零外部依賴）
 * 定義 src/data/games.json 資料模型，以及全站篩選、排序、檢視模式與統計儀表板之介面規範。
 */

/** BoardGameGeek 單項排名條目（總排名或子分類排名） */
export interface GameRank {
  /** 排名類別英文名稱（如 Overall、Strategy、Party） */
  readonly name: string;
  /** 排名名次；尚未取得有效排名時為 null */
  readonly rank: number | null;
}

/** 社群投票推薦或最佳人數區間 */
export interface PlayerRange {
  /** 區間起始人數 */
  readonly min: number;
  /** 區間結束人數；null 代表「以上」（例如 4+） */
  readonly max: number | null;
}

/** 遊戲機制中英文對照條目 */
export interface GameMechanism {
  /** BGG 官方英文機制名稱 */
  readonly en: string;
  /** 本館整理之繁體中文機制譯名 */
  readonly zh: string;
}

/** 外部參考資源超連結項目 */
export interface ExternalLink {
  /** 顯示給使用者的連結標題 */
  readonly label: string;
  /** 目標外部網址（一律搭配 target="_blank" 開啟） */
  readonly url: string;
}

/** 單款桌遊原創繁體中文玩法指南結構 */
export interface GameGuide {
  /** 開局設置與準備步驟說明 */
  readonly setup: string;
  /** 回合／行動步驟流程清單（依序呈現於流程圖卡片） */
  readonly flow: readonly string[];
  /** 遊戲勝利條件與終局結算方向 */
  readonly goal: string;
  /** 版次差異與常見規則易錯提醒 */
  readonly edition: string;
  /** 玩法指南編修與核對狀態說明 */
  readonly status: string;
}

/** 合輯／同系列擴充與角色包細項結構 */
export interface BundlePart {
  /** 項目類型標籤（如 主遊戲、戰役大擴、角色牌組、擴充） */
  readonly kind: string;
  /** 細項中文名稱 */
  readonly name: string;
  /** 細項英文名稱（選填） */
  readonly en?: string | null;
  /** 對應 BGG ID（選填） */
  readonly bggId?: number | null;
  /** 對應 BGG 或官方商品頁面連結（選填） */
  readonly bggUrl?: string | null;
  /** 單項發售價台幣金額；若為套組整包計價則為 null */
  readonly releasePriceTWD: number | null;
  /** 單項購入價台幣金額；若為套組整包計價則為 null */
  readonly purchasePriceTWD: number | null;
  /** 單項 BGG 平均評分（選填） */
  readonly rating?: number | null;
  /** 單項 BGG 複雜度重量（選填） */
  readonly weight?: number | null;
  /** 單項 BGG 評分人數（選填） */
  readonly rated?: number | null;
  /** 單項擴充內容摘要（選填） */
  readonly content?: string;
}

/** 特別版無獨立排名時所引用之一般版排名來源 */
export interface RankSource {
  /** 被引用一般版的 BGG ID */
  readonly id: number;
  /** 被引用一般版名稱 */
  readonly name: string;
  /** 被引用一般版 BGG 連結 */
  readonly url: string;
}

/** 單款館藏桌遊完整唯讀資料模型（對應 games.json 每一筆項目） */
export interface BoardGame {
  /** 館藏原清單流水序號（1 起算） */
  readonly index: number;
  /** BoardGameGeek 唯一正整數 ID */
  readonly id: number;
  /** 繁體中文主標題 */
  readonly cn: string;
  /** 官方英文原名 */
  readonly en: string;
  /** 出版年份 */
  readonly year: number;
  /** 支援最少遊玩人數 */
  readonly minplayers: number;
  /** 支援最多遊玩人數 */
  readonly maxplayers: number;
  /** 最短建議遊玩時間（分鐘） */
  readonly mintime: number;
  /** 最長建議遊玩時間（分鐘） */
  readonly maxtime: number;
  /** 官方建議最低年齡 */
  readonly age: number;
  /** BGG 社群平均評分（滿分 10） */
  readonly rating: number;
  /** BGG 貝氏調整評分（Geek Rating）；無資料時為 null */
  readonly geek: number | null;
  /** BGG 複雜度重量（滿分 5） */
  readonly weight: number;
  /** BGG 評分總人數 */
  readonly rated: number;
  /** BGG 重量投票人數 */
  readonly weightvotes: number;
  /** BGG 評論總則數 */
  readonly comments: number;
  /** BGG 總排名與各子類排名清單 */
  readonly ranks: readonly GameRank[];
  /** 社群投票最佳人數區間清單 */
  readonly best: readonly PlayerRange[];
  /** 社群投票推薦人數區間清單 */
  readonly recommended: readonly PlayerRange[];
  /** 社群人數投票總數 */
  readonly playervotes: number;
  /** 社群投票建議年齡文字 */
  readonly communityage: string;
  /** 遊戲語言依賴度說明 */
  readonly language: string;
  /** 遊戲設計師清單 */
  readonly designer: readonly string[];
  /** 美術插畫家清單 */
  readonly artist: readonly string[];
  /** 發行出版社清單 */
  readonly publishers: readonly string[];
  /** BGG 官方 Type 分類清單 */
  readonly bggtypes: readonly string[];
  /** BGG 官方 Category 分類清單 */
  readonly categories: readonly string[];
  /** 中英文遊戲機制清單 */
  readonly mechanisms: readonly GameMechanism[];
  /** 本館整理之中文類型標籤清單 */
  readonly types: readonly string[];
  /** 遊戲特色繁體中文簡介 */
  readonly intro: string;
  /** 版次、同步來源與核實備註 */
  readonly note: string;
  /** BGG 官方遊戲主頁連結 */
  readonly url: string;
  /** BGG 代表封面原圖頁連結 */
  readonly imagepage: string;
  /** 本地離線靜態封面圖相對路徑（public/img/covers/bgg-{id}.jpg） */
  readonly image: string;
  /** 封面圖片版次說明標籤（選填） */
  readonly imageLabel?: string;
  /** 額外外部參考連結清單 */
  readonly additional: readonly ExternalLink[];
  /** 相容舊版參考價格台幣數值 */
  readonly priceTWD: number;
  /** 相容舊版參考價格顯示文字 */
  readonly priceText: string;
  /** 發售價狀態說明（官方建議售價／代理商定價／購入價代用等） */
  readonly priceStatus: string;
  /** 價格核對與計算明細備註 */
  readonly priceNote: string;
  /** 發售價參考來源連結 */
  readonly priceSource: string;
  /** 核實發售價台幣數值（已納入同系列合輯加總） */
  readonly releasePriceTWD: number;
  /** 發售價格式化顯示文字 */
  readonly releasePriceText: string;
  /** 核實購入價台幣數值（已納入同系列合輯加總） */
  readonly purchasePriceTWD: number;
  /** 使用者是否提供實購價格（false 時以發售價代用） */
  readonly purchaseProvided: boolean;
  /** 購入價格式化顯示文字 */
  readonly purchasePriceText: string;
  /** 購入價來源狀態說明 */
  readonly purchasePriceStatus: string;
  /** 實付金額紀錄（選填） */
  readonly paidTWD?: number;
  /** BGG 官方說明書檔案區連結 */
  readonly rulesFilesURL: string;
  /** 額外官方規則書或教學資源連結清單 */
  readonly rulesLinks: readonly ExternalLink[];
  /** 原創繁體中文玩法指南物件 */
  readonly guide: GameGuide;
  /** 規則書核對狀態說明 */
  readonly rulesStatus: string;
  /** 最近一次 BGG 數據快照核對日期（YYYY-MM-DD） */
  readonly bggSnapshotDate: string;
  /** 同系列擴充／角色包細項清單（合輯卡片專用） */
  readonly bundleParts?: readonly BundlePart[];
  /** 合輯整合內容摘要文字（選填） */
  readonly bundleSummary?: string;
  /** 特別版自身排名資料（選填） */
  readonly editionranks?: readonly GameRank[];
  /** 引用一般版排名來源（選填） */
  readonly rankSource?: RankSource;
  /** 發售價是否採購入價代用標記（選填） */
  readonly releasePriceFallback?: boolean;
  /** 合輯內容純文字清單（選填） */
  readonly bundleContents?: readonly string[];
}

/** 重量複雜度篩選區間（'' 不限 | '1' <2 | '2' 2–2.99 | '3' ≥3） */
export type WeightBucket = '' | '1' | '2' | '3';

/** 清單排序依據（年份新至舊／原清單／評分／總排名／重量／時間） */
export type SortKey = 'index' | 'rating' | 'rank' | 'weight' | 'time' | 'year';

/** 收藏總覽檢視模式（卡片視圖或 21 欄總覽表） */
export type ViewMode = 'cards' | 'table';

/** 收藏總覽多維度篩選與檢視狀態契約 */
export interface FilterState {
  /** 跨欄位模糊搜尋關鍵字 */
  query: string;
  /** 遊戲中文類型篩選（空字串表示全部） */
  type: string;
  /** 遊玩人數篩選（null 表示不限） */
  players: number | null;
  /** 重量複雜度區間篩選 */
  weight: WeightBucket;
  /** 排序方式 */
  sort: SortKey;
  /** 檢視模式 */
  view: ViewMode;
}

/** 全館或子集合之彙整統計摘要指標 */
export interface CollectionSummary {
  /** 主遊戲／獨立系列總款數 */
  readonly totalGames: number;
  /** 不重複有效 BGG 條目總數 */
  readonly totalBggEntries: number;
  /** 發售價台幣合計（含合輯加總） */
  readonly totalReleasePriceTWD: number;
  /** 購入價台幣合計（含合輯加總） */
  readonly totalPurchasePriceTWD: number;
  /** 全體平均 BGG 評分（小數點後兩位） */
  readonly averageRating: number;
  /** 全體平均重量複雜度（小數點後兩位） */
  readonly averageWeight: number;
  /** 包含擴充合輯明細的主系列數量 */
  readonly bundledGameCount: number;
  /** 所有合輯明細項目的總筆數 */
  readonly totalBundlePartsCount: number;
  /** 最新 BGG 數據快照日期 */
  readonly latestSnapshotDate: string;
}

/** 統計儀表板長條圖單一區間分布資料 */
export interface DistributionBucket {
  /** 區間顯示名稱 */
  readonly label: string;
  /** 落入此區間之桌遊款數 */
  readonly count: number;
  /** 佔全體館藏之百分比（0–100 整數） */
  readonly percentage: number;
}
