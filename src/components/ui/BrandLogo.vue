<script setup lang="ts">
import { computed, useId } from 'vue';

type LogoSize = 'sm' | 'md' | 'lg' | 'xl';

const props = withDefaults(
  defineProps<{
    size?: LogoSize;
  }>(),
  {
    size: 'md',
  },
);

const uid = useId();
const strokeGradId = computed(() => `bgc-stroke-${uid}`);
const meepleGradId = computed(() => `bgc-meeple-${uid}`);

const sizeClass = computed(() => {
  const map: Record<LogoSize, string> = {
    sm: 'h-8 w-8',
    md: 'h-11 w-11',
    lg: 'h-16 w-16',
    xl: 'h-28 w-28 sm:h-32 sm:w-32',
  };
  return map[props.size];
});
</script>

<template>
  <svg
    :class="['shrink-0', sizeClass]"
    viewBox="0 0 64 64"
    fill="none"
    role="img"
    aria-label="Howard 的桌遊收藏總覽 Logo"
  >
    <defs>
      <linearGradient :id="strokeGradId" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#83bcec" />
        <stop offset="55%" stop-color="#20955e" />
        <stop offset="100%" stop-color="#ff943d" />
      </linearGradient>
      <linearGradient
        :id="meepleGradId"
        x1="20"
        y1="18"
        x2="44"
        y2="50"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="#ffb66e" />
        <stop offset="100%" stop-color="#ff943d" />
      </linearGradient>
    </defs>

    <!-- 六角桌遊板塊外框 -->
    <polygon
      data-logo-hex
      points="32,4 56,18 56,46 32,60 8,46 8,18"
      fill="#141822"
      :stroke="`url(#${strokeGradId})`"
      stroke-width="3"
      stroke-linejoin="round"
    />

    <!-- 內層極簡六角細框 -->
    <polygon
      data-logo-inner
      points="32,11 50,21.5 50,42.5 32,53 14,42.5 14,21.5"
      stroke="#83bcec"
      stroke-opacity="0.32"
      stroke-width="1.2"
      stroke-linejoin="round"
    />

    <!-- 極簡幾何米寶核心 -->
    <g data-logo-meeple>
      <circle cx="32" cy="22.5" r="4.8" :fill="`url(#${meepleGradId})`" />
      <path
        d="M21 31.2C21 29.8 22.1 28.8 23.6 28.8H40.4C41.9 28.8 43 29.8 43 31.2C43 32.4 42.1 33.4 40.9 33.6L38.4 34.1L41.4 43.2C41.8 44.4 40.9 45.5 39.6 45.5H34.9L32 39.2L29.1 45.5H24.4C23.1 45.5 22.2 44.4 22.6 43.2L25.6 34.1L23.1 33.6C21.9 33.4 21 32.4 21 31.2Z"
        :fill="`url(#${meepleGradId})`"
      />
    </g>

    <!-- 頂部骰點微光節點 -->
    <circle data-logo-dot cx="32" cy="11" r="2.2" fill="#83bcec" />
  </svg>
</template>
