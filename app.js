'use strict';

const el = id => document.getElementById(id);
const storageKey = 'sa-ot-leave.language';
const stateKey = 'sa-ot-leave.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const FIELD_SPECS = Object.freeze([
  { id: 'basicSalary', key: 'basicSar', max: MAX_SAR, rangeKey: 'errRangeMoney' },
  { id: 'allowances', key: 'allowancesSar', max: MAX_SAR, rangeKey: 'errRangeMoney' },
  { id: 'otHours', key: 'otHours', max: MAX_HOURS, rangeKey: 'errRangeOt' },
  { id: 'leaveDays', key: 'leaveDays', max: MAX_LEAVE_DAYS, rangeKey: 'errRangeLeave' }
]);

const ACTION_BTN_IDS = ['printBtn', 'copySummaryBtn', 'exportCsvBtn'];
const VALUE_IDS = [
  'derivedFullVal', 'derivedDailyVal', 'derivedOtRateVal',
  'otInlineVal', 'leaveInlineVal', 'mobileHeroTotal',
  'heroTotal', 'heroOtSub', 'heroLeaveSub',
  'stmtBasicVal', 'stmtAllowVal', 'stmtFullVal',
  'stmtOtBaseVal', 'stmtOtPremVal', 'stmtOtTotalVal',
  'stmtLeaveVal', 'stmtGrandTotalVal'
];

let storageBlocked = false;
let state = loadState();
let drafts = createDraftsFromState(state);
let activeTab = 'calc';
let undoSnapshot = null;
let toastTimer = 0;

function createDraftsFromState(s) {
  return {
    basicSar: fmtDec(s.basicSar),
    allowancesSar: fmtDec(s.allowancesSar),
    otHours: fmtDec(s.otHours),
    leaveDays: fmtDec(s.leaveDays),
    leaveTakenDays: fmtDec(s.leaveTakenDays)
  };
}

function isWorkInProgress() {
  return state.basicSar > 0 || state.allowancesSar > 0 || state.otHours > 0 || state.leaveDays > 0;
}

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? (options.canUndo ? 4200 : 1900);
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (undoBtn) {
    undoBtn.hidden = !options.canUndo;
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeState(SAMPLE_INPUT);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      storageBlocked = true;
      return normalizeState(SAMPLE_INPUT);
    }
    if (typeof parsed.schemaVersion === 'number' && parsed.schemaVersion > 1) {
      storageBlocked = true;
      return normalizeState(SAMPLE_INPUT);
    }
    return normalizeState(parsed);
  } catch {
    storageBlocked = true;
    return normalizeState(SAMPLE_INPUT);
  }
}

