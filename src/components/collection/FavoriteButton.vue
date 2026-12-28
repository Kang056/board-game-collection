<script setup lang="ts">
/**
 * 單款桌遊收藏切換按鈕（支援標準文字模式與表格／指南卡精簡圖示模式）
 */
const props = withDefaults(
  defineProps<{
    /** 目前是否已收藏 */
    favorited: boolean;
    /** 桌遊中文名稱（用於無障礙 aria-label 與 title 提示） */
    gameName: string;
    /** 是否為精簡純愛心圖示模式 */
    compact?: boolean;
  }>(),
  {
    compact: false,
  },
);

const emit = defineEmits<{
  /** 切換收藏狀態事件 */
  toggle: [];
}>();
</script>

<template>
  <button
    type="button"
    data-testid="favorite-button"
    :aria-pressed="props.favorited"
    :aria-label="props.favorited ? `取消收藏 ${props.gameName}` : `收藏 ${props.gameName}`"
    :title="props.favorited ? `取消收藏 ${props.gameName}` : `加入收藏清單：${props.gameName}`"
    :class="[
      'no-print focus-visible:outline-accent-primary inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
      props.compact ? 'min-h-9 px-2.5 py-1.5 text-xs' : 'min-h-9 px-3 py-1.5 text-xs',
      props.favorited
        ? 'border-accent-price bg-surface-active text-accent-hero-gold hover:border-accent-hero-gold shadow-sm'
        : 'border-border-strong bg-surface-elevated text-text-secondary hover:border-accent-price hover:text-accent-price',
    ]"
    @click="emit('toggle')"
  >
    <svg
      class="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      :fill="props.favorited ? 'currentColor' : 'none'"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path
        d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
      />
    </svg>
    <span v-if="!props.compact">{{ props.favorited ? '已收藏' : '收藏' }}</span>
  </button>
</template>
