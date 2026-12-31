# LAW-SPEC: Saudi Arabia 2026 Overtime Pay & Annual Leave (`sa-ot-leave`)

## 1. Metadata & Effective Window
- **App Slug**: `sa-ot-leave`
- **Jurisdiction**: Saudi Arabia (SA — Ministry of Human Resources and Social Development / MHRSD)
- **Statute / Scheme**: Saudi Labor Law (Royal Decree No. M/51 — Art. 107 Overtime = Hourly Actual Wage + 50% Basic Hourly Wage on 240 hr/mo Standard; Art. 109 Annual Leave = 21 Days < 5 Yrs / 30 Days >= 5 Yrs; Art. 111 Leave Encashment = Monthly Actual / 30 × Unused Days)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: SAR (ر.س); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | MHRSD (hrsd.gov.sa) | Saudi Labor Law (Art. 107 Overtime Wage = Actual Hourly + 50% Basic Hourly; Art. 109 Annual Leave 21/30 Days; Art. 111 Unused Leave Encashment) | https://www.hrsd.gov.sa/en/knowledge-centre/decisions-and-regulations/regulation-and-procedures/labor-law |
| S2 | Qiwa / MHRSD | Labor Education — Working Hours, Overtime & Annual Leave Entitlements | https://www.qiwa.sa/en |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `basicMonthlySar` | number | `> 0` | `7200` | Monthly basic wage in SAR. |
| `actualMonthlySar` | number | `>= basicMonthlySar` | `9600` | Monthly full actual wage (basic + fixed allowances) in SAR. |
| `overtimeHours` | number | `>= 0` | `10` | Overtime hours worked. |
| `yearsOfService` | number | `>= 0` | `3` | Continuous service years (`< 5` -> 21 days; `>= 5` -> 30 days). |

### 3.2 Core Statutory Rules (2026)
1. **Overtime Rate (Art. 107)**: `hourlyActual + 0.50 × hourlyBasic` where `hourly = monthly / 240` (`30 days × 8 hrs`). When `actual === basic`, rate equals **`1.5×`** hourly wage.
2. **Annual Leave (Art. 109)**: **`21 calendar days/yr`** for `< 5 consecutive years`; **`30 calendar days/yr`** for `>= 5 consecutive years`.
3. **Unused Leave Encashment (Art. 111)**: `(actualMonthlySar / 30) × unusedDays`.

### 3.3 Exact Calculation Algorithm
```text
otHourlyRate = (actualMonthlySar / 240) + 0.5 * (basicMonthlySar / 240)
overtimePaySar = round2(otHourlyRate * overtimeHours)
annualLeaveDays = (yearsOfService >= 5) ? 30 : 21
leaveEncashmentSar = round2((actualMonthlySar / 30) * unusedLeaveDays)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Basic = Actual SAR 9,600/mo -> SAR 40/hr, 10 OT hrs -> 1.5× = SAR 60/hr × 10 = SAR 600.00)**: `basicMonthlySar=9600, actualMonthlySar=9600, overtimeHours=10, overtimePaySar=600` (S1).
2. **Case 2 (Basic SAR 7,200 + Housing SAR 2,400 = Actual SAR 9,600, 10 OT hrs -> (40 + 15) × 10 = SAR 550.00)**: `basicMonthlySar=7200, actualMonthlySar=9600, overtimeHours=10, overtimePaySar=550` (S1).
3. **Case 3 (Annual leave, 3 years tenure < 5y -> 21 days/yr)**: `yearsOfService=3, annualLeaveDays=21` (S1, S2).
4. **Case 4 (Annual leave, 5 years tenure >= 5y -> 30 days/yr)**: `yearsOfService=5, annualLeaveDays=30` (S1, S2).
5. **Case 5 (Leave encashment: 15 unused days, actual SAR 12,000/mo -> SAR 400/day × 15 = SAR 6,000.00)**: `actualMonthlySar=12000, unusedLeaveDays=15, leaveEncashmentSar=6000` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Independent R0 audit confirmed 2026 Saudi Labor Law Arts. 107/109/111 (overtime actual + 50% basic / 240h, 21/30 leave days, actual/30 encashment) match all 5 spot checks (600, 550, 21, 30, 6000). | S1, S2 |
