# AGENTS.md — 桌遊收藏總覽（Board Game Collection）AI 開發規範

> **核心管理原則**：用「確定性的工具（Deterministic Tools）」去約束「機率性的產出（Probabilistic Outputs）」。  
> 本文件為專案持久化認識檔，供所有 AI Coding Agent 與協作者於新對話開局時直接載入。修改任何程式碼前，**必須先完整閱讀本文件與 [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md)**，並嚴格遵守所有紅線、架構契約與 Git 開發流程。

---

## 一、專案定位、技術棧與目錄速查

### 1.1 專案定位與核准技術棧

本專案為「Howard 的桌遊收藏總覽」靜態單頁應用（SPA），託管於 GitHub Pages（`https://kang056.github.io/board-game-collection/`），採用以下唯一核准之技術棧：

- **前端框架**：`vue@^3.5.47`（`<script setup lang="ts">`，全面使用 Composition API）
- **路由系統**：`vue-router@^4.6.5`（`createWebHashHistory()`，支援 `#/`、`#/guides`、`#/stats` 與 URL Query 雙向同步，切換頁籤顯示 2 秒動態 Loading）
- **樣式系統**：`tailwindcss@^4.1.4` + `@tailwindcss/vite`（以 `src/styles/tokens.css` `@theme` Design Tokens 驅動，詳見 [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md)）
- **動效引擎**：`gsap@^3.15.1`（含 `ScrollTrigger`，全面尊重 `prefers-reduced-motion: reduce`）
- **字型與離線資產**：`@fontsource/noto-serif-tc` 與本地靜態圖檔 `public/img/`（禁止依賴外部 CDN 載入關鍵字型或未授權外連圖檔）
- **建置與測試**：`vite@^8.4.3`、`typescript@^5.9.3`、`vue-tsc@^3.4.1`、`vitest@^5.1.2`、`@playwright/test@^1.66.0`

### 1.2 專案目錄結構速查

```text
board-game-collection/
├── .github/
│   ├── workflows/ci-deploy.yml       # CI/CD（Node 24：check:all → test:unit → build → Pages）
│   └── PULL_REQUEST_TEMPLATE.md      # PR 粒度（≤ 400 行）與人類驗證說明模板
├── docs/
│   ├── DESIGN_SYSTEM.md              # 系統一致性設計規範與共用元件契約
│   └── adr/                          # 架構決策紀錄（ADR-001 ~ ADR-003）
├── public/
│   ├── favicon.svg                   # 流線漸層重疊「展翼書頁 × 卡牌扇面 × 六角光稜」桌遊圖書館品牌 Logo
│   └── img/
│       ├── covers/                   # 55 張本地靜態桌遊代表封面圖（bgg-{id}.jpg）
│       └── hero/                     # 桌遊圖書館多層主視覺素材（library-bg / table / dice / meeples）
├── scripts/
│   └── sync-bgg.mjs                  # BGG 官方資料非破壞性同步腳本（支援 BGG_API_TOKEN）
├── src/
│   ├── main.ts                       # 應用進入點（載入字型、tokens/motion/print 樣式與 Router）
│   ├── App.vue                       # 全站骨架（InteractiveEffects / RouteTransitionLoader / Header / RouterView / Footer）
│   ├── router/index.ts               # Layer 5：三大頁面懶載入 Hash 路由表
│   ├── views/                        # Layer 4：頁面容器（CollectionView / GuidesView / StatsView）
│   ├── components/                   # Layer 3：ui/（零業務依賴 Base* 元件）與 layout/、collection/、stats/ 領域元件
│   ├── composables/                  # Layer 2：響應式狀態與動效（useCollectionFilter / useMotion）
│   ├── utils/                        # Layer 1：純函式引擎（formatters / collectionFilter / collectionStats / csvExporter）
│   ├── data/                         # Layer 1：唯讀結構化資料庫（games.json / games.ts）
│   ├── types/game.ts                 # Layer 0：零依賴純 TypeScript 型別契約
│   └── styles/                       # tokens.css（@theme）、motion.css（CSS3 動效）、print.css（列印專用）
├── tests/
│   ├── unit/                         # Vitest（data-integrity / collection-filter / csv-and-stats）
│   └── e2e/                          # Playwright 瀏覽器端到端測試（collection.spec.ts）
├── AGENTS.md                         # 本規範文件
├── eslint.config.js                  # ESLint 9 零容忍 Flat Config
├── .dependency-cruiser.cjs           # 嚴格單向五層架構邊界規則
├── knip.json                         # 死碼與未使用依賴掃描設定
└── package.json                      # 腳本與套件清單
```

