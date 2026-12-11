"use client";

import { useRef, useState } from "react";
import { bundledDataset, useStore } from "@/lib/store";
import { parseImport, type ImportResult } from "@/lib/importer";
import { CSV_COLUMNS, prospectsToCsv, toCsv } from "@/lib/csv";
import { Badge, Button, cx, downloadFile, PageHeader, useToast } from "@/components/ui";
import { IconDownload, IconUpload } from "@/components/icons";
import LoadDemoButton from "@/components/LoadDemoButton";

export default function DataPage() {
  const { dataset, setDataset } = useStore();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [pending, setPending] = useState<{ name: string; result: ImportResult } | null>(null);
  const [label, setLabel] = useState("");

  const readFile = async (file: File) => {
    if (!/\.(json|csv)$/i.test(file.name)) { toast("Only .json or .csv files"); return; }
    const text = await file.text();
    setPending({ name: file.name, result: parseImport(file.name, text) });
    setLabel(`Research · ${new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" })}`);
  };

  const apply = (mode: "replace" | "merge") => {
    if (!pending) return;
    const { prospects, outreach } = pending.result;
    const meta = { label: label || "Research dataset", isDemo: false, importedAt: new Date().toISOString(), source: `file: ${pending.name}` };
    if (mode === "replace" || dataset.meta.isDemo) {
      setDataset({ meta, prospects, outreach });
    } else {
      const incoming = new Map(prospects.map((p) => [p.id, p]));
      const merged = [...dataset.prospects.map((p) => incoming.get(p.id) ?? p), ...prospects.filter((p) => !dataset.prospects.some((x) => x.id === p.id))];
      const ids = new Set(dataset.outreach.map((d) => d.id));
      setDataset({ meta, prospects: merged, outreach: [...dataset.outreach, ...outreach.filter((d) => !ids.has(d.id))] });
    }
    toast(`${prospects.length} prospects imported`);
    setPending(null);
  };

  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageHeader title="Import & export" description="Reuse the tool every month: import new research, export results." />
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[880px] mx-auto p-6 space-y-6">
          <Card title="Current dataset">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
              <Field k="Label" v={<span className="inline-flex items-center gap-2">{dataset.meta.label || "—"}{dataset.meta.isDemo && <Badge tone="warn">Fictional</Badge>}</span>} />
              <Field k="Prospects" v={dataset.prospects.length} />
              <Field k="Outreach drafts" v={dataset.outreach.length} />
              <Field k="Source" v={dataset.meta.source ?? "—"} />
              {dataset.meta.importedAt && <Field k="Imported" v={new Date(dataset.meta.importedAt).toLocaleString("en-IN")} />}
            </div>
            <p className="text-[11px] text-muted mt-3">Data is stored in this browser&apos;s localStorage. It is not uploaded anywhere. Other reviewers see the bundled file in <code className="font-mono">data/prospects.json</code>.</p>
          </Card>

          <Card title="Import research">
            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) readFile(f); }}
              onClick={() => inputRef.current?.click()}
              className={cx("rounded-lg border border-dashed px-6 py-8 text-center cursor-pointer transition-colors", drag ? "border-accent bg-accent-soft" : "border-line-strong hover:bg-subtle/60")}
            >
              <IconUpload className="size-5 mx-auto text-muted" />
              <p className="text-[13px] font-medium mt-2">Drop a .json or .csv file, or click to browse</p>
              <p className="text-xs text-muted mt-1">JSON: <code className="font-mono">{"{ prospects: [...], outreach: [...] }"}</code> or an array of prospects. CSV: use the template below.</p>
              <input ref={inputRef} type="file" accept=".json,.csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) readFile(f); e.target.value = ""; }} />
            </div>

            {pending && (
              <div className="mt-4 rounded-lg border border-line">
                <div className="px-4 h-10 flex items-center gap-2 border-b border-line text-xs">
                  <span className="font-medium">{pending.name}</span>
                  <span className="text-muted">· {pending.result.prospects.length} prospects · {pending.result.outreach.length} drafts</span>
                  {pending.result.warnings.length > 0 && <Badge tone="warn">{pending.result.warnings.length} warnings</Badge>}
                </div>
                {pending.result.warnings.length > 0 && (
                  <ul className="px-4 py-3 max-h-40 overflow-y-auto text-xs text-warn space-y-1 border-b border-line bg-warn-soft/40">
                    {pending.result.warnings.map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                )}
                {pending.result.prospects.length > 0 && (
                  <ul className="px-4 py-3 text-xs text-ink-2 max-h-40 overflow-y-auto columns-2">
                    {pending.result.prospects.map((p) => <li key={p.id} className="truncate">{p.company} <span className="text-faint">· {p.segment}</span></li>)}
                  </ul>
                )}
                <div className="px-4 py-3 flex flex-wrap items-center gap-2 border-t border-line">
                  <label className="text-xs text-muted">Dataset label</label>
                  <input value={label} onChange={(e) => setLabel(e.target.value)} className="h-7 rounded-md border border-line px-2 text-xs w-56 outline-none focus:border-accent-line" />
                  <div className="ml-auto flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setPending(null)}>Cancel</Button>
                    {!dataset.meta.isDemo && dataset.prospects.length > 0 && <Button size="sm" disabled={!pending.result.prospects.length} onClick={() => apply("merge")}>Merge (update by id)</Button>}
                    <Button size="sm" variant="primary" disabled={!pending.result.prospects.length} onClick={() => apply("replace")}>Replace dataset</Button>
                  </div>
                </div>
              </div>
            )}
          </Card>

          <Card title="Export">
            <div className="grid sm:grid-cols-2 gap-3">
              <ExportRow title="Prospects (CSV)" body="All fields plus computed score, priority, verification and points per criterion." disabled={!dataset.prospects.length}
                onClick={() => downloadFile(`expansion-radar-${stamp}.csv`, prospectsToCsv(dataset.prospects), "text/csv")} />
              <ExportRow title="Full dataset (JSON)" body="Prospects and outreach drafts. Re-importable, and can be committed as data/prospects.json." disabled={!dataset.prospects.length}
                onClick={() => downloadFile(`expansion-radar-${stamp}.json`, JSON.stringify({ meta: { label: dataset.meta.label }, prospects: dataset.prospects, outreach: dataset.outreach }, null, 2), "application/json")} />
              <ExportRow title="Blank CSV template" body="Column headers for next month's research sheet."
                onClick={() => downloadFile("expansion-radar-template.csv", toCsv(CSV_COLUMNS, []), "text/csv")} />
            </div>
          </Card>

          <Card title="Reset">
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => { if (confirm("Replace browser data with the bundled data/prospects.json? Local edits will be lost.")) { setDataset(bundledDataset()); toast("Bundled dataset loaded"); } }}>Load bundled dataset</Button>
              <LoadDemoButton />
              <Button variant="danger" onClick={() => { if (confirm("Clear all data stored in this browser?")) { setDataset({ meta: { label: "", isDemo: false }, prospects: [], outreach: [] }); toast("Browser data cleared"); } }}>Clear browser data</Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-line">
      <h2 className="h-10 flex items-center px-4 border-b border-line text-xs font-semibold text-ink-2">{title}</h2>
      <div className="p-4">{children}</div>
    </section>
  );
}

const Field = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div><div className="text-[11px] text-muted">{k}</div><div className="font-medium text-ink">{v}</div></div>
);

function ExportRow({ title, body, onClick, disabled }: { title: string; body: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className="text-left rounded-md border border-line p-3 hover:bg-subtle/60 hover:border-line-strong disabled:opacity-50 disabled:pointer-events-none flex gap-3">
      <IconDownload className="size-4 text-muted mt-0.5 shrink-0" />
      <span><span className="block text-[13px] font-medium">{title}</span><span className="block text-xs text-muted mt-0.5">{body}</span></span>
    </button>
  );
}
