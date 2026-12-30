import { createRenderer, defineComponent, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useScrollDirection } from '@/composables/useScrollDirection';
import { useVirtualList } from '@/composables/useVirtualList';
import { computeVirtualWindow } from '@/utils/virtualWindow';

describe('動態高度虛擬捲軸視窗計算引擎（virtualWindow）', () => {
  it('空清單時安全回傳空區間與零高度', () => {
    const result = computeVirtualWindow({
      totalCount: 0,
      viewportTopOffset: 0,
      viewportHeight: 900,
      estimatedItemHeight: 620,
      overscan: 3,
      threshold: 8,
      disabled: false,
      getMeasuredHeight: () => undefined,
    });

    expect(result.isVirtualized).toBe(false);
    expect(result.startIndex).toBe(0);
    expect(result.endIndex).toBe(-1);
    expect(result.totalHeight).toBe(0);
  });

  it('低於門檻或列印模式停用時渲染全部項目且無額外撐開高度', () => {
    const smallResult = computeVirtualWindow({
      totalCount: 6,
      viewportTopOffset: 0,
      viewportHeight: 900,
      estimatedItemHeight: 600,
      overscan: 2,
      threshold: 8,
      disabled: false,
      getMeasuredHeight: () => undefined,
    });
    expect(smallResult.isVirtualized).toBe(false);
    expect(smallResult.startIndex).toBe(0);
    expect(smallResult.endIndex).toBe(5);
    expect(smallResult.paddingTop).toBe(0);
    expect(smallResult.paddingBottom).toBe(0);

    const printResult = computeVirtualWindow({
      totalCount: 55,
      viewportTopOffset: 4000,
      viewportHeight: 900,
      estimatedItemHeight: 600,
      overscan: 2,
      threshold: 8,
      disabled: true,
      getMeasuredHeight: () => undefined,
    });
    expect(printResult.isVirtualized).toBe(false);
    expect(printResult.startIndex).toBe(0);
    expect(printResult.endIndex).toBe(54);
  });

  it('55 款桌遊於中段捲動時精準裁切可見區間且支援動態量測高度守恆', () => {
    // 模擬部分含擴充表的卡片較高（1000px），其餘為 600px
    const getHeight = (idx: number): number | undefined => (idx % 5 === 0 ? 1000 : 600);

    const result = computeVirtualWindow({
      totalCount: 55,
      viewportTopOffset: 6800,
      viewportHeight: 900,
      estimatedItemHeight: 620,
      overscan: 3,
      threshold: 8,
      disabled: false,
      getMeasuredHeight: getHeight,
    });

    expect(result.isVirtualized).toBe(true);
    const renderedCount = result.endIndex - result.startIndex + 1;
    expect(renderedCount).toBeLessThan(15);
    expect(result.startIndex).toBeGreaterThan(0);
    expect(result.paddingTop).toBeGreaterThan(0);
    expect(result.paddingBottom).toBeGreaterThan(0);

    // 驗證 paddingTop + 已渲染項目高度 + paddingBottom === totalHeight 完全守恆
    let renderedHeight = 0;
    for (let i = result.startIndex; i <= result.endIndex; i += 1) {
      renderedHeight += getHeight(i) ?? 620;
    }
    expect(result.paddingTop + renderedHeight + result.paddingBottom).toBe(result.totalHeight);
  });
});

interface HeadlessNode {
  readonly kind: string;
  text?: string;
}

/** 建立極簡無頭 Vue Renderer，使測試可在 Node 環境完整觸發 onMounted / onBeforeUnmount */
function mountHeadless(setupFn: () => void) {
  const { createApp } = createRenderer<HeadlessNode, HeadlessNode>({
    patchProp: () => undefined,
    insert: () => undefined,
    remove: () => undefined,
    createElement: (type) => ({ kind: type }),
    createText: (text) => ({ kind: 'text', text }),
    createComment: (text) => ({ kind: 'comment', text }),
    setText: (node, text) => {
      node.text = text;
    },
    setElementText: (el, text) => {
      el.text = text;
    },
    parentNode: () => null,
    nextSibling: () => null,
  });

  const RootComponent = defineComponent({
    setup() {
      setupFn();
      return () => null;
    },
  });

  const app = createApp(RootComponent);
  app.mount({ kind: 'root' });
  return {
    unmount: () => app.unmount(),
  };
}

