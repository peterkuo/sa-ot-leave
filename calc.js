'use strict';

// Saudi Labor Law (Royal Decree No. M/51, amended by Royal Decree No. M/44)
// Article 107: Overtime = 100% full hourly wage + 50% basic hourly wage
// Articles 109 & 111: Annual leave = 21 days (< 5 years) or 30 days (>= 5 years), encashed on full wage.
// All monetary calculations use integer halalas (1 SAR = 100 halalas) to avoid floating-point drift.

const LAW_META = Object.freeze({
  region: 'SA',
  taxYear: '2025-2026',
  effectiveFrom: '2025-02-19',
  reviewDue: '2027-01-01',
  authority: 'Saudi Ministry of Human Resources and Social Development (HRSD)',
  officialUrl: 'https://www.hrsd.gov.sa/'
});

const DAYS_PER_MONTH = 30;
const STANDARD_DAILY_HOURS = 8;
const RAMADAN_DAILY_HOURS = 6;
const LEAVE_DAYS_UNDER_5 = 21;
const LEAVE_DAYS_OVER_5 = 30;
const MAX_SAR = 1_000_000;
const MAX_HOURS = 1_000;
const MAX_LEAVE_DAYS = 365;

const SAMPLE_INPUT = Object.freeze({
  basicSar: 6000,
  allowancesSar: 2000,
  dailyHours: STANDARD_DAILY_HOURS,
  otHours: 20,
  tenureTier: 'under5',
  leaveDays: 15,
  leaveStartDate: '2026-01-01',
  leaveEndDate: '2026-09-18',
  leaveTakenDays: 0
});

function toHalalas(sar) {
  const n = Number(sar);
  if (!Number.isFinite(n)) return 0;
  const clamped = Math.min(MAX_SAR, Math.max(0, n));
  return Math.round(clamped * 100);
}

function clampDecimal(val, max, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(0, Math.round(n * 100) / 100));
}

function parseNumberInput(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
  const cleaned = String(raw ?? '').trim().replaceAll(',', '').replaceAll('٬', '');
  if (!cleaned) return 0;
  // Support Arabic-Indic digits (٠-٩)
  const normalized = cleaned.replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace('٫', '.');
  const n = Number(normalized);
  return Number.isFinite(n) ? n : NaN;
}

function isValidIsoDate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return utc.getUTCFullYear() === y && utc.getUTCMonth() === m - 1 && utc.getUTCDate() === d;
}

function parseUtcDateMs(str) {
  if (!isValidIsoDate(str)) return null;
  const [y, m, d] = str.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function isLawReviewDue(referenceDate = new Date()) {
  const d = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(d.getTime())) return false;
  const todayUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const dueUtc = parseUtcDateMs(LAW_META.reviewDue);
  return dueUtc !== null && todayUtc > dueUtc;
}

function normalizeState(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const basicSar = clampDecimal(src.basicSar, MAX_SAR, SAMPLE_INPUT.basicSar);
  const allowancesSar = clampDecimal(src.allowancesSar, MAX_SAR, SAMPLE_INPUT.allowancesSar);
  const dailyHours = Number(src.dailyHours) === RAMADAN_DAILY_HOURS ? RAMADAN_DAILY_HOURS : STANDARD_DAILY_HOURS;
  const otHours = clampDecimal(src.otHours, MAX_HOURS, SAMPLE_INPUT.otHours);
  const tenureTier = src.tenureTier === 'over5' ? 'over5' : 'under5';
  const leaveDays = clampDecimal(src.leaveDays, MAX_LEAVE_DAYS, SAMPLE_INPUT.leaveDays);
  const leaveStartDate = isValidIsoDate(src.leaveStartDate) ? src.leaveStartDate : SAMPLE_INPUT.leaveStartDate;
  const leaveEndDate = isValidIsoDate(src.leaveEndDate) ? src.leaveEndDate : SAMPLE_INPUT.leaveEndDate;
  const leaveTakenDays = clampDecimal(src.leaveTakenDays, MAX_LEAVE_DAYS, 0);
  return {
    schemaVersion: 1,
    basicSar,
    allowancesSar,
    dailyHours,
    otHours,
    tenureTier,
    leaveDays,
    leaveStartDate,
    leaveEndDate,
    leaveTakenDays
  };
}

