import { describe, expect, it } from "vitest";
import demo from "../data/demo.json";
import { scoreProspect, verificationFor, hasVerifiedSignal } from "../src/lib/scoring";
import { csvToProspects, parseCsv, prospectsToCsv } from "../src/lib/csv";
import { parseImport } from "../src/lib/importer";
import { defaultDraftSet, generateDraft, LINKEDIN_LIMIT } from "../src/lib/outreach";
import type { Prospect } from "../src/lib/types";

const TODAY = new Date("2026-12-11");
const { prospects } = parseImport("demo.json", JSON.stringify(demo));
const byId = (id: string) => prospects.find((p) => p.id === id)!;

const full: Prospect = {
  id: "x", company: "X", segment: "Dental", overview: "",
  trigger: { type: "funded_expansion", summary: "Opening 10 clinics", date: "2026-11-01", sourceUrl: "https://example.com/a" },
  financialNeeds: [
    { category: "procurement", inference: "a", basis: "b" },
    { category: "vendor_payments", inference: "a", basis: "b" },
    { category: "expense_approvals", inference: "a", basis: "b" },
    { category: "decentralized_spend", inference: "a", basis: "b" },
  ],
  centralizedFinanceSignals: [{ signal: "s1", sourceUrl: "https://example.com/1" }, { signal: "s2", sourceUrl: "https://example.com/2" }],
  decisionMaker: { name: "A B", designation: "CFO", sourceUrl: "https://example.com/dm" },
  whyNow: "", volopayProducts: [],
};

describe("scoring", () => {
  it("gives 100 when every criterion has sourced evidence", () => {
    const s = scoreProspect(full, TODAY);
    expect(s.total).toBe(100);
    expect(s.priority).toBe("high");
  });

  it("criteria maxima add up to 100", () => {
    expect(scoreProspect(full, TODAY).criteria.reduce((a, c) => a + c.max, 0)).toBe(100);
  });

  it("awards zero for missing evidence", () => {
    const empty: Prospect = {
      ...full,
      trigger: { ...full.trigger, sourceUrl: "" },
      financialNeeds: [{ category: "procurement", inference: "a", basis: "" }],
      centralizedFinanceSignals: [{ signal: "s", sourceUrl: "" }],
      decisionMaker: { name: "A", designation: "CFO", sourceUrl: "" },
    };
    const s = scoreProspect(empty, TODAY);
    expect(s.total).toBe(0);
    s.criteria.forEach((c) => expect(c.points).toBe(0));
    expect(verificationFor(empty)).toBe("unverified");
  });

  it("decays recency and rejects future dates", () => {
    const at = (date: string) => scoreProspect({ ...full, trigger: { ...full.trigger, date } }, TODAY).criteria[1].points;
    expect(at("2026-11-01")).toBe(20);
    expect(at("2026-07-01")).toBe(14);
    expect(at("2026-02-01")).toBe(8);
    expect(at("2025-01-01")).toBe(0);
    expect(at("2027-01-01")).toBe(0);
    expect(at("not a date")).toBe(0);
  });

  it("scores the demo records as expected", () => {
    expect(scoreProspect(byId("demo-fertility-network"), TODAY).total).toBe(100);
    expect(scoreProspect(byId("demo-skin-clinics"), TODAY).total).toBe(0);
    expect(scoreProspect(byId("demo-dental-clinics"), TODAY).criteria.find((c) => c.key === "dm")!.points).toBe(0);
    expect(hasVerifiedSignal(byId("demo-skin-clinics"))).toBe(false);
  });
});

