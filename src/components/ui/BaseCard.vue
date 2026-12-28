<script setup lang="ts">
import { computed } from 'vue';

/** 基礎卡片容器內距等級 */
type CardPadding = 'none' | 'sm' | 'md';

const props = withDefaults(
  defineProps<{
    /** 容器內距規格 */
    padding?: CardPadding;
    /** 列印模式是否套用不斷頁保護（print-card） */
    printable?: boolean;
  }>(),
  {
    padding: 'md',
    printable: true,
  },
);

/** 組合公共設計系統卡片 class 與列印輔助類別 */
const cardClasses = computed(() => {
  const paddingClassMap: Record<CardPadding, string> = {
    none: '',
    sm: 'ds-card-sm',
    md: 'ds-card-md',
  };
  return ['ds-card', paddingClassMap[props.padding], props.printable ? 'print-card' : ''].filter(
    Boolean,
  );
});
</script>

<template>
  <section :class="cardClasses">
    <slot />
  </section>
</template>