function calculateOvertime(basicHalalas, allowancesHalalas, otHours, dailyHours = STANDARD_DAILY_HOURS) {
  const fullHalalas = basicHalalas + allowancesHalalas;
  const hours = clampDecimal(otHours, MAX_HOURS, 0);
  const dHours = dailyHours === RAMADAN_DAILY_HOURS ? RAMADAN_DAILY_HOURS : STANDARD_DAILY_HOURS;
  const monthlyHours = DAYS_PER_MONTH * dHours;

  const otHundredths = Math.round(hours * 100);
  // Art. 107: full hourly wage + 50% basic hourly wage
  const otTotalHalalas = Math.round(((2 * fullHalalas + basicHalalas) * otHundredths) / (2 * monthlyHours * 100));
  const otBasePartHalalas = Math.round((fullHalalas * otHundredths) / (monthlyHours * 100));
  const otPremiumPartHalalas = otTotalHalalas - otBasePartHalalas;

  // Comparison against naive 150% basic-only calculation
  const otBasic150Halalas = Math.round((3 * basicHalalas * otHundredths) / (2 * monthlyHours * 100));
  const allowanceLiftHalalas = otTotalHalalas - otBasic150Halalas;

  const hourlyFullHalalas = Math.round(fullHalalas / monthlyHours);
  const hourlyBasicHalfHalalas = Math.round(basicHalalas / (2 * monthlyHours));
  const hourlyOtRateHalalas = Math.round((2 * fullHalalas + basicHalalas) / (2 * monthlyHours));

  return {
    dailyHours: dHours,
    monthlyHours,
    otHours: hours,
    hourlyFullHalalas,
    hourlyBasicHalfHalalas,
    hourlyOtRateHalalas,
    otBasePartHalalas,
    otPremiumPartHalalas,
    otTotalHalalas,
    otBasic150Halalas,
    allowanceLiftHalalas
  };
}

function calculateLeaveEncashment(fullHalalas, leaveDays, tenureTier = 'under5') {
  const days = clampDecimal(leaveDays, MAX_LEAVE_DAYS, 0);
  const tier = tenureTier === 'over5' ? 'over5' : 'under5';
  const annualEntitlement = tier === 'over5' ? LEAVE_DAYS_OVER_5 : LEAVE_DAYS_UNDER_5;
  const dailyFullHalalas = Math.round(fullHalalas / DAYS_PER_MONTH);
  const leaveDaysHundredths = Math.round(days * 100);
  const leavePayHalalas = Math.round((fullHalalas * leaveDaysHundredths) / (DAYS_PER_MONTH * 100));

  return {
    tenureTier: tier,
    annualEntitlement,
    leaveDays: days,
    dailyFullHalalas,
    leavePayHalalas
  };
}

