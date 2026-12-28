/**
 * Layer 0：全站核心型別契約（零依賴）
 * 對應 src/data/games.json 與全站篩選、排序、統計之資料結構
 */

export interface GameRank {
  readonly name: string;
  readonly rank: number | null;
}

export interface PlayerRange {
  readonly min: number;
  readonly max: number | null;
}

export interface GameMechanism {
  readonly en: string;
  readonly zh: string;
}

export interface ExternalLink {
  readonly label: string;
  readonly url: string;
}

export interface GameGuide {
  readonly setup: string;
  readonly flow: readonly string[];
  readonly goal: string;
  readonly edition: string;
  readonly status: string;
}

export interface BundlePart {
  readonly kind: string;
  readonly name: string;
  readonly en?: string | null;
  readonly bggId?: number | null;
  readonly bggUrl?: string | null;
  readonly releasePriceTWD: number | null;
  readonly purchasePriceTWD: number | null;
  readonly rating?: number | null;
  readonly weight?: number | null;
  readonly rated?: number | null;
  readonly content?: string;
}

export interface RankSource {
  readonly id: number;
  readonly name: string;
  readonly url: string;
}

export interface BoardGame {
  readonly index: number;
  readonly id: number;
  readonly cn: string;
  readonly en: string;
  readonly year: number;
  readonly minplayers: number;
  readonly maxplayers: number;
  readonly mintime: number;
  readonly maxtime: number;
  readonly age: number;
  readonly rating: number;
  readonly geek: number | null;
  readonly weight: number;
  readonly rated: number;
  readonly weightvotes: number;
  readonly comments: number;
  readonly ranks: readonly GameRank[];
  readonly best: readonly PlayerRange[];
  readonly recommended: readonly PlayerRange[];
  readonly playervotes: number;
  readonly communityage: string;
  readonly language: string;
  readonly designer: readonly string[];
  readonly artist: readonly string[];
  readonly publishers: readonly string[];
  readonly bggtypes: readonly string[];
  readonly categories: readonly string[];
  readonly mechanisms: readonly GameMechanism[];
  readonly types: readonly string[];
  readonly intro: string;
  readonly note: string;
  readonly url: string;
  readonly imagepage: string;
  readonly image: string;
  readonly imageLabel?: string;
  readonly additional: readonly ExternalLink[];
  readonly priceTWD: number;
  readonly priceText: string;
  readonly priceStatus: string;
  readonly priceNote: string;
  readonly priceSource: string;
  readonly releasePriceTWD: number;
  readonly releasePriceText: string;
  readonly purchasePriceTWD: number;
  readonly purchaseProvided: boolean;
  readonly purchasePriceText: string;
  readonly purchasePriceStatus: string;
  readonly paidTWD?: number;
  readonly rulesFilesURL: string;
  readonly rulesLinks: readonly ExternalLink[];
  readonly guide: GameGuide;
  readonly rulesStatus: string;
  readonly bggSnapshotDate: string;
  readonly bundleParts?: readonly BundlePart[];
  readonly bundleSummary?: string;
  readonly editionranks?: readonly GameRank[];
  readonly rankSource?: RankSource;
  readonly releasePriceFallback?: boolean;
  readonly bundleContents?: readonly string[];
}

export type WeightBucket = '' | '1' | '2' | '3';

export type SortKey = 'index' | 'rating' | 'rank' | 'weight' | 'time' | 'year';

export type ViewMode = 'cards' | 'table';

export interface FilterState {
  query: string;
  type: string;
  players: number | null;
  weight: WeightBucket;
  sort: SortKey;
  view: ViewMode;
}

export interface CollectionSummary {
  readonly totalGames: number;
  readonly totalBggEntries: number;
  readonly totalReleasePriceTWD: number;
  readonly totalPurchasePriceTWD: number;
  readonly averageRating: number;
  readonly averageWeight: number;
  readonly bundledGameCount: number;
  readonly totalBundlePartsCount: number;
  readonly latestSnapshotDate: string;
}

export interface DistributionBucket {
  readonly label: string;
  readonly count: number;
  readonly percentage: number;
}
