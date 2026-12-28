<script setup lang="ts">
import { computed } from 'vue';

type CardPadding = 'none' | 'sm' | 'md';

const props = withDefaults(
  defineProps<{
    padding?: CardPadding;
    printable?: boolean;
  }>(),
  {
    padding: 'md',
    printable: true,
  },
);

const cardClasses = computed(() => {
  const paddingMap: Record<CardPadding, string> = {
    none: '',
    sm: 'p-4',
    md: 'p-5 md:p-6',
  };
  return [
    'rounded-xl border border-border-default bg-surface-panel',
    paddingMap[props.padding],
    props.printable ? 'print-card' : '',
  ]
    .filter(Boolean)
    .join(' ');
});
</script>

<template>
  <section :class="cardClasses">
    <slot />
  </section>
</template>