function calculateAccruedLeaveFromDates(startDateStr, endDateStr, takenDaysInput = 0) {
  const startMs = parseUtcDateMs(startDateStr);
  const endMs = parseUtcDateMs(endDateStr);
  if (startMs === null || endMs === null || endMs < startMs) {
    return { valid: false, serviceDays: 0, yearsServed: 0, tenureTier: 'under5', accruedDays: 0, takenDays: 0, netLeaveDays: 0 };
  }
  const MS_PER_DAY = 86_400_000;
  const serviceDays = Math.round((endMs - startMs) / MS_PER_DAY) + 1;
  const yearsServed = serviceDays / 365;
  const fiveYearDays = 5 * 365;
  let accruedDaysRaw = 0;
  let tenureTier = 'under5';
  if (serviceDays <= fiveYearDays) {
    accruedDaysRaw = (serviceDays / 365) * LEAVE_DAYS_UNDER_5;
  } else {
    tenureTier = 'over5';
    accruedDaysRaw = (5 * LEAVE_DAYS_UNDER_5) + ((serviceDays - fiveYearDays) / 365) * LEAVE_DAYS_OVER_5;
  }
  const accruedDays = Math.round(accruedDaysRaw * 100) / 100;
  const takenDays = clampDecimal(takenDaysInput, MAX_LEAVE_DAYS, 0);
  const netLeaveDays = Math.min(MAX_LEAVE_DAYS, Math.max(0, Math.round((accruedDays - takenDays) * 100) / 100));
  return {
    valid: true,
    serviceDays,
    yearsServed: Math.round(yearsServed * 100) / 100,
    tenureTier,
    accruedDays,
    takenDays,
    netLeaveDays
  };
}

function evaluateSettlement(input = {}) {
  const cfg = normalizeState(input);
  const basicHalalas = toHalalas(cfg.basicSar);
  const allowancesHalalas = toHalalas(cfg.allowancesSar);
  const fullHalalas = basicHalalas + allowancesHalalas;

  const ot = calculateOvertime(basicHalalas, allowancesHalalas, cfg.otHours, cfg.dailyHours);
  const leave = calculateLeaveEncashment(fullHalalas, cfg.leaveDays, cfg.tenureTier);
  const totalSettlementHalalas = ot.otTotalHalalas + leave.leavePayHalalas;

  return {
    config: cfg,
    basicHalalas,
    allowancesHalalas,
    fullHalalas,
    ot,
    leave,
    totalSettlementHalalas
  };
}

function escapeCsvCell(value) {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? "'" + raw : raw;
  return /[",\r\n]/.test(safe) ? '"' + safe.replaceAll('"', '""') + '"' : safe;
}

function buildSettlementCsv(result, labels) {
  const fmt = halalas => (halalas / 100).toFixed(2);
  const rows = [
    [labels.item, labels.basis, labels.amountSar],
    [labels.basicRow, `${result.config.dailyHours}h/day`, fmt(result.basicHalalas)],
    [labels.allowancesRow, labels.fixedMonthly, fmt(result.allowancesHalalas)],
    [labels.fullWageRow, `${labels.daily}: ${fmt(result.leave.dailyFullHalalas)}`, fmt(result.fullHalalas)],
    [labels.otBaseRow, `${result.ot.otHours} h × ${fmt(result.ot.hourlyFullHalalas)}`, fmt(result.ot.otBasePartHalalas)],
    [labels.otPremiumRow, `${result.ot.otHours} h × 50% Basic`, fmt(result.ot.otPremiumPartHalalas)],
    [labels.otTotalRow, `${result.ot.otHours} h (${labels.art107})`, fmt(result.ot.otTotalHalalas)],
    [labels.leaveRow, `${result.leave.leaveDays} d (${result.leave.annualEntitlement} d/yr)`, fmt(result.leave.leavePayHalalas)],
    [labels.grandTotalRow, LAW_META.taxYear, fmt(result.totalSettlementHalalas)]
  ];
  return '\uFEFF' + rows.map(r => r.map(escapeCsvCell).join(',')).join('\r\n') + '\r\n';
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    DAYS_PER_MONTH,
    STANDARD_DAILY_HOURS,
    RAMADAN_DAILY_HOURS,
    LEAVE_DAYS_UNDER_5,
    LEAVE_DAYS_OVER_5,
    SAMPLE_INPUT,
    toHalalas,
    clampDecimal,
    parseNumberInput,
    isValidIsoDate,
    parseUtcDateMs,
    isLawReviewDue,
    normalizeState,
    calculateOvertime,
    calculateLeaveEncashment,
    calculateAccruedLeaveFromDates,
    evaluateSettlement,
    escapeCsvCell,
    buildSettlementCsv
  };
}
