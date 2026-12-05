import type { Blueprint } from "./allocation";
import type { PlanTier } from "./plans";

/*
 * Client for the RAYFOLIO API (backend/ at the repo root). The website and the
 * Android app both call it at NEXT_PUBLIC_API_BASE with a bearer token kept on
 * the device.
 */
export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000").replace(/\/$/, "");

const TOKEN_KEY = "rayfolio:session";
export const getToken = () => (typeof localStorage === "undefined" ? null : localStorage.getItem(TOKEN_KEY));
export const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export type ServerUser = { id: string; email: string; firstName: string; lastName: string; phone?: string };
export type ServerPlan = { tier: PlanTier; status: "free" | "active" | "non-renewing" | "attention" | "cancelled"; renews: boolean; currentPeriodEnd: string | null; canManage: boolean };
export type Session = { token: string; user: ServerUser; plan: ServerPlan };
export type VaultData = { accounts: unknown[]; activeId: string | null; [k: string]: unknown };
export type Vault = { version: number; data: VaultData | null; updatedAt: string | null };

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
    public extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
  get field() {
    return typeof this.extra.field === "string" ? this.extra.field : undefined;
  }
  /** No answer at all: offline, server down, timeout. */
  get offline() {
    return this.status === 0;
  }
}

async function request<T>(method: string, path: string, opts: { body?: unknown; auth?: boolean; timeoutMs?: number } = {}): Promise<T> {
  const token = opts.auth === false ? null : getToken();
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: { ...(opts.body !== undefined && { "content-type": "application/json" }), ...(token && { authorization: `Bearer ${token}` }) },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 20_000),
    });
  } catch (e) {
    const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    throw new ApiError(timeout ? "The server took too long to answer." : "Can't reach RAYFOLIO. Check your connection.", 0, timeout ? "timeout" : "offline");
  }
  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const { code = "error", message = `Request failed (${res.status})`, ...extra } = json?.error ?? {};
    throw new ApiError(message, res.status, code, extra);
  }
  return json as T;
}

export const api = {
  signup: (b: { firstName: string; lastName: string; email: string; phone?: string; password: string }) => request<Session>("POST", "/v1/auth/signup", { body: b, auth: false }),
  signin: (b: { email: string; password: string }) => request<Session>("POST", "/v1/auth/signin", { body: b, auth: false }),
  signout: () => request<void>("POST", "/v1/auth/signout"),
  me: () => request<{ user: ServerUser; plan: ServerPlan }>("GET", "/v1/me"),
  updateMe: (b: Partial<Pick<ServerUser, "firstName" | "lastName" | "phone">>) => request<{ user: ServerUser }>("PATCH", "/v1/me", { body: b }),
  changePassword: (b: { current: string; next: string }) => request<void>("POST", "/v1/me/password", { body: b }),
  deleteAccount: (password: string) => request<void>("DELETE", "/v1/me", { body: { password } }),

  getVault: () => request<Vault>("GET", "/v1/vault"),
  putVault: (baseVersion: number, data: VaultData) => request<{ version: number }>("PUT", "/v1/vault", { body: { baseVersion, data } }),

  aiPlan: (b: { budget: number; currency: string; occupation: string; context?: string[]; notes?: string }) =>
    request<{ summary: string; blueprints: Blueprint[]; model: string }>("POST", "/v1/ai/plan", { body: b, timeoutMs: 30_000 }),
  aiCoach: (b: { message: string; history: { who: "me" | "ai"; text: string }[]; snapshot: unknown }) => request<{ reply: string; remaining: number }>("POST", "/v1/ai/coach", { body: b, timeoutMs: 30_000 }),

  checkout: (tier: PlanTier, callbackUrl?: string) => request<{ authorizationUrl: string; reference: string }>("POST", "/v1/billing/checkout", { body: { tier, callbackUrl } }),
  verifyPayment: (reference: string) => request<{ status: string; tier?: PlanTier }>("POST", "/v1/billing/verify", { body: { reference }, auth: false }),
  cancelPlan: () => request<{ plan: ServerPlan }>("POST", "/v1/billing/cancel"),
  manageBilling: () => request<{ url: string }>("GET", "/v1/billing/manage"),

  fx: () => request<{ base: "USD"; rates: Record<string, number>; source: string }>("GET", "/v1/fx", { auth: false, timeoutMs: 8000 }),
};
