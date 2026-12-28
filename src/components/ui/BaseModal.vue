<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { acquireOverlayLock, releaseOverlayLock } from '@/utils/overlayLock';
import BaseButton from './BaseButton.vue';

/**
 * 基礎無障礙彈跳視窗（BaseModal）
 * 開啟時透過 overlayLock 鎖定後方捲動與操作（inert），支援 Escape 與點擊背景關閉，
 * 內文區塊獨立捲動且阻斷滾輪／觸控穿透至後方頁面。
 */
const props = withDefaults(
  defineProps<{
    /** 是否顯示彈窗 */
    open: boolean;
    /** 彈窗標題（同步作為 aria-label） */
    title: string;
    /** 彈窗內容最大寬度類別 */
    maxWidth?: string;
  }>(),
  {
    maxWidth: 'max-w-[920px]',
  },
);

const emit = defineEmits<{
  /** 請求關閉彈窗事件 */
  close: [];
}>();

/** 彈窗本體參照，開啟時接收鍵盤焦點 */
const panelRef = ref<HTMLElement | null>(null);
/** 對應 overlayLock 重入鎖定的唯一權杖 */
const lockToken = Symbol('base-modal');

/** 監聽 Escape 鍵以關閉彈窗 */
const handleKeydown = (event: KeyboardEvent) => {
  if (!props.open) {
    return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    emit('close');
  }
};

watch(
  () => props.open,
  async (isOpen) => {
    if (typeof window === 'undefined') {
      return;
    }
    if (isOpen) {
      acquireOverlayLock(lockToken);
      window.addEventListener('keydown', handleKeydown);
      await nextTick();
      panelRef.value?.focus({ preventScroll: true });
    } else {
      window.removeEventListener('keydown', handleKeydown);
      releaseOverlayLock(lockToken);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown);
  }
  releaseOverlayLock(lockToken);
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="no-print ds-modal-backdrop p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      @click.self="emit('close')"
      @wheel.self.prevent
      @touchmove.self.prevent
    >
      <div
        ref="panelRef"
        tabindex="-1"
        :class="[
          'ds-card border-border-strong text-text-primary flex max-h-[90dvh] w-full flex-col overflow-hidden shadow-2xl focus:outline-none',
          maxWidth,
        ]"
      >
        <header
          class="border-border-default bg-surface-subtle flex items-center justify-between gap-4 border-b px-5 py-3.5"
        >
          <h2 class="text-text-primary font-serif text-lg font-bold">{{ title }}</h2>
          <BaseButton size="sm" @click="emit('close')">關閉</BaseButton>
        </header>
        <div class="touch-pan-y overflow-y-auto overscroll-contain px-5 py-5 md:px-6">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
