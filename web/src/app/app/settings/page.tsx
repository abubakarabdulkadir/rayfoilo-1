"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { useState } from "react";
import { PageHead } from "@/components/app/Shell";
import { Button, Card, Field, cn, inputCls } from "@/components/ui";
import { money } from "@/lib/currency";
import { PLANS } from "@/lib/plans";
import { useStore } from "@/lib/store";

export default function Settings() {
  const { state, account: acc, actions } = useStore();
  const router = useRouter();
  const [name, setName] = useState(acc?.name ?? "");
  if (!acc) return null;

  return (
    <div>
      <PageHead kicker="Account & preferences" title="Settings" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="text-sm font-medium text-fg-3">Profile</div>
          <div className="mt-4 flex items-center gap-4">
            <div className="grid h-14 w-14 place-items-center rounded-full bg-brand heading text-lg text-ink-900">{state.user?.firstName?.[0]}</div>
            <div>
              <div className="heading text-xl">{state.user?.firstName} {state.user?.lastName}</div>
              <div className="text-sm text-fg-3">{state.user?.email}</div>
            </div>
          </div>
          <form className="mt-6 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); actions.renameAccount(acc.id, name.trim() || acc.name); }}>
            <div className="flex-1"><Field label="Active account name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field></div>
            <Button type="submit" variant="dark" size="lg">Save</Button>
          </form>
        </Card>

        <Card>
          <div className="text-sm font-medium text-fg-3">Accounts</div>
          <div className="mt-4 space-y-2">
            {state.accounts.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-2xl border border-ink-800/10 px-4 py-3">
                <div>
                  <div className="font-medium">{a.name} {a.id === acc.id && <span className="ml-1 rounded-full bg-mint-surface px-2 py-0.5 text-[11px] text-mint-dark">Active</span>}</div>
                  <div className="text-sm font-medium text-[10px] text-fg-3">{a.kind} · {a.currency} · {a.wallets.length} wallets</div>
                </div>
                <div className="flex gap-1">
                  {a.id !== acc.id && <Button size="sm" variant="ghost" onClick={() => actions.switchAccount(a.id)}>Switch</Button>}
                  {state.accounts.length > 1 && <Button size="sm" variant="danger" onClick={() => confirm(`Delete ${a.name} and all its data?`) && actions.removeAccount(a.id)}>Delete</Button>}
                </div>
              </div>
            ))}
          </div>
          <Link href="/new-account" className="mt-4 inline-flex text-sm font-medium text-mint-deep">+ Add account / recalibrate with AI</Link>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-sm font-medium text-fg-3">Subscription</div>
            <div className="mt-1 heading text-2xl">You&apos;re on {state.plan}</div>
          </div>
          <div className="text-sm text-fg-3">Active allocation: {money(acc.wallets.reduce((a, w) => a + w.planned, 0), acc.currency)}</div>
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {PLANS.map((p) => {
            const on = state.plan === p.tier;
            return (
              <div key={p.tier} className={cn("flex flex-col rounded-[22px] border-2 p-5", on ? "border-ink-800 bg-mint" : "border-transparent bg-white ring-1 ring-ink-800/[0.06]")}>
                <div className="text-sm font-medium text-fg-3-dark">{p.tier}</div>
                <div className="mt-2 font-serif text-lg italic">{p.title}</div>
                <div className="mt-2 heading text-3xl">{p.price}<span className="text-sm font-normal text-fg-3"> {p.per}</span></div>
                <div className="text-xs text-fg-3">Up to {p.cap}</div>
                <ul className="mt-4 flex-1 space-y-1.5 text-sm text-fg-2">
                  {p.perks.slice(0, 3).map((k) => <li key={k} className="flex gap-2"><Check size={14} className="mt-0.5 shrink-0 text-teal" />{k}</li>)}
                </ul>
                <Button size="sm" className="mt-4" variant={on ? "outline" : "dark"} disabled={on} onClick={() => actions.setPlan(p.tier)}>{on ? "Current plan" : `Switch to ${p.tier}`}</Button>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-fg-3">Billing isn&apos;t connected in this build. Switching plans only changes your allocation cap locally.</p>
      </Card>

      <Card className="mt-4 border-red-500/20">
        <div className="text-sm font-medium text-red-700">Danger zone</div>
        <p className="mt-2 text-sm text-fg-2">All RAYFOLIO data is stored in this browser. Resetting removes every account, wallet and transaction on this device.</p>
        <div className="mt-4 flex gap-2">
          <Button variant="outline" onClick={() => { actions.signOut(); router.push("/signin"); }}>Sign out</Button>
          <Button variant="danger" onClick={() => { if (confirm("Erase all RAYFOLIO data on this device?")) { actions.resetAll(); router.push("/"); } }}>Reset all data</Button>
        </div>
      </Card>
    </div>
  );
}
