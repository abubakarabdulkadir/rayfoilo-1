import { sql } from "drizzle-orm";
import { bigint, date, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Always stored lower-cased. */
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull().default(""),
  phone: text("phone"),
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

/** Opaque bearer tokens; only a SHA-256 of each token is stored. */
export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  userAgent: text("user_agent"),
  createdAt: ts("created_at").notNull().defaultNow(),
  lastUsedAt: ts("last_used_at").notNull().defaultNow(),
  expiresAt: ts("expires_at").notNull(),
});

/**
 * The user's money data (accounts, wallets, goals, transactions) as one
 * versioned document, synced from the app. `version` increases on every write
 * so two devices can't silently overwrite each other.
 */
export const vaults = pgTable("vaults", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  version: integer("version").notNull().default(0),
  data: jsonb("data").notNull().default(sql`'{}'::jsonb`),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

/** One row per user: their Paystack subscription, if they ever had one. */
export const subscriptions = pgTable("subscriptions", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  tier: text("tier").notNull(),
  /** active | non-renewing | attention | cancelled */
  status: text("status").notNull(),
  planCode: text("plan_code"),
  customerCode: text("customer_code"),
  subscriptionCode: text("subscription_code"),
  /** Paystack's email token, needed to cancel. */
  emailToken: text("email_token"),
  /** Paid-up until. Access continues until then even after cancelling. */
  currentPeriodEnd: ts("current_period_end"),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const payments = pgTable("payments", {
  reference: text("reference").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tier: text("tier").notNull(),
  /** In kobo. */
  amount: bigint("amount", { mode: "number" }).notNull(),
  currency: text("currency").notNull().default("NGN"),
  /** pending | success | failed | abandoned */
  status: text("status").notNull().default("pending"),
  paidAt: ts("paid_at"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/** Paystack retries webhooks; each event body is processed once. */
export const webhookEvents = pgTable("webhook_events", {
  id: text("id").primaryKey(),
  event: text("event").notNull(),
  receivedAt: ts("received_at").notNull().defaultNow(),
});

/** Daily AI request counts, for per-plan limits. */
export const aiUsage = pgTable(
  "ai_usage",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    kind: text("kind").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day, t.kind] })],
);
