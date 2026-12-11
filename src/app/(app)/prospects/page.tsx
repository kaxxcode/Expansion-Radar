"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useScored, useStore } from "@/lib/store";
import { TRIGGER_LABELS, verificationFor, type Verification } from "@/lib/scoring";
import { prospectsToCsv } from "@/lib/csv";
import { Button, cx, downloadFile, EmptyState, fmtDate, Kbd, PageHeader, PriorityBadge, ScoreBar, Select, VerificationBadge } from "@/components/ui";
import { IconChevronDown, IconChevronUp, IconDownload, IconSearch, IconX } from "@/components/icons";
import LoadDemoButton from "@/components/LoadDemoButton";

type SortKey = "company" | "segment" | "trigger" | "date" | "dm" | "score" | "verification";
const V_RANK: Record<Verification, number> = { verified: 2, partial: 1, unverified: 0 };

export default function ProspectsPage() {
  const { dataset, select, selectedId, setOrder } = useStore();
  const scored = useScored();
  const [q, setQ] = useState("");
  const [segment, setSegment] = useState("");
  const [priority, setPriority] = useState("");
  const [verif, setVerif] = useState("");
  const [trigger, setTrigger] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "score", dir: -1 });
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const segments = useMemo(() => Array.from(new Set(dataset.prospects.map((p) => p.segment))).sort(), [dataset.prospects]);

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const filtered = scored
      .map((r) => ({ ...r, v: verificationFor(r.p) }))
      .filter(({ p, s, v }) => {
        if (segment && p.segment !== segment) return false;
        if (priority && s.priority !== priority) return false;
        if (verif && v !== verif) return false;
        if (trigger && p.trigger.type !== trigger) return false;
        if (!ql) return true;
        return [p.company, p.segment, p.trigger.summary, p.decisionMaker?.name, p.decisionMaker?.designation, p.headquarters]
          .some((x) => x?.toLowerCase().includes(ql));
      });
    const val = (r: (typeof filtered)[number]): string | number => {
      switch (sort.key) {
        case "company": return r.p.company.toLowerCase();
        case "segment": return r.p.segment.toLowerCase();
        case "trigger": return r.p.trigger.summary.toLowerCase();
        case "date": return r.p.trigger.date || "";
        case "dm": return r.p.decisionMaker?.name.toLowerCase() ?? "~";
        case "verification": return V_RANK[r.v];
        default: return r.s.total;
      }
    };
    return filtered.sort((a, b) => {
      const x = val(a), y = val(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir || b.s.total - a.s.total;
    });
  }, [scored, q, segment, priority, verif, trigger, sort]);

  useEffect(() => setOrder(rows.map((r) => r.p.id)), [rows, setOrder]);
  useEffect(() => {
    if (selectedId) document.querySelector(`[data-row="${selectedId}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  const filtersOn = !!(q || segment || priority || verif || trigger);
  const clear = () => { setQ(""); setSegment(""); setPriority(""); setVerif(""); setTrigger(""); };

  const th = (k: SortKey, children: React.ReactNode, className?: string) => (
    <th key={k} className={cx("font-medium text-left px-3 h-8 select-none", className)} aria-sort={sort.key === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button
        className={cx("inline-flex items-center gap-1 hover:text-ink", sort.key === k && "text-ink")}
        onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : k === "score" || k === "date" || k === "verification" ? -1 : 1 }))}
      >
        {children}
        {sort.key === k && (sort.dir === 1 ? <IconChevronUp className="size-3" /> : <IconChevronDown className="size-3" />)}
      </button>
    </th>
  );

  return (
    <>
      <PageHeader
        title="Prospects"
        description="Click a row for evidence, score breakdown and outreach."
        actions={dataset.prospects.length > 0 && (
          <Button size="sm" onClick={() => downloadFile(`expansion-radar-${filtersOn ? "filtered" : "all"}-${new Date().toISOString().slice(0, 10)}.csv`, prospectsToCsv(rows.map((r) => r.p)), "text/csv")}>
            <IconDownload className="size-3.5" />Export {filtersOn ? `${rows.length} filtered` : "CSV"}
          </Button>
        )}
      />

      {dataset.prospects.length === 0 ? (
        <EmptyState
          title="No prospects to show"
          body="Import a researched dataset (JSON or CSV), or load fictional demo data to try the workflow."
          actions={<><Link href="/data"><Button variant="primary">Import dataset</Button></Link><LoadDemoButton /></>}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 px-6 py-2.5 border-b border-line">
            <div className="relative">
              <IconSearch className="size-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-faint" />
              <input
                ref={searchRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && (setQ(""), e.currentTarget.blur())}
                placeholder="Search company, trigger, person…"
                className="h-7 w-64 rounded-md border border-line pl-7 pr-7 text-xs outline-none focus:border-accent-line focus:ring-2 focus:ring-accent-soft placeholder:text-faint"
              />
              <span className="absolute right-1.5 top-1/2 -translate-y-1/2">{!q && <Kbd>/</Kbd>}</span>
            </div>
            <Select label="Segment" value={segment} onChange={setSegment} options={[{ value: "", label: "All segments" }, ...segments.map((s) => ({ value: s, label: s }))]} />
            <Select label="Priority" value={priority} onChange={setPriority} options={[{ value: "", label: "Any priority" }, { value: "high", label: "High (75+)" }, { value: "medium", label: "Medium (50–74)" }, { value: "low", label: "Low (<50)" }]} />
            <Select label="Verification" value={verif} onChange={setVerif} options={[{ value: "", label: "Any status" }, { value: "verified", label: "Verified" }, { value: "partial", label: "Partial" }, { value: "unverified", label: "Unverified" }]} />
            <Select label="Trigger type" value={trigger} onChange={setTrigger} options={[{ value: "", label: "Any trigger" }, ...Object.entries(TRIGGER_LABELS).map(([value, label]) => ({ value, label }))]} />
            {filtersOn && <Button variant="ghost" size="sm" onClick={clear}><IconX className="size-3" />Clear</Button>}
            <span className="ml-auto text-xs text-muted tabular">{rows.length} of {dataset.prospects.length}</span>
          </div>

          <div className="flex-1 overflow-auto">
            <table className="w-full table-fixed text-[13px] border-collapse min-w-[1180px]">
              <thead className="sticky top-0 bg-white z-10 text-xs text-muted whitespace-nowrap shadow-[0_1px_0_var(--color-line)]">
                <tr>
                  {th("company", "Company", "pl-6 w-[190px]")}
                  {th("segment", "Segment", "w-[130px]")}
                  {th("trigger", "Expansion trigger")}
                  {th("date", "Trigger date", "w-[110px]")}
                  {th("dm", "Finance decision-maker", "w-[170px]")}
                  <th className="font-medium text-left px-3 w-[130px]">Designation</th>
                  {th("score", "Score", "w-[110px]")}
                  {th("verification", "Status", "pr-6 w-[110px]")}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ p, s, v }) => (
                  <tr
                    key={p.id}
                    data-row={p.id}
                    onClick={() => select(p.id)}
                    onKeyDown={(e) => e.key === "Enter" && select(p.id)}
                    tabIndex={0}
                    className={cx(
                      "h-[52px] border-b border-line cursor-pointer outline-none",
                      selectedId === p.id ? "bg-accent-soft/70" : "hover:bg-subtle/70 focus-visible:bg-subtle",
                    )}
                  >
                    <td className="pl-6 pr-3">
                      <div className="font-medium truncate">{p.company}</div>
                    </td>
                    <td className="px-3 text-ink-2 truncate">{p.segment}</td>
                    <td className="px-3">
                      <div className="min-w-0">
                        <div className="truncate text-ink-2" title={p.trigger.summary}>{p.trigger.summary || "—"}</div>
                        <div className="text-[11px] text-faint truncate">{TRIGGER_LABELS[p.trigger.type]}{p.trigger.plannedFacilities ? ` · ${p.trigger.plannedFacilities} facilities` : ""}</div>
                      </div>
                    </td>
                    <td className="px-3 text-ink-2 tabular whitespace-nowrap">{fmtDate(p.trigger.date)}</td>
                    <td className="px-3 truncate">{p.decisionMaker?.name ?? <span className="text-faint">Not identified</span>}</td>
                    <td className="px-3 text-ink-2 truncate">{p.decisionMaker?.designation ?? <span className="text-faint">—</span>}</td>
                    <td className="px-3">
                      <div className="flex items-center gap-2">
                        <span className="tabular font-medium w-6">{s.total}</span>
                        <ScoreBar value={s.total} />
                        <span className="sr-only">{s.priority} priority</span>
                      </div>
                    </td>
                    <td className="pr-6 pl-3"><VerificationBadge v={v} /></td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan={8} className="text-center py-16 text-muted text-xs">No prospects match these filters. <button className="text-accent hover:underline" onClick={clear}>Clear filters</button></td></tr>
                )}
              </tbody>
            </table>
            <div className="px-6 py-3 text-[11px] text-faint flex gap-4">
              <span className="inline-flex items-center gap-1.5"><PriorityBadge priority="high" /> ≥ 75</span>
              <span className="inline-flex items-center gap-1.5"><PriorityBadge priority="medium" /> 50–74</span>
              <span className="inline-flex items-center gap-1.5"><PriorityBadge priority="low" /> &lt; 50</span>
            </div>
          </div>
        </>
      )}
    </>
  );
}
