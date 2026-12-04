"use client";

import Image from "next/image";
import Link from "next/link";
import { animate, motion, useInView, useMotionValue, useSpring, useTransform } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/* ---------- Brand ---------- */

export function Logo({ dark = true, href = "/", size = 34 }: { dark?: boolean; href?: string; size?: number }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5" aria-label="RAYFOLIO home">
      <Image src="/brand/rayfolio-mark.png" alt="" width={size} height={size} priority className="rounded-[9px] transition-transform duration-500 group-hover:rotate-[-8deg]" />
      <span className={cn("font-display text-[1.05rem] font-bold tracking-[-0.02em]", dark ? "text-white" : "text-fg")}>
        RAY<span className="text-mint">FOLIO</span>
      </span>
    </Link>
  );
}

/* ---------- Motion primitives ---------- */

export function Reveal({ children, delay = 0, y = 28, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Line-by-line masked text reveal, the classic award-site headline treatment. */
export function SplitLines({ lines, className, delay = 0 }: { lines: ReactNode[]; className?: string; delay?: number }) {
  // Observe the wrapper: the inner lines start clipped by their masks, so they
  // would never register as intersecting themselves.
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -40px 0px" });
  return (
    <span ref={ref} className={cn("block", className)}>
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em]">
          <motion.span
            className="block"
            initial={{ y: "110%" }}
            animate={inView ? { y: 0 } : { y: "110%" }}
            transition={{ duration: 1.1, delay: delay + i * 0.09, ease: [0.16, 1, 0.3, 1] }}
          >
            {l}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

export function Magnetic({ children, strength = 0.35, className }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useSpring(0, { stiffness: 200, damping: 15 });
  const y = useSpring(0, { stiffness: 200, damping: 15 });
  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      className={cn("inline-block", className)}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * strength);
        y.set((e.clientY - r.top - r.height / 2) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

export function Counter({ to, format = (n) => Math.round(n).toLocaleString(), duration = 1.6, className }: { to: number; format?: (n: number) => string; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: setV });
    return () => c.stop();
  }, [inView, to, duration]);
  return (
    <span ref={ref} className={cn("tabular", className)}>
      {format(v)}
    </span>
  );
}

/** Mouse-follow 3D tilt. */
export function Tilt({ children, className, max = 12 }: { children: ReactNode; className?: string; max?: number }) {
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [max, -max]), { stiffness: 120, damping: 14 });
  const ry = useSpring(useTransform(mx, [0, 1], [-max, max]), { stiffness: 120, damping: 14 });
  return (
    <motion.div
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width);
        my.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        mx.set(0.5);
        my.set(0.5);
      }}
    >
      {children}
    </motion.div>
  );
}

/* ---------- Data viz ---------- */

export function ScoreRing({ value, size = 180, stroke = 12, dark = false, label = true }: { value: number; size?: number; stroke?: number; dark?: boolean; label?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const id = `ring-${size}-${stroke}`;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7CFF6B" />
            <stop offset="55%" stopColor="#00E599" />
            <stop offset="100%" stopColor="#00C2D1" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className={dark ? "stroke-white/8" : "stroke-ink-800/8"} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(100, value)) / 100) }}
          transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      {label && (
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className={cn("font-display font-bold tracking-tight tabular leading-none", dark ? "text-white" : "text-fg")} style={{ fontSize: size * 0.3 }}>
              {Math.round(value)}
            </div>
            <div className={cn("label mt-1", dark ? "text-fg-dim" : "text-fg-3")}>/ 100</div>
          </div>
        </div>
      )}
    </div>
  );
}

export function Bar({ value, max, color = "#00E599", className }: { value: number; max: number; color?: string; className?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const over = value < 0;
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-ink-800/8", className)}>
      <motion.div
        className="h-full rounded-full"
        style={{ background: over ? "#ff5d5d" : color }}
        initial={{ width: 0 }}
        animate={{ width: over ? "100%" : `${pct}%` }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
      />
    </div>
  );
}

/* ---------- Form & surfaces ---------- */

export function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "dark" | "ghost" | "outline" | "danger"; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      {...props}
      className={cn(
        "group/btn relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full font-medium transition-all duration-300 disabled:pointer-events-none disabled:opacity-40",
        size === "sm" && "h-9 px-4 text-[13px]",
        size === "md" && "h-11 px-5 text-sm",
        size === "lg" && "h-14 px-7 text-[15px]",
        variant === "primary" && "bg-mint text-ink-900 hover:shadow-[0_8px_30px_-6px_rgba(0,229,153,0.7)] active:scale-[0.98]",
        variant === "dark" && "bg-ink-800 text-white hover:bg-ink-700 active:scale-[0.98]",
        variant === "ghost" && "text-fg-2 hover:bg-ink-800/5 hover:text-fg",
        variant === "outline" && "border border-line bg-white text-fg hover:border-ink-800/30",
        variant === "danger" && "bg-red-500/10 text-red-600 hover:bg-red-500/15",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Labelled form field. Use `group` when the children are a set of buttons rather than one input. */
export function Field({ label, hint, children, group }: { label: string; hint?: string; children: ReactNode; group?: boolean }) {
  const inner = (
    <>
      <span className="label mb-2 block text-fg-3">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-fg-3">{hint}</span>}
    </>
  );
  return group ? (
    <div role="group" aria-label={label} className="block">
      {inner}
    </div>
  ) : (
    <label className="block">{inner}</label>
  );
}

export const inputCls =
  "h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] text-fg outline-none transition placeholder:text-fg-3/70 focus:border-mint focus:ring-4 focus:ring-mint/15";

export function Card({ children, className, dark }: { children: ReactNode; className?: string; dark?: boolean }) {
  return (
    <div className={cn("relative rounded-[28px] p-6", dark ? "overflow-hidden bg-ink-800 text-white" : "border border-line/80 bg-white", className)}>
      {children}
    </div>
  );
}

export function Modal({ open, onClose, title, kicker, children }: { open: boolean; onClose: () => void; title: string; kicker?: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <motion.div className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-paper p-6 shadow-2xl sm:max-w-lg sm:rounded-[28px] sm:p-8"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            {kicker && <div className="label mb-1.5 text-teal">{kicker}</div>}
            <h2 className="font-display text-2xl font-bold tracking-tight">{title}</h2>
          </div>
          <button onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-800/5 text-fg-2 transition hover:bg-ink-800/10" aria-label="Close">
            <X size={16} />
          </button>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-[24px] border border-dashed border-line px-6 py-12 text-center">
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-mint-surface text-xl">{icon}</div>
      <div className="font-display text-lg font-semibold">{title}</div>
      <p className="mt-1 max-w-sm text-sm text-fg-2">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
