<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import type { SecondHandBundle } from '@/types/secondHand';
import { formatPriceTWD } from '@/utils/formatters';
import {
  calculateBundleSuggestedPrice,
  normalizePriceTWD,
  parseNonNegativeInput,
} from '@/utils/secondHand';

/**
 * 二手組合清單資訊摘要面板（R5）
 * 顯示清單名稱、桌遊總數、建議售價與售價（預設自動帶入建議售價並支援手動覆寫與恢復同步）。
 */
const props = defineProps<{
  /** 目前作用中之二手組合清單 */
  bundle: SecondHandBundle;
}>();

const emit = defineEmits<{
  /** 手動調整組合對外售價 */
  updateSellingPrice: [payload: { readonly bundleId: string; readonly price: number }];
  /** 重設組合對外售價為建議售價 */
  resetSellingPrice: [bundleId: string];
}>();

/** 建議售價（依清單內所有桌遊各自二手價加總） */
const suggestedPrice = computed<number>(() => calculateBundleSuggestedPrice(props.bundle.items));

/** 售價字串草稿（允許輸入過程暫時清空） */
const sellingPriceInput = ref<string>(String(props.bundle.sellingPrice));

/** 切換不同組合清單時，強制同步售價輸入框顯示 */
watch(
  () => props.bundle.id,
  () => {
    sellingPriceInput.value = String(props.bundle.sellingPrice);
  },
);

/** 建議售價連動或外部重設導致售價更新時同步輸入框（不打斷手動清空過渡態） */
watch(
  () => props.bundle.sellingPrice,
  (nextPrice) => {
    const currentParsed = parseNonNegativeInput(sellingPriceInput.value);
    if (currentParsed === null && props.bundle.isSellingPriceCustom) {
      return;
    }
    if (currentParsed !== null && normalizePriceTWD(currentParsed) === nextPrice) {
      return;
    }
    sellingPriceInput.value = String(nextPrice);
  },
);

/** 售價輸入處理：有效非負數時立即持久化並標記為自訂售價 */
const handleSellingPriceInput = (event: Event): void => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }
  sellingPriceInput.value = target.value;

  const parsed = parseNonNegativeInput(target.value);
  if (parsed === null) {
    return;
  }
  emit('updateSellingPrice', {
    bundleId: props.bundle.id,
    price: normalizePriceTWD(parsed),
  });
};

/** 售價失焦保護：若仍為空或非法過渡態則自動還原為目前持久化售價 */
const handleSellingPriceBlur = (): void => {
  const parsed = parseNonNegativeInput(sellingPriceInput.value);
  if (parsed === null) {
    sellingPriceInput.value = String(props.bundle.sellingPrice);
    return;
  }
  sellingPriceInput.value = String(normalizePriceTWD(parsed));
};

/** 重設為建議售價並同步輸入框 */
const handleResetSellingPrice = (): void => {
  sellingPriceInput.value = String(suggestedPrice.value);
  emit('resetSellingPrice', props.bundle.id);
};
</script>

<template>
  <BaseCard data-testid="bundle-summary-panel" class="space-y-4">
    <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div class="min-w-0 space-y-1">
        <p class="text-text-muted text-xs">二手組合清單</p>
        <h2
          data-testid="bundle-summary-name"
          class="text-text-primary truncate font-serif text-xl font-bold"
        >
          {{ bundle.name }}
        </h2>
      </div>
      <div class="flex items-center gap-2">
        <BaseButton
          v-if="bundle.isSellingPriceCustom"
          size="sm"
          variant="default"
          data-testid="reset-bundle-selling-price-btn"
          class="min-h-10"
          @click="handleResetSellingPrice"
        >
          帶回建議售價
        </BaseButton>
      </div>
    </div>

    <dl class="border-border-default grid grid-cols-1 gap-3 border-t pt-4 sm:grid-cols-3">
      <div class="ds-panel-subtle px-3.5 py-2.5">
        <dt class="text-text-muted text-xs">桌遊總數</dt>
        <dd
          data-testid="bundle-summary-count"
          class="text-text-primary mt-1 text-lg font-bold tabular-nums"
        >
          {{ bundle.items.length }} 款
        </dd>
      </div>

      <div class="ds-panel-subtle px-3.5 py-2.5">
        <dt class="text-text-muted text-xs">建議售價（各款二手價加總）</dt>
        <dd
          data-testid="bundle-suggested-price"
          class="text-accent-primary mt-1 text-lg font-bold tabular-nums"
        >
          {{ formatPriceTWD(suggestedPrice) }}
        </dd>
      </div>

      <div class="ds-panel-subtle px-3.5 py-2.5">
        <dt>
          <label for="bundle-selling-price" class="text-text-muted block text-xs">
            售價
            <span v-if="bundle.isSellingPriceCustom" class="text-accent-warm ml-1">（已自訂）</span>
          </label>
        </dt>
        <dd class="mt-1.5">
          <div class="ds-field-group w-full">
            <span class="ds-field-affix border-border-default border-r">NT$</span>
            <input
              id="bundle-selling-price"
              :value="sellingPriceInput"
              type="number"
              min="0"
              step="1"
              inputmode="numeric"
              data-testid="bundle-selling-price-input"
              aria-label="組合售價"
              class="ds-field-input text-accent-price font-bold"
              @input="handleSellingPriceInput"
              @blur="handleSellingPriceBlur"
            />
          </div>
        </dd>
      </div>
    </dl>
  </BaseCard>
</template>
