import { expect, test, type Page } from '@playwright/test';

interface ViewportCase {
  readonly name: string;
  readonly width: number;
  readonly height: number;
}

const VIEWPORTS: readonly ViewportCase[] = [
  { name: '極窄手機 360px', width: 360, height: 800 },
  { name: '標準手機 390px', width: 390, height: 844 },
  { name: '大手機 412px', width: 412, height: 915 },
  { name: '平板臨界 768px', width: 768, height: 1024 },
  { name: '標準桌機 1280px', width: 1280, height: 800 },
];

const ROUTES: readonly { readonly path: string; readonly label: string }[] = [
  { path: '/', label: '收藏總覽' },
  { path: '/#/favorites', label: '收藏清單' },
  { path: '/#/guides', label: '繁中玩法指南' },
  { path: '/#/stats', label: '統計儀表板' },
  { path: '/#/second-hand', label: '二手開價計算機' },
];

async function waitForLoader(page: Page): Promise<void> {
  await expect(page.getByTestId('route-loader')).toBeHidden({ timeout: 10000 });
}

interface LayoutAuditResult {
  readonly horizontalOverflowPx: number;
  readonly clippedControls: readonly string[];
  readonly overlappingPairs: readonly string[];
}

/**
 * 於真實瀏覽器內檢查目前視窗內可見頁面元素是否存在水平溢位、控制項超出視窗邊界或互動元件互相重疊
 */
async function auditPageLayout(page: Page): Promise<LayoutAuditResult> {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const horizontalOverflowPx = Math.max(0, document.documentElement.scrollWidth - vw);

    const isVisibleInViewport = (el: HTMLElement): boolean => {
      const closedDetails = el.closest('details:not([open])');
      if (closedDetails && !el.closest('summary')) {
        return false;
      }
      const style = window.getComputedStyle(el);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        Number(style.opacity) < 0.9 ||
        style.pointerEvents === 'none'
      ) {
        return false;
      }
      if (el.classList.contains('sr-only')) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) {
        return false;
      }
      // 僅檢查已進入目前視窗範圍內的元素（排除視窗下方尚未觸發 GSAP 進場的位移卡片）
      if (rect.bottom <= 0 || rect.top >= vh) {
        return false;
      }
      let parent = el.parentElement;
      while (parent && parent !== document.body) {
        const pStyle = window.getComputedStyle(parent);
        if (Number(pStyle.opacity) < 0.9) {
          return false;
        }
        if (
          pStyle.overflowY === 'auto' ||
          pStyle.overflowY === 'scroll' ||
          pStyle.overflowY === 'hidden'
        ) {
          const pRect = parent.getBoundingClientRect();
          if (rect.bottom <= pRect.top + 1 || rect.top >= pRect.bottom - 1) {
            return false;
          }
        }
        parent = parent.parentElement;
      }
      return true;
    };

    const describeEl = (el: HTMLElement): string => {
      const tag = el.tagName.toLowerCase();
      const testId = el.getAttribute('data-testid');
      const label = el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 18) || '';
      return `${tag}${testId ? `[${testId}]` : ''}(${label})`;
    };

    const selector = 'header button, header a, main button, main select, main input, main a';
    const candidates = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((el) => {
      if (!isVisibleInViewport(el)) {
        return false;
      }
      if (el.closest('table')) {
        return false;
      }
      return !el.closest('[aria-hidden="true"]');
    });

    const clippedControls: string[] = [];
    const rects = candidates.map((el) => ({ el, rect: el.getBoundingClientRect() }));

    for (const { el, rect } of rects) {
      if (rect.right > vw + 2 || rect.left < -2) {
        clippedControls.push(
          `${describeEl(el)} x=${Math.round(rect.left)}..${Math.round(rect.right)} (vw=${vw})`,
        );
      }
    }

    const overlappingPairs: string[] = [];
    for (let i = 0; i < rects.length; i += 1) {
      const a = rects[i];
      if (!a) continue;
      for (let j = i + 1; j < rects.length; j += 1) {
        const b = rects[j];
        if (!b) continue;
        if (a.el.contains(b.el) || b.el.contains(a.el)) {
          continue;
        }
        const posA = window.getComputedStyle(a.el).position;
        const posB = window.getComputedStyle(b.el).position;
        if ((posA === 'fixed') !== (posB === 'fixed')) {
          continue;
        }
        const overlapX = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
        const overlapY = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
        if (overlapX > 3 && overlapY > 3) {
          overlappingPairs.push(
            `${describeEl(a.el)} ∩ ${describeEl(b.el)} (${Math.round(overlapX)}x${Math.round(overlapY)}px)`,
          );
        }
      }
    }

    return {
      horizontalOverflowPx,
      clippedControls,
      overlappingPairs,
    };
  });
}

test.describe('全站多斷點響應式排版健檢（360px / 390px / 412px / 768px / 1280px）', () => {
  for (const vp of VIEWPORTS) {
    test(`${vp.name}：五大頁面無水平溢位、無控制項裁切且無元素互相重疊`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const issues: string[] = [];

      for (const route of ROUTES) {
        await page.goto(route.path);
        await waitForLoader(page);
        // 等待首屏進場動畫穩定後再量測幾何座標
        await page.waitForTimeout(350);

        const report = await auditPageLayout(page);
        if (report.horizontalOverflowPx > 0) {
          issues.push(`[${route.label}] 水平溢位 ${report.horizontalOverflowPx}px`);
        }
        if (report.clippedControls.length > 0) {
          issues.push(`[${route.label}] 超出視窗邊界: ${report.clippedControls.join('; ')}`);
        }
        if (report.overlappingPairs.length > 0) {
          issues.push(`[${route.label}] 互動元件重疊: ${report.overlappingPairs.join('; ')}`);
        }
      }

      expect(issues, `${vp.name} 偵測到排版異常`).toEqual([]);
    });
  }
});
