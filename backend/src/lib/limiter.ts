/**
 * Fixed-window limiter kept in memory. Good enough for one instance; behind
 * several instances, put the same limits in the load balancer or Redis.
 */
export class Limiter {
  private hits = new Map<string, { n: number; reset: number }>();
  constructor(
    private max: number,
    private windowMs: number,
  ) {}

  /** True if allowed. */
  take(key: string, now = Date.now()) {
    const h = this.hits.get(key);
    if (!h || h.reset <= now) {
      this.hits.set(key, { n: 1, reset: now + this.windowMs });
      if (this.hits.size > 10_000) this.sweep(now);
      return true;
    }
    h.n += 1;
    return h.n <= this.max;
  }

  reset(key: string) {
    this.hits.delete(key);
  }

  private sweep(now: number) {
    for (const [k, v] of this.hits) if (v.reset <= now) this.hits.delete(k);
  }
}
