# sa-ot-leave 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes sa-ot-leave`，核對收件匣和適用範圍。無可靠基準時重讀完整原文。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。
- App 交付內容修改後先核對 origin/main，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置單檔，再跑 `node --test tools/verify.mjs`、`node ../webapp-kit/tools/stability-lint.mjs . --strict` 與 `node ../webapp-kit/tools/stability-smoke.mjs .`，確認離線檔與來源同步。

## 本專案特有需求

- **地區與分類**：**(A) 類硬法規／硬格式地區限定 App**，`data-region="SA"`（Saudi Arabia），僅適用沙烏地阿拉伯勞工法（Saudi Labor Law Royal Decree No. M/51 & M/44 修正案）。
- **核心法規常數與公式**：
  - `calc.js` 導出標準 `LAW_META`（`region: 'SA'`、`taxYear: '2025-2026'`、`effectiveFrom: '2025-02-19'`、`reviewDue: '2027-01-01'`、`authority: 'Saudi Ministry of Human Resources and Social Development (HRSD)'`、`officialUrl: 'https://www.hrsd.gov.sa/'`）。
  - 加班費（Art. 107）：`100% 全薪時薪 + 50% 底薪時薪`，月基數 `30 天 × 8 小時（240 小時）`（齋戒月穆斯林工時可切換 `30 × 6 = 180 小時`）。
  - 年假折現（Art. 109 & 111）：未滿 5 年 21 天／年、滿 5 年 30 天／年，按離職時月全薪 `÷ 30` 折現；日期推算採 `Date.UTC()`。
  - 全額採用整數 halalas（`1 SAR = 100 halalas`）運算確保零尾差守恆。
- **語系與版本**：`v001 · Beta` 採 `[ar, en]` 雙語（支援 `ar` RTL 與數字/幣別 LTR 隔離；不支援首選語系回退 `en`）；摘 `Beta` 轉正前須補齊全 18 語系 UI 與實測。
