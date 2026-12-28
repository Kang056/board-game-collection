## 變更摘要（由發起者親自撰寫）

- **解決的問題**：
- **影響的架構邊界**（請勾選）：
  - [ ] `src/types/`（高風險：資料契約）
  - [ ] `src/utils/` 或 `src/data/`（高風險：核心邏輯／資料）
  - [ ] `scripts/` 或 `.github/`（高風險：同步腳本／CI 護欄）
  - [ ] `src/composables/`
  - [ ] `src/components/` 或 `src/views/`
  - [ ] 文件或測試

## 親自驗證的情境

請條列您親自於本機驗證過的操作情境：
1. 
2. 

## 確定性護欄自檢清單

- [ ] 本次邏輯變更 ≤ 400 行（或已說明拆分原因）
- [ ] 已通過 `npm run check:all`（`typecheck` + `lint` + `format:check` + `check:arch` + `check:deadcode`）
- [ ] 已通過 `npm run test:unit` 與 `npm run build`
- [ ] （若涉及路由、篩選、彈窗或版面變更）已通過 `npm run test:e2e`
- [ ] 視覺與文案變更皆符合 `docs/DESIGN_SYSTEM.md`
- [ ] 未違反任何 `docs/adr/` 架構決策紀錄
