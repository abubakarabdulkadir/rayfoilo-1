"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { useRef } from "react";
import { Magnetic, SplitLines, Tilt } from "@/components/ui";

const JOBS = [
  { amt: "₦120,000", job: "Rent", pos: "left-[-6%] top-[14%]", d: 0 },
  { amt: "₦45,000", job: "Food", pos: "right-[-10%] top-[24%]", d: 0.6 },
  { amt: "₦30,000", job: "Emergency", pos: "left-[2%] bottom-[12%]", d: 1.2 },
  { amt: "₦15,000", job: "Data", pos: "right-[-2%] bottom-[6%]", d: 1.8 },
];

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.85]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <section ref={ref} className="grain relative isolate min-h-[100svh] overflow-hidden bg-ink-900 text-white">
      <div className="grid-lines absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_60%_40%,black_20%,transparent_75%)]" />
      <div className="absolute -right-40 -top-40 -z-10 h-[720px] w-[720px] rounded-full bg-mint/20 blur-[140px]" />
      <div className="absolute -bottom-60 left-[-10%] -z-10 h-[560px] w-[560px] rounded-full bg-teal/20 blur-[140px]" />

      <motion.div style={{ opacity }} className="relative z-10 mx-auto grid min-h-[100svh] max-w-[1320px] grid-cols-1 items-center gap-10 px-6 pb-16 pt-32 lg:grid-cols-[1.25fr_1fr] lg:pt-24">
        <div>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.8 }} className="mb-8 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 label text-fg-dim">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-mint" />
              </span>
              Behavioural finance platform
            </span>
            <span className="label text-fg-dim/70">Built for Nigerian earners 🇳🇬</span>
          </motion.div>

          <h1 className="font-display text-[clamp(3.4rem,10vw,9.5rem)] font-bold leading-[0.86] tracking-[-0.055em]">
            <SplitLines
              delay={0.25}
              lines={[
                "Give your",
                "money a",
                <span key="j" className="inline-flex items-baseline">
                  <span className="text-gradient pr-[0.04em] font-serif font-normal italic tracking-[-0.02em]">job</span>
                  <span className="text-mint">.</span>
                </span>,
              ]}
            />
          </h1>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.9, ease: [0.16, 1, 0.3, 1] }} className="mt-10 flex max-w-xl flex-col gap-8">
            <p className="text-lg leading-relaxed text-fg-dim sm:text-xl">
              Plan your money. Understand your behaviour. Make better financial decisions. RAYFOLIO assigns every naira a purpose{" "}
              <em className="font-serif text-white">before</em> it leaves your account.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Magnetic>
                <Link href="/signup" className="group inline-flex h-14 items-center gap-3 rounded-full bg-mint pl-7 pr-2 font-medium text-ink-900 transition-shadow hover:shadow-[0_10px_40px_-8px_rgba(0,229,153,0.8)]">
                  Build my plan in 2 questions
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-ink-900 text-mint transition-transform duration-500 group-hover:rotate-45">
                    <ArrowUpRight size={18} />
                  </span>
                </Link>
              </Magnetic>
              <a href="#method" className="inline-flex h-14 items-center gap-2 rounded-full border border-white/15 px-6 text-sm text-white transition hover:border-white/40">
                See how it works <ArrowDown size={16} />
              </a>
            </div>
          </motion.div>
        </div>

        <motion.div style={{ y, scale }} className="relative mx-auto aspect-square w-full max-w-[520px]">
          <div className="absolute inset-[8%] rounded-full border border-white/8" />
          <div className="absolute inset-[22%] animate-spin-slow rounded-full border border-dashed border-mint/25" />
          <div className="absolute inset-[20%] rounded-full bg-[radial-gradient(circle,rgba(0,229,153,0.35),transparent_65%)] blur-2xl" />
          <motion.div initial={{ opacity: 0, scale: 0.6, rotate: -20 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: 0.3, duration: 1.4, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-[18%]">
            <Tilt className="h-full w-full" max={16}>
              <div className="h-full w-full animate-float">
                <Image src="/brand/rayfolio-glyph.png" alt="RAYFOLIO logo" fill sizes="400px" priority className="object-contain drop-shadow-[0_30px_60px_rgba(0,229,153,0.35)]" />
              </div>
            </Tilt>
          </motion.div>
          {JOBS.map((j) => (
            <motion.div
              key={j.job}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1, y: [0, -8, 0] }}
              transition={{ opacity: { delay: 1 + j.d * 0.3, duration: 0.6 }, scale: { delay: 1 + j.d * 0.3, duration: 0.6 }, y: { delay: j.d, duration: 5, repeat: Infinity, ease: "easeInOut" } }}
              className={`absolute ${j.pos} hidden rounded-2xl border border-white/10 bg-ink-800/70 px-4 py-3 backdrop-blur-md sm:block`}
            >
              <div className="label text-fg-dim">Job → {j.job}</div>
              <div className="mt-0.5 font-display text-lg font-semibold tabular">{j.amt}</div>
            </motion.div>
          ))}
        </motion.div>
      </motion.div>

      <div className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-3 label text-fg-dim/60 lg:flex">
        <span className="h-px w-10 bg-fg-dim/30" /> Scroll to explore <span className="h-px w-10 bg-fg-dim/30" />
      </div>
    </section>
  );
}
