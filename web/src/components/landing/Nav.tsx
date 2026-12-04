"use client";

import Link from "next/link";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useState } from "react";
import { Logo, Magnetic, cn } from "@/components/ui";

const LINKS = [
  ["Method", "#method"],
  ["Features", "#features"],
  ["Score", "#score"],
  ["Plans", "#plans"],
  ["FAQ", "#faq"],
];

export function Nav() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(v > 40);
    setHidden(v > 400 && v > prev && !open);
  });

  return (
    <motion.header
      animate={{ y: hidden ? -100 : 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6"
    >
      <nav
        className={cn(
          "mx-auto flex h-16 max-w-[1320px] items-center justify-between rounded-full pl-5 pr-2 transition-all duration-500",
          scrolled ? "border border-white/10 bg-ink-900/70 backdrop-blur-xl" : "border border-transparent",
        )}
      >
        <Logo />
        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map(([l, h]) => (
            <li key={h}>
              <a href={h} className="rounded-full px-4 py-2 text-sm text-fg-dim transition hover:bg-white/5 hover:text-white">
                {l}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1">
          <Link href="/signin" className="hidden rounded-full px-4 py-2 text-sm text-fg-dim transition hover:text-white sm:block">
            Sign in
          </Link>
          <Magnetic>
            <Link href="/signup" className="group inline-flex h-12 items-center gap-2 rounded-full bg-mint pl-5 pr-1.5 text-sm font-medium text-ink-900">
              Start free
              <span className="grid h-9 w-9 place-items-center rounded-full bg-ink-900 text-mint transition-transform duration-500 group-hover:rotate-45">
                <ArrowUpRight size={16} />
              </span>
            </Link>
          </Magnetic>
          <button className="ml-1 grid h-12 w-12 place-items-center rounded-full text-white md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>
      {open && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto mt-2 max-w-[1320px] rounded-[28px] border border-white/10 bg-ink-900/95 p-4 backdrop-blur-xl md:hidden">
          {LINKS.map(([l, h]) => (
            <a key={h} href={h} onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 font-display text-2xl text-white hover:bg-white/5">
              {l}
            </a>
          ))}
          <Link href="/signin" className="block rounded-2xl px-4 py-3 text-fg-dim">
            Sign in
          </Link>
        </motion.div>
      )}
    </motion.header>
  );
}
