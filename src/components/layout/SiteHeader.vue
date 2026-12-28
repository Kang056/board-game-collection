<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router';
import type { CollectionSummary } from '@/types/game';
import { formatPriceTWD } from '@/utils/formatters';

defineProps<{
  summary: CollectionSummary;
  lastUpdated: string;
}>();

const route = useRoute();

const navItems = [
  { to: '/', label: '收藏總覽', name: 'collection' },
  { to: '/guides', label: '繁中玩法指南', name: 'guides' },
  { to: '/stats', label: '統計儀表板', name: 'stats' },
] as const;
</script>

<template>
  <header
    class="border-border-default from-surface-header-start to-surface-header-end border-b bg-gradient-to-br px-4 py-8 md:px-6 md:py-10"
  >
    <div class="mx-auto max-w-[1430px]">
      <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p class="text-accent-primary text-xs font-semibold tracking-[0.18em] uppercase">
            BOARD GAME COLLECTION · BGG SNAPSHOT
          </p>
          <h1
            class="print-text-dark text-text-primary mt-2 font-serif text-3xl leading-tight font-bold tracking-tight md:text-4xl"
          >
            Howard 的桌遊收藏總覽
          </h1>
          <p class="print-text-muted text-text-muted mt-2 max-w-[920px] text-sm md:text-[15px]">
            中文與英文並列，依 BoardGameGeek
            整理遊戲資料、封面、社群統計、價格明細與機制，另附原創繁中玩法提要。
          </p>
        </div>

        <nav class="no-print flex flex-wrap gap-2" aria-label="主要導覽">
          <RouterLink
            v-for="item in navItems"
            :key="item.name"
            :to="item.to"
            :class="[
              'sheen-overlay inline-flex min-h-10 items-center rounded-md border px-4 py-2 text-sm font-medium no-underline transition-colors hover:no-underline',
              route.name === item.name
                ? 'border-accent-primary bg-surface-active text-text-primary'
                : 'border-border-strong bg-surface-elevated text-text-secondary hover:border-accent-primary hover:text-text-primary',
            ]"
          >
            {{ item.label }}
          </RouterLink>
        </nav>
      </div>

      <dl class="mt-6 flex flex-wrap gap-x-8 gap-y-3">
        <div class="flex items-baseline gap-2">
          <dt class="text-text-muted order-2 text-xs">款桌遊</dt>
          <dd
            id="gameTotal"
            class="print-text-dark text-text-primary order-1 text-2xl font-bold tabular-nums"
          >
            {{ summary.totalGames }}
          </dd>
        </div>
        <div class="flex items-baseline gap-2">
          <dt class="text-text-muted order-2 text-xs">個對應 BGG 條目</dt>
          <dd
            id="bggTotal"
            class="print-text-dark text-text-primary order-1 text-2xl font-bold tabular-nums"
          >
            {{ summary.totalBggEntries }}
          </dd>
        </div>
        <div class="flex items-baseline gap-2">
          <dt class="text-text-muted order-2 text-xs">購入價合計（含代用）</dt>
          <dd class="print-text-dark text-accent-price order-1 text-2xl font-bold tabular-nums">
            {{ formatPriceTWD(summary.totalPurchasePriceTWD) }}
          </dd>
        </div>
        <div class="flex items-baseline gap-2">
          <dt class="text-text-muted order-2 text-xs">最後更新日期（台北）</dt>
          <dd class="print-text-dark text-text-primary order-1 text-2xl font-bold tabular-nums">
            {{ lastUpdated.replace(/-/g, '.') }}
          </dd>
        </div>
      </dl>
    </div>
  </header>
</template>
