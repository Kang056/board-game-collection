<script setup lang="ts">
defineProps<{
  visible: boolean;
  label: string;
}>();
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-200"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-300"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="visible"
        role="status"
        aria-live="polite"
        data-testid="route-loader"
        class="no-print bg-surface-canvas/92 fixed inset-0 z-[70] flex flex-col items-center justify-center px-6 backdrop-blur-md"
      >
        <!-- 漫威紅金雙層能量光環與六角核心 -->
        <div class="relative flex h-28 w-28 items-center justify-center">
          <div
            class="animate-orbit-cw border-t-accent-hero-red border-r-accent-hero-gold absolute inset-0 rounded-full border-2 border-transparent"
          />
          <div
            class="animate-orbit-ccw border-b-accent-primary border-l-accent-warm absolute inset-2.5 rounded-full border-2 border-transparent"
          />
          <div
            class="score-hexagon animate-hero-aura from-accent-hero-red to-accent-warm text-text-primary flex h-14 w-12 items-center justify-center bg-gradient-to-br font-serif text-lg font-bold shadow-lg"
          >
            BG
          </div>
        </div>

        <p class="text-text-primary mt-6 font-serif text-lg font-bold tracking-wide">
          {{ label }}
        </p>
        <p class="text-accent-hero-gold mt-1 text-xs tracking-widest uppercase">
          BOARD GAME COLLECTION · LOADING
        </p>

        <!-- 2 秒精準流光進度條 -->
        <div class="bg-surface-elevated mt-5 h-1.5 w-56 overflow-hidden rounded-full">
          <div
            class="animate-loader-fill from-accent-hero-red via-accent-warm to-accent-hero-gold h-full w-full bg-gradient-to-r"
          />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
