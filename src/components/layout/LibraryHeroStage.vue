<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import TreeOfLifeParallaxArtwork from '@/components/layout/TreeOfLifeParallaxArtwork.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BrandLogo from '@/components/ui/BrandLogo.vue';
import { useMultiLayerHeroMotion } from '@/composables/useMotion';
import type { CollectionSummary } from '@/types/game';
import { formatPriceTWD, resolveAssetUrl } from '@/utils/formatters';

withDefaults(
  defineProps<{
    summary: CollectionSummary;
    lastUpdated: string;
    favoriteCount: number;
    compact?: boolean;
  }>(),
  {
    compact: false,
  },
);

const emit = defineEmits<{
  explore: [];
}>();

const route = useRoute();
const stageRef = ref<HTMLElement | null>(null);
const { handlePointerMove, handlePointerLeave } = useMultiLayerHeroMotion(stageRef);

const navItems = [
  { to: '/', label: '收藏總覽', name: 'collection' },
  { to: '/favorites', label: '收藏清單', name: 'favorites' },
  { to: '/guides', label: '繁中玩法指南', name: 'guides' },
  { to: '/stats', label: '統計儀表板', name: 'stats' },
] as const;

const compactTitles: Readonly<Record<string, string>> = {
  favorites: '我的收藏清單',
  guides: '繁中玩法指南索引',
  stats: '典藏統計儀表板',
};

const sanctuaryLayerUrl = resolveAssetUrl('img/hero/tol-layer-01-sanctuary.jpg');
const bookshelvesLayerUrl = resolveAssetUrl('img/hero/tol-layer-03-bookshelves.jpg');
const gamingTableLayerUrl = resolveAssetUrl('img/hero/tol-layer-05-table.jpg');
const emeraldDiceLayerUrl = resolveAssetUrl('img/hero/tol-layer-06-dice.jpg');
const meeplesCardsLayerUrl = resolveAssetUrl('img/hero/tol-layer-07-cards.jpg');

interface DustSpeck {
  readonly id: number;
  readonly left: string;
  readonly top: string;
  readonly size: string;
  readonly opacity: string;
  readonly tone: 'gold' | 'emerald';
}

const foregroundDust: readonly DustSpeck[] = [
  { id: 1, left: '10%', top: '20%', size: '5px', opacity: '0.68', tone: 'gold' },
  { id: 2, left: '22%', top: '72%', size: '4px', opacity: '0.58', tone: 'emerald' },
  { id: 3, left: '35%', top: '34%', size: '3px', opacity: '0.52', tone: 'gold' },
  { id: 4, left: '44%', top: '16%', size: '6px', opacity: '0.55', tone: 'gold' },
  { id: 5, left: '53%', top: '58%', size: '5px', opacity: '0.62', tone: 'emerald' },
  { id: 6, left: '61%', top: '78%', size: '5px', opacity: '0.72', tone: 'gold' },
  { id: 7, left: '68%', top: '26%', size: '6px', opacity: '0.64', tone: 'emerald' },
  { id: 8, left: '76%', top: '46%', size: '7px', opacity: '0.66', tone: 'gold' },
  { id: 9, left: '84%', top: '22%', size: '5px', opacity: '0.6', tone: 'gold' },
  { id: 10, left: '91%', top: '64%', size: '4px', opacity: '0.68', tone: 'emerald' },
  { id: 11, left: '16%', top: '46%', size: '4px', opacity: '0.5', tone: 'emerald' },
  { id: 12, left: '49%', top: '86%', size: '6px', opacity: '0.56', tone: 'gold' },
  { id: 13, left: '79%', top: '82%', size: '5px', opacity: '0.62', tone: 'emerald' },
  { id: 14, left: '94%', top: '38%', size: '6px', opacity: '0.58', tone: 'gold' },
];
</script>

