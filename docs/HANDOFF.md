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
