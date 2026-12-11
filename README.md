# Expansion Radar · Volopay

An internal growth-intelligence tool that finds **Indian specialty healthcare chains expanding their network** of clinics, diagnostic centres or treatment facilities. It verifies each expansion signal and ranks prospects with an explainable score. It also prepares personalized outreach drafts.

**Hypothesis:** a new facility needs procurement, vendor payments, expense approvals and decentralized spending *before* it opens. A recent, sourced expansion announcement is the best time to start a conversation about spend management.

> **Data integrity:** this repository contains **no real prospect data**. `data/prospects.json` is empty until the researched dataset is added. `data/demo.json` is **fictional** demonstration data. Its company names start with "Demo", its people are "Sample Person", its URLs point to `example.com`, and the app shows a warning banner while it is loaded.

---

## Features

| Area | What it does |
|---|---|
| **Landing page** (`/`) | Product summary, workflow, scoring model, and a live preview of the top-scored prospects |
| **Overview** (`/overview`) | Researched companies, verified buying signals, high-priority prospects and prepared drafts, all calculated from the dataset. Also shows priority distribution, latest triggers, segments and evidence coverage |
| **Prospects** (`/prospects`) | Table with search (`/`), filters (segment, priority, verification, trigger type), sortable columns and filtered CSV export |
| **Detail panel** | Overview, verified announcement and source, inferred financial needs, centralized-finance evidence, decision-maker and source, why now, Volopay products, score breakdown and outreach drafts. **Verified** facts have solid borders and green tags. **Inferred** content has dashed amber borders. `J`/`K` moves between prospects and `Esc` closes the panel |
| **Outreach** (`/outreach`) | Tracks the 5 first-touch / 1 day-5 follow-up / 1 objection targets. Email and LinkedIn drafts with a 300-character LinkedIn limit, copy-to-clipboard, regenerate from template, ready flag and CSV export. **Nothing is ever sent** |
| **Import & export** (`/data`) | JSON or CSV import (drag and drop) with validation warnings, then Replace or Merge (by `id`). Exports CSV with scores, full JSON or a blank CSV template. Can also reset the data |
| **Methodology** (`/methodology`) | Claude research prompt (copyable), scoring rules, verification checklist and rerun steps |
| **Command palette** | `⌘K` / `Ctrl+K` to jump to pages or companies |

Stack: Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · local JSON · localStorage. No external APIs, no database.

---

## Local setup

Requires Node.js 20.9+.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. In development, login is skipped unless you set credentials (see below).

Other scripts:

```bash
npm test          # unit tests: scoring, CSV round-trip, import validation, outreach templates
```

```bash
npm run lint
```

```bash
npm run build && npm start
```

Login is optional. If `REVIEWER_USERNAME` and `REVIEWER_PASSWORD` are set, every page asks for them. If they are not set, the site is open to anyone with the link. To test the login locally, copy `.env.example` to `.env.local` and set the values there.

---

## Adding the researched dataset

Choose one:

1. **Bundle it (all reviewers see it):** save the dataset as `data/prospects.json` (format below), commit it to the **private** repo and redeploy.
2. **Import in the browser:** go to Import & export and drop the JSON or CSV file. Data is stored only in that browser's localStorage.

**Mock data for testing:** `data/mock-prospects.csv` holds 20 fictional companies (all named "Mock …", with `example.com` URLs) in the import format, covering high, medium and low scores and every verification state. Import it on the Import & export page to try the CSV workflow. Never use it for outreach.

JSON format: `{ "prospects": [...], "outreach": [...] }` or a plain array of prospects. The full field list is in `src/lib/types.ts`, and `data/demo.json` shows a working example. For CSV, download the blank template from Import & export. Nested data is flattened into columns such as `need_procurement`, `need_procurement_basis`, `finance_signal_1` and `finance_signal_1_url`, and products are separated with `|`.

Import never invents data. Rows without a company are skipped, unknown trigger types become `indirect_signal`, and a warning is shown for every missing source.

---

## Qualification score (100 points)

Implemented in [`src/lib/scoring.ts`](src/lib/scoring.ts). **Missing or unsourced evidence earns 0.**

