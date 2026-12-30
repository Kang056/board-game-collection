<script setup lang="ts">
import BaseCard from '@/components/ui/BaseCard.vue';
import { ALL_GAMES_LIST_ID, type SecondHandBundle } from '@/types/secondHand';

/**
 * 二手開價計算機篩選列（R2 嚴格邊界）
 * 僅提供「建立二手組合清單」圖示按鈕與「二手清單切換」下拉選單兩個控制項。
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
}>();

/** 處理二手清單切換下拉選單變更事件 */
const handleListChange = (event: Event): void => {
  const target = event.target;
  if (!(target instanceof HTMLSelectElement)) {
    return;
  }
  emit('selectList', target.value);
};
</script>

<template>
  <BaseCard data-testid="second-hand-filter-bar" padding="sm">
    <div class="flex flex-wrap items-center gap-3">
      <button
        type="button"
        data-testid="create-bundle-btn"
        aria-label="建立二手組合清單"
        title="建立二手組合清單"
        class="ds-icon-btn"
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
        class="ds-select min-h-10 min-w-48 flex-1 sm:flex-none"
        :value="activeListId"
        @change="handleListChange"
      >
        <option :value="ALL_GAMES_LIST_ID">所有桌遊</option>
        <option v-for="bundle in bundles" :key="bundle.id" :value="bundle.id">
          {{ bundle.name }}
        </option>
      </select>
    </div>
  </BaseCard>
</template>
