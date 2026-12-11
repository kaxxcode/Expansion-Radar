// Turns an uploaded JSON or CSV file into clean, typed records.
// Invalid rows are skipped and reported — never silently "fixed" with invented data.

import type { Channel, DraftKind, OutreachDraft, Prospect, TriggerType } from "./types";
import { TRIGGER_POINTS } from "./scoring";
import { csvToProspects } from "./csv";
import { NEED_POINTS } from "./scoring";

export interface ImportResult {
  prospects: Prospect[];
  outreach: OutreachDraft[];
  warnings: string[];
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const arr = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "prospect";

export function normalizeProspect(raw: Record<string, unknown>, warnings: string[], row: number): Prospect | null {
  const company = str(raw.company);
  if (!company) {
    warnings.push(`Row ${row}: skipped — missing company name.`);
    return null;
  }
  const t = (raw.trigger ?? {}) as Record<string, unknown>;
  let type = str(t.type) as TriggerType;
  if (!(type in TRIGGER_POINTS)) {
    if (type) warnings.push(`${company}: unknown trigger_type "${type}" — treated as indirect_signal.`);
    type = "indirect_signal";
  }
  const planned = Number(t.plannedFacilities);
  const dmRaw = raw.decisionMaker as Record<string, unknown> | null | undefined;
  const prospect: Prospect = {
    id: str(raw.id) || slugify(company),
    company,
    website: str(raw.website) || undefined,
    segment: str(raw.segment) || "Unspecified",
    headquarters: str(raw.headquarters) || undefined,
    overview: str(raw.overview),
    footprint: str(raw.footprint) || undefined,
    trigger: {
      type,
      summary: str(t.summary),
      date: str(t.date),
      sourceUrl: str(t.sourceUrl),
      sourceTitle: str(t.sourceTitle) || undefined,
      plannedFacilities: Number.isFinite(planned) && planned > 0 ? planned : undefined,
    },
    financialNeeds: arr(raw.financialNeeds)
      .map((n) => ({ category: str(n.category) as Prospect["financialNeeds"][number]["category"], inference: str(n.inference), basis: str(n.basis) }))
      .filter((n) => n.category in NEED_POINTS && n.inference),
    centralizedFinanceSignals: arr(raw.centralizedFinanceSignals)
      .map((s) => ({ signal: str(s.signal), sourceUrl: str(s.sourceUrl) }))
      .filter((s) => s.signal),
    decisionMaker:
      dmRaw && str(dmRaw.name)
        ? {
            name: str(dmRaw.name),
            designation: str(dmRaw.designation),
            sourceUrl: str(dmRaw.sourceUrl),
            linkedinUrl: str(dmRaw.linkedinUrl) || undefined,
            verifiedOn: str(dmRaw.verifiedOn) || undefined,
          }
        : null,
    whyNow: str(raw.whyNow),
    volopayProducts: Array.isArray(raw.volopayProducts) ? raw.volopayProducts.map(str).filter(Boolean) : [],
    researchedOn: str(raw.researchedOn) || undefined,
    notes: str(raw.notes) || undefined,
  };
  if (!prospect.trigger.sourceUrl) warnings.push(`${company}: no trigger source URL — scores 0 for trigger and recency.`);
  if (!prospect.decisionMaker) warnings.push(`${company}: no finance decision-maker — scores 0 for verification.`);
  return prospect;
}

export function normalizeDraft(raw: Record<string, unknown>): OutreachDraft | null {
  const body = str(raw.body);
  const prospectId = str(raw.prospectId);
  if (!body || !prospectId) return null;
  const kind = (["first_touch", "follow_up", "objection"].includes(str(raw.kind)) ? str(raw.kind) : "first_touch") as DraftKind;
  const channel = (str(raw.channel) === "linkedin" ? "linkedin" : "email") as Channel;
  return {
    id: str(raw.id) || `d-${Math.random().toString(36).slice(2, 9)}`,
    prospectId, kind, channel, body,
    subject: str(raw.subject) || undefined,
    status: str(raw.status) === "ready" ? "ready" : "draft",
    updatedAt: str(raw.updatedAt) || new Date().toISOString(),
  };
}

function dedupeIds(prospects: Prospect[], warnings: string[]): Prospect[] {
  const seen = new Set<string>();
  return prospects.map((p) => {
    let id = p.id;
    let n = 2;
    while (seen.has(id)) id = `${p.id}-${n++}`;
    if (id !== p.id) warnings.push(`${p.company}: duplicate id "${p.id}" renamed to "${id}".`);
    seen.add(id);
    return { ...p, id };
  });
}

export function parseImport(fileName: string, text: string): ImportResult {
  const warnings: string[] = [];
  let rawProspects: unknown[] = [];
  let rawOutreach: unknown[] = [];

  if (fileName.toLowerCase().endsWith(".csv")) {
    rawProspects = csvToProspects(text);
  } else {
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch (e) {
      return { prospects: [], outreach: [], warnings: [`Invalid JSON: ${(e as Error).message}`] };
    }
    if (Array.isArray(data)) rawProspects = data;
    else if (data && typeof data === "object") {
      const d = data as Record<string, unknown>;
      rawProspects = Array.isArray(d.prospects) ? d.prospects : [];
      rawOutreach = Array.isArray(d.outreach) ? d.outreach : [];
    }
  }

  const prospects = dedupeIds(
    arr(rawProspects).map((r, i) => normalizeProspect(r, warnings, i + 1)).filter((p): p is Prospect => !!p),
    warnings,
  );
  const ids = new Set(prospects.map((p) => p.id));
  const outreach = arr(rawOutreach)
    .map(normalizeDraft)
    .filter((d): d is OutreachDraft => !!d && ids.has(d.prospectId));
  if (rawOutreach.length > outreach.length) warnings.push(`${rawOutreach.length - outreach.length} outreach draft(s) skipped (empty or unknown prospectId).`);
  if (prospects.length === 0 && warnings.length === 0) warnings.push("No prospects found in file.");
  return { prospects, outreach, warnings };
}
