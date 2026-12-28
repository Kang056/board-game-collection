<script setup lang="ts">
import BaseButton from '@/components/ui/BaseButton.vue';
import type { SortKey, ViewMode, WeightBucket } from '@/types/game';

defineProps<{
  query: string;
  type: string;
  players: number | null;
  weight: WeightBucket;
  sort: SortKey;
  view: ViewMode;
  availableTypes: readonly string[];
}>();

const emit = defineEmits<{
  'update:query': [value: string];
  'update:type': [value: string];
  'update:players': [value: number | null];
  'update:weight': [value: WeightBucket];
  'update:sort': [value: SortKey];
  'update:view': [value: ViewMode];
  exportCsv: [];
  print: [];
  reset: [];
}>();

const playerOptions = Array.from({ length: 13 }, (_, index) => index + 1);

const handleQueryInput = (event: Event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }
  emit('update:query', target.value);
};

const handleTypeChange = (event: Event) => {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) {
    return;
  }
  emit('update:type', target.value);
};

const handlePlayersChange = (event: Event) => {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) {
    return;
  }
  emit('update:players', target.value ? Number(target.value) : null);
};

const handleWeightChange = (event: Event) => {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) {
    return;
  }
  const value = target.value;
  if (value === '' || value === '1' || value === '2' || value === '3') {
    emit('update:weight', value);
  }
};

const handleSortChange = (event: Event) => {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) {
    return;
  }
  const value = target.value;
  if (
    value === 'index' ||
    value === 'rating' ||
    value === 'rank' ||
    value === 'weight' ||
    value === 'time' ||
    value === 'year'
  ) {
    emit('update:sort', value);
  }
};
</script>

<template>
  <div
    class="no-print border-border-default bg-surface-canvas/95 z-20 flex flex-wrap items-center gap-2.5 border-b py-4 backdrop-blur-xs md:sticky md:top-0"
  >
    <input
      :value="query"
      type="search"
      aria-label="搜尋桌遊"
      placeholder="搜尋中英名稱、類型或機制"
      class="border-border-strong bg-surface-elevated text-text-primary placeholder:text-text-muted focus:border-accent-primary min-h-10 w-full rounded-md border px-3 py-2 text-sm focus:outline-none sm:w-64"
      @input="handleQueryInput"
    />

    <select
      :value="type"
      aria-label="遊戲類型"
      class="border-border-strong bg-surface-elevated text-text-primary focus:border-accent-primary min-h-10 rounded-md border px-3 py-2 text-sm focus:outline-none"
      @change="handleTypeChange"
    >
      <option value="">全部類型</option>
      <option v-for="t in availableTypes" :key="t" :value="t">{{ t }}</option>
    </select>

    <select
      :value="players ?? ''"
      aria-label="人數"
      class="border-border-strong bg-surface-elevated text-text-primary focus:border-accent-primary min-h-10 rounded-md border px-3 py-2 text-sm focus:outline-none"
      @change="handlePlayersChange"
    >
      <option value="">不限人數</option>
      <option v-for="count in playerOptions" :key="count" :value="count">{{ count }}人</option>
    </select>

    <select
      :value="weight"
      aria-label="重量"
      class="border-border-strong bg-surface-elevated text-text-primary focus:border-accent-primary min-h-10 rounded-md border px-3 py-2 text-sm focus:outline-none"
      @change="handleWeightChange"
    >
      <option value="">全部重量</option>
      <option value="1">重量低於 2</option>
      <option value="2">重量 2 至未滿 3</option>
      <option value="3">重量 3 以上</option>
    </select>

    <select
      :value="sort"
      aria-label="排序"
      class="border-border-strong bg-surface-elevated text-text-primary focus:border-accent-primary min-h-10 rounded-md border px-3 py-2 text-sm focus:outline-none"
      @change="handleSortChange"
    >
      <option value="year">年份新至舊（預設）</option>
      <option value="index">原清單順序</option>
      <option value="rating">評分高至低</option>
      <option value="rank">總排名優先</option>
      <option value="weight">重量高至低</option>
      <option value="time">最長時間短至長</option>
    </select>

    <div class="flex flex-wrap gap-2">
      <BaseButton :active="view === 'cards'" @click="emit('update:view', 'cards')">
        卡片
      </BaseButton>
      <BaseButton :active="view === 'table'" @click="emit('update:view', 'table')">
        總覽表
      </BaseButton>
      <BaseButton @click="emit('exportCsv')">匯出 CSV</BaseButton>
      <BaseButton @click="emit('print')">列印</BaseButton>
      <BaseButton variant="ghost" @click="emit('reset')">重設</BaseButton>
    </div>
  </div>
</template>
