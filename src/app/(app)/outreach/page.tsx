"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useScored, useStore } from "@/lib/store";
import { defaultDraftSet, draftText, generateDraft, KIND_LABELS, LINKEDIN_LIMIT, newDraft, TARGETS } from "@/lib/outreach";
import { isUrl } from "@/lib/scoring";
import { toCsv } from "@/lib/csv";
import type { Channel, DraftKind, OutreachDraft } from "@/lib/types";
import { Badge, Button, CopyButton, cx, downloadFile, EmptyState, fmtDate, PageHeader, Select, useToast } from "@/components/ui";
import { IconDownload, IconExternal, IconPlus, IconRefresh, IconTrash } from "@/components/icons";
import LoadDemoButton from "@/components/LoadDemoButton";

const KINDS: DraftKind[] = ["first_touch", "follow_up", "objection"];

export default function OutreachPage() {
  const { dataset, upsertDraft, deleteDraft, byId, select } = useStore();
  const scored = useScored();
  const toast = useToast();
  const [activeId, setActiveId] = useState<string | null>(null);

  const ranked = useMemo(() => [...scored].sort((a, b) => b.s.total - a.s.total).map((r) => r.p), [scored]);
  const drafts = dataset.outreach;

  useEffect(() => {
    const fromHash = window.location.hash.slice(1);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read deep link once on mount
    if (fromHash) setActiveId(fromHash);
  }, []);

  const active = drafts.find((d) => d.id === activeId) ?? drafts[0];
  const prospect = active ? byId(active.prospectId) : undefined;

  if (dataset.prospects.length === 0) {
    return (
      <>
        <PageHeader title="Outreach" />
        <EmptyState title="No prospects yet" body="Outreach drafts are written for researched prospects. Import a dataset first." actions={<><Link href="/data"><Button variant="primary">Import dataset</Button></Link><LoadDemoButton /></>} />
      </>
    );
  }

  const create = (kind: DraftKind = "first_touch", channel: Channel = "email") => {
    const withoutDraft = ranked.find((p) => !drafts.some((d) => d.prospectId === p.id)) ?? ranked[0];
    const d = newDraft(kind === "first_touch" ? withoutDraft : (prospect ?? ranked[0]), kind, channel);
    upsertDraft(d);
    setActiveId(d.id);
  };

  const update = (patch: Partial<OutreachDraft>) => active && upsertDraft({ ...active, ...patch });

  const exportCsv = () => {
    const rows = drafts.map((d) => [byId(d.prospectId)?.company, byId(d.prospectId)?.decisionMaker?.name, KIND_LABELS[d.kind], d.channel, d.status, d.subject, d.body]);
    downloadFile(`outreach-drafts-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(["company", "recipient", "type", "channel", "status", "subject", "body"], rows), "text/csv");
  };

  const count = (k: DraftKind) => drafts.filter((d) => d.kind === k).length;
  const overLimit = active?.channel === "linkedin" && active.kind === "first_touch" && active.body.length > LINKEDIN_LIMIT;

  return (
    <>
      <PageHeader
        title="Outreach"
        description="Drafts only — copy and send from your own inbox or LinkedIn."
        actions={
          <>
            {drafts.length > 0 && <Button size="sm" onClick={exportCsv}><IconDownload className="size-3.5" />Export drafts</Button>}
            <Button size="sm" variant="primary" onClick={() => create()}><IconPlus className="size-3.5" />New draft</Button>
          </>
        }
      />

      <div className="flex-1 flex min-h-0">
        {/* Draft list */}
        <div className="w-[320px] shrink-0 border-r border-line flex flex-col min-h-0">
          <div className="grid grid-cols-3 border-b border-line text-center">
            {KINDS.map((k) => {
              const done = count(k) >= TARGETS[k];
              return (
                <div key={k} className="py-2.5 border-r border-line last:border-r-0">
                  <div className={cx("text-sm font-semibold tabular", done ? "text-ok" : "text-ink")}>{count(k)}<span className="text-faint font-normal">/{TARGETS[k]}</span></div>
                  <div className="text-[10px] text-muted">{KIND_LABELS[k]}</div>
                </div>
              );
            })}
          </div>
          <div className="flex-1 overflow-y-auto">
            {drafts.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-xs text-muted">No drafts yet. Generate the recommended set: 5 first-touch messages (email and LinkedIn) for the top-scored prospects, one day-5 follow-up and one objection response.</p>
                <Button className="mt-3" variant="primary" size="sm" onClick={() => { const set = defaultDraftSet(ranked); set.forEach(upsertDraft); setActiveId(set[0]?.id ?? null); toast(`${set.length} drafts created`); }}>Generate recommended set</Button>
              </div>
            ) : (
              KINDS.map((k) => {
                const list = drafts.filter((d) => d.kind === k);
                if (!list.length) return null;
                return (
                  <div key={k}>
                    <div className="px-4 pt-3 pb-1 text-[11px] font-medium text-faint">{KIND_LABELS[k]}</div>
                    {list.map((d) => {
                      const p = byId(d.prospectId);
                      return (
                        <button
                          key={d.id}
                          onClick={() => { setActiveId(d.id); history.replaceState(null, "", `#${d.id}`); }}
                          className={cx("w-full text-left px-4 py-2.5 border-l-2", active?.id === d.id ? "bg-accent-soft/60 border-accent" : "border-transparent hover:bg-subtle/70")}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] font-medium truncate">{p?.company ?? "Unknown prospect"}</span>
                            <span className="ml-auto shrink-0 flex gap-1">
                              <Badge>{d.channel === "email" ? "Email" : "LinkedIn"}</Badge>
                              {d.status === "ready" && <Badge tone="ok">Ready</Badge>}
                            </span>
                          </div>
                          <p className="text-xs text-muted truncate mt-0.5">{d.subject || d.body.split("\n")[0]}</p>
                        </button>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>
          <div className="border-t border-line p-3 flex gap-1.5">
            <Button size="sm" className="flex-1 justify-center" onClick={() => create("follow_up", "email")}><IconPlus className="size-3" />Follow-up</Button>
            <Button size="sm" className="flex-1 justify-center" onClick={() => create("objection", "email")}><IconPlus className="size-3" />Objection</Button>
          </div>
        </div>

        {/* Editor */}
        <div className="flex-1 min-w-0 overflow-y-auto">
          {!active ? (
            <EmptyState title="Select or create a draft" body="Drafts are generated from verified fields in the dataset and stay editable. Nothing is sent from this tool." />
          ) : (
            <div className="max-w-[760px] mx-auto px-8 py-6">
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  label="Prospect"
                  value={active.prospectId}
                  onChange={(v) => update({ prospectId: v })}
                  options={ranked.map((p) => ({ value: p.id, label: p.company }))}
                />
                <Select label="Type" value={active.kind} onChange={(v) => update({ kind: v as DraftKind })} options={KINDS.map((k) => ({ value: k, label: KIND_LABELS[k] }))} />
                <div className="inline-flex rounded-md border border-line p-0.5 bg-subtle">
                  {(["email", "linkedin"] as Channel[]).map((c) => (
                    <button key={c} onClick={() => update({ channel: c })} className={cx("h-6 px-2.5 rounded text-xs font-medium", active.channel === c ? "bg-white shadow-sm text-ink" : "text-muted hover:text-ink")}>
                      {c === "email" ? "Email" : "LinkedIn"}
                    </button>
                  ))}
                </div>
                <label className="ml-auto inline-flex items-center gap-2 text-xs text-ink-2 cursor-pointer select-none">
                  <input type="checkbox" className="accent-[var(--color-accent)]" checked={active.status === "ready"} onChange={(e) => update({ status: e.target.checked ? "ready" : "draft" })} />
                  Ready to send
                </label>
              </div>

              <div className="mt-4 rounded-lg border border-line overflow-hidden focus-within:border-accent-line focus-within:ring-2 focus-within:ring-accent-soft">
                {prospect?.decisionMaker && (
                  <div className="px-4 h-9 flex items-center gap-2 border-b border-line text-xs">
                    <span className="text-muted w-14">To</span>
                    <span className="font-medium">{prospect.decisionMaker.name}</span>
                    <span className="text-muted">· {prospect.decisionMaker.designation}, {prospect.company}</span>
                  </div>
                )}
                {active.channel === "email" && (
                  <div className="px-4 h-10 flex items-center gap-2 border-b border-line">
                    <span className="text-xs text-muted w-14">Subject</span>
                    <input value={active.subject ?? ""} onChange={(e) => update({ subject: e.target.value })} className="flex-1 outline-none text-[13px] font-medium" placeholder="Subject line" />
                  </div>
                )}
                <textarea
                  value={active.body}
                  onChange={(e) => update({ body: e.target.value })}
                  rows={active.channel === "linkedin" && active.kind === "first_touch" ? 7 : 16}
                  className="w-full px-4 py-3 outline-none text-[13px] leading-relaxed resize-y block"
                />
                <div className="px-4 h-9 flex items-center gap-3 border-t border-line bg-subtle/50 text-[11px] text-muted">
                  <span className={cx("tabular", overLimit && "text-bad font-medium")}>
                    {active.body.length} chars{active.channel === "linkedin" && active.kind === "first_touch" && ` / ${LINKEDIN_LIMIT} connection-note limit`}
                  </span>
                  <span className="tabular">{active.body.trim().split(/\s+/).filter(Boolean).length} words</span>
                  <span className="ml-auto">Saved locally · {fmtDate(active.updatedAt)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-3">
                <CopyButton text={draftText(active)} label={active.channel === "email" ? "Copy subject + body" : "Copy message"} size="md" variant="primary" />
                {active.channel === "email" && <CopyButton text={active.body} label="Copy body" size="md" />}
                <Button
                  onClick={() => {
                    if (!prospect) return;
                    if (!confirm("Replace this draft with a fresh template? Your edits will be lost.")) return;
                    update(generateDraft(prospect, active.kind, active.channel));
                  }}
                >
                  <IconRefresh className="size-3.5" />Regenerate from template
                </Button>
                <Button variant="danger" className="ml-auto" onClick={() => { if (confirm("Delete this draft?")) { deleteDraft(active.id); setActiveId(null); } }}>
                  <IconTrash className="size-3.5" />Delete
                </Button>
              </div>

              {prospect && (
                <div className="mt-6 rounded-lg border border-line p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted">Personalization facts</h3>
                    <Link href="/prospects" onClick={() => select(prospect.id)} className="text-xs text-accent hover:underline">Open prospect</Link>
                  </div>
                  <dl className="grid grid-cols-[110px_1fr] gap-y-1.5 mt-2 text-xs">
                    <dt className="text-muted">Trigger</dt><dd className="text-ink-2">{prospect.trigger.summary}</dd>
                    <dt className="text-muted">Announced</dt><dd>{fmtDate(prospect.trigger.date)}</dd>
                    <dt className="text-muted">Source</dt>
                    <dd>{isUrl(prospect.trigger.sourceUrl) ? <a className="text-accent inline-flex items-center gap-1 hover:underline break-all" href={prospect.trigger.sourceUrl} target="_blank" rel="noreferrer noopener">{prospect.trigger.sourceUrl}<IconExternal className="size-3" /></a> : <span className="text-bad">No source. Do not reference this trigger in outreach.</span>}</dd>
                    <dt className="text-muted">Why now</dt><dd className="text-ink-2">{prospect.whyNow || "—"}</dd>
                  </dl>
                  {!prospect.decisionMaker && <p className="mt-3 text-xs text-warn">No verified finance decision-maker. Find and verify one before sending.</p>}
                </div>
              )}
              <p className="text-[11px] text-faint mt-4">Messages are never sent from Expansion Radar. Check every fact against its source before you send.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
