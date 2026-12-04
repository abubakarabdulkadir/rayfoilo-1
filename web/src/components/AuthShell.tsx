"use client";

import Image from "next/image";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui";

const POINTS = [
  ["01", "Receive money → give it a job", "Allocate spending limits before money leaves your account."],
  ["02", "Intentional reallocation", "Conscious trade-offs between wallets instead of guilt or blind overspending."],
  ["03", "Discipline Score 0–100", "Measures financial behaviour and consistency, not wealth."],
];

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="grain relative hidden overflow-hidden bg-ink-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="grid-lines absolute inset-0 [mask-image:radial-gradient(ellipse_at_30%_60%,black,transparent_70%)]" />
        <div className="absolute -bottom-40 -left-40 h-[600px] w-[600px] rounded-full bg-mint/15 blur-[140px]" />
        <div className="relative z-10">
          <Logo />
        </div>
        <div className="relative z-10">
          <motion.div initial={{ opacity: 0, scale: 0.8, rotate: -10 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} className="relative mb-10 h-28 w-28 animate-float">
            <Image src="/brand/rayfolio-glyph.png" alt="" fill sizes="112px" className="object-contain drop-shadow-[0_20px_40px_rgba(0,229,153,0.35)]" />
          </motion.div>
          <h1 className="font-display text-[clamp(3rem,5vw,5.2rem)] font-bold leading-[0.9] tracking-[-0.05em]">
            Give your money
            <br />a <span className="text-gradient font-serif font-normal italic">job</span>.
          </h1>
          <div className="mt-12 max-w-md space-y-5">
            {POINTS.map(([n, t, d], i) => (
              <motion.div key={n} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.1 }} className="flex gap-5 border-t border-white/10 pt-4">
                <span className="label pt-1 text-mint">{n}</span>
                <div>
                  <div className="font-medium">{t}</div>
                  <div className="mt-0.5 text-sm text-fg-dim">{d}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
        <div className="relative z-10 flex items-center justify-between label text-fg-dim/70">
          <span>🔒 Bank-grade 256-bit encryption</span>
          <span>Built for Nigerian earners 🇳🇬</span>
        </div>
      </aside>
      <main className="flex flex-col px-6 py-8 sm:px-12">
        <div className="lg:hidden">
          <Logo dark={false} />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">{children}</div>
      </main>
    </div>
  );
}
