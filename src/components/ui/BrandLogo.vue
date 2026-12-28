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
const archGradId = computed(() => `bgl-arch-${uid}`);
const warmGradId = computed(() => `bgl-warm-${uid}`);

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
      <linearGradient
        :id="archGradId"
        x1="10"
        y1="6"
        x2="54"
        y2="56"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="#83bcec" />
        <stop offset="55%" stop-color="#20955e" />
        <stop offset="100%" stop-color="#ff943d" />
      </linearGradient>
      <linearGradient
        :id="warmGradId"
        x1="36"
        y1="22"
        x2="48"
        y2="44"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="#ffb66e" />
        <stop offset="100%" stop-color="#ff943d" />
      </linearGradient>
    </defs>

    <!-- 圖書館極簡拱門外框 -->
    <path
      data-logo-arch
      d="M12 46V26C12 14.95 20.95 6 32 6C43.05 6 52 14.95 52 26V46Z"
      fill="#141822"
      :stroke="`url(#${archGradId})`"
      stroke-width="2.8"
      stroke-linejoin="round"
    />

    <!-- 館藏桌遊盒／精裝書脊（三冊極簡排列） -->
    <g data-logo-books>
      <rect data-logo-book x="20" y="25" width="5.5" height="17" rx="1.4" fill="#83bcec" />
      <rect data-logo-book x="28.2" y="21.5" width="6" height="20.5" rx="1.4" fill="#20955e" />
      <rect
        data-logo-book
        x="37.2"
        y="24.5"
        width="5.8"
        height="17.5"
        rx="1.4"
        transform="rotate(-9 40 33)"
        :fill="`url(#${warmGradId})`"
      />
    </g>

    <!-- 拱頂極簡六角骰徽記 -->
    <polygon
      data-logo-die
      points="32,11 35.8,13.2 35.8,17.6 32,19.8 28.2,17.6 28.2,13.2"
      fill="#ffb66e"
    />

    <!-- 底部展開書頁基座 -->
    <g data-logo-base>
      <path
        d="M8 49.5C15 47 23.5 47.5 32 52C40.5 47.5 49 47 56 49.5"
        stroke="#83bcec"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        d="M13 54.5C19.5 52.8 26 53.3 32 56.8C38 53.3 44.5 52.8 51 54.5"
        stroke="#20955e"
        stroke-opacity="0.75"
        stroke-width="2"
        stroke-linecap="round"
      />
    </g>
  </svg>
</template>
