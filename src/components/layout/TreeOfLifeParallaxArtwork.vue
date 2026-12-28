<script setup lang="ts">
import { computed, useId } from 'vue';

/** 生命樹主視覺向量疊層種類（對應 Layer 2 樹冠聖光、Layer 8 精靈提燈、Layer 9 星盤框景） */
type ArtworkVariant = 'canopy' | 'lanterns' | 'astrolabe-foliage';

/**
 * 生命樹桌遊圖書館向量視差藝術疊層
 * 全數使用 src/styles/tokens.css 公共 CSS 變數與 motion.css 公共動畫類別，
 * 零硬編碼色票、零 HTML inline style，且不採用高耗能 SVG 模糊濾鏡以確保 60fps。
 */
defineProps<{
  /** 欲渲染的圖層類型 */
  variant: ArtworkVariant;
  /** 是否為子頁面精簡橫幅模式 */
  compact?: boolean;
}>();

/** 產生每實例唯一漸層 ID，避免同頁面多個 SVG 定義衝突 */
const uid = useId();
const ids = computed(() => ({
  beamGold: `tol-beam-gold-${uid}`,
  beamJade: `tol-beam-jade-${uid}`,
  canopyHalo: `tol-canopy-halo-${uid}`,
  leafDeep: `tol-leaf-deep-${uid}`,
  leafSoft: `tol-leaf-soft-${uid}`,
  lanternHalo: `tol-lantern-halo-${uid}`,
  brassGold: `tol-brass-gold-${uid}`,
  ringGold: `tol-ring-gold-${uid}`,
}));
</script>

