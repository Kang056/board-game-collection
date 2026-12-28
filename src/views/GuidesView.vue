<script setup lang="ts">
import { computed, ref } from 'vue';
import FavoriteButton from '@/components/collection/FavoriteButton.vue';
import GuideModal from '@/components/collection/GuideModal.vue';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseEmptyState from '@/components/ui/BaseEmptyState.vue';
import { useCollectionFilter } from '@/composables/useCollectionFilter';
import { useFavorites } from '@/composables/useFavorites';
import { useStaggerEntrance } from '@/composables/useMotion';
import { matchesSearchQuery } from '@/utils/collectionFilter';
import { formatRange, resolveAssetUrl } from '@/utils/formatters';

const { allGames, activeGuideGame, openGuide, closeGuide } = useCollectionFilter();
const { isFavorite, toggleFavorite } = useFavorites();
const searchQuery = ref('');

const matchedGames = computed(() =>
  allGames.value.filter((game) => matchesSearchQuery(game, searchQuery.value)),
);

const guideCardDirections = [
  'left',
  'top',
  'right',
  'bottom-left',
  'bottom',
  'bottom-right',
  'top-left',
  'bottom',
  'top-right',
] as const;

const getGuideCardDir = (idx: number) => guideCardDirections[idx % guideCardDirections.length];

const containerRef = ref<HTMLElement | null>(null);
useStaggerEntrance(containerRef, '[data-animate]', () =>
  matchedGames.value.map((game) => game.id).join(','),
);
</script>

<template>
  <div ref="containerRef" class="space-y-5">
    <BaseCard data-animate data-animate-dir="top" class="space-y-3">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 data-animate-text class="text-text-primary font-serif text-xl font-bold">
            繁中玩法指南索引（共 {{ allGames.length }} 款）
          </h2>
          <p data-animate-text class="text-text-muted mt-1 text-xs">
            快速檢索任一款收藏之設置概念、行動步驟流程圖、勝利方向、版本提醒與 BGG
            說明書檔案區入口。
          </p>
        </div>
        <input
          v-model="searchQuery"
          type="search"
          aria-label="搜尋玩法指南"
          placeholder="篩選遊戲名稱、類型或機制"
          class="border-border-strong bg-surface-elevated text-text-primary placeholder:text-text-muted focus:border-accent-primary min-h-10 w-full rounded-md border px-3 py-2 text-sm focus:outline-none sm:w-72"
        />
      </div>
    </BaseCard>

    <div
      v-if="matchedGames.length > 0"
      class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
    >
      <article
        v-for="(game, idx) in matchedGames"
        :key="game.id"
        data-animate
        :data-animate-dir="getGuideCardDir(idx)"
        class="interactive-card border-border-default bg-surface-panel flex flex-col justify-between rounded-xl border p-4"
      >
        <div class="flex gap-3.5">
          <img
            data-animate-media
            :src="resolveAssetUrl(game.image)"
            :alt="game.en"
            loading="lazy"
            class="bg-surface-canvas h-24 w-20 shrink-0 rounded object-contain p-1"
          />
          <div class="min-w-0 flex-1">
            <div class="flex items-start justify-between gap-2">
              <h3 data-animate-text class="text-text-primary font-serif text-base font-bold">
                {{ game.index }}. {{ game.cn }}
              </h3>
              <FavoriteButton
                compact
                :favorited="isFavorite(game.id)"
                :game-name="game.cn"
                @toggle="toggleFavorite(game.id)"
              />
            </div>
            <p data-animate-text class="text-text-secondary truncate text-xs">{{ game.en }}</p>
            <p data-animate-text class="text-text-muted mt-1 text-xs tabular-nums">
              {{ formatRange(game.minplayers, game.maxplayers) }} 人 ·
              {{ formatRange(game.mintime, game.maxtime) }} 分鐘 · 步驟 {{ game.guide.flow.length }}
              步
            </p>
            <div data-animate-fade class="mt-2 flex flex-wrap gap-1">
              <BaseBadge v-for="t in game.types.slice(0, 3)" :key="t" tone="type">
                {{ t }}
              </BaseBadge>
            </div>
          </div>
        </div>

        <p data-animate-text class="text-text-muted mt-3 line-clamp-2 text-xs">
          {{ game.guide.goal }}
        </p>

        <div
          data-animate-fade
          class="border-border-default mt-4 flex items-center justify-between gap-2 border-t pt-3"
        >
          <a :href="game.rulesFilesURL" target="_blank" rel="noopener noreferrer" class="text-xs">
            BGG 檔案區
          </a>
          <BaseButton variant="primary" size="sm" @click="openGuide(game.index)">
            閱讀玩法指南
          </BaseButton>
        </div>
      </article>
    </div>

    <BaseEmptyState v-else title="找不到符合的玩法指南" description="請清除搜尋關鍵字重新檢索。">
      <template #action>
        <BaseButton variant="primary" @click="searchQuery = ''">清除搜尋</BaseButton>
      </template>
    </BaseEmptyState>

    <GuideModal
      :game="activeGuideGame"
      :is-favorite="activeGuideGame ? isFavorite(activeGuideGame.id) : false"
      @close="closeGuide"
      @toggle-favorite="toggleFavorite"
    />
  </div>
</template>
