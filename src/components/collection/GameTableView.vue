<script setup lang="ts">
import BaseButton from '@/components/ui/BaseButton.vue';
import type { BoardGame } from '@/types/game';
import {
  formatNumber,
  formatOverallRank,
  formatPlayerPoll,
  formatRange,
  resolveAssetUrl,
} from '@/utils/formatters';
import FavoriteButton from './FavoriteButton.vue';

/**
 * 21 欄桌遊總覽表格檢視（GameTableView）
 * 提供緊湊多欄位資料比對、吸頂表頭、懶載入縮圖與快捷收藏／指南操作。
 */
defineProps<{
  /** 待顯示的桌遊資料陣列 */
  games: readonly BoardGame[];
  /** 已收藏之桌遊 ID 集合 */
  favoriteIds: ReadonlySet<number>;
}>();

const emit = defineEmits<{
  /** 開啟繁中玩法指南彈窗 */
  openGuide: [gameIndex: number];
  /** 切換桌遊收藏狀態 */
  toggleFavorite: [gameId: number];
}>();
</script>

<template>
  <div class="border-border-default my-4 overflow-x-auto rounded-lg border">
    <table class="w-full min-w-[1600px] border-collapse text-left text-xs">
      <thead>
        <tr class="bg-surface-table-head text-text-primary">
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            收藏
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            封面
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            遊戲名稱／英文
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            發售價
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            購入價
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            年份
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            人數／最佳
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            分鐘
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            年齡
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            平均評分
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            總排名
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            Geek Rating
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            重量／5
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            評分人數
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            類型
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            機制
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            特色介紹
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            設計師
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            版次備註／來源
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            說明書
          </th>
          <th class="border-border-default sticky top-0 border-b px-2.5 py-2.5 whitespace-nowrap">
            繁中玩法指南
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="game in games"
          :key="game.id"
          class="border-border-default odd:bg-surface-panel even:bg-surface-subtle border-b"
        >
          <td class="px-2.5 py-2.5 align-top whitespace-nowrap">
            <FavoriteButton
              compact
              :favorited="favoriteIds.has(game.id)"
              :game-name="game.cn"
              @toggle="emit('toggleFavorite', game.id)"
            />
          </td>
          <td class="px-2.5 py-2.5 align-top">
            <img
              :src="resolveAssetUrl(game.image)"
              :alt="game.en"
              loading="lazy"
              decoding="async"
              class="h-[70px] w-[60px] object-contain"
            />
          </td>
          <td class="min-w-[230px] px-2.5 py-2.5 align-top">
            <b class="text-text-primary">{{ game.index }}. {{ game.cn }}</b>
            <div class="text-text-secondary mt-0.5">{{ game.en }}</div>
            <div v-if="game.bundleSummary" class="text-accent-price mt-1">
              {{ game.bundleSummary }}
            </div>
          </td>
          <td class="px-2.5 py-2.5 align-top whitespace-nowrap tabular-nums">
            <b class="text-accent-price">{{ game.releasePriceText }}</b>
            <div class="text-text-muted">{{ game.priceStatus }}</div>
          </td>
          <td class="px-2.5 py-2.5 align-top whitespace-nowrap tabular-nums">
            <b class="text-accent-price">{{ game.purchasePriceText }}</b>
            <div class="text-text-muted">{{ game.purchasePriceStatus }}</div>
          </td>
          <td class="px-2.5 py-2.5 align-top whitespace-nowrap tabular-nums">{{ game.year }}</td>
          <td class="px-2.5 py-2.5 align-top whitespace-nowrap tabular-nums">
            {{ formatRange(game.minplayers, game.maxplayers) }} 人
            <div class="text-text-muted">最佳：{{ formatPlayerPoll(game.best) }}</div>
          </td>
          <td class="px-2.5 py-2.5 align-top whitespace-nowrap tabular-nums">
            {{ formatRange(game.mintime, game.maxtime) }}
          </td>
          <td class="px-2.5 py-2.5 align-top whitespace-nowrap tabular-nums">{{ game.age }}+</td>
          <td class="px-2.5 py-2.5 align-top font-bold whitespace-nowrap tabular-nums">
            {{ formatNumber(game.rating, 1) }}
          </td>
          <td class="px-2.5 py-2.5 align-top whitespace-nowrap tabular-nums">
            {{ formatOverallRank(game) }}
          </td>
          <td class="px-2.5 py-2.5 align-top whitespace-nowrap tabular-nums">
            {{ formatNumber(game.geek, 3) }}
          </td>
          <td
            class="text-accent-warm px-2.5 py-2.5 align-top font-semibold whitespace-nowrap tabular-nums"
          >
            {{ formatNumber(game.weight, 2) }}
          </td>
          <td class="px-2.5 py-2.5 align-top whitespace-nowrap tabular-nums">
            {{ formatNumber(game.rated) }}
          </td>
          <td class="text-text-secondary min-w-[140px] px-2.5 py-2.5 align-top">
            {{ game.types.join('、') }}
          </td>
          <td class="text-text-secondary min-w-[260px] px-2.5 py-2.5 align-top">
            {{ game.mechanisms.map((m) => m.zh).join('、') }}
          </td>
          <td class="text-text-secondary min-w-[330px] px-2.5 py-2.5 align-top">
            {{ game.intro }}
          </td>
          <td class="text-text-secondary min-w-[140px] px-2.5 py-2.5 align-top">
            {{ game.designer.join('、') || '尚無資料' }}
          </td>
          <td class="text-text-note min-w-[240px] px-2.5 py-2.5 align-top">
            <div>{{ game.note }}</div>
            <div class="mt-1">
              <a :href="game.url" target="_blank" rel="noopener noreferrer">BGG #{{ game.id }}</a>
            </div>
          </td>
          <td class="px-2.5 py-2.5 align-top whitespace-nowrap">
            <a :href="game.rulesFilesURL" target="_blank" rel="noopener noreferrer">BGG 檔案區</a>
          </td>
          <td class="px-2.5 py-2.5 align-top whitespace-nowrap">
            <BaseButton size="sm" @click="emit('openGuide', game.index)">開啟指南</BaseButton>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
