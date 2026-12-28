<script setup lang="ts">
import { computed, ref } from 'vue';
import StatBarList from '@/components/stats/StatBarList.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import { useCollectionFilter } from '@/composables/useCollectionFilter';
import { useStaggerEntrance } from '@/composables/useMotion';
import { sortBoardGames } from '@/utils/collectionFilter';
import {
  computeRatingDistribution,
  computeTypeDistribution,
  computeWeightDistribution,
} from '@/utils/collectionStats';
import { formatNumber, formatPriceTWD } from '@/utils/formatters';

const { allGames, summary } = useCollectionFilter();

const typeDist = computed(() => computeTypeDistribution(allGames.value, 10));
const weightDist = computed(() => computeWeightDistribution(allGames.value));
const ratingDist = computed(() => computeRatingDistribution(allGames.value));

const topRated = computed(() => sortBoardGames(allGames.value, 'rating').slice(0, 8));
const heaviestGames = computed(() => sortBoardGames(allGames.value, 'weight').slice(0, 8));

const priceDiff = computed(
  () => summary.value.totalReleasePriceTWD - summary.value.totalPurchasePriceTWD,
);

const containerRef = ref<HTMLElement | null>(null);
useStaggerEntrance(containerRef, '[data-animate]');
</script>

<template>
  <div ref="containerRef" class="space-y-6">
    <!-- 核心指標 KPI 卡片（四面八方插入＋文字上方降落） -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <BaseCard data-animate data-animate-dir="left">
        <p data-animate-text class="text-text-muted text-xs">發售價總計（含擴充）</p>
        <p data-animate-text class="text-accent-price mt-1 text-2xl font-bold tabular-nums">
          {{ formatPriceTWD(summary.totalReleasePriceTWD) }}
        </p>
        <p data-animate-fade class="text-text-secondary mt-1 text-xs">
          共 {{ summary.totalGames }} 款主系列（含 {{ summary.bundledGameCount }} 組擴充合輯）
        </p>
      </BaseCard>

      <BaseCard data-animate data-animate-dir="top-left">
        <p data-animate-text class="text-text-muted text-xs">購入價總計（含代用）</p>
        <p data-animate-text class="text-accent-price mt-1 text-2xl font-bold tabular-nums">
          {{ formatPriceTWD(summary.totalPurchasePriceTWD) }}
        </p>
        <p data-animate-fade class="text-text-secondary mt-1 text-xs tabular-nums">
          較發售價合計省下 {{ formatPriceTWD(priceDiff) }}
        </p>
      </BaseCard>

      <BaseCard data-animate data-animate-dir="top-right">
        <p data-animate-text class="text-text-muted text-xs">全收藏平均 BGG 評分</p>
        <p data-animate-text class="text-accent-score mt-1 text-2xl font-bold tabular-nums">
          {{ formatNumber(summary.averageRating, 2) }} / 10
        </p>
        <p data-animate-fade class="text-text-secondary mt-1 text-xs">依最新 BGG 快照統計</p>
      </BaseCard>

      <BaseCard data-animate data-animate-dir="right">
        <p data-animate-text class="text-text-muted text-xs">全收藏平均重量（複雜度）</p>
        <p data-animate-text class="text-accent-warm mt-1 text-2xl font-bold tabular-nums">
          {{ formatNumber(summary.averageWeight, 2) }} / 5
        </p>
        <p data-animate-fade class="text-text-secondary mt-1 text-xs">涵蓋派對輕策至重度策略</p>
      </BaseCard>
    </div>

    <!-- 分布圖表（左下、下方、右下交錯插入） -->
    <div class="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <StatBarList
        data-animate
        data-animate-dir="bottom-left"
        title="BGG 評分區間分布"
        :buckets="ratingDist"
      />
      <StatBarList
        data-animate
        data-animate-dir="bottom"
        title="重量（複雜度）分布"
        :buckets="weightDist"
      />
      <StatBarList
        data-animate
        data-animate-dir="bottom-right"
        title="熱門遊戲類型 Top 10"
        :buckets="typeDist"
      />
    </div>

    <!-- 雙榜單：最高評分 vs 最重策略（左右兩側對向插入） -->
    <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <BaseCard data-animate data-animate-dir="left">
        <h3 data-animate-text class="text-text-primary mb-3 font-serif text-lg font-bold">
          收藏 BGG 平均評分 Top 8
        </h3>
        <ol class="divide-border-default divide-y text-sm">
          <li
            v-for="(game, idx) in topRated"
            :key="game.id"
            data-animate-fade
            class="flex items-center justify-between gap-3 py-2.5"
          >
            <div class="min-w-0">
              <span class="text-text-muted mr-2 text-xs tabular-nums">{{ idx + 1 }}.</span>
              <span class="text-text-primary font-medium">{{ game.cn }}</span>
              <span class="text-text-muted ml-1.5 text-xs">{{ game.en }}</span>
            </div>
            <span class="text-accent-score shrink-0 font-bold tabular-nums">
              {{ formatNumber(game.rating, 2) }}
            </span>
          </li>
        </ol>
      </BaseCard>

      <BaseCard data-animate data-animate-dir="right">
        <h3 data-animate-text class="text-text-primary mb-3 font-serif text-lg font-bold">
          收藏重量（複雜度）Top 8
        </h3>
        <ol class="divide-border-default divide-y text-sm">
          <li
            v-for="(game, idx) in heaviestGames"
            :key="game.id"
            data-animate-fade
            class="flex items-center justify-between gap-3 py-2.5"
          >
            <div class="min-w-0">
              <span class="text-text-muted mr-2 text-xs tabular-nums">{{ idx + 1 }}.</span>
              <span class="text-text-primary font-medium">{{ game.cn }}</span>
              <span class="text-text-muted ml-1.5 text-xs">{{ game.en }}</span>
            </div>
            <span class="text-accent-warm shrink-0 font-bold tabular-nums">
              {{ formatNumber(game.weight, 2) }} / 5
            </span>
          </li>
        </ol>
      </BaseCard>
    </div>
  </div>
</template>
