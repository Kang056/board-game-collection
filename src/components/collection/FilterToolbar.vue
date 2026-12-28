<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { useScrollDirection } from '@/composables/useScrollDirection';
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

const TOP_NAV_HEIGHT_PX = 64;
const playerOptions = Array.from({ length: 13 }, (_, index) => index + 1);

const { isHeaderVisible, revealHeader } = useScrollDirection();
const sentinelRef = ref<HTMLElement | null>(null);
const toolbarRef = ref<HTMLElement | null>(null);
const isPinned = ref(false);
const hasFocusWithin = ref(false);
const placeholderHeight = ref(0);

let resizeObserver: ResizeObserver | null = null;

const isToolbarShown = computed(
  () => !isPinned.value || isHeaderVisible.value || hasFocusWithin.value,
);

const updatePinnedState = () => {
  const sentinel = sentinelRef.value;
  if (!sentinel) {
    return;
  }
  const rect = sentinel.getBoundingClientRect();
  isPinned.value = rect.top <= TOP_NAV_HEIGHT_PX;
};

const handleFocusIn = () => {
  hasFocusWithin.value = true;
  if (isPinned.value) {
    revealHeader();
  }
};

const handleFocusOut = (event: FocusEvent) => {
  const toolbar = toolbarRef.value;
  const nextTarget = event.relatedTarget;
  if (toolbar && nextTarget instanceof Node && toolbar.contains(nextTarget)) {
    return;
  }
  hasFocusWithin.value = false;
};

onMounted(() => {
  if (typeof window === 'undefined') {
    return;
  }
  updatePinnedState();
  window.addEventListener('scroll', updatePinnedState, { passive: true });
  window.addEventListener('resize', updatePinnedState, { passive: true });

  const toolbar = toolbarRef.value;
  if (toolbar) {
    placeholderHeight.value = toolbar.offsetHeight;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) {
          placeholderHeight.value = Math.ceil(
            entry.borderBoxSize[0]?.blockSize ?? toolbar.offsetHeight,
          );
        }
      });
      resizeObserver.observe(toolbar);
    }
  }
});

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('scroll', updatePinnedState);
    window.removeEventListener('resize', updatePinnedState);
  }
  resizeObserver?.disconnect();
  resizeObserver = null;
});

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
  <!-- 哨兵與等高佔位：捲動超過原位切入 fixed 時避免下方卡片版面跳動 -->
  <div
    ref="sentinelRef"
    class="no-print"
    :style="isPinned ? { minHeight: `${placeholderHeight}px` } : undefined"
  >
    <div
      ref="toolbarRef"
      data-testid="filter-toolbar"
      :data-pinned="isPinned ? 'true' : 'false'"
      :data-toolbar-visible="isToolbarShown ? 'true' : 'false'"
      :class="[
        'no-print border-border-default transition-all duration-300 ease-out',
        isPinned
          ? [
              'border-border-accent/60 bg-surface-canvas/94 fixed inset-x-0 top-16 z-30 border-b shadow-xl backdrop-blur-md',
              isToolbarShown
                ? 'pointer-events-auto translate-y-0 opacity-100'
                : 'pointer-events-none -translate-y-[calc(100%+72px)] opacity-0',
            ]
          : 'bg-surface-canvas/95 relative z-20 border-b backdrop-blur-xs',
      ]"
      @focusin="handleFocusIn"
      @focusout="handleFocusOut"
    >
      <div
        :class="[
          'flex flex-wrap items-center gap-2.5 py-3.5',
          isPinned ? 'mx-auto max-w-[1430px] px-4 md:px-6' : '',
        ]"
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
    </div>
  </div>
</template>
