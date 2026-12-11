"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { daysSince, isUrl, NEED_LABELS, NEED_PRODUCT, scoreProspect, TRIGGER_LABELS, verificationFor } from "@/lib/scoring";
import { draftText, KIND_LABELS, newDraft } from "@/lib/outreach";
import { Badge, Button, CopyButton, cx, fmtDate, Kbd, PriorityBadge, ScoreBar, Section, useToast, VerificationBadge } from "./ui";
import { IconChevronDown, IconChevronUp, IconExternal, IconPlus, IconX } from "./icons";

const VerifiedTag = () => <Badge tone="ok">Verified · sourced</Badge>;
const InferredTag = () => <Badge tone="warn">Inferred · not verified</Badge>;
const MissingTag = ({ children = "Missing evidence" }: { children?: React.ReactNode }) => <Badge tone="bad">{children}</Badge>;

function SourceLink({ url, label }: { url?: string; label?: string }) {
  if (!isUrl(url)) return <span className="text-xs text-bad">No source URL</span>;
  return (
    <a href={url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-xs text-accent hover:underline break-all">
      {label || url}
      <IconExternal className="size-3 shrink-0" />
    </a>
  );
}

export default function ProspectPanel() {
  const { selectedId, select, byId, order, dataset, upsertDraft } = useStore();
  const toast = useToast();
  const p = selectedId ? byId(selectedId) : undefined;
  const nav = order.length ? order : dataset.prospects.map((x) => x.id);
  const idx = p ? nav.indexOf(p.id) : -1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "Escape") select(null);
      if ((e.key === "j" || e.key === "ArrowDown") && idx < nav.length - 1 && idx >= 0) { e.preventDefault(); select(nav[idx + 1]); }
      if ((e.key === "k" || e.key === "ArrowUp") && idx > 0) { e.preventDefault(); select(nav[idx - 1]); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, nav, select]);

  if (!p) return null;
  const score = scoreProspect(p);
  const verification = verificationFor(p);
  const drafts = dataset.outreach.filter((d) => d.prospectId === p.id);
  const age = daysSince(p.trigger.date);
  const dm = p.decisionMaker;
  const dmVerified = !!dm && isUrl(dm.sourceUrl);
  const products = p.volopayProducts.length ? p.volopayProducts : p.financialNeeds.map((n) => NEED_PRODUCT[n.category]);

  return (
    <aside
      key={p.id}
      className="anim-panel fixed right-0 top-0 bottom-0 z-40 w-[620px] max-w-[100vw] bg-white border-l border-line shadow-[-12px_0_32px_-16px_rgba(20,20,40,.18)] flex flex-col"
      aria-label={`${p.company} details`}
    >
      <div className="h-12 shrink-0 flex items-center gap-2 px-4 border-b border-line">
        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="sm" aria-label="Previous prospect" disabled={idx <= 0} onClick={() => select(nav[idx - 1])}><IconChevronUp className="size-3.5" /></Button>
          <Button variant="ghost" size="sm" aria-label="Next prospect" disabled={idx < 0 || idx >= nav.length - 1} onClick={() => select(nav[idx + 1])}><IconChevronDown className="size-3.5" /></Button>
        </div>
        <span className="text-xs text-faint tabular">{idx + 1} / {nav.length}</span>
        <span className="text-xs text-faint hidden sm:flex items-center gap-1 ml-2"><Kbd>J</Kbd><Kbd>K</Kbd> navigate</span>
        <Button variant="ghost" size="sm" className="ml-auto" aria-label="Close" onClick={() => select(null)}><IconX className="size-3.5" /></Button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-line">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold tracking-tight">{p.company}</h2>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-xs text-muted">
                <span>{p.segment}</span>
                {p.headquarters && <><span className="text-line-strong">·</span><span>{p.headquarters}</span></>}
                {p.footprint && <><span className="text-line-strong">·</span><span>{p.footprint}</span></>}
                {p.website && <><span className="text-line-strong">·</span><SourceLink url={p.website} label={p.website.replace(/^https?:\/\//, "")} /></>}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-2xl font-semibold tabular leading-none">{score.total}<span className="text-sm text-faint font-normal">/100</span></div>
              <div className="mt-1.5 flex items-center gap-2 justify-end"><PriorityBadge priority={score.priority} /><VerificationBadge v={verification} /></div>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-4 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm border border-line bg-white" />Verified fact (with source)</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm border border-dashed border-[#e7cf9f] bg-[#fffcf6]" />Inferred by researcher</span>
          </div>
        </div>

        <div className="px-6 py-5 space-y-3">
          <Section title="Company overview">
            <p className="text-[13px] text-ink-2">{p.overview || <span className="text-faint">No overview recorded.</span>}</p>
          </Section>

          <Section title="Expansion announcement" tag={isUrl(p.trigger.sourceUrl) ? <VerifiedTag /> : <MissingTag>No source — unverified</MissingTag>}>
            <p className="text-[13px] text-ink">{p.trigger.summary || <span className="text-faint">No announcement recorded.</span>}</p>
            <dl className="grid grid-cols-[120px_1fr] gap-y-1.5 mt-3 text-xs">
              <dt className="text-muted">Trigger type</dt><dd>{TRIGGER_LABELS[p.trigger.type]}{p.trigger.plannedFacilities ? ` · ${p.trigger.plannedFacilities} facilities` : ""}</dd>
              <dt className="text-muted">Announced</dt><dd className="tabular">{fmtDate(p.trigger.date)}{age !== null && age >= 0 && <span className="text-faint"> · {age} days ago</span>}</dd>
              <dt className="text-muted">Source</dt><dd className="min-w-0">{p.trigger.sourceTitle && <span className="text-ink-2 mr-1.5">{p.trigger.sourceTitle}</span>}<SourceLink url={p.trigger.sourceUrl} /></dd>
            </dl>
          </Section>

          <Section title="Upcoming financial requirements" tag={<InferredTag />} inferred>
            {p.financialNeeds.length === 0 ? (
              <p className="text-xs text-faint">No financial needs identified.</p>
            ) : (
              <ul className="space-y-2.5">
                {p.financialNeeds.map((n, i) => (
                  <li key={i} className="text-[13px]">
                    <div className="flex items-center gap-2"><span className="font-medium">{NEED_LABELS[n.category]}</span><span className="text-[11px] text-muted">→ {NEED_PRODUCT[n.category]}</span></div>
                    <p className="text-ink-2">{n.inference}</p>
                    <p className="text-xs text-muted mt-0.5">Based on: {n.basis || <span className="text-bad">no stated basis (scores 0)</span>}</p>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Centralized finance evidence" tag={p.centralizedFinanceSignals.some((s) => isUrl(s.sourceUrl)) ? <VerifiedTag /> : <MissingTag />}>
            {p.centralizedFinanceSignals.length === 0 ? (
              <p className="text-xs text-faint">No evidence recorded.</p>
            ) : (
              <ul className="space-y-2">
                {p.centralizedFinanceSignals.map((s, i) => (
                  <li key={i} className="text-[13px]">
                    <p className="text-ink-2">{s.signal}</p>
                    <SourceLink url={s.sourceUrl} />
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Finance decision-maker" tag={dmVerified ? <VerifiedTag /> : <MissingTag>{dm ? "Not verified" : "Not identified"}</MissingTag>}>
            {dm ? (
              <dl className="grid grid-cols-[120px_1fr] gap-y-1.5 text-xs">
                <dt className="text-muted">Name</dt><dd className="text-[13px] font-medium">{dm.name}</dd>
                <dt className="text-muted">Designation</dt><dd>{dm.designation || "—"}</dd>
                <dt className="text-muted">Source</dt><dd className="min-w-0"><SourceLink url={dm.sourceUrl} /></dd>
                {dm.linkedinUrl && <><dt className="text-muted">LinkedIn</dt><dd><SourceLink url={dm.linkedinUrl} /></dd></>}
                <dt className="text-muted">Last checked</dt><dd className="tabular">{fmtDate(dm.verifiedOn)}</dd>
              </dl>
            ) : (
              <p className="text-xs text-faint">No finance decision-maker identified yet. Do not guess one.</p>
            )}
          </Section>

          <Section title="Why now" tag={<InferredTag />} inferred>
            <p className="text-[13px] text-ink-2">{p.whyNow || <span className="text-faint">Not recorded.</span>}</p>
          </Section>

          <Section title="Relevant Volopay products">
            {products.length ? (
              <div className="flex flex-wrap gap-1.5">{products.map((x) => <Badge key={x} tone="accent">{x}</Badge>)}</div>
            ) : (
              <p className="text-xs text-faint">None mapped.</p>
            )}
          </Section>

          <Section title="Qualification score" tag={<span className="text-xs font-semibold tabular">{score.total} / 100</span>}>
            <ul className="space-y-2.5">
              {score.criteria.map((c) => (
                <li key={c.key}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink-2">{c.label}</span>
                    <span className={cx("tabular font-medium", c.points === 0 ? "text-bad" : "text-ink")}>{c.points}<span className="text-faint"> / {c.max}</span></span>
                  </div>
                  <div className="mt-1"><ScoreBar value={c.points} max={c.max} wide /></div>
                  <p className="text-[11px] text-muted mt-1">{c.reason}</p>
                </li>
              ))}
            </ul>
          </Section>

          <Section
            title="Personalized outreach"
            tag={
              <div className="flex gap-1.5">
                <Button size="sm" onClick={() => { upsertDraft(newDraft(p, "first_touch", "email")); toast("Email draft created"); }}><IconPlus className="size-3" />Email</Button>
                <Button size="sm" onClick={() => { upsertDraft(newDraft(p, "first_touch", "linkedin")); toast("LinkedIn draft created"); }}><IconPlus className="size-3" />LinkedIn</Button>
              </div>
            }
          >
            {drafts.length === 0 ? (
              <p className="text-xs text-faint">No drafts yet. Create one from the template above, then edit it in Outreach.</p>
            ) : (
              <ul className="space-y-3">
                {drafts.map((d) => (
                  <li key={d.id} className="rounded-md border border-line">
                    <div className="flex items-center gap-2 px-3 h-9 border-b border-line bg-subtle/60">
                      <Badge>{d.channel === "email" ? "Email" : "LinkedIn"}</Badge>
                      <span className="text-xs font-medium">{KIND_LABELS[d.kind]}</span>
                      {d.status === "ready" && <Badge tone="ok">Ready</Badge>}
                      <div className="ml-auto flex gap-1.5">
                        <Link href={`/outreach#${d.id}`} className="text-xs text-accent hover:underline self-center mr-1" onClick={() => select(null)}>Edit</Link>
                        <CopyButton text={draftText(d)} />
                      </div>
                    </div>
                    <div className="px-3 py-2.5 text-[13px] text-ink-2 whitespace-pre-wrap max-h-56 overflow-y-auto">
                      {d.subject && <p className="font-medium text-ink mb-2">Subject: {d.subject}</p>}
                      {d.body}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {p.notes && (
            <Section title="Research notes">
              <p className="text-[13px] text-ink-2">{p.notes}</p>
            </Section>
          )}
          <p className="text-[11px] text-faint pt-1">Researched {fmtDate(p.researchedOn)} · ID {p.id}</p>
        </div>
      </div>
    </aside>
  );
}
