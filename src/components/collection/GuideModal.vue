<script setup lang="ts">
import BaseModal from '@/components/ui/BaseModal.vue';
import type { BoardGame } from '@/types/game';
import { resolveAssetUrl } from '@/utils/formatters';
import BundleBreakdownTable from './BundleBreakdownTable.vue';
import FavoriteButton from './FavoriteButton.vue';

/**
 * 原創繁體中文玩法指南彈窗（封裝 BaseModal 並提供封面、擴充明細、設置、步驟流程圖與 BGG 規則連結）
 */
defineProps<{
  /** 目前欲檢視之桌遊物件；為 null 時關閉彈窗 */
  game: BoardGame | null;
  /** 該款桌遊是否已加入收藏清單 */
  isFavorite: boolean;
}>();

const emit = defineEmits<{
  /** 關閉玩法指南彈窗 */
  close: [];
  /** 切換桌遊收藏狀態 */
  toggleFavorite: [gameId: number];
}>();
</script>

<template>
  <BaseModal
    :open="game !== null"
    :title="game ? `${game.index}. ${game.cn} — 繁中玩法指南` : '繁中玩法指南'"
    @close="emit('close')"
  >
    <div v-if="game" class="space-y-5 text-sm leading-relaxed">
      <div class="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <img
          :src="resolveAssetUrl(game.image)"
          :alt="`${game.en} 代表封面`"
          class="bg-surface-canvas h-[125px] w-[95px] shrink-0 rounded object-contain p-1"
        />
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <h3 class="text-text-primary font-serif text-xl font-bold">{{ game.cn }}</h3>
            <FavoriteButton
              :favorited="isFavorite"
              :game-name="game.cn"
              @toggle="emit('toggleFavorite', game.id)"
            />
          </div>
          <p class="text-text-secondary">{{ game.en }}</p>
          <p class="text-text-note mt-1 text-xs">{{ game.guide.status }}</p>
        </div>
      </div>

      <section>
        <h4 class="text-text-primary mb-1.5 text-base font-bold">玩法與目標</h4>
        <p class="text-text-secondary">{{ game.intro }}</p>
      </section>

      <section v-if="game.bundleParts && game.bundleParts.length > 0">
        <h4 class="text-text-primary mb-1.5 text-base font-bold">擴充／角色包內容與價位明細</h4>
        <BundleBreakdownTable
          :parts="game.bundleParts"
          :summary="game.bundleSummary"
          :total-release-text="game.releasePriceText"
          :total-purchase-text="game.purchasePriceText"
        />
      </section>

      <section>
        <h4 class="text-text-primary mb-1.5 text-base font-bold">準備遊戲</h4>
        <p class="text-text-secondary">{{ game.guide.setup }}</p>
      </section>

      <section>
        <h4 class="text-text-primary mb-2 text-base font-bold">行動流程圖</h4>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="(step, idx) in game.guide.flow"
            :key="`${idx}-${step.slice(0, 12)}`"
            class="border-border-accent bg-surface-step rounded-lg border p-3.5 text-sm"
          >
            <b class="text-accent-price mb-1 block tabular-nums">步驟 {{ idx + 1 }}</b>
            <span class="text-text-primary">{{ step }}</span>
          </div>
        </div>
      </section>

      <section>
        <h4 class="text-text-primary mb-1.5 text-base font-bold">勝利與結算方向</h4>
        <p class="text-text-secondary">{{ game.guide.goal }}</p>
      </section>

      <section>
        <h4 class="text-text-primary mb-1.5 text-base font-bold">版本與易錯提醒</h4>
        <p class="text-text-secondary">{{ game.guide.edition }}</p>
      </section>

      <section>
        <h4 class="text-text-primary mb-1.5 text-base font-bold">官方說明書與 BGG 來源</h4>
        <p class="text-text-note mb-2 text-xs">{{ game.rulesStatus }}</p>
        <ul class="list-disc space-y-1 pl-5 text-xs break-all">
          <li v-for="link in game.rulesLinks" :key="link.url">
            <a :href="link.url" target="_blank" rel="noopener noreferrer">{{ link.label }}</a>
          </li>
          <li>
            <a :href="game.rulesFilesURL" target="_blank" rel="noopener noreferrer">
              BGG 檔案區（核對上傳者、語言、版次及勘誤）
            </a>
          </li>
          <li>
            <a :href="`${game.url}/versions`" target="_blank" rel="noopener noreferrer">
              BGG 版本列表
            </a>
          </li>
        </ul>
        <p class="text-text-muted mt-3 text-xs">
          本頁為原創教學提要及自行設計的流程圖，圖片來源見各款註記；未重製原說明書內頁。網路文件可能需要登入且連結可能更新。
        </p>
      </section>
    </div>
  </BaseModal>
</template>
