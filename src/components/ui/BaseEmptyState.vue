<script setup lang="ts">
defineProps<{
  title: string;
  description?: string;
}>();
</script>

<template>
  <div
    class="border-border-strong bg-surface-panel rounded-xl border border-dashed px-6 py-12 text-center"
  >
    <p class="text-text-primary text-base font-semibold">{{ title }}</p>
    <p v-if="description" class="text-text-muted mt-2 text-sm">{{ description }}</p>
    <div v-if="$slots.action" class="mt-4">
      <slot name="action" />
    </div>
  </div>
</template>
