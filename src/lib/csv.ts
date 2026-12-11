// Minimal RFC-4180 CSV parser/serializer plus the flat column layout used
// for importing and exporting prospects. Nested fields are flattened into
// explicit columns so the sheet is editable by hand in Excel / Google Sheets.

import type { FinanceSignal, FinancialNeed, NeedCategory, Prospect, TriggerType } from "./types";
import { scoreProspect, verificationFor } from "./scoring";

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQuotes) {
      if (c === '"' && s[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

const esc = (v: unknown) => {
  const s = v === undefined || v === null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(header: string[], rows: (string | number | undefined)[][]): string {
  return [header, ...rows].map((r) => r.map(esc).join(",")).join("\n");
}

const NEEDS: NeedCategory[] = ["procurement", "vendor_payments", "expense_approvals", "decentralized_spend"];
const SIGNAL_SLOTS = 3;

export const CSV_COLUMNS = [
  "id", "company", "website", "segment", "headquarters", "overview", "footprint",
  "trigger_type", "trigger_summary", "trigger_date", "trigger_source_url", "trigger_source_title", "planned_facilities",
  ...NEEDS.flatMap((n) => [`need_${n}`, `need_${n}_basis`]),
  ...Array.from({ length: SIGNAL_SLOTS }, (_, i) => [`finance_signal_${i + 1}`, `finance_signal_${i + 1}_url`]).flat(),
  "dm_name", "dm_designation", "dm_source_url", "dm_linkedin_url", "dm_verified_on",
  "why_now", "volopay_products", "researched_on", "notes",
];

const COMPUTED_COLUMNS = ["score", "priority", "verification", "pts_trigger", "pts_recency", "pts_product", "pts_central", "pts_dm"];

export function prospectsToCsv(prospects: Prospect[]): string {
  const rows = prospects.map((p) => {
    const need = (c: NeedCategory) => p.financialNeeds.find((n) => n.category === c);
    const sig = (i: number) => p.centralizedFinanceSignals[i];
    const s = scoreProspect(p);
    const flat: Record<string, string | number | undefined> = {
      id: p.id, company: p.company, website: p.website, segment: p.segment, headquarters: p.headquarters,
      overview: p.overview, footprint: p.footprint,
      trigger_type: p.trigger.type, trigger_summary: p.trigger.summary, trigger_date: p.trigger.date,
      trigger_source_url: p.trigger.sourceUrl, trigger_source_title: p.trigger.sourceTitle,
      planned_facilities: p.trigger.plannedFacilities,
      dm_name: p.decisionMaker?.name, dm_designation: p.decisionMaker?.designation,
      dm_source_url: p.decisionMaker?.sourceUrl, dm_linkedin_url: p.decisionMaker?.linkedinUrl,
      dm_verified_on: p.decisionMaker?.verifiedOn,
      why_now: p.whyNow, volopay_products: p.volopayProducts.join(" | "),
      researched_on: p.researchedOn, notes: p.notes,
      score: s.total, priority: s.priority, verification: verificationFor(p),
    };
    NEEDS.forEach((c) => { flat[`need_${c}`] = need(c)?.inference; flat[`need_${c}_basis`] = need(c)?.basis; });
    for (let i = 0; i < SIGNAL_SLOTS; i++) {
      flat[`finance_signal_${i + 1}`] = sig(i)?.signal;
      flat[`finance_signal_${i + 1}_url`] = sig(i)?.sourceUrl;
    }
    s.criteria.forEach((c) => (flat[`pts_${c.key}`] = c.points));
    return [...CSV_COLUMNS, ...COMPUTED_COLUMNS].map((k) => flat[k]);
  });
  return toCsv([...CSV_COLUMNS, ...COMPUTED_COLUMNS], rows);
}

export function csvToProspects(text: string): unknown[] {
  const [header, ...rows] = parseCsv(text);
  if (!header) return [];
  const keys = header.map((h) => h.trim().toLowerCase());
  return rows.map((r) => {
    const get = (k: string) => (r[keys.indexOf(k)] ?? "").trim();
    const financialNeeds: FinancialNeed[] = NEEDS.filter((c) => get(`need_${c}`)).map((c) => ({
      category: c, inference: get(`need_${c}`), basis: get(`need_${c}_basis`),
    }));
    const centralizedFinanceSignals: FinanceSignal[] = [];
    for (let i = 1; i <= 10; i++) {
      if (get(`finance_signal_${i}`)) centralizedFinanceSignals.push({ signal: get(`finance_signal_${i}`), sourceUrl: get(`finance_signal_${i}_url`) });
    }
    const planned = Number(get("planned_facilities"));
    return {
      id: get("id"), company: get("company"), website: get("website") || undefined, segment: get("segment"),
      headquarters: get("headquarters") || undefined, overview: get("overview"), footprint: get("footprint") || undefined,
      trigger: {
        type: (get("trigger_type") || "indirect_signal") as TriggerType, summary: get("trigger_summary"),
        date: get("trigger_date"), sourceUrl: get("trigger_source_url"), sourceTitle: get("trigger_source_title") || undefined,
        plannedFacilities: Number.isFinite(planned) && planned > 0 ? planned : undefined,
      },
      financialNeeds,
      centralizedFinanceSignals,
      decisionMaker: get("dm_name")
        ? { name: get("dm_name"), designation: get("dm_designation"), sourceUrl: get("dm_source_url"),
            linkedinUrl: get("dm_linkedin_url") || undefined, verifiedOn: get("dm_verified_on") || undefined }
        : null,
      whyNow: get("why_now"),
      volopayProducts: get("volopay_products").split("|").map((s) => s.trim()).filter(Boolean),
      researchedOn: get("researched_on") || undefined, notes: get("notes") || undefined,
    };
  });
}
