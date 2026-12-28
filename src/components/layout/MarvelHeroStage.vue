<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import { useHeroStageMotion } from '@/composables/useMotion';
import type { CollectionSummary } from '@/types/game';
import { formatPriceTWD, resolveAssetUrl } from '@/utils/formatters';

defineProps<{
  summary: CollectionSummary;
  lastUpdated: string;
}>();

const emit = defineEmits<{
  explore: [];
  openFeaturedGuide: [];
}>();

const stageRef = ref<HTMLElement | null>(null);
const visualCardRef = ref<HTMLElement | null>(null);
const bgLayerRef = ref<HTMLElement | null>(null);

const { handlePointerMove, handlePointerLeave } = useHeroStageMotion(
  stageRef,
  visualCardRef,
  bgLayerRef,
);

const heroImageUrl = resolveAssetUrl('img/hero/marvel-champions-hero.jpg');
</script>

<template>
  <section
    ref="stageRef"
    class="no-print border-border-accent/70 bg-surface-canvas relative mb-8 overflow-hidden rounded-2xl border shadow-2xl"
    @mousemove="handlePointerMove"
    @mouseleave="handlePointerLeave"
  >
    <!-- 動態背景景深層：主視覺柔焦 + 紅金能量光暈 + 薄霧 -->
    <div ref="bgLayerRef" class="pointer-events-none absolute -inset-8 overflow-hidden">
      <img
        :src="heroImageUrl"
        alt=""
        aria-hidden="true"
        class="h-full w-full scale-110 object-cover opacity-28 blur-md"
      />
      <div
        class="animate-hero-aura bg-accent-hero-red/25 absolute -top-24 -left-24 h-96 w-96 rounded-full blur-3xl"
      />
      <div
        class="animate-hero-aura bg-accent-hero-gold/20 absolute -right-24 -bottom-24 h-96 w-96 rounded-full blur-3xl"
      />
      <div
        class="animate-hero-mist from-surface-canvas via-surface-canvas/80 to-surface-header-start/65 absolute inset-0 bg-gradient-to-r"
      />
    </div>

    <!-- 主內容舞台 -->
    <div
      class="relative z-10 grid grid-cols-1 items-center gap-8 px-6 py-10 md:px-10 md:py-14 lg:grid-cols-[1.2fr_0.85fr]"
    >
      <div class="space-y-5">
        <div
          data-hero-badge
          class="border-accent-hero-gold/40 bg-surface-panel/80 text-accent-hero-gold inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-wider backdrop-blur-xs"
        >
          <span class="animate-badge-beacon bg-accent-hero-red inline-block h-2 w-2 rounded-full" />
          BGG 官方數據快照 · {{ lastUpdated.replace(/-/g, '.') }} 同步更新
        </div>

        <h2
          data-hero-title
          class="text-text-primary font-serif text-3xl leading-tight font-bold tracking-tight md:text-5xl"
        >
          探索 Howard 的<br />
          <span class="text-accent-hero-gold">桌遊典藏宇宙</span>
        </h2>

        <p data-hero-copy class="text-text-secondary max-w-xl text-sm leading-relaxed md:text-base">
          以《漫威傳奇再起》核心戰役領銜，完整收錄 {{ summary.totalGames }} 款精選桌遊、{{
            summary.bundledGameCount
          }}
          組擴充合輯與原創繁中玩法流程圖。一鍵跨欄搜尋、切換卡片／總覽表，快速掌握評分、複雜度與價格明細。
        </p>

        <!-- 快捷 CTA -->
        <div class="flex flex-wrap items-center gap-3 pt-1">
          <BaseButton
            data-hero-cta
            variant="primary"
            class="sheen-overlay border-accent-hero-gold/60 bg-accent-hero-red/85 hover:bg-accent-hero-red"
            @click="emit('explore')"
          >
            立即探索 {{ summary.totalGames }} 款收藏 ↓
          </BaseButton>
          <BaseButton data-hero-cta class="sheen-overlay" @click="emit('openFeaturedGuide')">
            閱讀漫威傳奇再起指南
          </BaseButton>
          <RouterLink
            data-hero-cta
            to="/stats"
            class="sheen-overlay border-border-strong bg-surface-elevated/90 text-text-secondary hover:border-accent-primary hover:text-text-primary inline-flex min-h-10 items-center rounded-md border px-4 py-2 text-sm font-medium no-underline transition-colors hover:no-underline"
          >
            查看統計儀表板 →
          </RouterLink>
        </div>

        <!-- 精簡數據膠囊 -->
        <dl class="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
          <div
            data-hero-stat
            class="border-border-default bg-surface-panel/75 rounded-lg border px-3.5 py-2.5 backdrop-blur-xs"
          >
            <dt class="text-text-muted text-[11px]">主遊戲／系列</dt>
            <dd class="text-text-primary mt-0.5 text-xl font-bold tabular-nums">
              {{ summary.totalGames }} 款
            </dd>
          </div>
          <div
            data-hero-stat
            class="border-border-default bg-surface-panel/75 rounded-lg border px-3.5 py-2.5 backdrop-blur-xs"
          >
            <dt class="text-text-muted text-[11px]">平均 BGG 評分</dt>
            <dd class="text-accent-score mt-0.5 text-xl font-bold tabular-nums">
              {{ summary.averageRating }}
            </dd>
          </div>
          <div
            data-hero-stat
            class="border-border-default bg-surface-panel/75 rounded-lg border px-3.5 py-2.5 backdrop-blur-xs"
          >
            <dt class="text-text-muted text-[11px]">發售價合計</dt>
            <dd class="text-accent-price mt-0.5 text-lg font-bold tabular-nums">
              {{ formatPriceTWD(summary.totalReleasePriceTWD) }}
            </dd>
          </div>
          <div
            data-hero-stat
            class="border-border-default bg-surface-panel/75 rounded-lg border px-3.5 py-2.5 backdrop-blur-xs"
          >
            <dt class="text-text-muted text-[11px]">購入價合計</dt>
            <dd class="text-accent-hero-gold mt-0.5 text-lg font-bold tabular-nums">
              {{ formatPriceTWD(summary.totalPurchasePriceTWD) }}
            </dd>
          </div>
        </dl>
      </div>

      <!-- 右側：漫威傳奇再起 3D 浮動主視覺舞台 -->
      <div data-hero-visual class="flex justify-center lg:justify-end">
        <div
          ref="visualCardRef"
          class="animate-hero-float sheen-overlay group border-accent-hero-gold/65 bg-surface-panel relative w-full max-w-[340px] cursor-pointer overflow-hidden rounded-2xl border-2 shadow-2xl"
          @click="emit('openFeaturedGuide')"
        >
          <img
            :src="heroImageUrl"
            alt="漫威傳奇再起 Marvel Champions: The Card Game 主視覺"
            class="block aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div
            class="from-surface-canvas via-surface-canvas/85 absolute inset-x-0 bottom-0 bg-gradient-to-t to-transparent p-4"
          >
            <div class="flex items-center justify-between gap-2">
              <span
                class="bg-accent-hero-red text-text-primary rounded px-2 py-0.5 text-[11px] font-bold tracking-wide"
              >
                主打收藏 #1
              </span>
              <span class="text-accent-hero-gold text-xs font-bold tabular-nums">
                BGG 8.1 · #52
              </span>
            </div>
            <p class="text-text-primary mt-1.5 font-serif text-lg font-bold">漫威傳奇再起</p>
            <p class="text-text-secondary text-xs">
              Marvel Champions LCG · 含主遊戲與 6 項擴充合輯
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
