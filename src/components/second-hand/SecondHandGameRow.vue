<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import type { BoardGame } from '@/types/game';
import type { SecondHandPricingConfig } from '@/types/secondHand';
import { formatPriceTWD, resolveAssetUrl } from '@/utils/formatters';
import {
  calculateSecondHandPrice,
  normalizeDiscountPercent,
  normalizePriceTWD,
  parseNonNegativeInput,
  resolveSecondHandBasePrice,
} from '@/utils/secondHand';

/**
 * 單款桌遊二手定價操作列（R3）
 * 支援折扣幅度聯動計算（無條件捨去）、手動調整二手價、確認保存與添加至二手組合。
 * 刻意不套用初始 opacity: 0 的 ScrollTrigger 隱藏動畫，確保表單輸入隨時立即可互動。
 */
const props = defineProps<{
  /** 桌遊完整唯讀資料 */
  game: BoardGame;
  /** 於目前作用中清單內的已儲存（或預設）二手定價設定 */
  storedConfig: SecondHandPricingConfig;
  /** 目前作用中之清單識別 ID */
  activeListId: string;
  /** 此桌遊目前已加入之二手組合清單數量 */
  bundleCount: number;
}>();

const emit = defineEmits<{
  /** 確認並保存當下桌遊定價設定 */
  confirm: [payload: { readonly gameId: number; readonly config: SecondHandPricingConfig }];
  /** 開啟添加至二手組合彈窗，帶入當下合法草稿設定 */
  openAssignModal: [
    payload: { readonly gameId: number; readonly draftConfig: SecondHandPricingConfig },
  ];
}>();

/** 原價基準資訊（發售價優先，若標記 fallback 或無發售價則採購入價） */
const basePrice = computed(() => resolveSecondHandBasePrice(props.game));

/** 原價基準顯示文字 */
const basePriceLabel = computed(() => {
  if (basePrice.value.source === 'release') {
    return `發售價 ${formatPriceTWD(basePrice.value.amount)}`;
  }
  if (basePrice.value.source === 'purchase') {
    return `購入價 ${formatPriceTWD(basePrice.value.amount)}`;
  }
  return '原價待核實';
});

/** 透過 BASE_URL 解析之本地靜態封面圖路徑 */
const coverSrc = computed(() => resolveAssetUrl(props.game.image));

/** 折扣幅度字串草稿（允許編輯中暫時清空或小數過渡態） */
const draftDiscountInput = ref<string>(String(props.storedConfig.discountPercent));
/** 二手價字串草稿（允許編輯中暫時清空） */
const draftPriceInput = ref<string>(String(props.storedConfig.secondHandPrice));
/** 最近一次合法有效折扣數值（供失焦自動還原） */
const lastValidDiscount = ref<number>(props.storedConfig.discountPercent);
/** 最近一次合法有效二手價數值（供失焦自動還原） */
const lastValidPrice = ref<number>(props.storedConfig.secondHandPrice);
/** 是否剛完成確認儲存，用於顯示即時狀態回饋 */
const isJustConfirmed = ref<boolean>(false);

/** 切換清單或外部已儲存設定異動時，同步重設草稿並清除未儲存狀態 */
watch(
  [
    () => props.activeListId,
    () => props.storedConfig.discountPercent,
    () => props.storedConfig.secondHandPrice,
  ],
  () => {
    draftDiscountInput.value = String(props.storedConfig.discountPercent);
    draftPriceInput.value = String(props.storedConfig.secondHandPrice);
    lastValidDiscount.value = props.storedConfig.discountPercent;
    lastValidPrice.value = props.storedConfig.secondHandPrice;
  },
);

/** 草稿是否與已儲存設定不同（未儲存變更提示） */
const hasUnsavedChanges = computed<boolean>(() => {
  const parsedDiscount = parseNonNegativeInput(draftDiscountInput.value);
  const parsedPrice = parseNonNegativeInput(draftPriceInput.value);
  if (parsedDiscount === null || parsedPrice === null) {
    return true;
  }
  return (
    normalizeDiscountPercent(parsedDiscount) !== props.storedConfig.discountPercent ||
    normalizePriceTWD(parsedPrice) !== props.storedConfig.secondHandPrice
  );
});

