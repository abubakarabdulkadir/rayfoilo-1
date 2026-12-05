import { and, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../context.ts";
import { vaults } from "../db/schema.ts";
import { requireUser } from "../lib/auth.ts";
import { ApiError } from "../lib/errors.ts";
import { body } from "../lib/validate.ts";

/*
 * Sync of the user's money data. The app owns the logic (wallet maths, the
 * discipline score); the server keeps the latest copy safe and in step across
 * devices. Writes name the version they were based on; a stale write gets 409
 * with the current copy, so one device never silently overwrites another.
 *
 * Bank alerts detected on Android are deliberately NOT part of this: they stay
 * on the phone, as the app promises.
 */
const MAX_BYTES = 2_000_000;

const Data = z
  .object({
    accounts: z.array(z.object({ id: z.string(), name: z.string() }).passthrough()).max(50),
    activeId: z.string().nullable(),
  })
  .passthrough();

export const vault = new Hono<AppEnv>()
  .use(requireUser)
  .get("/", async (c) => {
    const [row] = await c.var.deps.db.select().from(vaults).where(eq(vaults.userId, c.var.user.id));
    return c.json(row ? { version: row.version, data: row.data, updatedAt: row.updatedAt.toISOString() } : { version: 0, data: null, updatedAt: null });
  })

  .put("/", async (c) => {
    if (Number(c.req.header("content-length") ?? 0) > MAX_BYTES) throw new ApiError(413, "too_large", "Your data is larger than the sync limit.");
    const input = await body(c, z.object({ baseVersion: z.number().int().min(0), data: Data }));
    const { db } = c.var.deps;
    const userId = c.var.user.id;
    const now = new Date();

    // Compare-and-swap on version, in one statement.
    const updated =
      input.baseVersion === 0
        ? await db.insert(vaults).values({ userId, version: 1, data: input.data, updatedAt: now }).onConflictDoNothing().returning({ version: vaults.version })
        : await db
            .update(vaults)
            .set({ version: sql`${vaults.version} + 1`, data: input.data, updatedAt: now })
            .where(and(eq(vaults.userId, userId), eq(vaults.version, input.baseVersion)))
            .returning({ version: vaults.version });

    if (updated.length) return c.json({ version: updated[0].version, updatedAt: now.toISOString() });

    const [current] = await db.select().from(vaults).where(eq(vaults.userId, userId));
    throw new ApiError(409, "version_conflict", "Your data changed on another device.", {
      version: current?.version ?? 0,
      data: current?.data ?? null,
      updatedAt: current?.updatedAt.toISOString() ?? null,
    });
  });
