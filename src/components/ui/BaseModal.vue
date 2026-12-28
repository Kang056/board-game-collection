<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue';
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

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.open) {
    emit('close');
  }
};

watch(
  () => props.open,
  (isOpen) => {
    if (typeof document === 'undefined') {
      return;
    }
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeydown);
    } else {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeydown);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = '';
    window.removeEventListener('keydown', handleKeydown);
  }
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="no-print bg-surface-canvas/85 fixed inset-0 z-50 flex items-center justify-center p-3 backdrop-blur-xs md:p-6"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      @click.self="emit('close')"
    >
      <div
        :class="[
          'border-border-strong bg-surface-panel text-text-primary flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-xl border shadow-2xl',
          maxWidth,
        ]"
      >
        <header
          class="border-border-default bg-surface-subtle flex items-center justify-between gap-4 border-b px-5 py-3.5"
        >
          <h2 class="text-text-primary font-serif text-lg font-bold">{{ title }}</h2>
          <BaseButton size="sm" @click="emit('close')">關閉</BaseButton>
        </header>
        <div class="overflow-y-auto px-5 py-5 md:px-6">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
