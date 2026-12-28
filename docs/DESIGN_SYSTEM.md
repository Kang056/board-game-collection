# DESIGN_SYSTEM.md — 系統一致性與設計規範

> 本文件定義「Howard 的桌遊收藏總覽」的視覺語言、Design Tokens、共用元件契約與撰寫規範。  
> **最高目標：全站樣式一致、格式一致、內容描述一致、排版一致。**

---

## 一、Design Tokens（色彩、字體、間距與圓角）

所有樣式數值集中定義於 `src/styles/tokens.css`（Tailwind CSS v4 `@theme` 區塊），**禁止在元件中使用未登錄的任意色碼（arbitrary hex values）或 Tailwind 預設色票（如 `bg-red-800`、`text-white`）**。  
Tailwind v4 會將 `@theme` 內的 `--color-*` 自動映射為 `bg-*`、`text-*`、`border-*`（例如 `--color-text-primary` 對應 `text-text-primary`，`--color-surface-panel` 對應 `bg-surface-panel`）。若現有語義色不敷使用，必須先於 `tokens.css` 與本文件表格同步新增語義 Token，再於元件使用。

### 1.1 語義色彩系統（Dark Modern Collector 主題）

| Token 名稱                 | 色碼      | 用途說明                                                  |
| :------------------------- | :-------- | :-------------------------------------------------------- |
| `--color-surface-canvas`   | `#090b11` | 全站主背景底色                                            |
| `--color-surface-panel`    | `#141822` | 卡片、彈窗、摘要面板背景                                  |
| `--color-surface-elevated` | `#1b2230` | 表單輸入框、按鈕、次級高亮區塊                            |
| `--color-surface-subtle`   | `#101723` | 表格偶數列、擴充明細內嵌容器、封面底框                    |
| `--color-border-default`   | `#303644` | 卡片邊框、分隔線、表格格線                                |
| `--color-border-strong`    | `#465064` | 表單邊框、按鈕邊框、彈窗外框                              |
| `--color-text-primary`     | `#f2f4f8` | 主標題、主要內文、關鍵數值                                |
| `--color-text-secondary`   | `#c8d3e1` | 英文副標題、標籤標題、次級重點                            |
| `--color-text-muted`       | `#a4adbd` | 說明文字、評分人數、元資料（Meta）                        |
| `--color-accent-primary`   | `#83bcec` | 連結、強調 Eyebrow、Focus 外框、展開摘要                  |
| `--color-accent-warm`      | `#ff943d` | 重量指標（複雜度）、警示左框、高亮數字                    |
| `--color-accent-price`     | `#ffb66e` | 發售價／購入價金額、步驟標號                              |
| `--color-accent-score`     | `#20955e` | BGG 六角形評分徽章、主遊戲標籤                            |
| `--color-accent-hero-red`  | `#e62429` | 漫威主視覺能量紅光、狀態呼吸燈與動效點綴                  |
| `--color-accent-hero-gold` | `#f5c451` | 漫威主視覺金光、餘燼粒子與點擊印記波紋                    |
| `--color-tag-type-bg`      | `#27374b` | 遊戲類型標籤底色（文字 `--color-tag-type-text: #d6e5fa`） |
| `--color-tag-mech-bg`      | `#252931` | 遊戲機制標籤底色（文字 `--color-tag-mech-text: #cad1dc`） |
| `--color-status-danger-bg` | `#4c1d24` | 錯誤／高警示標籤與狀態底色（文字 `#fecdd3`）              |

### 1.2 字體與排版階層（Typography Scale）

- **字體家族**：內文採用 `font-sans`（系統無襯線字體堆疊 `system-ui, -apple-system, 'Microsoft JhengHei', sans-serif`）；頁面主標題（H1）與典藏標題統一使用 `font-serif`（對應 `@fontsource/noto-serif-tc`）。
- **統一字級對應**：
  - `Page Title (H1)`：`text-3xl md:text-4xl font-bold tracking-tight`
  - `Section Title (H2)`：`text-lg font-bold text-text-primary`
  - `Card Title (H3)`：`text-xl md:text-2xl font-bold leading-snug`
  - `Body`：`text-sm md:text-[15px] leading-relaxed`
  - `Meta / Caption`：`text-xs text-text-muted`
- **數字對齊**：所有評分、排名、價格、年份與表格數字**一律加上 `tabular-nums`**，確保直欄數字精準對齊。

### 1.3 間距、圓角與容器寬度

- **版心最大寬度**：`max-w-[1430px] mx-auto px-4 md:px-6`
- **圓角規範**：
  - 卡片與彈窗容器：`rounded-xl`（12px）
  - 內部面板（價格框、擴充明細、步驟卡）：`rounded-lg`（8px）
  - 按鈕與表單控制項：`rounded-md`（6px）
  - 標籤（Tag / Badge）：`rounded`（4px）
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

### 2.2 領域與版面共用元件（依功能歸類於 `src/components/{layout,collection,guides,stats}/`）

- `src/components/layout/`：`SiteHeader.vue`、`SiteFooter.vue`（全站導覽列、統計摘要與頁尾）
- `src/components/collection/`：收藏總覽專屬元件（下表）
- `src/components/guides/`：玩法指南索引專屬元件（與 `GuideModal.vue` 共用）
- `src/components/stats/`：收藏價格與 BGG 數據儀表板圖表與統計卡元件
  | 元件名稱                   | 職責                                                                         |
  | :------------------------- | :--------------------------------------------------------------------------- |
  | `ScoreHexagon.vue`         | 六角形 BGG 平均評分徽章（統一尺寸與 `tabular-nums`）                         |
  | `PriceComparison.vue`      | 發售價與購入價雙欄對比卡（統一幣別格式 `NT$X,XXX`）                          |
  | `BundleBreakdownTable.vue` | 擴充／角色包內容與價位明細表（同時複用於卡片與玩法指南彈窗）                 |
  | `GameCard.vue`             | 單款桌遊收藏卡片（左圖右文、指標四宮格、標籤、詳細折疊區）                   |
  | `GameTableView.vue`        | 桌遊總覽表格（20 欄吸頂表頭、斑馬紋、懶載入縮圖）                            |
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
