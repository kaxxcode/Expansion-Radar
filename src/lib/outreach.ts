// Template-based draft generation. Drafts only reference fields from the
// dataset (verified announcement, segment, decision-maker) — nothing invented.
// Nothing is ever sent from this tool: drafts are copied by hand.

import type { Channel, DraftKind, OutreachDraft, Prospect } from "./types";
import { NEED_PRODUCT } from "./scoring";

export const KIND_LABELS: Record<DraftKind, string> = {
  first_touch: "First touch",
  follow_up: "Day-5 follow-up",
  objection: "Objection handling",
};

/** Targets for the assignment: 5 first-touch, 1 follow-up, 1 objection response. */
export const TARGETS: Record<DraftKind, number> = { first_touch: 5, follow_up: 1, objection: 1 };

export const LINKEDIN_LIMIT = 300; // LinkedIn connection-note character limit

const firstName = (p: Prospect) => p.decisionMaker?.name.split(/\s+/)[0] ?? "there";

const monthYear = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
};

const facilityWord = (p: Prospect) => {
  const s = p.segment.toLowerCase();
  if (s.includes("diagnos") || s.includes("lab")) return "centre";
  if (s.includes("hospital")) return "facility";
  return "clinic";
};

const productLine = (p: Prospect) => {
  const fromNeeds = p.financialNeeds.map((n) => NEED_PRODUCT[n.category].split(" ")[0].toLowerCase());
  const items = (p.volopayProducts.length ? p.volopayProducts : fromNeeds).slice(0, 3).map((x) => x.toLowerCase());
  if (items.length === 0) return "cards, approvals and vendor payments";
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
};

// "Raised a round" -> "raised a round" when it follows a colon mid-sentence (keeps acronyms like "IVF").
const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

const shortTrigger = (p: Prospect) =>
  p.trigger.plannedFacilities
    ? `plan to add ${p.trigger.plannedFacilities} ${facilityWord(p)}s`
    : "expansion announcement";

export function generateDraft(p: Prospect, kind: DraftKind, channel: Channel): Pick<OutreachDraft, "subject" | "body"> {
  const name = firstName(p);
  const fw = facilityWord(p);
  const when = monthYear(p.trigger.date);
  const source = p.trigger.sourceTitle ? ` (${p.trigger.sourceTitle}${when ? `, ${when}` : ""})` : when ? ` (${when})` : "";

  if (kind === "first_touch" && channel === "linkedin") {
    return {
      body:
        `Hi ${name}, congratulations on ${p.company}'s ${shortTrigger(p)}. ` +
        `New ${fw}s bring vendor onboarding and local spend well before go-live. ` +
        `I help finance teams at multi-location healthcare chains keep that controlled with Volopay. Would be glad to connect.`,
    };
  }
  if (kind === "first_touch") {
    return {
      subject: `${p.company}: spend controls before the new ${fw}s open`,
      body: [
        `Hi ${name},`,
        `I read about ${p.company}'s expansion${source}: ${lowerFirst(p.trigger.summary.replace(/\.$/, ""))}.`,
        `Before a new ${fw} sees its first patient, finance usually has to handle fit-out purchases, equipment vendors and local operating spend across sites, often approved over email and reconciled later.`,
        `Volopay brings ${productLine(p)} into one platform, so ${fw} teams can spend within set budgets while finance keeps one view across every location.`,
        `Would a 20-minute walkthrough of how multi-location teams set this up be useful before your next launch?`,
        `Best,\n[Your name]\nVolopay`,
      ].join("\n\n"),
    };
  }
  if (kind === "follow_up") {
    const body = [
      `Hi ${name},`,
      `Following up on my note about ${p.company}'s new ${fw}s.`,
      `One pattern we see with expanding chains: each new site adds vendors and approvers faster than the finance process scales. Setting budgets, approval rules and vendor payment workflows before launch tends to be much easier than fixing them afterwards.`,
      `I can share a one-page pre-launch spend checklist. Should I send it over?`,
      `Best,\n[Your name]`,
    ].join("\n\n");
    return channel === "email" ? { subject: `Re: ${p.company}: spend controls before the new ${fw}s open`, body } : { body };
  }
  // objection: "We already manage this in our accounting system / ERP."
  return {
    subject: channel === "email" ? `Re: ${p.company} and Volopay` : undefined,
    body: [
      `Hi ${name},`,
      `That makes sense. Volopay isn't meant to replace your accounting system. It sits before it: purchase requests, approvals, cards and vendor payments get captured with receipts and coding at the time of spend, and then sync to your books.`,
      `For a chain adding new ${fw}s, that usually means fewer email approvals and less month-end chasing across locations, without changing your ledger.`,
      `If useful, I can show how this would map to one new ${fw}'s pre-launch spend in 20 minutes.`,
      `Best,\n[Your name]`,
    ].join("\n\n"),
  };
}

export function newDraft(p: Prospect, kind: DraftKind, channel: Channel): OutreachDraft {
  return {
    id: `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    prospectId: p.id,
    kind,
    channel,
    ...generateDraft(p, kind, channel),
    status: "draft",
    updatedAt: new Date().toISOString(),
  };
}

/** Default set: 5 first-touch (alternating email / LinkedIn), 1 follow-up, 1 objection response. */
export function defaultDraftSet(top: Prospect[]): OutreachDraft[] {
  const five = top.slice(0, 5);
  const drafts = five.map((p, i) => newDraft(p, "first_touch", i % 2 === 0 ? "email" : "linkedin"));
  if (five[0]) {
    drafts.push(newDraft(five[0], "follow_up", "email"));
    drafts.push(newDraft(five[0], "objection", "email"));
  }
  return drafts;
}

export const draftText = (d: Pick<OutreachDraft, "subject" | "body">) =>
  d.subject ? `Subject: ${d.subject}\n\n${d.body}` : d.body;
