# RAYFOLIO API

The backend for the RAYFOLIO website and Android app (`../web`). It handles:

- **Accounts:** sign-up, sign-in, profile, password change, account deletion.
- **Sync:** the user's money data (accounts, wallets, goals, transactions), backed up and kept in step across devices.
- **AI (Grok, xAI):** onboarding wallet plans and the RF coach.
- **Payments (Paystack):** monthly subscriptions for Senior, Manager and Partner.
- **Exchange rates** for the multi-currency features.

Stack: Node 22+, TypeScript, [Hono](https://hono.dev), [Drizzle ORM](https://orm.drizzle.team), and Postgres. For local development an embedded Postgres ([PGlite](https://pglite.dev)) is used, so nothing needs installing.

## Run it

```bash
npm install
cp .env.example .env     # add XAI_API_KEY / PAYSTACK_SECRET_KEY when you have them
npm run dev              # http://localhost:4000, data in ./data
npm test                 # API tests on an in-memory database, Grok and Paystack faked
```

Point the web app at it with `NEXT_PUBLIC_API_BASE=http://localhost:4000` in `web/.env.local`. That is also the default.

Production needs `DATABASE_URL=postgres://…`. Migrations run on start; you can also run them with `npm run db:migrate`. With Docker: `docker build -t rayfolio-api . && docker run -p 4000:4000 --env-file .env rayfolio-api`.

## API

Every route returns JSON. Errors look like `{ "error": { "code", "message", "field"? } }`. Signed-in routes take `Authorization: Bearer <token>`.

| Route | Auth | |
| --- | --- | --- |
| `POST /v1/auth/signup` | – | `{ firstName, lastName?, email, phone?, password }` → `{ token, user, plan }` |
| `POST /v1/auth/signin` | – | `{ email, password }` → `{ token, user, plan }` |
| `POST /v1/auth/signout` | ✓ | Ends this session |
| `GET /v1/me` · `PATCH /v1/me` | ✓ | Profile and current plan; update name/phone |
| `POST /v1/me/password` | ✓ | `{ current, next }`; signs out other devices |
| `DELETE /v1/me` | ✓ | `{ password }`; cancels any paid plan, deletes everything |
| `GET /v1/vault` · `PUT /v1/vault` | ✓ | Synced data; `PUT { baseVersion, data }` → `{ version }` or `409 version_conflict` with the current copy |
| `POST /v1/ai/plan` | ✓ | `{ budget, currency, occupation, context?, notes? }` → `{ summary, blueprints }` |
| `POST /v1/ai/coach` | ✓ | `{ message, history, snapshot }` → `{ reply, remaining }` |
| `GET /v1/billing/plans` | – | Prices and budget caps |
| `POST /v1/billing/checkout` | ✓ | `{ tier }` → `{ authorizationUrl, reference }` |
| `POST /v1/billing/verify` | – | `{ reference }`, called by the `/billing` return page |
| `POST /v1/billing/cancel` | ✓ | Stops renewal; the plan stays until the paid month ends |
| `GET /v1/billing/manage` | ✓ | Paystack link to update the card |
| `POST /v1/billing/webhook` | signature | Paystack events |
| `GET /v1/fx` | – | Exchange rates per USD (live, cached 6 h, with fallback) |
| `GET /health` | – | Database check, and whether AI and billing are configured |

### Accounts and sessions

- **Passwords:** hashed with scrypt.
- **Sessions:** random bearer tokens, stored as SHA-256 hashes. A session lasts 30 days from its last use.
- **Rate limits:** sign-in is limited per email and per IP. The limiter is in memory, so behind several instances move those limits to the load balancer.

### Sync

The app keeps its logic (wallet maths, the discipline score) and works offline. The server stores the latest copy of the user's data as one versioned document.

- **Writes:** each write names the version it was based on. A stale write gets `409` with the server's copy, so one device never silently overwrites another; the app takes the server copy and tells the user.
- **What is never synced:** bank alerts detected on Android stay on the phone, as the app promises.

### Grok

- **Endpoint:** `services/grok.ts` calls xAI's OpenAI-compatible Chat Completions API (`XAI_API_BASE`, default `https://api.x.ai/v1`).
- **Model:** `XAI_MODEL` sets the model. The default is `grok-4-1-fast-non-reasoning`; check the xAI console for current model names.
- **Plans:** requested with a strict JSON schema and cleaned again on the server (allowed icons, unique names, clamped percentages).
- **Coach:** receives a compact account summary. It never sees bank alerts or raw transactions.
- **Daily limits per plan (`services/plans.ts`):**
  - Junior: 10 plans and 20 coach messages.
  - Senior: 30 plans and 200 messages.
  - Manager: 60 plans and 500 messages.
  - Partner: 100 plans and 1000 messages.
- **When Grok fails or no key is set:** the API returns `502`/`503` and the app falls back to its offline planner and coach.

### Paystack

1. **Plans:** with `PAYSTACK_SECRET_KEY` set, the first checkout finds or creates three monthly NGN plans: RAYFOLIO Senior (₦3,000), Manager (₦5,000) and Partner (₦10,000). You can pin existing plans with `PAYSTACK_PLAN_*`.
2. **Checkout:** initializes a transaction with the plan. The customer pays on Paystack, which creates the subscription.
3. **Return:** Paystack sends the customer to `APP_URL/billing?reference=…`, which calls `verify`. The Android app opens checkout in the phone's browser and picks up the new plan when it returns to the foreground.
4. **Webhook:** in the Paystack dashboard, set the webhook URL to `https://<your-api>/v1/billing/webhook`. Signatures are checked (HMAC-SHA512) and duplicate events are ignored.

   | Event | Effect |
   | --- | --- |
   | `charge.success` | First payment and monthly renewals |
   | `subscription.create` | Stores the subscription code and the token needed to cancel |
   | `subscription.not_renew`, `subscription.disable` | Cancellation |
   | `invoice.payment_failed`, `invoice.update` | Card problems and recovery |

5. **Entitlement:** the plan a user gets is worked out from the subscription on every request. It lasts until the paid period ends, plus 3 days of grace while Paystack retries a failed card. Switching plans stops billing the old subscription.

## Layout

```
src/
  index.ts          server entry
  app.ts            routes, CORS, errors
  env.ts            configuration (zod)
  db/               schema, client (Postgres or PGlite), migrations runner
  lib/              auth middleware, crypto, rate limiter, validation
  routes/           auth, me, vault, ai, billing, fx
  services/         grok, planner, coach, paystack, billing, entitlements, plans, usage
drizzle/            SQL migrations (npm run db:generate after changing the schema)
test/               node:test suites; TEST_DATABASE_URL=postgres://…/postgres runs them on real Postgres
```
