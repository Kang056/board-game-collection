<script setup lang="ts">
import gsap from 'gsap';
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import BrandLogo from '@/components/ui/BrandLogo.vue';
import { acquireOverlayLock, releaseOverlayLock } from '@/utils/overlayLock';

const props = defineProps<{
  visible: boolean;
  label: string;
}>();

const stageRef = ref<HTMLElement | null>(null);
const lockToken = Symbol('route-transition-loader');
let ctx: gsap.Context | null = null;

const BLOCKED_LOADING_KEYS = new Set([
  ' ',
  'Spacebar',
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  'Tab',
  'Enter',
]);

const handleLoadingKeydown = (event: KeyboardEvent) => {
  if (!props.visible) {
    return;
  }
  if (BLOCKED_LOADING_KEYS.has(event.key)) {
    event.preventDefault();
    event.stopPropagation();
  }
};

const syncLoadingLock = (isVisible: boolean) => {
  if (typeof window === 'undefined') {
    return;
  }
  if (isVisible) {
    acquireOverlayLock(lockToken);
    window.addEventListener('keydown', handleLoadingKeydown, { capture: true });
  } else {
    window.removeEventListener('keydown', handleLoadingKeydown, { capture: true });
    releaseOverlayLock(lockToken);
  }
};

const runLogoEntrance = async () => {
  ctx?.revert();
  ctx = null;
  if (!props.visible) {
    return;
  }
  await nextTick();
  const stage = stageRef.value;
  if (!stage) {
    return;
  }
  stage.focus({ preventScroll: true });
  const prefersReduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    return;
  }

  ctx = gsap.context(() => {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from('[data-logo-ribbon]', {
      scale: 0.72,
      opacity: 0,
      transformOrigin: '50% 65%',
      duration: 0.48,
    })
      .from(
        '[data-logo-wing]',
        {
          rotation: -18,
          scale: 0.75,
          opacity: 0,
          transformOrigin: '48% 68%',
          stagger: 0.06,
          duration: 0.45,
          ease: 'back.out(1.5)',
        },
        '-=0.28',
      )
      .from(
        '[data-logo-page]',
        {
          rotation: 16,
          scale: 0.8,
          opacity: 0,
          transformOrigin: '50% 72%',
          stagger: 0.06,
          duration: 0.42,
        },
        '-=0.38',
      )
      .from('[data-logo-tail]', { y: -8, opacity: 0, stagger: 0.05, duration: 0.3 }, '-=0.25')
      .from(
        '[data-logo-core]',
        {
          scale: 0,
          rotation: -45,
          opacity: 0,
          transformOrigin: '50% 50%',
          duration: 0.45,
          ease: 'back.out(2)',
        },
        '-=0.22',
      );
  }, stage);
};

watch(
  () => props.visible,
  (isVisible) => {
    syncLoadingLock(isVisible);
    void runLogoEntrance();
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  syncLoadingLock(false);
  ctx?.revert();
  ctx = null;
});
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-250"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-350"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="visible"
        ref="stageRef"
        role="status"
        aria-live="polite"
        aria-modal="true"
        aria-busy="true"
        tabindex="-1"
        data-testid="route-loader"
        class="no-print bg-surface-canvas/95 fixed inset-0 z-[70] flex touch-none flex-col items-center justify-center overscroll-none px-6 backdrop-blur-md select-none focus:outline-none"
        @wheel.prevent
        @touchmove.prevent
        @pointerdown.stop
      >
        <!-- =========================================================
             以桌遊圖書館生命樹 Logo 為主角之 4 層古森暖金 Loading 舞台
             Layer 1: 翠綠樹冠與暖金樹脈柔和脈衝底光
             Layer 2: 精密六角幾何星環（順時針緩轉）
             Layer 3: BrandLogo 生命樹核心（GSAP 綻放演繹＋懸浮呼吸）
             Layer 4: 逆時針星軌三色光孢環（翠綠 / 翡翠 / 暖金）
             ========================================================= -->
        <div class="relative flex h-52 w-52 items-center justify-center sm:h-56 sm:w-56">
          <!-- Layer 1：古森翡翠與暖金柔和脈衝底光 -->
          <div
            data-loader-layer="1"
            class="animate-hero-aura from-accent-primary/28 via-accent-score/22 to-accent-price/26 pointer-events-none absolute inset-4 z-[1] rounded-full bg-gradient-to-br blur-2xl"
          />

          <!-- Layer 2：六角幾何精工外環（順時針緩轉） -->
          <svg
            data-loader-layer="2"
            viewBox="0 0 200 200"
            fill="none"
            aria-hidden="true"
            class="animate-orbit-slow pointer-events-none absolute inset-0 z-[2] h-full w-full"
          >
            <circle
              cx="100"
              cy="100"
              r="92"
              stroke="var(--color-accent-primary)"
              stroke-opacity="0.28"
              stroke-width="1.5"
              stroke-dasharray="6 10"
            />
            <polygon
              points="100,12 176,56 176,144 100,188 24,144 24,56"
              stroke="var(--color-accent-primary)"
              stroke-opacity="0.45"
              stroke-width="1.5"
              stroke-linejoin="round"
            />
            <path
              d="M 100 18 A 82 82 0 0 1 171 59"
              stroke="var(--color-accent-primary)"
              stroke-width="3"
              stroke-linecap="round"
            />
            <path
              d="M 171 141 A 82 82 0 0 1 100 182"
              stroke="var(--color-accent-score)"
              stroke-width="3"
              stroke-linecap="round"
            />
            <path
              d="M 29 141 A 82 82 0 0 1 29 59"
              stroke="var(--color-accent-price)"
              stroke-width="3"
              stroke-linecap="round"
            />
          </svg>

          <!-- Layer 3：桌遊圖書館 BrandLogo 主角 -->
          <div
            data-loader-layer="3"
            class="animate-hero-float relative z-[3] flex items-center justify-center drop-shadow-2xl"
          >
            <BrandLogo size="xl" />
          </div>

          <!-- Layer 4：逆時針古森三色光孢星軌 -->
          <div
            data-loader-layer="4"
            class="animate-orbit-ccw-slow border-border-accent/60 pointer-events-none absolute inset-3 z-[4] rounded-full border border-dashed"
          >
            <span
              class="bg-accent-primary absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full"
            />
            <span
              class="bg-accent-score absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full"
            />
            <span
              class="bg-accent-price absolute top-1/2 -right-1 h-2 w-2 -translate-y-1/2 rounded-full"
            />
          </div>
        </div>

        <p class="text-text-primary mt-4 font-serif text-lg font-bold tracking-wide">
          {{ label }}
        </p>
        <p class="text-accent-primary mt-1 text-xs tracking-[0.2em] uppercase">
          BOARD GAME LIBRARY
        </p>

        <!-- 2 秒古森暖金流光進度條 -->
        <div
          class="border-border-strong bg-surface-elevated mt-4 h-1.5 w-60 overflow-hidden rounded-full border"
        >
          <div
            class="animate-loader-fill from-accent-score via-accent-primary to-accent-price h-full w-full bg-gradient-to-r"
          />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
