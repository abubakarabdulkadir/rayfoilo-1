"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeftRight,
  Bell,
  Bot,
  ChevronDown,
  Goal,
  Home,
  Landmark,
  LineChart,
  ListOrdered,
  LogOut,
  Menu,
  Plus,
  Settings,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ActionsProvider } from "@/components/app/Actions";
import { Logo, ScoreRing, cn } from "@/components/ui";
import { money } from "@/lib/currency";
import { disciplineScore } from "@/lib/score";
import { useStore } from "@/lib/store";

const NAV = [
  { href: "/app", label: "Home", icon: Home },
  { href: "/app/wallets", label: "Wallets", icon: Wallet },
  { href: "/app/transactions", label: "Transactions", icon: ListOrdered },
  { href: "/app/goals", label: "Goals", icon: Goal },
  { href: "/app/income", label: "Income", icon: TrendingUp },
  { href: "/app/exchange", label: "Exchange", icon: ArrowLeftRight },
  { href: "/app/insights", label: "Insights", icon: LineChart },
  { href: "/app/coach", label: "AI Coach", icon: Bot },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

export function Shell({ children }: { children: ReactNode }) {
  const { state, account } = useStore();
  const router = useRouter();
  const path = usePathname();
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    if (!state.hydrated) return;
    if (!state.user) router.replace("/signin");
    else if (!state.accounts.length) router.replace("/onboarding");
  }, [state.hydrated, state.user, state.accounts.length, router]);

  if (!state.hydrated || !state.user || !account) {
    // Keep {children} in the tree (pages render nothing until an account exists)
    // so Next can still validate the segment for instant navigation.
    return (
      <ActionsProvider>
        <div className="grid min-h-dvh place-items-center bg-paper">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-mint border-t-transparent" />
        </div>
        {children}
      </ActionsProvider>
    );
  }

  const score = disciplineScore(account);
  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-3 pb-8 pt-1">
        <Logo href="/app" />
      </div>
      <nav className="flex-1 space-y-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const on = href === "/app" ? path === "/app" : path.startsWith(href);
          return (
            <Link key={href} href={href} onClick={() => setMobile(false)} className={cn("relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[14px] transition", on ? "text-ink-900" : "text-fg-dim hover:bg-white/5 hover:text-white")}>
              {on && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-2xl bg-mint" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
              <Icon size={17} className="relative" />
              <span className="relative font-medium">{label}</span>
            </Link>
          );
        })}
      </nav>
      <Link href="/app/insights" className="mt-6 flex items-center gap-3 rounded-3xl border border-white/10 bg-white/[0.04] p-3 transition hover:border-mint/40">
        <ScoreRing value={score} size={52} stroke={5} dark label={false} />
        <div>
          <div className="label text-fg-dim">Discipline</div>
          <div className="font-display text-xl font-bold text-white tabular">{score}<span className="text-sm font-normal text-fg-dim">/100</span></div>
        </div>
      </Link>
      <div className="mt-3 rounded-2xl px-3 py-2 label text-fg-dim/70">{state.plan} plan</div>
    </div>
  );

  return (
    <ActionsProvider>
      <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[256px_1fr]">
        <aside className="grain sticky top-0 hidden h-dvh overflow-hidden bg-ink-900 p-4 lg:block">
          <div className="relative z-10 h-full">{sidebar}</div>
        </aside>
        <AnimatePresence>
          {mobile && (
            <motion.div className="fixed inset-0 z-[70] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="absolute inset-0 bg-ink-950/60" onClick={() => setMobile(false)} />
              <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ ease: [0.16, 1, 0.3, 1], duration: 0.5 }} className="absolute inset-y-0 left-0 w-[272px] bg-ink-900 p-4">
                {sidebar}
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="min-w-0">
          <TopBar onMenu={() => setMobile(true)} />
          <main className="mx-auto max-w-[1280px] px-4 pb-24 pt-2 sm:px-8">{children}</main>
        </div>
      </div>
    </ActionsProvider>
  );
}

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && close();
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open, close]);
  return ref;
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const { state, account, actions } = useStore();
  const router = useRouter();
  const [menu, setMenu] = useState<"acc" | "bell" | "user" | null>(null);
  const close = () => setMenu(null);
  const ref = useOutside(menu !== null, close);
  if (!account) return null;
  const initials = `${state.user?.firstName?.[0] ?? ""}${state.user?.lastName?.[0] ?? ""}`.toUpperCase() || "R";

  return (
    <header ref={ref} className="sticky top-0 z-40 border-b border-line/60 bg-paper/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-3 px-4 sm:px-8">
        <button onClick={onMenu} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink-800/5 lg:hidden" aria-label="Open menu">
          <Menu size={20} />
        </button>

        <div className="relative">
          <button onClick={() => setMenu(menu === "acc" ? null : "acc")} className="flex items-center gap-2.5 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-3 transition hover:border-ink-800/20">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-ink-800 text-white"><Landmark size={14} /></span>
            <span className="text-left leading-tight">
              <span className="block text-sm font-semibold">{account.name}</span>
              <span className="block label text-[10px] text-fg-3">{account.kind} · {account.currency}</span>
            </span>
            <ChevronDown size={15} className="text-fg-3" />
          </button>
          {menu === "acc" && (
            <Pop className="left-0 w-72">
              <div className="label px-3 pb-2 pt-1 text-fg-3">Switch account</div>
              {state.accounts.map((a) => (
                <button key={a.id} onClick={() => { actions.switchAccount(a.id); close(); }} className={cn("flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm hover:bg-subtle", a.id === account.id && "bg-mint-surface")}>
                  <span>
                    <span className="block font-medium">{a.name}</span>
                    <span className="label text-[10px] text-fg-3">{a.kind} · {a.currency}</span>
                  </span>
                  <span className="tabular text-fg-2">{money(a.main + a.wallets.reduce((s, w) => s + Math.max(0, w.balance), 0), a.currency, { compact: true })}</span>
                </button>
              ))}
              <Link href="/new-account" onClick={close} className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-teal-dark hover:bg-subtle">
                <Plus size={15} /> Add new account
              </Link>
            </Pop>
          )}
        </div>

        <div className="flex-1" />

        <div className="relative">
          <button onClick={() => setMenu(menu === "bell" ? null : "bell")} className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-ink-800/5" aria-label="Notifications">
            <Bell size={18} />
            {state.notices.length > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-mint ring-2 ring-paper" />}
          </button>
          {menu === "bell" && (
            <Pop className="right-0 w-80">
              <div className="flex items-center justify-between px-3 pb-2 pt-1">
                <span className="label text-fg-3">Notifications</span>
                {state.notices.length > 0 && <button onClick={actions.dismissNotices} className="text-xs text-teal-dark">Mark all read</button>}
              </div>
              {state.notices.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-fg-3">All caught up. Silence is a feature.</p>
              ) : (
                <div className="max-h-80 space-y-1 overflow-y-auto">
                  {state.notices.map((n) => (
                    <div key={n.id} className="flex gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-subtle">
                      <span className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", n.tone === "success" ? "bg-mint" : n.tone === "warn" ? "bg-amber-400" : "bg-teal")} />
                      {n.text}
                    </div>
                  ))}
                </div>
              )}
            </Pop>
          )}
        </div>

        <div className="relative">
          <button onClick={() => setMenu(menu === "user" ? null : "user")} className="grid h-10 w-10 place-items-center rounded-full bg-brand font-display text-sm font-bold text-ink-900" aria-label="Account menu">
            {initials}
          </button>
          {menu === "user" && (
            <Pop className="right-0 w-64">
              <div className="px-3 pb-3 pt-1">
                <div className="font-semibold">{state.user?.firstName} {state.user?.lastName}</div>
                <div className="truncate text-xs text-fg-3">{state.user?.email}</div>
              </div>
              <Link href="/app/settings" onClick={close} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-subtle"><Settings size={15} /> Settings & plan</Link>
              <Link href="/new-account" onClick={close} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-subtle"><Bot size={15} /> Recalibrate with AI</Link>
              <button onClick={() => { actions.signOut(); router.push("/signin"); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-red-600 hover:bg-red-500/5"><LogOut size={15} /> Sign out</button>
            </Pop>
          )}
        </div>
      </div>
    </header>
  );
}

function Pop({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.2 }} className={cn("absolute top-[calc(100%+8px)] rounded-2xl border border-line bg-white p-2 shadow-xl shadow-ink-800/10", className)}>
      {children}
    </motion.div>
  );
}

export function PageHead({ kicker, title, children }: { kicker: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-8 pt-8">
      <div>
        <div className="label text-teal">{kicker}</div>
        <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3.2rem)] font-bold leading-none tracking-[-0.045em]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

