<script setup lang="ts">
import { ref } from 'vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import { ALL_GAMES_LIST_ID, type SecondHandBundle } from '@/types/secondHand';

/**
 * 二手開價計算機篩選列
 * 提供「建立二手組合清單」圖示按鈕、「二手清單切換」下拉選單，以及 JSON 匯出／匯入操作。
 */
defineProps<{
  /** 目前作用中之清單識別 ID */
  activeListId: string;
  /** 已建立之二手組合清單列表 */
  bundles: readonly SecondHandBundle[];
}>();

const emit = defineEmits<{
  /** 請求開啟建立二手組合清單彈窗 */
  openCreateBundle: [];
  /** 切換目前檢視的清單 */
  selectList: [listId: string];
  /** 匯出目前顯示之二手清單為 JSON */
  exportJson: [];
  /** 匯入 JSON 檔案文字內容 */
  importJson: [rawJson: string];
}>();

const fileInputRef = ref<HTMLInputElement | null>(null);

/** 處理二手清單切換下拉選單變更事件 */
const handleListChange = (event: Event): void => {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) {
    return;
  }
  emit('selectList', target.value);
};

/** 觸發隱藏檔案選擇器以匯入 JSON */
const handleOpenImportPicker = (): void => {
  fileInputRef.value?.click();
};

/** 讀取選取之 JSON 檔案並向上傳遞內容 */
const handleImportFileChange = async (event: Event): Promise<void> => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }
  const file = target.files?.[0];
  if (!file) {
    return;
  }
  const rawText = await file.text();
  emit('importJson', rawText);
  // 清空 value 以允許重複選取同一檔案
  target.value = '';
};
</script>

<template>
  <BaseCard data-testid="second-hand-filter-bar" padding="sm">
    <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div class="flex w-full min-w-0 items-center gap-2.5 sm:w-auto sm:flex-1">
        <button
          type="button"
          data-testid="create-bundle-btn"
          aria-label="建立二手組合清單"
          title="建立二手組合清單"
          class="ds-icon-btn shrink-0"
          @click="emit('openCreateBundle')"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" class="h-5 w-5">
            <path
              d="M4 6H15M4 12H12M4 18H12M17 11V19M13 15H21"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>

        <select
          data-testid="bundle-switcher"
          aria-label="二手清單切換"
          class="ds-select min-h-10 w-full min-w-0 flex-1 sm:max-w-xs"
          :value="activeListId"
          @change="handleListChange"
        >
          <option :value="ALL_GAMES_LIST_ID">所有桌遊</option>
          <option v-for="bundle in bundles" :key="bundle.id" :value="bundle.id">
            {{ bundle.name }}
          </option>
        </select>
      </div>

      <div class="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:shrink-0 sm:items-center">
        <BaseButton
          data-testid="export-bundle-btn"
          aria-label="匯出二手清單 JSON"
          class="whitespace-nowrap"
          @click="emit('exportJson')"
        >
          匯出 JSON
        </BaseButton>
        <BaseButton
          data-testid="import-bundle-btn"
          aria-label="匯入二手清單 JSON"
          class="whitespace-nowrap"
          @click="handleOpenImportPicker"
        >
          匯入 JSON
        </BaseButton>
        <input
          ref="fileInputRef"
          type="file"
          accept=".json,application/json"
          data-testid="import-bundle-file-input"
          aria-label="選擇二手清單 JSON 檔案"
          class="sr-only"
          @change="handleImportFileChange"
        />
      </div>
    </div>
  </BaseCard>
</template>