### 1.3 常用開發、檢查與同步指令速查

| 指令                | 用途                            | 說明                                                                                        |
| :------------------ | :------------------------------ | :------------------------------------------------------------------------------------------ |
| `npm run dev`       | 啟動本機開發伺服器              | 預設掛載於 `/`                                                                              |
| `npm run check:all` | 執行全部確定性靜態護欄          | 依序執行 `typecheck` → `lint` → `format:check` → `check:arch` → `check:deadcode`（CI 必過） |
| `npm run format`    | 自動格式化並排序 Tailwind class | Prettier + `prettier-plugin-tailwindcss`                                                    |
| `npm run test:unit` | 執行資料完整性與行為單元測試    | `vitest run`（CI 必過）                                                                     |
| `npm run build`     | 建置正式環境靜態產物            | 輸出至 `dist/`，含 `/board-game-collection/` 子路徑（CI 必過）                              |
| `npm run preview`   | 本機預覽正式建置產物            | 驗證正式環境分包與靜態圖檔                                                                  |
| `npm run test:e2e`  | 執行 Playwright 端到端驗收      | 自動啟動本機開發伺服器（`:4173`）並以 Chromium 實測關鍵互動路徑                             |
| `npm run sync:bgg`  | 同步 BGG 官方數據               | 需設定 `BGG_API_TOKEN`；支援 `-- --dry-run` 與 `-- --force-images`                          |

---

## 二、事前約束與高風險踩雷紅線（Context Guardrails）

### 2.1 嚴格禁止事項（Anti-Patterns）

以下行為屬於**不可逾越的紅線**，CI 階段將自動阻斷，AI 嚴禁嘗試規避：

1. **禁止型別逃生門**：全面禁止 `any`、`@ts-ignore`、`@ts-expect-error`、`@ts-nocheck`、`eslint-disable`、非空斷言運算子 `!`（`@typescript-eslint/no-non-null-assertion`）與非必要之 `as` 型別斷言（僅允許 `as const` 與經型別守衛無法推導時的最小範圍窄化；全面禁止 `as unknown as T`）。若合法第三方套件出現 `.d.ts` 缺陷，統一於 `src/types/shims-*.d.ts` 補齊模組宣告（Module Augmentation）。
2. **禁止私自引入新套件**：未經人類開發者明確核准，不得於 `package.json` 新增任何 UI 框架（如 Element Plus、Vuetify、Naive UI）、狀態管理庫（如 Pinia）或工具庫（如 Lodash、Axios）。
3. **禁止寫死 Magic Values 與未登錄色票**：樣式層禁止散落任意色碼（如 `bg-[#123456]`）、Tailwind 預設色票（如 `bg-red-800`、`text-white`）或魔術字級，一律使用 [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md) 定義的語義 Token；若不敷使用，須先於 `src/styles/tokens.css` 與 `docs/DESIGN_SYSTEM.md` 同步新增後再使用。
4. **禁止跨層或反向依賴**：禁止 `components/` 直接匯入 `data/` 或操作 `window.location` / `localStorage`；禁止 `utils/` 匯入 Vue 響應式 API 或瀏覽器 DOM（除明確隔離的匯出工具 `csvExporter.ts` 外）。
5. **禁止過時或不安全語法**：全面禁止 Vue 2 Options API、`<script>` 非 setup 寫法、全域 Event Bus、以及 `v-html`（所有文字一律透過 Vue 模板雙括號自動跳脫渲染）。
6. **禁止破壞既有資料與商業邏輯**：未經使用者明確指示，禁止覆蓋已核實的發售價／購入價／版次備註；禁止修改 BGG 同步腳本以外的資料來源結構。
7. **禁止無意義的 Mock 單元測試**：禁止把受測邏輯全部 Mock 掉以換取「永遠通過」的假測試。

