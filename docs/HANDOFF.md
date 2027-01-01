# sa-ot-leave 接手紀錄

## 專案定位與目前狀態

- **版本**：`v001 · Beta`（`version.js = 'v001'`）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，`data-region="SA"`（Saudi Arabia）
- **發布狀態**：已完成本機建置、全套自動化硬防線、獨立唯讀評審團 2.1 驗收與乾淨本機 `git commit`（`main`），**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**。
- **語系**：Beta 期採 `[ar, en]` 雙語（支援 `ar` RTL 與數字 LTR 隔離；不支援語系回退 `en`）；`#language` 與 `#share` 均依 R127 / R053 收進「？」彈窗頂端，手機 `390×844` 頂列實測 `44px`；`#moreApps` 置於「？」底部。

## 驗收與評審團 2.1 結果

- **`node --test tools/verify.mjs`**：20/20 全數通過（含 `LAW_META`、`isLawReviewDue`、Art. 107 整數 halalas 零尾差守恆、Art. 109–111 `Date.UTC()` 跨日／跨 DST 推算、`[ar, en]` 語系回退、18 語 `directory-names.json`、離線白名單、SW 快取隔離、GoatCounter 與無孤兒控制項）。
- **`stability-lint.mjs sa-ot-leave --strict`**：0 error / 0 warn。
- **`stability-smoke.mjs sa-ot-leave`**：8/8 關全綠。
- **獨立唯讀評審團 2.1（實看桌機 `1280×800` EN/AR 與手機 `390×844` EN/AR 截圖）**：
  - **分數**：**94 / 100**（零 P0 / P1，R105 / R110 / R099 / R053 / R127 / R130 / R170 全數 Pass）
  - **雙端指標**：桌機 `shRatio = 1.23`（≤ 1.25）、手機 `shRatio = 1.39–1.49`（≤ 1.6）、頂列 `44px`（≤ 56px）、雙語零水平溢位。
  - **已補齊評審團建議之 P2 打磨**：`.right-col` 加入 `max-height: calc(100dvh - 24px); overflow-y: auto;`；手機切至 `Statement` 分頁時隱藏 `#mobileLiveBar` 防重複顯示；`.sub-details summary` 與 `.toast-undo` 補齊 `min-height: var(--tap-min)`（44px）。

## 18 語系公開清單一句話自然簡介草稿（R040）

- **en**: Calculate Saudi Labor Law Art. 107 overtime (100% full + 50% basic wage) and 21/30-day annual leave encashment locally in SAR.
- **zh-TW**: 依沙烏地阿拉伯勞工法計算 150% 加班費（全薪 100%＋底薪 50%）與 21／30 天未休年假折現，支援 A4 結算表列印。
- **zh-CN**: 按沙特劳动法计算 150% 加班费（全薪 100%+底薪 50%）与 21/30 天未休年假折现，支持 A4 结算表打印。
- **ja**: サウジアラビア労働法に基づき残業代（満額100%＋基本給50%）と年休21/30日分の精算額をSARでオフライン試算。
- **ko**: 사우디 노동법 제107조 초과근무(총임금 100%+기본급 50%) 및 21/30일 연차 미사용 수당을 SAR로 오프라인 계산합니다.
- **es**: Calcula horas extra (100% salario total + 50% básico) y liquidación de 21/30 días de vacaciones según la ley laboral saudí en SAR.
- **pt**: Calcule horas extras (100% salário total + 50% básico) e férias não gozadas (21/30 dias) pela lei trabalhista saudita em SAR.
- **fr**: Calculez les heures supplémentaires (100 % salaire total + 50 % de base) et l'indemnité de congés (21/30 j) selon le droit saoudien.
- **de**: Berechnet Überstunden (100 % Voll- + 50 % Grundlohn) und Urlaubsabgeltung (21/30 Tage) nach saudi-arabischem Arbeitsrecht in SAR.
- **it**: Calcola straordinari (100% paga piena + 50% base) e monetizzazione ferie (21/30 giorni) secondo la legge saudita sul lavoro in SAR.
- **ru**: Расчет сверхурочных (100% полного + 50% базового оклада) и компенсации отпуска (21/30 дней) по трудовому праву Саудовской Аравии.
- **tr**: Suudi İş Kanunu'na göre fazla mesai (%100 tam + %50 temel ücret) ve 21/30 günlük yıllık izin ücretini SAR olarak hesaplayın.
- **ar**: احسب أجر العمل الإضافي (100% من الأجر الفعلي + 50% من الأساسي) وبدل الإجازة السنوية (21/30 يوماً) وفق نظام العمل السعودي محلياً.
- **hi**: सऊदी श्रम कानून अनुच्छेद 107 के अनुसार 150% ओवरटाइम और 21/30 दिन के वार्षिक अवकाश नकदीकरण की ऑफलाइन गणना करें।
- **bn**: সৌদি শ্রম আইন অনুযায়ী ১৫০% ওভারটাইম (পূর্ণ ১০০% + মূল ৫০%) এবং ২১/৩০ দিনের বার্ষিক ছুটির নগদায়ন অফলাইনে হিসাব করুন।
- **id**: Hitung lembur (100% upah penuh + 50% pokok) dan kompensasi cuti tahunan 21/30 hari sesuai hukum ketenagakerjaan Saudi dalam SAR.
- **vi**: Tính lương làm thêm giờ (100% lương thực nhận + 50% cơ bản) và tiền phép năm 21/30 ngày theo Luật Lao động Ả Rập Xê Út bằng SAR.
- **th**: คำนวณค่าล่วงเวลา (ค่าจ้างเต็ม 100% + พื้นฐาน 50%) และค่าชดเชยวันลาพักร้อน 21/30 วันตามกฎหมายแรงงานซาอุดีอาระเบียแบบออฟไลน์

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-28T03:01:58.375Z
- **GitHub 儲存庫**：https://github.com/peterkuo/sa-ot-leave（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/sa-ot-leave/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs sa-ot-leave --sync --queue` 投遞至 `webApps` 待合批收錄。

