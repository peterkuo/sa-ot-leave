'use strict';

// Saudi Labor Law (Royal Decree No. M/51, amended by Royal Decree No. M/44)
// Article 107: Overtime = 100% full hourly wage + 50% basic hourly wage
// Articles 109 & 111: Annual leave = 21 days (< 5 years) or 30 days (>= 5 years), encashed on full wage.
// Single source of truth: delegates all deterministic BigInt arithmetic to calculator-kit.

const _calcRuntime = (() => {
  if (typeof module !== 'undefined' && module.exports) {
    return {
      kit: require('./calc-kit.js'),
      descriptor: require('./calc-descriptor.js')
    };
  }
  return {
    kit: globalThis.CalculatorKit,
    descriptor: globalThis.CalculatorDescriptor
  };
})();

const _kit = _calcRuntime.kit;
const _descriptor = _calcRuntime.descriptor;
const _engine = _kit.createCalculatorEngine(_descriptor);
const _params = _descriptor.params[_descriptor.ruleSets[0].paramsRef];

const _dm = _descriptor.LAW_META;
const LAW_META = Object.freeze({
  ..._dm,
  region: _dm.region,
  taxYear: _dm.taxYear,
  effectiveFrom: _dm.effectiveFrom,
  reviewDue: _dm.reviewDue,
  authority: _dm.authority,
  officialUrl: _dm.officialUrl
});

const DAYS_PER_MONTH = Number(_params.daysPerMonth);
const STANDARD_DAILY_HOURS = Number(_params.standardDailyHours);
const RAMADAN_DAILY_HOURS = Number(_params.ramadanDailyHours);
const LEAVE_DAYS_UNDER_5 = Number(_params.leaveUnder5);
const LEAVE_DAYS_OVER_5 = Number(_params.leaveOver5);
const MAX_SAR = Number(_params.maxSarHalalas) / 100;
const MAX_HOURS = Number(_params.maxOtHundredths) / 100;
const MAX_LEAVE_DAYS = Number(_params.maxLeaveHundredths) / 100;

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

function normalizeLocaleDigits(raw) {
  return String(raw ?? '')
    .trim()
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replaceAll('٫', '.')
    .replaceAll('٬', ',');
}

function toMinorNumberString(val) {
  if (val === undefined || val === null) return '';
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return 'invalid';
    if (Number.isInteger(val)) return String(val);
    return val.toFixed(2).replace(/\.?0+$/, '');
  }
  return normalizeLocaleDigits(val);
}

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

function parseStrictDecimalInput(raw, { max = MAX_SAR, allowEmpty = false } = {}) {
  const normalized = normalizeLocaleDigits(raw);
  if (!normalized) {
    return allowEmpty
      ? { status: 'ok', value: 0n, reason: null }
      : { status: 'missing', value: null, reason: 'empty' };
  }
  const maxMinor = BigInt(Math.round(max * 100));
  return _kit.parseStrictInputNumber(normalized, {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: true,
    signed: false,
    min: 0n,
    max: maxMinor
  });
}

function parseNumberInput(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
  const normalized = normalizeLocaleDigits(raw);
  if (!normalized) return 0;
  const parsed = _kit.parseStrictInputNumber(normalized, {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: true,
    signed: true
  });
  if (parsed.status !== 'ok') return NaN;
  return _kit.toSafeIntegerOrThrow(parsed.value) / 100;
}

function isValidIsoDate(str) {
  return _kit.parseStrictIsoDate(str).status === 'ok';
}

function parseUtcDateMs(str) {
  const parsed = _kit.parseStrictIsoDate(str);
  if (parsed.status !== 'ok') return null;
  return parsed.value.dayIndex * 86_400_000;
}

function isLawReviewDue(referenceDate = new Date()) {
  const d = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(d.getTime())) return false;
  return _kit.checkLawReviewDue(LAW_META, d).due;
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

