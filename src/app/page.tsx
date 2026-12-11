"use client";

import Link from "next/link";
import { useMemo } from "react";
import { demoDataset, useStore } from "@/lib/store";
import { hasVerifiedSignal, scoreProspect, TRIGGER_LABELS, verificationFor } from "@/lib/scoring";
import { Logo } from "@/components/Shell";
import { Badge, fmtDate, PriorityBadge, ScoreBar, VerificationBadge } from "@/components/ui";
import { IconArrowRight, IconBook, IconData, IconOutreach, IconOverview, IconProspects, IconSearch } from "@/components/icons";

const CRITERIA = [
  { label: "Expansion trigger strength", pts: 30, note: "Funded, multi-site or single-site, and sourced" },
  { label: "Volopay product relevance", pts: 25, note: "Procurement, vendor payments, approvals, cards" },
  { label: "Trigger recency", pts: 20, note: "Full points within 90 days" },
  { label: "Centralized financial operations", pts: 15, note: "Sourced evidence of a central finance team" },
  { label: "Decision-maker verification", pts: 10, note: "Named finance leader with a source" },
];

const STEPS = [
  { n: "01", title: "Detect", body: "Claude searches press releases, filings and business news for Indian specialty chains announcing new clinics, labs or treatment centres." },
  { n: "02", title: "Verify", body: "Every announcement, date and finance decision-maker needs a public source URL. Anything without one scores zero." },
  { n: "03", title: "Qualify", body: "A transparent 100-point score ranks who to contact first. Every point links back to the evidence behind it." },
  { n: "04", title: "Reach out", body: "Personalized email and LinkedIn drafts built from verified facts only. You copy them and send them yourself." },
];

const FEATURES = [
  { icon: IconOverview, title: "Live overview", body: "Companies researched, verified signals, high-priority prospects and drafts, all calculated from the dataset." },
  { icon: IconProspects, title: "Prospect intelligence", body: "Search, filter and sort by segment, priority, trigger type and verification status." },
  { icon: IconSearch, title: "Evidence panel", body: "Verified facts and inferred financial pain are shown separately, with sources one click away." },
  { icon: IconOutreach, title: "Outreach workspace", body: "Five first-touch drafts, a day-5 follow-up and an objection response, each copyable in one click." },
  { icon: IconData, title: "Repeatable research", body: "JSON and CSV import, CSV export and a blank template make next month's refresh quick." },
  { icon: IconBook, title: "Documented method", body: "The research prompt, scoring rules, verification checklist and rerun steps are all in the app." },
];

