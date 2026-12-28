<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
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

const libraryBgUrl = resolveAssetUrl('img/hero/library-bg.jpg');
const libraryTableUrl = resolveAssetUrl('img/hero/library-table.jpg');
const libraryDiceUrl = resolveAssetUrl('img/hero/library-dice.jpg');
const libraryMeeplesUrl = resolveAssetUrl('img/hero/library-meeples.jpg');

interface DustSpeck {
  readonly id: number;
  readonly left: string;
  readonly top: string;
  readonly size: string;
  readonly opacity: string;
}

const foregroundDust: readonly DustSpeck[] = [
  { id: 1, left: '12%', top: '22%', size: '5px', opacity: '0.65' },
  { id: 2, left: '28%', top: '68%', size: '4px', opacity: '0.55' },
  { id: 3, left: '46%', top: '18%', size: '6px', opacity: '0.5' },
  { id: 4, left: '62%', top: '76%', size: '5px', opacity: '0.7' },
  { id: 5, left: '78%', top: '28%', size: '7px', opacity: '0.6' },
  { id: 6, left: '89%', top: '62%', size: '4px', opacity: '0.65' },
  { id: 7, left: '34%', top: '40%', size: '3px', opacity: '0.5' },
  { id: 8, left: '71%', top: '48%', size: '5px', opacity: '0.55' },
];
</script>

