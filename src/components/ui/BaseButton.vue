<script setup lang="ts">
import { computed } from 'vue';

type ButtonVariant = 'default' | 'primary' | 'ghost';
type ButtonSize = 'sm' | 'md';

const props = withDefaults(
  defineProps<{
    variant?: ButtonVariant;
    size?: ButtonSize;
    active?: boolean;
    type?: 'button' | 'submit' | 'reset';
  }>(),
  {
    variant: 'default',
    size: 'md',
    active: false,
    type: 'button',
  },
);

const buttonClasses = computed(() => {
  const base =
    'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-primary disabled:cursor-not-allowed disabled:opacity-50';

  const sizeMap: Record<ButtonSize, string> = {
    sm: 'min-h-9 px-3 py-1.5 text-xs',
    md: 'min-h-10 px-3.5 py-2 text-sm',
  };

  if (props.active) {
    return `${base} ${sizeMap[props.size]} border-accent-primary bg-surface-active text-text-primary`;
  }

  const variantMap: Record<ButtonVariant, string> = {
    default:
      'border-border-strong bg-surface-elevated text-text-primary hover:border-accent-primary',
    primary:
      'border-accent-primary bg-surface-active text-text-primary hover:bg-surface-table-head',
    ghost:
      'border-transparent bg-transparent text-text-secondary hover:border-border-default hover:bg-surface-elevated hover:text-text-primary',
  };

  return `${base} ${sizeMap[props.size]} ${variantMap[props.variant]}`;
});
</script>

<template>
  <button :type="type" :class="buttonClasses">
    <slot />
  </button>
</template>
