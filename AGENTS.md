# AGENTS.md — 桌遊收藏總覽（Board Game Collection）AI 開發規範

> **核心管理原則**：用「確定性的工具（Deterministic Tools）」去約束「機率性的產出（Probabilistic Outputs）」。  
> 所有 AI Coding Agent 在修改本專案任何程式碼之前，**必須先完整閱讀本文件與 [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md)**，並嚴格遵守所有紅線與契約。

---

## 一、事前約束（Context Guardrails）

### 1.1 專案技術棧與定位

本專案為「Howard 的桌遊收藏總覽」靜態單頁應用（SPA），採用以下唯一核准之技術棧：

- **前端框架**：Vue 3（`<script setup lang="ts">`，全面使用 Composition API）
- **路由系統**：Vue Router 4（`createWebHashHistory()`，支援 `#/`、`#/guides`、`#/stats` 與 URL Query 雙向同步）
- **樣式系統**：Tailwind CSS v4（以 `@theme` Design Tokens 驅動，詳見 [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md)）
- **動效引擎**：GSAP 3（須全面尊重 `prefers-reduced-motion: reduce`）
- **字型與離線資產**：`@fontsource/noto-serif-tc` 與本地靜態圖檔 `public/img/covers/`（禁止依賴外部 CDN 載入關鍵字型或未授權外連圖檔）
- **建置與測試**：Vite 8、TypeScript 5.9、Vitest 5、Playwright

### 1.2 嚴格禁止事項（Anti-Patterns）

以下行為屬於**不可逾越的紅線**，CI 階段將自動阻斷，AI 嚴禁嘗試規避：

1. **禁止型別逃生門**：全面禁止 `any`、`@ts-ignore`、`@ts-expect-error`、`@ts-nocheck`、`eslint-disable`、非空斷言運算子 `!`（`@typescript-eslint/no-non-null-assertion`）與非必要之 `as` 型別斷言（僅允許 `as const` 與經型別守衛無法推導時的最小範圍窄化；全面禁止 `as unknown as T`）。若合法第三方套件出現 `.d.ts` 缺陷，統一於 `src/types/shims-*.d.ts` 補齊模組宣告（Module Augmentation），嚴禁在業務碼貼註解繞過。
2. **禁止私自引入新套件**：未經人類開發者明確核准，不得於 `package.json` 新增任何 UI 框架（如 Element Plus、Vuetify、Naive UI）、狀態管理庫（如 Pinia）或工具庫（如 Lodash、Axios）。
3. **禁止寫死 Magic Values 與未登錄色票**：樣式層禁止在元件中散落任意色碼（如 `bg-[#123456]`）、Tailwind 預設色票（如 `bg-red-800`、`text-white`）或魔術字級，一律使用 [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md) 定義的語義 Token；若現有 Token 不敷使用，須先於 `src/styles/tokens.css` 與 `docs/DESIGN_SYSTEM.md` 同步新增後再使用。
4. **禁止跨層或反向依賴**：禁止 `components/` 直接匯入 `data/` 或操作 `window.location` / `localStorage`；禁止 `utils/` 匯入 Vue 響應式 API 或瀏覽器 DOM（除明確隔離的匯出工具如 `csvExporter.ts` 外）。
5. **禁止使用過時或不安全語法**：全面禁止 Vue 2 Options API、`<script>` 非 setup 寫法、全域 Event Bus、以及 `v-html`（所有文字一律透過 Vue 模板雙括號自動跳脫渲染）。
6. **禁止破壞既有資料與商業邏輯**：禁止覆蓋使用者已核實的發售價／購入價／版次備註；禁止修改 BGG 同步腳本以外的資料來源結構。
7. **禁止無意義的 Mock 單元測試**：禁止把受測邏輯全部 Mock 掉以換取「永遠通過」的假測試。

### 1.3 規格驅動（Spec-First）與契約先行（Contract-First）

- 新增或重構功能前，必須先確認或更新 `src/types/` 中的 TypeScript 型別契約（`BoardGame`、`BundlePart`、`GameGuide`、`FilterState`、`SortKey` 等）。
- 所有架構性決策皆記錄於 [`docs/adr/`](./docs/adr/)，AI 在重構時**必須先閱讀相關 ADR**，不得擅自把團隊刻意保留的設計改回其他常見寫法。

### 1.4 語言與程式碼風格規約

