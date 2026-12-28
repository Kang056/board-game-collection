/**
 * Layer 1：全站遮罩層（Loading / 彈跳視窗）背景防捲動與後方操作鎖定工具
 * 採用重入參考計數（Token Set），支援多個遮罩同時開啟與任意順序關閉而不互相覆蓋狀態。
 */

interface SavedLockState {
  readonly htmlOverflow: string;
  readonly htmlOverscrollBehavior: string;
  readonly bodyOverflow: string;
  readonly bodyOverscrollBehavior: string;
  readonly bodyPaddingRight: string;
  readonly bodyTouchAction: string;
  readonly appAriaHidden: string | null;
  readonly previousFocusedElement: HTMLElement | null;
}

const activeLockTokens = new Set<symbol>();
let savedState: SavedLockState | null = null;

function getAppRoot(): HTMLElement | null {
  if (typeof document === 'undefined') {
    return null;
  }
  return document.getElementById('app');
}

function applyBackgroundLock(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }

  const html = document.documentElement;
  const body = document.body;
  const appRoot = getAppRoot();
  const activeEl = document.activeElement;
  const previousFocusedElement = activeEl instanceof HTMLElement ? activeEl : null;

  savedState = {
    htmlOverflow: html.style.overflow,
    htmlOverscrollBehavior: html.style.overscrollBehavior,
    bodyOverflow: body.style.overflow,
    bodyOverscrollBehavior: body.style.overscrollBehavior,
    bodyPaddingRight: body.style.paddingRight,
    bodyTouchAction: body.style.touchAction,
    appAriaHidden: appRoot ? appRoot.getAttribute('aria-hidden') : null,
    previousFocusedElement,
  };

  // 補償桌機捲軸消失寬度，避免鎖定瞬間版面水平跳動
  const scrollbarWidth = Math.max(0, window.innerWidth - html.clientWidth);
  if (scrollbarWidth > 0) {
    const computedPaddingRight = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;
    body.style.paddingRight = `${computedPaddingRight + scrollbarWidth}px`;
  }

  html.style.overflow = 'hidden';
  html.style.overscrollBehavior = 'none';
  body.style.overflow = 'hidden';
  body.style.overscrollBehavior = 'none';
  body.style.touchAction = 'none';
  body.dataset.overlayLocked = 'true';

  if (appRoot) {
    // 若焦點停留在後方主畫面內，先移出焦點避免空白鍵／Enter 誤操作後方元素
    if (previousFocusedElement && appRoot.contains(previousFocusedElement)) {
      previousFocusedElement.blur();
    }
    appRoot.inert = true;
    appRoot.setAttribute('aria-hidden', 'true');
  }
}

function restoreBackgroundLock(): void {
  if (typeof document === 'undefined' || !savedState) {
    return;
  }

  const state = savedState;
  savedState = null;

  const html = document.documentElement;
  const body = document.body;
  const appRoot = getAppRoot();

  html.style.overflow = state.htmlOverflow;
  html.style.overscrollBehavior = state.htmlOverscrollBehavior;
  body.style.overflow = state.bodyOverflow;
  body.style.overscrollBehavior = state.bodyOverscrollBehavior;
  body.style.paddingRight = state.bodyPaddingRight;
  body.style.touchAction = state.bodyTouchAction;
  delete body.dataset.overlayLocked;

  if (appRoot) {
    appRoot.inert = false;
    if (state.appAriaHidden === null) {
      appRoot.removeAttribute('aria-hidden');
    } else {
      appRoot.setAttribute('aria-hidden', state.appAriaHidden);
    }
  }

  if (state.previousFocusedElement && state.previousFocusedElement.isConnected) {
    state.previousFocusedElement.focus({ preventScroll: true });
  }
}

/**
 * 取得一個背景捲動與後方操作鎖定（傳入唯一 symbol token）
 */
export function acquireOverlayLock(token: symbol): void {
  if (activeLockTokens.has(token)) {
    return;
  }
  const wasUnlocked = activeLockTokens.size === 0;
  activeLockTokens.add(token);
  if (wasUnlocked) {
    applyBackgroundLock();
  }
}

/**
 * 釋放指定的背景鎖定；待所有遮罩均釋放後才還原捲動與後方互動
 */
export function releaseOverlayLock(token: symbol): void {
  if (!activeLockTokens.delete(token)) {
    return;
  }
  if (activeLockTokens.size === 0) {
    restoreBackgroundLock();
  }
}

/**
 * 查詢目前是否有任何遮罩正在鎖定後方畫面
 */
export function isOverlayLocked(): boolean {
  return activeLockTokens.size > 0;
}
