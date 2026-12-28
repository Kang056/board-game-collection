import { afterEach, describe, expect, it } from 'vitest';
import { acquireOverlayLock, isOverlayLocked, releaseOverlayLock } from '@/utils/overlayLock';

describe('遮罩背景防捲動與操作鎖定（overlayLock）', () => {
  const createdTokens: symbol[] = [];

  const createToken = (name: string): symbol => {
    const token = Symbol(name);
    createdTokens.push(token);
    return token;
  };

  afterEach(() => {
    for (const token of createdTokens) {
      releaseOverlayLock(token);
    }
    createdTokens.length = 0;
  });

  it('單一遮罩取得鎖定後為鎖定狀態，釋放後恢復未鎖定', () => {
    const loaderToken = createToken('loader');

    expect(isOverlayLocked()).toBe(false);
    acquireOverlayLock(loaderToken);
    expect(isOverlayLocked()).toBe(true);

    releaseOverlayLock(loaderToken);
    expect(isOverlayLocked()).toBe(false);
  });

  it('多個遮罩同時開啟時須待全部釋放才解除鎖定，且重複呼叫具冪等性', () => {
    const loaderToken = createToken('loader');
    const modalToken = createToken('modal');

    acquireOverlayLock(loaderToken);
    acquireOverlayLock(loaderToken);
    acquireOverlayLock(modalToken);
    expect(isOverlayLocked()).toBe(true);

    // 先關閉 Loading，彈窗仍開啟時不可提前解鎖
    releaseOverlayLock(loaderToken);
    expect(isOverlayLocked()).toBe(true);

    // 重複釋放同一 token 不應誤解鎖
    releaseOverlayLock(loaderToken);
    expect(isOverlayLocked()).toBe(true);

    // 關閉最後一個彈窗後才解除背景鎖定
    releaseOverlayLock(modalToken);
    expect(isOverlayLocked()).toBe(false);
  });
});
