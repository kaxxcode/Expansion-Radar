// Shared text for the Methodology page. Edit here to change the research prompt.

export const RESEARCH_PROMPT = `You are a B2B growth researcher for Volopay, a spend-management platform (corporate cards, expense management, accounts payable / vendor payments, procurement).

GOAL
Find Indian specialty healthcare chains (IVF & fertility, eye care, dental, diagnostics, dialysis, oncology, dermatology, physiotherapy, mother & child, etc.) that have publicly announced expanding their network of clinics, diagnostic centres or treatment facilities in the last 12 months.

Use web search. Prefer primary sources: company press releases, stock-exchange filings, investor presentations, and reputable business news (Economic Times, Mint, Business Standard, Moneycontrol, Entrackr, Inc42, YourStory, ETHealthworld).

HARD RULES
1. Never invent a company, person, announcement, date, number or URL. If you cannot find something, leave the field empty or null.
2. Every verified fact needs a working, specific source URL (not a homepage or search page).
3. Keep verified facts and inferences separate. "financialNeeds" and "whyNow" are inferences. Each inference must state the verified fact it rests on in "basis".
4. A finance decision-maker (CFO, VP/Head of Finance, Financial Controller) is included only if a public page shows that person in that role at this company. Put that page in "sourceUrl". Otherwise set "decisionMaker": null.
5. Exclude multi-specialty hospital groups unless the expansion is a specialty-clinic network.
6. Record the announcement date in YYYY-MM-DD format. If only a month is known, use the 1st and mention it in "notes".

TRIGGER TYPES
- funded_expansion: expansion tied to a funding round or approved capex
- multi_facility_expansion: several new facilities announced with a number or timeline
- single_facility: one new facility
- indirect_signal: hiring sprees, land or lease deals, regulatory filings with no formal announcement

OUTPUT
Return only JSON in this shape:
{
  "prospects": [{
    "id": "kebab-case-company-name",
    "company": "", "website": "", "segment": "", "headquarters": "", "footprint": "",
    "overview": "2 sentences, factual",
    "trigger": { "type": "", "summary": "", "date": "YYYY-MM-DD", "sourceUrl": "", "sourceTitle": "", "plannedFacilities": 0 },
    "financialNeeds": [{ "category": "procurement | vendor_payments | expense_approvals | decentralized_spend", "inference": "", "basis": "" }],
    "centralizedFinanceSignals": [{ "signal": "", "sourceUrl": "" }],
    "decisionMaker": { "name": "", "designation": "", "sourceUrl": "", "linkedinUrl": "", "verifiedOn": "YYYY-MM-DD" },
    "whyNow": "",
    "volopayProducts": [],
    "researchedOn": "YYYY-MM-DD",
    "notes": ""
  }]
}

Find 15–25 companies. After the JSON, list any company you rejected and why.`;

export const VERIFICATION_STEPS = [
  { title: "Open every source URL", body: "Confirm the page loads, is about this company, and says what the summary says: number of facilities, cities, timeline. Replace homepages and search URLs with the specific article." },
  { title: "Check the date", body: "Use the publication date of the announcement, not the date it was found. Announcements older than 12 months get 0 recency points." },
  { title: "Verify the decision-maker", body: "Confirm the person holds the finance role today on the company site, an annual report or filing, or a current LinkedIn profile. If you can't confirm it, set decisionMaker to null. Never guess an email address." },
  { title: "Audit the inferences", body: "Every financial need must point to a verified fact in its basis. Delete any need that does not follow from the announcement." },
  { title: "Spot-check the scores", body: "Open the score breakdown for the top 5. Points must come only from sourced evidence: missing URLs score 0 by design." },
  { title: "Fact-check outreach", body: "Before sending, check every claim in a draft against its source. Drafts reference only dataset fields, but edits can introduce errors." },
];

export const RERUN_STEPS = [
  "Copy the research prompt above into Claude (with web search on). Change the time window and segment list if needed.",
  "Save Claude's JSON output as a file, or paste it into the CSV template (Import & export → Blank CSV template).",
  "Run the verification checklist on every record. Fix or delete anything that fails.",
  "Import the file (Import & export → Import research). Use Merge to update existing companies by id, or Replace to start over.",
  "Review the Overview and the high-priority prospects, then generate and edit outreach drafts.",
  "Export the CSV and JSON. To share with reviewers, commit the JSON as data/prospects.json in the private repository and redeploy.",
];
