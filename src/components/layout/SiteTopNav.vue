<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import BrandLogo from '@/components/ui/BrandLogo.vue';
import { useScrollDirection } from '@/composables/useScrollDirection';
import { acquireOverlayLock, releaseOverlayLock } from '@/utils/overlayLock';

const props = defineProps<{
  lastUpdated: string;
  favoriteCount: number;
  totalGames: number;
}>();

const emit = defineEmits<{
  explore: [];
}>();

const route = useRoute();
const router = useRouter();
const { isScrolled, isHeaderVisible, revealHeader } = useScrollDirection();

const isDrawerOpen = ref(false);
const drawerPanelRef = ref<HTMLElement | null>(null);
const drawerLockToken = Symbol('site-nav-drawer');

interface NavItem {
  readonly to: string;
  readonly label: string;
  readonly name: string;
  readonly description: string;
}

const navItems: readonly NavItem[] = [
  {
    to: '/',
    label: '收藏總覽',
    name: 'collection',
    description: '全館桌遊多維檢索、價位對比與擴充明細',
  },
  {
    to: '/favorites',
    label: '收藏清單',
    name: 'favorites',
    description: '本機個人收藏、價位合計與快速整理',
  },
  {
    to: '/guides',
    label: '繁中玩法指南',
    name: 'guides',
    description: '原創設置概念、行動步驟流程圖與 BGG 規則入口',
  },
  {
    to: '/stats',
    label: '統計儀表板',
    name: 'stats',
    description: '發售／購入總額、評分與重量分布 Top 8 榜單',
  },
];

const closeDrawer = () => {
  isDrawerOpen.value = false;
};

const toggleDrawer = () => {
  isDrawerOpen.value = !isDrawerOpen.value;
};

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isDrawerOpen.value) {
    event.preventDefault();
    closeDrawer();
  }
};

const handleExploreCatalog = async () => {
  closeDrawer();
  if (route.name !== 'collection') {
    await router.push('/');
  }
  await nextTick();
  emit('explore');
};

const handleScrollToTop = () => {
  closeDrawer();
  if (typeof window === 'undefined') {
    return;
  }
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({
    top: 0,
    behavior: prefersReduced ? 'auto' : 'smooth',
  });
};

watch(isDrawerOpen, async (open) => {
  if (typeof window === 'undefined') {
    return;
  }
  if (open) {
    revealHeader();
    acquireOverlayLock(drawerLockToken);
    window.addEventListener('keydown', handleKeydown);
    await nextTick();
    drawerPanelRef.value?.focus({ preventScroll: true });
  } else {
    window.removeEventListener('keydown', handleKeydown);
    releaseOverlayLock(drawerLockToken);
  }
});

watch(
  () => route.fullPath,
  () => {
    closeDrawer();
    revealHeader();
  },
);

watch(
  () => props.favoriteCount,
  (nextCount, prevCount) => {
    if (nextCount !== prevCount) {
      revealHeader();
    }
  },
);

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown);
  }
  releaseOverlayLock(drawerLockToken);
});
</script>

