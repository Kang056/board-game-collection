<script setup lang="ts">
import BaseCard from '@/components/ui/BaseCard.vue';
import type { DistributionBucket } from '@/types/game';

/**
 * 統計儀表板水平分布長條圖卡片
 * 使用公共 .ds-bar-track / .ds-bar-fill 與 --bar-scale（GPU scaleX）渲染比例長條，
 * 避免觸發寬度重排（Layout Reflow）。
 */
defineProps<{
  /** 圖表卡片標題 */
  title: string;
  /** 各區間統計資料清單 */
  buckets: readonly DistributionBucket[];
}>();

/** 計算長條圖 GPU 縮放比例（最小保底 0.03 確保極小數值仍具視覺識別） */
const getBarScale = (percentage: number): string =>
  String(Math.min(1, Math.max(percentage / 100, 0.03)));
</script>

<template>
  <BaseCard>
    <h3 data-animate-text class="text-text-primary mb-4 font-serif text-lg font-bold">
      {{ title }}
    </h3>
    <ul class="space-y-3">
      <li v-for="bucket in buckets" :key="bucket.label" data-animate-fade class="space-y-1">
        <div class="flex items-center justify-between text-xs">
          <span class="text-text-secondary">{{ bucket.label }}</span>
          <span class="text-text-primary font-semibold tabular-nums">
            {{ bucket.count }} 款（{{ bucket.percentage }}%）
          </span>
        </div>
        <div class="ds-bar-track">
          <div class="ds-bar-fill" :style="{ '--bar-scale': getBarScale(bucket.percentage) }" />
        </div>
      </li>
    </ul>
  </BaseCard>
</template>
