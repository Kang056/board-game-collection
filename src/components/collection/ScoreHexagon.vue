<script setup lang="ts">
import { formatNumber } from '@/utils/formatters';

/**
 * 六角形 BGG 平均評分徽章（套用 tokens.css 之 .score-hexagon 裁切與等寬數字對齊）
 */
defineProps<{
  /** BGG 平均評分（滿分 10） */
  rating: number;
}>();
</script>

<template>
  <div
    class="score-hexagon bg-accent-score text-text-primary flex h-[70px] w-[64px] shrink-0 items-center justify-center text-2xl font-bold tabular-nums"
    title="平均評分／10"
  >
    {{ formatNumber(rating, 1) }}
  </div>
</template>
