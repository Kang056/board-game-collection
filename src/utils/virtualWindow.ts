/**
 * Layer 1：動態高度虛擬捲軸純函式視窗計算引擎（零 DOM／Vue 依賴）
 * 透過前綴和陣列與二分搜尋，於 O(log N) 內精準推算目前視窗應掛載的資料區間與上下撐開高度。
 */

/** 虛擬視窗計算之輸入參數 */
interface VirtualWindowInput {
  /** 資料總筆數 */
  readonly totalCount: number;
  /** 視窗頂部相對於列表頂部的捲動偏移量（px，可為負值代表尚未捲到列表） */
  readonly viewportTopOffset: number;
  /** 可視視窗高度（px） */
  readonly viewportHeight: number;
  /** 尚未量測項目的預設估計高度（px） */
  readonly estimatedItemHeight: number;
  /** 視窗上下各額外預載的緩衝項目數，防止快速捲動出現空白 */
  readonly overscan: number;
  /** 超過此筆數才啟用虛擬裁切；以下直接渲染全部項目 */
  readonly threshold: number;
  /** 是否強制停用裁切（例如列印模式需完整輸出全部項目） */
  readonly disabled: boolean;
  /** 取得指定索引的真實已量測高度（尚未量測時回傳 undefined） */
  readonly getMeasuredHeight: (index: number) => number | undefined;
}

/** 虛擬視窗計算結果 */
interface VirtualWindowResult {
  /** 渲染起點索引（含） */
  readonly startIndex: number;
  /** 渲染終點索引（含；空清單為 -1） */
  readonly endIndex: number;
  /** 列表上方空白撐開高度（px） */
  readonly paddingTop: number;
  /** 列表下方空白撐開高度（px） */
  readonly paddingBottom: number;
  /** 列表整體估算總高度（px） */
  readonly totalHeight: number;
  /** 目前是否處於虛擬裁切模式 */
  readonly isVirtualized: boolean;
}

/**
 * 以二分搜尋找出第一個「底部位置大於目標偏移」的項目索引
 */
function findFirstVisibleIndex(offsets: readonly number[], targetOffset: number): number {
  const count = offsets.length - 1;
  if (count <= 0) {
    return 0;
  }
  let low = 0;
  let high = count - 1;
  while (low < high) {
    const mid = (low + high) >>> 1;
    const itemBottom = offsets[mid + 1] ?? 0;
    if (itemBottom <= targetOffset) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }
  return low;
}

/**
 * 計算動態高度虛擬捲軸的可見索引區間與上下 padding 高度
 */
export function computeVirtualWindow(input: VirtualWindowInput): VirtualWindowResult {
  const {
    totalCount,
    viewportTopOffset,
    viewportHeight,
    estimatedItemHeight,
    overscan,
    threshold,
    disabled,
    getMeasuredHeight,
  } = input;

  if (totalCount <= 0) {
    return {
      startIndex: 0,
      endIndex: -1,
      paddingTop: 0,
      paddingBottom: 0,
      totalHeight: 0,
      isVirtualized: false,
    };
  }

  // 建立各項目頂部偏移的前綴和陣列（長度 totalCount + 1，最後一項即 totalHeight）
  const offsets: number[] = new Array<number>(totalCount + 1);
  offsets[0] = 0;
  for (let i = 0; i < totalCount; i += 1) {
    const measured = getMeasuredHeight(i);
    const height =
      measured !== undefined && measured > 0 ? measured : Math.max(1, estimatedItemHeight);
    offsets[i + 1] = (offsets[i] ?? 0) + height;
  }
  const totalHeight = offsets[totalCount] ?? 0;

  if (disabled || totalCount <= threshold) {
    return {
      startIndex: 0,
      endIndex: totalCount - 1,
      paddingTop: 0,
      paddingBottom: 0,
      totalHeight,
      isVirtualized: false,
    };
  }

  const clampedTop = Math.max(0, viewportTopOffset);
  const clampedBottom = Math.max(clampedTop, viewportTopOffset + Math.max(1, viewportHeight));

  const firstVisible = findFirstVisibleIndex(offsets, clampedTop);
  let lastVisible = firstVisible;
  while (lastVisible < totalCount - 1 && (offsets[lastVisible + 1] ?? 0) < clampedBottom) {
    lastVisible += 1;
  }

  const startIndex = Math.max(0, firstVisible - Math.max(0, overscan));
  const endIndex = Math.min(totalCount - 1, lastVisible + Math.max(0, overscan));
  const paddingTop = offsets[startIndex] ?? 0;
  const renderedBottom = offsets[endIndex + 1] ?? totalHeight;
  const paddingBottom = Math.max(0, totalHeight - renderedBottom);

  return {
    startIndex,
    endIndex,
    paddingTop,
    paddingBottom,
    totalHeight,
    isVirtualized: true,
  };
}
