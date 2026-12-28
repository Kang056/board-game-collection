<script setup lang="ts">
/**
 * 發售價與購入價雙欄對比面板（套用公共 .ds-panel-subtle 與文字上方插入動效）
 */
defineProps<{
  /** 發售價格式化文字 */
  releasePriceText: string;
  /** 發售價核對狀態說明 */
  priceStatus: string;
  /** 購入價格式化文字 */
  purchasePriceText: string;
  /** 購入價來源狀態說明 */
  purchasePriceStatus: string;
}>();
</script>

<template>
  <div class="my-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
    <div data-animate-text class="ds-panel-subtle px-4 py-3">
      <strong class="print-text-dark text-text-secondary block text-sm font-semibold">
        發售價
      </strong>
      <b class="print-text-dark text-accent-price mt-0.5 block text-2xl font-bold tabular-nums">
        {{ releasePriceText }}
      </b>
      <small class="print-text-muted text-text-muted mt-0.5 block text-xs">
        {{ priceStatus }}
      </small>
    </div>

    <div data-animate-text class="ds-panel-subtle px-4 py-3">
      <strong class="print-text-dark text-text-secondary block text-sm font-semibold">
        購入價
      </strong>
      <b class="print-text-dark text-accent-price mt-0.5 block text-2xl font-bold tabular-nums">
        {{ purchasePriceText }}
      </b>
      <small class="print-text-muted text-text-muted mt-0.5 block text-xs">
        {{ purchasePriceStatus }}
      </small>
    </div>
  </div>
</template>