- 程式碼註解、JSDoc、測試描述（`describe` / `it`）與文件皆使用**繁體中文（zh-TW）**，專有名詞與程式識別符保留英文。
- 命名規範：
  - Vue 元件：PascalCase（如 `GameCard.vue`、`BaseBadge.vue`），基礎共用元件統一加 `Base` 前綴，領域元件依功能命名。
  - Composables：`use` 前綴 camelCase（如 `useCollectionFilter.ts`）。
  - 純函式工具：camelCase（如 `csvExporter.ts`、`collectionStats.ts`）。
  - 型別檔：`src/types/*.ts`，介面與型別採 PascalCase，禁止使用 `I` 前綴（用 `BoardGame` 而非 `IBoardGame`）。

---

## 二、編譯期與靜態分析護欄（Deterministic Static Checks）

本專案透過自動化工具將規範寫死，所有修改皆必須通過以下全部指令（統一整合於 `npm run check:all`）：

| 護欄層級               | 執行指令                 | 工具與規則說明                                                                                                                                                                                  |
| :--------------------- | :----------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **極嚴格型別系統**     | `npm run typecheck`      | `vue-tsc --noEmit`；開啟 `strict: true`、`noUncheckedIndexedAccess: true`、`exactOptionalPropertyTypes: true`、`noImplicitOverride: true`、`noUnusedLocals: true`、`noUnusedParameters: true`。 |
| **Lint 零容忍**        | `npm run lint`           | ESLint 9 Flat Config + `typescript-eslint` + `eslint-plugin-vue`；禁止 `any`、`@ts-ignore`、`eslint-disable`、`console.log`（僅允許 `console.warn` / `console.error`）。                        |
| **格式一致性**         | `npm run format:check`   | Prettier + `prettier-plugin-tailwindcss`（自動排序 Tailwind class）。                                                                                                                           |
| **架構邊界強制檢查**   | `npm run check:arch`     | `dependency-cruiser` 強制執行單向五層依賴方向，違規直接報錯失敗。                                                                                                                               |
| **死碼與套件膨脹偵測** | `npm run check:deadcode` | `knip` 掃描未使用的檔案、匯出符號、型別與未使用的 npm 依賴。                                                                                                                                    |

### 2.1 嚴格單向五層架構邊界（`dependency-cruiser` 強制規則）

```text
Layer 5: src/router/        ──▶ 路由設定（僅依賴 views/）
            │
Layer 4: src/views/         ──▶ 頁面容器（依賴 components/、composables/、utils/、types/）
            │
Layer 3: src/components/    ──▶ ui/（基礎元件）◀── collection/、guides/、stats/、layout/（領域與版面元件）
            │
Layer 2: src/composables/   ──▶ 響應式狀態、URL Query 同步、GSAP 動效（依賴 data/、utils/、types/）
            │
Layer 1: src/utils/ & src/data/ ──▶ utils/（純函式引擎，僅依賴 types/）｜ data/（唯讀結構化資料，僅依賴 types/）
            │
Layer 0: src/types/         ──▶ 零依賴純型別契約
```

**精確依賴允許矩陣**：

- `src/components/ui/`（`BaseButton`、`BaseBadge`、`BaseCard`、`BaseModal`、`BaseEmptyState`）：僅允許依賴 `src/types/` 與 `src/utils/`（如純格式化函式），**嚴禁依賴** `src/data/`、`src/composables/` 或任何領域元件。
- `src/components/{collection,guides,stats,layout}/`：允許依賴 `src/components/ui/`、同層領域元件、`src/utils/`、`src/types/`（以及僅限純 UI 互動的 `src/composables/useMotion` 等動效 composable）；**嚴禁直接依賴 `src/data/`**（資料一律由 `views/` 透過 `composables/` 取得後以 Props 注入）。
- `src/utils/` 與 `src/data/` 彼此隔離：`utils/` 僅接收參數與 `types/`，**不得直接匯入 `data/`**，確保純函式易於測試。
- **嚴禁循環依賴**：任何模組之間禁止出現循環匯入（Circular Dependencies）。

---

## 三、測試策略重塑（Behavior-Driven Testing）

本專案以「驗證行為」為核心，而非驗證內部實作細節：

1. **測試先行與邊界覆蓋（Vitest：`npm run test:unit`）**：
   - **資料完整性契約測試（`tests/unit/data-integrity.spec.ts`）**：動態驗證所有收藏桌遊（目前 55 款）符合 Schema（非空欄位、有效 BGG ID、價格與擴充加總正確、對應靜態封面圖檔實際存在於 `public/img/covers/`）。
   - **核心篩選與排序行為測試（`tests/unit/collection-filter.spec.ts`）**：覆蓋中英文模糊搜尋、多條件交集（類型 + 人數 + 重量區間）、6 種排序規則（含缺值或無有效排名之邊界條件）與重設狀態。
   - **計價與 CSV 匯出契約測試（`tests/unit/csv-and-stats.spec.ts`）**：驗證 UTF-8 BOM、51 欄標頭順序、雙引號跳脫、發售價與購入價合計一致性。
