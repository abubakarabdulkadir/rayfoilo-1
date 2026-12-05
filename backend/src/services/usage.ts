import { sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { aiUsage } from "../db/schema.ts";
import { ApiError } from "../lib/errors.ts";

/** Counts one AI request for today (UTC) and refuses past the plan's daily limit. */
export async function takeAiQuota(db: Db, userId: string, kind: "plan" | "coach", limit: number, now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  const [row] = await db
    .insert(aiUsage)
    .values({ userId, day, kind, count: 1 })
    .onConflictDoUpdate({ target: [aiUsage.userId, aiUsage.day, aiUsage.kind], set: { count: sql`${aiUsage.count} + 1` } })
    .returning({ count: aiUsage.count });
  if (row.count > limit) {
    throw new ApiError(429, "ai_limit", kind === "coach" ? `You've used today's ${limit} coach messages. Upgrade for more, or come back tomorrow.` : "You've reached today's limit for AI plans. Try again tomorrow.", { limit });
  }
  return { used: row.count, limit };
}
