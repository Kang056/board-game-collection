<script setup lang="ts">
import { resolveAssetUrl } from '@/utils/formatters';

defineProps<{
  visible: boolean;
  label: string;
}>();

const galleryBgUrl = resolveAssetUrl('img/loader/loader-arch.jpg');
const commercialRingUrl = resolveAssetUrl('img/loader/loader-ring.svg');
const coreEmblemUrl = resolveAssetUrl('img/loader/loader-emblem.jpg');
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
        role="status"
        aria-live="polite"
        data-testid="route-loader"
        class="no-print bg-surface-canvas/94 fixed inset-0 z-[70] flex flex-col items-center justify-center px-6 backdrop-blur-md"
      >
        <!-- =========================================================
             現代商業典藏桌遊館 4 層獨立疊放動態 Loading 舞台
             全面對齊系統商業主題色（深藍黑 / 商務冰藍 / 翡翠綠 / 暖琥珀橘）
             ========================================================= -->
        <div class="relative flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
          <!-- Layer 1：現代深藍黑商業桌遊展示館圓形底景 -->
          <div
            data-loader-layer="1"
            class="animate-hero-aura pointer-events-none absolute inset-4 z-[1] overflow-hidden rounded-full"
          >
            <img
              :src="galleryBgUrl"
              alt=""
              aria-hidden="true"
              class="hero-mask-radial h-full w-full scale-105 object-cover opacity-90"
            />
          </div>

          <!-- Layer 2：系統商業色精密六角幾何光環（順時針緩轉） -->
          <div
            data-loader-layer="2"
            class="animate-orbit-slow pointer-events-none absolute inset-0 z-[2]"
          >
            <img
              :src="commercialRingUrl"
              alt=""
              aria-hidden="true"
              class="h-full w-full object-contain opacity-95"
            />
          </div>

          <!-- Layer 3：3D 商業核心徽章（翡翠綠 D20＋冰藍與暖橘米寶＋六角玻璃展台） -->
          <div
            data-loader-layer="3"
            class="animate-hero-float pointer-events-none relative z-[3] flex h-40 w-40 items-center justify-center mix-blend-lighten sm:h-44 sm:w-44"
          >
            <img
              :src="coreEmblemUrl"
              alt=""
              aria-hidden="true"
              class="hero-mask-radial h-full w-full object-contain"
            />
          </div>

          <!-- Layer 4：前景逆向旋轉商務冰藍與翡翠綠星軌光環 -->
          <div
            data-loader-layer="4"
            class="animate-orbit-ccw-slow border-accent-primary/45 pointer-events-none absolute inset-3 z-[4] rounded-full border border-dashed"
          >
            <span
              class="bg-accent-primary absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full shadow-sm"
            />
            <span
              class="bg-accent-score absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full shadow-sm"
            />
            <span
              class="bg-accent-warm absolute top-1/2 -right-1 h-2 w-2 -translate-y-1/2 rounded-full shadow-sm"
            />
          </div>
        </div>

        <p class="text-text-primary mt-4 font-serif text-lg font-bold tracking-wide">
          {{ label }}
        </p>
        <p class="text-accent-primary mt-1 text-xs tracking-[0.2em] uppercase">
          BOARD GAME COLLECTION · GALLERY
        </p>

        <!-- 2 秒精準商業色流光進度條（冰藍 → 翡翠綠 → 暖琥珀橘） -->
        <div
          class="border-border-strong bg-surface-elevated mt-4 h-1.5 w-60 overflow-hidden rounded-full border"
        >
          <div
            class="animate-loader-fill from-accent-primary via-accent-score to-accent-warm h-full w-full bg-gradient-to-r"
          />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
