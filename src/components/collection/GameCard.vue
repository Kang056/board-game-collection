<script setup lang="ts">
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import type { BoardGame } from '@/types/game';
import {
  formatNumber,
  formatPlayerPoll,
  formatRange,
  getRankLabel,
  resolveAssetUrl,
} from '@/utils/formatters';
import BundleBreakdownTable from './BundleBreakdownTable.vue';
import FavoriteButton from './FavoriteButton.vue';
import PriceComparison from './PriceComparison.vue';
import ScoreHexagon from './ScoreHexagon.vue';

const props = withDefaults(
  defineProps<{
    /** 單款桌遊完整結構化資料 */
    game: BoardGame;
    /** 是否已被使用者加入本機收藏清單 */
    isFavorite: boolean;
    /** 是否由虛擬捲軸接管單卡進場動效（避免與外層 ScrollTrigger 重複綁定） */
    virtualized?: boolean;
  }>(),
  {
    virtualized: false,
  },
);

const emit = defineEmits<{
  /** 開啟該款桌遊之繁中玩法指南彈窗 */
  openGuide: [gameIndex: number];
  /** 切換該款桌遊收藏狀態 */
  toggleFavorite: [gameId: number];
}>();
</script>

<template>
  <article
    :data-animate="props.virtualized ? undefined : ''"
    :data-virtual-card="props.virtualized ? '' : undefined"
    :class="[
      'interactive-card print-card ds-card grid grid-cols-1 overflow-hidden md:grid-cols-[225px_1fr]',
      props.virtualized ? 'my-0' : 'my-5',
    ]"
  >
    <div
      data-animate-media
      class="bg-surface-canvas md:border-border-default flex flex-col items-center gap-3.5 px-4 py-5 md:border-r"
    >
      <img
        :src="resolveAssetUrl(game.image)"
        :alt="`${game.en} BGG 代表封面`"
        loading="lazy"
        decoding="async"
        class="h-[200px] max-w-full object-contain md:h-[260px]"
      />
      <small class="text-text-muted text-center text-[11px] leading-relaxed">
        <a :href="game.imagepage" target="_blank" rel="noopener noreferrer">
          {{ game.imageLabel || 'BGG 代表封面／原圖頁' }}
        </a>
        <br />
        可能與持有版次不同
      </small>
    </div>

    <div class="p-5 md:p-6">
      <!-- 排名列 -->
      <div
        data-animate-fade
        class="print-text-muted text-text-secondary mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs"
      >
        <template v-if="game.ranks.length > 0">
          <span v-for="entry in game.ranks" :key="entry.name" class="tabular-nums">
            {{ getRankLabel(entry.name) }}：{{
              entry.rank ? `#${formatNumber(entry.rank)}` : '無有效排名'
            }}
          </span>
          <span v-if="game.rankSource" class="text-text-muted">
            （引用一般版
            <a :href="game.rankSource.url" target="_blank" rel="noopener noreferrer">
              {{ game.rankSource.name }}
            </a>
            排名）
          </span>
        </template>
        <span v-else>BGG 排名待核實</span>
      </div>

      <!-- 標題與評分 -->
      <div class="flex items-start gap-4">
        <div data-animate-media class="shrink-0">
          <ScoreHexagon :rating="game.rating" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <h3
              data-animate-text
              class="print-text-dark font-serif text-xl leading-snug font-bold md:text-2xl"
            >
              <span class="text-text-muted mr-1.5 text-sm font-normal tabular-nums">
                #{{ game.index }}
              </span>
              {{ game.cn }}
            </h3>
            <FavoriteButton
              :favorited="isFavorite"
              :game-name="game.cn"
              @toggle="emit('toggleFavorite', game.id)"
            />
          </div>
          <div data-animate-text class="print-text-muted text-text-secondary mt-0.5 text-base">
            {{ game.en }}
            <span class="text-text-muted text-sm tabular-nums">({{ game.year }})</span>
          </div>
          <div data-animate-fade class="print-text-muted text-text-muted mt-1 text-xs tabular-nums">
            {{ formatNumber(game.rated) }} 人評分 · {{ formatNumber(game.comments) }} 則評論 · Geek
            Rating {{ formatNumber(game.geek, 3) }}
          </div>
        </div>
      </div>

      <!-- 發售價與購入價 -->
      <PriceComparison
        :release-price-text="game.releasePriceText"
        :price-status="game.priceStatus"
        :purchase-price-text="game.purchasePriceText"
        :purchase-price-status="game.purchasePriceStatus"
      />

      <div class="text-text-muted text-xs">
        <span>{{ game.priceNote }}</span>
        <template v-if="game.priceSource">
          <br />
          <a :href="game.priceSource" target="_blank" rel="noopener noreferrer">發售價參考來源</a>
        </template>
      </div>

      <!-- 擴充明細表 -->
      <BundleBreakdownTable
        v-if="game.bundleParts && game.bundleParts.length > 0"
        :parts="game.bundleParts"
        :summary="game.bundleSummary"
        :total-release-text="game.releasePriceText"
        :total-purchase-text="game.purchasePriceText"
      />

      <!-- 特色介紹 -->
      <p
        data-animate-text
        class="print-text-dark text-text-secondary my-4 text-sm leading-relaxed md:text-[15px]"
      >
        {{ game.intro }}
      </p>

      <!-- 四大指標 -->
      <div
        class="border-border-default md:divide-border-default my-4 grid grid-cols-2 border-y md:grid-cols-4 md:divide-x"
      >
        <div data-animate-text class="py-3 pr-3">
          <b class="print-text-dark block text-lg font-bold tabular-nums">
            {{ formatRange(game.minplayers, game.maxplayers) }} 人
          </b>
          <small class="print-text-muted text-text-muted block text-xs">
            社群最佳：{{ formatPlayerPoll(game.best) }}人<br />
            推薦：{{ formatPlayerPoll(game.recommended) }}人<br />
            {{ formatNumber(game.playervotes) }} 票
          </small>
        </div>
        <div data-animate-text class="px-3 py-3">
          <b class="print-text-dark block text-lg font-bold tabular-nums">
            {{ formatRange(game.mintime, game.maxtime) }} 分鐘
          </b>
          <small class="print-text-muted text-text-muted block text-xs">BGG 遊玩時間</small>
        </div>
        <div data-animate-text class="px-0 py-3 md:px-3">
          <b class="print-text-dark block text-lg font-bold tabular-nums">
            {{ game.age }} 歲以上
          </b>
          <small class="print-text-muted text-text-muted block text-xs">
            社群：{{ game.communityage || '尚無資料' }}
          </small>
        </div>
        <div data-animate-text class="px-3 py-3">
          <b class="text-accent-warm block text-lg font-bold tabular-nums">
            {{ formatNumber(game.weight, 2) }} / 5
          </b>
          <small class="print-text-muted text-text-muted block text-xs">
            重量（複雜度）<br />
            {{ formatNumber(game.weightvotes) }} 票
          </small>
        </div>
      </div>

      <!-- 類型與機制標籤 -->
      <div data-animate-fade class="my-3">
        <strong class="text-text-secondary mb-1.5 block text-xs font-semibold">遊戲類型</strong>
        <div class="flex flex-wrap gap-1.5">
          <BaseBadge v-for="t in game.types" :key="t" tone="type">{{ t }}</BaseBadge>
        </div>
      </div>

      <div data-animate-fade class="my-3">
        <strong class="text-text-secondary mb-1.5 block text-xs font-semibold">遊戲機制</strong>
        <div class="flex flex-wrap gap-1.5">
          <BaseBadge v-for="mech in game.mechanisms.slice(0, 6)" :key="mech.en" tone="mechanic">
            {{ mech.zh }}
          </BaseBadge>
          <BaseBadge v-if="game.mechanisms.length > 6" tone="mechanic">
            另有 {{ game.mechanisms.length - 6 }} 項
          </BaseBadge>
        </div>
      </div>

      <!-- 規則與玩法指南操作列 -->
      <div data-animate-fade class="no-print my-4 flex flex-wrap items-center gap-2.5">
        <BaseButton variant="primary" size="sm" @click="emit('openGuide', game.index)">
          開啟繁中玩法指南
        </BaseButton>
        <a
          :href="game.rulesFilesURL"
          target="_blank"
          rel="noopener noreferrer"
          class="border-border-strong bg-surface-elevated text-accent-primary hover:border-accent-primary inline-flex min-h-9 items-center rounded-md border px-3 py-1.5 text-xs font-medium no-underline hover:no-underline"
        >
          BGG 說明書檔案區
        </a>
        <span class="text-text-muted text-xs">{{ game.rulesStatus }}</span>
      </div>

      <!-- 外部連結 -->
      <div class="my-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        <a :href="game.url" target="_blank" rel="noopener noreferrer">BGG #{{ game.id }}</a>
        <a :href="`${game.url}/stats`" target="_blank" rel="noopener noreferrer">統計</a>
        <a :href="`${game.url}/versions`" target="_blank" rel="noopener noreferrer">版本</a>
        <a
          v-for="extra in game.additional"
          :key="extra.url"
          :href="extra.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ extra.label }}
        </a>
      </div>

      <!-- 版次備註 -->
      <p
        data-animate-fade
        class="border-border-default text-text-note mt-3 border-t pt-2.5 text-xs"
      >
        {{ game.note }}
      </p>

      <!-- 詳細展開區 -->
      <details class="text-text-secondary mt-3 text-xs">
        <summary class="text-accent-primary cursor-pointer font-medium">
          展開完整 BGG 分類、全部機制、設計師與出版社資訊
        </summary>
        <div class="bg-surface-subtle mt-3 grid grid-cols-1 gap-4 rounded-lg p-4 md:grid-cols-2">
          <div class="space-y-1.5">
            <p>
              <strong class="text-text-primary">設計師：</strong>
              {{ game.designer.join('、') || '尚無資料' }}
            </p>
            <p>
              <strong class="text-text-primary">美術：</strong>
              {{ game.artist.join('、') || '尚無資料' }}
            </p>
            <p>
              <strong class="text-text-primary">出版社：</strong>
              {{ game.publishers.join('、') || '尚無資料' }}
            </p>
            <p>
              <strong class="text-text-primary">語言依賴：</strong>
              {{ game.language || '尚無資料' }}
            </p>
            <p>
              <strong class="text-text-primary">BGG Type：</strong>
              {{ game.bggtypes.join('、') || '尚無資料' }}
            </p>
            <p>
              <strong class="text-text-primary">BGG Category：</strong>
              {{ game.categories.join('、') || '尚無資料' }}
            </p>
            <p>
              <strong class="text-text-primary">BGG 快照日期：</strong>
              {{ game.bggSnapshotDate }}
            </p>
          </div>
          <div>
            <strong class="text-text-primary mb-2 block">
              全部遊戲機制（{{ game.mechanisms.length }} 項）
            </strong>
            <ul class="columns-1 gap-4 space-y-1 sm:columns-2">
              <li v-for="mech in game.mechanisms" :key="mech.en" class="break-inside-avoid">
                {{ mech.zh }}
                <span class="text-text-muted">({{ mech.en }})</span>
              </li>
            </ul>
          </div>
        </div>
      </details>
    </div>
  </article>
</template>
