import { expect, test } from '@playwright/test';

test.describe('桌遊收藏總覽關鍵互動路徑（E2E）', () => {
  test('載入首頁 55 款桌遊、搜尋篩選、切換檢視與開啟玩法指南彈窗', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Howard 的桌遊收藏總覽' })).toBeVisible();
    await expect(page.locator('#gameTotal')).toHaveText('55');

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

  test('路由切換至繁中玩法指南索引與統計儀表板', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('link', { name: '繁中玩法指南' }).click();
    await expect(page).toHaveURL(/#\/guides/);
    await expect(page.getByText('繁中玩法指南索引（共 55 款）')).toBeVisible();

    await page.getByRole('link', { name: '統計儀表板' }).click();
    await expect(page).toHaveURL(/#\/stats/);
    await expect(page.getByText('BGG 評分區間分布')).toBeVisible();
    await expect(page.getByText('NT$96,069')).toBeVisible();
  });
});
