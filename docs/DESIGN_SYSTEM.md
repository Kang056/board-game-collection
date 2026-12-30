# DESIGN_SYSTEM.md — 系統一致性與設計規範

> 本文件定義「桌遊圖書館」的視覺語言、Design Tokens、共用元件契約與撰寫規範。  
> **最高目標：全站樣式一致、格式一致、內容描述一致、排版一致。**

---

## 一、Design Tokens（色彩、字體、間距與圓角）

所有樣式數值集中定義於 `src/styles/tokens.css`（Tailwind CSS v4 `@theme` 區塊），**禁止在元件中使用未登錄的任意色碼（arbitrary hex values）或 Tailwind 預設色票（如 `bg-red-800`、`text-white`）**。  
Tailwind v4 會將 `@theme` 內的 `--color-*` 自動映射為 `bg-*`、`text-*`、`border-*`（例如 `--color-text-primary` 對應 `text-text-primary`，`--color-surface-panel` 對應 `bg-surface-panel`）。若現有語義色不敷使用，必須先於 `tokens.css` 與本文件表格同步新增語義 Token，再於元件使用。

### 1.1 語義色彩系統（生命樹圖書館：深邃古森翡翠綠 × 暖金樹脈主題）

| Token 名稱                    | 色碼      | 用途說明                                                  |
| :---------------------------- | :-------- | :-------------------------------------------------------- |
| `--color-surface-canvas`      | `#070d0a` | 全站古森夜幕主背景底色                                    |
| `--color-surface-panel`       | `#0f1a14` | 卡片、彈窗、摘要面板背景                                  |
| `--color-surface-elevated`    | `#16261d` | 表單輸入框、按鈕、次級高亮區塊                            |
| `--color-surface-subtle`      | `#0c1510` | 表格偶數列、擴充明細內嵌容器、封面底框                    |
| `--color-border-default`      | `#243b2f` | 卡片邊框、分隔線、表格格線                                |
| `--color-border-strong`       | `#365444` | 表單邊框、按鈕邊框、彈窗外框                              |
| `--color-text-primary`        | `#f1f5f0` | 主標題、主要內文、關鍵數值                                |
| `--color-text-secondary`      | `#c7d7cb` | 英文副標題、標籤標題、次級重點                            |
| `--color-text-muted`          | `#96ab9c` | 說明文字、評分人數、元資料（Meta）                        |
| `--color-accent-primary`      | `#7fd8a8` | 生命樹葉脈翠綠連結、強調 Focus 外框、展開摘要             |
| `--color-accent-warm`         | `#f09a43` | 重量指標（複雜度）、警示左框、琥珀高亮數字                |
| `--color-accent-price`        | `#f2c66d` | 生命樹暖金樹脈金額、收藏高亮與步驟標號                    |
| `--color-accent-score`        | `#2db573` | BGG 六角形評分徽章、主遊戲標籤                            |
| `--color-accent-hero-emerald` | `#2ea86f` | 生命樹主視覺翠綠樹脈微光、狀態呼吸燈與動效點綴            |
| `--color-accent-hero-gold`    | `#f3ce6c` | 生命樹主視覺暖金光孢、已收藏愛心高亮與點擊印記波紋        |
| `--color-logo-leaf-glow`      | `#b8f2d1` | 品牌 Logo 生命樹葉冠高光漸層                              |
| `--color-logo-trunk-deep`     | `#b86b24` | 品牌 Logo 樹幹與六角核心深琥珀陰影                        |
| `--color-logo-gold-bright`    | `#fce5a2` | 品牌 Logo 頂端六角知識核心亮金高光                        |
| `--color-tag-type-bg`         | `#1c382a` | 遊戲類型標籤底色（文字 `--color-tag-type-text: #ccf2dc`） |
| `--color-tag-mech-bg`         | `#1e2923` | 遊戲機制標籤底色（文字 `--color-tag-mech-text: #c4d4c9`） |
| `--color-status-danger-bg`    | `#4a1f24` | 錯誤／高警示標籤與狀態底色（文字 `#fecdd3`）              |

### 1.2 字體與排版階層（Typography Scale）

