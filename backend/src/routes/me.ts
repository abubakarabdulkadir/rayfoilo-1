import { and, eq, ne } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../context.ts";
import { sessions, subscriptions, users } from "../db/schema.ts";
import { requireUser } from "../lib/auth.ts";
import { hashPassword, verifyPassword } from "../lib/crypto.ts";
import { ApiError } from "../lib/errors.ts";
import { body } from "../lib/validate.ts";
import { planOf } from "../services/entitlements.ts";
import { paystack } from "../services/paystack.ts";
import { NG_PHONE, password, publicUser } from "./auth.ts";

export const me = new Hono<AppEnv>()
  .use(requireUser)
  .get("/", async (c) => c.json({ user: publicUser(c.var.user), plan: await planOf(c.var.deps.db, c.var.user.id) }))

  .patch("/", async (c) => {
    const input = await body(
      c,
      z.object({
        firstName: z.string().trim().min(1).max(60).optional(),
        lastName: z.string().trim().max(60).optional(),
        phone: z
          .string()
          .trim()
          .transform((s) => s.replace(/[\s-]/g, ""))
          .refine((s) => s === "" || NG_PHONE.test(s), "Enter a Nigerian number like 0803 123 4567.")
          .optional(),
      }),
    );
    const patch = { ...input, phone: input.phone === undefined ? undefined : input.phone || null, updatedAt: new Date() };
    const [user] = await c.var.deps.db.update(users).set(patch).where(eq(users.id, c.var.user.id)).returning();
    return c.json({ user: publicUser(user) });
  })

  .post("/password", async (c) => {
    const input = await body(c, z.object({ current: z.string().min(1), next: password }));
    const { db } = c.var.deps;
    if (!(await verifyPassword(input.current, c.var.user.passwordHash))) throw new ApiError(400, "wrong_password", "Your current password is not right.", { field: "current" });
    await db.update(users).set({ passwordHash: await hashPassword(input.next), updatedAt: new Date() }).where(eq(users.id, c.var.user.id));
    // Sign out every other device.
    await db.delete(sessions).where(and(eq(sessions.userId, c.var.user.id), ne(sessions.id, c.var.sessionId)));
    return c.body(null, 204);
  })

  .delete("/", async (c) => {
    const input = await body(c, z.object({ password: z.string().min(1) }));
    const { db } = c.var.deps;
    if (!(await verifyPassword(input.password, c.var.user.passwordHash))) throw new ApiError(400, "wrong_password", "That password is not right.", { field: "password" });
    // Stop future charges before the account disappears.
    const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.userId, c.var.user.id));
    if (sub?.subscriptionCode && sub.emailToken && (sub.status === "active" || sub.status === "attention")) {
      await paystack(c.var.deps).disableSubscription(sub.subscriptionCode, sub.emailToken);
    }
    await db.delete(users).where(eq(users.id, c.var.user.id));
    return c.body(null, 204);
  });
