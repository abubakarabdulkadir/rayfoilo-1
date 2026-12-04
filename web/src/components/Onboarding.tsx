"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Plus, Sparkles, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Bar, Button, Logo, cn } from "@/components/ui";
import { BUDGET_SUGGESTIONS, OCCUPATION_SUGGESTIONS, archetypeFor, generatePlan, uid, validatePlan } from "@/lib/allocation";
import { CURRENCIES, CURRENCY_CODES, money, type Currency } from "@/lib/currency";
import { PLANS } from "@/lib/plans";
import { useStore } from "@/lib/store";
import type { Account, Wallet } from "@/lib/types";

type Step = "budget" | "occupation" | "thinking" | "review" | "validate" | "plan";
const STAGE: Record<Step, number> = { budget: 2, occupation: 2, thinking: 2, review: 3, validate: 4, plan: 5 };
const STAGE_NAME = ["", "Account", "AI allocation", "Plan review", "Validation", "Plan setup", "Dashboard"];

const ease = [0.16, 1, 0.3, 1] as const;

export function Onboarding({ addAccount = false }: { addAccount?: boolean }) {
  const router = useRouter();
  const { state, actions } = useStore();
  const [step, setStep] = useState<Step>("budget");
  const [budget, setBudget] = useState<number>(0);
  const [occupation, setOccupation] = useState("");
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [name, setName] = useState(addAccount ? "" : "Personal");
  const [kind, setKind] = useState<Account["kind"]>("Personal");
  const [currency, setCurrency] = useState<Currency>("NGN");
  const [tier, setTier] = useState(state.plan);

  useEffect(() => {
    if (state.hydrated && !state.user) router.replace("/signup");
  }, [state.hydrated, state.user, router]);

  useEffect(() => {
    if (step !== "thinking") return;
    const t = setTimeout(() => {
      setWallets(generatePlan(budget, occupation));
      setStep("review");
    }, 2200);
    return () => clearTimeout(t);
  }, [step, budget, occupation]);

  const v = useMemo(() => validatePlan(budget, wallets), [budget, wallets]);
  const sym = CURRENCIES[currency].symbol;

  function finish() {
    actions.setPlan(tier);
    actions.createAccount({
      name: name.trim() || (kind === "Business" ? "Business" : "Personal"),
      kind,
      currency,
      occupation: occupation.trim() || "Custom",
      budget,
      wallets,
    });
    router.push("/app");
  }

  return (
    <div className="grain relative min-h-dvh overflow-hidden bg-ink-900 text-white">
      <div className="grid-lines absolute inset-0 [mask-image:radial-gradient(ellipse_at_50%_30%,black,transparent_70%)]" />
      <div className="absolute left-1/2 top-[-200px] h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-mint/12 blur-[140px]" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Logo href={addAccount ? "/app" : "/"} />
        <div className="hidden items-center gap-2 sm:flex">
          {[2, 3, 4, 5].map((n) => (
            <div key={n} className="flex items-center gap-2">
              <span className={cn("grid h-7 w-7 place-items-center rounded-full text-xs font-medium transition", STAGE[step] > n ? "bg-mint text-ink-900" : STAGE[step] === n ? "bg-white text-ink-900" : "bg-white/8 text-fg-dim")}>
                {STAGE[step] > n ? <Check size={13} /> : n}
              </span>
              <span className={cn("hidden text-xs md:inline", STAGE[step] === n ? "text-white" : "text-fg-dim")}>{STAGE_NAME[n]}</span>
              {n < 5 && <span className="mx-1 h-px w-6 bg-white/15" />}
            </div>
          ))}
        </div>
        {addAccount && (
          <button onClick={() => router.push("/app")} className="grid h-10 w-10 place-items-center rounded-full bg-white/8" aria-label="Cancel">
            <X size={18} />
          </button>
        )}
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <AnimatePresence mode="wait">
          {step === "budget" && (
            <Panel key="budget">
              <Kicker>Question 1 of 2 · Budget</Kicker>
              <H>
                How much do you want to <em className="text-gradient font-serif font-normal">plan</em> this month?
              </H>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (budget > 0) setStep("occupation");
                }}
                className="mt-12"
              >
                {addAccount && (
                  <div className="mb-8 flex flex-wrap gap-2">
                    {CURRENCY_CODES.map((c) => (
                      <button type="button" key={c} onClick={() => setCurrency(c)} className={cn("rounded-full border px-4 py-2 text-sm transition", currency === c ? "border-mint bg-mint text-ink-900" : "border-white/15 text-fg-dim hover:border-white/40")}>
                        {CURRENCIES[c].symbol} {c}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex items-baseline gap-3 border-b border-white/20 pb-4 focus-within:border-mint">
                  <span className="font-display text-5xl text-fg-dim sm:text-7xl">{sym}</span>
                  <input
                    autoFocus
                    inputMode="numeric"
                    value={budget ? budget.toLocaleString() : ""}
                    onChange={(e) => setBudget(Number(e.target.value.replace(/[^\d]/g, "")) || 0)}
                    placeholder="0"
                    className="w-full bg-transparent font-display text-6xl font-bold tracking-[-0.04em] text-white outline-none placeholder:text-white/15 sm:text-8xl"
                    aria-label="Monthly budget"
                  />
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  {BUDGET_SUGGESTIONS.map((b) => (
                    <button type="button" key={b} onClick={() => setBudget(b)} className="rounded-full border border-white/15 px-4 py-2 text-sm text-fg-dim transition hover:border-mint hover:text-white">
                      {money(b, currency)}
                    </button>
                  ))}
                </div>
                <Nav>
                  <span />
                  <Button size="lg" type="submit" disabled={budget <= 0}>
                    Continue <ArrowRight size={18} />
                  </Button>
                </Nav>
              </form>
            </Panel>
          )}

          {step === "occupation" && (
            <Panel key="occupation">
              <Kicker>Question 2 of 2 · Occupation</Kicker>
              <H>
                What do you do for a <em className="text-gradient font-serif font-normal">living</em>?
              </H>
              <p className="mt-4 max-w-xl text-fg-dim">Your occupation shapes the wallets: a nurse&apos;s shifts, a freelancer&apos;s dry months and a trader&apos;s stock all need different jobs.</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (occupation.trim()) setStep("thinking");
                }}
                className="mt-12"
              >
                <input
                  autoFocus
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder="e.g. Nurse, Student, Software Developer"
                  className="w-full border-b border-white/20 bg-transparent pb-4 font-display text-4xl font-semibold tracking-[-0.03em] text-white outline-none placeholder:text-white/15 focus:border-mint sm:text-6xl"
                  aria-label="Occupation"
                />
                <div className="mt-6 flex flex-wrap gap-2">
                  {OCCUPATION_SUGGESTIONS.map((o) => (
                    <button type="button" key={o} onClick={() => setOccupation(o)} className={cn("rounded-full border px-4 py-2 text-sm transition", occupation === o ? "border-mint bg-mint text-ink-900" : "border-white/15 text-fg-dim hover:border-mint hover:text-white")}>
                      {o}
                    </button>
                  ))}
                </div>
                <Nav>
                  <Button type="button" variant="ghost" className="text-fg-dim hover:bg-white/5 hover:text-white" onClick={() => setStep("budget")}>
                    <ArrowLeft size={16} /> Back
                  </Button>
                  <Button size="lg" type="submit" disabled={!occupation.trim()}>
                    <Sparkles size={18} /> Design my wallets
                  </Button>
                </Nav>
              </form>
            </Panel>
          )}

          {step === "thinking" && (
            <Panel key="thinking" className="grid min-h-[60vh] place-items-center text-center">
              <div>
                <div className="relative mx-auto mb-10 h-40 w-40">
                  {[0, 1, 2].map((i) => (
                    <motion.span key={i} className="absolute inset-0 rounded-full border border-mint/40" initial={{ scale: 0.4, opacity: 0.8 }} animate={{ scale: 1.4, opacity: 0 }} transition={{ duration: 2, repeat: Infinity, delay: i * 0.6, ease: "easeOut" }} />
                  ))}
                  <div className="absolute inset-[30%] grid place-items-center rounded-full bg-mint text-ink-900">
                    <Sparkles />
                  </div>
                </div>
                <Kicker>Designing wallets</Kicker>
                <h2 className="mt-3 font-display text-4xl font-bold tracking-[-0.04em]">
                  Analysing <span className="text-mint">{occupation}</span> on {money(budget, currency)}…
                </h2>
                <p className="mt-3 text-fg-dim">{archetypeFor(occupation) ? `Matched the ${archetypeFor(occupation)!.label.toLowerCase()} blueprint.` : "Building a balanced custom blueprint."}</p>
              </div>
            </Panel>
          )}

          {step === "review" && (
            <Panel key="review">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div>
                  <Kicker>Stage 3 of 6 · AI plan review</Kicker>
                  <H small>
                    Your custom <em className="text-gradient font-serif font-normal">wallet</em> plan
                  </H>
                  <p className="mt-3 max-w-xl text-fg-dim">Adjust names and amounts. Planned amounts stay separate from actual cash; balances only move when you deposit or fund.</p>
                </div>
                <span className="rounded-full border border-white/15 px-4 py-2 text-sm text-fg-dim">
                  {occupation} · {money(budget, currency)}
                </span>
              </div>

              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                <Stat label="Intended budget" value={money(budget, currency)} />
                <Stat label="Total allocated" value={money(v.allocated, currency)} tone={v.diff === 0 ? "ok" : undefined} />
                <Stat label={v.diff >= 0 ? "Unallocated" : "Over budget"} value={money(Math.abs(v.diff), currency)} tone={v.diff === 0 ? "ok" : "warn"} />
              </div>

              <div className="mt-6 flex h-2.5 overflow-hidden rounded-full bg-white/8">
                {wallets.map((w) => (
                  <motion.div key={w.id} layout style={{ background: w.color, width: `${budget ? (w.planned / Math.max(budget, v.allocated)) * 100 : 0}%` }} transition={{ duration: 0.6, ease }} />
                ))}
              </div>

              <div className="mt-8 grid gap-3 md:grid-cols-2">
                {wallets.map((w) => (
                  <WalletEditor
                    key={w.id}
                    w={w}
                    sym={sym}
                    onChange={(nw) => setWallets((ws) => ws.map((x) => (x.id === w.id ? nw : x)))}
                    onDelete={() => setWallets((ws) => ws.filter((x) => x.id !== w.id))}
                  />
                ))}
                <button
                  onClick={() => setWallets((ws) => [...ws, { id: uid("w"), name: `New wallet ${ws.length + 1}`, icon: "💼", color: "#26B7BA", planned: Math.max(0, v.diff), balance: 0, subwallets: [] }])}
                  className="grid min-h-[140px] place-items-center rounded-[24px] border border-dashed border-white/15 text-fg-dim transition hover:border-mint hover:text-white"
                >
                  <span className="flex items-center gap-2">
                    <Plus size={18} /> Add primary wallet
                  </span>
                </button>
              </div>

              <div className="mt-10 grid gap-4 rounded-[24px] border border-white/10 bg-white/[0.03] p-6 sm:grid-cols-[1fr_auto]">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="label mb-2 block text-fg-dim">Account name</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Personal" className="h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-white outline-none focus:border-mint" />
                  </label>
                  <div>
                    <span className="label mb-2 block text-fg-dim">Account type</span>
                    <div className="flex gap-2">
                      {(["Personal", "Business"] as const).map((k) => (
                        <button key={k} onClick={() => setKind(k)} className={cn("h-12 flex-1 rounded-xl border text-sm transition", kind === k ? "border-mint bg-mint/10 text-white" : "border-white/10 text-fg-dim")}>
                          {k}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <Nav>
                <Button variant="ghost" className="text-fg-dim hover:bg-white/5 hover:text-white" onClick={() => setStep("occupation")}>
                  <ArrowLeft size={16} /> Change budget / occupation
                </Button>
                <Button size="lg" onClick={() => setStep("validate")} disabled={!wallets.length}>
                  Continue to validation <ArrowRight size={18} />
                </Button>
              </Nav>
            </Panel>
          )}

          {step === "validate" && (
            <Panel key="validate" className="mx-auto max-w-2xl">
              <Kicker>Stage 4 of 6 · Allocation validation</Kicker>
              <H small>{v.ok ? <>Every naira has a <em className="text-gradient font-serif font-normal">job</em>.</> : "Almost there."}</H>
              <p className="mt-3 text-fg-dim">Confirming an exact budget match, unique wallets and valid sub-wallet limits.</p>
              <div className="mt-10 space-y-3">
                {v.checks.map((c, i) => (
                  <motion.div key={c.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.18, ease }} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4">
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.35 + i * 0.18, type: "spring" }} className={cn("grid h-8 w-8 place-items-center rounded-full", c.ok ? "bg-mint text-ink-900" : "bg-amber-400/20 text-amber-300")}>
                      {c.ok ? <Check size={16} /> : "!"}
                    </motion.span>
                    <div className="flex-1">
                      <div className="font-medium">{c.label}</div>
                      <div className="text-sm text-fg-dim">{c.detail}</div>
                    </div>
                  </motion.div>
                ))}
              </div>
              {v.diff > 0 && (
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    className="border-white/15 bg-transparent text-white hover:border-mint"
                    onClick={() => {
                      const total = wallets.reduce((a, w) => a + w.planned, 0) || 1;
                      let rest = v.diff;
                      setWallets(
                        wallets.map((w, i) => {
                          const add = i === wallets.length - 1 ? rest : Math.floor((v.diff * w.planned) / total);
                          rest -= add;
                          return { ...w, planned: w.planned + add };
                        }),
                      );
                    }}
                  >
                    Distribute across wallets
                  </Button>
                  <Button
                    variant="outline"
                    className="border-white/15 bg-transparent text-white hover:border-mint"
                    onClick={() => {
                      const buf = wallets.find((w) => /buffer|reserve/i.test(w.name));
                      if (buf) setWallets(wallets.map((w) => (w.id === buf.id ? { ...w, planned: w.planned + v.diff } : w)));
                      else setWallets([...wallets, { id: uid("w"), name: "Buffer Reserve", icon: "🛡️", color: "#F5C451", planned: v.diff, balance: 0, subwallets: [] }]);
                    }}
                  >
                    Assign to Buffer Reserve
                  </Button>
                </div>
              )}
              <Nav>
                <Button variant="ghost" className="text-fg-dim hover:bg-white/5 hover:text-white" onClick={() => setStep("review")}>
                  <ArrowLeft size={16} /> Edit plan
                </Button>
                <Button size="lg" disabled={!v.ok} onClick={() => setStep("plan")}>
                  Proceed to plan setup <ArrowRight size={18} />
                </Button>
              </Nav>
            </Panel>
          )}

          {step === "plan" && (
            <Panel key="plan">
              <Kicker>Stage 5 of 6 · Plan setup</Kicker>
              <H small>
                Connect your validated <em className="text-gradient font-serif font-normal">wallet</em> system
              </H>
              <p className="mt-3 max-w-2xl text-fg-dim">Pick a plan to link your allocation to your Main Wallet and dashboard. Junior is free; no card required.</p>
              <div className="mt-10 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {PLANS.map((p) => {
                  const tooSmall = budget > p.capValue;
                  const on = tier === p.tier;
                  return (
                    <button
                      key={p.tier}
                      disabled={tooSmall}
                      onClick={() => setTier(p.tier)}
                      className={cn("relative rounded-[24px] border p-6 text-left transition disabled:opacity-35", on ? "border-mint bg-mint/[0.08]" : "border-white/10 bg-white/[0.03] hover:border-white/30")}
                    >
                      {on && <span className="absolute right-5 top-5 grid h-6 w-6 place-items-center rounded-full bg-mint text-ink-900"><Check size={14} /></span>}
                      <div className="label text-mint">{p.tier}</div>
                      <div className="mt-3 font-serif text-xl italic">{p.title}</div>
                      <div className="mt-3 font-display text-3xl font-bold">
                        {p.price}
                        <span className="text-sm font-normal text-fg-dim"> {p.per}</span>
                      </div>
                      <div className="mt-1 text-sm text-fg-dim">Up to {p.cap}</div>
                      {tooSmall && <div className="mt-3 text-xs text-amber-300">Your budget exceeds this cap</div>}
                    </button>
                  );
                })}
              </div>
              <Nav>
                <Button variant="ghost" className="text-fg-dim hover:bg-white/5 hover:text-white" onClick={() => setStep("validate")}>
                  <ArrowLeft size={16} /> Back
                </Button>
                <Button size="lg" onClick={finish} disabled={budget > (PLANS.find((p) => p.tier === tier)?.capValue ?? 0)}>
                  Activate {tier} & launch dashboard <ArrowRight size={18} />
                </Button>
              </Nav>
            </Panel>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.section initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.6, ease }} className={cn("pt-8 sm:pt-16", className)}>
      {children}
    </motion.section>
  );
}

