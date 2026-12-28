<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

const SHOW_THRESHOLD_PX = 240;
const RING_RADIUS = 22;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const isVisible = ref(false);
const scrollProgress = ref(0);

const dashOffset = computed(() => RING_CIRCUMFERENCE * (1 - scrollProgress.value));

const updateScrollState = () => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
  const maxScroll = Math.max(
    1,
    document.documentElement.scrollHeight - document.documentElement.clientHeight,
  );
  scrollProgress.value = Math.min(1, Math.max(0, scrollTop / maxScroll));
  isVisible.value = scrollTop >= SHOW_THRESHOLD_PX;
};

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

onMounted(() => {
  updateScrollState();
  window.addEventListener('scroll', updateScrollState, { passive: true });
  window.addEventListener('resize', updateScrollState, { passive: true });
});

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('scroll', updateScrollState);
    window.removeEventListener('resize', updateScrollState);
  }
});
</script>

<template>
  <Transition
    enter-active-class="transition-all duration-300 ease-out"
    enter-from-class="translate-y-4 scale-90 opacity-0"
    enter-to-class="translate-y-0 scale-100 opacity-100"
    leave-active-class="transition-all duration-200 ease-in"
    leave-from-class="translate-y-0 scale-100 opacity-100"
    leave-to-class="translate-y-4 scale-90 opacity-0"
  >
    <button
      v-show="isVisible"
      type="button"
      data-testid="back-to-top-btn"
      aria-label="回到頂部"
      title="回到頂部"
      class="no-print sheen-overlay border-border-accent/85 bg-surface-panel/92 text-text-primary hover:border-accent-price hover:bg-surface-elevated focus-visible:outline-accent-primary fixed right-4 bottom-5 z-40 inline-flex h-13 w-13 cursor-pointer flex-col items-center justify-center rounded-full border shadow-xl backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 md:right-7 md:bottom-7 md:h-14 md:w-14"
      @click="scrollToTop"
    >
      <!-- 閱讀捲動進度暖金外環 -->
      <svg
        viewBox="0 0 52 52"
        fill="none"
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
      >
        <circle
          cx="26"
          cy="26"
          :r="RING_RADIUS"
          stroke-width="2"
          class="stroke-border-default/70"
        />
        <circle
          cx="26"
          cy="26"
          :r="RING_RADIUS"
          stroke-width="2.2"
          stroke-linecap="round"
          :stroke-dasharray="RING_CIRCUMFERENCE"
          :stroke-dashoffset="dashOffset"
          class="stroke-accent-price transition-[stroke-dashoffset] duration-150"
        />
      </svg>

      <!-- 向上箭頭與 TOP 標示 -->
      <svg
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        class="text-accent-primary relative z-10 h-4 w-4"
      >
        <path
          d="M10 15V5M10 5L5.5 9.5M10 5L14.5 9.5"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span
        class="text-accent-price relative z-10 mt-0.5 text-[10px] leading-none font-bold tracking-wider"
      >
        TOP
      </span>
    </button>
  </Transition>
</template>
