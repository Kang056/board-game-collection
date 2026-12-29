<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import { useScrollDirection } from '@/composables/useScrollDirection';
import type { SortKey, ViewMode, WeightBucket } from '@/types/game';
import { acquireOverlayLock, releaseOverlayLock } from '@/utils/overlayLock';

const props = defineProps<{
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

const { isHeaderVisible, isScrollingUp, revealHeader } = useScrollDirection();
const sentinelRef = ref<HTMLElement | null>(null);
const toolbarRef = ref<HTMLElement | null>(null);
const mobileDrawerRef = ref<HTMLElement | null>(null);
const isPinned = ref(false);
const hasFocusWithin = ref(false);
const placeholderHeight = ref(0);
const isMobileDrawerOpen = ref(false);
const mobileFilterLockToken = Symbol('mobile-filter-drawer');

let resizeObserver: ResizeObserver | null = null;

/** 判斷是否已套用任一非預設篩選或排序條件，供手機版過濾 Icon 提示圓點使用 */
const hasActiveFilters = computed(
  () =>
    props.query.trim().length > 0 ||
    props.type.length > 0 ||
    props.players !== null ||
    props.weight !== '' ||
    props.sort !== 'year',
);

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

const openMobileDrawer = () => {
  isMobileDrawerOpen.value = true;
};

const closeMobileDrawer = () => {
  isMobileDrawerOpen.value = false;
};

const handleMobileKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isMobileDrawerOpen.value) {
    event.preventDefault();
    closeMobileDrawer();
  }
};