<template>
  <header
    ref="stageRef"
    data-testid="library-hero-stage"
    :class="[
      'border-border-accent/70 bg-surface-canvas relative overflow-hidden border-b shadow-2xl',
      compact ? 'min-h-[210px]' : 'min-h-[560px] md:min-h-[620px]',
    ]"
    @mousemove="handlePointerMove"
    @mouseleave="handlePointerLeave"
  >
    <!-- =========================================================
         7 層獨立疊放之生命樹圖書館 GSAP 滑鼠上下左右視差舞台
         每層皆綁定不同 X / Y / 旋轉景深係數，隨滑鼠平滑立體位移
         ========================================================= -->

    <!-- Layer 1（最遠景）：生命樹圖書館宏偉古森藏書閣全景 -->
    <div
      data-parallax-layer="1"
      data-parallax-x="-14"
      data-parallax-y="-10"
      data-parallax-duration="0.9"
      class="no-print pointer-events-none absolute -inset-8 z-[1]"
    >
      <img
        :src="libraryBgUrl"
        alt=""
        aria-hidden="true"
        class="h-full w-full object-cover object-center opacity-78"
      />
      <div
        class="from-surface-canvas/92 via-surface-canvas/58 to-surface-canvas/45 absolute inset-0 bg-gradient-to-r"
      />
    </div>

    <!-- Layer 2（中遠景）：古森翠綠樹冠流光與暖金樹脈氛圍光柱 -->
    <div
      data-parallax-layer="2"
      data-parallax-x="-24"
      data-parallax-y="-16"
      data-parallax-duration="0.82"
      class="no-print pointer-events-none absolute -inset-8 z-[2]"
    >
      <div
        class="animate-hero-aura bg-accent-primary/20 absolute -top-20 left-[12%] h-96 w-96 rounded-full blur-3xl"
      />
      <div
        class="animate-hero-aura bg-accent-price/24 absolute top-[18%] right-[16%] h-80 w-80 rounded-full blur-3xl"
      />
      <div
        class="animate-hero-mist from-surface-canvas to-surface-header-start/40 absolute inset-0 bg-gradient-to-t via-transparent"
      />
    </div>

    <!-- Layer 3（中景）：古典實木桌遊長桌、暖光檯燈與六角羊皮紙地圖 -->
    <div
      data-parallax-layer="3"
      data-parallax-x="-36"
      data-parallax-y="-22"
      data-parallax-duration="0.74"
      class="no-print pointer-events-none absolute inset-x-[-6%] -bottom-10 z-[3] flex justify-end opacity-78 mix-blend-screen"
    >
      <img
        :src="libraryTableUrl"
        alt=""
        aria-hidden="true"
        :class="[
          'hero-mask-soft w-auto max-w-none object-contain',
          compact ? 'h-[220px]' : 'h-[340px] md:h-[430px]',
        ]"
      />
    </div>

    <!-- Layer 4（中前景左側）：懸浮翡翠琥珀多面骰與黃銅沙漏 -->
    <div
      data-parallax-layer="4"
      data-parallax-x="46"
      data-parallax-y="32"
      data-parallax-rotate="3.5"
      data-parallax-duration="0.65"
      class="no-print pointer-events-none absolute -bottom-8 -left-6 z-[4] hidden opacity-82 mix-blend-lighten md:block lg:left-[2%]"
    >
      <img
        :src="libraryDiceUrl"
        alt=""
        aria-hidden="true"
        :class="[
          'animate-hero-float hero-mask-radial object-contain',
          compact ? 'h-32 w-32' : 'h-52 w-52 lg:h-64 lg:w-64',
        ]"
      />
    </div>

    <!-- Layer 5（中前景右側）：懸浮彩色木質米寶、古典燙金卡牌與寶石 -->
    <div
      data-parallax-layer="5"
      data-parallax-x="58"
      data-parallax-y="38"
      data-parallax-rotate="-4"
      data-parallax-duration="0.58"
      class="no-print pointer-events-none absolute top-14 right-2 z-[5] opacity-90 mix-blend-lighten md:top-16 md:right-[4%]"
    >
      <img
        :src="libraryMeeplesUrl"
        alt=""
        aria-hidden="true"
        :class="[
          'animate-hero-float hero-mask-radial object-contain',
          compact ? 'h-32 w-32 sm:h-36 sm:w-36' : 'h-44 w-44 sm:h-56 sm:w-56 lg:h-72 lg:w-72',
        ]"
      />
    </div>

    <!-- Layer 6（前景景深裝飾）：典藏六角幾何星盤與暖金細線框架 -->
    <div
      data-parallax-layer="6"
      data-parallax-x="74"
      data-parallax-y="44"
      data-parallax-rotate="2"
      data-parallax-duration="0.52"
      class="no-print pointer-events-none absolute inset-0 z-[6] overflow-hidden"
    >
      <div
        class="border-accent-price/25 absolute -top-24 -right-24 h-80 w-80 rounded-full border"
      />
      <div
        class="border-accent-primary/25 absolute -top-14 -right-14 h-60 w-60 rounded-full border border-dashed"
      />
      <div
        class="border-accent-score/20 absolute -bottom-28 left-[34%] h-72 w-72 rounded-full border"
      />
    </div>

    <!-- Layer 7（最前景）：微距金色光塵與暗角立體光霧 -->
    <div
      data-parallax-layer="7"
      data-parallax-x="92"
      data-parallax-y="54"
      data-parallax-duration="0.45"
      class="no-print pointer-events-none absolute -inset-12 z-[7]"
    >
      <span
        v-for="speck in foregroundDust"
        :key="speck.id"
        class="animate-hero-aura bg-accent-price absolute rounded-full blur-[1px]"
        :style="{
          left: speck.left,
          top: speck.top,
          width: speck.size,
          height: speck.size,
          opacity: speck.opacity,
        }"
      />
    </div>

    <!-- =========================================================
         前景互動內容層：頂部 Logo + Tab 導覽列 & 典藏主視覺內容
         ========================================================= -->
    <div
      :class="[
        'relative z-10 mx-auto flex max-w-[1430px] flex-col justify-between px-4 md:px-6',
        compact ? 'min-h-[210px] py-6' : 'min-h-[560px] py-6 md:min-h-[620px] md:py-8',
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
              生命樹圖書館
            </span>
            <span class="text-accent-primary block text-[11px] tracking-[0.16em] uppercase">
              TREE OF LIFE LIBRARY · {{ lastUpdated.replace(/-/g, '.') }}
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
            {{ compactTitles[String(route.name)] ?? '生命樹圖書館' }}
          </template>
          <template v-else>
            <span class="text-accent-price">生命樹圖書館</span>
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
          組擴充合輯與原創繁中玩法指南。移動滑鼠探索 7 層立體光影空間，或立即檢索全館收藏。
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