/** 處理折扣幅度輸入：有效非負數時立即聯動計算二手價 */
const handleDiscountInput = (event: Event): void => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }
  draftDiscountInput.value = target.value;
  isJustConfirmed.value = false;

  const parsed = parseNonNegativeInput(target.value);
  if (parsed === null) {
    return;
  }
  const normalizedDiscount = normalizeDiscountPercent(parsed);
  const nextPrice = calculateSecondHandPrice(basePrice.value.amount, normalizedDiscount);
  lastValidDiscount.value = normalizedDiscount;
  lastValidPrice.value = nextPrice;
  draftPriceInput.value = String(nextPrice);
};

/** 折扣幅度失焦：若為空白或非法過渡態則自動還原並同步二手價 */
const handleDiscountBlur = (): void => {
  const parsed = parseNonNegativeInput(draftDiscountInput.value);
  if (parsed === null) {
    const restoredDiscount = lastValidDiscount.value;
    const syncedPrice = calculateSecondHandPrice(basePrice.value.amount, restoredDiscount);
    lastValidPrice.value = syncedPrice;
    draftDiscountInput.value = String(restoredDiscount);
    draftPriceInput.value = String(syncedPrice);
    return;
  }
  const normalized = normalizeDiscountPercent(parsed);
  lastValidDiscount.value = normalized;
  draftDiscountInput.value = String(normalized);
};

/** 處理二手價手動輸入：僅更新價格草稿，不反推覆寫折扣欄位 */
const handlePriceInput = (event: Event): void => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }
  draftPriceInput.value = target.value;
  isJustConfirmed.value = false;

  const parsed = parseNonNegativeInput(target.value);
  if (parsed === null) {
    return;
  }
  lastValidPrice.value = normalizePriceTWD(parsed);
};

/** 二手價失焦：若為空白或非法過渡態則自動還原最後有效／已儲存價格 */
const handlePriceBlur = (): void => {
  const parsed = parseNonNegativeInput(draftPriceInput.value);
  if (parsed === null) {
    draftPriceInput.value = String(lastValidPrice.value);
    return;
  }
  const normalized = normalizePriceTWD(parsed);
  lastValidPrice.value = normalized;
  draftPriceInput.value = String(normalized);
};

/** 點擊確認按鈕：安全驗證並保存當前定價設定 */
const handleConfirm = (): void => {
  const parsedDiscount = parseNonNegativeInput(draftDiscountInput.value);
  const parsedPrice = parseNonNegativeInput(draftPriceInput.value);

  if (parsedDiscount === null || parsedPrice === null) {
    // 任一欄位為空白或無效過渡態時，安全回復為當前已儲存設定，避免寫入無效 0 覆蓋
    draftDiscountInput.value = String(props.storedConfig.discountPercent);
    draftPriceInput.value = String(props.storedConfig.secondHandPrice);
    lastValidDiscount.value = props.storedConfig.discountPercent;
    lastValidPrice.value = props.storedConfig.secondHandPrice;
    isJustConfirmed.value = false;
    return;
  }

  const nextConfig: SecondHandPricingConfig = {
    discountPercent: normalizeDiscountPercent(parsedDiscount),
    secondHandPrice: normalizePriceTWD(parsedPrice),
  };

  draftDiscountInput.value = String(nextConfig.discountPercent);
  draftPriceInput.value = String(nextConfig.secondHandPrice);
  lastValidDiscount.value = nextConfig.discountPercent;
  lastValidPrice.value = nextConfig.secondHandPrice;
  isJustConfirmed.value = true;
  emit('confirm', { gameId: props.game.id, config: nextConfig });
};

/** 點擊添加至二手組合按鈕：帶出目前合法正規化草稿（空過渡態則退回已儲存值） */
const handleOpenAssign = (): void => {
  const parsedDiscount = parseNonNegativeInput(draftDiscountInput.value);
  const parsedPrice = parseNonNegativeInput(draftPriceInput.value);

  const draftConfig: SecondHandPricingConfig = {
    discountPercent:
      parsedDiscount !== null
        ? normalizeDiscountPercent(parsedDiscount)
        : props.storedConfig.discountPercent,
    secondHandPrice:
      parsedPrice !== null ? normalizePriceTWD(parsedPrice) : props.storedConfig.secondHandPrice,
  };

  emit('openAssignModal', { gameId: props.game.id, draftConfig });
};
</script>

