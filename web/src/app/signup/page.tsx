"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { AuthShell } from "@/components/AuthShell";
import { Button, Field, inputCls } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function SignUp() {
  const { actions } = useStore();
  const router = useRouter();
  const [f, setF] = useState({ firstName: "", lastName: "", email: "", password: "", confirm: "", agree: false });
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.firstName.trim() || !f.email.includes("@")) return setErr("Add your first name and a valid email.");
    if (f.password.length < 6) return setErr("Use a password of at least 6 characters.");
    if (f.password !== f.confirm) return setErr("Passwords don't match.");
    if (!f.agree) return setErr("Please accept the Terms and Privacy Policy.");
    actions.signUp({ firstName: f.firstName.trim(), lastName: f.lastName.trim(), email: f.email.trim() });
    router.push("/onboarding");
  }

  return (
    <AuthShell>
      <div className="label mb-4 text-teal">Stage 1 of 6 · Account</div>
      <h2 className="font-display text-4xl font-bold tracking-[-0.04em]">Create your account</h2>
      <p className="mt-2 text-fg-2">Plan your money and build financial discipline. Free forever on Junior.</p>
      <form onSubmit={submit} className="mt-10 space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <Field label="First name">
            <input className={inputCls} value={f.firstName} onChange={set("firstName")} autoComplete="given-name" />
          </Field>
          <Field label="Last name">
            <input className={inputCls} value={f.lastName} onChange={set("lastName")} autoComplete="family-name" />
          </Field>
        </div>
        <Field label="Email">
          <input className={inputCls} type="email" value={f.email} onChange={set("email")} autoComplete="email" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Password">
            <input className={inputCls} type="password" value={f.password} onChange={set("password")} autoComplete="new-password" />
          </Field>
          <Field label="Confirm">
            <input className={inputCls} type="password" value={f.confirm} onChange={set("confirm")} autoComplete="new-password" />
          </Field>
        </div>
        <label className="flex items-start gap-3 text-sm text-fg-2">
          <input type="checkbox" checked={f.agree} onChange={set("agree")} className="mt-0.5 h-4 w-4 accent-[#00E599]" />
          <span>
            I agree to RAYFOLIO&apos;s <a className="text-fg underline underline-offset-2">Terms of Service</a> and <a className="text-fg underline underline-offset-2">Privacy Policy</a>.
          </span>
        </label>
        {err && <p className="rounded-xl bg-red-500/8 px-4 py-3 text-sm text-red-600">{err}</p>}
        <Button size="lg" className="w-full" type="submit">
          Create account & start planning <ArrowRight size={18} />
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-fg-2">
        Already have an account?{" "}
        <Link href="/signin" className="font-medium text-fg underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
