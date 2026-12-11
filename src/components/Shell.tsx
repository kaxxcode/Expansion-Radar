"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useScored, useStore } from "@/lib/store";
import { cx, Kbd, PriorityBadge, ToastProvider } from "./ui";
import { IconBook, IconData, IconOutreach, IconOverview, IconProspects, IconSearch } from "./icons";
import ProspectPanel from "./ProspectPanel";

const NAV = [
  { href: "/overview", label: "Overview", icon: IconOverview },
  { href: "/prospects", label: "Prospects", icon: IconProspects },
  { href: "/outreach", label: "Outreach", icon: IconOutreach },
  { href: "/data", label: "Import & export", icon: IconData },
  { href: "/methodology", label: "Methodology", icon: IconBook },
];

export function Logo() {
  return (
    <span className="size-5 rounded-[5px] bg-accent grid place-items-center" aria-hidden>
      <svg viewBox="0 0 16 16" className="size-3 text-white" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="8" cy="8" r="2" /><path d="M8 2.5a5.5 5.5 0 015.5 5.5" /></svg>
    </span>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const { hydrated, dataset, selectedId } = useStore();
  const pathname = usePathname();
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const counts: Record<string, number | undefined> = {
    "/prospects": dataset.prospects.length,
    "/outreach": dataset.outreach.length,
  };

  return (
    <ToastProvider>
      <div className="flex h-screen overflow-hidden">
        <aside className="w-[232px] shrink-0 border-r border-line bg-sidebar flex flex-col">
          <Link href="/" className="h-12 flex items-center gap-2 px-4" title="Back to landing page">
            <span className="size-5 rounded-[5px] bg-accent grid place-items-center" aria-hidden>
              <svg viewBox="0 0 16 16" className="size-3 text-white" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="8" cy="8" r="2" /><path d="M8 2.5a5.5 5.5 0 015.5 5.5" /></svg>
            </span>
            <span className="text-[13px] font-semibold tracking-tight">Expansion Radar</span>
            <span className="ml-auto text-[10px] font-medium text-faint uppercase tracking-wide">Volopay</span>
          </Link>

          <div className="px-3">
            <button
              onClick={() => setPaletteOpen(true)}
              className="w-full h-8 flex items-center gap-2 px-2 rounded-md border border-line bg-white text-muted text-xs hover:border-line-strong"
            >
              <IconSearch className="size-3.5" />
              Search or jump to…
              <span className="ml-auto flex gap-0.5"><Kbd>⌘</Kbd><Kbd>K</Kbd></span>
            </button>
          </div>

          <nav className="px-2 mt-4 flex flex-col gap-px">
            <div className="px-2 pb-1 text-[11px] font-medium text-faint">Workspace</div>
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cx(
                    "h-7 flex items-center gap-2 px-2 rounded-md text-[13px]",
                    active ? "bg-[#ececf1] text-ink font-medium" : "text-ink-2 hover:bg-[#f0f0f3]",
                  )}
                >
                  <Icon className={cx("size-4", active ? "text-accent" : "text-muted")} />
                  {label}
                  {hydrated && counts[href] !== undefined && <span className="ml-auto text-[11px] text-faint tabular">{counts[href]}</span>}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto p-3">
            {hydrated && (
              <div className="rounded-md border border-line bg-white p-2.5">
                <div className="flex items-center gap-1.5">
                  <span className={cx("size-1.5 rounded-full", dataset.meta.isDemo ? "bg-warn" : dataset.prospects.length ? "bg-ok" : "bg-line-strong")} />
                  <span className="text-xs font-medium truncate">{dataset.meta.label || "No dataset"}</span>
                </div>
                <p className="text-[11px] text-muted mt-0.5">
                  {dataset.prospects.length} companies · stored in this browser
                </p>
              </div>
            )}
            <p className="text-[10px] text-faint mt-2 px-1">Internal · confidential. Nothing is sent from this tool.</p>
          </div>
        </aside>

        <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
          {hydrated && dataset.meta.isDemo && (
            <div className="h-8 shrink-0 flex items-center justify-center gap-2 border-b border-[#f3dfbf] bg-warn-soft text-warn text-xs">
              <strong className="font-semibold">Demonstration data.</strong> Every company, person and URL shown is fictional. Do not use for outreach.
              <Link href="/data" className="underline underline-offset-2 hover:text-ink">Import the research dataset</Link>
            </div>
          )}
          {hydrated ? children : <Skeleton />}
        </main>
      </div>
      {hydrated && selectedId && <ProspectPanel />}
      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
    </ToastProvider>
  );
}

function Skeleton() {
  return (
    <div className="p-6 space-y-3" aria-busy>
      <div className="h-4 w-40 rounded bg-subtle" />
      <div className="grid grid-cols-4 gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-20 rounded-lg bg-subtle" />)}</div>
      <div className="h-64 rounded-lg bg-subtle" />
    </div>
  );
}

function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { select } = useStore();
  const scored = useScored();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const items = useMemo(() => {
    const ql = q.toLowerCase().trim();
    const pages = NAV.filter((n) => n.label.toLowerCase().includes(ql)).map((n) => ({
      id: n.href, group: "Go to", label: n.label, hint: "", priority: null as null | ReturnType<typeof useScored>[number]["s"]["priority"],
      run: () => router.push(n.href),
    }));
    const companies = scored
      .filter(({ p }) => !ql || `${p.company} ${p.segment} ${p.decisionMaker?.name ?? ""}`.toLowerCase().includes(ql))
      .sort((a, b) => b.s.total - a.s.total)
      .slice(0, 8)
      .map(({ p, s }) => ({
        id: p.id, group: "Prospects", label: p.company, hint: `${p.segment} · ${s.total}`, priority: s.priority,
        run: () => { router.push("/prospects"); select(p.id); },
      }));
    return [...pages, ...companies];
  }, [q, scored, router, select]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Enter" && items[active]) { items[active].run(); onClose(); }
  };

  let lastGroup = "";
  return (
    <div className="fixed inset-0 z-50 bg-black/20 anim-fade flex items-start justify-center pt-[14vh]" onMouseDown={onClose}>
      <div className="w-[560px] max-w-[92vw] rounded-xl border border-line bg-white shadow-2xl overflow-hidden" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Command palette">
        <div className="flex items-center gap-2 px-4 h-12 border-b border-line">
          <IconSearch className="size-4 text-faint" />
          <input
            autoFocus
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            onKeyDown={onKey}
            placeholder="Search companies, segments, people or pages…"
            className="flex-1 outline-none text-sm placeholder:text-faint"
          />
          <Kbd>esc</Kbd>
        </div>
        <div ref={listRef} className="max-h-[340px] overflow-y-auto p-1.5">
          {items.length === 0 && <p className="text-xs text-muted px-3 py-6 text-center">No results for “{q}”.</p>}
          {items.map((it, i) => {
            const header = it.group !== lastGroup ? it.group : null;
            lastGroup = it.group;
            return (
              <div key={it.group + it.id}>
                {header && <div className="px-2.5 pt-2 pb-1 text-[11px] font-medium text-faint">{header}</div>}
                <button
                  data-idx={i}
                  onMouseMove={() => setActive(i)}
                  onClick={() => { it.run(); onClose(); }}
                  className={cx("w-full h-9 flex items-center gap-3 px-2.5 rounded-md text-left text-[13px]", i === active ? "bg-subtle" : "")}
                >
                  <span className="truncate">{it.label}</span>
                  {it.hint && <span className="text-xs text-faint truncate">{it.hint}</span>}
                  <span className="ml-auto">{it.priority && <PriorityBadge priority={it.priority} />}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
