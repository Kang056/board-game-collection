<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import GameTableView from '@/components/collection/GameTableView.vue';
import GuideModal from '@/components/collection/GuideModal.vue';
import VirtualGameList from '@/components/collection/VirtualGameList.vue';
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
const {
  favoriteGames,
  favoriteIdSet,
  favoriteCount,
  isFavorite,
  toggleFavorite,
  clearFavorites,
  exportFavoritesJson,
  importFavoritesFromJson,
} = useFavorites();

const sortKey = ref<SortKey>(DEFAULT_SORT_KEY);
const viewMode = ref<ViewMode>('cards');
const importFileInputRef = ref<HTMLInputElement | null>(null);
const ioFeedback = ref<{
  readonly tone: 'success' | 'error';
  readonly message: string;
} | null>(null);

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

/** 匯出目前收藏清單為 JSON 備份檔案 */
const handleExportJson = () => {
  const { filename, content, count } = exportFavoritesJson();
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  ioFeedback.value = {
    tone: 'success',
    message: `已匯出 ${count} 款收藏清單（${filename}）`,
  };
};

/** 開啟隱藏檔案選擇器匯入收藏清單 JSON */
const handleOpenImportPicker = () => {
  importFileInputRef.value?.click();
};

/** 讀取 JSON 並匯入收藏清單（遇相同項目直接覆蓋） */
const handleImportFileChange = async (event: Event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }
  const file = target.files?.[0];
  if (!file) {
    return;
  }
  const rawText = await file.text();
  const result = importFavoritesFromJson(rawText);
  target.value = '';

  if (!result.ok) {
    ioFeedback.value = {
      tone: 'error',
      message: result.error,
    };
    return;
  }

  ioFeedback.value = {
    tone: 'success',
    message:
      result.overwrittenCount > 0
        ? `已匯入 ${result.importedCount} 款（新增 ${result.addedCount} 款、覆蓋 ${result.overwrittenCount} 款相同項目），目前共 ${result.totalCount} 款收藏`
        : `已成功匯入 ${result.importedCount} 款，目前共 ${result.totalCount} 款收藏`,
  };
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

        <div class="no-print flex flex-wrap items-center gap-2">
          <template v-if="favoriteCount > 0">
            <select
              :value="sortKey"
              aria-label="收藏清單排序"
              class="ds-select w-full sm:w-auto"
              @change="handleSortChange"
            >
              <option value="year">年份新至舊（預設）</option>
              <option value="index">原清單順序</option>
              <option value="rating">評分高至低</option>
              <option value="rank">總排名優先</option>
              <option value="weight">重量高至低</option>
              <option value="time">最長時間短至長</option>
            </select>

            <BaseButton :active="viewMode === 'cards'" @click="viewMode = 'cards'">
              卡片
            </BaseButton>
            <BaseButton :active="viewMode === 'table'" @click="viewMode = 'table'">
              總覽表
            </BaseButton>
            <BaseButton @click="handleExportCsv">匯出 CSV</BaseButton>
            <BaseButton
              data-testid="export-favorites-json-btn"
              aria-label="匯出收藏清單 JSON"
              @click="handleExportJson"
            >
              匯出 JSON
            </BaseButton>
          </template>

          <BaseButton
            data-testid="import-favorites-json-btn"
            aria-label="匯入收藏清單 JSON"
            @click="handleOpenImportPicker"
          >
            匯入 JSON
          </BaseButton>
          <input
            ref="importFileInputRef"
            type="file"
            accept=".json,application/json"
            data-testid="import-favorites-file-input"
            aria-label="選擇收藏清單 JSON 檔案"
            class="sr-only"
            @change="handleImportFileChange"
          />

          <BaseButton v-if="favoriteCount > 0" variant="ghost" @click="clearFavorites">
            清空收藏清單
          </BaseButton>
        </div>
      </div>

      <div
        v-if="ioFeedback"
        data-testid="favorites-io-feedback"
        role="status"
        aria-live="polite"
        :class="[
          'ds-panel-subtle flex items-center justify-between gap-3 px-4 py-2.5 text-sm',
          ioFeedback.tone === 'error'
            ? 'border-status-danger-text/50 text-status-danger-text'
            : 'border-accent-primary/50 text-accent-primary',
        ]"
      >
        <span>{{ ioFeedback.message }}</span>
        <button
          type="button"
          aria-label="關閉收藏匯入匯出提示"
          class="text-text-muted hover:text-text-primary cursor-pointer text-xs"
          @click="ioFeedback = null"
        >
          ✕
        </button>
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
      <VirtualGameList
        v-if="viewMode === 'cards'"
        :games="sortedFavoriteGames"
        :favorite-ids="favoriteIdSet"
        aria-label="收藏桌遊卡片列表"
        @open-guide="openGuide"
        @toggle-favorite="toggleFavorite"
      />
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
