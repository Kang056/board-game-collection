<script setup lang="ts">
defineProps<{
  lastUpdated: string;
}>();
</script>

<template>
  <footer
    class="no-print border-border-default text-text-muted mx-auto mt-10 max-w-[1430px] border-t px-4 py-6 text-xs md:px-6"
  >
    <p>
      資料與代表圖片來源：BoardGameGeek（最後同步核對日期：{{
        lastUpdated
      }}）。圖片權利屬各出版社、創作者或原上傳者。中英機制對照與繁中玩法摘要為本總覽整理。所有篩選、統計與
      CSV 匯出皆於瀏覽器本機執行。
    </p>
  </footer>
</template>
