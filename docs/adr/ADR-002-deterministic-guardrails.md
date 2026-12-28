# ADR-002：導入確定性靜態護欄與漏斗式 CI 驗證

- **狀態**：已核准（Accepted）
- **日期**：2026-12-28

## 背景與問題

在由 AI Agent 協助重構與長期維護專案的過程中，常見技術債來源包括：偷用 `any` 或 `@ts-ignore` 規避編譯錯誤、跨層直接呼叫造成耦合、複製貼上產生死碼、以及寫出過度 Mock 的無效測試。

## 決策

導入完整的確定性工具鏈，凡機器能檢查的規則一律在 CI 擋下：

1. **TypeScript 最高嚴格度**：啟用 `strict`、`noUncheckedIndexedAccess`、`exactOptionalPropertyTypes`、`noUnusedLocals`、`noUnusedParameters`。
2. **ESLint 零容忍**：禁止 `@typescript-eslint/no-explicit-any`、`@typescript-eslint/ban-ts-comment`、`@typescript-eslint/no-non-null-assertion` 與 `eslint-disable` 逃生門。遇到第三方套件 `.d.ts` 缺失時，一律於 `src/types/shims-*.d.ts` 補齊模組宣告。
3. **Prettier + Tailwind 排序插件**：強制統一程式碼格式與 Tailwind class 排列順序。
4. **架構邊界檢查（`dependency-cruiser`）**：將單向五層依賴規則寫入 `.dependency-cruiser.cjs`，違規即失敗。
5. **死碼偵測（`knip`）**：自動攔截未使用的檔案、匯出與 npm 套件。
6. **行為導向測試（Vitest + Playwright）**：優先保護資料完整性、篩選排序、計價、CSV 匯出與核心 UI 路徑。

## 影響與取捨

- **正面**：大幅降低人工 Code Review 負擔，確保 AI 產出長期不腐化。
- **負面**：撰寫程式碼時必須妥善處理可空值與型別收窄（Type Narrowing），不可圖方便繞過。
