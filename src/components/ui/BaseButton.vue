<script setup lang="ts">
import { computed } from 'vue';

/** 按鈕視覺樣式變體 */
type ButtonVariant = 'default' | 'primary' | 'ghost';

/** 按鈕尺寸規格 */
type ButtonSize = 'sm' | 'md';

/** 基礎按鈕元件 Props（全站統一套用 components.css 之 .ds-btn 規範） */
const props = withDefaults(
  defineProps<{
    /** 按鈕語義變體 */
    variant?: ButtonVariant;
    /** 按鈕高度與字級尺寸 */
    size?: ButtonSize;
    /** 是否為啟用／選中狀態（優先套用 .ds-btn-active） */
    active?: boolean;
    /** 原生 HTML button 類型 */
    type?: 'button' | 'submit' | 'reset';
  }>(),
  {
    variant: 'default',
    size: 'md',
    active: false,
    type: 'button',
  },
);

/** 依尺寸、變體與選中狀態組合公共 Design System 類別清單 */
const buttonClasses = computed(() => {
  const sizeClass: Record<ButtonSize, string> = {
    sm: 'ds-btn-sm',
    md: 'ds-btn-md',
  };

  if (props.active) {
    return ['ds-btn', sizeClass[props.size], 'ds-btn-active'];
  }

  const variantClass: Record<ButtonVariant, string> = {
    default: 'ds-btn-default',
    primary: 'ds-btn-primary',
    ghost: 'ds-btn-ghost',
  };

  return ['ds-btn', sizeClass[props.size], variantClass[props.variant]];
});
</script>

<template>
  <button :type="type" :class="buttonClasses">
    <slot />
  </button>
</template>