<template>
  <header
    data-testid="site-top-nav"
    :data-nav-visible="isHeaderVisible || isDrawerOpen ? 'true' : 'false'"
    :data-nav-scrolled="isScrolled ? 'true' : 'false'"
    :class="[
      'no-print fixed inset-x-0 top-0 z-40 h-16 transition-all duration-300 ease-out',
      isHeaderVisible || isDrawerOpen
        ? 'pointer-events-auto translate-y-0 opacity-100'
        : 'pointer-events-none -translate-y-full opacity-0',
      isScrolled
        ? 'border-border-accent/60 bg-surface-canvas/92 border-b shadow-lg backdrop-blur-md'
        : 'from-surface-canvas/72 border-b border-transparent bg-gradient-to-b to-transparent',
    ]"
  >
    <div class="mx-auto flex h-full max-w-[1430px] items-center justify-between gap-3 px-4 md:px-6">
      <!-- 品牌 Logo 與網站名稱 -->
      <RouterLink
        to="/"
        data-gsap-btn
        class="text-text-primary inline-flex min-w-0 items-center gap-2.5 no-underline hover:no-underline"
      >
        <BrandLogo size="sm" />
        <div class="min-w-0">
          <span
            class="text-text-primary block truncate font-serif text-base font-bold tracking-wide"
          >
            桌遊圖書館
          </span>
          <span class="text-accent-primary hidden text-[10px] tracking-[0.16em] uppercase sm:block">
            BOARD GAME LIBRARY · {{ lastUpdated.replace(/-/g, '.') }}
          </span>
        </div>
      </RouterLink>

      <!-- 右側：四大頁籤導覽列 + 漢堡抽屜按鈕 -->
      <div class="flex items-center gap-2">
        <nav class="hidden items-center gap-2 md:flex" aria-label="主要導覽">
          <RouterLink
            v-for="item in navItems"
            :key="item.name"
            :to="item.to"
            data-gsap-btn
            :class="[
              'sheen-overlay inline-flex min-h-10 items-center gap-1.5 rounded-md border px-3.5 py-2 text-sm font-medium no-underline backdrop-blur-sm transition-colors hover:no-underline',
              route.name === item.name
                ? 'border-accent-primary bg-surface-active/90 text-text-primary shadow-md'
                : 'border-border-strong/90 bg-surface-panel/80 text-text-secondary hover:border-accent-primary hover:text-text-primary',
            ]"
          >
            <span>{{ item.label }}</span>
            <span
              v-if="item.name === 'favorites'"
              data-testid="nav-favorites-count"
              :class="[
                'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold tabular-nums',
                favoriteCount > 0
                  ? 'bg-accent-price text-surface-canvas'
                  : 'bg-surface-elevated text-text-muted',
              ]"
            >
              {{ favoriteCount }}
            </span>
          </RouterLink>
        </nav>

        <!-- 參考 arkham-horror-vue 風格之右上角漢堡選單按鈕（全斷點常駐） -->
        <button
          type="button"
          data-testid="nav-drawer-toggle"
          aria-label="開啟全站導覽選單"
          :aria-expanded="isDrawerOpen"
          aria-controls="site-nav-drawer"
          title="全站導覽選單"
          :class="[
            'sheen-overlay focus-visible:outline-accent-primary inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border shadow-md backdrop-blur-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
            isDrawerOpen
              ? 'border-accent-price bg-surface-active text-accent-price'
              : 'border-accent-primary/65 bg-surface-active/85 text-text-primary hover:border-accent-price hover:bg-surface-active',
          ]"
          @click="toggleDrawer"
        >
          <span class="relative flex h-3.5 w-4 flex-col justify-between" aria-hidden="true">
            <span
              :class="[
                'block h-0.5 w-full rounded-full bg-current transition-transform duration-250',
                isDrawerOpen ? 'translate-y-[6px] rotate-45' : '',
              ]"
            />
            <span
              :class="[
                'block h-0.5 w-full rounded-full bg-current transition-opacity duration-200',
                isDrawerOpen ? 'opacity-0' : 'opacity-100',
              ]"
            />
            <span
              :class="[
                'block h-0.5 w-full rounded-full bg-current transition-transform duration-250',
                isDrawerOpen ? '-translate-y-[6px] -rotate-45' : '',
              ]"
            />
          </span>
        </button>
      </div>
    </div>
  </header>

  <!-- 右側滑出全站導覽抽屜（參考 arkham-horror-vue 抽屜風格並整合背景鎖定） -->
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-250 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isDrawerOpen"
        data-testid="nav-drawer-backdrop"
        class="no-print bg-surface-canvas/75 fixed inset-0 z-50 touch-none overscroll-none backdrop-blur-xs"
        @click.self="closeDrawer"
        @wheel.self.prevent
        @touchmove.self.prevent
      >
        <aside
          id="site-nav-drawer"
          ref="drawerPanelRef"
          data-testid="nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="全站導覽選單"
          tabindex="-1"
          class="border-border-strong bg-surface-panel text-text-primary fixed top-0 right-0 flex h-full w-[min(350px,88vw)] flex-col border-l shadow-2xl focus:outline-none"
        >
          <!-- 抽屜頂部標頭 -->
          <div
            class="border-border-default bg-surface-subtle flex items-center justify-between gap-3 border-b px-5 py-4"
          >
            <div class="flex items-center gap-2.5">
              <BrandLogo size="sm" />
              <div>
                <h2 class="text-text-primary font-serif text-base font-bold">全站導覽選單</h2>
                <p class="text-accent-primary text-[10px] tracking-[0.15em] uppercase">
                  BOARD GAME LIBRARY
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="關閉導覽選單"
              class="border-border-strong bg-surface-elevated text-text-secondary hover:border-accent-price hover:text-text-primary inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border text-sm transition-colors"
              @click="closeDrawer"
            >
              ✕
            </button>
          </div>

          <!-- 卡片式導覽頁籤列表 -->
          <nav
            aria-label="全站抽屜導覽"
            class="flex-1 touch-pan-y space-y-2.5 overflow-y-auto overscroll-contain p-4"
          >
            <RouterLink
              v-for="item in navItems"
              :key="item.name"
              :to="item.to"
              :class="[
                'group flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 no-underline transition-colors hover:no-underline',
                route.name === item.name
                  ? 'border-accent-price/80 bg-surface-active/85 text-text-primary shadow-md'
                  : 'border-border-default bg-surface-subtle/80 text-text-secondary hover:border-accent-primary hover:bg-surface-elevated hover:text-text-primary',
              ]"
              @click="closeDrawer"
            >
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="font-serif text-sm font-bold">{{ item.label }}</span>
                  <span
                    v-if="item.name === 'favorites'"
                    data-testid="drawer-favorites-count"
                    :class="[
                      'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold tabular-nums',
                      favoriteCount > 0
                        ? 'bg-accent-price text-surface-canvas'
                        : 'bg-surface-elevated text-text-muted',
                    ]"
                  >
                    {{ favoriteCount }}
                  </span>
                </div>
                <p class="text-text-muted mt-1 text-xs leading-snug">
                  {{ item.description }}
                </p>
              </div>
              <span
                class="text-accent-primary shrink-0 text-base transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              >
                ›
              </span>
            </RouterLink>
          </nav>

          <!-- 抽屜底部快捷操作區 -->
          <div class="border-border-default bg-surface-subtle/90 space-y-2.5 border-t p-4">
            <p class="text-text-muted text-[11px] tracking-wider uppercase">快捷工具</p>
            <BaseButton variant="primary" class="w-full" @click="handleExploreCatalog">
              前往檢索 {{ totalGames }} 款館藏
            </BaseButton>
            <BaseButton class="w-full" @click="handleScrollToTop"> 回到頁面頂端 ↑ </BaseButton>
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>