<template>
  <BaseCard
    data-testid="second-hand-game-row"
    :data-game-id="game.id"
    padding="sm"
    class="transition-colors"
  >
    <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <!-- 左側：封面縮圖、序號與桌遊基本價格基準 -->
      <div class="flex min-w-0 items-start gap-3.5 sm:items-center">
        <div
          class="border-border-default bg-surface-subtle h-20 w-16 shrink-0 overflow-hidden rounded-lg border"
        >
          <img
            :src="coverSrc"
            :alt="`${game.cn} 封面`"
            loading="lazy"
            decoding="async"
            class="h-full w-full object-cover"
          />
        </div>

        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-text-muted text-xs font-semibold tabular-nums">
              #{{ game.index }}
            </span>
            <h3
              class="text-text-primary max-w-full min-w-0 truncate font-serif text-base font-bold sm:text-lg"
            >
              {{ game.cn }}
            </h3>
            <BaseBadge v-if="bundleCount > 0" tone="accent" class="shrink-0 tabular-nums">
              已加入 {{ bundleCount }} 組
            </BaseBadge>
          </div>

          <p class="text-text-secondary truncate text-xs">{{ game.en }}</p>

          <div class="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
            <span
              data-testid="base-price-label"
              class="text-accent-price font-semibold tabular-nums"
            >
              {{ basePriceLabel }}
            </span>
            <span
              v-if="hasUnsavedChanges"
              data-testid="pricing-unsaved-badge"
              class="text-accent-warm text-xs font-medium"
            >
              ‧ 未儲存變更
            </span>
            <span
              v-else-if="isJustConfirmed"
              data-testid="pricing-confirmed-badge"
              class="text-accent-primary text-xs font-medium"
            >
              ‧ 已確認
            </span>
          </div>
        </div>
      </div>

      <!-- 右側：折扣幅度、二手價輸入與操作按鈕 -->
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:shrink-0 lg:items-end">
        <div class="space-y-1">
          <label :for="`discount-${game.id}`" class="text-text-muted block text-xs font-medium">
            折扣幅度
          </label>
          <div class="ds-field-group w-full lg:w-32">
            <input
              :id="`discount-${game.id}`"
              :value="draftDiscountInput"
              type="number"
              min="0"
              step="any"
              inputmode="decimal"
              data-testid="discount-input"
              aria-label="折扣幅度"
              class="ds-field-input"
              @input="handleDiscountInput"
              @blur="handleDiscountBlur"
            />
            <span class="ds-field-affix border-border-default border-l">%</span>
          </div>
        </div>

        <div class="space-y-1">
          <label :for="`price-${game.id}`" class="text-text-muted block text-xs font-medium">
            二手價
          </label>
          <div class="ds-field-group w-full lg:w-40">
            <span class="ds-field-affix border-border-default border-r">NT$</span>
            <input
              :id="`price-${game.id}`"
              :value="draftPriceInput"
              type="number"
              min="0"
              step="1"
              inputmode="numeric"
              data-testid="second-hand-price-input"
              aria-label="二手價"
              class="ds-field-input"
              @input="handlePriceInput"
              @blur="handlePriceBlur"
            />
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-1">
          <BaseButton
            variant="primary"
            size="md"
            data-testid="confirm-pricing-btn"
            class="min-h-10 flex-1 whitespace-nowrap lg:flex-none"
            @click="handleConfirm"
          >
            確認
          </BaseButton>
          <BaseButton
            variant="default"
            size="md"
            data-testid="add-to-bundle-btn"
            class="min-h-10 flex-1 whitespace-nowrap lg:flex-none"
            @click="handleOpenAssign"
          >
            添加至二手組合
          </BaseButton>
        </div>
      </div>
    </div>
  </BaseCard>
</template>
