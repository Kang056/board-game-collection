<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useScrollDirection } from '@/composables/useScrollDirection';

/** 外環閱讀進度圓半徑（對應 52×52 viewBox） */
const RING_RADIUS = 22;
/** 外環周長，用於 stroke-dashoffset 精準計算閱讀百分比 */
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const { isScrollingUp } = useScrollDirection();
/** 目前閱讀進度比例（0–1） */
const scrollProgress = ref(0);

/** 依閱讀進度推算 SVG 圓環 stroke-dashoffset */
const dashOffset = computed(() => RING_CIRCUMFERENCE * (1 - scrollProgress.value));

let rafId: number | null = null;

/** 讀取視窗捲動位置並同步外環閱讀進度 */
const flushScrollProgress = () => {
  rafId = null;
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
  const maxScroll = Math.max(
    1,
    document.documentElement.scrollHeight - document.documentElement.clientHeight,
  );
  scrollProgress.value = Math.min(1, Math.max(0, scrollTop / maxScroll));
};

/** 以 requestAnimationFrame 合併高頻捲動／視窗縮放事件，降低重排負擔 */
const scheduleScrollUpdate = () => {
  if (typeof window === 'undefined' || rafId !== null) {
    return;
  }
  rafId = window.requestAnimationFrame(flushScrollProgress);
};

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

onMounted(() => {
  flushScrollProgress();
  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
  window.addEventListener('resize', scheduleScrollUpdate, { passive: true });
});

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener('scroll', scheduleScrollUpdate);
    window.removeEventListener('resize', scheduleScrollUpdate);
  }
});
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
  </Teleport>
</template>
