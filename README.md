# 桌遊圖書館（Board Game Collection）

以 **Vue 3 + TypeScript + Tailwind CSS v4 + GSAP 3** 打造的「桌遊圖書館」靜態單頁應用（SPA），將個人桌遊收藏、BoardGameGeek（BGG）統計指標、發售／購入價格明細、本機個人收藏清單與原創繁體中文玩法指南整合於生命樹主題（深邃古森翡翠綠 × 暖金樹脈）的典藏介面。

- **線上網址（GitHub Pages）**：[https://kang056.github.io/board-game-collection/](https://kang056.github.io/board-game-collection/)
- **收錄範圍（共 55 款主遊戲／獨立系列）**：完整收錄 55 款桌遊與對應 BGG 條目、**55 張本地靜態封面圖檔**（`public/img/covers/bgg-{id}.jpg`），並將 5 個同系列擴充／戰役大擴／英雄包合輯（如《漫威傳奇再起》7 項、《詭鎮奇談 2026 版》6 項、《王國興亡錄》5 項等）整合於對應主遊戲卡片明細與價格加總（發售價合計 **NT\$96,069**、購入價合計 **NT\$85,211**）。
- **視覺與系統一致性**：
  - 依 [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md) 建立 **生命樹圖書館（深邃古森翡翠綠 × 暖金樹脈）** 設計系統：集中管理於 `src/styles/tokens.css`（`@theme` 語義色彩、版心、圓角與層級公共 CSS 變數）與 `src/styles/components.css`（`.ds-*` 公共語義元件樣式），所有字型（`@fontsource/noto-serif-tc`）、套件、樣式與圖片 100% 本地離線打包（零外部 CDN 引用），所有 SVG 與互動特效皆改由公共 CSS 變數驅動。
  - **高效能動態高度虛擬捲軸與 GPU 渲染優化**：桌遊卡片列表實作零依賴視窗虛擬捲軸（`src/utils/virtualWindow.ts`、`src/composables/useVirtualList.ts`、`src/components/collection/VirtualGameList.vue`），搭配 `ResizeObserver` 即時量測動態卡片高度、`requestAnimationFrame` 捲動合併節流、`decoding="async"` 非同步解碼圖片與 `beforeprint` 自動展開列印保護，在維持 100% 原特效與原解析度下大幅縮減 DOM 節點量。
  - 導入 **GSAP 3 + ScrollTrigger** 動效系統：首頁打造 **100vh × 100vw 滿版 10 層「生命樹桌遊圖書館」獨立視差主視覺舞台**（遠景古森生命樹環形藏書聖殿、翡翠樹冠與暖金聖光光柱、右側盤旋金脈樹幹書閣、古森翡翠光霧、樹根托起之雕花桌遊長桌、懸浮翡翠琥珀多面骰與生命樹沙漏、生命樹燙金卡牌與木質米寶、垂掛古森精靈提燈與金脈樹葉、六角年輪星盤與四角藤葉框景、最前景微距光孢與滑鼠即時提燈聚光），隨滑鼠上下左右平滑立體位移與微幅縮放；全站所有 HTML 卡片隨畫面捲動從 **8 種四面八方軌跡立體插入**，卡片內標題、價格與內文同步 **從上方優雅插入並淡入**；頂部頁籤導覽列、右上角漢堡抽屜選單與篩選功能列皆採 **往下捲動自動隱藏、往上捲動固定出現** 互動設計，並整合點擊光環波紋、2 秒頁籤 Loading 特效與彈窗／抽屜背景捲動與操作鎖定（`inert` + 重入鎖定）、全站附捲動進度環之 Go Top 回到頂部按鈕（全面尊重 `prefers-reduced-motion: reduce`）與獨立列印樣式（`src/styles/print.css`）。

---

## 四大核心頁面與操作邏輯

1. **收藏總覽（`#/`）**：
   - **吸頂多維篩選與 URL Query 雙向同步**：支援跨欄位關鍵字即時檢索（中英名稱、類型、機制、分類、設計師、出版社與擴充內容）、遊戲類型下拉選單、遊玩人數（1–13 人）、重量複雜度區間（`<2` / `2–3` / `≥3`）、6 種排序規則（預設「年份新至舊」，並支援原清單順序、評分高至低、總排名優先、重量高至低、最長時間短至長）與一鍵重設；所有篩選條件即時同步至網址參數（`?q=...&type=...&players=...&weight=...&sort=...&view=...&guide=...`）。
   - **雙檢視模式與即時收藏**：支援「卡片檢視（`cards`）」與「21 欄總覽表檢視（`table`）」即時切換；每款桌遊皆提供「收藏」按鈕並自動同步至瀏覽器 `localStorage`。卡片包含六角形評分徽章、BGG 總排名與子類排名、發售／購入價對比、擴充明細表、人數／時間／年齡／重量四宮格、類型與機制標籤，以及可展開之完整 BGG 分類、設計師、美術與出版社明細。
   - **本機匯出與列印**：支援一鍵匯出目前篩選結果為 **51 欄 UTF-8 BOM CSV**（`Boardgame-Collection-Overview.csv`），以及自動切回卡片檢視的友善列印模式。
2. **收藏清單（`#/favorites`）**：
   - 頂部主導覽列即時顯示已收藏款數徽章；點擊進入獨立「我的收藏清單」頁籤，彙算收藏桌遊的平均 BGG 評分與發售／購入價合計，並支援排序、卡片／總覽表雙檢視切換、匯出 CSV 與一鍵清空收藏清單（自動持久化於瀏覽器本機並支援跨分頁同步）。
3. **繁中玩法指南索引（`#/guides`）**：
   - 集中檢索全部 55 款收藏之原創繁中玩法提要，卡片與無障礙彈窗（`GuideModal`）皆支援直接切換收藏狀態，完整呈現玩法目標、擴充明細、準備遊戲、步驟流程圖、勝利與結算方向、版次易錯提醒及 BGG 說明書檔案區入口。
4. **收藏統計儀表板（`#/stats`）**：
   - 即時彙算發售價與購入價總計差額、全收藏平均 BGG 評分與平均重量、BGG 評分區間分布、重量複雜度分布、熱門遊戲類型 Top 10 長條圖，以及收藏最高評分 Top 8 與最重策略 Top 8 榜單。

---

## 技術架構與確定性工程護欄

本專案遵循 [`AGENTS.md`](./AGENTS.md) 四層 AI 工程護欄原則（**用確定性工具約束機率性產出**），不引入額外 UI 框架或狀態管理套件，並由 CI 強制攔截違規：

| 類別           | 套件／環境                                            | 版本                 | 用途說明                                                                                |
| :------------- | :---------------------------------------------------- | :------------------- | :-------------------------------------------------------------------------------------- |
| 前端框架       | `vue`                                                 | `^3.5.47`            | Vue 3 Composition API（`<script setup lang="ts">`）                                     |
| 官方路由       | `vue-router`                                          | `^4.6.5`             | `createWebHashHistory()` 三大頁面懶載入與 Query 同步                                    |
| 樣式系統       | `tailwindcss` / `@tailwindcss/vite`                   | `^4.1.4`             | Tailwind CSS v4 與 `@theme` 語義 Design Tokens                                          |
| 動效與字型     | `gsap` / `@fontsource/noto-serif-tc`                  | `^3.15.1` / `^5.3.2` | 無障礙進場動效與離線繁中襯線字型                                                        |
| 建置工具       | `vite` / `@vitejs/plugin-vue`                         | `^8.4.3` / `^6.1.1`  | 開發伺服器、獨立分包建置與 GitHub Pages 子路徑支援                                      |
| 型別護欄       | `typescript` / `vue-tsc`                              | `^5.9.3` / `^3.4.1`  | `strict`、`noUncheckedIndexedAccess`、`exactOptionalPropertyTypes`                      |
| 靜態分析與邊界 | `eslint` / `prettier` / `dependency-cruiser` / `knip` | Latest               | 禁 `any` / `@ts-ignore` / `!` / `eslint-disable` / `v-html`、強制五層單向依賴與死碼偵測 |
| 行為測試       | `vitest` / `@playwright/test`                         | `^5.1.2` / `^1.66.0` | 資料完整性／篩選／CSV 單元測試與關鍵互動路徑 E2E 測試                                   |
| 執行環境       | Node.js                                               | `24`                 | 本機開發與 GitHub Actions CI/CD 環境                                                    |

---

## 專案目錄結構（嚴格單向五層架構）

```text
board-game-collection/
├── .github/
│   ├── workflows/ci-deploy.yml       # 漏斗式確定性 CI 與 GitHub Pages 自動部署
│   └── PULL_REQUEST_TEMPLATE.md      # PR 粒度（≤ 400 行）與人類驗證說明模板
├── docs/
│   ├── DESIGN_SYSTEM.md              # 系統一致性設計規範與共用元件契約
│   └── adr/                          # 輕量級架構決策紀錄（ADR-001 ~ ADR-003）
├── public/img/covers/                # 55 張本地靜態桌遊代表封面圖（bgg-{id}.jpg）
├── scripts/
│   └── sync-bgg.mjs                  # BGG 官方資料非破壞性同步腳本（支援 BGG_API_TOKEN）
├── src/
│   ├── types/game.ts                 # Layer 0：零依賴純 TypeScript 型別契約
│   ├── data/                         # Layer 1：唯讀結構化資料庫（games.json / games.ts）
│   ├── utils/                        # Layer 1：純函式引擎（formatters / collectionFilter / collectionStats / csvExporter）
│   ├── composables/                  # Layer 2：響應式狀態與動效（useCollectionFilter / useMotion）
│   ├── components/                   # Layer 3：ui/（零業務依賴基礎元件）與 layout/、collection/、stats/ 領域元件
│   ├── views/                        # Layer 4：三大頁面容器（CollectionView / GuidesView / StatsView）
│   ├── router/index.ts               # Layer 5：Vue Router Hash 路由設定
│   ├── styles/                       # tokens.css（Tailwind v4 @theme）與 print.css（列印專用樣式）
│   ├── App.vue                       # 全站外殼（SiteHeader、RouterView、SiteFooter）
│   └── main.ts                       # 應用進入點
├── tests/
│   ├── unit/                         # Vitest：data-integrity / collection-filter / csv-and-stats（11 項）
│   └── e2e/                          # Playwright：核心搜尋、切換檢視、彈窗與路由 E2E 測試
├── AGENTS.md                         # AI 開發規範與四層工程護欄總綱
├── .dependency-cruiser.cjs           # 五層架構邊界強制驗證規則
├── eslint.config.js                  # ESLint 9 零容忍靜態規則
├── knip.json                         # 未使用程式碼與套件偵測設定
└── package.json
```

---

## 本地開發、護欄檢查與 BGG 資料同步指令

```bash
# 安裝相依套件
npm install

# 啟動本地 Vite 開發伺服器
npm run dev

# 執行完整確定性靜態護欄（typecheck + lint + format:check + check:arch + check:deadcode）
npm run check:all

# 自動格式化程式碼與排序 Tailwind class
npm run format

# 執行 Vitest 資料完整性與核心行為單元測試
npm run test:unit

# 建置正式靜態產物（輸出至 dist/）
npm run build

# 本機預覽正式建置產物
npm run preview

# 執行 Playwright 瀏覽器端到端測試
npm run test:e2e

# 同步 BGG 官方統計資料（需提供 BGG 官方核發之 Bearer Token）
$env:BGG_API_TOKEN="your_token_here"; npm run sync:bgg
```

> **BGG 同步說明**：BoardGameGeek XML API2 目前需要有效的 `BGG_API_TOKEN`（Bearer Token）方能授權存取。若未設定 Token 或遠端拒絕連線，`scripts/sync-bgg.mjs` 會自動安全中止並完整保留現有已核實的 55 款資料與封面圖；預設僅在本地缺少圖片時補下載，若需強制覆蓋封面圖可附加 `-- --force-images`。

---

## GitHub Pages 自動部署

專案於 [`.github/workflows/ci-deploy.yml`](./.github/workflows/ci-deploy.yml) 設定自動化 CI/CD 流程：推送至 `main` 分支或建立 Pull Request 時，於 Node.js 24 依序執行 `npm ci` → `npm run check:all` → `npm run test:unit` → `npm run build`；全部通過後，推送至 `main` 之提交會自動部署至 `https://kang056.github.io/board-game-collection/`。