watch(isMobileDrawerOpen, async (open) => {
  if (typeof window === 'undefined') {
    return;
  }
  if (open) {
    acquireOverlayLock(mobileFilterLockToken);
    window.addEventListener('keydown', handleMobileKeydown);
    await nextTick();
    mobileDrawerRef.value?.focus({ preventScroll: true });
  } else {
    window.removeEventListener('keydown', handleMobileKeydown);
    releaseOverlayLock(mobileFilterLockToken);
  }
});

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
    window.removeEventListener('keydown', handleMobileKeydown);
  }
  releaseOverlayLock(mobileFilterLockToken);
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
  <!-- 桌機版（md 以上）：維持原智慧吸頂篩選列邏輯；手機版預設收合改以向上滑動浮動過濾 Icon 展開 -->
  <div
    ref="sentinelRef"
    class="no-print ds-filter-placeholder hidden md:block"
    :style="isPinned ? { '--filter-placeholder-height': `${placeholderHeight}px` } : undefined"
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
              'ds-filter-bar-pinned',
              isToolbarShown
                ? 'pointer-events-auto translate-y-0 opacity-100'
                : 'pointer-events-none -translate-y-[calc(100%+72px)] opacity-0',
            ]
          : 'bg-surface-canvas/95 relative z-20 border-b backdrop-blur-xs',
      ]"
      @focusin="handleFocusIn"
      @focusout="handleFocusOut"
    >
      <div :class="['flex flex-wrap items-center gap-2.5 py-3.5', isPinned ? 'ds-container' : '']">
        <input
          :value="query"
          type="search"
          aria-label="搜尋桌遊"
          placeholder="搜尋中英名稱、類型或機制"
          class="ds-input w-full sm:w-64"
          @input="handleQueryInput"
        />

        <select :value="type" aria-label="遊戲類型" class="ds-select" @change="handleTypeChange">
          <option value="">全部類型</option>
          <option v-for="t in availableTypes" :key="t" :value="t">{{ t }}</option>
        </select>

        <select
          :value="players ?? ''"
          aria-label="人數"
          class="ds-select"
          @change="handlePlayersChange"
        >
          <option value="">不限人數</option>
          <option v-for="count in playerOptions" :key="count" :value="count">{{ count }}人</option>
        </select>

        <select :value="weight" aria-label="重量" class="ds-select" @change="handleWeightChange">
          <option value="">全部重量</option>
          <option value="1">重量低於 2</option>
          <option value="2">重量 2 至未滿 3</option>
          <option value="3">重量 3 以上</option>
        </select>

        <select :value="sort" aria-label="排序" class="ds-select" @change="handleSortChange">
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

  <!-- 手機版（< 768px）：預設隱藏，偵測到頁面往上滑動時顯示右下角過濾 Icon 按鈕 -->
  <Teleport to="body">
    <Transition
      enter-active-class="transition-all duration-300 ease-out"
      enter-from-class="translate-y-4 scale-90 opacity-0"
      enter-to-class="translate-y-0 scale-100 opacity-100"
      leave-active-class="transition-all duration-200 ease-in"
      leave-from-class="translate-y-0 scale-100 opacity-100"
      leave-to-class="translate-y-4 scale-90 opacity-0"
    >
      <button
        v-show="isScrollingUp && !isMobileDrawerOpen"
        type="button"
        data-testid="mobile-filter-toggle"
        aria-label="開啟篩選面板"
        :aria-expanded="isMobileDrawerOpen"
        aria-controls="mobile-filter-drawer"
        title="篩選條件"
        class="no-print sheen-overlay ds-fab ds-fab-filter md:hidden"
        @click="openMobileDrawer"
      >
        <span v-if="hasActiveFilters" class="ds-fab-indicator" aria-hidden="true" />
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" class="text-accent-primary h-5 w-5">
          <path
            d="M3 5h14M6 10h8M8.5 15h3"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span class="text-accent-price mt-0.5 text-[10px] leading-none font-bold tracking-wider">
          篩選
        </span>
      </button>
    </Transition>

    <!-- 手機版篩選抽屜面板（含關閉 Icon 按鈕，點擊關閉即收起） -->
    <Transition
      enter-active-class="transition-opacity duration-250 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isMobileDrawerOpen"
        data-testid="mobile-filter-backdrop"
        class="no-print ds-modal-backdrop md:hidden"
        @click.self="closeMobileDrawer"
        @wheel.self.prevent
        @touchmove.self.prevent
      >
        <aside
          id="mobile-filter-drawer"
          ref="mobileDrawerRef"
          data-testid="mobile-filter-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="篩選與排序控制列"
          tabindex="-1"
          class="ds-drawer-panel"
        >
          <div class="ds-drawer-header">
            <h2 class="text-text-primary font-serif text-base font-bold">篩選與排序</h2>
            <button
              type="button"
              data-testid="mobile-filter-close"
              aria-label="關閉篩選控制列"
              class="ds-drawer-close"
              @click="closeMobileDrawer"
            >
              ✕
            </button>
          </div>

          <div class="flex-1 touch-pan-y space-y-3 overflow-y-auto overscroll-contain p-4">
            <label class="block space-y-1">
              <span class="text-text-muted block text-xs">關鍵字搜尋</span>
              <input
                :value="query"
                type="search"
                aria-label="手機版搜尋桌遊"
                placeholder="搜尋中英名稱、類型或機制"
                class="ds-input w-full"
                @input="handleQueryInput"
              />
            </label>

            <label class="block space-y-1">
              <span class="text-text-muted block text-xs">遊戲類型</span>
              <select
                :value="type"
                aria-label="手機版遊戲類型"
                class="ds-select w-full"
                @change="handleTypeChange"
              >
                <option value="">全部類型</option>
                <option v-for="t in availableTypes" :key="t" :value="t">{{ t }}</option>
              </select>
            </label>

            <label class="block space-y-1">
              <span class="text-text-muted block text-xs">遊玩人數</span>
              <select
                :value="players ?? ''"
                aria-label="手機版人數"
                class="ds-select w-full"
                @change="handlePlayersChange"
              >
                <option value="">不限人數</option>
                <option v-for="count in playerOptions" :key="count" :value="count">
                  {{ count }}人
                </option>
              </select>
            </label>

            <label class="block space-y-1">
              <span class="text-text-muted block text-xs">重量（複雜度）</span>
              <select
                :value="weight"
                aria-label="手機版重量"
                class="ds-select w-full"
                @change="handleWeightChange"
              >
                <option value="">全部重量</option>
                <option value="1">重量低於 2</option>
                <option value="2">重量 2 至未滿 3</option>
                <option value="3">重量 3 以上</option>
              </select>
            </label>

            <label class="block space-y-1">
              <span class="text-text-muted block text-xs">排序方式</span>
              <select
                :value="sort"
                aria-label="手機版排序"
                class="ds-select w-full"
                @change="handleSortChange"
              >
                <option value="year">年份新至舊（預設）</option>
                <option value="index">原清單順序</option>
                <option value="rating">評分高至低</option>
                <option value="rank">總排名優先</option>
                <option value="weight">重量高至低</option>
                <option value="time">最長時間短至長</option>
              </select>
            </label>

            <div class="space-y-1.5 pt-1">
              <span class="text-text-muted block text-xs">檢視與工具</span>
              <div class="grid grid-cols-2 gap-2">
                <BaseButton :active="view === 'cards'" @click="emit('update:view', 'cards')">
                  卡片
                </BaseButton>
                <BaseButton :active="view === 'table'" @click="emit('update:view', 'table')">
                  總覽表
                </BaseButton>
                <BaseButton @click="emit('exportCsv')">匯出 CSV</BaseButton>
                <BaseButton @click="emit('print')">列印</BaseButton>
              </div>
            </div>
          </div>

          <div class="ds-drawer-footer flex items-center gap-2">
            <BaseButton variant="ghost" class="flex-1" @click="emit('reset')">重設條件</BaseButton>
            <BaseButton variant="primary" class="flex-1" @click="closeMobileDrawer">
              套用並關閉
            </BaseButton>
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>
