import { and, eq, gt } from "drizzle-orm";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../context.ts";
import { sessions, users } from "../db/schema.ts";
import { sha256 } from "./crypto.ts";
import { ApiError } from "./errors.ts";

const DAY = 24 * 3600 * 1000;

/** Requires `Authorization: Bearer <token>`. Sessions slide: each use extends them. */
export const requireUser = createMiddleware<AppEnv>(async (c, next) => {
  const { db, env } = c.var.deps;
  const header = c.req.header("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) throw new ApiError(401, "unauthenticated", "Sign in to continue.");

  const now = new Date();
  const [row] = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, now)));
  if (!row) throw new ApiError(401, "session_expired", "Your session has ended. Sign in again.");

  // Touch at most every 10 minutes to keep writes low.
  if (now.getTime() - row.session.lastUsedAt.getTime() > 10 * 60 * 1000) {
    await db
      .update(sessions)
      .set({ lastUsedAt: now, expiresAt: new Date(now.getTime() + env.SESSION_DAYS * DAY) })
      .where(eq(sessions.id, row.session.id));
  }
  c.set("user", row.user);
  c.set("sessionId", row.session.id);
  await next();
});

export async function createSession(c: { var: AppEnv["Variables"]; req: { header: (n: string) => string | undefined } }, userId: string) {
  const { db, env } = c.var.deps;
  const { newToken } = await import("./crypto.ts");
  const { token, hash } = newToken();
  await db.insert(sessions).values({
    userId,
    tokenHash: hash,
    userAgent: c.req.header("user-agent")?.slice(0, 200) ?? null,
    expiresAt: new Date(Date.now() + env.SESSION_DAYS * DAY),
  });
  return token;
}
