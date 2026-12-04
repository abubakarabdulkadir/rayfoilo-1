"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Bot, Target } from "lucide-react";
import { motion } from "motion/react";
import { useActions } from "@/components/app/Actions";
import { TxRow } from "@/components/app/bits";
import { Bar, Button, Card, Empty, ScoreRing, cn } from "@/components/ui";
import { money } from "@/lib/currency";
import { disciplineScore, scoreBand } from "@/lib/score";
import { useStore } from "@/lib/store";

export default function Home() {
  const { state, account: acc } = useStore();
  const open = useActions();
  if (!acc) return null;
  const fmt = (n: number) => money(n, acc.currency);
  const inWallets = acc.wallets.reduce((a, w) => a + Math.max(0, w.balance), 0);
  const planned = acc.wallets.reduce((a, w) => a + w.planned, 0);
  const funded = acc.wallets.filter((w) => w.balance > 0).length;
  const score = disciplineScore(acc);
  const band = scoreBand(score);
  const expenses = acc.transactions.filter((t) => t.type === "expense");
  const spent = expenses.reduce((a, t) => a + t.amount, 0);
  const byWallet = acc.wallets.map((w) => ({ w, s: expenses.filter((t) => t.walletId === w.id).reduce((a, t) => a + t.amount, 0) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);

  const next =
    acc.main === 0 && inWallets === 0
      ? { t: "Deposit your first inflow", d: "Add money to your Main Wallet, then give every naira a job.", cta: "Add money", fn: () => open({ k: "deposit" }) }
      : acc.main > 0
        ? { t: `${fmt(acc.main)} has no job yet`, d: "Fund your approved wallets so this cash is working toward the plan.", cta: "Fund wallets", fn: () => open({ k: "fund" }) }
        : acc.wallets.some((w) => w.balance < 0)
          ? { t: "A wallet is over plan", d: "Make a conscious trade-off from a wallet with room to spare.", cta: "Move money", fn: () => open({ k: "move" }) }
          : !acc.goals.length
            ? { t: "Set your first goal", d: "An emergency fund protects every other plan you make.", cta: "Set a goal", fn: () => open({ k: "goal" }) }
            : { t: "You're on plan", d: "Log spending as it happens. When all is well, RAYFOLIO stays quiet.", cta: "Record spending", fn: () => open({ k: "spend" }) };

  return (
    <div className="space-y-4 pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4">
        <div>
          <div className="label text-teal">Discipline today. Freedom tomorrow.</div>
          <h1 className="mt-2 font-display text-[clamp(2rem,4.5vw,3.6rem)] font-bold leading-none tracking-[-0.045em]">
            Hello, {state.user?.firstName || "there"}<span className="text-mint">.</span>
          </h1>
        </div>
        <div className="label text-fg-3">{acc.occupation} plan · {fmt(acc.budget)}</div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        {/* Balance hero */}
        <Card dark className="grain min-h-[320px] p-7 sm:p-9">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-mint/20 blur-3xl" />
          <div className="relative z-10 flex h-full flex-col">
            <div className="label text-fg-dim">Total account funds · actual</div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-3 font-display text-[clamp(2.8rem,7vw,5.2rem)] font-bold leading-none tracking-[-0.05em] tabular">
              {fmt(acc.main + inWallets)}
            </motion.div>
            <div className="mt-6 grid grid-cols-3 gap-4 border-t border-white/10 pt-5 text-sm">
              <div>
                <div className="text-fg-dim">Main Wallet</div>
                <div className="mt-1 font-semibold tabular">{fmt(acc.main)}</div>
              </div>
              <div>
                <div className="text-fg-dim">In wallets</div>
                <div className="mt-1 font-semibold tabular">{fmt(inWallets)}</div>
              </div>
              <div>
                <div className="text-fg-dim">Planned</div>
                <div className="mt-1 font-semibold tabular">{fmt(planned)}</div>
              </div>
            </div>
            <div className="mt-auto grid grid-cols-2 gap-2 pt-8 sm:grid-cols-4">
              {[
                { l: "Add money", s: "Record inflow", i: ArrowDownLeft, k: "deposit" as const, primary: true },
                { l: "Deduct", s: "Record spending", i: ArrowUpRight, k: "spend" as const },
                { l: "Move", s: "Between wallets", i: ArrowLeftRight, k: "move" as const },
                { l: "Set goal", s: "Milestone", i: Target, k: "goal" as const },
              ].map((a) => (
                <button key={a.l} onClick={() => open({ k: a.k })} className={cn("group flex items-center gap-3 rounded-2xl p-3 text-left transition", a.primary ? "bg-mint text-ink-900" : "bg-white/6 hover:bg-white/10")}>
                  <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-transform group-hover:scale-110", a.primary ? "bg-ink-900/10" : "bg-white/8")}>
                    <a.i size={16} />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{a.l}</span>
                    <span className={cn("block text-[11px]", a.primary ? "text-ink-900/60" : "text-fg-dim")}>{a.s}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Score */}
        <Card className="flex flex-col">
          <div className="flex items-center justify-between">
            <div className="label text-fg-3">Financial Discipline Score</div>
            <span className="rounded-full bg-mint-surface px-2.5 py-1 text-[11px] font-medium text-mint-dark">Live</span>
          </div>
          <div className="my-5 grid place-items-center">
            <ScoreRing value={score} size={180} />
          </div>
          <div className="text-center">
            <div className={cn("font-display text-lg font-semibold", band.tone)}>{band.label}</div>
            <div className="mt-1 text-sm text-fg-2">
              {funded}/{acc.wallets.length} wallets funded · {expenses.length} spends logged
            </div>
          </div>
          <Link href="/app/insights" className="mt-auto inline-flex items-center justify-center gap-1.5 pt-5 text-sm font-medium text-teal-dark">
            See what moves it <ArrowRight size={14} />
          </Link>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Next step */}
        <Card className="bg-mint-surface border-mint/30">
          <div className="label text-teal-dark">Next recommended step</div>
          <div className="mt-3 font-display text-2xl font-bold tracking-tight">{next.t}</div>
          <p className="mt-2 text-sm text-fg-2">{next.d}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button size="sm" onClick={next.fn}>{next.cta}</Button>
            <Link href="/app/coach" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] text-fg-2 hover:bg-white/60">
              <Bot size={14} /> Ask AI coach
            </Link>
          </div>
        </Card>

        {/* Wallets */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="label text-fg-3">My wallets</div>
              <div className="mt-1 text-sm text-fg-2">{fmt(inWallets)} of {fmt(planned)} planned is funded</div>
            </div>
            <Link href="/app/wallets" className="text-sm font-medium text-teal-dark">Manage →</Link>
          </div>
          <div className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {acc.wallets.slice(0, 6).map((w) => (
              <button key={w.id} onClick={() => open({ k: w.balance < w.planned && acc.main > 0 ? "fund" : "spend", walletId: w.id })} className="text-left">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium"><span>{w.icon}</span>{w.name}</span>
                  <span className={cn("tabular", w.balance < 0 ? "text-red-500" : "text-fg-2")}>{fmt(w.balance)}<span className="text-fg-3"> / {money(w.planned, acc.currency, { compact: true })}</span></span>
                </div>
                <Bar value={w.balance} max={w.planned} color={w.color} className="mt-2" />
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <div className="flex items-center justify-between">
            <div className="label text-fg-3">Spending overview</div>
            <span className="label text-fg-3">Live ledger</span>
          </div>
          <div className="mt-3 font-display text-4xl font-bold tracking-tight tabular">{fmt(spent)}</div>
          <div className="text-sm text-fg-3">Total recorded outflows</div>
          {byWallet.length ? (
            <>
              <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-subtle">
                {byWallet.map(({ w, s }) => (
                  <motion.div key={w.id} style={{ background: w.color }} initial={{ width: 0 }} animate={{ width: `${(s / spent) * 100}%` }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} />
                ))}
              </div>
              <div className="mt-5 space-y-2.5">
                {byWallet.slice(0, 5).map(({ w, s }) => (
                  <div key={w.id} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: w.color }} />{w.name}</span>
                    <span className="tabular text-fg-2">{fmt(s)} · {Math.round((s / spent) * 100)}%</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="mt-6 text-sm text-fg-3">No spending recorded yet. Record an expense to see your category breakdown.</p>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div className="label text-fg-3">Recent activity</div>
            <Link href="/app/transactions" className="text-sm font-medium text-teal-dark">View all →</Link>
          </div>
          {acc.transactions.length ? (
            <div className="mt-2 divide-y divide-divider">
              {acc.transactions.slice(0, 5).map((t) => (
                <TxRow key={t.id} t={t} wallets={acc.wallets} currency={acc.currency} />
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <Empty icon="🌱" title="A clean slate" body="Deposit funds into your Main Wallet and fund your wallets to start tracking real spending." action={<Button size="sm" onClick={() => open({ k: "deposit" })}>+ Deposit funds</Button>} />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