const Kicker = ({ children }: { children: React.ReactNode }) => <div className="label text-mint">{children}</div>;

function H({ children, small }: { children: React.ReactNode; small?: boolean }) {
  return <h1 className={cn("mt-4 max-w-4xl font-display font-bold leading-[0.95] tracking-[-0.045em]", small ? "text-[clamp(2.2rem,5vw,4rem)]" : "text-[clamp(2.6rem,6.5vw,5.6rem)]")}>{children}</h1>;
}

function Nav({ children }: { children: React.ReactNode }) {
  return <div className="mt-14 flex items-center justify-between gap-4">{children}</div>;
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "ok" | "warn" }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4">
      <div className="label text-fg-dim">{label}</div>
      <div className={cn("mt-1 font-display text-3xl font-bold tabular tracking-tight", tone === "ok" && "text-mint", tone === "warn" && "text-amber-300")}>{value}</div>
    </div>
  );
}

function WalletEditor({ w, sym, onChange, onDelete }: { w: Wallet; sym: string; onChange: (w: Wallet) => void; onDelete: () => void }) {
  const subTotal = w.subwallets.reduce((a, s) => a + s.planned, 0);
  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-xl" style={{ background: `${w.color}22` }}>
          {w.icon}
        </span>
        <input value={w.name} onChange={(e) => onChange({ ...w, name: e.target.value })} className="min-w-0 flex-1 bg-transparent font-display text-lg font-semibold outline-none" aria-label="Wallet name" />
        <div className="flex items-center rounded-xl border border-white/10 bg-white/5 px-3 focus-within:border-mint">
          <span className="text-fg-dim">{sym}</span>
          <input
            inputMode="numeric"
            value={w.planned.toLocaleString()}
            onChange={(e) => onChange({ ...w, planned: Number(e.target.value.replace(/[^\d]/g, "")) || 0 })}
            className="h-10 w-28 bg-transparent pl-1 text-right tabular outline-none"
            aria-label={`${w.name} amount`}
          />
        </div>
        <button onClick={onDelete} className="grid h-9 w-9 place-items-center rounded-full text-fg-dim transition hover:bg-red-500/15 hover:text-red-300" aria-label="Delete wallet">
          <Trash2 size={15} />
        </button>
      </div>
      {w.subwallets.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-white/8 pt-4">
          {w.subwallets.map((s) => (
            <div key={s.id} className="flex items-center gap-3 text-sm">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: w.color }} />
              <input value={s.name} onChange={(e) => onChange({ ...w, subwallets: w.subwallets.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)) })} className="min-w-0 flex-1 bg-transparent text-fg-dim outline-none focus:text-white" aria-label="Sub-wallet name" />
              <span className="text-fg-dim">{sym}</span>
              <input
                inputMode="numeric"
                value={s.planned.toLocaleString()}
                onChange={(e) => onChange({ ...w, subwallets: w.subwallets.map((x) => (x.id === s.id ? { ...x, planned: Number(e.target.value.replace(/[^\d]/g, "")) || 0 } : x)) })}
                className="w-24 bg-transparent text-right tabular text-white outline-none"
                aria-label={`${s.name} amount`}
              />
            </div>
          ))}
          <Bar value={subTotal} max={w.planned} color={subTotal > w.planned ? "#ff5d5d" : w.color} className="mt-3 bg-white/8" />
        </div>
      )}
    </motion.div>
  );
}
