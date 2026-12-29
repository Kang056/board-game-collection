<script setup lang="ts">
import { useScrollDirection } from '@/composables/useScrollDirection';

const { isScrollingUp } = useScrollDirection();

/** 平滑捲動回到頁面頂端（自動尊重 prefers-reduced-motion） */
const scrollToTop = () => {
  if (typeof window === 'undefined') {
    return;
  }
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({
    top: 0,
    behavior: prefersReduced ? 'auto' : 'smooth',
  });
};
</script>

<template>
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
        v-show="isScrollingUp"
        type="button"
        data-testid="back-to-top-btn"
        aria-label="回到頂部"
        title="回到頂部"
        class="no-print sheen-overlay ds-fab ds-fab-top"
        @click="scrollToTop"
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" class="h-5 w-5">
          <path
            d="M6.5 14.5L12 9L17.5 14.5"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </Transition>
  </Teleport>
</template>
