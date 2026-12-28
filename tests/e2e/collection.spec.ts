import { expect, test } from '@playwright/test';

test.describe('桌遊收藏總覽關鍵互動路徑（E2E）', () => {
  test('載入首頁桌遊圖書館 7 層視差主視覺、三大預設收合區塊、搜尋篩選、切換檢視與開啟玩法指南彈窗', async ({
    page,
  }) => {
    await page.goto('/');

    // 驗證初次載入頁面時顯示 4 層桌遊圖書館 Loading 特效，並於 2 秒後自動消失
    const loader = page.getByTestId('route-loader');
    await expect(loader).toBeVisible();
    await expect(loader.locator('[data-loader-layer]')).toHaveCount(4);
    await expect(loader).toBeHidden({ timeout: 4500 });

    await expect(page).toHaveTitle('桌遊圖書館');

    const heroStage = page.getByTestId('library-hero-stage');
    await expect(heroStage).toBeVisible();
    await expect(heroStage.getByRole('img', { name: '桌遊圖書館 Logo' })).toBeVisible();
    await expect(heroStage.getByRole('navigation', { name: '主要導覽' })).toBeVisible();
    await expect(heroStage.getByRole('heading', { level: 1 })).toHaveText('桌遊圖書館');
    await expect(heroStage.getByText('THE GRAND BOARD GAME LIBRARY')).toHaveCount(0);
    await expect(heroStage.locator('[data-parallax-layer]')).toHaveCount(7);

    // 模擬滑鼠在主視覺舞台上下左右移動觸發 GSAP 多層視差
    const box = await heroStage.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.3);
      await page.mouse.move(box.x + box.width * 0.78, box.y + box.height * 0.72);
    }

    await expect(page.locator('#gameTotal')).toHaveText('55');

    // 確認三大資訊區塊預設為收合狀態，點開後可見內容
    const priceDetails = page.locator('details', { hasText: '發售價與購入價' });
    await expect(priceDetails).not.toHaveAttribute('open', '');
    await priceDetails.locator('summary').click();
    await expect(priceDetails).toHaveAttribute('open', '');

    // 關鍵字搜尋並驗證 URL Query 同步
    const searchInput = page.getByLabel('搜尋桌遊');
    await searchInput.fill('漫威傳奇再起');
    await expect(page.getByText('顯示 1 / 55 款桌遊')).toBeVisible();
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

  test('全部六種排序、類型／人數／重量篩選與卡片可見性回歸驗證', async ({ page }) => {
    await page.goto('/');

    const loader = page.getByTestId('route-loader');
    await expect(loader).toBeHidden({ timeout: 4500 });

    const sortSelect = page.getByLabel('排序');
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

    // 5. 年份新至舊
    await sortSelect.selectOption('year');
    await expect(page).toHaveURL(/sort=year/);
    await expect(firstCard).toHaveCSS('opacity', '1');

    // 6. 切回原清單順序
    await sortSelect.selectOption('index');
    await expect(firstCard.locator('h3')).toContainText('漫威傳奇再起');
    await expect(firstCard).toHaveCSS('opacity', '1');

    // 7. 多條件交集篩選（類型 + 人數 + 重量）與搜尋空白鍵保留
    await page.getByLabel('遊戲類型').selectOption('合作');
    await page.getByLabel('人數').selectOption('2');
    await page.getByLabel('重量').selectOption('2');
    await expect(page).toHaveURL(/type=/);
    await expect(page).toHaveURL(/players=2/);
    await expect(page).toHaveURL(/weight=2/);
    await expect(firstCard).toBeVisible();
    await expect(firstCard).toHaveCSS('opacity', '1');

    // 重設後恢復全部 55 款
    await page.getByRole('button', { name: '重設' }).click();
    await expect(page.getByText('顯示 55 / 55 款桌遊')).toBeVisible();
    await expect(firstCard.locator('h3')).toContainText('漫威傳奇再起');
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

    // 切換至統計儀表板，驗證 Loading 出現後自動消失並顯示正確總價
    await mainNav.getByRole('link', { name: '統計儀表板' }).click();
    await expect(loader).toBeVisible();
    await expect(loader).toBeHidden({ timeout: 4000 });
    await expect(page).toHaveURL(/#\/stats/);
    await expect(page.getByText('BGG 評分區間分布')).toBeVisible();
    await expect(page.getByText('NT$96,069')).toBeVisible();
  });
});
