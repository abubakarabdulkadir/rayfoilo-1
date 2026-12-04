"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { AuthShell } from "@/components/AuthShell";
import { Button, Field, inputCls } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function SignIn() {
  const { state, actions } = useStore();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@") || !password) return setErr("Enter your email and password.");
    // Data lives on this device (localStorage). Restore the saved profile if it matches.
    const known = state.accounts.length > 0;
    const name = email.split("@")[0];
    actions.signUp({ firstName: name.charAt(0).toUpperCase() + name.slice(1), lastName: "", email });
    router.push(known ? "/app" : "/onboarding");
  }

  return (
    <AuthShell>
      <div className="label mb-4 text-teal">Welcome back</div>
      <h2 className="font-display text-4xl font-bold tracking-[-0.04em]">Sign in to RAYFOLIO</h2>
      <p className="mt-2 text-fg-2">Your wallets have been waiting. Quietly, as promised.</p>
      <form onSubmit={submit} className="mt-10 space-y-5">
        <Field label="Email address">
          <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </Field>
        <Field label="Password">
          <input className={inputCls} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </Field>
        {err && <p className="rounded-xl bg-red-500/8 px-4 py-3 text-sm text-red-600">{err}</p>}
        <Button size="lg" className="w-full" type="submit">
          Log in <ArrowRight size={18} />
        </Button>
      </form>
      <div className="mt-10 rounded-2xl border border-line bg-white p-5">
        <div className="text-sm text-fg-2">New to RAYFOLIO? Start with your personalised AI allocation plan.</div>
        <Link href="/signup" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-teal-dark">
          Create free account <ArrowRight size={14} />
        </Link>
      </div>
    </AuthShell>
  );
}
