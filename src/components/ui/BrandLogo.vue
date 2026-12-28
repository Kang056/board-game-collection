<script setup lang="ts">
import { computed, useId } from 'vue';

/** 品牌 Logo 顯示尺寸等級 */
type LogoSize = 'sm' | 'md' | 'lg' | 'xl';

/**
 * 桌遊圖書館生命樹品牌 Logo（純離線向量 SVG）
 * 所有漸層與描邊皆引用 src/styles/tokens.css 公共 CSS 變數，
 * 並以 data-logo-* 屬性配合 RouteTransitionLoader 執行 GSAP 綻放進場動畫。
 */
const props = withDefaults(
  defineProps<{
    /** Logo 顯示尺寸 */
    size?: LogoSize;
  }>(),
  {
    size: 'md',
  },
);

/** 以 Vue useId 產生實例唯一漸層 ID，避免同頁多個 Logo 碰撞 */
const uid = useId();
const ids = computed(() => ({
  forestDeep: `tol-forest-deep-${uid}`,
  jadeLeaf: `tol-jade-leaf-${uid}`,
  emeraldGlow: `tol-emerald-glow-${uid}`,
  goldTrunk: `tol-gold-trunk-${uid}`,
  goldLight: `tol-gold-light-${uid}`,
  shadow: `tol-shadow-${uid}`,
}));

/** 依尺寸等級映射寬高樣式 */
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
    aria-label="桌遊圖書館 Logo"
  >
    <defs>
      <linearGradient
        :id="ids.forestDeep"
        x1="18"
        y1="96"
        x2="96"
        y2="24"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="var(--color-surface-header-start)" />
        <stop offset="52%" stop-color="var(--color-surface-active)" />
        <stop offset="100%" stop-color="var(--color-accent-score)" />
      </linearGradient>
      <linearGradient
        :id="ids.jadeLeaf"
        x1="22"
        y1="72"
        x2="98"
        y2="20"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="var(--color-surface-active)" />
        <stop offset="55%" stop-color="var(--color-accent-score)" />
        <stop offset="100%" stop-color="var(--color-accent-primary)" />
      </linearGradient>
      <linearGradient
        :id="ids.emeraldGlow"
        x1="34"
        y1="62"
        x2="86"
        y2="16"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="var(--color-accent-hero-emerald)" />
        <stop offset="100%" stop-color="var(--color-logo-leaf-glow)" />
      </linearGradient>
      <linearGradient
        :id="ids.goldTrunk"
        x1="46"
        y1="104"
        x2="78"
        y2="24"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="var(--color-logo-trunk-deep)" />
        <stop offset="52%" stop-color="var(--color-accent-warm)" />
        <stop offset="100%" stop-color="var(--color-accent-hero-gold)" />
      </linearGradient>
      <linearGradient
        :id="ids.goldLight"
        x1="48"
        y1="44"
        x2="74"
        y2="14"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="var(--color-accent-warm)" />
        <stop offset="100%" stop-color="var(--color-logo-gold-bright)" />
      </linearGradient>
      <linearGradient
        :id="ids.shadow"
        x1="44"
        y1="78"
        x2="76"
        y2="52"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stop-color="var(--color-surface-canvas)" stop-opacity="0.5" />
        <stop offset="100%" stop-color="var(--color-surface-canvas)" stop-opacity="0" />
      </linearGradient>
    </defs>

    <!-- 生命樹冠外環光圈（細緻古森星環） -->
    <circle
      data-logo-ribbon
      cx="60"
      cy="54"
      r="43"
      stroke="var(--color-accent-primary)"
      stroke-opacity="0.24"
      stroke-width="1.5"
      stroke-dasharray="4 5"
    />

    <!-- 生命樹繁茂翠綠樹冠（左右交疊 6 片流線葉冠） -->
    <path
      data-logo-wing
      d="M60 56C44 48 31 35 24 20C39 24 51 35 60 50Z"
      :fill="`url(#${ids.jadeLeaf})`"
    />
    <path
      data-logo-wing
      d="M60 56C76 48 89 35 96 20C81 24 69 35 60 50Z"
      :fill="`url(#${ids.goldLight})`"
      fill-opacity="0.92"
    />
    <path
      data-logo-wing
      d="M58 63C38 58 22 48 14 34C30 35 46 44 59 57Z"
      :fill="`url(#${ids.emeraldGlow})`"
    />
    <path
      data-logo-wing
      d="M62 63C82 58 98 48 106 34C90 35 74 44 61 57Z"
      :fill="`url(#${ids.jadeLeaf})`"
    />
    <path
      data-logo-wing
      d="M57 70C38 69 24 63 15 52C31 51 46 56 58 65Z"
      :fill="`url(#${ids.forestDeep})`"
    />
    <path
      data-logo-wing
      d="M63 70C82 69 96 63 105 52C89 51 74 56 62 65Z"
      :fill="`url(#${ids.forestDeep})`"
    />

    <!-- 展開的圖書館典籍雙翼（承載生命樹根脈） -->
    <path
      data-logo-page
      d="M58 92C41 87 24 85 13 89C19 79 34 75 58 83Z"
      :fill="`url(#${ids.jadeLeaf})`"
    />
    <path
      data-logo-page
      d="M62 92C79 87 96 85 107 89C101 79 86 75 62 83Z"
      :fill="`url(#${ids.jadeLeaf})`"
    />
    <path
      data-logo-page
      d="M58 97C42 93 26 92 16 97C25 89 40 88 58 92Z"
      :fill="`url(#${ids.forestDeep})`"
    />
    <path
      data-logo-page
      d="M62 97C78 93 94 92 104 97C95 89 80 88 62 92Z"
      :fill="`url(#${ids.forestDeep})`"
    />

    <!-- 交織樹冠陰影增加立體層次 -->
    <path
      data-logo-wing
      d="M54 68C60 56 67 48 75 42C68 54 63 63 59 74Z"
      :fill="`url(#${ids.shadow})`"
    />

    <!-- 中央暖金生命樹幹與向上延展枝脈 -->
    <path
      data-logo-ribbon
      d="M55 96C56 83 56 71 53 60C49 48 41 40 31 35C44 37 53 44 58 55C60 44 62 35 60 27C64 35 64 45 63 55C68 44 77 37 89 35C79 40 71 48 67 60C64 71 64 83 65 96C62 94 58 94 55 96Z"
      :fill="`url(#${ids.goldTrunk})`"
    />

    <!-- 書脊下方交織樹根（呼應知識紮根） -->
    <path
      data-logo-tail
      d="M57 94C51 101 44 106 34 109C44 103 50 98 55 91Z"
      :fill="`url(#${ids.goldTrunk})`"
    />
    <path
      data-logo-tail
      d="M63 94C69 101 76 106 86 109C76 103 70 98 65 91Z"
      :fill="`url(#${ids.goldTrunk})`"
    />

    <!-- 樹冠頂端核心：暖金六角知識果實／骰子光稜 -->
    <g data-logo-core>
      <path
        d="M60 11L69.5 16.5V27.5L60 33L50.5 27.5V16.5L60 11Z"
        :fill="`url(#${ids.goldTrunk})`"
      />
      <path
        d="M60 11L69.5 16.5L60 22L50.5 16.5L60 11Z"
        fill="var(--color-logo-gold-bright)"
        fill-opacity="0.78"
      />
      <path
        d="M60 22L69.5 16.5V27.5L60 33V22Z"
        fill="var(--color-logo-trunk-deep)"
        fill-opacity="0.38"
      />
    </g>
  </svg>
</template>
