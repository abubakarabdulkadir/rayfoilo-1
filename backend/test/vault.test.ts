import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { setup } from "./helpers.ts";

describe("vault sync", () => {
  let t: Awaited<ReturnType<typeof setup>>;
  before(async () => (t = await setup()));
  after(() => t.close());

  const data = (name: string) => ({ accounts: [{ id: "acc1", name, wallets: [{ id: "w1", balance: 5000 }] }], activeId: "acc1" });

  test("starts empty, then versions every write", async () => {
    const { token } = await t.signup();
    assert.deepEqual((await t.req("GET", "/v1/vault", { token })).json, { version: 0, data: null, updatedAt: null });
    assert.equal((await t.req("PUT", "/v1/vault", { token, body: { baseVersion: 0, data: data("Personal") } })).json.version, 1);
    assert.equal((await t.req("PUT", "/v1/vault", { token, body: { baseVersion: 1, data: data("Home") } })).json.version, 2);
    const got = await t.req("GET", "/v1/vault", { token });
    assert.equal(got.json.version, 2);
    assert.equal(got.json.data.accounts[0].name, "Home");
    assert.equal(got.json.data.accounts[0].wallets[0].balance, 5000);
  });

  test("a stale write gets 409 with the current copy", async () => {
    const { token } = await t.signup("two@example.com");
    await t.req("PUT", "/v1/vault", { token, body: { baseVersion: 0, data: data("Phone") } });
    const stale = await t.req("PUT", "/v1/vault", { token, body: { baseVersion: 0, data: data("Laptop") } });
    assert.equal(stale.status, 409);
    assert.equal(stale.json.error.code, "version_conflict");
    assert.equal(stale.json.error.version, 1);
    assert.equal(stale.json.error.data.accounts[0].name, "Phone");
  });

  test("users only ever see their own data; shape is checked", async () => {
    const a = await t.signup("a@example.com");
    const b = await t.signup("b@example.com");
    await t.req("PUT", "/v1/vault", { token: a.token, body: { baseVersion: 0, data: data("A's") } });
    assert.equal((await t.req("GET", "/v1/vault", { token: b.token })).json.data, null);
    assert.equal((await t.req("PUT", "/v1/vault", { token: b.token, body: { baseVersion: 0, data: { nope: true } } })).status, 400);
  });
});