### 2.2 本專案專屬高風險踩雷點（必讀）

1. **GitHub Pages 子路徑相容（`BASE_URL`）**：
   - 嚴禁在程式碼或模板中寫死 `/img/...` 根路徑；所有靜態圖檔（包含封面圖與主視覺圖）**必須**經由 `src/utils/formatters.ts` 的 `resolveAssetUrl()` 結合 `import.meta.env.BASE_URL` 組合，否則部署至 `/board-game-collection/` 會破圖。
2. **動畫效能與無障礙硬性規範**：
   - `src/styles/motion.css` 的 CSS `@keyframes` 應優先使用 GPU 合成屬性（`transform`、`opacity`），避免動畫化會觸發 Layout Reflow 的屬性（`top`、`left`、`width`、`height`、`margin`、`padding`）。
   - 所有 GSAP 與 CSS3 動效皆須同時尊重 `prefers-reduced-motion: reduce`（JS 端檢查 `window.matchMedia`，CSS 端於 `@media (prefers-reduced-motion: reduce)` 停用）。
   - **GSAP 記憶體與狀態衝突防範**：使用 `gsap.context()` 封裝所有動畫與 `ScrollTrigger`，並於 `onBeforeUnmount` 呼叫 `ctx.revert()` 徹底釋放；**不可**將 GSAP `transform` 動畫直接套在已有 Vue `:style` `transform` 綁定的同一個 DOM 元素上，應改套於子層元素。
3. **Vite 8（Rolldown）建置分包語法**：
   - Vite 8 底層使用 Rolldown，`rollupOptions.output.manualChunks` **不支援物件形式**，必須使用函式形式 `manualChunks(id: string)`（已設定於 `vite.config.ts`）。
4. **資料快照與測試基準強耦合**：
   - 每當增刪桌遊、修改 `releasePriceTWD`／`purchasePriceTWD`、或異動 `public/img/covers/` 圖檔時，**必須同步核對並更新** `tests/unit/data-integrity.spec.ts` 與 `tests/e2e/collection.spec.ts` 中的合計金額斷言，並禁止提交 `.DS_Store` / `Thumbs.db`。
5. **跨平台換行符（LF）與 Prettier 兩段收斂防雷（CI `format:check` 最常見失敗點）**：
   - 本專案已透過 `.gitattributes`（`eol=lf`）與 `.prettierrc.json`（`"endOfLine": "lf"`）強制鎖定 LF；在 Windows 開發時，**嚴禁在執行 `npm run format` 後又修改檔案卻未重新格式化就直接 commit**。
   - 由於 `prettier-plugin-tailwindcss` 在部分長行斷行時需第二次才會完全收斂，提交前必須確認 `npm run format:check` 0 警告，且 `git status` 無任何漏 stage 的格式化微調檔案。
6. **重構替換資產與元件之死碼防雷（`knip`）**：
   - 凡替換元件、移除圖層或抽換工具函式，必須於同一功能分支內同步刪除不再使用的舊檔案、舊匯出與舊靜態圖檔，並通過 `npm run check:deadcode`。
7. **GitHub Pages 首次部署前置條件**：
   - 新建立之 Repository 必須先於 GitHub `Settings → Pages` 將 Source 設為 `GitHub Actions`（且免費帳號須為 Public Repo），預設 `GITHUB_TOKEN` 無權限自動建立尚未開通的 Pages 站點。
8. **規格驅動（Spec-First）與 ADR 優先**：
   - 新增或重構功能前，先確認 `src/types/game.ts` 型別契約，並先閱讀 [`docs/adr/`](./docs/adr/) 避免把團隊刻意保留的架構改回其他常見寫法。

### 2.3 語言與命名風格規約

- 思考過程、回覆說明、程式碼註解、JSDoc、測試描述（`describe` / `it`）與文件一律使用**繁體中文（zh-TW）**，專有名詞與程式識別符保留英文。
- 命名規範：
  - Vue 元件：PascalCase，基礎共用元件統一加 `Base` 前綴（如 `BaseBadge.vue`），領域元件依功能命名（如 `GameCard.vue`）。
  - Composables：`use` 前綴 camelCase（如 `useCollectionFilter.ts`）。
  - 純函式工具：camelCase（如 `csvExporter.ts`、`collectionStats.ts`）。
  - 型別檔：`src/types/*.ts`，採 PascalCase，禁止 `I` 前綴。

