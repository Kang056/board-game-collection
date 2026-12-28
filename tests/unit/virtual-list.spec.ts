import { describe, expect, it } from 'vitest';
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
