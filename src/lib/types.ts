// Core data model. Everything the UI shows is derived from these shapes.
// Verified facts carry a sourceUrl. Inferences (financial pain) never do —
// they carry a `basis` that points back to a verified fact instead.

export type TriggerType =
  | "funded_expansion" // expansion announced with capital raised / capex committed
  | "multi_facility_expansion" // several new facilities announced with a count or timeline
  | "single_facility" // one new facility announced
  | "indirect_signal"; // hiring, land acquisition, regulatory filing, etc.

export type NeedCategory =
  | "procurement"
  | "vendor_payments"
  | "expense_approvals"
  | "decentralized_spend";

export interface ExpansionTrigger {
  type: TriggerType;
  summary: string; // what was announced, in plain words
  date: string; // ISO date of the announcement (YYYY-MM-DD)
  sourceUrl: string; // public URL of the announcement
  sourceTitle?: string; // publication / page title
  plannedFacilities?: number;
}

export interface FinancialNeed {
  category: NeedCategory;
  inference: string; // the inferred financial requirement (NOT a verified fact)
  basis: string; // which verified fact this inference rests on
}

export interface FinanceSignal {
  signal: string; // e.g. "Group CFO oversees finance across 30+ centres"
  sourceUrl: string;
}

export interface DecisionMaker {
  name: string;
  designation: string;
  sourceUrl: string; // where the person + role were verified
  linkedinUrl?: string;
  verifiedOn?: string; // ISO date the role was last checked
}

export interface Prospect {
  id: string;
  company: string;
  website?: string;
  segment: string;
  headquarters?: string;
  overview: string;
  footprint?: string;
  trigger: ExpansionTrigger;
  financialNeeds: FinancialNeed[];
  centralizedFinanceSignals: FinanceSignal[];
  decisionMaker: DecisionMaker | null;
  whyNow: string;
  volopayProducts: string[];
  researchedOn?: string;
  notes?: string;
}

export type DraftKind = "first_touch" | "follow_up" | "objection";
export type Channel = "email" | "linkedin";
export type DraftStatus = "draft" | "ready";

export interface OutreachDraft {
  id: string;
  prospectId: string;
  kind: DraftKind;
  channel: Channel;
  subject?: string;
  body: string;
  status: DraftStatus;
  updatedAt: string;
}

export interface DatasetMeta {
  label: string;
  isDemo: boolean;
  importedAt?: string;
  source?: string; // "bundled", "file: prospects.csv", ...
}

export interface Dataset {
  meta: DatasetMeta;
  prospects: Prospect[];
  outreach: OutreachDraft[];
}
