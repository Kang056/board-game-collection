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
const ids = computed(() => ({
  blueDeep: `rb-blue-deep-${uid}`,
  blueIce: `rb-blue-ice-${uid}`,
  emerald: `rb-emerald-${uid}`,
  amber: `rb-amber-${uid}`,
  goldSoft: `rb-gold-soft-${uid}`,
  shadow: `rb-shadow-${uid}`,
}));

const sizeClass = computed(() => {
  const map: Record<LogoSize, string> = {
    sm: 'h-9 w-9',
    md: 'h-12 w-12',
    lg: 'h-18 w-18',
    xl: 'h-32 w-32 sm:h-36 sm:w-36',
  };
  return map[props.size];
});
</script>

<template>
  <svg
    :class="['shrink-0', sizeClass]"
    viewBox="0 0 120 120"
    fill="none"
    role="img"
    aria-label="Howard 的桌遊收藏總覽 Logo"
  >
    <defs>
      <linearGradient
        :id="ids.blueDeep"
        x1="18"
        y1="88"
        x2="72"
        y2="26"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="#1c283b" />
        <stop offset="48%" stop-color="#275571" />
        <stop offset="100%" stop-color="#83bcec" />
      </linearGradient>
      <linearGradient
        :id="ids.blueIce"
        x1="22"
        y1="74"
        x2="62"
        y2="22"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="#275571" />
        <stop offset="100%" stop-color="#83bcec" />
      </linearGradient>
      <linearGradient
        :id="ids.emerald"
        x1="48"
        y1="96"
        x2="96"
        y2="34"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="#145a3c" />
        <stop offset="55%" stop-color="#20955e" />
        <stop offset="100%" stop-color="#56c596" />
      </linearGradient>
      <linearGradient
        :id="ids.amber"
        x1="56"
        y1="78"
        x2="108"
        y2="22"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="#c95b16" />
        <stop offset="52%" stop-color="#ff943d" />
        <stop offset="100%" stop-color="#ffb66e" />
      </linearGradient>
      <linearGradient
        :id="ids.goldSoft"
        x1="58"
        y1="62"
        x2="104"
        y2="18"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="#ff943d" />
        <stop offset="100%" stop-color="#ffd599" />
      </linearGradient>
      <linearGradient
        :id="ids.shadow"
        x1="40"
        y1="72"
        x2="78"
        y2="48"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="#090b11" stop-opacity="0.52" />
        <stop offset="100%" stop-color="#090b11" stop-opacity="0" />
      </linearGradient>
    </defs>

    <!-- 右側展翼書頁／策略卡牌扇面（4 片流線漸層重疊） -->
    <path
      data-logo-wing
      d="M57 69C69 44 87 26 108 18C99 35 89 49 72 64L57 69Z"
      :fill="`url(#${ids.goldSoft})`"
    />
    <path
      data-logo-wing
      d="M56 72C71 50 91 37 111 33C99 48 86 60 66 74L56 72Z"
      :fill="`url(#${ids.amber})`"
    />
    <path
      data-logo-wing
      d="M55 76C72 60 92 52 108 53C94 64 79 73 61 81L55 76Z"
      :fill="`url(#${ids.emerald})`"
    />
    <path
      data-logo-wing
      d="M54 81C70 72 86 69 99 73C85 81 71 86 56 88L54 81Z"
      :fill="`url(#${ids.blueIce})`"
      fill-opacity="0.92"
    />

    <!-- 右翼交疊立體折影 -->
    <path
      data-logo-wing
      d="M55 75C65 62 76 52 87 46C77 58 68 68 58 79L55 75Z"
      :fill="`url(#${ids.shadow})`"
    />

    <!-- 左側展開書冊與典藏書脊弧面（3 片流線重疊） -->
    <path
      data-logo-page
      d="M58 84C42 78 24 63 14 42C29 48 44 58 58 72L58 84Z"
      :fill="`url(#${ids.blueIce})`"
    />
    <path
      data-logo-page
      d="M57 88C39 84 22 73 12 58C27 63 42 71 57 80L57 88Z"
      :fill="`url(#${ids.emerald})`"
      fill-opacity="0.9"
    />
    <path
      data-logo-page
      d="M58 92C41 91 27 86 18 77C31 79 44 83 58 86L58 92Z"
      :fill="`url(#${ids.blueDeep})`"
    />

    <!-- 中央主交織流體絲帶（融合展開書脊與騰躍之姿） -->
    <path
      data-logo-ribbon
      d="M23 36C34 39 45 48 56 64C67 45 81 30 98 20C82 36 70 54 61 78C58 87 57 96 60 105C49 97 45 85 48 72C40 58 31 46 23 36Z"
      :fill="`url(#${ids.blueDeep})`"
    />

    <!-- 底部書頁收束尾羽 -->
    <path
      data-logo-tail
      d="M51 86C46 95 40 102 32 108C39 99 44 92 48 82L51 86Z"
      :fill="`url(#${ids.blueIce})`"
    />
    <path
      data-logo-tail
      d="M56 89C53 98 48 106 42 112C48 104 52 96 54 87L56 89Z"
      :fill="`url(#${ids.emerald})`"
    />

    <!-- 品牌核心：流線六角暖金光稜（象徵桌遊骰子與知識火光） -->
    <g data-logo-core>
      <path d="M56 17L65.5 22.5V33.5L56 39L46.5 33.5V22.5L56 17Z" :fill="`url(#${ids.amber})`" />
      <path d="M56 17L65.5 22.5L56 28L46.5 22.5L56 17Z" fill="#ffd599" fill-opacity="0.72" />
      <path d="M56 28L65.5 22.5V33.5L56 39V28Z" fill="#c95b16" fill-opacity="0.38" />
    </g>
  </svg>
</template>