---

## 三、編譯期與靜態分析護欄（Deterministic Static Checks）

所有修改皆必須通過 `npm run check:all`（五大確定性檢查全過）：

| 護欄層級               | 執行指令                 | 工具與規則說明                                                                                                                                              |
| :--------------------- | :----------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **極嚴格型別系統**     | `npm run typecheck`      | `vue-tsc --noEmit`；開啟 `strict`、`noUncheckedIndexedAccess`、`exactOptionalPropertyTypes`、`noImplicitOverride`、`noUnusedLocals`、`noUnusedParameters`。 |
| **Lint 零容忍**        | `npm run lint`           | ESLint 9 Flat Config + `typescript-eslint` + `eslint-plugin-vue`；禁 `any`、`@ts-ignore`、`!`、`eslint-disable`、`console.log`、`v-html`。                  |
| **格式一致性**         | `npm run format:check`   | Prettier + `prettier-plugin-tailwindcss`（自動排序 Tailwind class）。                                                                                       |
| **架構邊界強制檢查**   | `npm run check:arch`     | `dependency-cruiser` 強制執行單向五層依賴方向，違規直接報錯失敗。                                                                                           |
| **死碼與套件膨脹偵測** | `npm run check:deadcode` | `knip` 掃描未使用的檔案、匯出符號、型別與未使用的 npm 依賴。                                                                                                |

### 3.1 嚴格單向五層架構邊界（`dependency-cruiser` 強制規則）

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

- `src/components/ui/`：僅允許依賴 `src/types/` 與 `src/utils/`，**嚴禁依賴** `src/data/`、`src/composables/` 或任何領域元件。
- `src/components/{collection,guides,stats,layout}/`：允許依賴 `src/components/ui/`、同層領域元件、`src/utils/`、`src/types/` 與純 UI 動效 `src/composables/useMotion`；**嚴禁直接依賴 `src/data/`**。
- `src/utils/` 與 `src/data/` 彼此隔離：`utils/` 僅接收參數與 `types/`，**不得直接匯入 `data/`**。
- **嚴禁循環依賴**：任何模組之間禁止出現循環匯入（Circular Dependencies）。

---

## 四、測試策略（Behavior-Driven Testing）

本專案以「驗證行為」為核心，而非驗證內部實作細節：

1. **資料完整性與核心行為單元測試（Vitest：`npm run test:unit`）**：
   - `tests/unit/data-integrity.spec.ts`：動態驗證所有收藏桌遊符合 Schema（唯一 BGG ID、有效區間、價格與擴充加總正確、對應靜態封面圖檔存在且非空）。
   - `tests/unit/collection-filter.spec.ts`：覆蓋中英文與擴充模糊搜尋、多條件交集、6 種排序規則（含邊界條件）與純函式不可變性。
   - `tests/unit/csv-and-stats.spec.ts`：驗證 UTF-8 BOM、51 欄標頭順序、雙引號跳脫、統計分布加總與空值降級格式化。
2. **關鍵路徑端到端測試（Playwright：`npm run test:e2e`）**：
   - 覆蓋首頁桌遊圖書館 7 層視差主視覺載入、三大預設收合區塊互動、搜尋與 URL Query 同步、卡片／總覽表雙檢視切換、玩法指南彈窗開關、以及初次載入與切換 `#/guides` 與 `#/stats` 頁籤時顯示 2 秒 Logo Loading 特效與頁面驗證。
   - **E2E 選擇器與等待鐵律**：為避免 Playwright Strict Mode 因同名按鈕／連結出現在多個區塊而報錯，一律以語義容器（如 `getByRole('navigation', { name: '主要導覽' })`、`getByTestId(...)`）限定作用域，並在執行頁面互動前明確等待 `route-loader` 隱藏。
3. **回歸測試鐵律**：
   - 每修復一個 Bug，必須於對應測試檔補上一條能重現該 Bug 的自動化測試，防止未來重構時回歸。

---

## 五、Git 工作流、開發規模分級與審查分層

### 5.1 Git 分支策略與 Commit 紀律（強制執行）

