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

The first pass followed Awwwards-style tropes (glow, grain, serif-italic accents, mono labels) and read as generic and AI-made, so the design was rebuilt around how real consumer-finance products present themselves. Awwwards itself could not be reached from the build environment, so the references are the live sites of Wise, PiggyVest, Ramp, Mercury and Cowrywise:

- **Flat, full-bleed brand colour.** Mint is used as a surface (hero, balance card, selected states), not as a glow. No gradients, blur blobs or noise.
- **Heavy condensed display type.** Archivo at 68% width, weight 900, uppercase, for the few big statements. Everything else is plain Geist.
- **The product as the hero.** The landing hero is a working allocation calculator, as on Wise's transfer widget and PiggyVest's savings calculator.
- **Real icons, not emoji.** Wallets and goals use lucide icons on flat colour tiles, keyed by name (`food`, `bus`, `shield`...).
- **Plain-language copy.** Short labels, no numbered micro-labels or marketing jargon.

### Phones first

- The app uses a bottom tab bar (Home, Wallets, a central **+** action sheet, Activity, More) with safe-area padding, plus a compact top bar. A light sidebar appears from `lg`.
- Every modal is a bottom sheet with a drag handle and a sticky header. Its content scrolls inside the sheet.
- Onboarding pins its main button to the bottom of the screen on phones.
- Stat tiles sit two per row on phones; filter rows and page actions scroll sideways instead of wrapping.
- Inputs are 16px or larger on touch devices, so iOS does not zoom.
- Each page was checked at 390px and 1440px for horizontal overflow and console errors.

`prefers-reduced-motion` is respected.
