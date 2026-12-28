<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useGsapButtonInteractions } from '@/composables/useMotion';

/** 啟用全站按鈕與導覽連結的 GSAP 磁吸與彈性按壓互動 */
useGsapButtonInteractions();

/** 漂浮生命樹金色光孢粒子的初始視覺參數 */
interface EmberSeed {
  readonly id: number;
  readonly left: string;
  readonly size: string;
  readonly duration: string;
  readonly delay: string;
  readonly drift: string;
}

/** 目前閱讀捲動進度比例（0–1），透過 CSS 變數 --scroll-scale 驅動 GPU scaleX */
const scrollScale = ref(0);
/** 桌機指標游標 X 座標（px），透過 --cursor-x 驅動 GPU translate3d */
const cursorX = ref(-400);
/** 桌機指標游標 Y 座標（px），透過 --cursor-y 驅動 GPU translate3d */
const cursorY = ref(-400);
/** 游標是否位於視窗內且啟用跟隨光暈 */
const pointerVisible = ref(false);

/** 固定 16 顆確定性分佈之金色光孢種子（避免 SSR/CSR 隨機差異） */
const embers: readonly EmberSeed[] = Array.from({ length: 16 }, (_, idx) => ({
  id: idx,
  left: `${((idx * 17 + 5) % 94) + 3}%`,
  size: `${3 + (idx % 4)}px`,
  duration: `${10 + (idx % 8) * 1.6}s`,
  delay: `${(idx % 6) * -1.9}s`,
  drift: `${idx % 2 === 0 ? 28 : -28}px`,
}));

let reducedMotion = false;
let scrollRafId: number | null = null;
let pointerRafId: number | null = null;
let pendingPointerX = -400;
let pendingPointerY = -400;

/** 計算目前視窗捲動進度（0–1），僅於 rAF 內執行避免高頻重排 */
const flushScrollProgress = () => {
  scrollRafId = null;
  const doc = document.documentElement;
  const maxScroll = doc.scrollHeight - window.innerHeight;
  scrollScale.value = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
};

/** 以 requestAnimationFrame 合併同一幀的捲動事件 */
const handleScroll = () => {
  if (scrollRafId !== null) {
    return;
  }
  scrollRafId = window.requestAnimationFrame(flushScrollProgress);
};

/** 以 requestAnimationFrame 合併指標移動事件，維持 60fps 零卡頓 */
const handleMouseMove = (event: MouseEvent) => {
  if (reducedMotion) {
    return;
  }
  pendingPointerX = event.clientX;
  pendingPointerY = event.clientY;
  if (pointerRafId !== null) {
    return;
  }
  pointerRafId = window.requestAnimationFrame(() => {
    pointerRafId = null;
    cursorX.value = pendingPointerX;
    cursorY.value = pendingPointerY;
    pointerVisible.value = true;
  });
};

/** 滑鼠移出視窗時隱藏提燈光暈 */
const handleMouseLeave = () => {
  pointerVisible.value = false;
};

/** 點擊頁面任意位置產生一次性暖金生命樹印記波紋（純 CSS 變數驅動座標） */
const handleClick = (event: MouseEvent) => {
  if (reducedMotion) {
    return;
  }
  const ring = document.createElement('span');
  ring.className = 'click-ripple-ring';
  ring.style.setProperty('--ripple-x', `${event.clientX}px`);
  ring.style.setProperty('--ripple-y', `${event.clientY}px`);
  document.body.appendChild(ring);
  window.setTimeout(() => {
    ring.remove();
  }, 600);
};

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  flushScrollProgress();
  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('mousemove', handleMouseMove, { passive: true });
  document.addEventListener('mouseleave', handleMouseLeave);
  window.addEventListener('click', handleClick, { passive: true });
});

onBeforeUnmount(() => {
  if (scrollRafId !== null) {
    window.cancelAnimationFrame(scrollRafId);
    scrollRafId = null;
  }
  if (pointerRafId !== null) {
    window.cancelAnimationFrame(pointerRafId);
    pointerRafId = null;
  }
  window.removeEventListener('scroll', handleScroll);
  window.removeEventListener('mousemove', handleMouseMove);
  document.removeEventListener('mouseleave', handleMouseLeave);
  window.removeEventListener('click', handleClick);
});
</script>

<template>
  <!-- 頂部閱讀進度條（使用公共 .ds-scroll-progress-* 與 GPU scaleX） -->
  <div class="no-print ds-scroll-progress-track" aria-hidden="true">
    <div class="ds-scroll-progress-fill" :style="{ '--scroll-scale': String(scrollScale) }" />
  </div>

  <!-- 滑鼠移動生命樹提燈光暈（僅桌機指標裝置，純 GPU translate3d） -->
  <div
    v-if="pointerVisible"
    class="no-print ds-cursor-aura hidden md:block"
    aria-hidden="true"
    :style="{
      '--cursor-x': `${cursorX}px`,
      '--cursor-y': `${cursorY}px`,
    }"
  />

  <!-- 全站漂浮生命樹金色光孢粒子（由公共 .ember-particle 與 .ds-ember-seed 統一控制） -->
  <div class="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
    <span
      v-for="ember in embers"
      :key="ember.id"
      class="ember-particle ds-ember-seed"
      :style="{
        '--ember-left': ember.left,
        '--ember-size': ember.size,
        '--ember-duration': ember.duration,
        '--ember-delay': ember.delay,
        '--ember-drift': ember.drift,
      }"
    />
  </div>
</template>
