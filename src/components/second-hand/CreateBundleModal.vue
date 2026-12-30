<script setup lang="ts">
import { ref, watch } from 'vue';
import GameMultiSelect from '@/components/second-hand/GameMultiSelect.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import type { BoardGame } from '@/types/game';
import type { SecondHandBundle } from '@/types/secondHand';
import { validateBundleName } from '@/utils/secondHand';

/**
 * 建立二手組合清單彈窗（R4）
 * 統一掛載於 SecondHandView，包含清單名稱輸入框、文件流多選下拉選單與行內驗證。
 */
const props = defineProps<{
  /** 是否開啟彈窗 */
  open: boolean;
  /** 全部可選館藏桌遊清單 */
  games: readonly BoardGame[];
  /** 現有二手組合清單（用於檢查名稱重複） */
  existingBundles: readonly SecondHandBundle[];
}>();

const emit = defineEmits<{
  /** 關閉彈窗 */
  close: [];
  /** 驗證通過後送出建立清單資料 */
  submit: [payload: { readonly name: string; readonly gameIds: readonly number[] }];
}>();

const bundleName = ref<string>('');
const selectedGameIds = ref<readonly number[]>([]);
const errorMessage = ref<string | null>(null);

/** 每次開啟彈窗時重設表單狀態與錯誤提示 */
watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      bundleName.value = '';
      selectedGameIds.value = [];
      errorMessage.value = null;
    }
  },
);

/** 更新名稱輸入並清除既有錯誤提示 */
const handleNameInput = (event: Event): void => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }
  bundleName.value = target.value;
  if (errorMessage.value !== null) {
    errorMessage.value = null;
  }
};

/** 驗證清單名稱並送出建立要求 */
const handleSubmit = (): void => {
  const validationError = validateBundleName(bundleName.value, props.existingBundles);
  if (validationError !== null) {
    errorMessage.value = validationError;
    return;
  }
  emit('submit', {
    name: bundleName.value.trim(),
    gameIds: selectedGameIds.value,
  });
};
</script>

<template>
  <BaseModal :open="open" title="建立二手組合清單" max-width="max-w-xl" @close="emit('close')">
    <form class="space-y-4" @submit.prevent="handleSubmit">
      <div class="space-y-1.5">
        <label for="create-bundle-name" class="text-text-secondary block text-sm font-medium">
          清單名稱
        </label>
        <input
          id="create-bundle-name"
          :value="bundleName"
          type="text"
          data-testid="create-bundle-name-input"
          aria-label="清單名稱"
          placeholder="輸入二手組合清單名稱"
          class="ds-input min-h-10 w-full"
          @input="handleNameInput"
        />
        <p
          v-if="errorMessage"
          role="alert"
          data-testid="create-bundle-error"
          class="bg-status-danger-bg text-status-danger-text rounded-md px-3 py-2 text-xs"
        >
          {{ errorMessage }}
        </p>
      </div>

      <div class="space-y-1.5">
        <span class="text-text-secondary block text-sm font-medium">加入桌遊（可多選）</span>
        <GameMultiSelect v-model="selectedGameIds" :games="games" />
      </div>

      <div class="border-border-default flex items-center justify-end gap-2 border-t pt-4">
        <BaseButton variant="ghost" class="min-h-10" @click="emit('close')">取消</BaseButton>
        <BaseButton
          type="submit"
          variant="primary"
          data-testid="create-bundle-confirm-btn"
          class="min-h-10"
        >
          確認
        </BaseButton>
      </div>
    </form>
  </BaseModal>
</template>
