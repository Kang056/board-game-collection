import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';
import { computeVirtualWindow } from '@/utils/virtualWindow';

/** 虛擬捲軸 Composable 設定參數 */
interface UseVirtualListOptions<T> {
  /** 取得每筆資料唯一識別鍵值（用於跨排序保留量測高度） */
  readonly getKey: (item: T) => string | number;
  /** 尚未量測項目的預估高度（px） */
  readonly estimatedItemHeight?: number;
  /** 上下預載緩衝項目數 */
  readonly overscan?: number;
  /** 啟用虛擬裁切之最小資料筆數門檻 */
  readonly threshold?: number;
}

/** 虛擬捲軸單一可見項目封裝 */
interface VirtualRenderedItem<T> {
  /** 原始資料物件 */
  readonly item: T;
  /** 在完整清單中的 0-based 絕對索引 */
  readonly index: number;
  /** 唯一識別鍵值 */
  readonly key: string | number;
}

/**
 * Layer 2：視窗級動態高度虛擬捲軸 Composable（零外部依賴）
 * - 以 ResizeObserver 自動追蹤每張卡片真實高度（含擴充表與展開 details）
 * - 以 requestAnimationFrame 合併捲動計算，大幅減少 DOM 節點與重排成本
 * - 監聽 beforeprint / afterprint，列印時自動暫時解除裁切輸出完整清單
 */
export function useVirtualList<T>(
  containerRef: Ref<HTMLElement | null>,
  items: Ref<readonly T[]>,
  options: UseVirtualListOptions<T>,
) {
  const estimatedItemHeight = options.estimatedItemHeight ?? 620;
  const overscan = options.overscan ?? 3;
  const threshold = options.threshold ?? 8;

  /** 以資料唯一鍵值快取真實高度，避免切換排序後高度抖動 */
  const heightCache = new Map<string | number, number>();
  /** 反向映射 DOM 元素至資料鍵值，供單一 ResizeObserver 共用回報 */
  const elementKeyMap = new WeakMap<Element, string | number>();
  /** 已註冊的 DOM 節點映射，方便卸載時解除觀察 */
  const keyElementMap = new Map<string | number, HTMLElement>();

  const viewportTopOffset = ref(0);
  const viewportHeight = ref(900);
  const measureVersion = ref(0);
  const isPrinting = ref(false);

  let rafId: number | null = null;
  let resizeObserver: ResizeObserver | null = null;

  /** 立即讀取列表容器與視窗相對幾何位置 */
  const syncViewportMetrics = () => {
    rafId = null;
    if (typeof window === 'undefined') {
      return;
    }
    viewportHeight.value = window.innerHeight || 900;
    const container = containerRef.value;
    if (!container) {
      viewportTopOffset.value = 0;
      return;
    }
    const rect = container.getBoundingClientRect();
    viewportTopOffset.value = -rect.top;
  };

  /** 以 requestAnimationFrame 合併高頻捲動與縮放事件 */
  const scheduleSync = () => {
    if (typeof window === 'undefined' || rafId !== null) {
      return;
    }
    rafId = window.requestAnimationFrame(syncViewportMetrics);
  };

  /** 註冊單一列表項目外層 DOM 以量測真實高度 */
  const bindItemElement = (key: string | number, el: HTMLElement | null) => {
    const prevEl = keyElementMap.get(key);
    if (prevEl && prevEl !== el) {
      resizeObserver?.unobserve(prevEl);
      keyElementMap.delete(key);
    }
    if (!el) {
      return;
    }
    keyElementMap.set(key, el);
    elementKeyMap.set(el, key);
    const measured = Math.ceil(el.getBoundingClientRect().height);
    if (measured > 0 && heightCache.get(key) !== measured) {
      heightCache.set(key, measured);
      measureVersion.value += 1;
    }
    resizeObserver?.observe(el);
  };

  /** 計算目前應渲染的可見視窗區間與上下撐開高度 */
  const virtualWindow = computed(() => {
    // 顯式相依 measureVersion，使任一項目高度更新時重算偏移量
    void measureVersion.value;
    const list = items.value;
    return computeVirtualWindow({
      totalCount: list.length,
      viewportTopOffset: viewportTopOffset.value,
      viewportHeight: viewportHeight.value,
      estimatedItemHeight,
      overscan,
      threshold,
      disabled: isPrinting.value,
      getMeasuredHeight: (index) => {
        const entry = list[index];
        return entry ? heightCache.get(options.getKey(entry)) : undefined;
      },
    });
  });

  /** 僅回傳目前可視區間（含上下緩衝）之資料清單 */
  const visibleItems = computed<readonly VirtualRenderedItem<T>[]>(() => {
    const list = items.value;
    const { startIndex, endIndex } = virtualWindow.value;
    if (endIndex < startIndex || list.length === 0) {
      return [];
    }
    const sliced: VirtualRenderedItem<T>[] = [];
    for (let i = startIndex; i <= endIndex; i += 1) {
      const entry = list[i];
      if (entry !== undefined) {
        sliced.push({
          item: entry,
          index: i,
          key: options.getKey(entry),
        });
      }
    }
    return sliced;
  });

  const handleBeforePrint = () => {
    isPrinting.value = true;
  };

  const handleAfterPrint = () => {
    isPrinting.value = false;
    scheduleSync();
  };

  onMounted(() => {
    if (typeof window === 'undefined') {
      return;
    }
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        let changed = false;
        for (const entry of entries) {
          const key = elementKeyMap.get(entry.target);
          if (key === undefined) {
            continue;
          }
          const nextHeight = Math.ceil(
            entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height,
          );
          if (nextHeight > 0 && heightCache.get(key) !== nextHeight) {
            heightCache.set(key, nextHeight);
            changed = true;
          }
        }
        if (changed) {
          measureVersion.value += 1;
        }
      });
    }

    syncViewportMetrics();
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
  });

  watch(
    () => items.value.length,
    async () => {
      await nextTick();
      syncViewportMetrics();
    },
  );

  onBeforeUnmount(() => {
    if (typeof window !== 'undefined') {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    }
    resizeObserver?.disconnect();
    resizeObserver = null;
    keyElementMap.clear();
  });

  return {
    visibleItems,
    virtualWindow,
    bindItemElement,
  };
}
