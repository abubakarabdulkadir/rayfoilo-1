import { createHmac } from "node:crypto";
import { createApp } from "../src/app.ts";
import { openDatabase } from "../src/db/client.ts";
import { loadEnv } from "../src/env.ts";

export type Call = { method: string; url: string; headers: Record<string, string>; body: unknown };
export type Handler = (call: Call) => { status?: number; json: unknown } | undefined;

export const SECRET = "sk_test_fake";

/** An app on an in-memory database, with outbound HTTP answered by `handlers`. */
export async function setup(envOverrides: Record<string, string> = {}, ...handlers: Handler[]) {
  const env = loadEnv({ NODE_ENV: "test", DATABASE_URL: "memory", APP_URL: "https://rayfolio.test", XAI_API_KEY: "xai-test", PAYSTACK_SECRET_KEY: SECRET, ...envOverrides });
  const database = await testDatabase();
  const calls: Call[] = [];
  const fakeFetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const call: Call = {
      method: init?.method ?? "GET",
      url: String(input),
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    };
    calls.push(call);
    for (const h of handlers) {
      const r = h(call);
      if (r) return new Response(JSON.stringify(r.json), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
    }
    throw new TypeError(`fetch failed: no fake for ${call.method} ${call.url}`);
  }) as typeof fetch;
  const app = createApp({ env, db: database.db, fetch: fakeFetch });

  const req = async (method: string, path: string, opts: { token?: string; body?: unknown; headers?: Record<string, string>; raw?: string } = {}) => {
    const res = await app.request(path, {
      method,
      headers: { ...(opts.body !== undefined || opts.raw ? { "content-type": "application/json" } : {}), ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}), ...opts.headers },
      body: opts.raw ?? (opts.body === undefined ? undefined : JSON.stringify(opts.body)),
    });
    const text = await res.text();
    return { status: res.status, json: text ? JSON.parse(text) : null, headers: res.headers };
  };

  const signup = async (email = "tola@example.com", password = "secret123") => {
    const r = await req("POST", "/v1/auth/signup", { body: { firstName: "Tola", lastName: "Ade", email, password } });
    if (r.status !== 201) throw new Error(`signup failed: ${JSON.stringify(r.json)}`);
    return r.json as { token: string; user: { id: string; email: string } };
  };

  return { app, env, db: database.db, calls, req, signup, close: database.close };
}

/**
 * In-memory PGlite by default. With TEST_DATABASE_URL=postgres://…/postgres, each
 * suite gets its own throwaway database on that server (used in CI).
 */
async function testDatabase() {
  const admin = process.env.TEST_DATABASE_URL;
  if (!admin) return openDatabase("memory");
  const { Client } = await import("pg");
  const name = `rf_test_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  const run = async (sql: string) => {
    const c = new Client({ connectionString: admin });
    await c.connect();
    await c.query(sql);
    await c.end();
  };
  await run(`create database ${name}`);
  const url = new URL(admin);
  url.pathname = `/${name}`;
  const db = await openDatabase(url.toString());
  return { db: db.db, close: async () => (await db.close(), await run(`drop database ${name}`)) };
}

export const sign = (raw: string, secret = SECRET) => createHmac("sha512", secret).update(raw).digest("hex");
