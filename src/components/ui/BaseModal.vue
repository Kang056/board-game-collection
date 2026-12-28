<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { acquireOverlayLock, releaseOverlayLock } from '@/utils/overlayLock';
import BaseButton from './BaseButton.vue';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    maxWidth?: string;
  }>(),
  {
    maxWidth: 'max-w-[920px]',
  },
);

const emit = defineEmits<{
  close: [];
}>();

const panelRef = ref<HTMLElement | null>(null);
const lockToken = Symbol('base-modal');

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
      class="no-print bg-surface-canvas/85 fixed inset-0 z-50 flex touch-none items-center justify-center overscroll-none p-3 backdrop-blur-xs md:p-6"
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
          'border-border-strong bg-surface-panel text-text-primary flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-xl border shadow-2xl focus:outline-none',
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
