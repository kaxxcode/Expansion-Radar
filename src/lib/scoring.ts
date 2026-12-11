// Explainable qualification score (0–100).
// Rule: missing or unsourced evidence earns zero points. Every criterion
// returns the points awarded plus a human-readable reason.

import type { NeedCategory, Prospect, TriggerType } from "./types";

export interface CriterionResult {
  key: string;
  label: string;
  points: number;
  max: number;
  reason: string;
}

export interface ScoreResult {
  total: number;
  criteria: CriterionResult[];
  priority: Priority;
}

export type Priority = "high" | "medium" | "low";
export type Verification = "verified" | "partial" | "unverified";

export const isUrl = (s?: string | null) => !!s && /^https?:\/\/\S+\.\S+/.test(s.trim());

export const TRIGGER_POINTS: Record<TriggerType, number> = {
  funded_expansion: 30,
  multi_facility_expansion: 24,
  single_facility: 15,
  indirect_signal: 8,
};

export const TRIGGER_LABELS: Record<TriggerType, string> = {
  funded_expansion: "Funded expansion",
  multi_facility_expansion: "Multi-facility expansion",
  single_facility: "Single facility",
  indirect_signal: "Indirect signal",
};

export const NEED_POINTS: Record<NeedCategory, number> = {
  procurement: 7,
  vendor_payments: 6,
  expense_approvals: 6,
  decentralized_spend: 6,
};

export const NEED_LABELS: Record<NeedCategory, string> = {
  procurement: "Procurement",
  vendor_payments: "Vendor payments",
  expense_approvals: "Expense approvals",
  decentralized_spend: "Decentralized spend",
};

export const NEED_PRODUCT: Record<NeedCategory, string> = {
  procurement: "Procurement & purchase orders",
  vendor_payments: "Accounts payable & vendor payments",
  expense_approvals: "Expense management & approval workflows",
  decentralized_spend: "Corporate cards with budget controls",
};

const DAY = 86_400_000;

export function daysSince(iso: string | undefined, today = new Date()): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return Math.floor((today.getTime() - t) / DAY);
}

function triggerStrength(p: Prospect): CriterionResult {
  const base = { key: "trigger", label: "Expansion trigger strength", max: 30 };
  const t = p.trigger;
  if (!t || !t.summary?.trim()) return { ...base, points: 0, reason: "No expansion announcement recorded." };
  if (!isUrl(t.sourceUrl)) return { ...base, points: 0, reason: "Announcement has no source URL — not counted." };
  const points = TRIGGER_POINTS[t.type] ?? 0;
  const count = t.plannedFacilities ? ` (${t.plannedFacilities} planned facilities)` : "";
  return { ...base, points, reason: `${TRIGGER_LABELS[t.type] ?? "Unknown type"}${count}, sourced.` };
}

function recency(p: Prospect, today: Date): CriterionResult {
  const base = { key: "recency", label: "Trigger recency", max: 20 };
  if (!isUrl(p.trigger?.sourceUrl)) return { ...base, points: 0, reason: "Unsourced trigger — recency not counted." };
  const d = daysSince(p.trigger?.date, today);
  if (d === null) return { ...base, points: 0, reason: "No valid announcement date." };
  if (d < 0) return { ...base, points: 0, reason: "Announcement date is in the future — check the data." };
  if (d <= 90) return { ...base, points: 20, reason: `Announced ${d} days ago (≤ 90 days).` };
  if (d <= 180) return { ...base, points: 14, reason: `Announced ${d} days ago (≤ 180 days).` };
  if (d <= 365) return { ...base, points: 8, reason: `Announced ${d} days ago (≤ 12 months).` };
  return { ...base, points: 0, reason: `Announced ${d} days ago — older than 12 months.` };
}

function productRelevance(p: Prospect): CriterionResult {
  const base = { key: "product", label: "Volopay product relevance", max: 25 };
  const valid = (p.financialNeeds ?? []).filter((n) => n.inference?.trim() && n.basis?.trim() && NEED_POINTS[n.category]);
  const cats = Array.from(new Set(valid.map((n) => n.category)));
  if (cats.length === 0) return { ...base, points: 0, reason: "No financial need tied to a verified fact." };
  const points = cats.reduce((s, c) => s + NEED_POINTS[c], 0);
  return { ...base, points, reason: `Needs with a stated basis: ${cats.map((c) => NEED_LABELS[c]).join(", ")}.` };
}

function centralizedFinance(p: Prospect): CriterionResult {
  const base = { key: "central", label: "Centralized financial operations", max: 15 };
  const sourced = (p.centralizedFinanceSignals ?? []).filter((s) => s.signal?.trim() && isUrl(s.sourceUrl));
  if (sourced.length === 0) return { ...base, points: 0, reason: "No sourced evidence of central finance." };
  if (sourced.length === 1) return { ...base, points: 8, reason: "1 sourced signal (2+ needed for full points)." };
  return { ...base, points: 15, reason: `${sourced.length} sourced signals.` };
}

function decisionMaker(p: Prospect): CriterionResult {
  const base = { key: "dm", label: "Decision-maker verification", max: 10 };
  const dm = p.decisionMaker;
  if (!dm || !dm.name?.trim() || !dm.designation?.trim()) return { ...base, points: 0, reason: "No finance decision-maker identified." };
  if (!isUrl(dm.sourceUrl)) return { ...base, points: 0, reason: "Decision-maker has no source URL — not counted." };
  return { ...base, points: 10, reason: `${dm.designation} verified via source.` };
}

export function priorityFor(total: number): Priority {
  if (total >= 75) return "high";
  if (total >= 50) return "medium";
  return "low";
}

export function scoreProspect(p: Prospect, today = new Date()): ScoreResult {
  const criteria = [triggerStrength(p), recency(p, today), productRelevance(p), centralizedFinance(p), decisionMaker(p)];
  const total = criteria.reduce((s, c) => s + c.points, 0);
  return { total, criteria, priority: priorityFor(total) };
}

/** A "verified buying signal" = an expansion trigger with a source URL and a valid date. */
export function hasVerifiedSignal(p: Prospect): boolean {
  return !!p.trigger?.summary?.trim() && isUrl(p.trigger.sourceUrl) && daysSince(p.trigger.date) !== null;
}

export function verificationFor(p: Prospect): Verification {
  const trig = hasVerifiedSignal(p);
  const dm = !!p.decisionMaker && isUrl(p.decisionMaker.sourceUrl);
  if (trig && dm) return "verified";
  if (trig || dm) return "partial";
  return "unverified";
}
