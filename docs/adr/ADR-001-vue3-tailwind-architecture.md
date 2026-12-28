# ADR-001：採用 Vue 3 + Tailwind CSS v4 與嚴格單向五層架構

- **狀態**：已核准（Accepted）
- **日期**：2026-12-28

## 背景與問題

原專案為單一 2.98 MB 的 `index.html`，將 CSS、55 款遊戲 JSON、Base64 圖片與原生 DOM 字串拼接邏輯全數混雜在同一個檔案中。雖然可離線開啟，但極度不利於維護、難以進行型別檢查與自動化測試，且 AI 在修改單一區塊時容易誤傷相鄰邏輯或破壞樣式一致性。

## 決策

1. **核心技術棧**：遵循 `package.json` 既有技術基線，採用 **Vue 3 (`<script setup lang="ts">`) + Vite 8 + Vue Router 4 + GSAP 3**，並導入 **Tailwind CSS v4** 作為統一樣式系統。
2. **不引入外部 UI 元件庫與狀態管理套件**：本專案領域元件高度客製化（六角形評分、擴充明細表、繁中步驟流程圖），不引入 Element Plus / Vuetify / Pinia，以 Vue 原生 `ref` / `computed` Composables 搭配自建 `Base*` 元件庫維持極簡依賴與高一致性。
3. **嚴格單向五層架構**：`router → views → components → composables → utils/data → types`，並由 `dependency-cruiser` 於 CI 自動驗證。
4. **多頁籤路由與 URL Query 同步**：規劃 `#/`（收藏總覽）、`#/guides`（55 款玩法指南索引）、`#/stats`（價格與 BGG 數據儀表板），主頁篩選條件與網址查詢參數雙向同步。

## 影響與取捨

- **正面**：模組職責清晰、AI 可精準定位修改範圍、Design Tokens 與共用元件確保 100% 視覺與排版一致。
- **負面**：初期建置檔案數較單檔 HTML 多，需要透過 `knip` 與 `dependency-cruiser` 維持整潔。