2. **關鍵路徑端到端測試（Playwright：`npm run test:e2e`）**：
   - 覆蓋首頁載入完整收藏資料、搜尋與篩選互動、卡片／總覽表雙檢視切換、URL Query 狀態保留、開啟與關閉繁中玩法指南彈窗、以及 `#/guides` 與 `#/stats` 路由切換。
   - **執行時機**：於本機涉及路由、篩選互動、彈窗或版面變更時必須執行，並於 GitHub Actions 部署前（CD 階段）自動驗證。
3. **回歸測試鐵律**：
   - 每修復一個 Bug，必須於對應測試檔補上一條能重現該 Bug 的自動化測試，防止未來重構時回歸。

---

## 四、Review 流程與 CI/CD 分層

本專案採用漏斗式審查流程：

```text
[開發者 + AI Agent]
   ↓
[第一關：確定性 CI] ── typecheck → lint → format:check → check:arch → check:deadcode → test:unit → build
   ↓ （任一項失敗即自動退件，不浪費人工審查）
[第二關：AI 預審] ──── 檢查 PR 粒度（≤ 400 行邏輯變更）、是否違反 ADR 與 DESIGN_SYSTEM.md
   ↓
[第三關：人類資深審查] ── 僅聚焦架構邊界、商業邏輯正確性、資料一致性與使用者體驗
```

- **小步前進、即時 Commit（Incremental & Atomic Commits）**：
  - 開發與重構過程必須採「小步快跑」策略：每完成一個獨立可驗證的最小功能單元（如：單一設定檔建立、資料層抽出、單一元件或測試群組完成並通過檢查），**立即執行 `git commit`**，嚴禁將大量未提交的跨模組變更累積成單一巨型提交。
  - 每次 Commit 須使用語義化前綴（`feat:`、`fix:`、`refactor:`、`test:`、`docs:`、`chore:`）搭配繁體中文簡明描述，確保隨時可追溯、可單獨回滾（Revert）。
- **PR 粒度限制**：單次邏輯變更 PR 上限 **400 行**（不含自動產生的鎖定檔與資料快照檔），大型重構須拆分為原子提交（Atomic Commits）。
- **人類驗證說明**：所有 PR 必須依 [`.github/PULL_REQUEST_TEMPLATE.md`](./.github/PULL_REQUEST_TEMPLATE.md) 由發起者親自填寫變更目的、影響邊界與實測情境，禁止直接貼上 AI 生成的制式摘要。
- **風險分級**：
  - **高風險區（深度人工審查）**：`src/types/` 契約變更、`src/utils/` 計價與篩選引擎、`scripts/sync-bgg.mjs` 資料同步腳本、`.github/workflows/` CI 護欄設定。
  - **低風險區（輕量審查）**：純視覺微調（須符合 Design Tokens）、文案修正、有完整測試保護的展示子元件。

---

## 五、BGG 資料維護規範

- 所有桌遊資料存放於 `src/data/games.json`（搭配 `src/data/games.ts` 進行唯讀型別匯出），封面圖片統一存放於 `public/img/covers/bgg-{id}.{ext}`。
- 更新 BGG 數據一律透過 `npm run sync:bgg`（`scripts/sync-bgg.mjs`）執行，腳本須遵守以下欄位合併契約：
  - **允許自動更新／補齊的欄位（BGG 官方統計）**：`rating`、`geek`、`weight`、`rated`、`weightvotes`、`comments`、`ranks`、`best`、`recommended`、`playervotes`、`communityage`、`language`、`designer`、`artist`、`publishers`、`bggtypes`、`categories`、`mechanisms`（補齊新增英文機制並保留既有繁中對照）、`bggSnapshotDate`。
  - **嚴禁覆蓋的手動核實欄位（保留清單）**：`index`、`id`、`cn`、`en`、`year`、`minplayers`、`maxplayers`、`mintime`、`maxtime`、`age`、`types`、`intro`、`note`、`releasePriceTWD`、`releasePriceText`、`priceStatus`、`priceNote`、`priceSource`、`purchasePriceTWD`、`purchaseProvided`、`purchasePriceText`、`purchasePriceStatus`、`bundleParts`、`bundleSummary`、`rulesFilesURL`、`rulesLinks`、`rulesStatus`、`guide`、`additional`、`rankSource`、`editionranks`。
  - **封面圖策略**：預設僅於本地 `public/img/covers/` 缺檔時下載補齊，若要強制覆蓋更新圖片需顯式傳入 `--force-images` 旗標，避免覆蓋使用者精選版本封面。
  - **節流與驗證**：請求須具備節流（Rate Limiting）與重試機制；同步完成後須通過 `npm run test:unit` 資料完整性測試。
