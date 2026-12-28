<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import GameCard from '@/components/collection/GameCard.vue';
import GameTableView from '@/components/collection/GameTableView.vue';
import GuideModal from '@/components/collection/GuideModal.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseEmptyState from '@/components/ui/BaseEmptyState.vue';
import { useFavorites } from '@/composables/useFavorites';
import { useStaggerEntrance } from '@/composables/useMotion';
import { COLLECTION_LAST_UPDATED } from '@/data/games';
import type { BoardGame, SortKey, ViewMode } from '@/types/game';
import { DEFAULT_SORT_KEY, sortBoardGames } from '@/utils/collectionFilter';
import { computeCollectionSummary } from '@/utils/collectionStats';
import { downloadCollectionCsv } from '@/utils/csvExporter';
import { formatNumber, formatPriceTWD } from '@/utils/formatters';

const route = useRoute();
const router = useRouter();
const { favoriteGames, favoriteIdSet, favoriteCount, isFavorite, toggleFavorite, clearFavorites } =
  useFavorites();

const sortKey = ref<SortKey>(DEFAULT_SORT_KEY);
const viewMode = ref<ViewMode>('cards');

const sortedFavoriteGames = computed<readonly BoardGame[]>(() =>
  sortBoardGames(favoriteGames.value, sortKey.value),
);

const favoriteSummary = computed(() =>
  favoriteGames.value.length > 0 ? computeCollectionSummary(favoriteGames.value) : null,
);

const activeGuideGame = computed<BoardGame | null>(() => {
  const rawGuide = route.query.guide;
  const guideStr =
    typeof rawGuide === 'string'
      ? rawGuide
      : Array.isArray(rawGuide) && typeof rawGuide[0] === 'string'
        ? rawGuide[0]
        : '';
  if (!guideStr) {
    return null;
  }
  const idx = Number(guideStr);
  if (!Number.isInteger(idx)) {
    return null;
  }
  return favoriteGames.value.find((game) => game.index === idx) ?? null;
});

const openGuide = (gameIndex: number) => {
  void router.replace({
    query: {
      ...route.query,
      guide: String(gameIndex),
    },
  });
};

const closeGuide = () => {
  const nextQuery = { ...route.query };
  delete nextQuery.guide;
  void router.replace({ query: nextQuery });
};

const handleSortChange = (event: Event) => {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) {
    return;
  }
  const value = target.value;
  if (
    value === 'year' ||
    value === 'index' ||
    value === 'rating' ||
    value === 'rank' ||
    value === 'weight' ||
    value === 'time'
  ) {
    sortKey.value = value;
  }
};

const handleExportCsv = () => {
  downloadCollectionCsv(sortedFavoriteGames.value, COLLECTION_LAST_UPDATED);
};

const containerRef = ref<HTMLElement | null>(null);
useStaggerEntrance(containerRef, '[data-animate]', () => [
  sortedFavoriteGames.value.map((game) => game.id).join(','),
  viewMode.value,
]);
</script>

<template>
  <div ref="containerRef" class="space-y-5">
    <BaseCard data-animate data-animate-dir="top" class="space-y-4">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 data-animate-text class="text-text-primary font-serif text-xl font-bold">
            我的收藏清單（共 <span class="text-accent-price tabular-nums">{{ favoriteCount }}</span>
            款）
          </h2>
          <p data-animate-text class="text-text-muted mt-1 text-xs">
            收藏紀錄會自動保存於此瀏覽器本機，隨時可快速回顧心儀的桌遊、比較價位或匯出清單。
          </p>
        </div>

        <div v-if="favoriteCount > 0" class="no-print flex flex-wrap items-center gap-2">
          <select
            :value="sortKey"
            aria-label="收藏清單排序"
            class="border-border-strong bg-surface-elevated text-text-primary focus:border-accent-primary min-h-10 rounded-md border px-3 py-2 text-sm focus:outline-none"
            @change="handleSortChange"
          >
            <option value="year">年份新至舊（預設）</option>
            <option value="index">原清單順序</option>
            <option value="rating">評分高至低</option>
            <option value="rank">總排名優先</option>
            <option value="weight">重量高至低</option>
            <option value="time">最長時間短至長</option>
          </select>

          <BaseButton :active="viewMode === 'cards'" @click="viewMode = 'cards'"> 卡片 </BaseButton>
          <BaseButton :active="viewMode === 'table'" @click="viewMode = 'table'">
            總覽表
          </BaseButton>
          <BaseButton @click="handleExportCsv">匯出 CSV</BaseButton>
          <BaseButton variant="ghost" @click="clearFavorites">清空收藏清單</BaseButton>
        </div>
      </div>

      <dl
        v-if="favoriteSummary"
        class="border-border-default grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-4"
      >
        <div
          data-animate-fade
          class="border-border-default bg-surface-subtle rounded-lg border px-3.5 py-2.5"
        >
          <dt class="text-text-muted text-[11px]">已收藏桌遊</dt>
          <dd class="text-text-primary mt-0.5 text-lg font-bold tabular-nums">
            {{ favoriteSummary.totalGames }} 款
          </dd>
        </div>
        <div
          data-animate-fade
          class="border-border-default bg-surface-subtle rounded-lg border px-3.5 py-2.5"
        >
          <dt class="text-text-muted text-[11px]">平均 BGG 評分</dt>
          <dd class="text-accent-score mt-0.5 text-lg font-bold tabular-nums">
            {{ formatNumber(favoriteSummary.averageRating, 2) }}
          </dd>
        </div>
        <div
          data-animate-fade
          class="border-border-default bg-surface-subtle rounded-lg border px-3.5 py-2.5"
        >
          <dt class="text-text-muted text-[11px]">發售價合計</dt>
          <dd class="text-accent-price mt-0.5 text-lg font-bold tabular-nums">
            {{ formatPriceTWD(favoriteSummary.totalReleasePriceTWD) }}
          </dd>
        </div>
        <div
          data-animate-fade
          class="border-border-default bg-surface-subtle rounded-lg border px-3.5 py-2.5"
        >
          <dt class="text-text-muted text-[11px]">購入價合計</dt>
          <dd class="text-accent-hero-gold mt-0.5 text-lg font-bold tabular-nums">
            {{ formatPriceTWD(favoriteSummary.totalPurchasePriceTWD) }}
          </dd>
        </div>
      </dl>
    </BaseCard>

    <template v-if="sortedFavoriteGames.length > 0">
      <section v-if="viewMode === 'cards'" aria-label="收藏桌遊卡片列表">
        <GameCard
          v-for="game in sortedFavoriteGames"
          :key="game.id"
          :game="game"
          :is-favorite="isFavorite(game.id)"
          @open-guide="openGuide"
          @toggle-favorite="toggleFavorite"
        />
      </section>
      <section v-else aria-label="收藏桌遊總覽表">
        <GameTableView
          :games="sortedFavoriteGames"
          :favorite-ids="favoriteIdSet"
          @open-guide="openGuide"
          @toggle-favorite="toggleFavorite"
        />
      </section>
    </template>

    <BaseEmptyState
      v-else
      title="目前尚未收藏任何桌遊"
      description="前往收藏總覽或繁中玩法指南，點擊任一款桌遊上的「收藏」按鈕即可加入您的專屬清單。"
    >
      <template #action>
        <RouterLink
          to="/"
          data-gsap-btn
          class="border-accent-primary bg-surface-active text-text-primary hover:bg-surface-table-head inline-flex min-h-10 items-center justify-center rounded-md border px-4 py-2 text-sm font-medium no-underline transition-colors hover:no-underline"
        >
          前往探索收藏總覽
        </RouterLink>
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