- **字體家族**：內文採用 `font-sans`（系統無襯線字體堆疊 `system-ui, -apple-system, 'Microsoft JhengHei', sans-serif`）；頁面主標題（H1）與典藏標題統一使用 `font-serif`（對應 `@fontsource/noto-serif-tc`）。
- **統一字級對應**：
  - `Page Title (H1)`：`text-3xl md:text-4xl font-bold tracking-tight`
  - `Section Title (H2)`：`text-lg font-bold text-text-primary`
  - `Card Title (H3)`：`text-xl md:text-2xl font-bold leading-snug`
  - `Body`：`text-sm md:text-[15px] leading-relaxed`
  - `Meta / Caption`：`text-xs text-text-muted`
- **數字對齊**：所有評分、排名、價格、年份與表格數字**一律加上 `tabular-nums`**，確保直欄數字精準對齊。

### 1.3 間距、圓角、容器寬度與公共語義類別（`src/styles/components.css`）

- **公共 CSS 變數集中於 `src/styles/tokens.css` `:root`**：統一管理 `--layout-container-max`（`1430px`）、`--layout-top-nav-height`（`64px`）、浮動按鈕尺寸 `--size-fab` / `--size-fab-md`、陰影 `--shadow-{floating,drawer}`、圓角 `--radius-{card,panel,control,badge}`、層級 `--z-{sticky-toolbar,top-nav,floating-action,modal,mobile-drawer,click-ripple,route-loader}` 與動效節奏 `--motion-{fast,base,slow}`。
- **公共語義 Class 集中於 `src/styles/components.css`**：所有頁面與元件優先使用 `.ds-page-shell`、`.ds-container`、`.ds-card` / `.ds-card-{sm,md}`、`.ds-panel-subtle`、`.ds-stat-tile`、`.ds-empty-state`、`.ds-btn` / `.ds-btn-*`、`.ds-icon-btn`、`.ds-input`、`.ds-select`、`.ds-field-group` / `.ds-field-affix` / `.ds-field-input`、`.ds-multiselect-{panel,option}`、`.ds-badge` / `.ds-badge-*`、`.ds-count-badge`、`.ds-top-nav`、`.ds-nav-link`（含 `white-space: nowrap` 與 `md` 斷點精簡內距以維持 768px 單行齊整）、`.ds-hamburger-btn`、`.ds-drawer-{panel,header,close,footer}`、`.ds-fab` / `.ds-fab-{top,filter,indicator}`、`.ds-info-panels` / `.ds-accordion-{card,summary,body}`、`.ds-rank-{list,item}`、`.ds-filter-bar-pinned`、`.ds-modal-backdrop`、`.ds-scroll-progress-*`、`.ds-cursor-aura`、`.ds-bar-track` / `.ds-bar-fill`、`.ds-virtual-list`；所有 SVG 與動態視覺一律改以公共 CSS 變數 `var(--color-*)` 與 `--*` Custom Properties 驅動，避免於元件內各自寫死 inline style。
- **行動端觸控熱區**：所有可點擊按鈕、下拉選單與連結在行動端最小高度 `min-h-10`（40px 以上）。

---

## 二、共用元件體系（Component System）

所有 UI 必須優先組合以下共用元件，禁止在頁面中重複手寫相同的按鈕、徽章、彈窗或統計格結構：

### 2.1 基礎共用元件（`src/components/ui/` — 零業務依賴）

| 元件名稱             | 職責                                               | 關鍵 Props                                                                             |
| :------------------- | :------------------------------------------------- | :------------------------------------------------------------------------------------- |
| `BaseButton.vue`     | 統一按鈕與按鈕式連結                               | `variant: 'default' \| 'primary' \| 'ghost'`, `size: 'sm' \| 'md'`, `active?: boolean` |
| `BaseBadge.vue`      | 統一標籤樣式                                       | `tone: 'type' \| 'mechanic' \| 'main' \| 'expansion' \| 'accent' \| 'danger'`          |
| `BaseCard.vue`       | 統一面板容器（背景、邊框、圓角、列印適配）         | `padding?: 'none' \| 'sm' \| 'md'`                                                     |
| `BaseModal.vue`      | 統一無障礙彈窗（支援 ESC、背景點擊關閉、滾動鎖定） | `open: boolean`, `title: string`, `maxWidth?: string`                                  |
| `BaseEmptyState.vue` | 統一無資料／無篩選結果提示                         | `title: string`, `description?: string`                                                |

