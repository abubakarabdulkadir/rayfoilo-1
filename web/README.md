# RAYFOLIO: Next.js redesign

> **Give Your Money A Job.** Behavioural money discipline for Nigerian earners.

This is a ground-up redesign of `../rayfolio_complete_project` (a single 600 KB HTML file plus a Python server), rebuilt on **Next.js 16 (App Router) + Tailwind CSS v4 + Motion**. The concept, copy, brand colours and logo are kept. The layout, typography, motion and code structure are new.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

No backend or API keys needed. Data is stored in the browser (`localStorage`, key `rayfolio:v3`), so each device starts fresh.

## What's in it

| Route | Purpose |
| --- | --- |
| `/` | Marketing site: hero, manifesto, 4-step method, feature bento, score explainer, plans, FAQ |
| `/signup`, `/signin` | Account (stage 1 of 6) |
| `/onboarding` | AI allocation from **two questions** (budget + occupation) → plan review → validation → plan setup |
| `/app` | Dashboard: balance, discipline score, next step, wallets, spending, activity |
| `/app/wallets` | Fund, spend, move, edit wallets & sub-wallets, "Fund to plan" |
| `/app/transactions` | Filterable ledger with statuses, CSV export |
| `/app/goals` | Goals with contribution frequency (no dates) |
| `/app/income` | Inflow consistency & sources |
| `/app/exchange` | Zero-fee inter-account exchange + 8-currency calculator |
| `/app/insights` | Discipline Score pillars, proactive guidance, anti-gaming rules |
| `/app/coach` | Offline behavioural coach (RF) |
| `/app/settings` | Profile, accounts, subscription tiers, reset |
| `/new-account` | Add another account (any currency) / recalibrate with AI |

Rules from the original spec that are kept:

- **Date-free:** transactions carry a status, goals a contribution frequency.
- **Planned vs actual:** approving a plan never inflates cash; balances only move on deposit, fund, move or spend.
- **Multi-account isolation:** each account has its own currency, wallets and balances.
- **Overspend without guilt:** reallocate (trade-off), log an exception, or adjust the plan.
- **Non-wealth score:** the 0–100 score is built from behavioural ratios, so it can't be bought or gamed.

## Code map

```
src/
  app/                 routes (see table above)
  components/
    landing/           Nav, Hero, Sections (marketing site)
    app/               Shell (sidebar/topbar), Actions (all money modals), bits
    Onboarding.tsx     the 2-question AI allocation flow
    AuthShell.tsx      split-screen auth layout
    ui.tsx             design-system primitives (Reveal, SplitLines, Magnetic, Tilt, ScoreRing…)
  lib/
    store.tsx          state + actions, persisted to localStorage
    allocation.ts      occupation blueprints, plan generation & validation
    score.ts           Financial Discipline Score pillars
    coach.ts           offline guidance engine
    currency.ts, plans.ts, types.ts
```

## Design direction

Brand tokens come straight from the original `rayfolio-theme.css` (deep green `#072B24`/`#041814`, mint `#00E599`, teal `#00A3A6`, mint-white `#F4FBF7`) and live in `src/app/globals.css`. The logo is the original artwork, cut out to a transparent mark and glyph in `public/brand/`.

The direction draws on patterns common to recent Awwwards winners and nominees, especially the fintech entries: the SOTD *Moto Finance* (3D, premium fintech, scroll transitions), the AI budgeting app *Grassfeld* (honourable mention; interface animations), the nominee *VELTO* (fintech app concept), and 2025 Site of the Year winners such as *Lando Norris*:

- Oversized, tightly tracked display type (Bricolage Grotesque) paired with an editorial italic serif (Instrument Serif) for accent words
- Mono uppercase micro-labels (Geist Mono) and numbered section markers
- Masked line-by-line headline reveals, scroll-scrubbed word reveal in the manifesto
- Sticky stacking cards for the 4-step method
- Bento feature grid with live mini-UIs
- Magnetic CTAs, mouse-tilt 3D logo, marquees, film grain and a soft grid backdrop
- Numbers as heroes: big tabular figures and an animated score ring

`prefers-reduced-motion` is respected.
