<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import InteractiveEffects from '@/components/layout/InteractiveEffects.vue';
import LibraryHeroStage from '@/components/layout/LibraryHeroStage.vue';
import RouteTransitionLoader from '@/components/layout/RouteTransitionLoader.vue';
import SiteFooter from '@/components/layout/SiteFooter.vue';
import { BOARD_GAMES, COLLECTION_LAST_UPDATED } from '@/data/games';
import { computeCollectionSummary } from '@/utils/collectionStats';

const ROUTE_LOADING_MS = 2000;

const summary = computeCollectionSummary(BOARD_GAMES);
const route = useRoute();

const isCompactHero = computed(() => route.name !== 'collection');

const isRouteLoading = ref(true);
const loadingLabel = ref('正在開啟典藏桌遊圖書館…');
let loadingTimer: number | null = null;

const routeLabels: Readonly<Record<string, string>> = {
  '/': '正在載入收藏總覽…',
  '/guides': '正在開啟繁中玩法指南…',
  '/stats': '正在彙算統計儀表板…',
};

const clearLoadingTimer = () => {
  if (loadingTimer !== null) {
    window.clearTimeout(loadingTimer);
    loadingTimer = null;
  }
};

const triggerLoader = (path: string, initial = false) => {
  clearLoadingTimer();
  loadingLabel.value = initial
    ? (routeLabels[path] ?? '正在開啟典藏桌遊圖書館…')
    : (routeLabels[path] ?? '正在切換頁面…');
  isRouteLoading.value = true;
  loadingTimer = window.setTimeout(() => {
    isRouteLoading.value = false;
    loadingTimer = null;
  }, ROUTE_LOADING_MS);
};

const scrollToCatalog = () => {
  const target = document.getElementById('catalog-section');
  target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

onMounted(() => {
  triggerLoader(route.path, true);
});

watch(
  () => route.path,
  (nextPath, prevPath) => {
    if (!prevPath || nextPath === prevPath) {
      return;
    }
    triggerLoader(nextPath);
  },
);

onBeforeUnmount(() => {
  clearLoadingTimer();
});
</script>

<template>
  <div class="bg-surface-canvas text-text-primary relative flex min-h-screen flex-col">
    <InteractiveEffects />
    <RouteTransitionLoader :visible="isRouteLoading" :label="loadingLabel" />

    <LibraryHeroStage
      :summary="summary"
      :last-updated="COLLECTION_LAST_UPDATED"
      :compact="isCompactHero"
      @explore="scrollToCatalog"
    />

    <main class="relative z-10 mx-auto w-full max-w-[1430px] flex-1 px-4 py-6 md:px-6">
      <RouterView />
    </main>
    <SiteFooter :last-updated="COLLECTION_LAST_UPDATED" />
  </div>
</template>
