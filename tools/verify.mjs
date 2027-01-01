import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const calc = createRequire(import.meta.url)('../calc.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('(A)-class SA-only ar + en languages, complete labels and primary language fallback', () => {
  assert.deepEqual(Object.keys(messages).sort(), ['ar', 'en']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], lang + ' ' + field);
  }
  assert.equal(detectLanguage(['ar-SA', 'en-US']), 'ar');
  assert.equal(detectLanguage(['en-GB', 'ar']), 'en');
  assert.equal(detectLanguage(['pl-PL', 'ar']), 'en');
  assert.equal(detectLanguage(['zh-TW', 'ar']), 'en');
  assert.equal(detectLanguage([], 'ar'), 'ar');
  assert.match(read('index.html'), /data-region="SA"/);
  assert.match(read('app.js'), /dir\s*=\s*code\s*===\s*'ar'\s*\?\s*'rtl'\s*:\s*'ltr'/);
});

test('LAW_META constant and reviewDue cross-year warning check (R130)', () => {
  assert.equal(calc.LAW_META.region, 'SA');
  assert.ok(calc.LAW_META.taxYear);
  assert.ok(calc.LAW_META.effectiveFrom);
  assert.ok(calc.LAW_META.reviewDue);
  assert.ok(calc.LAW_META.authority);
  assert.match(calc.LAW_META.officialUrl, /^https:\/\//);
  assert.equal(calc.isLawReviewDue(new Date('2026-12-28T00:00:00Z')), false);
  assert.equal(calc.isLawReviewDue(new Date('2027-01-01T00:00:00Z')), false);
  assert.equal(calc.isLawReviewDue(new Date('2027-01-02T00:00:00Z')), true);
});

test('Saudi Art. 107 overtime and Art. 109-111 leave encashment zero-drift integer halalas checks', () => {
  // Basic 6,000 + Allowances 2,000 = Full 8,000 SAR, 20 OT hours @ 8h/day (240h/mo)
  // Full hourly = 8000 / 240 = 33.3333 SAR; 50% basic hourly = 3000 / 240 = 12.50 SAR
  // OT pay for 20h = (16000 + 6000) * 20 / 480 = 916.6667 -> 916.67 SAR (91667 halalas)
  // Leave pay for 15 days = 8000 * 15 / 30 = 4000.00 SAR (400000 halalas)
  const sample = calc.evaluateSettlement(calc.SAMPLE_INPUT);
  assert.equal(sample.basicHalalas, 600_000);
  assert.equal(sample.allowancesHalalas, 200_000);
  assert.equal(sample.fullHalalas, 800_000);
  assert.equal(sample.ot.otTotalHalalas, 91_667);
  assert.equal(sample.ot.otBasePartHalalas + sample.ot.otPremiumPartHalalas, sample.ot.otTotalHalalas);
  assert.equal(sample.leave.leavePayHalalas, 400_000);
  assert.equal(sample.totalSettlementHalalas, 491_667);

  // Zero allowances: OT = exact 150% basic hourly rate
  // Basic 6,000 SAR, 16 OT hours -> 25/hr * 1.5 * 16 = 600.00 SAR (60,000 halalas)
  const noAllow = calc.evaluateSettlement({ basicSar: 6000, allowancesSar: 0, otHours: 16, leaveDays: 0 });
  assert.equal(noAllow.ot.otTotalHalalas, 60_000);
  assert.equal(noAllow.ot.allowanceLiftHalalas, 0);

  // Ramadan 6h/day (180h/mo): Basic 9,000, Allowances 0, 12 OT hrs -> 50 * 1.5 * 12 = 900.00 SAR
  const ramadan = calc.evaluateSettlement({ basicSar: 9000, allowancesSar: 0, dailyHours: 6, otHours: 12, leaveDays: 30, tenureTier: 'over5' });
  assert.equal(ramadan.ot.monthlyHours, 180);
  assert.equal(ramadan.ot.otTotalHalalas, 90_000);
  assert.equal(ramadan.leave.leavePayHalalas, 900_000);
  assert.equal(ramadan.totalSettlementHalalas, 990_000);

  // Date.UTC accrual across DST boundaries (2025-01-01 to 2025-12-31 = 365 days -> 21.00 days)
  const oneYear = calc.calculateAccruedLeaveFromDates('2025-01-01', '2025-12-31', 5);
  assert.equal(oneYear.valid, true);
  assert.equal(oneYear.serviceDays, 365);
  assert.equal(oneYear.tenureTier, 'under5');
  assert.equal(oneYear.accruedDays, 21);
  assert.equal(oneYear.netLeaveDays, 16);

  // 6 years service: first 5 yrs @ 21/yr (105d) + 1 yr @ 30/yr (30d) = 135 days
  const sixYears = calc.calculateAccruedLeaveFromDates('2020-01-01', '2025-12-29', 100);
  assert.equal(sixYears.valid, true);
  assert.equal(sixYears.tenureTier, 'over5');
  assert.ok(sixYears.accruedDays >= 134.9 && sixYears.accruedDays <= 135.2);

  // Invalid date range & boundary clamping
  const badDates = calc.calculateAccruedLeaveFromDates('2026-05-01', '2026-04-01', 0);
  assert.equal(badDates.valid, false);
  assert.equal(calc.parseNumberInput('٦٠٠٠٫٥'), 6000.5);
  assert.equal(calc.escapeCsvCell('=SUM(A1)'), "'=SUM(A1)");
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  const release = read('version.js').trim().match(/^const RELEASE = '(v(?:\d{3}|[1-9]\d{3,}))';$/)?.[1];
  assert.ok(release, 'Unrecognized version.js');
  assert.ok(html.includes(read('version.js').trim()));
  const homeUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/?$/;
  const feedbackUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?/;
  const staticHtml = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, m => m.slice(0, m.indexOf('>') + 1))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const badRefs = [];
  for (const m of staticHtml.matchAll(/<([a-zA-Z][\w:-]*)\b([^>]*)>/g)) {
    const tag = m[1].toLowerCase();
    for (const am of m[2].matchAll(/\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
      const val = (am[2] ?? am[3] ?? am[4] ?? '').trim();
      if (!val || val.startsWith('#') || val.startsWith('data:') || val.startsWith('blob:')) continue;
      if (tag === 'a' && am[1].toLowerCase() === 'href' && (homeUrlRe.test(val) || feedbackUrlRe.test(val))) continue;
      badRefs.push(`${tag}[${am[1]}=${val}]`);
    }
  }
  assert.deepEqual(badRefs, [], 'Unexpected external/local href or src in offline.html');
  assert.doesNotMatch(staticHtml, /google-site-verification/i);
  assert.doesNotMatch(html, /goatcounter/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;lang=en"/);
  const indexHtml = read('index.html');
  const fbVerMatch = /https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"'<>]*?(?:\?|&amp;|&)v=(v\d{3,})/.exec(indexHtml);
  if (fbVerMatch) assert.equal(fbVerMatch[1], release, 'feedback ?v= must match version.js (R142)');
  assert.match(indexHtml, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
  assert.doesNotMatch(indexHtml.replace(/<dialog\b[\s\S]*?<\/dialog>/, ''), /id="moreApps"|https:\/\/peterkuo\.github\.io\/webApps\//);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(indexHtml, /href="\.\/offline\.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), { document: {
    addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
    getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
  } });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url), url);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking', 'latest', 'updated', 'updateFailed', 'checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true, false]) {
    const link = { href: './offline.html' };
    const urls = [];
    runInNewContext(read('version.js') + '\n' + read('download.js'), {
      document: { getElementById: () => link, addEventListener() {} },
      installedMode: true, window: { caches: {} }, navigator: { serviceWorker: { ready: Promise.resolve({ scope: 'https://example.org/app/' }) } },
      caches: { match: async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      } },
      URL: { createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; } }
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match: async () => version(installed),
    addAll: async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = { registration: { scope: 'https://example.org/app/' },
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting() {}, clients: { claim() {} } };
  runInNewContext(read('sw.js'), { self, Request: class {},
    caches: { open: async () => cache, keys: async () => ['webapp:https://example.org/other/:manual'] },
    fetch: async url => { calls.push(url); return version(online); } });
  let ready;
  const event = { waitUntil(p) { ready = p; }, ports: [{ postMessage: n => replies.push(n) }] };
  for (const stage of ['install', 'activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2, 3, 4]) {
    events.message({ ...event, data: 'check-and-update' });
    await ready;
  }
  assert.deepEqual(calls, ['./version.js', './version.js', 'install', './version.js', 'install']);
  assert.deepEqual(replies, [2, 3, null]);
  assert.equal(installed, 3);
});