1. **禁止直接在 `main` 開發**：任何需求或修復一律先從最新 `main` 開立語義化功能分支：
   - 新功能：`feat/<簡短英文名稱>`
   - 錯誤修復：`fix/<簡短英文名稱>`
   - 重構優化：`refactor/<簡短英文名稱>`
   - 文件與設定：`docs/<簡短英文名稱>`、`chore/<簡短英文名稱>`
2. **小步前進、即時 Commit（Incremental & Atomic Commits）**：
   - 每完成一個獨立可驗證的最小功能單元（如：型別契約、單一工具函式、單一元件、單組測試或文件更新）並通過檢查後，**立即執行 `git commit`**，嚴禁將跨模組大量變更堆成單一巨型提交。
   - **Commit 前防漏鐵律**：所有編輯完成後，必須先跑 `npm run format` → `npm run check:all` → 檢查 `git status --short` 確認所有被 Prettier 調整的檔案皆已 `git add` 進暫存區，避免本機通過卻因漏提單一格式檔導致遠端 CI 失敗。
   - Commit Message 統一使用語義化前綴（`feat:`、`fix:`、`refactor:`、`test:`、`docs:`、`style:`、`chore:`）搭配**繁體中文**簡明描述。
3. **合併回 `main` 與推送鐵律**：
   - 合併前必須確認所有該規模要求的檢查與測試全數通過。
   - 一律使用 **`git merge --no-ff <branch>`** 合併回 `main`（保留完整功能開發軌跡），推送 `origin main` 後再刪除已合併之本地功能分支（`git branch -d <branch>`）。

### 5.2 開發規模分級流程表

| 開發規模   | 判定條件                                                   | Git 分支與合併                                                                           | 文件同步要求                                                               | 合併前必跑驗證                                                                                       |
| :--------- | :--------------------------------------------------------- | :--------------------------------------------------------------------------------------- | :------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------- |
| **小需求** | 單純文案／樣式微調、單點 Bugfix、不跨模組（≤ 2 檔）        | 開立 `fix/` 或 `docs/` 分支 → 小步 commit → `--no-ff` 合併回 `main`                      | 若異動 Token 或規則，同步更新 `DESIGN_SYSTEM.md` 或 `AGENTS.md`            | `npm run check:all` + `npm run test:unit` + `npm run build`                                          |
| **中需求** | 跨 2–5 檔案、局部 UI／互動改版、新增單一視覺素材或資料查核 | 開立 `feat/` 或 `refactor/` 分支 → 小步 commit → `--no-ff` 合併回 `main`                 | 同步更新 `DESIGN_SYSTEM.md` 或 `README.md` 對應段落                        | `npm run check:all` + `npm run test:unit` + `npm run build`（涉及互動／版面必跑 `npm run test:e2e`） |
| **大需求** | 新功能模組、資料結構契約變動、多頁架構或核心引擎改版       | 開立 `feat/` 分支 → 先確認型別契約與 ADR → 拆分多筆原子 commit → `--no-ff` 合併回 `main` | 同步更新 `src/types/`、`docs/adr/`、`docs/DESIGN_SYSTEM.md` 與 `README.md` | 完整 `check:all` + `test:unit` + `build` + `test:e2e` 全套驗收                                       |

### 5.3 漏斗式 Review 流程與 PR 門檻

```text
[開發者 + AI Agent（功能分支小步開發）]
   ↓
[第一關：確定性 CI] ── typecheck → lint → format:check → check:arch → check:deadcode → test:unit → build
   ↓ （任一項失敗即自動退件，不浪費人工審查）
[第二關：AI 預審] ──── 檢查 PR 粒度（≤ 400 行邏輯變更）、是否違反 ADR 與 DESIGN_SYSTEM.md
   ↓
[第三關：人類資深審查] ── 僅聚焦架構邊界、商業邏輯正確性、資料一致性與使用者體驗
```

