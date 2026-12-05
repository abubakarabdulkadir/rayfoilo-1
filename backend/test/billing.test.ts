import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { effectiveTier } from "../src/services/entitlements.ts";
import { setup, sign, type Call } from "./helpers.ts";

/** A small stateful Paystack: plans, transactions, subscriptions. */
function fakePaystack() {
  const plans: { name: string; plan_code: string; amount: number; interval: string; currency: string; id: number }[] = [];
  const tx = new Map<string, { status: string; amount: number; plan: string; metadata: unknown; email: string }>();
  const subs: { subscription_code: string; email_token: string; status: string; next_payment_date: string; plan: { plan_code: string }; customer: { id: number; customer_code: string } }[] = [];
  const disabled: string[] = [];
  const customer = { id: 77, customer_code: "CUS_tola", email: "tola@example.com" };
  const ok = (data: unknown) => ({ json: { status: true, message: "ok", data } });

  const handler = (c: Call) => {
    if (!c.url.startsWith("https://api.paystack.co")) return undefined;
    const path = c.url.slice("https://api.paystack.co".length);
    const b = c.body as Record<string, unknown>;
    if (c.method === "GET" && path.startsWith("/plan")) return ok(plans);
    if (c.method === "POST" && path === "/plan") {
      const p = { ...(b as { name: string; amount: number; interval: string; currency: string }), plan_code: `PLN_${plans.length + 1}`, id: plans.length + 1 };
      plans.push(p);
      return ok(p);
    }
    if (c.method === "POST" && path === "/transaction/initialize") {
      tx.set(b.reference as string, { status: "abandoned", amount: b.amount as number, plan: b.plan as string, metadata: b.metadata, email: b.email as string });
      return ok({ authorization_url: `https://checkout.paystack.com/${b.reference}`, access_code: "acc_1", reference: b.reference });
    }
    if (c.method === "GET" && path.startsWith("/transaction/verify/")) {
      const ref = decodeURIComponent(path.split("/").pop()!);
      const t = tx.get(ref);
      if (!t) return { status: 404, json: { status: false, message: "Transaction reference not found" } };
      return ok({ status: t.status, reference: ref, amount: t.amount, currency: "NGN", paid_at: "2026-12-05T10:00:00.000Z", customer, plan: t.plan, metadata: t.metadata });
    }
    if (c.method === "GET" && path.startsWith("/subscription?")) return ok(subs);
    if (c.method === "POST" && path === "/subscription/disable") {
      disabled.push(b.code as string);
      const s = subs.find((x) => x.subscription_code === b.code);
      if (s) s.status = "non-renewing";
      return ok(null);
    }
    if (c.method === "GET" && path.endsWith("/manage/link")) return ok({ link: "https://paystack.com/manage/xyz" });
    return undefined;
  };

  /** Customer completes checkout: Paystack marks the charge paid and creates the subscription. */
  const pay = (reference: string, next = "2027-01-05T10:00:00.000Z") => {
    const t = tx.get(reference)!;
    t.status = "success";
    const sub = { subscription_code: `SUB_${subs.length + 1}`, email_token: `tok_${subs.length + 1}`, status: "active", next_payment_date: next, plan: { plan_code: t.plan }, customer };
    subs.push(sub);
    return sub;
  };
  return { handler, plans, pay, disabled, customer };
}

