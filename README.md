# Saudi OT 150% & Leave Pay

An offline-first Saudi Labor Law calculator for **Article 107 overtime pay** (`100%` full hourly wage + `50%` basic hourly wage) and **Articles 109–111 annual leave encashment** (`21 days/year` under 5 years of service, `30 days/year` from 5 years onward, settled at the full daily wage), outputting an A4 printable settlement estimate in Saudi Riyal (SAR).

- **Scope**: Kingdom of Saudi Arabia (`data-region="SA"`), 2025–2026 law cycle (`HRSD`).
- **Bilingual UI (Beta)**: Arabic (`ar`, full RTL layout) and English (`en`), with unsupported browser languages falling back to English.
- **Zero-drift arithmetic**: All monetary values are computed in integer halalas (`1 SAR = 100 halalas`), and date-based leave accrual uses `Date.UTC()` to eliminate DST drift.
- **100% Local & Offline**: Zero external CDNs, zero uploads, single-file `offline.html` download, and CSV export with UTF-8 BOM and spreadsheet formula-injection protection.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/sa-ot-leave/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone `offline.html` snapshot.

## Development

Use Node.js 22.15+ or 24+ and Git from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs . --strict
node ../webapp-kit/tools/stability-smoke.mjs .
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
