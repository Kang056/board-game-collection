<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import type { BoardGame } from '@/types/game';

/**
 * 桌遊多選下拉選單元件（R4）
 * 採文件流內（in-flow）展開面板設計，避免在 BaseModal 滾動容器內遭裁切；
 * 並於捕獲階段攔截 Escape 鍵，確保僅收合選單而不誤關外層彈窗。
 */
const props = defineProps<{
  /** 全部可勾選之館藏桌遊清單 */
  games: readonly BoardGame[];
  /** 已勾選之桌遊 BGG ID 清單 */
  modelValue: readonly number[];
}>();

const emit = defineEmits<{
  /** 更新已勾選桌遊 ID 清單 */
  'update:modelValue': [value: readonly number[]];
}>();

const isOpen = ref<boolean>(false);
const containerRef = ref<HTMLElement | null>(null);
const triggerRef = ref<HTMLButtonElement | null>(null);

/** 已選桌遊 ID 快速查詢集合 */
const selectedSet = computed<ReadonlySet<number>>(() => new Set(props.modelValue));

/** 觸發按鈕顯示文字 */
const triggerLabel = computed<string>(() => {
  const count = props.modelValue.length;
  return count === 0 ? '請選擇欲加入的桌遊（可多選）' : `已選擇 ${count} 款桌遊`;
});

/** 切換單款桌遊勾選狀態 */
const toggleGame = (gameId: number): void => {
  if (selectedSet.value.has(gameId)) {
    emit(
      'update:modelValue',
      props.modelValue.filter((id) => id !== gameId),
    );
    return;
  }
  emit('update:modelValue', [...props.modelValue, gameId]);
};

/** 切換下拉展開面板顯示狀態 */
const toggleMenu = (): void => {
  isOpen.value = !isOpen.value;
};

/** 捕獲階段攔截 Escape：僅關閉本多選下拉選單並歸還焦點，阻斷冒泡避免關閉外層 BaseModal */
const handleCaptureKeydown = async (event: KeyboardEvent): Promise<void> => {
  if (event.key !== 'Escape' || !isOpen.value) {
    return;
  }
  event.preventDefault();
  event.stopImmediatePropagation();
  isOpen.value = false;
  await nextTick();
  triggerRef.value?.focus({ preventScroll: true });
};

/** 點擊元件外部時收合下拉面板 */
const handleDocumentClick = (event: MouseEvent): void => {
  if (!isOpen.value) {
    return;
  }
  const target = event.target;
  if (target instanceof Node && containerRef.value && !containerRef.value.contains(target)) {
    isOpen.value = false;
  }
};

/** 掛載與解除全域事件監聽 */
const attachListeners = (): void => {
  if (typeof window === 'undefined') {
    return;
  }
  window.addEventListener('keydown', handleCaptureKeydown, { capture: true });
  window.addEventListener('click', handleDocumentClick);
};

const detachListeners = (): void => {
  if (typeof window === 'undefined') {
    return;
  }
  window.removeEventListener('keydown', handleCaptureKeydown, { capture: true });
  window.removeEventListener('click', handleDocumentClick);
};

watch(isOpen, (open) => {
  if (open) {
    attachListeners();
  } else {
    detachListeners();
  }
});

onBeforeUnmount(() => {
  detachListeners();
});
</script>

<template>
  <div ref="containerRef" class="w-full">
    <button
      ref="triggerRef"
      type="button"
      data-testid="bundle-games-multiselect-trigger"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      class="ds-select flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 text-left"
      @click="toggleMenu"
    >
      <span :class="modelValue.length > 0 ? 'text-text-primary' : 'text-text-muted'">
        {{ triggerLabel }}
      </span>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        :class="[
          'text-text-muted h-4 w-4 shrink-0 transition-transform',
          isOpen ? 'rotate-180' : '',
        ]"
      >
        <path
          d="M6 9L12 15L18 9"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>

    <div
      v-if="isOpen"
      data-testid="bundle-games-multiselect-menu"
      role="listbox"
      aria-multiselectable="true"
      aria-label="選擇欲加入清單的桌遊"
      class="ds-multiselect-panel"
    >
      <label v-for="game in games" :key="game.id" class="ds-multiselect-option">
        <input
          type="checkbox"
          :value="game.id"
          :checked="selectedSet.has(game.id)"
          class="accent-accent-primary h-4 w-4 shrink-0"
          @change="toggleGame(game.id)"
        />
        <span class="truncate tabular-nums">#{{ game.index }} {{ game.cn }}</span>
      </label>
    </div>
  </div>
</template>