describe("Paystack billing", () => {
  const ps = fakePaystack();
  let t: Awaited<ReturnType<typeof setup>>;
  let token: string;
  let userId: string;
  before(async () => {
    t = await setup({}, ps.handler);
    ({ token, user: { id: userId } } = await t.signup("tola@example.com"));
  });
  after(() => t.close());

  const webhook = (event: string, data: unknown, secretOk = true) => {
    const raw = JSON.stringify({ event, data });
    return t.req("POST", "/v1/billing/webhook", { raw, headers: { "x-paystack-signature": secretOk ? sign(raw) : sign(raw, "wrong") } });
  };

  test("lists plans publicly", async () => {
    const r = await t.req("GET", "/v1/billing/plans");
    assert.deepEqual(r.json.plans.map((p: { tier: string; amount: number }) => [p.tier, p.amount]), [["Junior", 0], ["Senior", 3000], ["Manager", 5000], ["Partner", 10000]]);
  });

  let ref = "";
  test("checkout creates the Paystack plans once and starts a subscription transaction", async () => {
    const r = await t.req("POST", "/v1/billing/checkout", { token, body: { tier: "Senior" } });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    ref = r.json.reference;
    assert.match(ref, /^rf_[a-f0-9]{32}$/);
    assert.match(r.json.authorizationUrl, /^https:\/\/checkout\.paystack\.com\//);
    assert.deepEqual(ps.plans.map((p) => [p.name, p.amount, p.interval]), [["RAYFOLIO Senior", 300000, "monthly"], ["RAYFOLIO Manager", 500000, "monthly"], ["RAYFOLIO Partner", 1000000, "monthly"]]);
    const init = t.calls.find((c) => c.url.endsWith("/transaction/initialize"))!;
    assert.equal(init.headers.authorization, "Bearer sk_test_fake");
    assert.deepEqual((init.body as { metadata: unknown }).metadata, { user_id: userId, tier: "Senior" });
    assert.equal((init.body as { callback_url: string }).callback_url, "https://rayfolio.test/billing");
    // Plans are cached: a second checkout doesn't create more.
    await t.req("POST", "/v1/billing/checkout", { token, body: { tier: "Senior" } });
    assert.equal(ps.plans.length, 3);
  });

  test("refuses callback URLs off our site", async () => {
    const r = await t.req("POST", "/v1/billing/checkout", { token, body: { tier: "Senior", callbackUrl: "https://evil.example/steal" } });
    assert.equal(r.json.error.code, "invalid_callback");
  });

  test("verify before paying leaves the user on Junior", async () => {
    const r = await t.req("POST", "/v1/billing/verify", { body: { reference: ref } });
    assert.equal(r.json.status, "abandoned");
    assert.equal((await t.req("GET", "/v1/me", { token })).json.plan.tier, "Junior");
    assert.equal((await t.req("POST", "/v1/billing/verify", { body: { reference: "rf_" + "0".repeat(32) } })).status, 404);
  });

  test("after paying, verify (no sign-in needed) activates Senior with Paystack's next date", async () => {
    ps.pay(ref);
    const r = await t.req("POST", "/v1/billing/verify", { body: { reference: ref } });
    assert.deepEqual(r.json, { status: "success", tier: "Senior" });
    const me = (await t.req("GET", "/v1/me", { token })).json;
    assert.equal(me.plan.tier, "Senior");
    assert.equal(me.plan.renews, true);
    assert.equal(me.plan.currentPeriodEnd, "2027-01-05T10:00:00.000Z");
    assert.equal(me.plan.canManage, true);
    // Idempotent.
    assert.equal((await t.req("POST", "/v1/billing/verify", { body: { reference: ref } })).json.status, "success");
  });

  test("webhooks: bad signatures are rejected, duplicates are processed once", async () => {
    assert.equal((await webhook("charge.success", {}, false)).status, 401);
    const data = { subscription_code: "SUB_1", email_token: "tok_1", status: "active", next_payment_date: "2027-01-05T10:00:00.000Z", plan: { plan_code: "PLN_1" }, customer: ps.customer };
    assert.equal((await webhook("subscription.create", data)).json.applied, true);
    assert.equal((await webhook("subscription.create", data)).json.duplicate, true);
  });

  test("a renewal charge extends the paid period", async () => {
    const r = await webhook("charge.success", { status: "success", reference: "renewal_1", amount: 300000, currency: "NGN", paid_at: "2027-01-05T10:00:00.000Z", customer: ps.customer, plan: { plan_code: "PLN_1" } });
    assert.equal(r.json.applied, true, JSON.stringify(r.json));
    // The fake's subscription still says Jan 5, so the period never moves backwards.
    assert.equal((await t.req("GET", "/v1/me", { token })).json.plan.currentPeriodEnd, "2027-01-05T10:00:00.000Z");
  });

  test("failed renewal flags the plan; cancel keeps it until the period ends", async () => {
    await webhook("invoice.payment_failed", { subscription: { subscription_code: "SUB_1" }, customer: ps.customer });
    assert.equal((await t.req("GET", "/v1/me", { token })).json.plan.status, "attention");
    const c = await t.req("POST", "/v1/billing/cancel", { token });
    assert.equal(c.status, 200, JSON.stringify(c.json));
    assert.deepEqual(ps.disabled, ["SUB_1"]);
    assert.equal(c.json.plan.tier, "Senior");
    assert.equal(c.json.plan.renews, false);
    assert.equal((await t.req("POST", "/v1/billing/cancel", { token })).status, 409);
    assert.equal((await t.req("GET", "/v1/billing/manage", { token })).json.url, "https://paystack.com/manage/xyz");
  });

  test("upgrading to Manager stops billing the old subscription", async () => {
    const r = await t.req("POST", "/v1/billing/checkout", { token, body: { tier: "Manager" } });
    const sub = ps.pay(r.json.reference, "2027-01-06T10:00:00.000Z");
    // Pretend the old one was still renewing.
    await webhook("subscription.create", { subscription_code: "SUB_1", email_token: "tok_1", status: "active", next_payment_date: "2027-01-05T10:00:00.000Z", plan: { plan_code: "PLN_1" }, customer: ps.customer, _again: 1 });
    ps.disabled.length = 0;
    assert.equal((await t.req("POST", "/v1/billing/verify", { body: { reference: r.json.reference } })).json.tier, "Manager");
    assert.deepEqual(ps.disabled, ["SUB_1"]);
    const me = (await t.req("GET", "/v1/me", { token })).json.plan;
    assert.equal(me.tier, "Manager");
    assert.equal(me.currentPeriodEnd, sub.next_payment_date);
    assert.equal((await t.req("POST", "/v1/billing/checkout", { token, body: { tier: "Manager" } })).json.error.code, "already_subscribed");
  });

  test("a charge below the plan price is not applied", async () => {
    const r = await webhook("charge.success", { status: "success", reference: "cheap_1", amount: 100, currency: "NGN", customer: ps.customer, plan: { plan_code: "PLN_3" } });
    assert.equal(r.json.reason, "amount_mismatch");
  });

  test("entitlement runs out after the paid period (plus grace for active plans)", () => {
    const base = { userId: "u", planCode: null, customerCode: null, subscriptionCode: null, emailToken: null, updatedAt: new Date() };
    const end = new Date("2027-01-05T00:00:00Z");
    assert.equal(effectiveTier({ ...base, tier: "Senior", status: "non-renewing", currentPeriodEnd: end }, new Date("2027-01-04T00:00:00Z")), "Senior");
    assert.equal(effectiveTier({ ...base, tier: "Senior", status: "non-renewing", currentPeriodEnd: end }, new Date("2027-01-06T00:00:00Z")), "Junior");
    assert.equal(effectiveTier({ ...base, tier: "Senior", status: "active", currentPeriodEnd: end }, new Date("2027-01-07T00:00:00Z")), "Senior");
    assert.equal(effectiveTier({ ...base, tier: "Senior", status: "active", currentPeriodEnd: end }, new Date("2027-01-09T00:00:00Z")), "Junior");
    assert.equal(effectiveTier(undefined), "Junior");
  });

  test("billing off: clear error", async () => {
    const off = await setup({ PAYSTACK_SECRET_KEY: "" });
    const { token } = await off.signup();
    const r = await off.req("POST", "/v1/billing/checkout", { token, body: { tier: "Senior" } });
    assert.equal(r.status, 503);
    assert.equal(r.json.error.code, "billing_unavailable");
    await off.close();
  });
});
