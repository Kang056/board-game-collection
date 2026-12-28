import type { BoardGame, CollectionSummary, DistributionBucket } from '@/types/game';

/**
 * 計算收藏總覽核心統計指標（價格、評分、重量、合輯數等）
 */
export function computeCollectionSummary(games: readonly BoardGame[]): CollectionSummary {
  const totalGames = games.length;
  const bggIds = new Set(games.filter((g) => g.id > 0).map((g) => g.id));

  let totalReleasePriceTWD = 0;
  let totalPurchasePriceTWD = 0;
  let ratingSum = 0;
  let ratingCount = 0;
  let weightSum = 0;
  let weightCount = 0;
  let bundledGameCount = 0;
  let totalBundlePartsCount = 0;
  let latestSnapshotDate = '';

  for (const game of games) {
    totalReleasePriceTWD += game.releasePriceTWD;
    totalPurchasePriceTWD += game.purchasePriceTWD;
    if (game.rating > 0) {
      ratingSum += game.rating;
      ratingCount += 1;
    }
    if (game.weight > 0) {
      weightSum += game.weight;
      weightCount += 1;
    }
    if (game.bundleParts && game.bundleParts.length > 0) {
      bundledGameCount += 1;
      totalBundlePartsCount += game.bundleParts.length;
    }
    if (game.bggSnapshotDate > latestSnapshotDate) {
      latestSnapshotDate = game.bggSnapshotDate;
    }
  }

  return {
    totalGames,
    totalBggEntries: bggIds.size,
    totalReleasePriceTWD,
    totalPurchasePriceTWD,
    averageRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(2)) : 0,
    averageWeight: weightCount > 0 ? Number((weightSum / weightCount).toFixed(2)) : 0,
    bundledGameCount,
    totalBundlePartsCount,
    latestSnapshotDate: latestSnapshotDate || '2026-12-28',
  };
}

/**
 * 計算遊戲類型分布（前 N 名）
 */
export function computeTypeDistribution(
  games: readonly BoardGame[],
  limit = 12,
): DistributionBucket[] {
  const counter = new Map<string, number>();
  for (const game of games) {
    for (const typeLabel of game.types) {
      counter.set(typeLabel, (counter.get(typeLabel) ?? 0) + 1);
    }
  }
  const total = games.length || 1;
  return [...counter.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hant'))
    .slice(0, limit)
    .map(([label, count]) => ({
      label,
      count,
      percentage: Math.round((count / total) * 100),
    }));
}

/**
 * 計算重量（複雜度）三區間分布
 */
export function computeWeightDistribution(games: readonly BoardGame[]): DistributionBucket[] {
  const buckets = [
    { label: '輕度（重量 < 2.0）', count: 0 },
    { label: '中度（重量 2.0–2.99）', count: 0 },
    { label: '重度（重量 ≥ 3.0）', count: 0 },
  ];
  for (const game of games) {
    if (game.weight < 2) {
      const target = buckets[0];
      if (target) target.count += 1;
    } else if (game.weight < 3) {
      const target = buckets[1];
      if (target) target.count += 1;
    } else {
      const target = buckets[2];
      if (target) target.count += 1;
    }
  }
  const total = games.length || 1;
  return buckets.map((b) => ({
    label: b.label,
    count: b.count,
    percentage: Math.round((b.count / total) * 100),
  }));
}

/**
 * 計算 BGG 評分區間分布
 */
export function computeRatingDistribution(games: readonly BoardGame[]): DistributionBucket[] {
  const buckets = [
    { label: '8.0 分以上（殿堂級）', count: 0 },
    { label: '7.5–7.99 分（高評價）', count: 0 },
    { label: '7.0–7.49 分（佳作）', count: 0 },
    { label: '未滿 7.0 分（派對／特色）', count: 0 },
  ];
  for (const game of games) {
    const idx = game.rating >= 8 ? 0 : game.rating >= 7.5 ? 1 : game.rating >= 7 ? 2 : 3;
    const target = buckets[idx];
    if (target) target.count += 1;
  }
  const total = games.length || 1;
  return buckets.map((b) => ({
    label: b.label,
    count: b.count,
    percentage: Math.round((b.count / total) * 100),
  }));
}
