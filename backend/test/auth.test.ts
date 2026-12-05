import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { setup } from "./helpers.ts";

describe("auth and profile", () => {
  let t: Awaited<ReturnType<typeof setup>>;
  before(async () => (t = await setup()));
  after(() => t.close());

  test("sign up returns a token, lower-cases email, starts on Junior", async () => {
    const r = await t.req("POST", "/v1/auth/signup", { body: { firstName: "Tola", email: "Tola@Example.com ", phone: "0803 123 4567", password: "secret123" } });
    assert.equal(r.status, 201);
    assert.match(r.json.token, /^rf_/);
    assert.equal(r.json.user.email, "tola@example.com");
    assert.equal(r.json.user.phone, "08031234567");
    assert.equal(r.json.plan.tier, "Junior");
    assert.equal(r.json.user.passwordHash, undefined);
  });

  test("rejects a duplicate email, weak password and bad phone", async () => {
    assert.equal((await t.req("POST", "/v1/auth/signup", { body: { firstName: "X", email: "tola@example.com", password: "secret123" } })).json.error.code, "email_taken");
    const weak = await t.req("POST", "/v1/auth/signup", { body: { firstName: "X", email: "x@example.com", password: "short" } });
    assert.equal(weak.status, 400);
    assert.equal(weak.json.error.field, "password");
    assert.equal((await t.req("POST", "/v1/auth/signup", { body: { firstName: "X", email: "y@example.com", password: "secret123", phone: "12345" } })).status, 400);
  });

  test("sign in checks the password", async () => {
    assert.equal((await t.req("POST", "/v1/auth/signin", { body: { email: "tola@example.com", password: "wrongpass" } })).status, 401);
    assert.equal((await t.req("POST", "/v1/auth/signin", { body: { email: "nobody@example.com", password: "secret123" } })).json.error.code, "invalid_credentials");
    const ok = await t.req("POST", "/v1/auth/signin", { body: { email: "TOLA@example.com", password: "secret123" } });
    assert.equal(ok.status, 200);
    const me = await t.req("GET", "/v1/me", { token: ok.json.token });
    assert.equal(me.json.user.firstName, "Tola");
  });

  test("protected routes need a valid token; sign out ends the session", async () => {
    assert.equal((await t.req("GET", "/v1/me")).status, 401);
    assert.equal((await t.req("GET", "/v1/me", { token: "rf_nope" })).status, 401);
    const { token } = await t.signup("out@example.com");
    assert.equal((await t.req("POST", "/v1/auth/signout", { token })).status, 204);
    assert.equal((await t.req("GET", "/v1/me", { token })).json.error.code, "session_expired");
  });

  test("profile update and password change (signs out other devices)", async () => {
    const { token } = await t.signup("pw@example.com");
    const other = (await t.req("POST", "/v1/auth/signin", { body: { email: "pw@example.com", password: "secret123" } })).json.token;
    const p = await t.req("PATCH", "/v1/me", { token, body: { firstName: "Bola", phone: "" } });
    assert.equal(p.json.user.firstName, "Bola");
    assert.equal((await t.req("POST", "/v1/me/password", { token, body: { current: "bad", next: "newsecret1" } })).json.error.code, "wrong_password");
    assert.equal((await t.req("POST", "/v1/me/password", { token, body: { current: "secret123", next: "newsecret1" } })).status, 204);
    assert.equal((await t.req("GET", "/v1/me", { token })).status, 200);
    assert.equal((await t.req("GET", "/v1/me", { token: other })).status, 401);
    assert.equal((await t.req("POST", "/v1/auth/signin", { body: { email: "pw@example.com", password: "newsecret1" } })).status, 200);
  });

  test("deleting the account needs the password and removes everything", async () => {
    const { token } = await t.signup("del@example.com");
    await t.req("PUT", "/v1/vault", { token, body: { baseVersion: 0, data: { accounts: [], activeId: null } } });
    assert.equal((await t.req("DELETE", "/v1/me", { token, body: { password: "nope" } })).status, 400);
    assert.equal((await t.req("DELETE", "/v1/me", { token, body: { password: "secret123" } })).status, 204);
    assert.equal((await t.req("POST", "/v1/auth/signin", { body: { email: "del@example.com", password: "secret123" } })).status, 401);
  });

  test("CORS allows the site and the Android app, not others", async () => {
    const pre = (origin: string) => t.req("OPTIONS", "/v1/auth/signin", { headers: { origin, "access-control-request-method": "POST" } });
    assert.equal((await pre("https://rayfolio.test")).headers.get("access-control-allow-origin"), "https://rayfolio.test");
    assert.equal((await pre("https://localhost")).headers.get("access-control-allow-origin"), "https://localhost");
    assert.equal((await pre("https://evil.example")).headers.get("access-control-allow-origin"), null);
  });
});