function _mapOutputsToSettlement(cfg, o) {
  const num = key => _kit.toSafeIntegerOrThrow(o[key]);
  return {
    config: cfg,
    basicHalalas: num('basicHalalas'),
    allowancesHalalas: num('allowancesHalalas'),
    fullHalalas: num('fullHalalas'),
    ot: {
      dailyHours: num('dailyHours'),
      monthlyHours: num('monthlyHours'),
      otHours: cfg.otHours,
      hourlyFullHalalas: num('hourlyFullHalalas'),
      hourlyBasicHalfHalalas: num('hourlyBasicHalfHalalas'),
      hourlyOtRateHalalas: num('hourlyOtRateHalalas'),
      otBasePartHalalas: num('otBasePartHalalas'),
      otPremiumPartHalalas: num('otPremiumPartHalalas'),
      otTotalHalalas: num('otTotalHalalas'),
      otBasic150Halalas: num('otBasic150Halalas'),
      allowanceLiftHalalas: num('allowanceLiftHalalas')
    },
    leave: {
      tenureTier: cfg.tenureTier,
      annualEntitlement: num('annualEntitlement'),
      leaveDays: cfg.leaveDays,
      dailyFullHalalas: num('dailyFullHalalas'),
      leavePayHalalas: num('leavePayHalalas')
    },
    totalSettlementHalalas: num('totalSettlementHalalas')
  };
}

function evaluateSettlementStrict(rawInput = {}, options = {}) {
  const src = rawInput && typeof rawInput === 'object' ? rawInput : {};
  const kitInput = {
    basicSar: toMinorNumberString(src.basicSar),
    allowancesSar: toMinorNumberString(src.allowancesSar),
    dailyHours: String(Number(src.dailyHours) === RAMADAN_DAILY_HOURS ? RAMADAN_DAILY_HOURS : STANDARD_DAILY_HOURS),
    otHours: toMinorNumberString(src.otHours),
    tenureTier: src.tenureTier === 'over5' ? 'over5' : 'under5',
    leaveDays: toMinorNumberString(src.leaveDays),
    leaveStartDate: isValidIsoDate(src.leaveStartDate) ? src.leaveStartDate : SAMPLE_INPUT.leaveStartDate,
    leaveEndDate: isValidIsoDate(src.leaveEndDate) ? src.leaveEndDate : SAMPLE_INPUT.leaveEndDate,
    leaveTakenDays: toMinorNumberString(src.leaveTakenDays ?? '0')
  };
  const evalRes = _engine.evaluate(kitInput, options);
  if (!evalRes.actionsAllowed || !evalRes.snapshot) {
    return {
      actionsAllowed: false,
      status: evalRes.status,
      errorField: evalRes.errorField,
      reason: evalRes.reason,
      result: null,
      snapshot: null
    };
  }
  const o = evalRes.snapshot.outputs;
  const cfg = normalizeState({
    basicSar: _kit.toSafeIntegerOrThrow(o.basicHalalas) / 100,
    allowancesSar: _kit.toSafeIntegerOrThrow(o.allowancesHalalas) / 100,
    dailyHours: _kit.toSafeIntegerOrThrow(o.dailyHours),
    otHours: Number(kitInput.otHours.replaceAll(',', '')),
    tenureTier: kitInput.tenureTier,
    leaveDays: Number(kitInput.leaveDays.replaceAll(',', '')),
    leaveStartDate: kitInput.leaveStartDate,
    leaveEndDate: kitInput.leaveEndDate,
    leaveTakenDays: kitInput.leaveTakenDays ? Number(kitInput.leaveTakenDays.replaceAll(',', '')) : 0
  });
  return {
    actionsAllowed: true,
    status: 'ok',
    errorField: null,
    reason: null,
    result: _mapOutputsToSettlement(cfg, o),
    snapshot: evalRes.snapshot
  };
}

function evaluateSettlement(input = {}) {
  const cfg = normalizeState(input);
  const strict = evaluateSettlementStrict(cfg);
  if (!strict.actionsAllowed) {
    throw new RangeError(`Settlement evaluation failed: ${strict.errorField} (${strict.reason})`);
  }
  return strict.result;
}

function calculateOvertime(basicHalalas, allowancesHalalas, otHours, dailyHours = STANDARD_DAILY_HOURS) {
  const res = evaluateSettlement({
    basicSar: Math.max(0, Number(basicHalalas) || 0) / 100,
    allowancesSar: Math.max(0, Number(allowancesHalalas) || 0) / 100,
    otHours,
    dailyHours,
    leaveDays: 0
  });
  return res.ot;
}

function calculateLeaveEncashment(fullHalalas, leaveDays, tenureTier = 'under5') {
  const res = evaluateSettlement({
    basicSar: Math.max(0, Number(fullHalalas) || 0) / 100,
    allowancesSar: 0,
    otHours: 0,
    leaveDays,
    tenureTier
  });
  return res.leave;
}

