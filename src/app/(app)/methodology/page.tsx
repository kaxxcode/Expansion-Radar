"use client";

import { RERUN_STEPS, RESEARCH_PROMPT, VERIFICATION_STEPS } from "@/lib/methodology";
import { NEED_LABELS, NEED_POINTS, NEED_PRODUCT, TRIGGER_LABELS, TRIGGER_POINTS } from "@/lib/scoring";
import { CopyButton, PageHeader } from "@/components/ui";

const CRITERIA = [
  {
    label: "Expansion trigger strength", max: 30,
    rules: Object.entries(TRIGGER_POINTS).map(([k, v]) => `${TRIGGER_LABELS[k as keyof typeof TRIGGER_LABELS]}: ${v}`).concat("No source URL: 0"),
  },
  { label: "Trigger recency", max: 20, rules: ["≤ 90 days: 20", "≤ 180 days: 14", "≤ 12 months: 8", "Older, missing, future-dated or unsourced: 0"] },
  {
    label: "Volopay product relevance", max: 25,
    rules: Object.entries(NEED_POINTS).map(([k, v]) => `${NEED_LABELS[k as keyof typeof NEED_LABELS]} → ${NEED_PRODUCT[k as keyof typeof NEED_PRODUCT]}: ${v}`).concat("Each need counts once, and only with a stated basis"),
  },
  { label: "Evidence of centralized financial operations", max: 15, rules: ["2+ sourced signals: 15", "1 sourced signal: 8", "None or unsourced: 0"] },
  { label: "Decision-maker verification", max: 10, rules: ["Name, designation and source URL: 10", "Anything missing: 0"] },
];

export default function MethodologyPage() {
  return (
    <>
      <PageHeader title="Methodology" description="How prospects are researched, verified, scored and refreshed." />
      <div className="flex-1 overflow-y-auto">
        <article className="max-w-[820px] mx-auto px-6 py-8 space-y-10">
          <section>
            <h2 className="text-base font-semibold tracking-tight">Hypothesis</h2>
            <p className="text-[13px] text-ink-2 mt-2 leading-relaxed">
              New clinics, diagnostic centres and treatment facilities create finance work months before they open: equipment and fit-out procurement, new vendor
              onboarding and payments, pre-launch expense approvals, and spending by site teams far from head office. Chains that have just announced an expansion
              are the best time to talk about spend controls, before habits form at the new sites.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 mt-4">
              <div className="rounded-lg border border-line p-3">
                <div className="text-xs font-semibold">Verified</div>
                <p className="text-xs text-muted mt-1">Facts with a public source URL: the announcement, its date, centralized-finance evidence and the decision-maker&apos;s role. Shown with solid borders.</p>
              </div>
              <div className="rounded-lg border border-dashed border-[#e7cf9f] bg-[#fffcf6] p-3">
                <div className="text-xs font-semibold">Inferred</div>
                <p className="text-xs text-muted mt-1">The researcher&apos;s reasoning about financial pain and timing. Never presented as fact, and each item states the verified fact it rests on. Shown with dashed borders.</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-base font-semibold tracking-tight">Qualification score <span className="text-muted font-normal">(100 points)</span></h2>
            <p className="text-[13px] text-ink-2 mt-2">Calculated in <code className="font-mono text-xs">src/lib/scoring.ts</code>. Missing or unsourced evidence earns zero. Priority: High ≥ 75, Medium 50–74, Low &lt; 50.</p>
            <div className="mt-4 rounded-lg border border-line divide-y divide-line">
              {CRITERIA.map((c) => (
                <div key={c.label} className="grid grid-cols-[1fr_64px] gap-4 px-4 py-3">
                  <div>
                    <div className="text-[13px] font-medium">{c.label}</div>
                    <ul className="mt-1 text-xs text-muted space-y-0.5">{c.rules.map((r) => <li key={r}>{r}</li>)}</ul>
                  </div>
                  <div className="text-right text-[13px] font-semibold tabular">{c.max}</div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold tracking-tight">Claude research prompt</h2>
              <CopyButton text={RESEARCH_PROMPT} label="Copy prompt" />
            </div>
            <pre className="mt-3 rounded-lg border border-line bg-subtle/60 p-4 text-xs leading-relaxed whitespace-pre-wrap font-mono text-ink-2 max-h-[480px] overflow-y-auto">{RESEARCH_PROMPT}</pre>
          </section>

          <section>
            <h2 className="text-base font-semibold tracking-tight">Verification process</h2>
            <ol className="mt-3 space-y-3">
              {VERIFICATION_STEPS.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[28px_1fr]">
                  <span className="size-5 rounded-full border border-line text-[11px] grid place-items-center text-muted tabular">{i + 1}</span>
                  <div><div className="text-[13px] font-medium">{s.title}</div><p className="text-xs text-muted mt-0.5">{s.body}</p></div>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h2 className="text-base font-semibold tracking-tight">Rerunning next month</h2>
            <ol className="mt-3 space-y-2 list-decimal pl-5 text-[13px] text-ink-2 marker:text-faint">
              {RERUN_STEPS.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </section>
        </article>
      </div>
    </>
  );
}
