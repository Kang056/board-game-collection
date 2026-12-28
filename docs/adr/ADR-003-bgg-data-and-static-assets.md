# ADR-003：BGG 桌遊資料結構化拆分與非破壞性同步策略

- **狀態**：已核准（Accepted）
- **日期**：2026-12-28

## 背景與問題

原 `index.html` 將 55 款桌遊的 Base64 封面圖與資料壓成 2.91 MB 單行 JSON，導致編輯器效能低落、Git Diff 無法閱讀、且難以對接 BoardGameGeek（BGG）更新評分、排名與缺漏欄位（如 `artist`）。

## 決策

1. **資料與圖片分離**：
   - 將 55 款桌遊資料抽出至 `src/data/games.json`，並透過 `src/data/games.ts` 進行唯讀型別匯出（`readonly BoardGame[]`）。
   - 將內嵌 Base64 圖片還原為獨立靜態檔案 `public/img/covers/bgg-{id}.{ext}`，Vite 建置時可獨立快取且支援原生 `loading="lazy"`。
2. **建立可重複執行的 BGG 同步腳本（`scripts/sync-bgg.mjs`）**：
   - 依 BGG ID 向官方 API／網頁核對最新數據（評分、Geek Rating、總排名、子類排名、重量、評分人數、分類、機制、設計師、美術與封面圖）。
   - 採用**非破壞性合併策略**：絕不覆蓋使用者手動整理之中文名稱、發售價、購入價、擴充明細、版次備註與原創繁中玩法指南。
   - 若因網路限制或 BGG API 授權門檻導致部分請求受阻，保留既有已驗證資料並產出明確同步報告，不破壞現有資料完整性。

## 影響與取捨

- **正面**：JS bundle 體積大幅縮小、版本控制 Diff 清晰、未來可隨時一鍵同步最新 BGG 指標。
- **負面**：需透過單元測試確保 `games.json` 中的每個圖片路徑皆對應到 `public/img/covers/` 中的真實檔案。
