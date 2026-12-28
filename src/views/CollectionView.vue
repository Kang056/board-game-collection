<script setup lang="ts">
import { nextTick, ref } from 'vue';
import FilterToolbar from '@/components/collection/FilterToolbar.vue';
import GameCard from '@/components/collection/GameCard.vue';
import GameTableView from '@/components/collection/GameTableView.vue';
import GuideModal from '@/components/collection/GuideModal.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseEmptyState from '@/components/ui/BaseEmptyState.vue';
import { useCollectionFilter } from '@/composables/useCollectionFilter';
import { useFavorites } from '@/composables/useFavorites';
import { useStaggerEntrance } from '@/composables/useMotion';
import { downloadCollectionCsv } from '@/utils/csvExporter';
import { formatPriceTWD } from '@/utils/formatters';

const {
  allGames,
  availableTypes,
  summary,
  filters,
  filteredGames,
  activeGuideGame,
  lastUpdated,
  openGuide,
  closeGuide,
  resetFilters,
} = useCollectionFilter();

const { favoriteIdSet, isFavorite, toggleFavorite } = useFavorites();

const containerRef = ref<HTMLElement | null>(null);
useStaggerEntrance(containerRef, '[data-animate]', () => [
  filteredGames.value.map((game) => game.id).join(','),
  filters.view,
]);

const handleExportCsv = () => {
  downloadCollectionCsv(filteredGames.value, lastUpdated);
};

const handlePrint = async () => {
  filters.view = 'cards';
  await nextTick();
  window.print();
};
</script>

