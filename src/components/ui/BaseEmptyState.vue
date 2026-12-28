<script setup lang="ts">
/**
 * 基礎空狀態提示面板（零業務依賴）
 * 統一套用 .ds-empty-state 公共設計系統樣式，供篩選無結果或空收藏清單使用。
 */
defineProps<{
  /** 主提示標題 */
  title: string;
  /** 輔助說明文字（可選） */
  description?: string;
}>();
</script>

<template>
  <div class="ds-empty-state">
    <p class="text-text-primary text-base font-semibold">{{ title }}</p>
    <p v-if="description" class="text-text-muted mt-2 text-sm">{{ description }}</p>
    <div v-if="$slots.action" class="mt-4">
      <slot name="action" />
    </div>
  </div>
</template>
