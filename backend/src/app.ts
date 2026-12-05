import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv, Deps } from "./context.ts";
import { ApiError } from "./lib/errors.ts";
import { allowedOrigins } from "./lib/origins.ts";
import { ai } from "./routes/ai.ts";
import { auth } from "./routes/auth.ts";
import { billing } from "./routes/billing.ts";
import { fx } from "./routes/fx.ts";
import { me } from "./routes/me.ts";
import { vault } from "./routes/vault.ts";

export function createApp(deps: Deps) {
  const origins = allowedOrigins(deps.env);
  const app = new Hono<AppEnv>();

  app.use(secureHeaders());
  app.use("/v1/*", cors({ origin: (o) => (origins.includes(o) ? o : null), allowHeaders: ["authorization", "content-type"], allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], maxAge: 86400 }));
  app.use("/v1/*", bodyLimit({ maxSize: 2_500_000, onError: (c) => c.json({ error: { code: "too_large", message: "Request is too large." } }, 413) }));
  app.use(async (c, next) => {
    c.set("deps", deps);
    await next();
  });

  app.get("/health", async (c) => {
    await deps.db.execute("select 1");
    return c.json({ ok: true, ai: !!deps.env.XAI_API_KEY, billing: !!deps.env.PAYSTACK_SECRET_KEY });
  });

  app.route("/v1/auth", auth);
  app.route("/v1/me", me);
  app.route("/v1/vault", vault);
  app.route("/v1/ai", ai);
  app.route("/v1/billing", billing);
  app.route("/v1/fx", fx);

  app.notFound((c) => c.json({ error: { code: "not_found", message: "Not found." } }, 404));
  app.onError((err, c) => {
    if (err instanceof ApiError) return c.json({ error: { code: err.code, message: err.message, ...err.extra } }, err.status);
    if (err instanceof HTTPException) return c.json({ error: { code: "http_error", message: err.message } }, err.status);
    console.error(err);
    return c.json({ error: { code: "server_error", message: "Something went wrong on our side." } }, 500);
  });
  return app;
}