## v002 `calculator-kit` 同位取代與無損遷移（A 軌）

- **版本**：`v002`（`version.js = 'v002'`，承接原 `origin/main` `v001` 進一版；`revision = '2.0.0'`）
- **遷移範圍**：以 `calculator-kit` 單倉自洽核心（`calc-kit.js`、`calc-descriptor.js`、`tools/calculator-kit/*`、`tools/oracles/index.json`、`tools/batch-profile.json`、`tools/batch-probes.mjs`）完全取代 `calc.js` 手寫計算引擎；`calc.js` 轉為薄轉接層並保留既有完整匯出介面。
- **既有增量保留**：完整承接並昇華原未提交 `v002` 候選 `SA-OT-LEAVE-P2-001`（負加班時數撤回保護），推廣至全部 4 個主數值欄位（`basicSar`、`allowancesSar`、`otHours`、`leaveDays`）＋折疊區 `leaveTakenDays`；移除舊 IIFE `display:none` 補丁，改採原地 `—` 撤回＋雙語 `role="alert"`＋停用 Print/Copy/CSV＋不寫入髒值至 `localStorage`。
- **法規對齊（R0 `LAW-SPEC.md`）**：`check-law-spec.mjs sa-ot-leave --require-r0-verified` 通過（`R0-VERIFIED`）。保守保留既有 `reviewDue: '2027-01-01'`（不因換代自動順延至 `LAW-SPEC.md` 的 `'2027-01-15'`）；`timeZone: 'Asia/Riyadh'`；`officialUrl` 指向 HRSD 勞工法規專頁；`sources` 標註 S1/S2。
- **Parity Matrix**：
  - `preserved`：月底薪／固定津貼／Art. 107（100% 全薪＋50% 底薪、零尾差拆項）／齋戒月 6 小時（Art. 98）／150% 底薪差額提示／Art. 109–111（21/30 天折現、`÷30`）／UTC 起迄日應休天數推算／預設範例與快選 Chips／`[ar, en]` 雙語 RTL 與阿拉伯數字 `٠-٩`・`٫` 輸入／A4 列印／複製摘要／UTF-8 BOM CSV 公式注入防護／`LAW_META` 黃色警示條／Help 彈窗與 `sw.js` 快取隔離／`sa-ot-leave.state.v1` 與 `sa-ot-leave.language` 儲存鍵。
  - `improved`：全欄位嚴格撤回（`SA-OT-LEAVE-P2-001`）、R202 全域 `[hidden]` 列印防護（`stability-lint` 既有 1 WARN 歸零）、`sa-ot-leave.state.v1` 遇損毀或未來 `schemaVersion > 1` 拒絕覆寫。
- **驗收結果（全綠）**：
  - **三方對拍**（舊 `ef61178` × 新 `calculator-kit` × 獨立 Oracle）：**2,019 / 2,019 零差異**、**13 / 13 Oracle 驗證通過**、**6,057 / 6,057 守恆不變量通過**、0 regression / 0 unresolved。
  - **突變測試與遷移回退演練**：8 / 8 適用突變全數攔截；雙向 `v1 → v2 → 編輯 → 回退 v1 → 編輯 → 再升 v2` 與損毀／未來版號保護全綠。
  - **`node --test tools/verify.mjs`**：**23 / 23 通過**（原 20 項全保留＋新增 Oracle/lockfile、嚴格撤回、v1 相容與 CSV 防護 3 項）。
  - **`verify-calc-app.mjs sa-ot-leave --require-law-spec --smoke`**：全綠（16 編譯產物 byte-for-byte 一致、13 Oracles、7 R230 probes、`stability-lint --strict` **0 error / 0 warn**、`stability-smoke` **8/8 關**）。
  - **Chrome 雙端截圖自評（評審團 2.1）**：**95 / 100**（0 P0 / 0 P1）。桌機 `1280×800` EN/AR `shRatio = 1.24`、`headerH = 44px`、零溢位；手機 `390×844` EN/AR `shRatio = 1.40–1.41`、`headerH = 44px`、`tinyButtons = []`、Statement 隱藏 `#mobileLiveBar`；`-5` 撤回與按 `20h` 恢復、阿拉伯數字 `٦٬٠٠٠`、`@media print` 隱藏防護與 `file://offline.html` 實測全綠。
- **發布紀錄**：待本回合提交推送與投遞 `directory-queue` 後補記。
