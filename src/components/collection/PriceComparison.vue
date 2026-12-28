<script setup lang="ts">
defineProps<{
  releasePriceText: string;
  priceStatus: string;
  purchasePriceText: string;
  purchasePriceStatus: string;
}>();
</script>

<template>
  <div class="my-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
    <div
      data-animate-text
      class="border-border-default bg-surface-subtle/60 rounded-lg border px-4 py-3"
    >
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

    <div
      data-animate-text
      class="border-border-default bg-surface-subtle/60 rounded-lg border px-4 py-3"
    >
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
