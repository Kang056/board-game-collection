import { onBeforeUnmount, onMounted, readonly, ref } from 'vue';
import { isOverlayLocked } from '@/utils/overlayLock';

const SCROLLED_THRESHOLD_PX = 72;
const HIDE_START_THRESHOLD_PX = 240;
const SCROLL_DELTA_THRESHOLD_PX = 8;

/**
 * 全站單例捲動狀態，確保頂部頁籤導覽列與吸頂篩選列在同一幀同步隱藏／出現
 */
const scrollY = ref(0);
const isScrolled = ref(false);
const isHeaderVisible = ref(true);

let listenerCount = 0;
let lastScrollY = 0;

function handleWindowScroll(): void {
  if (typeof window === 'undefined' || isOverlayLocked()) {
    return;
  }

  const currentY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
  const delta = currentY - lastScrollY;

  scrollY.value = currentY;
  isScrolled.value = currentY > SCROLLED_THRESHOLD_PX;

  if (currentY <= SCROLLED_THRESHOLD_PX) {
    isHeaderVisible.value = true;
    lastScrollY = currentY;
    return;
  }

  if (Math.abs(delta) < SCROLL_DELTA_THRESHOLD_PX) {
    return;
  }

  if (delta > 0 && currentY > HIDE_START_THRESHOLD_PX) {
    isHeaderVisible.value = false;
  } else if (delta < 0) {
    isHeaderVisible.value = true;
  }

  lastScrollY = currentY;
}

function attachGlobalListener(): void {
  if (typeof window === 'undefined') {
    return;
  }
  if (listenerCount === 0) {
    lastScrollY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    scrollY.value = lastScrollY;
    isScrolled.value = lastScrollY > SCROLLED_THRESHOLD_PX;
    isHeaderVisible.value = true;
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
  }
  listenerCount += 1;
}

function detachGlobalListener(): void {
  if (typeof window === 'undefined' || listenerCount === 0) {
    return;
  }
  listenerCount -= 1;
  if (listenerCount === 0) {
    window.removeEventListener('scroll', handleWindowScroll);
  }
}

/**
 * Layer 2：追蹤視窗垂直捲動方向（往下捲動隱藏、往上捲動出現）
 */
export function useScrollDirection() {
  onMounted(() => {
    attachGlobalListener();
  });

  onBeforeUnmount(() => {
    detachGlobalListener();
  });

  const revealHeader = () => {
    isHeaderVisible.value = true;
    if (typeof window !== 'undefined') {
      lastScrollY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    }
  };

  return {
    scrollY: readonly(scrollY),
    isScrolled: readonly(isScrolled),
    isHeaderVisible: readonly(isHeaderVisible),
    revealHeader,
  };
}
