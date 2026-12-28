<script setup lang="ts">
defineProps<{
  lastUpdated: string;
}>();
</script>

<template>
  <footer
    class="no-print ds-container border-border-default text-text-muted mt-10 border-t py-6 text-xs"
  >
    <p>
      資料與代表圖片來源：BoardGameGeek（最後同步核對日期：{{
        lastUpdated
      }}）。圖片權利屬各出版社、創作者或原上傳者。中英機制對照與繁中玩法摘要為本總覽整理。所有篩選、統計與
      CSV 匯出皆於瀏覽器本機執行。
    </p>
  </footer>
</template>