export default function LandingPage() {
  const { hydrated, dataset } = useStore();

  // Product preview: real dataset if one is loaded, otherwise the fictional demo set (labeled as such).
  const preview = useMemo(() => {
    const live = hydrated && dataset.prospects.length > 0;
    const source = live ? dataset : demoDataset();
    const rows = source.prospects.map((p) => ({ p, s: scoreProspect(p) })).sort((a, b) => b.s.total - a.s.total).slice(0, 5);
    return { rows, isDemo: !live || dataset.meta.isDemo, total: source.prospects.length, verified: source.prospects.filter(hasVerifiedSignal).length };
  }, [hydrated, dataset]);

  return (
    <div className="h-screen overflow-y-auto bg-white">
      {/* Nav */}
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-line">
        <div className="max-w-[1120px] mx-auto h-14 px-6 flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            <Logo />
            <span className="text-sm font-semibold tracking-tight">Expansion Radar</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-[13px] text-muted">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#scoring" className="hover:text-ink">Scoring</a>
            <a href="#features" className="hover:text-ink">Features</a>
            <Link href="/methodology" className="hover:text-ink">Methodology</Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden sm:inline text-[11px] text-faint uppercase tracking-wide mr-2">Internal · Volopay Growth</span>
            <Link href="/overview" className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md bg-ink text-white text-[13px] font-medium hover:bg-ink-2">
              Open workspace <IconArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b border-line">
        <div className="max-w-[1120px] mx-auto px-6 pt-20 pb-16">
          <Link href="/methodology" className="inline-flex items-center gap-2 h-7 pl-1 pr-3 rounded-full border border-line text-xs text-ink-2 hover:border-line-strong">
            <span className="h-5 px-2 rounded-full bg-accent-soft text-accent font-medium inline-flex items-center">New</span>
            Indian specialty healthcare: expansion signals
            <IconArrowRight className="size-3 text-faint" />
          </Link>
          <h1 className="mt-6 text-[44px] sm:text-[56px] leading-[1.05] font-semibold tracking-[-0.03em] max-w-[820px]">
            Reach expanding healthcare chains before their new sites open.
          </h1>
          <p className="mt-5 text-[17px] leading-relaxed text-muted max-w-[620px]">
            Expansion Radar finds Indian specialty chains that are opening new clinics, diagnostic centres and treatment facilities, verifies each signal against a public source, and ranks who is about to need procurement, vendor payments and spend controls.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/overview" className="h-10 px-4 inline-flex items-center gap-2 rounded-md bg-accent text-white text-sm font-medium hover:bg-accent-hover">
              Open workspace <IconArrowRight className="size-4" />
            </Link>
            <Link href="/methodology" className="h-10 px-4 inline-flex items-center rounded-md border border-line text-sm font-medium text-ink-2 hover:bg-subtle">
              Read the methodology
            </Link>
          </div>

          {/* Product preview */}
          <div className="mt-16 rounded-xl border border-line bg-sidebar p-2 shadow-[0_24px_60px_-30px_rgba(30,20,80,.25)]">
            <div className="rounded-lg border border-line bg-white overflow-hidden">
              <div className="h-10 px-4 flex items-center gap-3 border-b border-line">
                <span className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-line" />)}</span>
                <span className="text-xs font-medium text-ink-2">Prospects</span>
                <span className="text-xs text-faint">sorted by qualification score</span>
                <span className="ml-auto">{preview.isDemo ? <Badge tone="warn">Fictional demo data</Badge> : <Badge tone="ok">Live dataset</Badge>}</span>
              </div>
              <div className="grid grid-cols-3 divide-x divide-line border-b border-line">
                {[
                  ["Researched companies", preview.total],
                  ["Verified buying signals", preview.verified],
                  ["High priority", preview.rows.filter((r) => r.s.priority === "high").length],
                ].map(([k, v]) => (
                  <div key={k as string} className="px-4 py-3">
                    <div className="text-[11px] text-muted">{k}</div>
                    <div className="text-xl font-semibold tabular">{v}</div>
                  </div>
                ))}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[13px] min-w-[760px]">
                  <thead className="text-xs text-muted">
                    <tr className="border-b border-line h-8">
                      <th className="text-left font-medium pl-4">Company</th>
                      <th className="text-left font-medium">Trigger</th>
                      <th className="text-left font-medium">Date</th>
                      <th className="text-left font-medium">Priority</th>
                      <th className="text-left font-medium">Score</th>
                      <th className="text-left font-medium pr-4">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map(({ p, s }) => (
                      <tr key={p.id} className="border-b border-line last:border-0 h-11">
                        <td className="pl-4 pr-3"><div className="font-medium">{p.company}</div><div className="text-[11px] text-muted">{p.segment}</div></td>
                        <td className="pr-3 text-xs text-ink-2">{TRIGGER_LABELS[p.trigger.type]}</td>
                        <td className="pr-3 text-xs text-ink-2 tabular whitespace-nowrap">{fmtDate(p.trigger.date)}</td>
                        <td className="pr-3"><PriorityBadge priority={s.priority} /></td>
                        <td className="pr-3"><span className="inline-flex items-center gap-2"><span className="tabular font-medium w-6">{s.total}</span><ScoreBar value={s.total} /></span></td>
                        <td className="pr-4"><VerificationBadge v={verificationFor(p)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Hypothesis strip */}
      <section className="border-b border-line bg-sidebar">
        <div className="max-w-[1120px] mx-auto px-6 py-12 grid md:grid-cols-4 gap-8">
          {[
            ["Procurement", "Equipment, fit-outs and consumables for every new site"],
            ["Vendor payments", "New contractors and suppliers to onboard and pay"],
            ["Expense approvals", "Pre-launch hiring, travel and setup costs"],
            ["Decentralized spend", "Site managers spending far from head office"],
          ].map(([t, b]) => (
            <div key={t}>
              <div className="text-[13px] font-semibold">{t}</div>
              <p className="text-[13px] text-muted mt-1">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-b border-line scroll-mt-14">
        <div className="max-w-[1120px] mx-auto px-6 py-20">
          <SectionTitle eyebrow="How it works" title="From announcement to first message" body="A new facility creates finance work months before it opens. The workflow finds that window and documents the evidence." />
          <div className="mt-12 grid md:grid-cols-4 border border-line rounded-xl divide-y md:divide-y-0 md:divide-x divide-line overflow-hidden">
            {STEPS.map((s) => (
              <div key={s.n} className="p-6">
                <div className="text-xs font-mono text-accent">{s.n}</div>
                <div className="mt-3 text-[15px] font-semibold">{s.title}</div>
                <p className="mt-2 text-[13px] text-muted leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Scoring */}
      <section id="scoring" className="border-b border-line scroll-mt-14">
        <div className="max-w-[1120px] mx-auto px-6 py-20 grid lg:grid-cols-[1fr_1.1fr] gap-14 items-start">
          <div>
            <SectionTitle eyebrow="Qualification" title="A score you can explain in an interview" body="Five criteria, 100 points. Missing evidence earns nothing, so a high score means a well-documented prospect, not a hopeful guess." />
            <div className="mt-8 grid grid-cols-2 gap-3 max-w-md">
              <div className="rounded-lg border border-line p-3">
                <div className="text-xs font-semibold">Verified</div>
                <p className="text-xs text-muted mt-1">A fact with a public source URL.</p>
              </div>
              <div className="rounded-lg border border-dashed border-[#e7cf9f] bg-[#fffcf6] p-3">
                <div className="text-xs font-semibold">Inferred</div>
                <p className="text-xs text-muted mt-1">Reasoning about financial pain, tied to a stated basis.</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-line divide-y divide-line">
            {CRITERIA.map((c) => (
              <div key={c.label} className="px-5 py-4 grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 items-center">
                <div>
                  <div className="text-[13px] font-medium">{c.label}</div>
                  <div className="text-xs text-muted">{c.note}</div>
                </div>
                <div className="text-lg font-semibold tabular text-right">{c.pts}</div>
                <div className="col-span-2 h-1 rounded-full bg-subtle overflow-hidden">
                  <div className="h-full bg-accent rounded-full" style={{ width: `${(c.pts / 30) * 100}%` }} />
                </div>
              </div>
            ))}
            <div className="px-5 py-3 flex items-center gap-4 text-xs text-muted bg-sidebar rounded-b-xl">
              <PriorityBadge priority="high" /><span>≥ 75</span>
              <PriorityBadge priority="medium" /><span>50–74</span>
              <PriorityBadge priority="low" /><span>&lt; 50</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-b border-line scroll-mt-14">
        <div className="max-w-[1120px] mx-auto px-6 py-20">
          <SectionTitle eyebrow="Inside the workspace" title="Everything the growth team needs, nothing it doesn't" />
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-line border border-line rounded-xl overflow-hidden">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <div key={title} className="bg-white p-6">
                <Icon className="size-5 text-accent" />
                <div className="mt-4 text-[14px] font-semibold">{title}</div>
                <p className="mt-1.5 text-[13px] text-muted leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section>
        <div className="max-w-[1120px] mx-auto px-6 py-20 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div>
            <h2 className="text-[32px] leading-tight font-semibold tracking-[-0.02em] max-w-[560px]">Start with the chains that are opening sites this quarter.</h2>
            <p className="mt-3 text-[15px] text-muted">No external APIs. Data stays in this browser. Nothing is ever sent.</p>
          </div>
          <div className="flex gap-3">
            <Link href="/prospects" className="h-10 px-4 inline-flex items-center rounded-md border border-line text-sm font-medium text-ink-2 hover:bg-subtle">View prospects</Link>
            <Link href="/overview" className="h-10 px-4 inline-flex items-center gap-2 rounded-md bg-accent text-white text-sm font-medium hover:bg-accent-hover">Open workspace <IconArrowRight className="size-4" /></Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="max-w-[1120px] mx-auto px-6 h-14 flex items-center justify-between text-xs text-faint">
          <span className="flex items-center gap-2"><Logo /> Expansion Radar · Volopay Growth</span>
          <span>Internal and confidential. Access is limited to authorized reviewers.</span>
        </div>
      </footer>
    </div>
  );
}

function SectionTitle({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div className="max-w-[620px]">
      <div className="text-xs font-medium text-accent">{eyebrow}</div>
      <h2 className="mt-2 text-[28px] leading-tight font-semibold tracking-[-0.02em]">{title}</h2>
      {body && <p className="mt-3 text-[15px] text-muted leading-relaxed">{body}</p>}
    </div>
  );
}