describe("csv", () => {
  it("parses quotes, commas and newlines", () => {
    expect(parseCsv('a,b\n"x, ""y""","line1\nline2"\n')).toEqual([["a", "b"], ['x, "y"', "line1\nline2"]]);
  });

  it("round-trips prospects through export and import", () => {
    const csv = prospectsToCsv(prospects);
    const back = parseImport("x.csv", csv);
    expect(back.prospects).toHaveLength(prospects.length);
    back.prospects.forEach((p, i) => {
      const norm = (x: Prospect) => ({ ...x, financialNeeds: [...x.financialNeeds].sort((a, b) => a.category.localeCompare(b.category)) });
      expect(norm(p)).toEqual(norm(prospects[i]));
      expect(scoreProspect(p, TODAY).total).toBe(scoreProspect(prospects[i], TODAY).total);
    });
    expect(csvToProspects("")).toEqual([]);
  });
});

describe("import", () => {
  it("skips rows without a company and reports warnings", () => {
    const r = parseImport("a.json", JSON.stringify([{ company: "" }, { company: "Acme Eye", trigger: { type: "bogus" } }]));
    expect(r.prospects).toHaveLength(1);
    expect(r.prospects[0].id).toBe("acme-eye");
    expect(r.prospects[0].trigger.type).toBe("indirect_signal");
    expect(r.warnings.some((w) => w.includes("missing company"))).toBe(true);
  });

  it("dedupes ids and drops drafts for unknown prospects", () => {
    const r = parseImport("a.json", JSON.stringify({
      prospects: [{ id: "a", company: "A" }, { id: "a", company: "A2" }],
      outreach: [{ prospectId: "a", body: "hi" }, { prospectId: "zzz", body: "hi" }],
    }));
    expect(r.prospects.map((p) => p.id)).toEqual(["a", "a-2"]);
    expect(r.outreach).toHaveLength(1);
  });

  it("reports invalid JSON", () => {
    expect(parseImport("a.json", "{nope").warnings[0]).toMatch(/Invalid JSON/);
  });
});

describe("outreach", () => {
  it("builds 5 first-touch (email + LinkedIn), 1 follow-up, 1 objection", () => {
    const set = defaultDraftSet(prospects);
    expect(set.filter((d) => d.kind === "first_touch")).toHaveLength(5);
    expect(new Set(set.filter((d) => d.kind === "first_touch").map((d) => d.channel))).toEqual(new Set(["email", "linkedin"]));
    expect(set.filter((d) => d.kind === "follow_up")).toHaveLength(1);
    expect(set.filter((d) => d.kind === "objection")).toHaveLength(1);
  });

  it("keeps LinkedIn notes within the connection limit and uses only dataset facts", () => {
    prospects.forEach((p) => {
      expect(generateDraft(p, "first_touch", "linkedin").body.length).toBeLessThanOrEqual(LINKEDIN_LIMIT);
      const email = generateDraft(p, "first_touch", "email");
      expect(email.body).toContain(p.company);
      if (p.decisionMaker) expect(email.body).toContain(p.decisionMaker.name.split(" ")[0]);
      else expect(email.body).toContain("Hi there");
    });
  });
});

describe("data/mock-prospects.csv", () => {
  it("imports cleanly with the app's columns and covers every score band", async () => {
    const fs = await import("node:fs");
    const { CSV_COLUMNS } = await import("../src/lib/csv");
    const text = fs.readFileSync("data/mock-prospects.csv", "utf8");
    expect(parseCsv(text)[0]).toEqual(CSV_COLUMNS);
    const r = parseImport("mock-prospects.csv", text);
    expect(r.prospects).toHaveLength(20);
    r.prospects.forEach((p) => {
      expect(p.company.startsWith("Mock ")).toBe(true);
      [p.website, p.trigger.sourceUrl, p.decisionMaker?.sourceUrl].filter(Boolean).forEach((u) => expect(u).toMatch(/^https:\/\/example\.com\//));
    });
    const scored = r.prospects.map((p) => ({ id: p.id, s: scoreProspect(p, TODAY), v: verificationFor(p) }));
    for (const k of ["high", "medium", "low"]) expect(scored.some((x) => x.s.priority === k)).toBe(true);
    for (const k of ["verified", "partial", "unverified"]) expect(scored.some((x) => x.v === k)).toBe(true);
  });
});
