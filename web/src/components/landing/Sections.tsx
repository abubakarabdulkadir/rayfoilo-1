"use client";

import Link from "next/link";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { ArrowUpRight, Check, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { Counter, Logo, Magnetic, Reveal, ScoreRing, SplitLines, cn } from "@/components/ui";
import { PLANS } from "@/lib/plans";
import { CURRENCIES, CURRENCY_CODES } from "@/lib/currency";

/* ============ Marquee ============ */

export function Marquee() {
  const words = ["Receive money", "Give it a job", "Move with intent", "Grow discipline", "Silence is a feature"];
  const row = [...words, ...words];
  return (
    <div className="relative overflow-hidden bg-mint py-5 text-ink-900">
      <div className="flex w-max animate-marquee items-center">
        {[...row, ...row].map((w, i) => (
          <span key={i} className="flex items-center font-display text-[clamp(1.6rem,3.6vw,3rem)] font-semibold tracking-[-0.03em]">
            <span className="px-8">{w}</span>
            <span aria-hidden className="text-ink-900/40">✳</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ============ Manifesto (scroll-scrubbed word reveal) ============ */

function Word({ children, range, progress }: { children: string; range: [number, number]; progress: MotionValue<number> }) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  const accent = /went|goes|before/.test(children);
  return (
    <motion.span style={{ opacity }} className={cn("mr-[0.25em] inline-block", accent && "font-serif italic text-teal")}>
      {children}
    </motion.span>
  );
}

export function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const text =
    "Most budgeting apps tell you where your money went. RAYFOLIO decides where it goes, before it leaves your account. Then it measures the one thing that actually changes your future: your behaviour.";
  const words = text.split(" ");
  return (
    <section className="bg-paper px-6 py-32 sm:py-44">
      <div className="mx-auto max-w-[1320px]">
        <div className="mb-10 flex items-center gap-4 label text-fg-3">
          <span>(Manifesto)</span>
          <span className="h-px flex-1 bg-line" />
        </div>
        <p ref={ref} className="font-display text-[clamp(2rem,4.8vw,4.6rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-fg">
          {words.map((w, i) => (
            <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
              {w}
            </Word>
          ))}
        </p>
      </div>
    </section>
  );
}

/* ============ Method (sticky stacking cards) ============ */

const STEPS = [
  {
    n: "01",
    t: "Receive money",
    d: "Salary, side hustle or allowance: every inflow lands in your Main Wallet first. Nothing gets spent until it has been assigned.",
    ui: <MiniInflow />,
  },
  {
    n: "02",
    t: "Give it a job",
    d: "Answer two questions, your budget and your occupation, and the AI drafts primary wallets and sub-wallets that add up to exactly 100%.",
    ui: <MiniAllocation />,
  },
  {
    n: "03",
    t: "Move with intent",
    d: "Overspent on food? No guilt. Choose a conscious trade-off between wallets, log a genuine exception, or adjust the plan.",
    ui: <MiniMove />,
  },
  {
    n: "04",
    t: "Grow discipline",
    d: "Your Financial Discipline Score rewards consistency and intentionality. It measures habits, not how much money you have.",
    ui: <MiniScore />,
  },
];

export function Method() {
  return (
    <section id="method" className="relative bg-paper px-6 pb-32">
      <div className="mx-auto max-w-[1320px]">
        <div className="mb-16 grid gap-8 lg:grid-cols-2 lg:items-end">
          <h2 className="font-display text-[clamp(2.6rem,6vw,5.6rem)] font-bold leading-[0.92] tracking-[-0.05em]">
            <SplitLines lines={["Four moves.", <span key="b">One <span className="font-serif font-normal italic text-teal">habit</span>.</span>]} />
          </h2>
          <Reveal>
            <p className="max-w-md text-lg text-fg-2 lg:ml-auto">RAYFOLIO is a loop, not a ledger. Run it every time money arrives and discipline compounds like interest.</p>
          </Reveal>
        </div>
        <div className="relative">
          {STEPS.map((s, i) => (
            <div key={s.n} className="sticky" style={{ top: `calc(96px + ${i * 28}px)` }}>
              <div
                className={cn(
                  "mb-8 grid min-h-[460px] overflow-hidden rounded-[36px] border md:grid-cols-[1.1fr_1fr]",
                  i % 2 ? "border-white/10 bg-ink-800 text-white" : "border-line bg-white",
                )}
              >
                <div className="flex flex-col justify-between p-8 sm:p-12">
                  <div className="flex items-center justify-between">
                    <span className={cn("label", i % 2 ? "text-mint" : "text-teal")}>Step {s.n} / 04</span>
                  </div>
                  <div>
                    <div className={cn("font-display text-[clamp(5rem,12vw,10rem)] font-bold leading-none tracking-[-0.06em]", i % 2 ? "text-white/8" : "text-ink-800/6")}>{s.n}</div>
                    <h3 className="-mt-6 font-display text-4xl font-bold tracking-[-0.04em] sm:text-5xl">{s.t}</h3>
                    <p className={cn("mt-4 max-w-md text-[17px] leading-relaxed", i % 2 ? "text-fg-dim" : "text-fg-2")}>{s.d}</p>
                  </div>
                </div>
                <div className={cn("relative grid place-items-center p-8", i % 2 ? "bg-ink-900/60" : "bg-mint-muted")}>{s.ui}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function MiniInflow() {
  return (
    <div className="w-full max-w-sm space-y-3">
      <div className="rounded-3xl bg-ink-800 p-6 text-white shadow-2xl shadow-ink-800/20">
        <div className="label text-fg-dim">Main Wallet · NGN</div>
        <div className="mt-2 font-display text-5xl font-bold tracking-tight">
          ₦<Counter to={350000} />
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm text-mint">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-mint/15">↓</span> Salary received · awaiting a job
        </div>
      </div>
      {["Side hustle", "Allowance"].map((l, i) => (
        <motion.div key={l} initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.15 }} className="flex items-center justify-between rounded-2xl border border-line bg-white px-5 py-4">
          <span className="text-sm text-fg-2">{l}</span>
          <span className="font-display font-semibold text-mint-dark">+₦{i ? "20,000" : "45,000"}</span>
        </motion.div>
      ))}
    </div>
  );
}

function MiniAllocation() {
  const rows = [
    ["🏠", "Essentials", 50, "#00E599"],
    ["🐷", "Future & Savings", 20, "#7CFF6B"],
    ["✨", "Lifestyle", 20, "#FF8A4C"],
    ["🛡️", "Buffer", 10, "#F5C451"],
  ] as const;
  return (
    <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-ink-800 p-6">
      <div className="mb-5 flex items-center justify-between">
        <span className="label text-fg-dim">AI allocation · 100%</span>
        <span className="rounded-full bg-mint/15 px-2.5 py-1 text-[11px] text-mint">Validated ✓</span>
      </div>
      <div className="mb-6 flex h-3 overflow-hidden rounded-full">
        {rows.map(([, n, p, c], i) => (
          <motion.div key={n} style={{ background: c }} initial={{ width: 0 }} whileInView={{ width: `${p}%` }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.12, duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
        ))}
      </div>
      <div className="space-y-3">
        {rows.map(([e, n, p, c]) => (
          <div key={n} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-3 text-white">
              <span className="h-2 w-2 rounded-full" style={{ background: c }} />
              {e} {n}
            </span>
            <span className="tabular text-fg-dim">{p}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniMove() {
  return (
    <div className="w-full max-w-sm space-y-3">
      <div className="rounded-3xl border border-line bg-white p-5">
        <div className="text-sm font-medium">🍲 Food wallet is <span className="text-red-500">₦7,000 over plan</span></div>
        <p className="mt-1 text-xs text-fg-3">RAYFOLIO doesn&apos;t judge. Life happens. How do you want to handle it?</p>
      </div>
      {[
        ["⇄", "Conscious trade-off", "Move ₦7,000 from Lifestyle", true],
        ["🛡️", "Emergency exception", "Log a one-off unforeseen expense", false],
        ["📝", "Adjust the plan", "Raise Food by ₦7,000", false],
      ].map(([i, t, d, on], k) => (
        <motion.div
          key={t as string}
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.15 * k }}
          className={cn("flex items-center gap-4 rounded-2xl border px-5 py-4", on ? "border-mint bg-mint-surface" : "border-line bg-white")}
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-lg shadow-sm">{i}</span>
          <div>
            <div className="text-sm font-semibold">{t}</div>
            <div className="text-xs text-fg-3">{d}</div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function MiniScore() {
  return (
    <div className="flex flex-col items-center gap-6">
      <ScoreRing value={87} size={220} stroke={14} dark />
      <div className="label text-mint">Elite discipline · +2 this week</div>
    </div>
  );
}

/* ============ Feature bento ============ */

export function Features() {
  return (
    <section id="features" className="grain relative overflow-hidden bg-ink-900 px-6 py-32 text-white">
      <div className="absolute left-1/2 top-0 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-mint/10 blur-[140px]" />
      <div className="relative z-10 mx-auto max-w-[1320px]">
        <div className="mb-16 flex flex-wrap items-end justify-between gap-6">
          <h2 className="font-display text-[clamp(2.6rem,6vw,5.6rem)] font-bold leading-[0.92] tracking-[-0.05em]">
            <SplitLines lines={["Everything a", <span key="s">disciplined <span className="text-gradient font-serif font-normal italic">earner</span> needs.</span>]} />
          </h2>
          <span className="label text-fg-dim">(Features — 06)</span>
        </div>

        <div className="grid auto-rows-[minmax(260px,auto)] grid-cols-1 gap-4 md:grid-cols-6">
          <Bento className="md:col-span-4 md:row-span-2" kicker="AI allocation" title="A full budget from two questions.">
            <div className="mt-8 max-w-lg space-y-3">
              <Bubble who="ai">What&apos;s your monthly budget?</Bubble>
              <Bubble who="me">₦300,000</Bubble>
              <Bubble who="ai">And your occupation?</Bubble>
              <Bubble who="me">Software developer</Bubble>
              <Bubble who="ai">
                Done. 5 wallets, 11 sub-wallets, <span className="text-mint">₦300,000 / ₦300,000</span> allocated. Review?
              </Bubble>
            </div>
          </Bento>
          <Bento className="md:col-span-2" kicker="Multi-account" title="Personal and business, never tangled.">
            <div className="mt-6 space-y-2">
              {[
                ["Personal", "NGN", "₦412,500"],
                ["Consulting", "USD", "$2,340"],
                ["Shop", "NGN", "₦1.2M"],
              ].map(([n, c, v]) => (
                <div key={n} className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-2.5 text-sm">
                  <span>{n} <span className="label ml-1 text-fg-dim">{c}</span></span>
                  <span className="tabular font-medium">{v}</span>
                </div>
              ))}
            </div>
          </Bento>
          <Bento className="md:col-span-2" kicker="Currency exchange" title="8 currencies. Zero fee between your accounts.">
            <div className="relative mt-6 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_15%,black_85%,transparent)]">
              <div className="flex w-max animate-marquee gap-2">
                {[...CURRENCY_CODES, ...CURRENCY_CODES].map((c, i) => (
                  <span key={i} className="rounded-full border border-white/10 px-3 py-1.5 text-sm">
                    <span className="text-mint">{CURRENCIES[c].symbol}</span> {c}
                  </span>
                ))}
              </div>
            </div>
          </Bento>
          <Bento className="md:col-span-2" kicker="Goals" title="Milestones, not deadlines.">
            <p className="mt-3 text-sm text-fg-dim">Contribute weekly, monthly or at milestone pace. No calendar shame. Just progress.</p>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/8">
              <motion.div className="h-full bg-brand" initial={{ width: 0 }} whileInView={{ width: "68%" }} viewport={{ once: true }} transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }} />
            </div>
            <div className="mt-2 flex justify-between text-xs text-fg-dim">
              <span>Emergency fund</span>
              <span>68%</span>
            </div>
          </Bento>
          <Bento className="md:col-span-2" kicker="Overspend, without guilt" title="Life happens. Choose your trade-off.">
            <div className="mt-6 flex flex-wrap gap-2 text-sm">
              {["⇄ Reallocate", "🛡️ Exception", "📝 Adjust plan"].map((t) => (
                <span key={t} className="rounded-full bg-white/6 px-3 py-1.5">{t}</span>
              ))}
            </div>
          </Bento>
          <Bento className="md:col-span-2" kicker="Proactive guidance" title={<>Silence is also a <span className="font-serif font-normal italic text-mint">feature</span>.</>}>
            <p className="mt-3 text-sm text-fg-dim">When your wallets are on plan, RAYFOLIO stays quiet and lets you live. It only speaks up when it matters.</p>
          </Bento>
        </div>
      </div>
    </section>
  );
}

function Bento({ children, className, kicker, title }: { children?: React.ReactNode; className?: string; kicker: string; title: React.ReactNode }) {
  return (
    <Reveal className={cn("group relative overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.03] p-7 transition-colors duration-500 hover:border-mint/30 hover:bg-white/[0.05]", className)}>
      <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-mint/0 blur-3xl transition-colors duration-700 group-hover:bg-mint/15" />
      <div className="label text-mint">{kicker}</div>
      <h3 className="mt-3 max-w-md font-display text-2xl font-semibold leading-tight tracking-[-0.03em] sm:text-[1.9rem]">{title}</h3>
      {children}
    </Reveal>
  );
}

function Bubble({ who, children }: { who: "ai" | "me"; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
      className={cn("w-fit max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px]", who === "ai" ? "rounded-bl-md bg-white/8 text-white" : "ml-auto rounded-br-md bg-mint text-ink-900")}
    >
      {children}
    </motion.div>
  );
}

/* ============ Score ============ */

export function Score() {
  return (
    <section id="score" className="bg-paper px-6 py-32">
      <div className="mx-auto grid max-w-[1320px] items-center gap-16 lg:grid-cols-2">
        <div>
          <div className="label mb-6 text-teal">(Financial Discipline Score)</div>
          <h2 className="font-display text-[clamp(2.6rem,6vw,5.6rem)] font-bold leading-[0.92] tracking-[-0.05em]">
            <SplitLines lines={["Measures", <span key="b"><span className="font-serif font-normal italic text-teal">behaviour</span>,</span>, "not wealth."]} />
          </h2>
          <Reveal>
            <p className="mt-8 max-w-lg text-lg leading-relaxed text-fg-2">
              A 0–100 score built on six behavioural pillars. It can&apos;t be gamed by shuffling money in and out, and it can&apos;t be bought with a bigger salary.
            </p>
          </Reveal>
          <div className="mt-10 grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
            {["Plan in place", "Wallets funded", "Spending logged", "Plan adherence", "Intentional moves", "Goal momentum"].map((p, i) => (
              <Reveal key={p} delay={i * 0.05}>
                <div className="border-t border-line pt-3">
                  <div className="label text-fg-3">0{i + 1}</div>
                  <div className="mt-1 text-[15px] font-medium">{p}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Reveal>
            <div className="rounded-[32px] bg-ink-800 p-8 text-white">
              <div className="label text-fg-dim">Earns ₦50,000</div>
              <div className="my-6 grid place-items-center">
                <ScoreRing value={82} size={170} dark />
              </div>
              <p className="text-sm text-fg-dim">Funds every wallet, logs every spend, reallocates on purpose.</p>
            </div>
          </Reveal>
          <Reveal delay={0.12}>
            <div className="rounded-[32px] border border-line bg-white p-8 sm:mt-16">
              <div className="label text-fg-3">Earns ₦50,000,000</div>
              <div className="my-6 grid place-items-center">
                <ScoreRing value={41} size={170} />
              </div>
              <p className="text-sm text-fg-2">Big balance, no plan, silent overspending. The score sees it.</p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ============ Stats strip ============ */

export function Stats() {
  const s = [
    { v: 2, suffix: "", l: "Questions to a full budget" },
    { v: 100, suffix: "%", l: "Of every inflow given a job" },
    { v: 8, suffix: "", l: "Currencies supported" },
    { v: 0, prefix: "₦", suffix: "", l: "To start, forever" },
  ];
  return (
    <section className="border-y border-line bg-paper px-6">
      <div className="mx-auto grid max-w-[1320px] grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x">
        {s.map((x) => (
          <div key={x.l} className="px-2 py-12 lg:px-10">
            <div className="font-display text-6xl font-bold tracking-[-0.05em] sm:text-7xl">
              {x.prefix}
              <Counter to={x.v} />
              <span className="text-mint">{x.suffix}</span>
            </div>
            <div className="mt-2 text-sm text-fg-2">{x.l}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ============ Plans ============ */

export function Plans() {
  return (
    <section id="plans" className="bg-paper px-6 py-32">
      <div className="mx-auto max-w-[1320px]">
        <div className="mb-16 flex flex-wrap items-end justify-between gap-6">
          <h2 className="font-display text-[clamp(2.6rem,6vw,5.6rem)] font-bold leading-[0.92] tracking-[-0.05em]">
            <SplitLines lines={["Grow into", <span key="b">your <span className="font-serif font-normal italic text-teal">plan</span>.</span>]} />
          </h2>
          <p className="max-w-sm text-fg-2">Start free with the Junior plan. Upgrade when your allocation outgrows ₦500,000.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {PLANS.map((p, i) => {
            const hero = i === 0;
            return (
              <Reveal key={p.tier} delay={i * 0.08}>
                <div className={cn("flex h-full flex-col rounded-[32px] p-7", hero ? "bg-ink-800 text-white" : "border border-line bg-white")}>
                  <div className="flex items-center justify-between">
                    <span className={cn("label", hero ? "text-mint" : "text-teal")}>0{i + 1} · {p.tier}</span>
                    {hero && <span className="rounded-full bg-mint px-2.5 py-1 text-[11px] font-semibold text-ink-900">Start here</span>}
                  </div>
                  <div className="mt-6 font-serif text-2xl italic">{p.title}</div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="font-display text-5xl font-bold tracking-[-0.04em]">{p.price}</span>
                    <span className={hero ? "text-fg-dim" : "text-fg-3"}>{p.per}</span>
                  </div>
                  <div className={cn("mt-1 text-sm", hero ? "text-fg-dim" : "text-fg-2")}>Up to {p.cap} active allocation</div>
                  <ul className="mt-8 flex-1 space-y-3">
                    {p.perks.map((k) => (
                      <li key={k} className="flex gap-3 text-sm">
                        <Check size={16} className={cn("mt-0.5 shrink-0", hero ? "text-mint" : "text-teal")} />
                        <span className={hero ? "text-white/90" : "text-fg-2"}>{k}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/signup"
                    className={cn(
                      "mt-8 inline-flex h-12 items-center justify-center rounded-full text-sm font-medium transition",
                      hero ? "bg-mint text-ink-900 hover:shadow-[0_8px_30px_-6px_rgba(0,229,153,0.7)]" : "border border-line hover:border-ink-800",
                    )}
                  >
                    {hero ? "Start free" : `Choose ${p.tier}`}
                  </Link>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ============ FAQ ============ */

const FAQS = [
  ["Is RAYFOLIO a bank?", "No. RAYFOLIO is a behavioural planning layer. You record inflows and spending, and RAYFOLIO helps you assign every naira a job and measures your discipline. Your money stays where it is."],
  ["How does the AI build my plan?", "You answer two questions, your monthly budget and your occupation. RAYFOLIO drafts primary wallets and sub-wallets tuned to that occupation, then validates that the plan matches your budget to the naira before anything goes live."],
  ["What's the difference between planned and actual money?", "Approving a plan sets planned amounts for each wallet. Actual balances only change when you deposit, fund a wallet from your Main Wallet, move money, or record spending, so your plan never inflates your real cash."],
  ["Why are there no dates anywhere?", "On purpose. RAYFOLIO tracks status and contribution frequency instead of calendars, so you focus on habits and progress rather than deadline anxiety."],
  ["Can I game the Discipline Score?", "No. Adding and immediately deducting money earns nothing. The score rewards funding from your plan, logging spending against wallets, conscious reallocations and goal momentum."],
  ["Can I manage business money too?", "Yes. Create separate accounts, each with its own currency, wallets and balance. Changing one account never touches another, and you can exchange between them at zero fee."],
];

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="bg-paper px-6 pb-32">
      <div className="mx-auto grid max-w-[1320px] gap-12 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <div className="label mb-6 text-teal">(FAQ)</div>
          <h2 className="font-display text-[clamp(2.6rem,5vw,4.6rem)] font-bold leading-[0.92] tracking-[-0.05em]">
            Questions,
            <br />
            <span className="font-serif font-normal italic text-teal">answered.</span>
          </h2>
        </div>
        <div className="divide-y divide-line border-y border-line">
          {FAQS.map(([q, a], i) => (
            <div key={q}>
              <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-6 py-6 text-left" aria-expanded={open === i}>
                <span className="font-display text-xl font-semibold tracking-[-0.02em] sm:text-2xl">{q}</span>
                <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line transition-all duration-500", open === i && "rotate-45 border-mint bg-mint")}>
                  <Plus size={18} />
                </span>
              </button>
              <motion.div initial={false} animate={{ height: open === i ? "auto" : 0, opacity: open === i ? 1 : 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                <p className="max-w-2xl pb-6 text-[17px] leading-relaxed text-fg-2">{a}</p>
              </motion.div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============ CTA + Footer ============ */

export function Footer() {
  return (
    <footer className="grain relative overflow-hidden bg-ink-900 px-6 pt-32 text-white">
      <div className="absolute left-1/2 top-20 h-[400px] w-[800px] -translate-x-1/2 rounded-full bg-mint/15 blur-[140px]" />
      <div className="relative z-10 mx-auto max-w-[1320px]">
        <div className="flex flex-col items-center text-center">
          <div className="label mb-8 text-mint">(Ready when your money is)</div>
          <h2 className="font-display text-[clamp(3rem,8vw,8rem)] font-bold leading-[0.88] tracking-[-0.055em]">
            <SplitLines lines={["Discipline today.", <span key="f" className="text-gradient font-serif font-normal italic">Freedom tomorrow.</span>]} />
          </h2>
          <Magnetic className="mt-12">
            <Link href="/signup" className="group grid h-40 w-40 place-items-center rounded-full bg-mint text-center font-display text-lg font-semibold leading-tight text-ink-900 transition-transform duration-500 hover:scale-105">
              <span>
                Start
                <br />
                free
                <ArrowUpRight className="mx-auto mt-1 transition-transform duration-500 group-hover:rotate-45" />
              </span>
            </Link>
          </Magnetic>
        </div>

        <div className="mt-32 grid gap-10 border-t border-white/10 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Logo />
            <p className="max-w-xs text-sm text-fg-dim">Give your money a job. Behavioural money discipline for Nigerian earners.</p>
          </div>
          {[
            ["Product", [["Method", "#method"], ["Features", "#features"], ["Score", "#score"], ["Plans", "#plans"]]],
            ["Account", [["Create account", "/signup"], ["Sign in", "/signin"], ["Dashboard", "/app"]]],
            ["Trust", [["Bank-grade 256-bit encryption", "#faq"], ["Non-wealth score rule", "#score"], ["FAQ", "#faq"]]],
          ].map(([h, links]) => (
            <div key={h as string}>
              <div className="label mb-4 text-fg-dim">{h as string}</div>
              <ul className="space-y-2.5">
                {(links as string[][]).map(([l, href]) => (
                  <li key={l}>
                    <Link href={href} className="text-sm text-white/80 transition hover:text-mint">
                      {l}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden className="relative z-10 -mb-[0.2em] select-none text-center font-display text-[22vw] font-bold leading-none tracking-[-0.07em] text-white/[0.04]">
        RAYFOLIO
      </div>
    </footer>
  );
}
