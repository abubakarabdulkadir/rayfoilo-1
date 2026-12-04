"use client";

import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Globe, PiggyBank, Wallet as WalletIcon } from "lucide-react";
import { cn } from "@/components/ui";
import { money, type Currency } from "@/lib/currency";
import type { Transaction, Wallet } from "@/lib/types";

const TX_META: Record<Transaction["type"], { icon: typeof ArrowUpRight; tone: string; sign: 1 | -1 | 0 }> = {
  inflow: { icon: ArrowDownLeft, tone: "bg-mint-surface text-mint-dark", sign: 1 },
  expense: { icon: ArrowUpRight, tone: "bg-red-500/8 text-red-500", sign: -1 },
  fund: { icon: WalletIcon, tone: "bg-teal-surface text-teal-dark", sign: 0 },
  move: { icon: ArrowLeftRight, tone: "bg-subtle text-fg-2", sign: 0 },
  goal: { icon: PiggyBank, tone: "bg-amber-400/15 text-amber-600", sign: 0 },
  exchange: { icon: Globe, tone: "bg-teal-surface text-teal-dark", sign: 0 },
};

const STATUS_TONE: Record<Transaction["status"], string> = {
  Completed: "bg-mint-surface text-mint-dark",
  Pending: "bg-subtle text-fg-2",
  Exception: "bg-amber-400/15 text-amber-700",
  Overspend: "bg-red-500/10 text-red-600",
};

export function TxRow({ t, wallets, currency, onDelete }: { t: Transaction; wallets: Wallet[]; currency: Currency; onDelete?: () => void }) {
  const m = TX_META[t.type];
  const w = wallets.find((x) => x.id === t.walletId);
  const Icon = m.icon;
  return (
    <div className="group flex items-center gap-4 py-3.5">
      <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-2xl", m.tone)}>
        <Icon size={17} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-medium">{t.label}</div>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-fg-3">
          <span className="capitalize">{t.type}</span>
          {w && <span>· {w.icon} {w.name}</span>}
        </div>
      </div>
      <span className={cn("hidden rounded-full px-2.5 py-1 text-[11px] font-medium sm:inline", STATUS_TONE[t.status])}>{t.status}</span>
      <span className={cn("w-28 text-right font-display font-semibold tabular", m.sign === 1 && "text-mint-dark", m.sign === -1 && "text-fg")}>
        {m.sign === 1 ? "+" : m.sign === -1 ? "−" : ""}
        {money(t.amount, currency)}
      </span>
      {onDelete && (
        <button onClick={onDelete} className="hidden text-xs text-fg-3 opacity-0 transition hover:text-red-500 group-hover:opacity-100 sm:block" aria-label="Delete entry">
          ✕
        </button>
      )}
    </div>
  );
}

export function StatTile({ label, value, sub, className, dark }: { label: string; value: string; sub?: string; className?: string; dark?: boolean }) {
  return (
    <div className={cn("rounded-[24px] p-5", dark ? "bg-ink-800 text-white" : "border border-line/80 bg-white", className)}>
      <div className={cn("label", dark ? "text-fg-dim" : "text-fg-3")}>{label}</div>
      <div className="mt-2 font-display text-[1.75rem] font-bold leading-none tracking-[-0.03em] tabular">{value}</div>
      {sub && <div className={cn("mt-1.5 text-xs", dark ? "text-fg-dim" : "text-fg-3")}>{sub}</div>}
    </div>
  );
}