/** 建立受控瀏覽器全域環境供 Composable 測試使用 */
function setupMockBrowserEnvironment(initialScrollY = 0) {
  let currentScrollY = initialScrollY;
  let nextRafId = 1;
  const rafQueue = new Map<number, FrameRequestCallback>();
  const listeners = new Map<string, Set<EventListener>>();

  const scrollBySpy = vi.fn((options?: ScrollToOptions | number, y?: number) => {
    const deltaY = typeof options === 'number' ? (y ?? 0) : (options?.top ?? 0);
    currentScrollY = Math.max(0, currentScrollY + deltaY);
  });

  const windowStub = {
    get scrollY() {
      return currentScrollY;
    },
    set scrollY(value: number) {
      currentScrollY = value;
    },
    innerHeight: 900,
    scrollBy: scrollBySpy,
    requestAnimationFrame: vi.fn((cb: FrameRequestCallback) => {
      const id = nextRafId;
      nextRafId += 1;
      rafQueue.set(id, cb);
      return id;
    }),
    cancelAnimationFrame: vi.fn((id: number) => {
      rafQueue.delete(id);
    }),
    addEventListener: vi.fn((type: string, listener: EventListener) => {
      let bucket = listeners.get(type);
      if (!bucket) {
        bucket = new Set<EventListener>();
        listeners.set(type, bucket);
      }
      bucket.add(listener);
    }),
    removeEventListener: vi.fn((type: string, listener: EventListener) => {
      listeners.get(type)?.delete(listener);
    }),
  };

  const documentStub = {
    documentElement: {
      get scrollTop() {
        return currentScrollY;
      },
      set scrollTop(value: number) {
        currentScrollY = value;
      },
    },
  };

  class MockResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }

  class MockHTMLElement {}

  vi.stubGlobal('window', windowStub);
  vi.stubGlobal('document', documentStub);
  vi.stubGlobal('ResizeObserver', MockResizeObserver);
  vi.stubGlobal('HTMLElement', MockHTMLElement);

  return {
    windowStub,
    scrollBySpy,
    setScrollY(value: number) {
      currentScrollY = value;
    },
    dispatchWindowEvent(type: string) {
      const bucket = listeners.get(type);
      if (!bucket) {
        return;
      }
      const event = new Event(type);
      for (const listener of bucket) {
        listener(event);
      }
    },
    flushAnimationFrames() {
      const pending = Array.from(rafQueue.entries());
      rafQueue.clear();
      for (const [, cb] of pending) {
        cb(16);
      }
    },
    pendingRafCount() {
      return rafQueue.size;
    },
  };
}

/** 經型別守衛窄化建立測試用極簡 DOM 元素，避免使用雙重型別斷言 */
function isMockHtmlElement(value: unknown): value is HTMLElement {
  return typeof value === 'object' && value !== null && 'getBoundingClientRect' in value;
}

function createMockHtmlElement(spec: {
  readonly offsetHeight?: number;
  readonly getBoundingClientRect: () => { readonly top?: number; readonly bottom?: number };
}): HTMLElement {
  const candidate: unknown = spec;
  if (!isMockHtmlElement(candidate)) {
    throw new Error('無效的測試元素物件');
  }
  return candidate;
}

