<script setup lang="ts">
import BaseBadge from '@/components/ui/BaseBadge.vue';
import type { BundlePart } from '@/types/game';
import { formatNumber, formatPriceTWD } from '@/utils/formatters';

/**
 * 合輯擴充／角色包內容與價位明細表（同時複用於 GameCard 與 GuideModal）
 */
defineProps<{
  /** 合輯內各細項清單 */
  parts: readonly BundlePart[];
  /** 合輯整合內容摘要 */
  summary?: string;
  /** 合計發售價顯示文字 */
  totalReleaseText: string;
  /** 合計購入價顯示文字 */
  totalPurchaseText: string;
}>();

/** 組合單一擴充細項之 BGG 評分、重量與評分人數摘要字串 */
function formatPartStats(part: BundlePart): string {
  const bits: string[] = [];
  if (part.rating !== null && part.rating !== undefined) {
    bits.push(`評分 ${formatNumber(part.rating, 1)}`);
  }
  if (part.weight !== null && part.weight !== undefined) {
    bits.push(`重 ${formatNumber(part.weight, 2)}`);
  }
  if (part.rated !== null && part.rated !== undefined) {
    bits.push(`${formatNumber(part.rated)}人評`);
  }
  return bits.join(' · ');
}
</script>

<template>
  <div
    v-if="parts.length > 0"
    class="border-border-accent bg-surface-subtle my-4 overflow-hidden rounded-lg border"
  >
    <div
      class="border-border-default bg-surface-bundle-head flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5 text-xs"
    >
      <strong class="print-text-dark text-accent-price text-sm font-semibold">
        擴充／角色包內容與價位明細（共 {{ parts.length }} 項）
      </strong>
      <span class="print-text-muted text-text-secondary">
        {{ summary || '已整合於本款主遊戲計價' }}
      </span>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full border-collapse text-left text-xs">
        <thead>
          <tr class="bg-surface-table-head/60 text-text-secondary">
            <th class="border-border-subtle border-b px-3 py-2 font-semibold whitespace-nowrap">
              類型
            </th>
            <th class="border-border-subtle border-b px-3 py-2 font-semibold whitespace-nowrap">
              項目名稱
            </th>
            <th class="border-border-subtle border-b px-3 py-2 font-semibold">
              擴充內容／BGG 指標
            </th>
            <th
              class="border-border-subtle border-b px-3 py-2 text-right font-semibold whitespace-nowrap"
            >
              發售價
            </th>
            <th
              class="border-border-subtle border-b px-3 py-2 text-right font-semibold whitespace-nowrap"
            >
              購入價
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(part, idx) in parts"
            :key="`${part.name}-${idx}`"
            class="border-border-subtle odd:bg-surface-subtle even:bg-surface-canvas/40 border-b"
          >
            <td class="px-3 py-2 align-top">
              <BaseBadge :tone="part.kind === '主遊戲' ? 'main' : 'expansion'">
                {{ part.kind }}
              </BaseBadge>
            </td>
            <td class="px-3 py-2 align-top">
              <a
                v-if="part.bggUrl"
                :href="part.bggUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="font-semibold"
              >
                {{ part.name }}
              </a>
              <span v-else class="text-text-primary font-semibold">{{ part.name }}</span>
              <div v-if="part.en" class="text-text-muted mt-0.5">{{ part.en }}</div>
            </td>
            <td class="text-text-secondary px-3 py-2 align-top">
              <div>{{ part.content || '—' }}</div>
              <div v-if="formatPartStats(part)" class="text-text-muted mt-0.5 tabular-nums">
                {{ formatPartStats(part) }}
              </div>
            </td>
            <td class="px-3 py-2 text-right align-top whitespace-nowrap tabular-nums">
              {{ formatPriceTWD(part.releasePriceTWD) }}
            </td>
            <td class="px-3 py-2 text-right align-top whitespace-nowrap tabular-nums">
              {{ formatPriceTWD(part.purchasePriceTWD) }}
            </td>
          </tr>
          <tr class="bg-surface-bundle-head/80 text-accent-price font-bold">
            <td colspan="3" class="print-text-dark px-3 py-2.5">
              合計（已納入總覽發售／購入價加總）
            </td>
            <td class="print-text-dark px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
              {{ totalReleaseText }}
            </td>
            <td class="print-text-dark px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
              {{ totalPurchaseText }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