function calculateAccruedLeaveFromDates(startDateStr, endDateStr, takenDaysInput = 0) {
  if (!isValidIsoDate(startDateStr) || !isValidIsoDate(endDateStr)) {
    return { valid: false, serviceDays: 0, yearsServed: 0, tenureTier: 'under5', accruedDays: 0, takenDays: 0, netLeaveDays: 0 };
  }
  const takenStr = typeof takenDaysInput === 'string' ? normalizeLocaleDigits(takenDaysInput) : toMinorNumberString(clampDecimal(takenDaysInput, MAX_LEAVE_DAYS, 0));
  const evalRes = _engine.evaluate({
    basicSar: '0',
    allowancesSar: '0',
    dailyHours: '8',
    otHours: '0',
    tenureTier: 'under5',
    leaveDays: '0',
    leaveStartDate: startDateStr,
    leaveEndDate: endDateStr,
    leaveTakenDays: takenStr || '0'
  });
  const o = evalRes.outputs;
  if (o.accrualServiceDays.status !== 'ok' || o.accruedDaysHundredths.status !== 'ok') {
    return { valid: false, serviceDays: 0, yearsServed: 0, tenureTier: 'under5', accruedDays: 0, takenDays: 0, netLeaveDays: 0 };
  }
  const takenClamped = clampDecimal(parseNumberInput(takenStr), MAX_LEAVE_DAYS, 0);
  const netValue = o.accrualNetLeaveDaysHundredths.status === 'ok'
    ? _kit.toSafeIntegerOrThrow(o.accrualNetLeaveDaysHundredths.value) / 100
    : 0;
  return {
    valid: true,
    serviceDays: _kit.toSafeIntegerOrThrow(o.accrualServiceDays.value),
    yearsServed: _kit.toSafeIntegerOrThrow(o.accrualYearsHundredths.value) / 100,
    tenureTier: o.accrualTenureTier.value,
    accruedDays: _kit.toSafeIntegerOrThrow(o.accruedDaysHundredths.value) / 100,
    takenDays: takenClamped,
    netLeaveDays: netValue
  };
}

function escapeCsvCell(value) {
  return _kit.formatCsvCell({ kind: 'text', value });
}

function buildSettlementCsv(result, labels) {
  const fmt = halalas => (halalas / 100).toFixed(2);
  const numCell = halalas => ({ kind: 'validated-number', minor: BigInt(halalas), digits: 2 });
  const textCell = value => ({ kind: 'text', value });
  const rows = [
    [textCell(labels.item), textCell(labels.basis), textCell(labels.amountSar)],
    [textCell(labels.basicRow), textCell(`${result.config.dailyHours}h/day`), numCell(result.basicHalalas)],
    [textCell(labels.allowancesRow), textCell(labels.fixedMonthly), numCell(result.allowancesHalalas)],
    [textCell(labels.fullWageRow), textCell(`${labels.daily}: ${fmt(result.leave.dailyFullHalalas)}`), numCell(result.fullHalalas)],
    [textCell(labels.otBaseRow), textCell(`${result.ot.otHours} h × ${fmt(result.ot.hourlyFullHalalas)}`), numCell(result.ot.otBasePartHalalas)],
    [textCell(labels.otPremiumRow), textCell(`${result.ot.otHours} h × 50% Basic`), numCell(result.ot.otPremiumPartHalalas)],
    [textCell(labels.otTotalRow), textCell(`${result.ot.otHours} h (${labels.art107})`), numCell(result.ot.otTotalHalalas)],
    [textCell(labels.leaveRow), textCell(`${result.leave.leaveDays} d (${result.leave.annualEntitlement} d/yr)`), numCell(result.leave.leavePayHalalas)],
    [textCell(labels.grandTotalRow), textCell(LAW_META.taxYear), numCell(result.totalSettlementHalalas)]
  ];
  return _kit.serializeCsvWithBom(rows);
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    DAYS_PER_MONTH,
    STANDARD_DAILY_HOURS,
    RAMADAN_DAILY_HOURS,
    LEAVE_DAYS_UNDER_5,
    LEAVE_DAYS_OVER_5,
    MAX_SAR,
    MAX_HOURS,
    MAX_LEAVE_DAYS,
    SAMPLE_INPUT,
    normalizeLocaleDigits,
    toHalalas,
    clampDecimal,
    parseStrictDecimalInput,
    parseNumberInput,
    isValidIsoDate,
    parseUtcDateMs,
    isLawReviewDue,
    normalizeState,
    calculateOvertime,
    calculateLeaveEncashment,
    calculateAccruedLeaveFromDates,
    evaluateSettlementStrict,
    evaluateSettlement,
    escapeCsvCell,
    buildSettlementCsv
  };
}
