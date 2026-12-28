<script setup lang="ts">
import { computed } from 'vue';

type BadgeTone = 'type' | 'mechanic' | 'main' | 'expansion' | 'accent' | 'danger';

const props = withDefaults(
  defineProps<{
    tone?: BadgeTone;
  }>(),
  {
    tone: 'type',
  },
);

const toneClasses = computed(() => {
  const map: Record<BadgeTone, string> = {
    type: 'bg-tag-type-bg text-tag-type-text',
    mechanic: 'bg-tag-mech-bg text-tag-mech-text',
    main: 'bg-tag-main-bg text-tag-main-text',
    expansion: 'bg-tag-exp-bg text-tag-exp-text',
    accent: 'bg-surface-active text-text-primary',
    danger: 'bg-status-danger-bg text-status-danger-text',
  };
  return `inline-flex items-center rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${map[props.tone]}`;
});
</script>

<template>
  <span :class="toneClasses">
    <slot />
  </span>
</template>
