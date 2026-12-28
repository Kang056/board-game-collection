<script setup lang="ts">
import BaseCard from '@/components/ui/BaseCard.vue';
import type { DistributionBucket } from '@/types/game';

defineProps<{
  title: string;
  buckets: readonly DistributionBucket[];
}>();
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
        <div class="bg-surface-subtle h-2.5 w-full overflow-hidden rounded-full">
          <div
            class="bg-accent-primary h-full rounded-full transition-all duration-300"
            :style="{ width: `${Math.max(bucket.percentage, 3)}%` }"
          />
        </div>
      </li>
    </ul>
  </BaseCard>
</template>