- **PR 粒度限制**：單次邏輯變更 PR 上限 **400 行**（不含自動產生的鎖定檔與資料快照檔）。
- **人類驗證說明**：所有 PR 必須依 [`.github/PULL_REQUEST_TEMPLATE.md`](./.github/PULL_REQUEST_TEMPLATE.md) 由發起者親自填寫變更目的、影響邊界與實測情境。
- **風險分級**：
  - **高風險區（深度人工審查）**：`src/types/` 契約變更、`src/utils/` 計價與篩選引擎、`scripts/sync-bgg.mjs` 同步腳本、`.github/workflows/` CI 護欄設定。
  - **低風險區（輕量審查）**：純視覺微調（須符合 Design Tokens）、文案修正、有完整測試保護的展示子元件。

---

## 六、AI 角色分工矩陣（多人／Subagent 協作）

| 角色                 | 職責邊界                                                                 | 交付產物                                             |
| :------------------- | :----------------------------------------------------------------------- | :--------------------------------------------------- |
| **SA（系統分析師）** | 需求釐清、規格對齊、範圍與驗收條件定義                                   | 任務規格書、`README.md` 功能章節                     |
| **UI/UX 設計師**     | 視覺層級、Design Tokens、響應式版面、無障礙與 GSAP／CSS3 動效規範        | `docs/DESIGN_SYSTEM.md`、`src/styles/`               |
| **SD（系統設計師）** | 型別契約、五層依賴邊界、資料流與架構決策                                 | `docs/adr/`、`src/types/`、`.dependency-cruiser.cjs` |
| **FE（前端工程師）** | Vue 元件、Composables、Utils 與互動特效實作（嚴守功能分支與小步 commit） | `src/` 程式碼與 `public/img/` 靜態素材               |
| **QA（測試工程師）** | Vitest 行為與資料完整性測試、Playwright E2E 實機驗收                     | `tests/unit/`、`tests/e2e/` 與驗證報告               |

---

## 七、BGG 資料維護規範

- 所有桌遊資料存放於 `src/data/games.json`（由 `src/data/games.ts` 唯讀型別匯出），封面圖統一存放於 `public/img/covers/bgg-{id}.{ext}`。
- 更新 BGG 數據一律透過 `npm run sync:bgg`（`scripts/sync-bgg.mjs`）執行，腳本遵守以下欄位合併契約：
  - **允許自動更新／補齊的欄位**：`rating`、`geek`、`weight`、`rated`、`weightvotes`、`comments`、`ranks`、`best`、`recommended`、`playervotes`、`communityage`、`language`、`designer`、`artist`、`publishers`、`bggtypes`、`categories`、`mechanisms`（補齊新增英文機制並保留既有繁中對照）、`bggSnapshotDate`。
  - **嚴禁覆蓋的手動核實欄位**：`index`、`id`、`cn`、`en`、`year`、`minplayers`、`maxplayers`、`mintime`、`maxtime`、`age`、`types`、`intro`、`note`、`releasePriceTWD`、`releasePriceText`、`priceStatus`、`priceNote`、`priceSource`、`purchasePriceTWD`、`purchaseProvided`、`purchasePriceText`、`purchasePriceStatus`、`bundleParts`、`bundleSummary`、`rulesFilesURL`、`rulesLinks`、`rulesStatus`、`guide`、`additional`、`rankSource`、`editionranks`。
  - **封面圖策略**：預設僅於本地 `public/img/covers/` 缺檔時補下載，強制覆蓋需顯式傳入 `-- --force-images`。

---

## 八、已知技術債與後續優化追蹤清單

以下項目屬於團隊已知權衡（非 Bug），未來擴充時可優先規劃優化：

1. **BGG XML API2 授權限制**：BGG 官方目前對 XML API2 要求有效 `BGG_API_TOKEN`（Bearer Token），未提供 Token 時 `scripts/sync-bgg.mjs` 會安全保留現有已核實資料。
2. **桌遊資料體積延遲載入**：目前 55 款 `games.json` 打包為獨立 `data-games` chunk（約 184 KB / gzip 54 KB）；若未來收藏擴充超過 150–200 款，可考慮改為路由動態 `import()` 或放至 `public/data/games.json` 按需載入並搭配視窗虛擬捲動。
3. **中文字型分包數量**：`@fontsource/noto-serif-tc` 依 Unicode Range 自動拆分多份 `woff2`/`woff` 子集以確保全離線渲染；目前僅在正式環境按需載入對應區段，若需進一步縮減 `dist/` 檔案總數，未來可評估改用子集化字型檔。