### 2.2 領域與版面共用元件（依功能歸類於 `src/components/{layout,collection,guides,stats,second-hand}/`）

- `src/components/layout/`：`SiteTopNav.vue`、`LibraryHeroStage.vue`、`TreeOfLifeParallaxArtwork.vue`、`RouteTransitionLoader.vue`、`InteractiveEffects.vue`、`BackToTopButton.vue`、`SiteFooter.vue`（全站智慧吸頂頁籤列與漢堡抽屜選單、主視覺、頁籤載入遮罩、動態特效、回到頂部按鈕與頁尾）
- `src/components/collection/`：收藏總覽專屬元件（下表）
- `src/components/guides/`：玩法指南索引專屬元件（與 `GuideModal.vue` 共用）
- `src/components/stats/`：收藏價格與 BGG 數據儀表板圖表與統計卡元件
- `src/components/second-hand/`：二手開價計算機專屬元件（`SecondHandFilterBar.vue`、`SecondHandGameRow.vue`、`BundleSummaryPanel.vue`、`GameMultiSelect.vue`、`CreateBundleModal.vue`、`AssignBundleModal.vue`）
  | 元件名稱                   | 職責                                                                         |
  | :------------------------- | :--------------------------------------------------------------------------- |
  | `ScoreHexagon.vue`         | 六角形 BGG 平均評分徽章（統一尺寸與 `tabular-nums`）                         |
  | `PriceComparison.vue`      | 發售價與購入價雙欄對比卡（統一幣別格式 `NT$X,XXX`）                          |
  | `BundleBreakdownTable.vue` | 擴充／角色包內容與價位明細表（同時複用於卡片與玩法指南彈窗）                 |
  | `FavoriteButton.vue`       | 單款桌遊收藏切換按鈕（愛心圖示、支援標準與表格精簡模式）                     |
  | `GameCard.vue`             | 單款桌遊收藏卡片（左圖右文、收藏按鈕、指標四宮格、標籤、詳細折疊區）         |
  | `GameTableView.vue`        | 桌遊總覽表格（21 欄吸頂表頭含收藏按鈕、斑馬紋、懶載入縮圖）                  |
  | `FilterToolbar.vue`        | 吸頂控制列（搜尋、類型、人數、重量、排序、檢視切換、CSV、列印、重設）        |
  | `GuideModal.vue`           | 繁中玩法指南彈窗（封面、擴充明細、準備遊戲、步驟流程圖、勝利方向、BGG 連結） |

---

## 三、格式與內容描述一致性規範

1. **數值格式化（統一透過 `src/utils/formatters.ts`）**：
   - 價格：`NT$1,234`（無值顯示「套組計價」或「待核實」）
   - 平均評分：固定小數點後 1 位（如 `8.1`）
   - Geek Rating：固定小數點後 3 位（如 `7.788`）
   - 重量（複雜度）：固定小數點後 2 位搭配 `/ 5`（如 `2.97 / 5`）
   - 排名：`#52`（加上千分位；若引自一般版加註 `（一般版）`；無排名顯示 `無有效排名`）
   - 範圍：起訖相同顯示單一數字（如 `45 分鐘`），不同以 en-dash `–` 連接（如 `45–90 分鐘`、`1–4 人`）
2. **標點符號一致**：中文敘述一律使用全形標點（`，`、`。`、`、`、`：`、`；`、`（）`），英數與單位間保持適當閱讀間距。
3. **空值降級策略**：不得於畫面出現 `null`、`undefined`、`NaN` 或空白欄位，一律透過格式化函式降級為「尚無資料」或「待核實」。

---

## 四、響應式、動效與列印規範

- **響應式斷點**：以 Mobile-first 為原則，主斷點 `md`（768px）與 `lg`（1024px）；卡片在 `<768px` 自動轉為單欄直排，指標四宮格轉為 2×2，控制列改為非吸頂避免遮擋視窗。
- **GSAP 動效節制原則**：僅用於進場微動效與數據卡片交錯顯示；偵測 `window.matchMedia('(prefers-reduced-motion: reduce)').matches` 時完全跳過動畫。
- **列印模式（`@media print`）**：集中於 `src/styles/print.css` 管理，列印時自動切換白底黑字、隱藏導覽列／控制列／按鈕／彈窗，確保卡片完整不斷頁（`break-inside: avoid`）。
