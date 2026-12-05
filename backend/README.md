# RAYFOLIO backend (Supabase)

Everything the website and Android app need from a server runs on [Supabase](https://supabase.com):

| Piece | What it does | Where |
| --- | --- | --- |
| **Auth** | Sign-up with email confirmation, log-in, password change and reset | Supabase Auth (`config.jsonc` → `auth`) |
| **Database** | Profiles, the synced vault (accounts, wallets, transactions), subscriptions, payments, AI usage | `supabase/migrations/` |
| **Row Level Security** | Each user reads only their own rows; writes go through checked RPCs | same migration |
| **`api` Edge Function** | Profile + plan, Grok AI (planner and coach), Paystack billing and webhook, exchange rates, account deletion | `supabase/functions/api/` (Deno + Hono) |

Bank alerts detected on the phone never leave it. Only accounts and the active account are synced.

## Layout

```
supabase/
  config.jsonc                  local stack + auth settings, function config
  migrations/20261205120000_init.sql
  tests/database.sql            RLS / RPC assertions (psql, rolled back)
  functions/api/
    index.ts                    entry: Deno.serve(app.fetch)
    app.ts                      Hono app, CORS, error shape, routes under /api
    env.ts                      environment (zod)
    store.ts                    data access interface
    supabase_store.ts           ...its Supabase implementation (service role)
    lib/                        auth middleware, errors, validation, crypto
    routes/                     me, ai, billing, fx
    services/                   grok, planner, coach, paystack, billing, entitlements, plans
    test/                       Deno tests on an in-memory store
```

## Data model

- **`profiles`**: name and phone; created by a trigger from sign-up metadata. Users can update only `first_name`, `last_name`, `phone`.
- **`vaults`**: one JSON document per user with a `version`. The app writes it with `rpc('save_vault', { base_version, new_data })`, a compare-and-swap: a stale version returns the server copy instead of overwriting another device's changes. Capped at 2 MB and 50 accounts.
- **`subscriptions`, `payments`, `webhook_events`, `ai_usage`**: server-only. RLS is on with no policies, so only the Edge Function (service role) can touch them.

## API (Edge Function `api`)

Base URL: `https://<project-ref>.supabase.co/functions/v1/api`. Signed-in routes take `Authorization: Bearer <access token>`.

| Route | |
| --- | --- |
| `GET /health` | liveness |
| `GET /v1/me` · `PATCH /v1/me` | profile and current plan · update name/phone |
| `DELETE /v1/me` | `{ password }`: cancels any Paystack subscription, then deletes the user (data cascades) |
| `POST /v1/ai/plan` | Grok allocation plan for onboarding (daily limit per user) |
| `POST /v1/ai/coach` | Grok money coach chat (daily limit by plan) |
| `GET /v1/billing/plans` | prices |
| `POST /v1/billing/checkout` | `{ tier, callbackUrl? }` → Paystack checkout URL |
| `POST /v1/billing/verify` | `{ reference }` after Paystack redirects back |
| `POST /v1/billing/cancel` · `GET /v1/billing/manage` | stop renewal · Paystack card management link |
| `POST /v1/billing/webhook` | Paystack events (signature checked with HMAC-SHA512) |
| `GET /v1/fx` | USD exchange rates (cached) |

The function has `verify_jwt = false` so the Paystack webhook and public routes can reach it. Every signed-in route checks the token itself.

## Run it locally

Needs the [Supabase CLI](https://supabase.com/docs/guides/local-development) and Docker.

```bash
cd backend
supabase start                       # Postgres, Auth, Studio, Inbucket (emails) on :54321–54324
supabase functions serve api --env-file supabase/functions/.env
```

`supabase start` prints the API URL and the publishable (anon) key. Put them in `web/.env.local` (see `web/.env.example`). Confirmation and reset emails show up in Inbucket at http://127.0.0.1:54324.

`supabase/functions/.env` is ignored by git. Example contents:

```
XAI_API_KEY=xai-...
PAYSTACK_SECRET_KEY=sk_test_...
APP_URL=http://localhost:3000
```

Without `XAI_API_KEY` the AI routes answer `503` and the app falls back to its offline planner and coach. Without `PAYSTACK_SECRET_KEY` billing routes answer `503`.

## Tests

```bash
cd supabase/functions/api && deno task check && deno task test     # function, no services needed
supabase db start && psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 -f supabase/tests/database.sql
```

CI (`.github/workflows/supabase.yml`) runs both on every push touching `backend/`.

## Deploy

1. Create a project at https://supabase.com/dashboard and link it:
   ```bash
   cd backend
   supabase login
   supabase link --project-ref <project-ref>
   ```
2. Apply the schema:
   ```bash
   supabase db push
   ```
3. Set the function secrets (`SUPABASE_URL` and the keys are provided automatically):
   ```bash
   supabase secrets set XAI_API_KEY=xai-... PAYSTACK_SECRET_KEY=sk_live_... APP_URL=https://your-site.example
   ```
   Optional: `XAI_MODEL` (default `grok-4-1-fast-non-reasoning`), `CORS_ORIGINS` (comma-separated extra origins), `PAYSTACK_PLAN_SENIOR` / `_MANAGER` / `_PARTNER` (existing plan codes; otherwise plans named "RAYFOLIO Senior/Manager/Partner" are found or created).
4. Deploy the function:
   ```bash
   supabase functions deploy api
   ```
5. **Auth settings** (Dashboard → Authentication → URL Configuration):
   - Site URL: `https://your-site.example`
   - Redirect URLs: `https://your-site.example/signin` and `https://your-site.example/reset-password`
   - Keep **Confirm email** on (Authentication → Providers → Email). Set up custom SMTP for production volume.
6. **Paystack** (Dashboard → Settings → API Keys & Webhooks): webhook URL
   `https://<project-ref>.supabase.co/functions/v1/api/v1/billing/webhook`
7. Frontend: set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_SITE_URL` where the website is built, and the matching `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SITE_URL` repository variables for the APK workflow.

## Plans

| Tier | Price / month | AI plans / day | Coach messages / day |
| --- | --- | --- | --- |
| Junior | free | 10 | 20 |
| Senior | ₦3,000 | 30 | 200 |
| Manager | ₦5,000 | 60 | 500 |
| Partner | ₦10,000 | 100 | 1,000 |

Limits live in `services/plans.ts`. A failed renewal keeps the paid tier for a 3-day grace period.