<template>
  <div ref="containerRef" class="space-y-4">
    <!-- 三大說明與提醒區塊（預設收合，不佔用首屏空間） -->
    <div class="no-print grid grid-cols-1 gap-2.5 lg:grid-cols-3">
      <!-- 1. 發售價與購入價（預設收合） -->
      <details
        data-animate
        data-animate-dir="left"
        class="group border-border-default bg-surface-panel/90 text-text-secondary open:border-border-accent rounded-xl border px-4 py-3 text-sm transition-colors"
      >
        <summary
          data-animate-text
          class="text-text-primary flex cursor-pointer list-none items-center justify-between gap-2 font-semibold select-none"
        >
          <span class="font-serif text-sm font-bold">發售價與購入價</span>
          <span class="text-accent-price text-xs tabular-nums">
            {{ formatPriceTWD(summary.totalReleasePriceTWD) }} /
            {{ formatPriceTWD(summary.totalPurchasePriceTWD) }} ▾
          </span>
        </summary>
        <div class="border-border-default mt-3 space-y-2 border-t pt-3 text-xs leading-relaxed">
          <p class="text-text-primary">
            <b class="text-accent-price tabular-nums">
              {{ summary.totalGames }} 款主遊戲／獨立系列，發售價欄合計
              {{
                formatPriceTWD(summary.totalReleasePriceTWD)
              }}（已併入擴充與角色包加總，含購入價代用）
            </b>
            <br />
            <b class="text-accent-price tabular-nums">
              購入價欄合計 {{ formatPriceTWD(summary.totalPurchasePriceTWD) }}
            </b>
            <span class="text-text-muted"> · 價格顯示更新 {{ lastUpdated }}</span>
          </p>
          <p class="text-text-muted">
            發售價沿用已確認的發售／預購價格與參考刊價；查無發售定價時，暫以使用者提供的購入價代用，並明確標示。購入價使用提供的金額，未提供則以發售價代用，並在每款註明。所有同系列擴充、戰役大擴、英雄包與角色牌組（共
            {{ summary.bundledGameCount }} 系列、{{ summary.totalBundlePartsCount }}
            項）均已納入對應主遊戲卡片並加總價位，細項內容與個別價格列於各卡明細表。此價格不是二手轉售價。
          </p>
        </div>
      </details>

      <!-- 2. 官方說明書與繁中玩法指南（預設收合） -->
      <details
        data-animate
        data-animate-dir="top"
        class="group border-border-default bg-surface-panel/90 text-text-secondary open:border-border-accent rounded-xl border px-4 py-3 text-sm transition-colors"
      >
        <summary
          data-animate-text
          class="text-text-primary flex cursor-pointer list-none items-center justify-between gap-2 font-semibold select-none"
        >
          <span class="font-serif text-sm font-bold">官方說明書與繁中玩法指南</span>
          <span class="text-accent-primary text-xs tabular-nums">
            {{ summary.totalGames }} 款指南索引 ▾
          </span>
        </summary>
        <div class="border-border-default mt-3 space-y-2 border-t pt-3 text-xs leading-relaxed">
          <p class="text-text-muted">
            全數
            {{ summary.totalGames }}
            款皆有規則來源入口及原創繁中玩法提要，附圖像、設置概念、行動流程圖、勝利方向與版次提醒。這些提要不是整本說明書翻譯；標示「待核實」的內容不能當作完整開局規則。
          </p>
          <p class="text-text-note">
            優先核對：波多黎各 1897 特別典藏版、沙丘起義＋血脈永續、卡坦 3D、鐵道任務 10
            週年及璀璨寶石 2024 版。矮人王國寒冬兼容性仍待核實。
          </p>
          <div class="grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto pt-1 sm:grid-cols-2">
            <BaseButton
              v-for="game in allGames"
              :key="game.id"
              size="sm"
              class="justify-start text-left"
              @click="openGuide(game.index)"
            >
              {{ game.index }}. {{ game.cn }}
            </BaseButton>
          </div>
        </div>
      </details>

      <!-- 3. 版本提醒（預設收合） -->
      <details
        data-animate
        data-animate-dir="right"
        class="group border-border-default border-l-accent-warm bg-surface-notice/90 text-text-notice open:border-accent-warm/70 rounded-xl border border-l-3 px-4 py-3 text-sm transition-colors"
      >
        <summary
          data-animate-text
          class="text-text-primary flex cursor-pointer list-none items-center justify-between gap-2 font-semibold select-none"
        >
          <span class="font-serif text-sm font-bold">版本提醒</span>
          <span class="text-accent-warm text-xs">5 款版次核對說明 ▾</span>
        </summary>
        <p class="border-border-default mt-3 border-t pt-3 text-xs leading-relaxed">
          情書、榮耀之城、化裝舞會、山中小屋與卡坦3D的確切版次仍請依盒面比對，相關差異已寫入各列。失落帝國已依更正替換為失落的城市。
        </p>
      </details>
    </div>

    <!-- 收藏清單錨點與智慧吸頂篩選控制列 -->
    <div id="catalog-section" class="scroll-mt-20">
      <FilterToolbar
        v-model:query="filters.query"
        v-model:type="filters.type"
        v-model:players="filters.players"
        v-model:weight="filters.weight"
        v-model:sort="filters.sort"
        v-model:view="filters.view"
        :available-types="availableTypes"
        @export-csv="handleExportCsv"
        @print="handlePrint"
        @reset="resetFilters"
      />
    </div>

    <!-- 結果計數 -->
    <div class="text-text-muted text-xs tabular-nums">
      顯示 <b class="text-text-primary">{{ filteredGames.length }}</b> /
      {{ summary.totalGames }} 款桌遊 · BGG 統計快照日期 {{ summary.latestSnapshotDate }}
    </div>

    <!-- 檢視區：卡片或總覽表 -->
    <template v-if="filteredGames.length > 0">
      <section v-if="filters.view === 'cards'" aria-label="桌遊卡片列表">
        <GameCard
          v-for="game in filteredGames"
          :key="game.id"
          :game="game"
          :is-favorite="isFavorite(game.id)"
          @open-guide="openGuide"
          @toggle-favorite="toggleFavorite"
        />
      </section>
      <section v-else aria-label="桌遊總覽表">
        <GameTableView
          :games="filteredGames"
          :favorite-ids="favoriteIdSet"
          @open-guide="openGuide"
          @toggle-favorite="toggleFavorite"
        />
      </section>
    </template>

    <BaseEmptyState
      v-else
      title="沒有符合條件的桌遊"
      description="請嘗試調整關鍵字、遊戲類型、人數或重量區間。"
    >
      <template #action>
        <BaseButton variant="primary" @click="resetFilters">重設所有篩選條件</BaseButton>
      </template>
    </BaseEmptyState>

    <!-- 資料怎麼讀 -->
    <BaseCard
      data-animate
      data-animate-dir="bottom"
      class="no-print text-text-muted space-y-2 text-xs leading-relaxed"
    >
      <h3 data-animate-text class="text-text-primary font-serif text-base font-bold">資料怎麼讀</h3>
      <p data-animate-text>
        <b class="text-text-secondary">平均評分 / 10：</b>BGG 使用者的平均分數。<b
          class="text-text-secondary"
          >Geek Rating：</b
        >BGG 排名使用的貝氏調整分數，與平均評分不同。<b class="text-text-secondary">總排名：</b
        >越小越前面；特別版本缺少有效排名時引用一般版總排名與子類排名，並標明來源；其他數值仍屬特別版。
      </p>
      <p data-animate-text>
        <b class="text-text-secondary">重量 / 5：</b
        >社群對規則與決策複雜度的評估，不是品質分數，也不等於純策略程度。重量區間只用於本頁篩選，不是
        BGG 官方分類。
      </p>
      <p data-animate-text>
        <b class="text-text-secondary">人數、時間與年齡：</b>BGG
        條目基本資料；最佳／推薦人數來自社群投票，另顯示投票數。時間不含教學與初次設置。
      </p>
      <p data-animate-text>
        <b class="text-text-secondary">遊戲類型與機制：</b>類型為中文整理標籤，展開卡片可查看 BGG
        分類原文與全部中英機制對照。CSV 匯出目前篩選結果（共 51 欄，含 UTF-8 BOM）。
      </p>
    </BaseCard>

    <!-- 繁中玩法指南彈窗 -->
    <GuideModal
      :game="activeGuideGame"
      :is-favorite="activeGuideGame ? isFavorite(activeGuideGame.id) : false"
      @close="closeGuide"
      @toggle-favorite="toggleFavorite"
    />
  </div>
</template>
