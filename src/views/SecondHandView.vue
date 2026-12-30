<script setup lang="ts">
import { computed, ref } from 'vue';
import AssignBundleModal from '@/components/second-hand/AssignBundleModal.vue';
import BundleSummaryPanel from '@/components/second-hand/BundleSummaryPanel.vue';
import CreateBundleModal from '@/components/second-hand/CreateBundleModal.vue';
import SecondHandFilterBar from '@/components/second-hand/SecondHandFilterBar.vue';
import SecondHandGameRow from '@/components/second-hand/SecondHandGameRow.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseEmptyState from '@/components/ui/BaseEmptyState.vue';
import { useSecondHandCalculator } from '@/composables/useSecondHandCalculator';
import type { BoardGame } from '@/types/game';
import { ALL_GAMES_LIST_ID, type SecondHandPricingConfig } from '@/types/secondHand';

/**
 * Layer 4：二手開價計算機主頁面（R2–R5）
 * 統一注入 useSecondHandCalculator 狀態並於 View 層集中掛載所有彈窗。
 */
const {
  games,
  gamesById,
  bundles,
  activeListId,
  activeBundle,
  displayedGames,
  getBundleIdsForGame,
  setActiveListId,
  confirmGamePricing,
  createBundle,
  applyGameBundles,
  setBundleSellingPrice,
  resetBundleSellingPrice,
  exportActiveListJson,
  importBundleFromJson,
} = useSecondHandCalculator();

const isCreateModalOpen = ref<boolean>(false);

const ioFeedback = ref<{
  readonly tone: 'success' | 'error';
  readonly message: string;
} | null>(null);

const assignTarget = ref<{
  readonly game: BoardGame;
  readonly draftConfig: SecondHandPricingConfig;
} | null>(null);

/** 目前開啟添加彈窗之桌遊原本已加入的清單 ID 陣列 */
const assignInitialBundleIds = computed<readonly string[]>(() => {
  if (!assignTarget.value) {
    return [];
  }
  return getBundleIdsForGame(assignTarget.value.game.id);
});

/** 處理建立新二手組合清單 */
const handleCreateBundle = (payload: {
  readonly name: string;
  readonly gameIds: readonly number[];
}): void => {
  const result = createBundle(payload);
  if (result.ok) {
    isCreateModalOpen.value = false;
  }
};

/** 處理單款桌遊確認定價設定 */
const handleConfirmGamePricing = (payload: {
  readonly gameId: number;
  readonly config: SecondHandPricingConfig;
}): void => {
  confirmGamePricing(payload.gameId, payload.config);
};

/** 處理開啟添加至二手組合彈窗 */
const handleOpenAssignModal = (payload: {
  readonly gameId: number;
  readonly draftConfig: SecondHandPricingConfig;
}): void => {
  const targetGame = gamesById.get(payload.gameId);
  if (!targetGame) {
    return;
  }
  assignTarget.value = {
    game: targetGame,
    draftConfig: payload.draftConfig,
  };
};

/** 處理確認套用單款桌遊的二手組合勾選 */
const handleConfirmAssignBundles = (payload: {
  readonly gameId: number;
  readonly selectedBundleIds: ReadonlySet<string>;
  readonly draftConfig: SecondHandPricingConfig;
}): void => {
  applyGameBundles(payload);
  assignTarget.value = null;
};

/** 處理手動更新組合清單售價 */
const handleUpdateSellingPrice = (payload: {
  readonly bundleId: string;
  readonly price: number;
}): void => {
  setBundleSellingPrice(payload.bundleId, payload.price);
};

/** 處理匯出目前顯示之二手清單為 JSON 檔 */
const handleExportJson = (): void => {
  const { filename, content, listName } = exportActiveListJson();
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  ioFeedback.value = {
    tone: 'success',
    message: `已匯出「${listName}」清單（${filename}）`,
  };
};

/** 處理匯入二手清單 JSON 檔 */
const handleImportJson = (rawJson: string): void => {
  const result = importBundleFromJson(rawJson);
  if (!result.ok) {
    ioFeedback.value = {
      tone: 'error',
      message: result.error,
    };
    return;
  }
  ioFeedback.value = {
    tone: 'success',
    message: result.renamed
      ? `偵測到同名清單，已自動命名為「${result.bundle.name}」並匯入（共 ${result.bundle.items.length} 款桌遊）`
      : `已成功匯入「${result.bundle.name}」（共 ${result.bundle.items.length} 款桌遊）`,
  };
};
</script>

<template>
  <div class="space-y-5">
    <SecondHandFilterBar
      :active-list-id="activeListId"
      :bundles="bundles"
      @open-create-bundle="isCreateModalOpen = true"
      @select-list="setActiveListId"
      @export-json="handleExportJson"
      @import-json="handleImportJson"
    />

    <div
      v-if="ioFeedback"
      data-testid="second-hand-io-feedback"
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
        aria-label="關閉提示訊息"
        class="text-text-muted hover:text-text-primary cursor-pointer text-xs"
        @click="ioFeedback = null"
      >
        ✕
      </button>
    </div>

    <BundleSummaryPanel
      v-if="activeBundle"
      :bundle="activeBundle"
      @update-selling-price="handleUpdateSellingPrice"
      @reset-selling-price="resetBundleSellingPrice"
    />

    <section v-if="displayedGames.length > 0" aria-label="二手開價桌遊清單" class="space-y-3">
      <SecondHandGameRow
        v-for="entry in displayedGames"
        :key="`${activeListId}-${entry.game.id}`"
        :game="entry.game"
        :stored-config="entry.config"
        :active-list-id="activeListId"
        :bundle-count="getBundleIdsForGame(entry.game.id).length"
        @confirm="handleConfirmGamePricing"
        @open-assign-modal="handleOpenAssignModal"
      />
    </section>

    <BaseEmptyState
      v-else
      title="此二手組合清單目前沒有桌遊"
      description="可切回「所有桌遊」為喜愛的桌遊試算折扣並添加至此組合。"
    >
      <template #action>
        <BaseButton variant="primary" class="min-h-10" @click="setActiveListId(ALL_GAMES_LIST_ID)">
          切回所有桌遊
        </BaseButton>
      </template>
    </BaseEmptyState>

    <CreateBundleModal
      :open="isCreateModalOpen"
      :games="games"
      :existing-bundles="bundles"
      @close="isCreateModalOpen = false"
      @submit="handleCreateBundle"
    />

    <AssignBundleModal
      :open="assignTarget !== null"
      :game="assignTarget?.game ?? null"
      :draft-config="assignTarget?.draftConfig ?? null"
      :bundles="bundles"
      :initial-selected-bundle-ids="assignInitialBundleIds"
      @close="assignTarget = null"
      @confirm="handleConfirmAssignBundles"
    />
  </div>
</template>