test('only a click checks for updates and reloads only when dialog is open', async () => {
  for (const dialogOpen of [true, false]) {
    let checks = 0, reloads = 0;
    const hint = { dataset: { text: 'browserUpdates' } };
    const elements = { update: {}, updateStatus: { dataset: {} }, language: { addEventListener() {} } };
    const document = { documentElement: { lang: 'en' }, visibilityState: 'visible',
      getElementById: id => elements[id],
      querySelector: q => q === '[data-text="browserUpdates"]' ? hint : q === 'dialog' ? { open: dialogOpen } : null };
    const active = { postMessage(message, [port]) {
      assert.equal(message, 'check-and-update');
      checks++;
      port.postMessage(10);
    } };
    const navigator = { standalone: true, serviceWorker: { controller: active, register: async () => ({}), ready: Promise.resolve({ active }) } };
    runInNewContext(read('site.js'), { document, navigator, messages, RELEASE: 'v009',
      matchLanguage: () => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location: { protocol: 'https:', search: '', reload: () => reloads++ } });
    assert.equal(hint.dataset.text, 'updates');
    assert.equal(hint.textContent, messages.en.updates);
    assert.equal(checks, 0);
    await elements.update.onclick();
    assert.equal(checks, 1);
    assert.equal(reloads, dialogOpen ? 1 : 0);
    assert.equal(elements.updateStatus.textContent, messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names cover all 18 languages', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(),
    'en zh-TW zh-CN ja ko es pt fr de it ru tr ar hi bn id vi th'.split(' ').sort());
  validateDirectoryNames(names, 'sa-ot-leave');
});

test('browser launches advance independently from installed windows, including offline retries', async () => {
  const scope = 'https://example.org/app/';
  const events = {}, state = { manual: 1, browser: 1 };
  let online = 2, checks = 0, broken = false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key => ({
      match: async () => version(state[mode(key)]),
      addAll: async () => { if (broken) throw Error('offline'); state[mode(key)] = online; }
    }),
    match: async (file, { cacheName }) => new Response('<head></head><script src="./app.js"></script>' + state[mode(cacheName)])
  };
  const self = { registration: { scope }, addEventListener(k, fn) { events[k] = fn; } };
  runInNewContext(read('sw.js'), { self, caches, Request: class {}, Response, URL, setTimeout, clearTimeout,
    fetch: async () => { checks++; return version(online); } });
  async function open(search) {
    let result;
    events.fetch({ request: { url: scope + search, mode: 'navigate', method: 'GET' }, respondWith(p) { result = p; } });
    return (await result).text();
  }
  assert.match(await open('?lang=ar'), /navigator.standalone/);
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 0);
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 1);
  online = 3; broken = true;
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 2);
  broken = false;
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 2);
  assert.match(await open('?__launch=browser'), /__assets=browser.*3$/);
  assert.deepEqual(state, { manual: 1, browser: 3 });
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/sa-ot-leave/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location: new URL(url), navigator: { onLine: online }, window: { self, top: frame ? {} : self },
      document, fetch: (u, options) => { hits.push([new URL(u), options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length, 0);
    document.visibilityState = 'visible';
    for (let i = 0; i < 2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ar&room=private#private', 'index.html']) {
    const hits = simulate(entry + suffix);
    assert.equal(hits.length, 1);
    const [[u, options]] = hits;
    assert.equal(u.origin + u.pathname, 'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()], ['p', 't', 'rnd']);
    assert.equal(u.searchParams.get('p'), '/sa-ot-leave/');
    assert.equal(u.searchParams.get('t'), 'sa-ot-leave');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'origin');
  }
  for (const addr of ['file:///sa-ot-leave/index.html', 'http://localhost/sa-ot-leave/',
    'https://example.org/sa-ot-leave/', entry + 'other.html', entry + 'offline.html', entry + 'nested/']) {
    assert.equal(simulate(addr).length, 0);
  }
  assert.equal(simulate(entry, false).length, 0);
  assert.equal(simulate(entry, true, true).length, 0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page, /src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker, /\.\/history\//);
  assert.doesNotMatch(read('offline.html'), /id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle', 'pastCurrent', 'pastHint', 'openPast', 'savePast', 'pastAll',
        'pastLoading', 'pastEmpty', 'pastUnavailable']) assert.ok(t[key]?.trim(), key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version, /^v\d{3,}$/);
  for (const { version, date, commit } of rows) {
    assert.match(version, /^v\d{3,}$/);
    assert.ok(!blocked.includes(version), version + ' is blocked');
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit, /^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number > 0 && number < previous);
    previous = number;
    const file = version + '.html';
    files.push(file);
    const html = read('history/' + file);
    assert.ok(html.includes("const RELEASE = '" + version + "';"));
    assert.match(html, /Content-Security-Policy.*default-src 'none'/);
    assert.match(html, /MIT License/);
    assert.doesNotMatch(html, /serviceWorker|goatcounter|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/(?:localStorage\.\w+|indexedDB\.open)\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:sa-ot-leave:" + version + ":' + "), file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(), files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html.replace('</body>', '<script>fetch(url)</script></body>'), version, license));
  assert.throws(() => fixedHTML(html, version, ''));
  assert.throws(() => fixedHTML(html.replace('</body>', '<script>localStorage.clear()</script></body>'), version, license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('calculator-kit descriptor, lockfile and independent Oracles match 100%', async () => {
  const { createCalculatorEngine } = await import('./calculator-kit/runtime/engine.mjs');
  const descriptor = JSON.parse(read('tools/calculator-kit/descriptor.json'));
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  const lock = JSON.parse(read('tools/calculator-kit/calculator-kit.lock.json'));
  assert.equal(descriptor.id, 'sa-ot-leave');
  assert.equal(lock.schemaVersion, '1.0.0');
  assert.equal(calc.LAW_META.region, descriptor.LAW_META.region);
  assert.equal(calc.LAW_META.reviewDue, '2027-01-01');
  const engine = createCalculatorEngine(descriptor);
  for (const oc of oracleDoc.cases) {
    const out = engine.evaluate(oc.input, oc.evaluationDate ? { evaluationDate: oc.evaluationDate } : {});
    assert.equal(out.actionsAllowed, true, `Oracle ${oc.id} failed: ${out.reason}`);
    for (const [k, exp] of Object.entries(oc.expected)) {
      const raw = out.snapshot.outputs[k];
      const got = typeof raw === 'bigint' ? raw.toString() : raw;
      assert.equal(got, exp, `Oracle ${oc.id}.${k}: got ${got}, want ${exp}`);
    }
  }
});

test('strict retraction blocks negative, empty, excess-precision and over-limit drafts (SA-OT-LEAVE-P2-001)', () => {
  const badCases = [
    { ...calc.SAMPLE_INPUT, otHours: '-5' },
    { ...calc.SAMPLE_INPUT, otHours: '' },
    { ...calc.SAMPLE_INPUT, otHours: '1000.01' },
    { ...calc.SAMPLE_INPUT, otHours: '1.234' },
    { ...calc.SAMPLE_INPUT, basicSar: '-1' },
    { ...calc.SAMPLE_INPUT, basicSar: '1,5' },
    { ...calc.SAMPLE_INPUT, allowancesSar: '1000000.01' },
    { ...calc.SAMPLE_INPUT, leaveDays: '365.01' }
  ];
  for (const bad of badCases) {
    const res = calc.evaluateSettlementStrict(bad);
    assert.equal(res.actionsAllowed, false, `Expected retraction for ${JSON.stringify(bad)}`);
    assert.equal(res.result, null);
    assert.equal(res.snapshot, null);
  }
  // Arabic-Indic digits and grouping normalize cleanly and recover
  const arOk = calc.evaluateSettlementStrict({ ...calc.SAMPLE_INPUT, basicSar: '٦٬٠٠٠', allowancesSar: '٢٬٠٠٠', otHours: '٢٠', leaveDays: '١٥' });
  assert.equal(arOk.actionsAllowed, true);
  assert.equal(arOk.result.totalSettlementHalalas, 491_667);
  // Exact conservation across edge cases
  for (const otHours of ['0', '0.01', '0.02', '13.37', '999.99', '1000']) {
    const ok = calc.evaluateSettlementStrict({ ...calc.SAMPLE_INPUT, basicSar: '7333.33', allowancesSar: '2111.11', otHours });
    assert.equal(ok.actionsAllowed, true);
    assert.equal(ok.result.ot.otBasePartHalalas + ok.result.ot.otPremiumPartHalalas, ok.result.ot.otTotalHalalas);
    assert.equal(ok.result.ot.otTotalHalalas + ok.result.leave.leavePayHalalas, ok.result.totalSettlementHalalas);
  }
});

test('non-destructive v1 state compatibility, corrupt-storage guard and rollback roundtrip', () => {
  const v1State = {
    schemaVersion: 1,
    basicSar: 7200,
    allowancesSar: 2400,
    dailyHours: 6,
    otHours: 12.5,
    tenureTier: 'over5',
    leaveDays: 22.5,
    leaveStartDate: '2020-01-01',
    leaveEndDate: '2026-06-30',
    leaveTakenDays: 10
  };
  const norm = calc.normalizeState(v1State);
  assert.deepEqual(norm, v1State);

  // Verify app.js blocks overwriting corrupt or future schemaVersion storage
  const appSrc = read('app.js');
  assert.match(appSrc, /stateKey\s*=\s*'sa-ot-leave\.state\.v1'/);
  assert.match(appSrc, /schemaVersion\s*>\s*1/);
  assert.match(appSrc, /if\s*\(storageBlocked\)\s*return;/);
  assert.match(read('index.html'), /src="\.\/calc-kit\.js"/);
  assert.match(read('index.html'), /src="\.\/calc-descriptor\.js"/);
  assert.match(read('sw.js'), /'\.\/calc-kit\.js'/);
  assert.match(read('sw.js'), /'\.\/calc-descriptor\.js'/);
  assert.match(read('calc.js'), /calc-kit\.js/);
  assert.match(read('calc.js'), /calc-descriptor\.js/);

  // Verify CSV formula injection escaping and BOM
  const csv = calc.buildSettlementCsv(calc.evaluateSettlement(v1State), {
    item: '=ITEM', basis: 'Basis', amountSar: 'SAR',
    basicRow: 'Basic', allowancesRow: 'Allow', fullWageRow: 'Full',
    daily: 'Daily', otBaseRow: 'OT Base', otPremiumRow: 'OT Prem',
    otTotalRow: 'OT Total', art107: 'Art. 107', leaveRow: 'Leave', grandTotalRow: 'Total'
  });
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes("'=ITEM"));
});