<template>
  <!-- Layer 2：生命樹柔和體積丁達爾聖光光束（橫向軟邊漸層，零濾鏡耗能）與翡翠樹冠光暈 -->
  <svg
    v-if="variant === 'canopy'"
    viewBox="0 0 1600 720"
    fill="none"
    preserveAspectRatio="xMidYMin slice"
    aria-hidden="true"
    class="animate-hero-sway hero-mask-canopy h-full w-full"
  >
    <defs>
      <linearGradient :id="ids.beamGold" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="var(--color-accent-hero-gold)" stop-opacity="0" />
        <stop offset="32%" stop-color="var(--color-accent-hero-gold)" stop-opacity="0.14" />
        <stop offset="50%" stop-color="var(--color-accent-hero-gold)" stop-opacity="0.28" />
        <stop offset="68%" stop-color="var(--color-accent-primary)" stop-opacity="0.12" />
        <stop offset="100%" stop-color="var(--color-accent-primary)" stop-opacity="0" />
      </linearGradient>
      <linearGradient :id="ids.beamJade" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="var(--color-accent-primary)" stop-opacity="0" />
        <stop offset="35%" stop-color="var(--color-accent-primary)" stop-opacity="0.1" />
        <stop offset="50%" stop-color="var(--color-accent-primary)" stop-opacity="0.22" />
        <stop offset="65%" stop-color="var(--color-accent-score)" stop-opacity="0.09" />
        <stop offset="100%" stop-color="var(--color-accent-score)" stop-opacity="0" />
      </linearGradient>
      <radialGradient :id="ids.canopyHalo" cx="50%" cy="30%" r="55%">
        <stop offset="0%" stop-color="var(--color-accent-hero-gold)" stop-opacity="0.3" />
        <stop offset="45%" stop-color="var(--color-accent-score)" stop-opacity="0.16" />
        <stop offset="100%" stop-color="var(--color-surface-canvas)" stop-opacity="0" />
      </radialGradient>
    </defs>

    <!-- 頂部生命樹樹冠散景柔光（純徑向漸層，平滑無銳邊） -->
    <ellipse cx="960" cy="40" rx="380" ry="150" :fill="`url(#${ids.canopyHalo})`" />
    <ellipse cx="1260" cy="70" rx="310" ry="130" :fill="`url(#${ids.canopyHalo})`" opacity="0.82" />

    <!-- 5 道橫向軟邊漸層丁達爾光柱（無生硬多邊形切線、純 GPU 合成效能） -->
    <g transform="translate(880 -40) rotate(22)">
      <rect x="-110" y="0" width="220" height="760" :fill="`url(#${ids.beamGold})`" />
    </g>
    <g transform="translate(1070 -40) rotate(17)">
      <rect x="-100" y="0" width="200" height="760" :fill="`url(#${ids.beamJade})`" />
    </g>
    <g transform="translate(1240 -40) rotate(11)">
      <rect
        x="-125"
        y="0"
        width="250"
        height="760"
        :fill="`url(#${ids.beamGold})`"
        opacity="0.92"
      />
    </g>
    <g transform="translate(650 -40) rotate(26)">
      <rect x="-85" y="0" width="170" height="720" :fill="`url(#${ids.beamJade})`" opacity="0.65" />
    </g>
    <g transform="translate(1410 -40) rotate(6)">
      <rect x="-95" y="0" width="190" height="740" :fill="`url(#${ids.beamJade})`" opacity="0.7" />
    </g>

    <!-- 細緻垂墜微光樹藤光絲 -->
    <path
      d="M785 28 C775 102 792 164 780 232 M1055 20 C1066 96 1044 176 1056 254 M1318 42 C1306 112 1324 184 1310 264"
      stroke="var(--color-accent-primary)"
      stroke-opacity="0.28"
      stroke-width="1.4"
      stroke-dasharray="2 7"
      stroke-linecap="round"
    />
  </svg>

  <!-- Layer 8：垂掛古森雕花黃銅精靈提燈與飄落金脈樹葉 -->
  <svg
    v-else-if="variant === 'lanterns'"
    viewBox="0 0 1600 720"
    fill="none"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    class="h-full w-full"
  >
    <defs>
      <radialGradient :id="ids.lanternHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="var(--color-accent-hero-gold)" stop-opacity="0.88" />
        <stop offset="32%" stop-color="var(--color-accent-warm)" stop-opacity="0.42" />
        <stop offset="68%" stop-color="var(--color-accent-score)" stop-opacity="0.14" />
        <stop offset="100%" stop-color="var(--color-surface-canvas)" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="ids.brassGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="var(--color-accent-hero-gold)" />
        <stop offset="55%" stop-color="var(--color-accent-warm)" />
        <stop offset="100%" stop-color="var(--color-accent-primary)" />
      </linearGradient>
    </defs>

    <!-- 中右上方主精靈提燈（透過公共 .hero-lantern-primary 驅動搖曳） -->
    <g class="animate-hero-lantern hero-lantern-primary">
      <line
        x1="960"
        y1="0"
        x2="960"
        y2="112"
        stroke="var(--color-accent-price)"
        stroke-opacity="0.52"
        stroke-width="1.6"
      />
      <circle cx="960" cy="152" r="92" :fill="`url(#${ids.lanternHalo})`" />
      <path
        d="M944 118 L976 118 L968 110 L952 110 Z"
        :fill="`url(#${ids.brassGold})`"
        opacity="0.9"
      />
      <path
        d="M946 122 L974 122 L979 162 L960 176 L941 162 Z"
        fill="var(--color-accent-hero-gold)"
        fill-opacity="0.22"
        :stroke="`url(#${ids.brassGold})`"
        stroke-width="2"
      />
      <ellipse
        cx="960"
        cy="148"
        rx="9"
        ry="13"
        fill="var(--color-accent-hero-gold)"
        opacity="0.92"
      />
      <circle cx="960" cy="148" r="4" fill="var(--color-text-primary)" />
      <path
        d="M960 176 L960 190"
        stroke="var(--color-accent-price)"
        stroke-opacity="0.7"
        stroke-width="1.5"
      />
      <circle cx="960" cy="193" r="3" fill="var(--color-accent-primary)" />
    </g>

    <!-- 遠偏中左次提燈（僅首頁顯示，透過公共 .hero-lantern-secondary 錯位搖曳） -->
    <g v-if="!compact" class="animate-hero-lantern hero-lantern-secondary">
      <line
        x1="735"
        y1="0"
        x2="735"
        y2="76"
        stroke="var(--color-accent-primary)"
        stroke-opacity="0.38"
        stroke-width="1.2"
      />
      <circle cx="735" cy="108" r="64" :fill="`url(#${ids.lanternHalo})`" opacity="0.75" />
      <path
        d="M725 82 L745 82 L748 110 L735 120 L722 110 Z"
        fill="var(--color-accent-price)"
        fill-opacity="0.2"
        :stroke="`url(#${ids.brassGold})`"
        stroke-width="1.6"
      />
      <ellipse
        cx="735"
        cy="101"
        rx="6"
        ry="9"
        fill="var(--color-accent-hero-gold)"
        opacity="0.86"
      />
    </g>

    <!-- 漂浮中的發光金脈翡翠樹葉 -->
    <g opacity="0.82">
      <g transform="translate(835 245) rotate(-26)">
        <path
          d="M0 10 C12 -4 30 -4 42 10 C30 22 12 22 0 10 Z"
          fill="var(--color-accent-score)"
          fill-opacity="0.58"
          stroke="var(--color-accent-primary)"
          stroke-width="1.2"
        />
        <path d="M4 10 L38 10" stroke="var(--color-accent-hero-gold)" stroke-width="1.1" />
      </g>
      <g transform="translate(1078 330) rotate(22)">
        <path
          d="M0 9 C11 -3 28 -3 38 9 C28 20 11 20 0 9 Z"
          fill="var(--color-accent-primary)"
          fill-opacity="0.44"
          stroke="var(--color-accent-price)"
          stroke-width="1.2"
        />
        <path d="M3 9 L34 9" stroke="var(--color-accent-hero-gold)" stroke-width="1" />
      </g>
      <g v-if="!compact" transform="translate(595 435) rotate(-18)">
        <path
          d="M0 8 C9 -3 22 -3 32 8 C22 18 9 18 0 8 Z"
          fill="var(--color-accent-hero-emerald)"
          fill-opacity="0.5"
          stroke="var(--color-accent-primary)"
          stroke-width="1"
        />
        <path d="M3 8 L28 8" stroke="var(--color-accent-price)" stroke-width="0.9" />
      </g>
      <g v-if="!compact" transform="translate(1165 182) rotate(36)">
        <path
          d="M0 7 C8 -2 20 -2 28 7 C20 15 8 15 0 7 Z"
          fill="var(--color-accent-price)"
          fill-opacity="0.45"
          stroke="var(--color-accent-hero-gold)"
          stroke-width="1"
        />
        <path d="M2 7 L25 7" stroke="var(--color-text-primary)" stroke-width="0.8" />
      </g>
    </g>
  </svg>

  <!-- Layer 9：生命樹年輪 × 桌遊六角魔導星盤線框與最前景有機枝葉框景 -->
  <svg
    v-else
    viewBox="0 0 1600 720"
    fill="none"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    class="h-full w-full"
  >
    <defs>
      <linearGradient :id="ids.ringGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="var(--color-accent-price)" stop-opacity="0.44" />
        <stop offset="50%" stop-color="var(--color-accent-primary)" stop-opacity="0.26" />
        <stop offset="100%" stop-color="var(--color-accent-score)" stop-opacity="0.08" />
      </linearGradient>
      <linearGradient :id="ids.leafDeep" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="var(--color-surface-canvas)" stop-opacity="0.82" />
        <stop offset="68%" stop-color="var(--color-surface-header-start)" stop-opacity="0.56" />
        <stop offset="100%" stop-color="var(--color-accent-score)" stop-opacity="0" />
      </linearGradient>
      <linearGradient :id="ids.leafSoft" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--color-surface-canvas)" stop-opacity="0.82" />
        <stop offset="68%" stop-color="var(--color-surface-header-start)" stop-opacity="0.56" />
        <stop offset="100%" stop-color="var(--color-accent-score)" stop-opacity="0" />
      </linearGradient>
    </defs>

    <!-- 生命樹年輪與六角星盤幾何框架 -->
    <g :stroke="`url(#${ids.ringGold})`">
      <circle cx="1445" cy="90" r="245" stroke-width="1.2" />
      <circle cx="1445" cy="90" r="196" stroke-width="1" stroke-dasharray="6 9" />
      <polygon
        points="1445,-40 1558,25 1558,155 1445,220 1332,155 1332,25"
        stroke-width="1.1"
        opacity="0.62"
      />
      <circle cx="640" cy="690" r="210" stroke-width="1.1" opacity="0.54" />
      <circle cx="640" cy="690" r="168" stroke-width="1" stroke-dasharray="4 8" opacity="0.45" />
      <polygon
        points="640,545 765,617 765,762 640,835 515,762 515,617"
        stroke-width="1"
        opacity="0.42"
      />
    </g>

    <!-- 最前景有機柔和漸隱生命樹枝葉框景（零濾鏡高幀率） -->
    <g opacity="0.72">
      <path d="M-15 8 C28 18 76 16 118 46 C76 48 34 52 -15 36 Z" :fill="`url(#${ids.leafDeep})`" />
      <path
        d="M-15 48 C18 74 44 108 58 152 C26 122 2 96 -15 76 Z"
        :fill="`url(#${ids.leafDeep})`"
      />
      <path d="M12 -12 C56 6 98 2 146 18 C98 28 54 24 12 -12 Z" :fill="`url(#${ids.leafDeep})`" />

      <path
        d="M1615 6 C1572 20 1526 22 1482 54 C1528 54 1570 54 1615 36 Z"
        :fill="`url(#${ids.leafSoft})`"
      />
      <path
        d="M1588 -12 C1542 8 1498 4 1450 22 C1500 30 1546 26 1588 -12 Z"
        :fill="`url(#${ids.leafSoft})`"
      />

      <path
        v-if="!compact"
        d="M1615 726 C1566 688 1528 642 1502 588 C1548 626 1582 652 1615 662 Z"
        :fill="`url(#${ids.leafSoft})`"
      />
      <path
        v-if="!compact"
        d="M1615 680 C1562 666 1516 664 1468 686 C1516 704 1564 714 1615 726 Z"
        :fill="`url(#${ids.leafSoft})`"
      />
    </g>
  </svg>
</template>
