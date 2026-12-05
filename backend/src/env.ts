import { z } from "zod";

/*
 * All configuration comes from the environment (see .env.example).
 * Only DATABASE_URL matters in production; everything else has a safe default
 * or turns its feature off when missing.
 */
const list = z
  .string()
  .optional()
  .transform((s) => (s ? s.split(",").map((x) => x.trim()).filter(Boolean) : []));

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().default(4000),
  /** postgres://… in production. Unset: an embedded PGlite database in ./data (dev only). "memory" for tests. */
  DATABASE_URL: z.string().optional(),
  /** The website, used for Paystack's return URL and CORS. */
  APP_URL: z.string().url().default("http://localhost:3000"),
  /** Extra allowed browser origins, comma-separated. The Capacitor app's origins are always allowed. */
  CORS_ORIGINS: list,
  /** Days a sign-in lasts without use. */
  SESSION_DAYS: z.coerce.number().int().positive().default(30),

  XAI_API_KEY: z.string().optional(),
  XAI_MODEL: z.string().default("grok-4-1-fast-non-reasoning"),
  XAI_API_BASE: z.string().url().default("https://api.x.ai/v1"),

  PAYSTACK_SECRET_KEY: z.string().optional(),
  PAYSTACK_API_BASE: z.string().url().default("https://api.paystack.co"),
  /** Optional: existing Paystack plan codes. When unset, plans are found or created by name. */
  PAYSTACK_PLAN_SENIOR: z.string().optional(),
  PAYSTACK_PLAN_MANAGER: z.string().optional(),
  PAYSTACK_PLAN_PARTNER: z.string().optional(),

  /** Live exchange rates (USD base). Falls back to built-in rates if it fails. */
  FX_RATES_URL: z.string().url().default("https://open.er-api.com/v6/latest/USD"),
});

export type Env = z.infer<typeof schema>;

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Invalid environment:\n${parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n")}`);
  }
  if (parsed.data.NODE_ENV === "production" && !parsed.data.DATABASE_URL?.startsWith("postgres")) {
    throw new Error("DATABASE_URL must be a postgres:// URL in production");
  }
  return parsed.data;
}
