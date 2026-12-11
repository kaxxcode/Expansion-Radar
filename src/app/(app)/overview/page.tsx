"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useScored, useStore } from "@/lib/store";
import { daysSince, hasVerifiedSignal, isUrl, verificationFor } from "@/lib/scoring";
import { TARGETS } from "@/lib/outreach";
import { Button, cx, EmptyState, fmtDate, PageHeader, PriorityBadge, ScoreBar, VerificationBadge } from "@/components/ui";
import { IconArrowRight } from "@/components/icons";
import LoadDemoButton from "@/components/LoadDemoButton";

export default function OverviewPage() {
  const { dataset, select } = useStore();
  const scored = useScored();
  const router = useRouter();
  const open = (id: string) => { router.push("/prospects"); select(id); };

  if (dataset.prospects.length === 0) {
    return (
      <>
        <PageHeader title="Overview" />
        <EmptyState
          title="No research dataset yet"
          body="Import the researched JSON or CSV file to see buying signals, scores and outreach. Until then you can explore the tool with clearly labeled, fictional demo data."
          actions={<><Link href="/data"><Button variant="primary">Import dataset</Button></Link><LoadDemoButton /></>}
        />
      </>
    );
  }

  const total = scored.length;
  const verified = scored.filter(({ p }) => hasVerifiedSignal(p)).length;
  const high = scored.filter(({ s }) => s.priority === "high").length;
  const drafts = dataset.outreach.length;
  const ready = dataset.outreach.filter((d) => d.status === "ready").length;

  const kpis = [
    { label: "Researched companies", value: total, sub: `${new Set(scored.map(({ p }) => p.segment)).size} healthcare segments`, href: "/prospects" },
    { label: "Verified buying signals", value: verified, sub: `${pct(verified, total)} have a sourced, dated trigger`, href: "/prospects" },
    { label: "High-priority prospects", value: high, sub: "Qualification score ≥ 75", href: "/prospects" },
    { label: "Prepared outreach drafts", value: drafts, sub: `${ready} marked ready · nothing is sent`, href: "/outreach" },
  ];

  const top = [...scored].sort((a, b) => b.s.total - a.s.total).slice(0, 6);
  const recent = [...scored]
    .filter(({ p }) => daysSince(p.trigger.date) !== null)
    .sort((a, b) => b.p.trigger.date.localeCompare(a.p.trigger.date))
    .slice(0, 5);
  const dist = (["high", "medium", "low"] as const).map((k) => ({ k, n: scored.filter(({ s }) => s.priority === k).length }));
  const segments = Object.entries(scored.reduce<Record<string, number>>((m, { p }) => ((m[p.segment] = (m[p.segment] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]);
  const coverage = [
    { label: "Trigger has source URL", n: scored.filter(({ p }) => isUrl(p.trigger.sourceUrl)).length },
    { label: "Decision-maker verified", n: scored.filter(({ p }) => p.decisionMaker && isUrl(p.decisionMaker.sourceUrl)).length },
    { label: "Central finance evidence", n: scored.filter(({ p }) => p.centralizedFinanceSignals.some((s) => isUrl(s.sourceUrl))).length },
    { label: "Fully verified", n: scored.filter(({ p }) => verificationFor(p) === "verified").length },
  ];
  const kindCount = (k: keyof typeof TARGETS) => dataset.outreach.filter((d) => d.kind === k).length;

  return (
    <>
      <PageHeader title="Overview" description="Indian specialty healthcare chains adding clinics, diagnostic centres and treatment facilities." />
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[1200px] mx-auto p-6 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 rounded-lg border border-line divide-x divide-line overflow-hidden">
            {kpis.map((k, i) => (
              <Link key={k.label} href={k.href} className={cx("group p-4 hover:bg-subtle/60 transition-colors", i >= 2 && "max-lg:border-t max-lg:border-line")}>
                <div className="text-xs text-muted flex items-center justify-between">{k.label}<IconArrowRight className="size-3 opacity-0 group-hover:opacity-100 text-faint transition-opacity" /></div>
                <div className="text-[28px] font-semibold tracking-tight tabular mt-1 leading-tight">{k.value}</div>
                <div className="text-[11px] text-faint mt-0.5">{k.sub}</div>
              </Link>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
            <Panel title="Highest-priority prospects" action={<Link href="/prospects" className="text-xs text-muted hover:text-ink">View all</Link>}>
              <ul className="divide-y divide-line">
                {top.map(({ p, s }) => (
                  <li key={p.id}>
                    <button onClick={() => open(p.id)} className="w-full grid grid-cols-[1fr_auto_auto_80px] items-center gap-4 px-4 h-14 text-left hover:bg-subtle/60">
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium truncate">{p.company}</div>
                        <div className="text-xs text-muted truncate">{p.trigger.summary || "No trigger recorded"}</div>
                      </div>
                      <VerificationBadge v={verificationFor(p)} />
                      <PriorityBadge priority={s.priority} />
                      <div className="flex items-center gap-2 justify-end"><ScoreBar value={s.total} /><span className="text-xs font-medium tabular w-6 text-right">{s.total}</span></div>
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>

            <div className="space-y-6">
              <Panel title="Priority distribution">
                <div className="p-4 space-y-3">
                  <div className="flex h-2 rounded-full overflow-hidden bg-subtle">
                    {dist.map(({ k, n }) => n > 0 && <div key={k} style={{ width: `${(n / total) * 100}%` }} className={cx(k === "high" ? "bg-accent" : k === "medium" ? "bg-[#9b8af0]" : "bg-line-strong", "border-r-2 border-white last:border-r-0")} />)}
                  </div>
                  <div className="grid grid-cols-3 text-xs">
                    {dist.map(({ k, n }) => (
                      <div key={k}><div className="text-muted capitalize">{k}</div><div className="font-semibold text-sm tabular">{n}</div></div>
                    ))}
                  </div>
                </div>
              </Panel>
              <Panel title="Outreach progress" action={<Link href="/outreach" className="text-xs text-muted hover:text-ink">Open</Link>}>
                <ul className="p-4 space-y-2.5 text-xs">
                  {([["first_touch", "First-touch messages"], ["follow_up", "Day-5 follow-up"], ["objection", "Objection response"]] as const).map(([k, label]) => (
                    <li key={k} className="flex items-center gap-3">
                      <span className="flex-1 text-ink-2">{label}</span>
                      <ScoreBar value={Math.min(kindCount(k), TARGETS[k])} max={TARGETS[k]} />
                      <span className="tabular w-8 text-right">{kindCount(k)}/{TARGETS[k]}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Panel title="Latest expansion triggers">
              <ul className="divide-y divide-line">
                {recent.map(({ p }) => (
                  <li key={p.id}>
                    <button onClick={() => open(p.id)} className="w-full text-left px-4 py-2.5 hover:bg-subtle/60">
                      <div className="flex justify-between gap-2 text-xs"><span className="font-medium truncate">{p.company}</span><span className="text-faint tabular shrink-0">{fmtDate(p.trigger.date)}</span></div>
                      <p className="text-xs text-muted line-clamp-1">{p.trigger.summary}</p>
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Segments">
              <ul className="p-4 space-y-2 text-xs">
                {segments.map(([seg, n]) => (
                  <li key={seg} className="flex items-center gap-3">
                    <span className="flex-1 truncate text-ink-2">{seg}</span>
                    <span className="w-20"><ScoreBar value={n} max={segments[0][1]} wide /></span>
                    <span className="tabular w-4 text-right">{n}</span>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Evidence coverage">
              <ul className="p-4 space-y-2 text-xs">
                {coverage.map((c) => (
                  <li key={c.label} className="flex items-center gap-3">
                    <span className="flex-1 text-ink-2">{c.label}</span>
                    <span className="w-20"><ScoreBar value={c.n} max={total} wide /></span>
                    <span className="tabular w-9 text-right">{pct(c.n, total)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}

const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "0%");

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-white overflow-hidden">
      <div className="h-10 flex items-center justify-between px-4 border-b border-line">
        <h2 className="text-xs font-semibold text-ink-2">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
