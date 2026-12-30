import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BOARD_GAMES } from '@/data/games';
import { computeCollectionSummary } from '@/utils/collectionStats';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

describe('桌遊收藏資料完整性契約（data-integrity）', () => {
  it('收錄完整收藏清單且每款皆有唯一正整數 BGG ID 與連續索引', () => {
    expect(BOARD_GAMES.length).toBeGreaterThanOrEqual(55);
    const idSet = new Set<number>();
    const indexSet = new Set<number>();

    for (const game of BOARD_GAMES) {
      expect(game.id).toBeGreaterThan(0);
      expect(idSet.has(game.id)).toBe(false);
      idSet.add(game.id);

      expect(game.index).toBeGreaterThan(0);
      expect(indexSet.has(game.index)).toBe(false);
      indexSet.add(game.index);

      expect(game.cn.trim().length).toBeGreaterThan(0);
      expect(game.en.trim().length).toBeGreaterThan(0);
      expect(game.minplayers).toBeLessThanOrEqual(game.maxplayers);
      expect(game.mintime).toBeLessThanOrEqual(game.maxtime);
    }
  });

  it('每款桌遊皆對應真實存在且非空的本地靜態封面圖檔', () => {
    for (const game of BOARD_GAMES) {
      expect(game.image.startsWith('img/covers/')).toBe(true);
      const absPath = path.join(PUBLIC_DIR, game.image);
      expect(fs.existsSync(absPath), `缺少封面圖：${game.image}`).toBe(true);
      const stat = fs.statSync(absPath);
      expect(stat.size, `封面圖為空檔：${game.image}`).toBeGreaterThan(0);
    }
  });

  it('每款桌遊皆具備完整原創繁中玩法指南與規則入口', () => {
    for (const game of BOARD_GAMES) {
      expect(game.rulesFilesURL.startsWith('http')).toBe(true);
      expect(game.guide.setup.trim().length).toBeGreaterThan(0);
      expect(game.guide.goal.trim().length).toBeGreaterThan(0);
      expect(game.guide.edition.trim().length).toBeGreaterThan(0);
      expect(game.guide.flow.length).toBeGreaterThan(0);
    }
  });

  it('發售價與購入價合計與基線一致且合輯明細結構完整', () => {
    const summary = computeCollectionSummary(BOARD_GAMES);
    expect(summary.totalGames).toBe(55);
    expect(summary.totalBggEntries).toBe(55);
    expect(summary.totalReleasePriceTWD).toBe(99369);
    expect(summary.totalPurchasePriceTWD).toBe(87685);
    expect(summary.bundledGameCount).toBe(5);

    const marvel = BOARD_GAMES.find((game) => game.id === 285774);
    expect(marvel?.releasePriceTWD).toBe(11400);
    expect(marvel?.purchasePriceTWD).toBe(9146);
    expect(marvel?.bundleParts?.length).toBe(9);
    expect(marvel?.bundleParts?.slice(0, 4).map((p) => p.name)).toEqual([
      '漫威傳奇再起（核心主遊戲）',
      '變種創世紀',
      '進化次世代',
      '天啟紀元',
    ]);

    const waterdeep = BOARD_GAMES.find((game) => game.id === 110327);
    expect(waterdeep?.cn).toBe('深水城領主');
    expect(waterdeep?.en).toBe('Lords of Waterdeep');
    expect(waterdeep?.bundleParts?.length).toBeGreaterThanOrEqual(2);
  });

  it('生命樹主視覺多圖層本地靜態圖檔皆真實存在且非空', () => {
    const heroAssets = [
      'img/hero/tol-layer-01-sanctuary.jpg',
      'img/hero/tol-layer-03-bookshelves.jpg',
      'img/hero/tol-layer-05-table.jpg',
      'img/hero/tol-layer-06-dice.jpg',
      'img/hero/tol-layer-07-cards.jpg',
    ];
    for (const asset of heroAssets) {
      const absPath = path.join(PUBLIC_DIR, asset);
      expect(fs.existsSync(absPath), `缺少主視覺圖檔：${asset}`).toBe(true);
      expect(fs.statSync(absPath).size, `主視覺圖檔為空：${asset}`).toBeGreaterThan(0);
    }
  });

  it('全站字型、樣式、腳本與圖片皆本地離線引用，不含任何外部 CDN 資源', () => {
    const projectRoot = process.cwd();
    const indexHtml = fs.readFileSync(path.join(projectRoot, 'index.html'), 'utf-8');
    expect(indexHtml).not.toMatch(/https?:\/\//i);

    const stylesDir = path.join(projectRoot, 'src/styles');
    for (const file of fs.readdirSync(stylesDir)) {
      const content = fs.readFileSync(path.join(stylesDir, file), 'utf-8');
      expect(content, `樣式檔 ${file} 不得引用外部資源`).not.toMatch(/https?:\/\//i);
    }

    // 確認所有桌遊封面路徑均指向本地 img/covers/，而非遠端圖床
    for (const game of BOARD_GAMES) {
      expect(game.image).not.toMatch(/^https?:\/\//i);
    }

    // 確認生命樹 Favicon 檔案存在且 index.html 正確指向生命樹 Logo
    expect(indexHtml).toContain('favicon-tree.svg');
    const faviconTree = fs.readFileSync(path.join(PUBLIC_DIR, 'favicon-tree.svg'), 'utf-8');
    const faviconLegacy = fs.readFileSync(path.join(PUBLIC_DIR, 'favicon.svg'), 'utf-8');
    expect(faviconTree).toContain('tol-gold-trunk');
    expect(faviconTree).toBe(faviconLegacy);
  });
});
