import { onBeforeUnmount, onMounted, readonly, ref } from 'vue';
import { isOverlayLocked } from '@/utils/overlayLock';

/** 視窗捲動超過此高度（px）時頂部導覽列切換為深色毛玻璃背景 */
const SCROLLED_THRESHOLD_PX = 72;
/** 往下捲動超過此高度（px）才開始隱藏頂部導覽列與固定篩選列 */
const HIDE_START_THRESHOLD_PX = 240;
/** 方向判定的最小捲動位移防抖死區（px） */
const SCROLL_DELTA_THRESHOLD_PX = 8;

/** 全站單例捲動垂直位置（px） */
const scrollY = ref(0);
/** 頁面是否已離開頁首區 */
const isScrolled = ref(false);
/** 固定於頂端之頁籤導覽列與篩選列目前是否顯示 */
const isHeaderVisible = ref(true);
/** 是否正在向上捲動且離開頁首（供右下角 Go Top 與手機版浮動篩選 Icon 使用） */
const isScrollingUp = ref(false);

let listenerCount = 0;
let lastScrollY = 0;
let scrollRafId: number | null = null;

/** 於 rAF 中計算捲動方向並同步更新全站單例狀態 */
function flushWindowScroll(): void {
  scrollRafId = null;
  if (typeof window === 'undefined' || isOverlayLocked()) {
    return;
  }

  const currentY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
  const delta = currentY - lastScrollY;

  scrollY.value = currentY;
  isScrolled.value = currentY > SCROLLED_THRESHOLD_PX;

  if (currentY <= SCROLLED_THRESHOLD_PX) {
    isHeaderVisible.value = true;
    isScrollingUp.value = false;
    lastScrollY = currentY;
    return;
  }

  if (Math.abs(delta) < SCROLL_DELTA_THRESHOLD_PX) {
    return;
  }

  if (delta > 0) {
    isScrollingUp.value = false;
    if (currentY > HIDE_START_THRESHOLD_PX) {
      isHeaderVisible.value = false;
    }
  } else if (delta < 0) {
    isHeaderVisible.value = true;
    isScrollingUp.value = true;
  }

  lastScrollY = currentY;
}

/** 以 requestAnimationFrame 合併高頻捲動事件，避免重複計算 */
function handleWindowScroll(): void {
  if (typeof window === 'undefined' || scrollRafId !== null) {
    return;
  }
  scrollRafId = window.requestAnimationFrame(flushWindowScroll);
}

/** 掛載全站單例捲動事件監聽（參考計數管理） */
function attachGlobalListener(): void {
  if (typeof window === 'undefined') {
    return;
  }
  if (listenerCount === 0) {
    lastScrollY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    scrollY.value = lastScrollY;
    isScrolled.value = lastScrollY > SCROLLED_THRESHOLD_PX;
    isHeaderVisible.value = true;
    isScrollingUp.value = false;
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
  }
  listenerCount += 1;
}

/** 解除全站單例捲動事件監聽 */
function detachGlobalListener(): void {
  if (typeof window === 'undefined' || listenerCount === 0) {
    return;
  }
  listenerCount -= 1;
  if (listenerCount === 0) {
    if (scrollRafId !== null) {
      window.cancelAnimationFrame(scrollRafId);
      scrollRafId = null;
    }
    window.removeEventListener('scroll', handleWindowScroll);
  }
}

/**
 * Layer 2：追蹤視窗垂直捲動方向（往下捲動隱藏、往上捲動出現）
 * 透過全站單例狀態讓頂部頁籤導覽列、吸頂篩選列、Go Top 按鈕與手機版篩選 Icon 同步運作。
 */
export function useScrollDirection() {
  onMounted(() => {
    attachGlobalListener();
  });

  onBeforeUnmount(() => {
    detachGlobalListener();
  });

  /** 立即喚出頂部導覽列並重設基準捲動位置，防止延遲 scroll 事件誤藏 */
  const revealHeader = () => {
    isHeaderVisible.value = true;
    if (typeof window !== 'undefined') {
      lastScrollY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    }
  };

  /** 直接歸零視窗捲動狀態並取消待處理之 rAF，供 Go to Top 立即同步狀態 */
  const resetToTop = () => {
    if (typeof window !== 'undefined' && scrollRafId !== null) {
      window.cancelAnimationFrame(scrollRafId);
      scrollRafId = null;
    }
    scrollY.value = 0;
    isScrolled.value = false;
    isHeaderVisible.value = true;
    isScrollingUp.value = false;
    lastScrollY = 0;
  };

  return {
    scrollY: readonly(scrollY),
    isScrolled: readonly(isScrolled),
    isHeaderVisible: readonly(isHeaderVisible),
    isScrollingUp: readonly(isScrollingUp),
    revealHeader,
    resetToTop,
  };
}
