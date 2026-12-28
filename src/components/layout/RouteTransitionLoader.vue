<script setup lang="ts">
import { resolveAssetUrl } from '@/utils/formatters';

defineProps<{
  visible: boolean;
  label: string;
}>();

const archUrl = resolveAssetUrl('img/loader/loader-arch.jpg');
const astrolabeUrl = resolveAssetUrl('img/loader/loader-astrolabe.jpg');
const emblemUrl = resolveAssetUrl('img/loader/loader-emblem.jpg');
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
             桌遊圖書館 4 層獨立疊放動態 Loading 舞台
             Layer 1: 哥德拱窗書櫃圓形景深底層
             Layer 2: 古銅六角星盤外環（順時針旋轉）
             Layer 3: 翻開的桌遊圖鑑＋發光提燈與翡翠 D20 核心徽章（懸浮呼吸）
             Layer 4: 前景冰藍暖金微光星環與金塵（逆時針旋轉）
             ========================================================= -->
        <div class="relative flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
          <!-- Layer 1：圖書館拱窗書櫃圓形底景 -->
          <div
            data-loader-layer="1"
            class="animate-hero-aura pointer-events-none absolute inset-4 z-[1] overflow-hidden rounded-full"
          >
            <img
              :src="archUrl"
              alt=""
              aria-hidden="true"
              class="hero-mask-radial h-full w-full scale-105 object-cover opacity-85"
            />
          </div>

          <!-- Layer 2：古銅六角星盤羅盤外環（順時針緩轉） -->
          <div
            data-loader-layer="2"
            class="animate-orbit-slow pointer-events-none absolute inset-0 z-[2] mix-blend-screen"
          >
            <img
              :src="astrolabeUrl"
              alt=""
              aria-hidden="true"
              class="h-full w-full object-contain opacity-95"
            />
          </div>

          <!-- Layer 3：核心徽章（打開的桌遊圖鑑＋暖金提燈與翡翠 D20 懸浮） -->
          <div
            data-loader-layer="3"
            class="animate-hero-float pointer-events-none relative z-[3] flex h-40 w-40 items-center justify-center mix-blend-lighten sm:h-44 sm:w-44"
          >
            <img
              :src="emblemUrl"
              alt=""
              aria-hidden="true"
              class="hero-mask-radial h-full w-full object-contain"
            />
          </div>

          <!-- Layer 4：前景逆向旋轉冰藍暖金細光環 -->
          <div
            data-loader-layer="4"
            class="animate-orbit-ccw-slow border-accent-primary/45 pointer-events-none absolute inset-3 z-[4] rounded-full border border-dashed"
          >
            <span
              class="bg-accent-price absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full shadow-sm"
            />
            <span
              class="bg-accent-primary absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full shadow-sm"
            />
          </div>
        </div>

        <p class="text-text-primary mt-4 font-serif text-lg font-bold tracking-wide">
          {{ label }}
        </p>
        <p class="text-accent-price mt-1 text-xs tracking-[0.2em] uppercase">
          THE GRAND BOARD GAME LIBRARY
        </p>

        <!-- 2 秒精準古銅暖金進度條 -->
        <div
          class="border-border-default bg-surface-elevated mt-4 h-1.5 w-60 overflow-hidden rounded-full border"
        >
          <div
            class="animate-loader-fill from-accent-primary via-accent-price to-accent-warm h-full w-full bg-gradient-to-r"
          />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
