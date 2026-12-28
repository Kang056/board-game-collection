<script setup lang="ts">
import { computed } from 'vue';

/** 標籤語義色調（對應 src/styles/components.css 的 .ds-badge-* 公共規範） */
type BadgeTone = 'type' | 'mechanic' | 'main' | 'expansion' | 'accent' | 'danger';

const props = withDefaults(
  defineProps<{
    /** 標籤語義色調 */
    tone?: BadgeTone;
  }>(),
  {
    tone: 'type',
  },
);

/** 依語義色調映射公共設計系統標籤 class */
const badgeClasses = computed(() => {
  const toneClassMap: Record<BadgeTone, string> = {
    type: 'ds-badge-type',
    mechanic: 'ds-badge-mechanic',
    main: 'ds-badge-main',
    expansion: 'ds-badge-expansion',
    accent: 'ds-badge-accent',
    danger: 'ds-badge-danger',
  };
  return ['ds-badge', toneClassMap[props.tone]];
});
</script>

<template>
  <span :class="badgeClasses">
    <slot />
  </span>
</template>
