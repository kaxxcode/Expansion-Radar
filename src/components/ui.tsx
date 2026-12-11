"use client";

import { createContext, useCallback, useContext, useState } from "react";
import type { Priority, Verification } from "@/lib/scoring";
import { IconCheck, IconCopy } from "./icons";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- Buttons ---------- */

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md" };

export function Button({ variant = "secondary", size = "md", className, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={cx(
        "inline-flex items-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors disabled:opacity-50 disabled:pointer-events-none",
        size === "sm" ? "h-7 px-2 text-xs" : "h-8 px-3 text-[13px]",
        variant === "primary" && "bg-accent text-white hover:bg-accent-hover shadow-[0_1px_0_rgba(0,0,0,.08)]",
        variant === "secondary" && "border border-line bg-white text-ink-2 hover:bg-subtle hover:border-line-strong",
        variant === "ghost" && "text-muted hover:bg-subtle hover:text-ink",
        variant === "danger" && "border border-line bg-white text-bad hover:bg-bad-soft",
        className,
      )}
    />
  );
}

/* ---------- Badges ---------- */

export function Badge({ tone = "neutral", children, className }: { tone?: "neutral" | "accent" | "ok" | "warn" | "bad"; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded px-1.5 h-5 text-[11px] font-medium whitespace-nowrap border",
        tone === "neutral" && "bg-subtle text-ink-2 border-line",
        tone === "accent" && "bg-accent-soft text-accent border-accent-line",
        tone === "ok" && "bg-ok-soft text-ok border-[#cfe9dc]",
        tone === "warn" && "bg-warn-soft text-warn border-[#f3dfbf]",
        tone === "bad" && "bg-bad-soft text-bad border-[#f3d2cd]",
        className,
      )}
    >
      {children}
    </span>
  );
}

const Dot = ({ className }: { className: string }) => <span className={cx("size-1.5 rounded-full", className)} />;

export function PriorityBadge({ priority }: { priority: Priority }) {
  const map = {
    high: { label: "High", bars: 3, cls: "text-accent" },
    medium: { label: "Medium", bars: 2, cls: "text-ink-2" },
    low: { label: "Low", bars: 1, cls: "text-faint" },
  }[priority];
  return (
    <span className={cx("inline-flex items-center gap-1.5 text-xs font-medium", map.cls)}>
      <span className="flex items-end gap-[2px] h-3" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span key={i} className={cx("w-[3px] rounded-sm", i <= map.bars ? "bg-current" : "bg-line-strong")} style={{ height: 4 + i * 3 }} />
        ))}
      </span>
      {map.label}
    </span>
  );
}

export function VerificationBadge({ v }: { v: Verification }) {
  if (v === "verified") return <Badge tone="ok"><Dot className="bg-ok" />Verified</Badge>;
  if (v === "partial") return <Badge tone="warn"><Dot className="bg-warn" />Partial</Badge>;
  return <Badge tone="bad"><Dot className="bg-bad" />Unverified</Badge>;
}

export function ScoreBar({ value, max = 100, wide }: { value: number; max?: number; wide?: boolean }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const tone = max === 100 ? (value >= 75 ? "bg-accent" : value >= 50 ? "bg-[#9b8af0]" : "bg-line-strong") : value === 0 ? "bg-line-strong" : "bg-accent";
  return (
    <span className={cx("items-center", wide ? "flex w-full" : "inline-flex")}>
      <span className={cx("h-1.5 rounded-full bg-subtle overflow-hidden border border-line", wide ? "w-full" : "w-14")}>
        <span className={cx("block h-full rounded-full", tone)} style={{ width: `${pct}%` }} />
      </span>
    </span>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded border border-line bg-white text-[10px] font-medium text-muted font-sans">{children}</kbd>;
}

/* ---------- Layout ---------- */

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-4 h-12 px-6 border-b border-line shrink-0">
      <div className="flex items-baseline gap-3 min-w-0">
        <h1 className="text-[13px] font-semibold text-ink">{title}</h1>
        {description && <p className="text-xs text-muted truncate hidden md:block">{description}</p>}
      </div>
      <div className="flex items-center gap-2">{actions}</div>
    </header>
  );
}

export function EmptyState({ title, body, actions }: { title: string; body: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 px-6">
      <div className="size-10 rounded-lg border border-line bg-subtle grid place-items-center mb-4">
        <span className="size-2 rounded-full bg-accent" />
      </div>
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="text-[13px] text-muted mt-1 max-w-md">{body}</p>
      {actions && <div className="flex gap-2 mt-5">{actions}</div>}
    </div>
  );
}

export function Section({ title, tag, children, inferred }: { title: string; tag?: React.ReactNode; children: React.ReactNode; inferred?: boolean }) {
  return (
    <section className={cx("rounded-lg border p-4", inferred ? "border-dashed border-[#e7cf9f] bg-[#fffcf6]" : "border-line bg-white")}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted">{title}</h3>
        {tag}
      </div>
      {children}
    </section>
  );
}

export function Select({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string }) {
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cx(
          "h-7 appearance-none rounded-md border pl-2 pr-6 text-xs font-medium cursor-pointer outline-none",
          value ? "border-accent-line bg-accent-soft text-accent" : "border-line bg-white text-ink-2 hover:bg-subtle",
        )}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <svg className="pointer-events-none absolute right-1.5 size-3 text-faint" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6}><path d="M4 6l4 4 4-4" /></svg>
    </label>
  );
}

/* ---------- Toasts + copy ---------- */

const ToastCtx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const push = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 items-center" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="anim-fade flex items-center gap-2 rounded-md bg-ink text-white text-xs px-3 py-2 shadow-lg">
            <IconCheck className="size-3.5 text-[#b9adff]" />
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for non-secure contexts (e.g. http on a LAN IP)
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function CopyButton({ text, label = "Copy", size = "sm", variant = "secondary" }: { text: string; label?: string; size?: "sm" | "md"; variant?: BtnProps["variant"] }) {
  const toast = useToast();
  const [done, setDone] = useState(false);
  return (
    <Button
      size={size}
      variant={variant}
      onClick={async (e) => {
        e.stopPropagation();
        if (await copyText(text)) {
          setDone(true);
          toast("Copied to clipboard");
          setTimeout(() => setDone(false), 1500);
        }
      }}
    >
      {done ? <IconCheck className="size-3.5 text-ok" /> : <IconCopy className="size-3.5" />}
      {done ? "Copied" : label}
    </Button>
  );
}

export function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export const fmtDate = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};
