import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../context.ts";
import { sessions, users } from "../db/schema.ts";
import { createSession, requireUser } from "../lib/auth.ts";
import { hashPassword, verifyPassword } from "../lib/crypto.ts";
import { ApiError } from "../lib/errors.ts";
import { Limiter } from "../lib/limiter.ts";
import { body } from "../lib/validate.ts";
import { planOf } from "../services/entitlements.ts";

export const NG_PHONE = /^(\+?234|0)[789][01]\d{8}$/;

const email = z.string().trim().toLowerCase().email("Enter a valid email address.").max(254);
export const password = z.string().min(8, "Use at least 8 characters.").max(200);
const name = z.string().trim().min(1).max(60);
const phone = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s-]/g, ""))
  .refine((s) => s === "" || NG_PHONE.test(s), "Enter a Nigerian number like 0803 123 4567.")
  .optional();

export const publicUser = (u: typeof users.$inferSelect) => ({ id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, phone: u.phone ?? undefined });

// Slow down password guessing: per email and per IP.
const byEmail = new Limiter(10, 15 * 60 * 1000);
const byIp = new Limiter(60, 15 * 60 * 1000);
// Verify against this when the email is unknown, so timing doesn't reveal which emails exist.
const DUMMY = hashPassword("not-a-real-password");

const ip = (c: { req: { header: (n: string) => string | undefined } }) => c.req.header("x-forwarded-for")?.split(",")[0].trim() || c.req.header("x-real-ip") || "local";

export const auth = new Hono<AppEnv>()
  .post("/signup", async (c) => {
    const input = await body(c, z.object({ firstName: name, lastName: z.string().trim().max(60).default(""), email, phone, password }));
    if (!byIp.take(`su:${ip(c)}`)) throw new ApiError(429, "rate_limited", "Too many attempts. Try again in a few minutes.");
    const { db } = c.var.deps;
    const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email));
    if (exists) throw new ApiError(409, "email_taken", "An account with this email already exists. Log in instead.", { field: "email" });

    const [user] = await db
      .insert(users)
      .values({ email: input.email, firstName: input.firstName, lastName: input.lastName, phone: input.phone || null, passwordHash: await hashPassword(input.password) })
      .onConflictDoNothing()
      .returning();
    if (!user) throw new ApiError(409, "email_taken", "An account with this email already exists. Log in instead.", { field: "email" });
    const token = await createSession(c, user.id);
    return c.json({ token, user: publicUser(user), plan: await planOf(db, user.id) }, 201);
  })

  .post("/signin", async (c) => {
    const input = await body(c, z.object({ email, password: z.string().min(1).max(200) }));
    if (!byEmail.take(input.email) || !byIp.take(`si:${ip(c)}`)) throw new ApiError(429, "rate_limited", "Too many attempts. Try again in a few minutes.");
    const { db } = c.var.deps;
    const [user] = await db.select().from(users).where(eq(users.email, input.email));
    const ok = await verifyPassword(input.password, user?.passwordHash ?? (await DUMMY));
    if (!user || !ok) throw new ApiError(401, "invalid_credentials", "That email and password don't match.");
    byEmail.reset(input.email);
    const token = await createSession(c, user.id);
    return c.json({ token, user: publicUser(user), plan: await planOf(db, user.id) });
  })

  .post("/signout", requireUser, async (c) => {
    await c.var.deps.db.delete(sessions).where(eq(sessions.id, c.var.sessionId));
    return c.body(null, 204);
  });
