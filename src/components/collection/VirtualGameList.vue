<script setup lang="ts">
import { computed, ref, watch, type ComponentPublicInstance } from 'vue';
import GameCard from '@/components/collection/GameCard.vue';
import { playDirectionalCardReveal } from '@/composables/useMotion';
import { useVirtualList } from '@/composables/useVirtualList';
import type { BoardGame } from '@/types/game';

/**
 * 虛擬捲軸桌遊卡片列表元件（VirtualGameList）
 * 僅掛載視窗可視範圍與上下緩衝區內的 GameCard，將 55 款長列表的 DOM 節點量大幅壓縮，
 * 同時於每張卡片初次進入視窗時觸發 GSAP 四面八方插入與文字上方淡入特效。
 */
const props = withDefaults(
  defineProps<{
    /** 目前待顯示之桌遊資料清單（已篩選與排序） */
    games: readonly BoardGame[];
    /** 已收藏之桌遊 BGG ID 集合 */
    favoriteIds: ReadonlySet<number>;
    /** 無障礙區域標籤（區分收藏總覽與個人收藏清單） */
    ariaLabel?: string;
  }>(),
  {
    ariaLabel: '桌遊卡片列表',
  },
);

const emit = defineEmits<{
  /** 開啟繁中玩法指南彈窗 */
  openGuide: [gameIndex: number];
  /** 切換桌遊收藏狀態 */
  toggleFavorite: [gameId: number];
}>();

const listContainerRef = ref<HTMLElement | null>(null);
const gamesRef = computed(() => props.games);

const { visibleItems, virtualWindow, bindItemElement } = useVirtualList(
  listContainerRef,
  gamesRef,
  {
    getKey: (game) => game.id,
    estimatedItemHeight: 620,
    overscan: 3,
    threshold: 8,
  },
);

/** 記錄本次列表版本已播放過進場動畫的卡片 ID，避免微幅上下捲動重複閃爍 */
const animatedGameIds = new Set<number>();
/** 標記清單剛經歷排序／篩選重排，首屏卡片採零透明切入保護 */
let isListReordered = false;

/** 監聽清單順序或篩選結果變更，重設進場追蹤狀態 */
watch(
  () => props.games.map((game) => game.id).join(','),
  (nextSig, prevSig) => {
    if (prevSig && nextSig !== prevSig) {
      animatedGameIds.clear();
      isListReordered = true;
    }
  },
);

/** 綁定虛擬項目容器 DOM 進行高度量測並觸發四面八方 GSAP 進場特效 */
const handleRowRef = (
  gameId: number,
  absoluteIndex: number,
  el: Element | ComponentPublicInstance | null,
) => {
  const htmlEl = el instanceof HTMLElement ? el : null;
  bindItemElement(gameId, htmlEl);
  if (!htmlEl || animatedGameIds.has(gameId)) {
    return;
  }
  animatedGameIds.add(gameId);
  const articleEl = htmlEl.querySelector<HTMLElement>('article[data-virtual-card]');
  if (articleEl) {
    // 首位或重排後立即可見的卡片採 instantVisible 保護（起始 opacity: 1）
    const instantVisible = isListReordered || absoluteIndex < 2;
    playDirectionalCardReveal(articleEl, absoluteIndex, instantVisible);
    if (isListReordered && absoluteIndex >= 2) {
      isListReordered = false;
    }
  }
};
</script>

<template>
  <section
    ref="listContainerRef"
    :aria-label="ariaLabel"
    :data-virtualized="virtualWindow.isVirtualized ? 'true' : 'false'"
    :data-total-count="games.length"
    :data-rendered-count="visibleItems.length"
    class="ds-virtual-list"
    :style="{
      '--virtual-pad-top': `${virtualWindow.paddingTop}px`,
      '--virtual-pad-bottom': `${virtualWindow.paddingBottom}px`,
    }"
  >
    <div
      v-for="entry in visibleItems"
      :key="entry.key"
      :ref="(el) => handleRowRef(entry.item.id, entry.index, el)"
      :data-virtual-index="entry.index"
      class="ds-virtual-row"
    >
      <GameCard
        :game="entry.item"
        :is-favorite="favoriteIds.has(entry.item.id)"
        :virtualized="true"
        @open-guide="emit('openGuide', $event)"
        @toggle-favorite="emit('toggleFavorite', $event)"
      />
    </div>
  </section>
</template>
