import { expect, test, type Page } from '@playwright/test';

/**
 * 等待全站換頁／初次載入 2 秒 Loading 遮罩完全隱藏
 */
async function waitForRouteLoaderHidden(page: Page): Promise<void> {
  await expect(page.getByTestId('route-loader')).toBeHidden({ timeout: 10000 });
}

test.describe('二手開價計算機頁面、組合清單管理與本地端持久化（E2E）', () => {
  test('桌機／768px／手機漢堡選單入口、篩選列嚴格邊界與預設顯示全部 55 款桌遊', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await waitForRouteLoaderHidden(page);

    // 1. 電腦版經由「主要導覽」進入二手開價計算機頁面
    const mainNav = page.getByRole('navigation', { name: '主要導覽' });
    await mainNav.getByRole('link', { name: '二手開價計算機' }).click();
    await expect(page.getByTestId('route-loader')).toBeVisible();
    await waitForRouteLoaderHidden(page);

    await expect(page).toHaveURL(/#\/second-hand/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('二手開價計算機');

    // 2. 驗證篩選列包含「建立二手組合清單」圖示按鈕、「二手清單切換」下拉選單與 JSON 匯出／匯入按鈕
    const filterBar = page.getByTestId('second-hand-filter-bar');
    await expect(filterBar).toBeVisible();
    await expect(filterBar.getByTestId('create-bundle-btn')).toBeVisible();
    await expect(filterBar.getByTestId('export-bundle-btn')).toBeVisible();
    await expect(filterBar.getByTestId('import-bundle-btn')).toBeVisible();
    await expect(filterBar.locator('select')).toHaveCount(1);

    const createBtn = filterBar.getByTestId('create-bundle-btn');
    const switcher = filterBar.getByTestId('bundle-switcher');
    await expect(createBtn).toBeVisible();
    await expect(switcher).toHaveValue('__all__');
    await expect(switcher.locator('option')).toHaveCount(1);
    await expect(switcher.locator('option').first()).toHaveText('所有桌遊');

    // 預設顯示全館 55 款桌遊
    await expect(page.getByTestId('second-hand-game-row')).toHaveCount(55);

    // 3. 768px 斷點驗證：5 個導覽頁籤不溢位
    await page.setViewportSize({ width: 768, height: 900 });
    const hasOverflowAt768 = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflowAt768).toBe(false);

    // 4. 手機版（390x844）經由漢堡選單抽屜進入二手開價計算機頁面
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await waitForRouteLoaderHidden(page);

    await page.getByTestId('nav-drawer-toggle').click();
    const drawer = page.getByTestId('nav-drawer');
    await expect(drawer).toBeVisible();
    await drawer.getByRole('link', { name: /二手開價計算機/ }).click();
    await expect(drawer).toBeHidden();
    await waitForRouteLoaderHidden(page);

    await expect(page).toHaveURL(/#\/second-hand/);
    await expect(page.getByTestId('second-hand-filter-bar')).toBeVisible();
    const hasOverflowAtMobile = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflowAtMobile).toBe(false);
  });

  test('原價基準優先權（含 id: 462479 採購入價）、80% 預設與小數折扣無條件捨去、過渡態失焦回復與確認', async ({
    page,
  }) => {
    await page.goto('/#/second-hand');
    await waitForRouteLoaderHidden(page);

    // 1. 具備官方發售價（#1 漫威傳奇再起：發售價 11,400，80% = 9,120）
    const marvelRow = page.locator('[data-testid="second-hand-game-row"][data-game-id="285774"]');
    await expect(marvelRow.getByTestId('base-price-label')).toHaveText('發售價 NT$11,400');
    const marvelDiscount = marvelRow.getByTestId('discount-input');
    const marvelPrice = marvelRow.getByTestId('second-hand-price-input');
    await expect(marvelDiscount).toHaveValue('80');
    await expect(marvelPrice).toHaveValue('9120');

    // 2. 標記 releasePriceFallback: true（#9 時代縱橫 id: 462479：改採購入價 NT$2,250，80% = 1,800）
    const timespanRow = page.locator('[data-testid="second-hand-game-row"][data-game-id="462479"]');
    await expect(timespanRow.getByTestId('base-price-label')).toHaveText('購入價 NT$2,250');
    await expect(timespanRow.getByTestId('discount-input')).toHaveValue('80');
    await expect(timespanRow.getByTestId('second-hand-price-input')).toHaveValue('1800');

    // 3. 輸入小數折扣（82.3% -> 11400 * 82.3% = 9382.2 無條件捨去為 9382）
    await marvelDiscount.fill('82.3');
    await expect(marvelPrice).toHaveValue('9382');
    await expect(marvelRow.getByTestId('pricing-unsaved-badge')).toBeVisible();

    // 4. 手動調整二手價時不反推覆寫折扣欄位
    await marvelPrice.fill('9000');
    await expect(marvelDiscount).toHaveValue('82.3');

    // 5. 輸入框清空後失焦應自動還原為最後有效值（不變為 0 或卡住）
    await marvelPrice.fill('');
    await marvelPrice.blur();
    await expect(marvelPrice).toHaveValue('9000');

    await marvelDiscount.fill('');
    await marvelDiscount.blur();
    await expect(marvelDiscount).toHaveValue('82.3');
    await expect(marvelPrice).toHaveValue('9382');

    // 6. 調整價格並點擊「確認」後清除未儲存標記並顯示已確認回饋
    await marvelPrice.fill('9000');
    await marvelRow.getByTestId('confirm-pricing-btn').click();
    await expect(marvelRow.getByTestId('pricing-unsaved-badge')).toBeHidden();
    await expect(marvelRow.getByTestId('pricing-confirmed-badge')).toBeVisible();
  });

  test('建立二手組合清單表單驗證、文件流多選下拉選單與 Escape 不誤關外層彈窗', async ({ page }) => {
    await page.goto('/#/second-hand');
    await waitForRouteLoaderHidden(page);

    await page.getByTestId('create-bundle-btn').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: '建立二手組合清單' })).toBeVisible();

    const nameInput = dialog.getByTestId('create-bundle-name-input');
    const confirmBtn = dialog.getByTestId('create-bundle-confirm-btn');

    // 空名稱錯誤提示
    await confirmBtn.click();
    await expect(dialog.getByTestId('create-bundle-error')).toHaveText('請輸入清單名稱');

    // 保留名稱「所有桌遊」錯誤提示
    await nameInput.fill('所有桌遊');
    await confirmBtn.click();
    await expect(dialog.getByTestId('create-bundle-error')).toHaveText(
      '清單名稱重複或為保留名稱，請更換名稱',
    );

    // 填寫合法名稱並展開文件流多選下拉選單
    await nameInput.fill('派對精選');
    const trigger = dialog.getByTestId('bundle-games-multiselect-trigger');
    await trigger.click();
    const menu = dialog.getByTestId('bundle-games-multiselect-menu');
    await expect(menu).toBeVisible();

    // 在多選下拉開啟時按 Escape：應僅關閉下拉選單，外層彈窗須保持開啟
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(dialog).toBeVisible();

    // 重新展開勾選 2 款桌遊並確認建立
    await trigger.click();
    await expect(menu).toBeVisible();
    await menu.locator('label', { hasText: '#1 漫威傳奇再起' }).getByRole('checkbox').check();
    await menu.locator('label', { hasText: '#2 七翻天 天罰降臨' }).getByRole('checkbox').check();
    await expect(trigger).toContainText('已選擇 2 款桌遊');

    await confirmBtn.click();
    await expect(dialog).toBeHidden();

    // 驗證「二手清單切換」下拉選單出現新建立的「派對精選」
    const switcherOptions = await page
      .getByTestId('bundle-switcher')
      .locator('option')
      .allTextContents();
    expect(switcherOptions).toEqual(['所有桌遊', '派對精選']);
  });

  test('添加至二手組合自動勾選與獨立定價隔離、組合統計售價連動、以及 reload 本地保留', async ({
    page,
  }) => {
    await page.goto('/#/second-hand');
    await waitForRouteLoaderHidden(page);

    const marvelRow = page.locator('[data-testid="second-hand-game-row"][data-game-id="285774"]');
    const flipRow = page.locator('[data-testid="second-hand-game-row"][data-game-id="463441"]');
    const dorfromantikRow = page.locator(
      '[data-testid="second-hand-game-row"][data-game-id="395364"]',
    );

    // 1. 先在「所有桌遊」設定 #1 漫威傳奇再起（70% -> 7980）與 #3 築夢頌 對決（60% -> 870）並確認
    await marvelRow.getByTestId('discount-input').fill('70');
    await expect(marvelRow.getByTestId('second-hand-price-input')).toHaveValue('7980');
    await marvelRow.getByTestId('confirm-pricing-btn').click();

    await dorfromantikRow.getByTestId('discount-input').fill('60');
    await expect(dorfromantikRow.getByTestId('second-hand-price-input')).toHaveValue('870');
    await dorfromantikRow.getByTestId('confirm-pricing-btn').click();

    // 2. 建立第一個清單「派對精選」（勾選 #1 與 #2，繼承 70%/7980 與 80%/440）
    await page.getByTestId('create-bundle-btn').click();
    let dialog = page.getByRole('dialog');
    await dialog.getByTestId('create-bundle-name-input').fill('派對精選');
    await dialog.getByTestId('bundle-games-multiselect-trigger').click();
    const menu = dialog.getByTestId('bundle-games-multiselect-menu');
    await menu.locator('label', { hasText: '#1 漫威傳奇再起' }).getByRole('checkbox').check();
    await menu.locator('label', { hasText: '#2 七翻天 天罰降臨' }).getByRole('checkbox').check();
    await dialog.getByTestId('create-bundle-confirm-btn').click();
    await expect(dialog).toBeHidden();

    // 3. 建立第二個空清單「策略精華」（0 款）
    await page.getByTestId('create-bundle-btn').click();
    dialog = page.getByRole('dialog');
    await dialog.getByTestId('create-bundle-name-input').fill('策略精華');
    await dialog.getByTestId('create-bundle-confirm-btn').click();
    await expect(dialog).toBeHidden();

    // 4. 在「所有桌遊」將 #1 漫威傳奇再起改為 90%（10260）並確認，再點擊「添加至二手組合」
    await marvelRow.getByTestId('discount-input').fill('90');
    await expect(marvelRow.getByTestId('second-hand-price-input')).toHaveValue('10260');
    await marvelRow.getByTestId('confirm-pricing-btn').click();

    await marvelRow.getByTestId('add-to-bundle-btn').click();
    dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const partyCheckbox = dialog
      .locator('label', { hasText: '派對精選' })
      .getByTestId('assign-bundle-checkbox');
    const strategyCheckbox = dialog
      .locator('label', { hasText: '策略精華' })
      .getByTestId('assign-bundle-checkbox');

    // 已加入之「派對精選」自動勾選，未加入之「策略精華」未勾選
    await expect(partyCheckbox).toBeChecked();
    await expect(strategyCheckbox).not.toBeChecked();

    // 新勾選「策略精華」（維持勾選「派對精選」）並確認
    await strategyCheckbox.check();
    await dialog.getByTestId('assign-bundle-confirm-btn').click();
    await expect(dialog).toBeHidden();

    // 5. 將 #3 築夢頌 對決（60% / 870）添加至「派對精選」
    await dorfromantikRow.getByTestId('add-to-bundle-btn').click();
    dialog = page.getByRole('dialog');
    await dialog
      .locator('label', { hasText: '派對精選' })
      .getByTestId('assign-bundle-checkbox')
      .check();
    await dialog.getByTestId('assign-bundle-confirm-btn').click();
    await expect(dialog).toBeHidden();

    // 6. 切換「二手清單切換」至「派對精選」並驗證統計與售價連動
    const switcher = page.getByTestId('bundle-switcher');
    const partyValue = await switcher
      .locator('option', { hasText: '派對精選' })
      .getAttribute('value');
    expect(partyValue).toBeTruthy();
    if (partyValue) {
      await switcher.selectOption(partyValue);
    }

    await expect(page.getByTestId('bundle-summary-name')).toHaveText('派對精選');
    await expect(page.getByTestId('bundle-summary-count')).toHaveText('3 款');
    await expect(page.getByTestId('second-hand-game-row')).toHaveCount(3);

    // 驗證「派對精選」內的 #1 保留原本 70% / 7980（未被「所有桌遊」後來的 90% 覆蓋）
    await expect(marvelRow.getByTestId('discount-input')).toHaveValue('70');
    await expect(marvelRow.getByTestId('second-hand-price-input')).toHaveValue('7980');
    await expect(flipRow.getByTestId('discount-input')).toHaveValue('80');
    await expect(flipRow.getByTestId('second-hand-price-input')).toHaveValue('440');
    await expect(dorfromantikRow.getByTestId('discount-input')).toHaveValue('60');
    await expect(dorfromantikRow.getByTestId('second-hand-price-input')).toHaveValue('870');

    // 建議售價 = 7980 + 440 + 870 = 9290，售價自動帶入 9290
    await expect(page.getByTestId('bundle-suggested-price')).toHaveText('NT$9,290');
    const sellingPriceInput = page.getByTestId('bundle-selling-price-input');
    await expect(sellingPriceInput).toHaveValue('9290');

    // 未自訂售價前調整 #2 為 50%（275）並確認：建議售價與售價同步變為 9125
    await flipRow.getByTestId('discount-input').fill('50');
    await expect(flipRow.getByTestId('second-hand-price-input')).toHaveValue('275');
    await flipRow.getByTestId('confirm-pricing-btn').click();
    await expect(page.getByTestId('bundle-suggested-price')).toHaveText('NT$9,125');
    await expect(sellingPriceInput).toHaveValue('9125');

    // 手動覆寫組合售價為 8800 後，再調整 #3 二手價為 1000 並確認：建議售價更新為 9255，售價保持 8800 不被覆寫
    await sellingPriceInput.fill('8800');
    await dorfromantikRow.getByTestId('second-hand-price-input').fill('1000');
    await dorfromantikRow.getByTestId('confirm-pricing-btn').click();
    await expect(page.getByTestId('bundle-suggested-price')).toHaveText('NT$9,255');
    await expect(sellingPriceInput).toHaveValue('8800');

    // 7. 切換至「策略精華」驗證僅有 #1（90% / 10260）且互不影響
    const strategyValue = await switcher
      .locator('option', { hasText: '策略精華' })
      .getAttribute('value');
    expect(strategyValue).toBeTruthy();
    if (strategyValue) {
      await switcher.selectOption(strategyValue);
    }
    await expect(page.getByTestId('bundle-summary-name')).toHaveText('策略精華');
    await expect(page.getByTestId('bundle-summary-count')).toHaveText('1 款');
    await expect(marvelRow.getByTestId('discount-input')).toHaveValue('90');
    await expect(marvelRow.getByTestId('second-hand-price-input')).toHaveValue('10260');
    await expect(page.getByTestId('bundle-suggested-price')).toHaveText('NT$10,260');

    // 切回「派對精選」後重新整理頁面（reload），驗證 localStorage 完整保留所有清單與獨立配置
    if (partyValue) {
      await switcher.selectOption(partyValue);
    }
    await page.reload();
    await waitForRouteLoaderHidden(page);

    if (partyValue) {
      await expect(page.getByTestId('bundle-switcher')).toHaveValue(partyValue);
    }
    await expect(page.getByTestId('bundle-summary-name')).toHaveText('派對精選');
    await expect(page.getByTestId('bundle-summary-count')).toHaveText('3 款');
    await expect(page.getByTestId('bundle-suggested-price')).toHaveText('NT$9,255');
    await expect(page.getByTestId('bundle-selling-price-input')).toHaveValue('8800');
    await expect(marvelRow.getByTestId('discount-input')).toHaveValue('70');
    await expect(marvelRow.getByTestId('second-hand-price-input')).toHaveValue('7980');
    await expect(flipRow.getByTestId('discount-input')).toHaveValue('50');
    await expect(flipRow.getByTestId('second-hand-price-input')).toHaveValue('275');
    await expect(dorfromantikRow.getByTestId('second-hand-price-input')).toHaveValue('1000');

    // 切回「所有桌遊」亦保持各自的獨立設定（#1 為 90% / 10260，#2 為 80% / 440）
    await page.getByTestId('bundle-switcher').selectOption('__all__');
    await expect(page.getByTestId('second-hand-game-row')).toHaveCount(55);
    await expect(marvelRow.getByTestId('discount-input')).toHaveValue('90');
    await expect(marvelRow.getByTestId('second-hand-price-input')).toHaveValue('10260');
    await expect(flipRow.getByTestId('discount-input')).toHaveValue('80');
    await expect(flipRow.getByTestId('second-hand-price-input')).toHaveValue('440');
  });

  test('R1 二手開價計算機長頁面點擊 Go to Top 直接回到頁面最頂端（scrollY === 0）', async ({
    page,
  }) => {
    await page.goto('/#/second-hand');
    await waitForRouteLoaderHidden(page);

    const backToTop = page.getByTestId('back-to-top-btn');
    const topNav = page.getByTestId('site-top-nav');
    await expect(backToTop).toBeHidden();

    await page.evaluate(() => window.scrollTo({ top: 2200, behavior: 'instant' }));
    await expect(topNav).toHaveAttribute('data-nav-visible', 'false');
    await page.evaluate(() => window.scrollTo({ top: 1800, behavior: 'instant' }));
    await expect(backToTop).toBeVisible();

    await backToTop.click();
    await expect
      .poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 1500 })
      .toBe(0);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(0);
    await expect(backToTop).toBeHidden();
    await expect(topNav).toHaveAttribute('data-nav-visible', 'true');
  });

  test('二手清單 JSON 匯出與匯入：可匯出顯示中清單，同名匯入自動加上 - yyyy-MM-dd HH:mm:ss 並持久化', async ({
    page,
  }) => {
    await page.goto('/#/second-hand');
    await waitForRouteLoaderHidden(page);

    // 1. 建立「派對精選」並設定獨立折扣與手動售價
    await page.getByTestId('create-bundle-btn').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByTestId('create-bundle-name-input').fill('派對精選');
    await dialog.getByTestId('bundle-games-multiselect-trigger').click();
    const menu = dialog.getByTestId('bundle-games-multiselect-menu');
    await menu.locator('label', { hasText: '#1 漫威傳奇再起' }).getByRole('checkbox').check();
    await menu.locator('label', { hasText: '#2 七翻天 天罰降臨' }).getByRole('checkbox').check();
    await dialog.getByTestId('create-bundle-confirm-btn').click();
    await expect(dialog).toBeHidden();

    const switcher = page.getByTestId('bundle-switcher');
    const partyValue = await switcher
      .locator('option', { hasText: '派對精選' })
      .getAttribute('value');
    expect(partyValue).toBeTruthy();
    if (partyValue) {
      await switcher.selectOption(partyValue);
    }

    const marvelRow = page.locator('[data-testid="second-hand-game-row"][data-game-id="285774"]');
    await marvelRow.getByTestId('discount-input').fill('75');
    await marvelRow.getByTestId('confirm-pricing-btn').click();
    await page.getByTestId('bundle-selling-price-input').fill('6200');

    // 2. 點擊「匯出 JSON」攔截下載並驗證內容與目前顯示清單完全一致
    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('export-bundle-btn').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('派對精選');
    expect(download.suggestedFilename().endsWith('.json')).toBe(true);

    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();

    // 3. 重新匯入同一份同名 JSON 檔案：名稱應自動附加 - yyyy-MM-dd HH:mm:ss 並自動切換顯示
    const fileInput = page.getByTestId('import-bundle-file-input');
    if (downloadPath) {
      await fileInput.setInputFiles(downloadPath);
    }

    await expect(page.getByTestId('second-hand-io-feedback')).toContainText('偵測到同名清單');
    const importedName = await page.getByTestId('bundle-summary-name').innerText();
    expect(importedName).toMatch(/^派對精選 - \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    await expect(page.getByTestId('bundle-summary-count')).toHaveText('2 款');
    await expect(page.getByTestId('bundle-selling-price-input')).toHaveValue('6200');
    await expect(marvelRow.getByTestId('discount-input')).toHaveValue('75');

    // 4. 匯入不同名稱 JSON 應保留原名，且重新整理頁面後仍完整保留
    const customPayload = JSON.stringify({
      version: 1,
      type: 'second-hand-list',
      exportedAt: '2026-12-30T03:00:00.000Z',
      name: '雙人對決精選',
      items: [{ gameId: 395364, discountPercent: 70, secondHandPrice: 1015 }],
      suggestedPrice: 1015,
      sellingPrice: 1000,
      isSellingPriceCustom: true,
    });
    await fileInput.setInputFiles({
      name: 'duel-list.json',
      mimeType: 'application/json',
      buffer: Buffer.from(customPayload, 'utf-8'),
    });

    await expect(page.getByTestId('bundle-summary-name')).toHaveText('雙人對決精選');
    await expect(page.getByTestId('bundle-summary-count')).toHaveText('1 款');
    await expect(page.getByTestId('bundle-selling-price-input')).toHaveValue('1000');

    // 5. 匯入損毀 JSON 應顯示錯誤提示且不破壞現有清單
    await fileInput.setInputFiles({
      name: 'broken.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{bad json', 'utf-8'),
    });
    await expect(page.getByTestId('second-hand-io-feedback')).toContainText('JSON 格式無效');
    await expect(page.getByTestId('bundle-summary-name')).toHaveText('雙人對決精選');

    // 6. 重新整理頁面確認所有匯入清單皆已持久化於 localStorage
    await page.reload();
    await waitForRouteLoaderHidden(page);
    const optionsAfterReload = await page
      .getByTestId('bundle-switcher')
      .locator('option')
      .allTextContents();
    expect(optionsAfterReload).toContain('派對精選');
    expect(optionsAfterReload).toContain(importedName);
    expect(optionsAfterReload).toContain('雙人對決精選');
  });
});
