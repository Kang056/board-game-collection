<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useGsapButtonInteractions } from '@/composables/useMotion';

useGsapButtonInteractions();

interface EmberSeed {
  readonly id: number;
  readonly left: string;
  readonly size: string;
  readonly duration: string;
  readonly delay: string;
  readonly drift: string;
}

const scrollProgress = ref(0);
const cursorX = ref(-400);
const cursorY = ref(-400);
const pointerVisible = ref(false);

const embers: readonly EmberSeed[] = Array.from({ length: 16 }, (_, idx) => ({
  id: idx,
  left: `${((idx * 17 + 5) % 94) + 3}%`,
  size: `${3 + (idx % 4)}px`,
  duration: `${10 + (idx % 8) * 1.6}s`,
  delay: `${(idx % 6) * -1.9}s`,
  drift: `${idx % 2 === 0 ? 28 : -28}px`,
}));

let reducedMotion = false;

const updateScrollProgress = () => {
  const doc = document.documentElement;
  const maxScroll = doc.scrollHeight - window.innerHeight;
  scrollProgress.value =
    maxScroll > 0 ? Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)) : 0;
};

const handleMouseMove = (event: MouseEvent) => {
  if (reducedMotion) {
    return;
  }
  cursorX.value = event.clientX;
  cursorY.value = event.clientY;
  pointerVisible.value = true;
};

const handleMouseLeave = () => {
  pointerVisible.value = false;
};

const handleClick = (event: MouseEvent) => {
  if (reducedMotion) {
    return;
  }
  const ring = document.createElement('span');
  ring.className = 'click-ripple-ring';
  ring.style.left = `${event.clientX}px`;
  ring.style.top = `${event.clientY}px`;
  document.body.appendChild(ring);
  window.setTimeout(() => {
    ring.remove();
  }, 600);
};

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  updateScrollProgress();
  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener('mousemove', handleMouseMove, { passive: true });
  document.addEventListener('mouseleave', handleMouseLeave);
  window.addEventListener('click', handleClick, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateScrollProgress);
  window.removeEventListener('mousemove', handleMouseMove);
  document.removeEventListener('mouseleave', handleMouseLeave);
  window.removeEventListener('click', handleClick);
});
</script>

<template>
  <!-- 頂部閱讀進度條 -->
  <div
    class="no-print bg-surface-panel/60 pointer-events-none fixed top-0 right-0 left-0 z-50 h-[3px]"
    aria-hidden="true"
  >
    <div
      class="from-accent-score via-accent-primary to-accent-hero-gold h-full bg-gradient-to-r transition-[width] duration-100"
      :style="{ width: `${scrollProgress}%` }"
    />
  </div>

  <!-- 滑鼠移動生命樹提燈光暈（僅桌機指標裝置） -->
  <div
    v-if="pointerVisible"
    class="no-print pointer-events-none fixed z-30 hidden h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-22 blur-3xl md:block"
    aria-hidden="true"
    :style="{
      left: `${cursorX}px`,
      top: `${cursorY}px`,
      background:
        'radial-gradient(circle, var(--color-accent-hero-gold) 0%, var(--color-accent-hero-emerald) 45%, transparent 72%)',
    }"
  />

  <!-- 全站漂浮生命樹金色光孢粒子 -->
  <div class="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
    <span
      v-for="ember in embers"
      :key="ember.id"
      class="ember-particle"
      :style="{
        left: ember.left,
        width: ember.size,
        height: ember.size,
        animationDuration: ember.duration,
        animationDelay: ember.delay,
        '--ember-drift': ember.drift,
      }"
    />
  </div>
</template>
