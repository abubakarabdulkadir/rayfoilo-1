import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { normalise } from "../src/services/planner.ts";
import { setup, type Handler } from "./helpers.ts";

const plan = {
  summary: "Rent first, then food and transport, with a buffer.",
  wallets: [
    { name: "Rent & bills", icon: "home", percent: 40, reason: "Rent is due monthly.", subwallets: [{ name: "Rent", percent: 80 }, { name: "Power", percent: 20 }] },
    { name: "Food", icon: "food", percent: 25, reason: "Eat well.", subwallets: [] },
    { name: "Transport", icon: "not-an-icon", percent: 15, reason: "Getting to work.", subwallets: [] },
    { name: "Savings", icon: "piggy", percent: 20, reason: "A buffer.", subwallets: [] },
  ],
};

const xai = (content: (body: { messages: { role: string; content: string }[] }) => string): Handler => (c) =>
  c.url === "https://api.x.ai/v1/chat/completions" ? { json: { choices: [{ message: { role: "assistant", content: content(c.body as never) } }] } } : undefined;

const snapshot = {
  accountName: "Personal", currency: "NGN", occupation: "Student", budget: 150000, mainWallet: 20000, score: 42,
  pillars: [{ label: "Funding", value: 10, max: 20 }],
  wallets: [{ name: "Food", planned: 40000, balance: -2000 }],
  goals: [{ name: "Laptop", target: 400000, saved: 50000, frequency: "Monthly" }],
  spendingByCategory: [{ category: "Food", amount: 42000 }],
};

describe("Grok AI", () => {
  let t: Awaited<ReturnType<typeof setup>>;
  before(async () => (t = await setup({}, xai((b) => (b.messages.some((m) => m.content.includes("monthly budget") || m.content.startsWith("Monthly budget")) ? JSON.stringify(plan) : "Your **Food** wallet is ₦2,000 over. Make a trade-off from Savings.")))));
  after(() => t.close());

  test("plan: calls Grok with a strict JSON schema and cleans the answer", async () => {
    const { token } = await t.signup();
    const r = await t.req("POST", "/v1/ai/plan", { token, body: { budget: 150000, currency: "NGN", occupation: "Student", context: ["Pays rent"], notes: "I send money home" } });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.blueprints.length, 4);
    assert.equal(r.json.blueprints[2].icon, "wallet");
    assert.deepEqual(r.json.blueprints[0].subs, [["Rent", 80], ["Power", 20]]);
    const call = t.calls.at(-1)!;
    assert.equal(call.headers.authorization, "Bearer xai-test");
    const b = call.body as { model: string; response_format: { type: string; json_schema: { strict: boolean } }; messages: { content: string }[] };
    assert.equal(b.model, "grok-4-1-fast-non-reasoning");
    assert.equal(b.response_format.type, "json_schema");
    assert.equal(b.response_format.json_schema.strict, true);
    assert.match(b.messages[1].content, /I send money home/);
  });

  test("plan needs sign-in and valid input", async () => {
    assert.equal((await t.req("POST", "/v1/ai/plan", { body: { budget: 1, currency: "NGN", occupation: "x" } })).status, 401);
    const { token } = await t.signup("bad@example.com");
    assert.equal((await t.req("POST", "/v1/ai/plan", { token, body: { budget: -5, currency: "NGN", occupation: "x" } })).status, 400);
  });

  test("coach: answers with the account snapshot and enforces the Junior daily limit", async () => {
    const { token } = await t.signup("coach@example.com");
    const r = await t.req("POST", "/v1/ai/coach", { token, body: { message: "I overspent, help", history: [{ who: "ai", text: "Hi!" }], snapshot } });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.match(r.json.reply, /Food/);
    assert.equal(r.json.remaining, 19);
    const sent = t.calls.at(-1)!.body as { messages: { role: string; content: string }[] };
    assert.match(sent.messages[1].content, /"budget":150000/);
    assert.equal(sent.messages.at(-1)!.content, "I overspent, help");
    for (let i = 0; i < 19; i++) await t.req("POST", "/v1/ai/coach", { token, body: { message: "hi", snapshot } });
    const limited = await t.req("POST", "/v1/ai/coach", { token, body: { message: "hi", snapshot } });
    assert.equal(limited.status, 429);
    assert.equal(limited.json.error.code, "ai_limit");
  });

  test("reports Grok being unavailable so the app can fall back", async () => {
    const down = await setup({}, (c) => (c.url.includes("x.ai") ? { status: 500, json: { error: "boom" } } : undefined));
    const { token } = await down.signup();
    const r = await down.req("POST", "/v1/ai/plan", { token, body: { budget: 1000, currency: "NGN", occupation: "Driver" } });
    assert.equal(r.status, 502);
    assert.equal(r.json.error.code, "ai_unavailable");
    await down.close();
    const off = await setup({ XAI_API_KEY: "" });
    const o = await off.signup();
    assert.equal((await off.req("POST", "/v1/ai/plan", { token: o.token, body: { budget: 1000, currency: "NGN", occupation: "Driver" } })).status, 503);
    await off.close();
  });

  test("normalise de-duplicates names and clamps numbers", () => {
    const out = normalise([
      { name: "Food", icon: "food", percent: 300, subwallets: [] },
      { name: "food", icon: "food", percent: -4, subwallets: [] },
    ]);
    assert.equal(out[0].pct, 80);
    assert.equal(out[1].pct, 1);
    assert.equal(out[1].name, "food 2");
  });
});
