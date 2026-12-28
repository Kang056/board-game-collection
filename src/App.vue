<script setup lang="ts">
import { RouterView } from 'vue-router';
import SiteFooter from '@/components/layout/SiteFooter.vue';
import SiteHeader from '@/components/layout/SiteHeader.vue';
import { BOARD_GAMES, COLLECTION_LAST_UPDATED } from '@/data/games';
import { computeCollectionSummary } from '@/utils/collectionStats';

const summary = computeCollectionSummary(BOARD_GAMES);
</script>

<template>
  <div class="bg-surface-canvas text-text-primary flex min-h-screen flex-col">
    <SiteHeader :summary="summary" :last-updated="COLLECTION_LAST_UPDATED" />
    <main class="mx-auto w-full max-w-[1430px] flex-1 px-4 py-6 md:px-6">
      <RouterView />
    </main>
    <SiteFooter :last-updated="COLLECTION_LAST_UPDATED" />
  </div>
</template>
