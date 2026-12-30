import { expect, test } from '@playwright/test';

test.describe('桌遊圖書館關鍵互動路徑（E2E）', () => {
  test('載入首頁生命樹主題 10 層視差主視覺、三大預設收合區塊、預設年份排序、搜尋篩選、切換檢視與開啟玩法指南彈窗', async ({
    page,
  }) => {
    await page.goto('/');

    // 驗證初次載入頁面時顯示 4 層桌遊圖書館 Loading 特效，並於 2 秒後自動消失
    const loader = page.getByTestId('route-loader');
    await expect(loader).toBeVisible();
    await expect(loader.locator('[data-loader-layer]')).toHaveCount(4);
    await expect(loader).toBeHidden({ timeout: 4500 });

    await expect(page).toHaveTitle('桌遊圖書館');

    const topNav = page.getByTestId('site-top-nav');
    await expect(topNav).toBeVisible();
    await expect(topNav.getByRole('img', { name: '桌遊圖書館 Logo' })).toBeVisible();
    await expect(topNav.getByRole('navigation', { name: '主要導覽' })).toBeVisible();
    // 桌機版隱藏漢堡按鈕，且頁首無底線、不顯示 BOARD GAME LIBRARY
    await expect(topNav.getByTestId('nav-drawer-toggle')).toBeHidden();
    await expect(topNav).toHaveCSS('border-bottom-width', '0px');
    await expect(page.getByText('BOARD GAME LIBRARY')).toHaveCount(0);

    const heroStage = page.getByTestId('library-hero-stage');
    await expect(heroStage).toBeVisible();
    await expect(heroStage).toHaveCSS('border-bottom-width', '0px');
    await expect(heroStage.getByRole('heading', { level: 1 })).toHaveText('桌遊圖書館');
    await expect(heroStage.locator('[data-parallax-layer]')).toHaveCount(10);

    // 驗證首頁主視覺滿版 100vh × 100vw 尺寸並模擬滑鼠移動觸發 GSAP 10 層立體視差
    const box = await heroStage.boundingBox();
    const viewport = page.viewportSize();
    expect(box).not.toBeNull();
    if (box && viewport) {
      expect(Math.abs(box.width - viewport.width)).toBeLessThanOrEqual(2);
      expect(Math.abs(box.height - viewport.height)).toBeLessThanOrEqual(2);
      await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.3);
      await page.mouse.move(box.x + box.width * 0.78, box.y + box.height * 0.72);
    }
    await expect(heroStage.locator('[data-hero-spotlight]')).toBeAttached();

    await expect(page.locator('#gameTotal')).toHaveText('55');

    // 確認預設排序為「年份新至舊」，首張卡片為 2026 年之「七翻天 天罰降臨」
    const sortSelect = page.getByTestId('filter-toolbar').getByLabel('排序');
    await expect(sortSelect).toHaveValue('year');
    const firstCard = page.locator('section[aria-label="桌遊卡片列表"] article').first();
    await expect(firstCard.locator('h3')).toContainText('七翻天 天罰降臨');

    // 確認三大資訊區塊預設為收合狀態，點開其中一欄時不拉伸影響其餘未展開欄位高度
    const priceDetails = page.locator('details', { hasText: '發售價與購入價' });
    const guideDetails = page.locator('details', { hasText: '官方說明書與繁中玩法指南' });
    const versionDetails = page.locator('details', { hasText: '版本提醒' });
    await expect(priceDetails).not.toHaveAttribute('open', '');
    await expect(guideDetails).not.toHaveAttribute('open', '');
    await expect(versionDetails).not.toHaveAttribute('open', '');
    await priceDetails.locator('summary').click();
    await expect(priceDetails).toHaveAttribute('open', '');
    const priceHeightAfter = (await priceDetails.boundingBox())?.height ?? 0;
    const versionHeightAfter = (await versionDetails.boundingBox())?.height ?? 0;
    expect(priceHeightAfter).toBeGreaterThan(versionHeightAfter + 60);
    expect(versionHeightAfter).toBeLessThan(80);

    // 確認「深水城領主」標題已去除擴充名稱，且仍可透過擴充名搜尋找到
    const searchInput = page.getByLabel('搜尋桌遊');
    await searchInput.fill('深水城領主');
    await expect(page.getByText('顯示 1 / 55 款桌遊')).toBeVisible();
    await expect(firstCard.locator('h3')).toContainText('深水城領主');
    await expect(firstCard.locator('h3')).not.toContainText('骷髏港惡棍');
    await expect(page).toHaveURL(/q=/);

    // 切換為總覽表檢視
    await page.getByRole('button', { name: '總覽表' }).click();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page).toHaveURL(/view=table/);

    // 開啟繁中玩法指南彈窗並驗證內容與關閉
    await page.getByRole('button', { name: '開啟指南' }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('行動流程圖')).toBeVisible();
    await dialog.getByRole('button', { name: '關閉' }).click();
    await expect(dialog).toBeHidden();

    // 重設篩選回到 55 款
    await page.getByRole('button', { name: '重設' }).click();
    await expect(page.getByText('顯示 55 / 55 款桌遊')).toBeVisible();
  });

  test('每個桌遊收藏按鈕互動、localStorage 持久化與收藏清單頁籤完整流程', async ({ page }) => {
    await page.goto('/');

    const loader = page.getByTestId('route-loader');
    await expect(loader).toBeHidden({ timeout: 4500 });

    const mainNav = page.getByRole('navigation', { name: '主要導覽' });
    const navFavCount = mainNav.getByTestId('nav-favorites-count');
    await expect(navFavCount).toHaveText('0');

    // 點擊首兩張卡片的收藏按鈕
    const cards = page.locator('section[aria-label="桌遊卡片列表"] article');
    await cards.nth(0).getByTestId('favorite-button').click();
    await expect(navFavCount).toHaveText('1');
    await cards.nth(1).getByTestId('favorite-button').click();
    await expect(navFavCount).toHaveText('2');

    // 收藏數變更時自動喚出固定於頂端之頁籤導覽列，切換至「收藏清單」頁籤並驗證 2 款收藏卡片顯示正確
    await expect(page.getByTestId('site-top-nav')).toHaveAttribute('data-nav-visible', 'true');
    await mainNav.getByRole('link', { name: /收藏清單/ }).click();
    await expect(loader).toBeVisible();
    await expect(loader).toBeHidden({ timeout: 4500 });
    await expect(page).toHaveURL(/#\/favorites/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('我的收藏清單');
    await expect(page.locator('section[aria-label="收藏桌遊卡片列表"] article')).toHaveCount(2);

    // 重新整理頁面，驗證 localStorage 持久化正常
    await page.reload();
    await expect(loader).toBeHidden({ timeout: 4500 });
    await expect(mainNav.getByTestId('nav-favorites-count')).toHaveText('2');
    await expect(page.locator('section[aria-label="收藏桌遊卡片列表"] article')).toHaveCount(2);

    // 匯出收藏清單 JSON 並驗證下載檔案
    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('export-favorites-json-btn').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('收藏清單');
    expect(download.suggestedFilename().endsWith('.json')).toBe(true);
    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();

    // 取消其中一款收藏（保留 1 款相同項目）後重新匯入同一份 JSON：相同項目直接覆蓋並還原為 2 款
    await page
      .locator('section[aria-label="收藏桌遊卡片列表"] article')
      .first()
      .getByTestId('favorite-button')
      .click();
    await expect(mainNav.getByTestId('nav-favorites-count')).toHaveText('1');

    const fileInput = page.getByTestId('import-favorites-file-input');
    if (downloadPath) {
      await fileInput.setInputFiles(downloadPath);
    }
    await expect(mainNav.getByTestId('nav-favorites-count')).toHaveText('2');
    await expect(page.getByTestId('favorites-io-feedback')).toContainText('覆蓋 1 款相同項目');
    await expect(page.locator('section[aria-label="收藏桌遊卡片列表"] article')).toHaveCount(2);

    // 清空收藏清單後，仍可直接透過「匯入 JSON」還原 2 款收藏
    await page.getByRole('button', { name: '清空收藏清單' }).click();
    await expect(mainNav.getByTestId('nav-favorites-count')).toHaveText('0');
    await expect(page.getByText('目前尚未收藏任何桌遊')).toBeVisible();

    if (downloadPath) {
      await fileInput.setInputFiles(downloadPath);
    }
    await expect(mainNav.getByTestId('nav-favorites-count')).toHaveText('2');
    await expect(page.locator('section[aria-label="收藏桌遊卡片列表"] article')).toHaveCount(2);

    // 匯入損毀 JSON 應顯示錯誤提示且不破壞既有收藏
    await fileInput.setInputFiles({
      name: 'invalid.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{broken', 'utf-8'),
    });
    await expect(page.getByTestId('favorites-io-feedback')).toContainText('JSON 格式無效');
    await expect(mainNav.getByTestId('nav-favorites-count')).toHaveText('2');
  });

  test('全部六種排序、類型／人數／重量篩選與卡片可見性回歸驗證', async ({ page }) => {
    await page.goto('/');

    const loader = page.getByTestId('route-loader');
    await expect(loader).toBeHidden({ timeout: 4500 });

    const sortSelect = page.getByTestId('filter-toolbar').getByLabel('排序');
    const firstCard = page.locator('section[aria-label="桌遊卡片列表"] article').first();

    // 1. 總排名優先：原本在第 14 名的「沙丘－起義」（總排名 #4）移至首位且必須完全可見（opacity === 1）
    await sortSelect.selectOption('rank');
    await expect(page).toHaveURL(/sort=rank/);
    await expect(firstCard.locator('h3')).toContainText('沙丘－起義');
    await expect(firstCard).toHaveCSS('opacity', '1');

    // 2. 評分高至低
    await sortSelect.selectOption('rating');
    await expect(page).toHaveURL(/sort=rating/);
    await expect(firstCard).toHaveCSS('opacity', '1');

    // 3. 重量高至低
    await sortSelect.selectOption('weight');
    await expect(page).toHaveURL(/sort=weight/);
    await expect(firstCard).toHaveCSS('opacity', '1');

    // 4. 最長時間短至長
    await sortSelect.selectOption('time');
    await expect(page).toHaveURL(/sort=time/);
    await expect(firstCard).toHaveCSS('opacity', '1');

    // 5. 原清單順序
    await sortSelect.selectOption('index');
    await expect(page).toHaveURL(/sort=index/);
    await expect(firstCard.locator('h3')).toContainText('漫威傳奇再起');
    await expect(firstCard).toHaveCSS('opacity', '1');

    // 6. 切回預設年份新至舊
    await sortSelect.selectOption('year');
    await expect(firstCard.locator('h3')).toContainText('七翻天 天罰降臨');
    await expect(firstCard).toHaveCSS('opacity', '1');

    // 7. 多條件交集篩選（類型 + 人數 + 重量）
    await page.getByLabel('遊戲類型').selectOption('合作');
    await page.getByLabel('人數').selectOption('2');
    await page.getByLabel('重量').selectOption('2');
    await expect(page).toHaveURL(/type=/);
    await expect(page).toHaveURL(/players=2/);
    await expect(page).toHaveURL(/weight=2/);
    await expect(firstCard).toBeVisible();
    await expect(firstCard).toHaveCSS('opacity', '1');

    // 重設後恢復全部 55 款且回到預設年份新至舊
    await page.getByRole('button', { name: '重設' }).click();
    await expect(page.getByText('顯示 55 / 55 款桌遊')).toBeVisible();
    await expect(firstCard.locator('h3')).toContainText('七翻天 天罰降臨');
  });

  test('切換頁籤按鈕顯示 2 秒 Loading 特效並正確進入指南與統計儀表板', async ({ page }) => {
    await page.goto('/');

    const loader = page.getByTestId('route-loader');
    await expect(loader).toBeHidden({ timeout: 4500 });

    const mainNav = page.getByRole('navigation', { name: '主要導覽' });

    // 切換至繁中玩法指南，驗證 4 層桌遊圖書館 Loading 出現後於 2 秒後自動消失
    await mainNav.getByRole('link', { name: '繁中玩法指南' }).click();
    await expect(loader).toBeVisible();
    await expect(loader.locator('[data-loader-layer]')).toHaveCount(4);
    await expect(loader).toBeHidden({ timeout: 4500 });
    await expect(page).toHaveURL(/#\/guides/);
    await expect(page.getByText('繁中玩法指南索引（共 55 款）')).toBeVisible();

    // 切換至統計儀表板，驗證 Loading 出現後自動消失並顯示正確總價與 Top 10 榜單
    await mainNav.getByRole('link', { name: '統計儀表板' }).click();
    await expect(loader).toBeVisible();
    await expect(loader).toBeHidden({ timeout: 4000 });
    await expect(page).toHaveURL(/#\/stats/);
    await expect(page.getByText('BGG 評分區間分布')).toBeVisible();
    await expect(page.getByText('NT$99,369')).toBeVisible();
    await expect(page.getByTestId('top-rated-card').locator('ol li')).toHaveCount(10);
    await expect(page.getByTestId('top-weight-card').locator('ol li')).toHaveCount(10);
  });

  test('虛擬捲軸裁切 DOM 節點並於捲動時觸發卡片四面八方 GSAP 插入與文字上方淡入，且不產生水平捲軸溢位', async ({
    page,
  }) => {
    await page.goto('/');

    const loader = page.getByTestId('route-loader');
    await expect(loader).toBeHidden({ timeout: 4500 });

    const listSection = page.locator('section[aria-label="桌遊卡片列表"]');
    await expect(listSection).toHaveAttribute('data-virtualized', 'true');
    await expect(listSection).toHaveAttribute('data-total-count', '55');

    // 確認虛擬捲軸生效：任意時刻僅掛載可視區與緩衝區卡片（遠少於全部 55 張）
    const cards = listSection.locator('article[data-virtual-card]');
    const initialRenderedCount = await cards.count();
    expect(initialRenderedCount).toBeGreaterThan(0);
    expect(initialRenderedCount).toBeLessThan(20);

    // 確認卡片內包含文字上方插入與柔和淡入標記
    const firstCard = cards.first();
    expect(await firstCard.locator('[data-animate-text]').count()).toBeGreaterThanOrEqual(4);
    expect(await firstCard.locator('[data-animate-fade]').count()).toBeGreaterThanOrEqual(3);

    // 捲動至列表深處，確認虛擬捲軸動態掛載中後段卡片（index >= 8）並觸發進場顯示且零水平溢位
    await page.evaluate(() => window.scrollTo({ top: 7500, behavior: 'instant' }));
    await expect
      .poll(async () => {
        const indices = await listSection
          .locator('[data-virtual-index]')
          .evaluateAll((els) => els.map((el) => Number(el.getAttribute('data-virtual-index'))));
        return Math.max(...indices, -1);
      })
      .toBeGreaterThanOrEqual(8);

    const visibleMidCard = listSection.locator('article[data-virtual-card]').first();
    await expect(visibleMidCard).toHaveCSS('opacity', '1', { timeout: 3000 });
    await expect(visibleMidCard.locator('[data-animate-text]').first()).toHaveCSS('opacity', '1', {
      timeout: 3000,
    });

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);

    // 驗證虛擬列表停用瀏覽器 Scroll Anchoring（防止往上捲動時產生高度回授震盪閃爍）
    await expect(listSection).toHaveCSS('overflow-anchor', 'none');

    // 模擬往下瀏覽後再分步往上捲動，驗證畫面與可見卡片索引完全穩定、零殘影閃爍
    await page.evaluate(() => window.scrollTo({ top: 5200, behavior: 'instant' }));
    await page.waitForTimeout(120);
    await page.evaluate(() => window.scrollTo({ top: 3600, behavior: 'instant' }));
    await page.waitForTimeout(150);

    const snapshotBefore = await page.evaluate(() => {
      const indices = Array.from(document.querySelectorAll('[data-virtual-index]')).map((el) =>
        Number(el.getAttribute('data-virtual-index')),
      );
      return { scrollY: Math.round(window.scrollY), minIndex: Math.min(...indices) };
    });

    // 靜置 450ms 後再度取樣，確認無任何自我震盪跳動或卡片反覆切換
    await page.waitForTimeout(450);
    const snapshotAfter = await page.evaluate(() => {
      const indices = Array.from(document.querySelectorAll('[data-virtual-index]')).map((el) =>
        Number(el.getAttribute('data-virtual-index')),
      );
      return { scrollY: Math.round(window.scrollY), minIndex: Math.min(...indices) };
    });

    expect(Math.abs(snapshotAfter.scrollY - snapshotBefore.scrollY)).toBeLessThanOrEqual(4);
    expect(snapshotAfter.minIndex).toBe(snapshotBefore.minIndex);
  });

  test('Loading 狀態與彈跳視窗開啟時鎖定後方捲動與操作，且全站頁面皆提供 Go Top 回到頂部按鈕', async ({
    page,
  }) => {
    await page.goto('/');

    // 1. Loading 顯示期間：鎖定捲動與設定 #app inert，滾輪與鍵盤皆不會捲動後方畫面
    const loader = page.getByTestId('route-loader');
    await expect(loader).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-overlay-locked', 'true');
    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
    await expect(page.locator('#app')).toHaveAttribute('aria-hidden', 'true');
    expect(await page.locator('#app').evaluate((el) => el instanceof HTMLElement && el.inert)).toBe(
      true,
    );

    await page.mouse.wheel(0, 900);
    await page.keyboard.press('PageDown');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // Loading 結束後恢復正常操作與捲動
    await expect(loader).toBeHidden({ timeout: 4500 });
    await expect(page.locator('body')).not.toHaveAttribute('data-overlay-locked', 'true');
    expect(await page.locator('#app').evaluate((el) => el instanceof HTMLElement && el.inert)).toBe(
      false,
    );

    // 2. 頁首與向下捲動時 Go Top 按鈕保持隱藏；往上捲動時浮動固定於視窗右下角
    const backToTop = page.getByTestId('back-to-top-btn');
    const topNav = page.getByTestId('site-top-nav');
    await expect(backToTop).toBeHidden();

    await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }));
    await expect(topNav).toHaveAttribute('data-nav-visible', 'false');
    await expect(backToTop).toBeHidden();

    await page.evaluate(() => window.scrollTo({ top: 960, behavior: 'instant' }));
    await expect(backToTop).toBeVisible();
    await expect(backToTop).toHaveCSS('position', 'fixed');
    const topBtnBox = await backToTop.boundingBox();
    const desktopViewport = page.viewportSize();
    expect(topBtnBox).not.toBeNull();
    if (topBtnBox && desktopViewport) {
      // 驗證 Go Top 確實浮動於視窗右下角（而非掉在頁面尾端或左側）
      expect(topBtnBox.x).toBeGreaterThan(desktopViewport.width - 120);
      expect(topBtnBox.y).toBeGreaterThan(desktopViewport.height - 120);
      expect(topBtnBox.y + topBtnBox.height).toBeLessThanOrEqual(desktopViewport.height);
    }

    // 開啟繁中玩法指南彈窗並確認背景鎖定與不可捲動後方畫面
    await page.getByRole('button', { name: '開啟繁中玩法指南' }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-overlay-locked', 'true');
    await expect(page.locator('#app')).toHaveAttribute('aria-hidden', 'true');
    expect(await page.locator('#app').evaluate((el) => el instanceof HTMLElement && el.inert)).toBe(
      true,
    );

    // 記錄彈窗開啟當下的捲動位置，在彈窗遮罩區域滾輪不得捲動後方主畫面
    const scrollWhenModalOpened = await page.evaluate(() => window.scrollY);
    await page.mouse.move(10, 10);
    await page.mouse.wheel(0, 800);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollWhenModalOpened);

    // 關閉彈窗後解除鎖定
    await dialog.getByRole('button', { name: '關閉' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('body')).not.toHaveAttribute('data-overlay-locked', 'true');
    expect(await page.locator('#app').evaluate((el) => el instanceof HTMLElement && el.inert)).toBe(
      false,
    );

    // 3. 點擊 Go Top 按鈕直接回到頁首並自動隱藏
    await backToTop.click();
    await expect
      .poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 1500 })
      .toBe(0);
    await expect(backToTop).toBeHidden();
    await expect(topNav).toHaveAttribute('data-nav-visible', 'true');

    // R1 回歸驗證：從虛擬列表深處（超過 5000px、歷經動態高度量測）往上微捲後點擊 Go to Top，須一次直達頂端且不反彈
    await page.evaluate(() => window.scrollTo({ top: 5600, behavior: 'instant' }));
    await page.waitForTimeout(150);
    await page.evaluate(() => window.scrollTo({ top: 4800, behavior: 'instant' }));
    await expect(backToTop).toBeVisible();
    await backToTop.click();
    await expect
      .poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 1500 })
      .toBe(0);
    await page.waitForTimeout(350);
    expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(0);
    await expect(backToTop).toBeHidden();
    await expect(topNav).toHaveAttribute('data-nav-visible', 'true');

    // 4. 切換至繁中玩法指南頁籤，確認子頁面往上捲動時同樣於右下角顯示 Go Top 按鈕
    const mainNav = page.getByRole('navigation', { name: '主要導覽' });
    await mainNav.getByRole('link', { name: '繁中玩法指南' }).click();
    await expect(loader).toBeVisible();
    await expect(loader).toBeHidden({ timeout: 4500 });
    await expect(page).toHaveURL(/#\/guides/);
    await page.evaluate(() => window.scrollTo({ top: 1000, behavior: 'instant' }));
    await expect(topNav).toHaveAttribute('data-nav-visible', 'false');
    await expect(backToTop).toBeHidden();
    await page.evaluate(() => window.scrollTo({ top: 820, behavior: 'instant' }));
    await expect(backToTop).toBeVisible();
    await backToTop.click();
    await expect
      .poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 3000 })
      .toBe(0);
  });

  test('桌機頁籤與篩選列隨捲動方向切換，手機版顯示漢堡選單與向上滑動過濾 Icon 抽屜', async ({
    page,
  }) => {
    await page.goto('/');

    const loader = page.getByTestId('route-loader');
    await expect(loader).toBeHidden({ timeout: 4500 });

    const topNav = page.getByTestId('site-top-nav');
    const filterToolbar = page.getByTestId('filter-toolbar');

    // 桌機版：頁首時導覽列可見且篩選列位於原始位置，漢堡按鈕隱藏
    await expect(topNav).toHaveAttribute('data-nav-visible', 'true');
    await expect(topNav.getByTestId('nav-drawer-toggle')).toBeHidden();
    await expect(filterToolbar).toHaveAttribute('data-pinned', 'false');

    // 往下捲動超過篩選列後：頁籤列與固定篩選列同步隱藏
    await page.evaluate(() => window.scrollTo({ top: 1400, behavior: 'instant' }));
    await expect(topNav).toHaveAttribute('data-nav-scrolled', 'true');
    await expect(topNav).toHaveAttribute('data-nav-visible', 'false');
    await expect(filterToolbar).toHaveAttribute('data-pinned', 'true');
    await expect(filterToolbar).toHaveAttribute('data-toolbar-visible', 'false');

    // 往上回捲一段距離後：頁籤列與篩選列同步於頂端出現
    await page.evaluate(() => window.scrollTo({ top: 1180, behavior: 'instant' }));
    await expect(topNav).toHaveAttribute('data-nav-visible', 'true');
    await expect(filterToolbar).toHaveAttribute('data-pinned', 'true');
    await expect(filterToolbar).toHaveAttribute('data-toolbar-visible', 'true');

    // 切換為手機視口（390×844）：隱藏頁籤改顯示漢堡按鈕，篩選 Icon 與 Go Top 預設隱藏
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

    const drawerToggle = page.getByTestId('nav-drawer-toggle');
    const mobileFilterToggle = page.getByTestId('mobile-filter-toggle');
    const backToTop = page.getByTestId('back-to-top-btn');

    await expect(topNav.getByRole('navigation', { name: '主要導覽' })).toBeHidden();
    await expect(drawerToggle).toBeVisible();
    await expect(filterToolbar).toBeHidden();
    await expect(mobileFilterToggle).toBeHidden();
    await expect(backToTop).toBeHidden();

    // 手機版向下捲動時過濾 Icon 與 Go Top 保持隱藏
    await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }));
    await expect(topNav).toHaveAttribute('data-nav-visible', 'false');
    await expect(mobileFilterToggle).toBeHidden();
    await expect(backToTop).toBeHidden();

    // 手機版向上捲動時，兩顆按鈕同時以 fixed 浮動於視窗右下角（不掉在頁面最尾端）
    await page.evaluate(() => window.scrollTo({ top: 960, behavior: 'instant' }));
    await expect(mobileFilterToggle).toBeVisible();
    await expect(backToTop).toBeVisible();
    await expect(mobileFilterToggle).toHaveCSS('position', 'fixed');
    await expect(backToTop).toHaveCSS('position', 'fixed');

    const filterBox = await mobileFilterToggle.boundingBox();
    const mobileTopBox = await backToTop.boundingBox();
    expect(filterBox).not.toBeNull();
    expect(mobileTopBox).not.toBeNull();
    if (filterBox && mobileTopBox) {
      expect(filterBox.x).toBeGreaterThan(390 - 90);
      expect(mobileTopBox.x).toBeGreaterThan(390 - 90);
      expect(filterBox.y).toBeLessThan(mobileTopBox.y);
      expect(mobileTopBox.y + mobileTopBox.height).toBeLessThanOrEqual(844);
    }

    // 點擊篩選 Icon 展開篩選抽屜，點擊關閉 Icon 後收起
    await mobileFilterToggle.click();
    const filterDrawer = page.getByTestId('mobile-filter-drawer');
    await expect(filterDrawer).toBeVisible();
    await filterDrawer.getByTestId('mobile-filter-close').click();
    await expect(filterDrawer).toBeHidden();

    // 點擊手機版漢堡按鈕展開右側導覽抽屜（確認已移除「快捷工具」區塊）並切換至統計儀表板
    await drawerToggle.click();
    const drawer = page.getByTestId('nav-drawer');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText('快捷工具')).toHaveCount(0);
    await drawer.getByRole('link', { name: /統計儀表板/ }).click();
    await expect(drawer).toBeHidden();
    await expect(loader).toBeVisible();
    await expect(loader).toBeHidden({ timeout: 4500 });
    await expect(page).toHaveURL(/#\/stats/);
    await expect(page.getByText('BGG 評分區間分布')).toBeVisible();
  });
});