| Criterion | Max | Rules |
|---|---|---|
| Expansion trigger strength | 30 | Funded expansion 30 · multi-facility 24 · single facility 15 · indirect signal 8 · no source URL 0 |
| Trigger recency | 20 | ≤ 90 days 20 · ≤ 180 days 14 · ≤ 12 months 8 · older, future-dated, missing or unsourced 0 |
| Volopay product relevance | 25 | Procurement 7 · vendor payments 6 · expense approvals 6 · decentralized spend 6 (each needs a stated basis) |
| Centralized financial operations | 15 | 2+ sourced signals 15 · 1 sourced signal 8 · none 0 |
| Decision-maker verification | 10 | Name + designation + source URL 10 · otherwise 0 |

Priority: **High ≥ 75**, Medium 50–74, Low < 50.
Verification status: **Verified** = sourced and dated trigger plus a sourced decision-maker. **Partial** = only one of the two. **Unverified** = neither.
**Verified buying signal** (Overview KPI) = a trigger with a summary, a source URL and a valid date.

---

## Research methodology

1. **Research:** run the Claude prompt from the Methodology page (also in `src/lib/methodology.ts`) with web search turned on. It asks for primary sources, a strict JSON schema and `null` instead of guesses.
2. **Verify:** open every source URL and confirm what it says, including facility count, cities and date. Confirm the finance decision-maker's current role on the company site, in a filing or on LinkedIn, or set it to `null`. Every inferred need must name the verified fact it rests on.
3. **Score and review:** import the file, then spot-check the score breakdown for the top 5.
4. **Outreach:** generate drafts. Templates in `src/lib/outreach.ts` use only dataset fields. Edit the drafts and fact-check them, then copy and send them from your own inbox or LinkedIn.

### Rerun next month

1. Run the prompt again, adjusting the date window and segments if needed.
2. Verify the new records using the checklist.
3. Import & export → Import → **Merge** to update existing companies by `id`, or **Replace** to start over.
4. Export CSV and JSON. Commit the JSON as `data/prospects.json` if reviewers should see it.

---

## Deployment (Vercel)

1. Push this repository to a **private** GitHub repository.
2. Import it in Vercel. The framework (Next.js) is detected automatically.
3. Optional: to require a login, set `REVIEWER_USERNAME` and `REVIEWER_PASSWORD` under Settings → Environment Variables (Production and Preview), then redeploy.
4. Deploy, then share the URL and the credentials **separately**, and only with authorized reviewers.

Any Node host works as well:

```bash
npm ci && npm run build && REVIEWER_USERNAME=... REVIEWER_PASSWORD=... npm start
```

### Access control and privacy

- `src/proxy.ts` (the Next.js 16 replacement for middleware) puts **HTTP Basic Auth in front of every request**, including `/_next/static` bundles, so the bundled dataset can't be fetched without credentials. **This only applies when both variables are set.** Without them the deployment is public, so set them before you commit real prospect data.
- Pages send `noindex, nofollow` (meta tag and `X-Robots-Tag`) and `Referrer-Policy: no-referrer`.
- Keep the GitHub repo **private**. `.env*` files are git-ignored except `.env.example`.
- For stronger protection on Vercel, also turn on **Deployment Protection** (Vercel Authentication), which limits access to members of your Vercel team.
- Browser imports and edits stay in that browser's localStorage. Nothing is sent to any server.

---

## Project structure (quick edits in an interview)

```
data/prospects.json            researched dataset (empty until supplied)
data/demo.json                 fictional demo data
src/lib/types.ts               data model
src/lib/scoring.ts             scoring rules: change points/thresholds here
src/lib/outreach.ts            draft templates and targets (5 / 1 / 1)
src/lib/methodology.ts         research prompt, verification and rerun text
src/lib/csv.ts                 CSV columns, parse/serialize
src/lib/importer.ts            JSON/CSV validation
src/lib/store.tsx              localStorage-backed store
src/app/page.tsx               landing page
src/app/(app)/*/page.tsx       overview, prospects, outreach, data, methodology
public/brand/                  logo.png (mark + wordmark), mark.png (icon) · src/app/icon.png = favicon
src/components/                Brand (logo), Shell (sidebar + ⌘K), ProspectPanel, ui primitives, icons
src/proxy.ts                   Basic Auth for reviewers
tests/lib.test.ts              unit tests
```

Common changes:
- **Scoring weights:** edit `TRIGGER_POINTS`, `NEED_POINTS` or the recency thresholds in `scoring.ts`. The Methodology page and the landing-page criteria list read from the same constants or match them.
- **High-priority threshold:** `priorityFor()` in `scoring.ts`.
- **Message copy:** `generateDraft()` in `outreach.ts`.
- **Brand color:** `--color-accent` in `src/app/globals.css`.
