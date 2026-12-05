import type { Db } from "./db/client.ts";
import type { users } from "./db/schema.ts";
import type { Env } from "./env.ts";

export type Deps = {
  env: Env;
  db: Db;
  /** Outbound HTTP (xAI, Paystack, FX). Swapped for a fake in tests. */
  fetch: typeof fetch;
  now?: () => Date;
};

export type AppEnv = {
  Variables: {
    deps: Deps;
    user: typeof users.$inferSelect;
    sessionId: string;
  };
};