describe('R1 頂端不反彈保護與捲動狀態重設（useVirtualList & useScrollDirection）', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('window.scrollY <= 0 時項目高度變動不得呼叫 window.scrollBy 且不累加 viewportTopOffset 偏移', async () => {
    const env = setupMockBrowserEnvironment(3000);
    let containerRectTop = -2800;

    const containerStub = createMockHtmlElement({
      getBoundingClientRect: () => ({ top: containerRectTop }),
    });

    const containerRef = ref<HTMLElement | null>(containerStub);
    const items = ref(Array.from({ length: 20 }, (_, i) => ({ id: i })));

    let api: ReturnType<typeof useVirtualList<{ id: number }>> | null = null;
    const mounted = mountHeadless(() => {
      api = useVirtualList(containerRef, items, {
        getKey: (item) => item.id,
        estimatedItemHeight: 620,
        overscan: 1,
        threshold: 8,
      });
    });

    await nextTick();
    expect(api).not.toBeNull();
    if (!api) {
      mounted.unmount();
      return;
    }

    const virtualList = api;
    // 在頁面中段（scrollY = 3000）時，startIndex 應大於 0 且 paddingTop > 0
    expect(virtualList.virtualWindow.value.startIndex).toBeGreaterThan(0);
    expect(virtualList.virtualWindow.value.paddingTop).toBeGreaterThan(0);

    // 確認當 scrollY > 0 且上方項目高度改變時，確實會呼叫 window.scrollBy 進行穩定補償
    const midItemEl = createMockHtmlElement({
      offsetHeight: 820,
      getBoundingClientRect: () => ({ bottom: -100 }),
    });
    virtualList.bindItemElement(0, midItemEl);
    expect(env.scrollBySpy).toHaveBeenCalledTimes(1);
    expect(env.scrollBySpy).toHaveBeenLastCalledWith({ top: 200, left: 0, behavior: 'instant' });

    // 模擬 Go to Top 瞬間回到頁面最頂端（window.scrollY <= 0，containerRectTop 回到 0）
    env.scrollBySpy.mockClear();
    env.setScrollY(0);
    containerRectTop = 0;

    // 觸發位於原 startIndex 之前的項目（id: 1）高度改變（delta = +200）
    const topReturnItemEl = createMockHtmlElement({
      offsetHeight: 820,
      getBoundingClientRect: () => ({ bottom: -50 }),
    });
    virtualList.bindItemElement(1, topReturnItemEl);

    // 頂端保護：不得呼叫 window.scrollBy 把視窗拉離頂端，且須同步回頂端幾何位置而非累加 +200
    expect(env.scrollBySpy).not.toHaveBeenCalled();
    expect(virtualList.virtualWindow.value.startIndex).toBe(0);
    expect(virtualList.virtualWindow.value.paddingTop).toBe(0);

    // 即使在 startIndex === 0 時，若某已註冊元件因版面位於視窗上方（bottom <= 0）而改變高度，也不得累加偏移
    const aboveViewportTopEl = createMockHtmlElement({
      offsetHeight: 740,
      getBoundingClientRect: () => ({ bottom: -20 }),
    });
    virtualList.bindItemElement(2, aboveViewportTopEl);
    expect(env.scrollBySpy).not.toHaveBeenCalled();
    expect(virtualList.virtualWindow.value.startIndex).toBe(0);
    expect(virtualList.virtualWindow.value.paddingTop).toBe(0);

    mounted.unmount();
  });

  it('useScrollDirection().resetToTop() 會立即歸零 scrollY 與捲動狀態並取消待處理的 rAF', () => {
    const env = setupMockBrowserEnvironment(0);
    let scrollState: ReturnType<typeof useScrollDirection> | null = null;

    const mounted = mountHeadless(() => {
      scrollState = useScrollDirection();
    });

    expect(scrollState).not.toBeNull();
    if (!scrollState) {
      mounted.unmount();
      return;
    }

    const direction = scrollState;

    // 模擬向下捲動超過 HIDE_START_THRESHOLD_PX（240px）
    env.setScrollY(500);
    env.dispatchWindowEvent('scroll');
    env.flushAnimationFrames();

    expect(direction.scrollY.value).toBe(500);
    expect(direction.isScrolled.value).toBe(true);
    expect(direction.isHeaderVisible.value).toBe(false);
    expect(direction.isScrollingUp.value).toBe(false);

    // 模擬向上捲動，進入顯示 Go to Top 與頂部導覽列狀態
    env.setScrollY(360);
    env.dispatchWindowEvent('scroll');
    env.flushAnimationFrames();

    expect(direction.scrollY.value).toBe(360);
    expect(direction.isScrolled.value).toBe(true);
    expect(direction.isHeaderVisible.value).toBe(true);
    expect(direction.isScrollingUp.value).toBe(true);

    // 模擬尚有一筆待處理的 scroll rAF 排隊中，此時呼叫 resetToTop()
    env.setScrollY(300);
    env.dispatchWindowEvent('scroll');
    expect(env.pendingRafCount()).toBe(1);

    direction.resetToTop();

    expect(direction.scrollY.value).toBe(0);
    expect(direction.isScrolled.value).toBe(false);
    expect(direction.isHeaderVisible.value).toBe(true);
    expect(direction.isScrollingUp.value).toBe(false);
    // 應已取消待處理 rAF，後續即使 flush 也不會把 scrollY 改回舊值
    expect(env.pendingRafCount()).toBe(0);
    env.flushAnimationFrames();
    expect(direction.scrollY.value).toBe(0);

    mounted.unmount();
  });
});