<template>
  <header
    ref="stageRef"
    data-testid="library-hero-stage"
    :class="[
      'border-border-accent/70 bg-surface-canvas relative overflow-hidden border-b shadow-2xl',
      compact ? 'min-h-[210px]' : 'min-h-[560px] md:min-h-[630px]',
    ]"
    @mousemove="handlePointerMove"
    @mouseleave="handlePointerLeave"
  >
    <!-- =========================================================
         10 層獨立疊放之「生命樹桌遊圖書館」GSAP 滑鼠立體視差舞台
         每層綁定獨立 X / Y / 旋轉 / 微縮放景深係數，隨滑鼠平滑錯動
         ========================================================= -->

    <!-- Layer 1（最遠景）：生命樹桌遊圖書館宏偉環形聖殿全景 -->
    <div
      data-parallax-layer="1"
      data-parallax-x="-10"
      data-parallax-y="-8"
      data-parallax-duration="0.98"
      class="no-print pointer-events-none absolute -inset-10 z-[1]"
    >
      <img
        :src="sanctuaryLayerUrl"
        alt=""
        aria-hidden="true"
        class="h-full w-full object-cover object-center opacity-88"
      />
      <div
        class="from-surface-canvas/90 via-surface-canvas/45 to-surface-canvas/25 absolute inset-0 bg-gradient-to-r"
      />
    </div>

    <!-- Layer 2（遠中景）：生命樹發光翡翠樹冠枝影與斜射暖金聖光光柱 -->
    <div
      data-parallax-layer="2"
      data-parallax-x="-18"
      data-parallax-y="-12"
      data-parallax-duration="0.9"
      class="no-print pointer-events-none absolute -inset-8 z-[2] mix-blend-screen"
    >
      <TreeOfLifeParallaxArtwork variant="canopy" :compact="compact" />
    </div>

    <!-- Layer 3（中遠景）：右側盤旋金脈樹幹與雙層弧形藏書陽台 -->
    <div
      data-parallax-layer="3"
      data-parallax-x="-28"
      data-parallax-y="-16"
      data-parallax-duration="0.84"
      class="no-print pointer-events-none absolute -inset-8 z-[3] opacity-72 mix-blend-screen"
    >
      <img
        :src="bookshelvesLayerUrl"
        alt=""
        aria-hidden="true"
        class="hero-mask-right h-full w-full object-cover object-right"
      />
    </div>

    <!-- Layer 4（中景氛圍層）：古森翡翠霧氣、暖金樹脈環境光暈與流動光霧 -->
    <div
      data-parallax-layer="4"
      data-parallax-x="-34"
      data-parallax-y="-20"
      data-parallax-duration="0.78"
      class="no-print pointer-events-none absolute -inset-8 z-[4]"
    >
      <div
        class="animate-hero-aura bg-accent-primary/20 absolute -top-24 left-[14%] h-96 w-96 rounded-full blur-3xl"
      />
      <div
        class="animate-hero-aura bg-accent-price/24 absolute top-[14%] right-[18%] h-80 w-80 rounded-full blur-3xl"
      />
      <div
        class="animate-hero-mist from-surface-canvas via-surface-canvas/20 to-surface-header-start/35 absolute inset-0 bg-gradient-to-t"
      />
    </div>

    <!-- Layer 5（中景核心）：發光金脈樹根托起之雕花實木桌遊長桌與六角地圖 -->
    <div
      data-parallax-layer="5"
      data-parallax-x="-42"
      data-parallax-y="-24"
      data-parallax-rotate="1.2"
      data-parallax-duration="0.72"
      class="no-print pointer-events-none absolute inset-x-[-6%] -bottom-10 z-[5] flex justify-end opacity-84 mix-blend-screen"
    >
      <img
        :src="gamingTableLayerUrl"
        alt=""
        aria-hidden="true"
        :class="[
          'hero-mask-soft w-auto max-w-none object-contain',
          compact ? 'h-[220px]' : 'h-[340px] md:h-[430px]',
        ]"
      />
    </div>

    <!-- Layer 6（中前景左側）：懸浮翡翠琥珀多面骰與生命樹藤蔓黃銅沙漏 -->
    <div
      data-parallax-layer="6"
      data-parallax-x="38"
      data-parallax-y="26"
      data-parallax-rotate="3.6"
      data-parallax-scale="0.03"
      data-parallax-duration="0.64"
      class="no-print pointer-events-none absolute -bottom-8 -left-6 z-[6] hidden opacity-86 mix-blend-screen md:block lg:left-[1.5%]"
    >
      <img
        :src="emeraldDiceLayerUrl"
        alt=""
        aria-hidden="true"
        :class="[
          'animate-hero-float hero-mask-radial object-contain',
          compact ? 'h-32 w-32' : 'h-52 w-52 lg:h-64 lg:w-64',
        ]"
      />
    </div>

    <!-- Layer 7（中前景右側）：懸浮生命樹金箔燙印卡牌、木質米寶與魔晶 -->
    <div
      data-parallax-layer="7"
      data-parallax-x="52"
      data-parallax-y="34"
      data-parallax-rotate="-4"
      data-parallax-scale="0.035"
      data-parallax-duration="0.58"
      class="no-print pointer-events-none absolute top-14 right-2 z-[7] opacity-92 mix-blend-screen md:top-16 md:right-[3.5%]"
    >
      <img
        :src="meeplesCardsLayerUrl"
        alt=""
        aria-hidden="true"
        :class="[
          'animate-hero-float hero-mask-radial object-contain',
          compact ? 'h-32 w-32 sm:h-36 sm:w-36' : 'h-44 w-44 sm:h-56 sm:w-56 lg:h-72 lg:w-72',
        ]"
      />
    </div>

    <!-- Layer 8（近前景）：垂掛古森雕花黃銅精靈提燈與飄落金脈樹葉 -->
    <div
      data-parallax-layer="8"
      data-parallax-x="66"
      data-parallax-y="42"
      data-parallax-rotate="2.5"
      data-parallax-scale="0.04"
      data-parallax-duration="0.52"
      class="no-print pointer-events-none absolute -inset-6 z-[8] mix-blend-screen"
    >
      <TreeOfLifeParallaxArtwork variant="lanterns" :compact="compact" />
    </div>

    <!-- Layer 9（近景框景）：生命樹年輪六角星盤線框與四角微距藤葉框景 -->
    <div
      data-parallax-layer="9"
      data-parallax-x="80"
      data-parallax-y="48"
      data-parallax-rotate="-2"
      data-parallax-scale="0.045"
      data-parallax-duration="0.46"
      class="no-print pointer-events-none absolute -inset-8 z-[9]"
    >
      <TreeOfLifeParallaxArtwork variant="astrolabe-foliage" :compact="compact" />
    </div>

    <!-- Layer 10（最前景）：微距景深暖金與翡翠光孢 -->
    <div
      data-parallax-layer="10"
      data-parallax-x="98"
      data-parallax-y="58"
      data-parallax-duration="0.4"
      class="no-print pointer-events-none absolute -inset-12 z-[10]"
    >
      <span
        v-for="speck in foregroundDust"
        :key="speck.id"
        :class="[
          'animate-hero-aura absolute rounded-full blur-[1px]',
          speck.tone === 'gold' ? 'bg-accent-price' : 'bg-accent-primary',
        ]"
        :style="{
          left: speck.left,
          top: speck.top,
          width: speck.size,
          height: speck.size,
          opacity: speck.opacity,
        }"
      />
    </div>

    <!-- 滑鼠即時追蹤提燈聚光層（GSAP quickTo 獨立驅動） -->
    <div
      data-hero-spotlight
      aria-hidden="true"
      class="no-print hero-spotlight-glow pointer-events-none absolute top-0 left-0 z-[11] h-[420px] w-[420px] rounded-full opacity-0 mix-blend-screen blur-2xl"
    />

    <!-- =========================================================
         前景互動內容層：頂部 Logo + Tab 導覽列 & 典藏主視覺內容
         ========================================================= -->
    <div
      :class="[
        'relative z-20 mx-auto flex max-w-[1430px] flex-col justify-between px-4 md:px-6',
        compact ? 'min-h-[210px] py-6' : 'min-h-[560px] py-6 md:min-h-[630px] md:py-8',
      ]"
    >
      <!-- 頂部品牌 Logo 與四大 Tab 頁籤按鈕 -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <RouterLink
          to="/"
          data-gsap-btn
          class="text-text-primary inline-flex items-center gap-3 no-underline hover:no-underline"
        >
          <BrandLogo size="md" />
          <div>
            <span class="text-text-primary block font-serif text-base font-bold tracking-wide">
              桌遊圖書館
            </span>
            <span class="text-accent-primary block text-[11px] tracking-[0.16em] uppercase">
              BOARD GAME LIBRARY · {{ lastUpdated.replace(/-/g, '.') }}
            </span>
          </div>
        </RouterLink>

        <nav class="no-print flex flex-wrap items-center gap-2" aria-label="主要導覽">
          <RouterLink
            v-for="item in navItems"
            :key="item.name"
            :to="item.to"
            data-gsap-btn
            :class="[
              'sheen-overlay inline-flex min-h-10 items-center gap-1.5 rounded-md border px-4 py-2 text-sm font-medium no-underline backdrop-blur-sm transition-colors hover:no-underline',
              route.name === item.name
                ? 'border-accent-primary bg-surface-active/90 text-text-primary shadow-md'
                : 'border-border-strong/90 bg-surface-panel/80 text-text-secondary hover:border-accent-primary hover:text-text-primary',
            ]"
          >
            <span>{{ item.label }}</span>
            <span
              v-if="item.name === 'favorites'"
              data-testid="nav-favorites-count"
              :class="[
                'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold tabular-nums',
                favoriteCount > 0
                  ? 'bg-accent-price text-surface-canvas'
                  : 'bg-surface-elevated text-text-muted',
              ]"
            >
              {{ favoriteCount }}
            </span>
          </RouterLink>
        </nav>
      </div>

      <!-- 主視覺標題與指標區 -->
      <div :class="compact ? 'mt-6 max-w-2xl' : 'my-auto max-w-2xl space-y-5 py-8'">
        <h1
          data-hero-title
          :class="[
            'print-text-dark text-text-primary font-serif leading-tight font-bold tracking-tight drop-shadow-md',
            compact ? 'text-2xl md:text-3xl' : 'text-3xl md:text-5xl',
          ]"
        >
          <template v-if="compact">
            {{ compactTitles[String(route.name)] ?? '桌遊圖書館' }}
          </template>
          <template v-else>
            <span class="text-accent-price">桌遊圖書館</span>
          </template>
        </h1>

        <p
          v-if="!compact"
          data-hero-copy
          class="bg-surface-canvas/55 text-text-secondary max-w-xl rounded-lg p-3 text-sm leading-relaxed backdrop-blur-[2px] md:text-base"
        >
          在古老生命樹庇蔭的桌遊藏書閣中，完整典藏 {{ summary.totalGames }} 款精選桌遊、{{
            summary.bundledGameCount
          }}
          組擴充合輯與原創繁中玩法指南。移動滑鼠探索 10 層生命樹立體光影空間，或立即檢索全館收藏。
        </p>

        <!-- 快捷探索按鈕（僅首頁顯示） -->
        <div v-if="!compact" class="no-print flex flex-wrap items-center gap-3 pt-1">
          <BaseButton
            data-hero-cta
            variant="primary"
            class="sheen-overlay border-accent-price/70 bg-surface-active/95 hover:border-accent-price"
            @click="emit('explore')"
          >
            立即探索 {{ summary.totalGames }} 款藏書 ↓
          </BaseButton>
        </div>

        <!-- 四大核心典藏指標（僅首頁顯示，保留 #gameTotal 供檢核） -->
        <dl v-if="!compact" class="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
          <div
            data-hero-stat
            class="border-border-default bg-surface-panel/80 rounded-lg border px-3.5 py-2.5 backdrop-blur-sm"
          >
            <dt class="text-text-muted text-[11px]">館藏主系列</dt>
            <dd class="text-text-primary mt-0.5 text-xl font-bold tabular-nums">
              <span id="gameTotal">{{ summary.totalGames }}</span> 款
            </dd>
          </div>
          <div
            data-hero-stat
            class="border-border-default bg-surface-panel/80 rounded-lg border px-3.5 py-2.5 backdrop-blur-sm"
          >
            <dt class="text-text-muted text-[11px]">平均 BGG 評分</dt>
            <dd class="text-accent-score mt-0.5 text-xl font-bold tabular-nums">
              {{ summary.averageRating }}
            </dd>
          </div>
          <div
            data-hero-stat
            class="border-border-default bg-surface-panel/80 rounded-lg border px-3.5 py-2.5 backdrop-blur-sm"
          >
            <dt class="text-text-muted text-[11px]">發售價合計</dt>
            <dd class="text-accent-price mt-0.5 text-lg font-bold tabular-nums">
              {{ formatPriceTWD(summary.totalReleasePriceTWD) }}
            </dd>
          </div>
          <div
            data-hero-stat
            class="border-border-default bg-surface-panel/80 rounded-lg border px-3.5 py-2.5 backdrop-blur-sm"
          >
            <dt class="text-text-muted text-[11px]">購入價合計</dt>
            <dd class="text-accent-hero-gold mt-0.5 text-lg font-bold tabular-nums">
              {{ formatPriceTWD(summary.totalPurchasePriceTWD) }}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  </header>
</template>