function saveState() {
  if (storageBlocked) return;
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode restrictions.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function fmtNum(halalas) {
  return (halalas / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function fmtSar(halalas, code) {
  const n = fmtNum(halalas);
  return code === 'ar' ? `${n} ر.س` : `SAR ${n}`;
}

function fmtDec(val) {
  const n = Number(val) || 0;
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
}

function fillTemplate(str, vars) {
  let out = String(str ?? '');
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll(`{${k}}`, String(v));
  }
  return out;
}

function resolveFieldErrorMessage(parsed, rangeKey, t) {
  if (parsed.status === 'missing') return t.errRequired;
  if (parsed.status === 'outOfRange') return t[rangeKey];
  if (parsed.reason === 'negative-not-allowed') return t.errNegative;
  if (parsed.reason === 'excess-precision') return t.errDecimals;
  return t.errFormat;
}

function validateMainDrafts(t) {
  const errors = new Map();
  for (const spec of FIELD_SPECS) {
    const parsed = parseStrictDecimalInput(drafts[spec.key], { max: spec.max, allowEmpty: false });
    if (parsed.status !== 'ok') {
      errors.set(spec.id, resolveFieldErrorMessage(parsed, spec.rangeKey, t));
    }
  }
  return errors;
}

function syncFieldErrors(errors) {
  for (const spec of FIELD_SPECS) {
    const field = el(spec.id);
    if (!field) continue;
    const errId = `${spec.id}Error`;
    const msg = errors.get(spec.id);
    let node = el(errId);
    if (msg) {
      if (!node) {
        node = document.createElement('small');
        node.id = errId;
        node.className = 'field-error';
        node.setAttribute('role', 'alert');
        field.insertAdjacentElement('afterend', node);
      }
      node.textContent = msg;
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-errormessage', errId);
    } else {
      if (node) node.remove();
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-errormessage');
    }
  }
}

function setActionsEnabled(enabled) {
  for (const id of ACTION_BTN_IDS) {
    const btn = el(id);
    if (btn) btn.disabled = !enabled;
  }
}

function setRetractedView(t, errors) {
  setActionsEnabled(false);
  for (const id of VALUE_IDS) {
    const node = el(id);
    if (!node) continue;
    node.textContent = '—';
    node.classList.add('is-retracted');
  }
  for (const id of ['stmtBasicBasis', 'stmtFullBasis', 'stmtOtBaseBasis', 'stmtOtPremBasis', 'stmtOtTotalBasis', 'stmtLeaveBasis']) {
    const node = el(id);
    if (node) node.textContent = '—';
  }
  const cmpNode = el('allowanceCompareNote');
  if (cmpNode) {
    cmpNode.hidden = false;
    cmpNode.className = 'retracted-note';
    cmpNode.textContent = t.retractedNote;
  }
  for (const btn of document.querySelectorAll('[data-basic]')) {
    btn.setAttribute('aria-pressed', String(!errors.has('basicSalary') && Number(btn.dataset.basic) === Number(normalizeLocaleDigits(drafts.basicSar).replaceAll(',', ''))));
  }
  for (const btn of document.querySelectorAll('[data-ot]')) {
    btn.setAttribute('aria-pressed', String(!errors.has('otHours') && Number(btn.dataset.ot) === Number(normalizeLocaleDigits(drafts.otHours).replaceAll(',', ''))));
  }
  for (const btn of document.querySelectorAll('[data-leave]')) {
    btn.setAttribute('aria-pressed', String(!errors.has('leaveDays') && Number(btn.dataset.leave) === Number(normalizeLocaleDigits(drafts.leaveDays).replaceAll(',', ''))));
  }
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'sa-ot-leave', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

function setTab(tab) {
  activeTab = tab === 'statement' ? 'statement' : 'calc';
  const isCalc = activeTab === 'calc';
  el('tabCalc').setAttribute('aria-selected', String(isCalc));
  el('tabStatement').setAttribute('aria-selected', String(!isCalc));
  el('panelCalc').classList.toggle('is-active', isCalc);
  el('panelStatement').classList.toggle('is-active', !isCalc);
  const liveBar = el('mobileLiveBar');
  if (liveBar) liveBar.hidden = !isCalc;
}

function syncInputsFromState() {
  drafts = createDraftsFromState(state);
  el('basicSalary').value = drafts.basicSar;
  el('allowances').value = drafts.allowancesSar;
  el('otHours').value = drafts.otHours;
  el('leaveDays').value = drafts.leaveDays;
  el('leaveStartDate').value = state.leaveStartDate;
  el('leaveEndDate').value = state.leaveEndDate;
  el('leaveTakenDays').value = drafts.leaveTakenDays;
}

function getStrictSettlement() {
  return evaluateSettlementStrict({
    basicSar: drafts.basicSar,
    allowancesSar: drafts.allowancesSar,
    dailyHours: state.dailyHours,
    otHours: drafts.otHours,
    tenureTier: state.tenureTier,
    leaveDays: drafts.leaveDays,
    leaveStartDate: state.leaveStartDate,
    leaveEndDate: state.leaveEndDate,
    leaveTakenDays: drafts.leaveTakenDays
  });
}

function render() {
  const code = currentLang();
  const t = messages[code];

  const reviewDue = isLawReviewDue();
  el('reviewWarningBanner').hidden = !reviewDue;
  if (reviewDue) {
    el('reviewWarningText').textContent = fillTemplate(t.reviewWarning, { due: LAW_META.reviewDue });
  }

  el('hours8Btn').setAttribute('aria-pressed', String(state.dailyHours === STANDARD_DAILY_HOURS));
  el('hours6Btn').setAttribute('aria-pressed', String(state.dailyHours === RAMADAN_DAILY_HOURS));
  el('tenureUnder5').setAttribute('aria-pressed', String(state.tenureTier === 'under5'));
  el('tenureOver5').setAttribute('aria-pressed', String(state.tenureTier === 'over5'));
  el('stmtLawYear').textContent = LAW_META.taxYear;

  const errors = validateMainDrafts(t);
  syncFieldErrors(errors);

  if (errors.size > 0) {
    setRetractedView(t, errors);
    return;
  }

  const strict = getStrictSettlement();
  if (!strict.actionsAllowed || !strict.result) {
    setRetractedView(t, errors);
    return;
  }

  const res = strict.result;
  setActionsEnabled(true);
  for (const id of VALUE_IDS) {
    const node = el(id);
    if (node) node.classList.remove('is-retracted');
  }

  for (const btn of document.querySelectorAll('[data-basic]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.basic) === res.config.basicSar));
  }
  for (const btn of document.querySelectorAll('[data-ot]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.ot) === res.config.otHours));
  }
  for (const btn of document.querySelectorAll('[data-leave]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.leave) === res.config.leaveDays));
  }

  el('derivedFullVal').textContent = fmtSar(res.fullHalalas, code);
  el('derivedDailyVal').textContent = fmtSar(res.leave.dailyFullHalalas, code);
  el('derivedOtRateVal').textContent = fmtSar(res.ot.hourlyOtRateHalalas, code);

  el('otInlineVal').textContent = fmtSar(res.ot.otTotalHalalas, code);
  el('leaveInlineVal').textContent = fmtSar(res.leave.leavePayHalalas, code);

  const totalText = fmtSar(res.totalSettlementHalalas, code);
  el('mobileHeroTotal').textContent = totalText;
  el('heroTotal').textContent = totalText;
  el('heroOtSub').textContent = fmtSar(res.ot.otTotalHalalas, code);
  el('heroLeaveSub').textContent = fmtSar(res.leave.leavePayHalalas, code);

  el('stmtBasicVal').textContent = fmtNum(res.basicHalalas);
  el('stmtBasicBasis').textContent = fillTemplate(t.basisMonthlyHours, {
    hours: res.ot.dailyHours,
    monthly: res.ot.monthlyHours
  });
  el('stmtAllowVal').textContent = fmtNum(res.allowancesHalalas);
  el('stmtFullVal').textContent = fmtNum(res.fullHalalas);
  el('stmtFullBasis').textContent = fillTemplate(t.basisDailyWage, {
    daily: fmtNum(res.leave.dailyFullHalalas)
  });

  const otHrsStr = fmtDec(res.ot.otHours);
  el('stmtOtBaseVal').textContent = fmtNum(res.ot.otBasePartHalalas);
  el('stmtOtBaseBasis').textContent = fillTemplate(t.basisOtBase, {
    hrs: otHrsStr,
    rate: fmtNum(res.ot.hourlyFullHalalas)
  });
  el('stmtOtPremVal').textContent = fmtNum(res.ot.otPremiumPartHalalas);
  el('stmtOtPremBasis').textContent = fillTemplate(t.basisOtPrem, {
    hrs: otHrsStr,
    rate: fmtNum(res.ot.hourlyBasicHalfHalalas)
  });
  el('stmtOtTotalVal').textContent = fmtNum(res.ot.otTotalHalalas);
  el('stmtOtTotalBasis').textContent = fillTemplate(t.basisOtCombined, {
    hrs: otHrsStr,
    rate: fmtNum(res.ot.hourlyOtRateHalalas)
  });

  el('stmtLeaveVal').textContent = fmtNum(res.leave.leavePayHalalas);
  el('stmtLeaveBasis').textContent = fillTemplate(t.basisLeave, {
    days: fmtDec(res.leave.leaveDays),
    daily: fmtNum(res.leave.dailyFullHalalas),
    tier: res.leave.annualEntitlement
  });
  el('stmtGrandTotalVal').textContent = fmtNum(res.totalSettlementHalalas);

  const cmpNode = el('allowanceCompareNote');
  cmpNode.className = 'compare-note';
  if (res.ot.allowanceLiftHalalas > 0 && res.ot.otHours > 0) {
    cmpNode.hidden = false;
    cmpNode.textContent = fillTemplate(t.allowanceCompareNote, {
      diff: fmtSar(res.ot.allowanceLiftHalalas, code)
    });
  } else {
    cmpNode.hidden = true;
  }
}

function handleDraftInput(key, rawValue, maxVal) {
  drafts[key] = rawValue;
  const parsed = parseStrictDecimalInput(rawValue, { max: maxVal, allowEmpty: false });
  if (parsed.status === 'ok') {
    state = normalizeState({ ...state, [key]: Number(parsed.value) / 100 });
    const strict = getStrictSettlement();
    if (strict.actionsAllowed) saveState();
  }
  render();
}

function copyTextSafe(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(text).then(() => true, () => execCommandCopy(text));
  }
  return Promise.resolve(execCommandCopy(text));
}

function execCommandCopy(text) {
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();
el('tabCalc').onclick = () => setTab('calc');
el('tabStatement').onclick = () => setTab('statement');
el('viewStatementBtn').onclick = () => setTab('statement');

for (const spec of FIELD_SPECS) {
  el(spec.id).oninput = e => handleDraftInput(spec.key, e.target.value, spec.max);
}

el('leaveStartDate').onchange = e => {
  if (isValidIsoDate(e.target.value)) {
    state = normalizeState({ ...state, leaveStartDate: e.target.value });
    saveState();
  }
};
el('leaveEndDate').onchange = e => {
  if (isValidIsoDate(e.target.value)) {
    state = normalizeState({ ...state, leaveEndDate: e.target.value });
    saveState();
  }
};
el('leaveTakenDays').oninput = e => {
  drafts.leaveTakenDays = e.target.value;
  const parsed = parseStrictDecimalInput(e.target.value, { max: MAX_LEAVE_DAYS, allowEmpty: true });
  const errNode = el('leaveTakenDaysError');
  const field = el('leaveTakenDays');
  if (parsed.status !== 'ok') {
    const t = messages[currentLang()];
    let node = errNode;
    if (!node) {
      node = document.createElement('small');
      node.id = 'leaveTakenDaysError';
      node.className = 'field-error';
      node.setAttribute('role', 'alert');
      field.insertAdjacentElement('afterend', node);
    }
    node.textContent = resolveFieldErrorMessage(parsed, 'errRangeLeave', t);
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-errormessage', node.id);
    return;
  }
  if (errNode) errNode.remove();
  field.removeAttribute('aria-invalid');
  field.removeAttribute('aria-errormessage');
  state = normalizeState({ ...state, leaveTakenDays: Number(parsed.value) / 100 });
  saveState();
};

function applyPresetValue(patch) {
  state = normalizeState({ ...state, ...patch });
  for (const [k, v] of Object.entries(patch)) {
    if (Object.hasOwn(drafts, k)) drafts[k] = fmtDec(v);
  }
  const idMap = { basicSar: 'basicSalary', allowancesSar: 'allowances', otHours: 'otHours', leaveDays: 'leaveDays' };
  for (const [k, domId] of Object.entries(idMap)) {
    if (Object.hasOwn(patch, k)) el(domId).value = drafts[k];
  }
  const strict = getStrictSettlement();
  if (strict.actionsAllowed) saveState();
  render();
}

for (const btn of document.querySelectorAll('[data-basic]')) {
  btn.onclick = () => applyPresetValue({ basicSar: Number(btn.dataset.basic) });
}
for (const btn of document.querySelectorAll('[data-ot]')) {
  btn.onclick = () => applyPresetValue({ otHours: Number(btn.dataset.ot) });
}
for (const btn of document.querySelectorAll('[data-leave]')) {
  btn.onclick = () => applyPresetValue({ leaveDays: Number(btn.dataset.leave) });
}

el('hours8Btn').onclick = () => {
  state = normalizeState({ ...state, dailyHours: STANDARD_DAILY_HOURS });
  const strict = getStrictSettlement();
  if (strict.actionsAllowed) saveState();
  render();
};
el('hours6Btn').onclick = () => {
  state = normalizeState({ ...state, dailyHours: RAMADAN_DAILY_HOURS });
  const strict = getStrictSettlement();
  if (strict.actionsAllowed) saveState();
  render();
};
el('tenureUnder5').onclick = () => {
  state = normalizeState({ ...state, tenureTier: 'under5' });
  const strict = getStrictSettlement();
  if (strict.actionsAllowed) saveState();
  render();
};
el('tenureOver5').onclick = () => {
  state = normalizeState({ ...state, tenureTier: 'over5' });
  const strict = getStrictSettlement();
  if (strict.actionsAllowed) saveState();
  render();
};

el('applyAccrualBtn').onclick = () => {
  const t = messages[currentLang()];
  const start = el('leaveStartDate').value;
  const end = el('leaveEndDate').value;
  const takenParsed = parseStrictDecimalInput(el('leaveTakenDays').value, { max: MAX_LEAVE_DAYS, allowEmpty: true });
  if (takenParsed.status !== 'ok') {
    showToast(resolveFieldErrorMessage(takenParsed, 'errRangeLeave', t));
    return;
  }
  const accrued = calculateAccruedLeaveFromDates(start, end, Number(takenParsed.value) / 100);
  if (!accrued.valid) {
    showToast(t.accrualInvalid);
    return;
  }
  undoSnapshot = { ...state };
  state = normalizeState({
    ...state,
    leaveStartDate: start,
    leaveEndDate: end,
    leaveTakenDays: accrued.takenDays,
    tenureTier: accrued.tenureTier,
    leaveDays: accrued.netLeaveDays
  });
  syncInputsFromState();
  const errNode = el('leaveTakenDaysError');
  if (errNode) errNode.remove();
  el('leaveTakenDays').removeAttribute('aria-invalid');
  el('leaveTakenDays').removeAttribute('aria-errormessage');
  const strict = getStrictSettlement();
  if (strict.actionsAllowed) saveState();
  render();
  showToast(fillTemplate(t.accrualApplied, { days: fmtDec(accrued.netLeaveDays), years: accrued.yearsServed }), { canUndo: true });
};

el('loadSampleBtn').onclick = () => {
  const t = messages[currentLang()];
  undoSnapshot = { ...state };
  state = normalizeState(SAMPLE_INPUT);
  syncInputsFromState();
  saveState();
  render();
  showToast(t.sampleLoaded, { canUndo: true });
};

el('resetBtn').onclick = () => {
  const t = messages[currentLang()];
  undoSnapshot = { ...state };
  state = normalizeState({
    ...state,
    basicSar: 0,
    allowancesSar: 0,
    otHours: 0,
    leaveDays: 0,
    leaveTakenDays: 0
  });
  syncInputsFromState();
  const errNode = el('leaveTakenDaysError');
  if (errNode) errNode.remove();
  el('leaveTakenDays').removeAttribute('aria-invalid');
  el('leaveTakenDays').removeAttribute('aria-errormessage');
  saveState();
  render();
  showToast(t.resetDone, { canUndo: true });
};

undoBtn.onclick = () => {
  if (!undoSnapshot) return;
  const t = messages[currentLang()];
  state = normalizeState(undoSnapshot);
  undoSnapshot = null;
  syncInputsFromState();
  saveState();
  render();
  showToast(t.restored);
};

el('printBtn').onclick = () => {
  if (!getStrictSettlement().actionsAllowed) return;
  window.print();
};

el('copySummaryBtn').onclick = async () => {
  const code = currentLang();
  const t = messages[code];
  const strict = getStrictSettlement();
  if (!strict.actionsAllowed || !strict.result) return;
  const res = strict.result;
  const summary = fillTemplate(t.summaryTemplate, {
    basic: fmtSar(res.basicHalalas, code),
    allow: fmtSar(res.allowancesHalalas, code),
    full: fmtSar(res.fullHalalas, code),
    otHrs: fmtDec(res.ot.otHours),
    otRate: fmtSar(res.ot.hourlyOtRateHalalas, code),
    otPay: fmtSar(res.ot.otTotalHalalas, code),
    leaveDays: fmtDec(res.leave.leaveDays),
    daily: fmtSar(res.leave.dailyFullHalalas, code),
    leavePay: fmtSar(res.leave.leavePayHalalas, code),
    total: fmtSar(res.totalSettlementHalalas, code)
  });
  const ok = await copyTextSafe(summary);
  showToast(ok ? t.copied : t.copyFallback);
};

el('exportCsvBtn').onclick = () => {
  const t = messages[currentLang()];
  const strict = getStrictSettlement();
  if (!strict.actionsAllowed || !strict.result) return;
  const csv = buildSettlementCsv(strict.result, {
    item: t.colItem,
    basis: t.colBasis,
    amountSar: t.colAmount,
    basicRow: t.rowBasicWage,
    allowancesRow: t.rowAllowances,
    fullWageRow: t.rowFullWage,
    daily: t.derivedDaily,
    otBaseRow: t.rowOtBase,
    otPremiumRow: t.rowOtPremium,
    otTotalRow: t.rowOtTotal,
    art107: 'Art. 107',
    leaveRow: t.rowLeavePay,
    grandTotalRow: t.rowGrandTotal
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', 'sa-ot-leave-statement.csv');
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(t.csvExported);
};

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    const ok = await copyTextSafe(summary);
    showToast(ok ? t.shareCopied : t.shareFailed);
  };
}

syncInputsFromState();
translate();
