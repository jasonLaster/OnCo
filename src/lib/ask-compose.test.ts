import { describe, expect, it } from "vitest";
import { answerText, recordFromEntity } from "./ask";
import { composeTemplated, type AskEntityRecord } from "./ask-compose";
import { approvalStanding, approvalText, regulatoryCautions, type ApprovalRow } from "./approval-standing";
import type { Intent } from "./ask-intent";

/**
 * An approval row is history: Ask must never print a withdrawn, expired or refused use as a current approval
 * (audit 07, S1). The row wording below is the corpus's own, copied from Edition 79; the ids are not real records, so
 * no row of the regional table answers for them.
 */
const drug = (over: Partial<AskEntityRecord["entity"]>): AskEntityRecord => ({
  entity: { id: "fixture-drug", kind: "drug", name: "Fixturinib", tldr: "A fixture medicine.", summary: "A fixture medicine used in tests.", status: "approved", ...over } as AskEntityRecord["entity"],
  route: "/products/fixture-drug/",
  neighbours: {},
});
const ask = (intent: Intent, r: AskEntityRecord, secondary: AskEntityRecord[] = [], question = "What is fixturinib used for?") => answerText(composeTemplated({
  question, intent, primary: r, secondary, related: [], retrieved: [], alternates: [], lookup: () => undefined, primaryStrong: true, resolvedNotes: [],
}));

const MOBOCERTINIB: ApprovalRow = { region: "US", year: 2021, indication: "EGFR exon 20 insertion NSCLC after platinum", note: "Withdrawn 2023-24" };
const LURBINECTEDIN: ApprovalRow[] = [
  { region: "US", year: 2020, indication: "Metastatic SCLC after platinum chemotherapy (accelerated)", note: "No longer an approved use: the US label effective 30 September 2026 records this accelerated approval indication as removed in September 2026" },
  { region: "US", year: 2025, indication: "First-line maintenance with atezolizumab in ES-SCLC (full approval)" },
];
const COPANLISIB: ApprovalRow = { region: "US", year: 2017, indication: "Relapsed follicular lymphoma after ≥2 therapies", note: "Accelerated approval; Bayer asked for withdrawal in December 2023 and the FDA withdrew approval on 18 March 2024" };
const UMBRALISIB: ApprovalRow = { region: "US", year: 2021, indication: "Relapsed or refractory marginal zone lymphoma after at least one anti-CD20-based regimen", note: "Accelerated approval, 5 February 2021, on response rate; withdrawn 2022" };
const PRALSETINIB: ApprovalRow[] = [
  { region: "US", year: 2020, indication: "RET-fusion metastatic NSCLC (full approval 2023)" },
  { region: "England (NICE)", year: 2022, indication: "RET fusion-positive advanced non-small-cell lung cancer in patients who have not had a RET inhibitor: not recommended", note: "TA812, published 3 August 2022, does not recommend pralsetinib within its marketing authorisation, so it is not routinely funded in England." },
];

describe("what an approval row says today", () => {
  const standing = (row: Partial<ApprovalRow>, status = "approved") => approvalStanding({ region: "US", year: 2020, indication: "Myeloma", ...row }, { status });

  it("reads withdrawn uses as ended, from the note or from the indication", () => {
    for (const row of [MOBOCERTINIB, LURBINECTEDIN[0], COPANLISIB, UMBRALISIB]) expect(approvalStanding(row, {}), row.note).toBe("ended");
    for (const indication of [
      "Withdrawn in 2026: KRAS G12C mCRC with adagrasib",
      "BRCA-mutated advanced ovarian cancer after at least two chemotherapies; this treatment indication was withdrawn",
      "Relapsed myeloma ≥4 lines (accelerated; withdrawn 6 February 2023)",
      "Advanced squamous NSCLC with gemcitabine and cisplatin (authorisation expired 18 February 2021, not renewed)",
    ]) expect(standing({ indication }), indication).toBe("ended");
  });

  it("does not call a whole row ended when only part of it was withdrawn", () => {
    expect(standing({ indication: "Urothelial carcinoma after platinum (accelerated, 18 May 2016; withdrawn 13 April 2021); NSCLC after platinum (18 October 2016)" })).toBe("changed");
    expect(standing({ indication: "Relapsed CLL with rituximab; relapsed FL and SLL (accelerated, withdrawn 2022)" })).toBe("changed");
  });

  it("reads a NICE refusal as a refusal and a NICE recommendation as something other than a licence", () => {
    expect(approvalStanding(PRALSETINIB[1], {})).toBe("not-recommended");
    expect(standing({ region: "England (NICE)", note: "TA850, published 14 December 2022, does not recommend amivantamab." })).toBe("not-recommended");
    // An older appraisal cited after this one does not turn a recommendation into a refusal.
    expect(standing({ region: "England (NICE)", note: "TA184, published 25 November 2009. The same guidance does not recommend intravenous topotecan." })).toBe("recommended");
  });

  it("leaves a standing licence alone when the words are about something else", () => {
    expect(standing({ indication: "CML with T315I; not licensed for newly diagnosed Ph+ ALL (application withdrawn 11 August 2023)" })).toBe("current");
    expect(standing({ indication: "Bladder cancer, carcinoma in situ no longer required (expanded indication)" })).toBe("current");
    expect(standing({ indication: "Anal canal cancer that cannot be removed by surgery" })).toBe("current");
  });

  it("does not present a withdrawn product's other approvals as current", () => {
    expect(standing({}, "withdrawn")).toBe("unconfirmed");
  });

  it("prints the note without bare links", () => {
    expect(approvalText({ region: "US", year: 2026, indication: "X", note: "Accelerated approval. https://www.fda.gov/x" })).toBe("X (US 2026: Accelerated approval)");
    expect(approvalText({ region: "US", year: 2026, indication: "X", note: "https://www.fda.gov/x" })).toBe("X (US 2026)");
  });
});

describe("Ask never states a withdrawn or refused use as a current approval", () => {
  const INTENTS: Intent[] = ["treatments", "approval", "define"];

  it("mobocertinib, copanlisib and umbralisib: every template that prints the approval prints its end", () => {
    for (const row of [MOBOCERTINIB, COPANLISIB, UMBRALISIB]) for (const intent of INTENTS) {
      const text = ask(intent, drug({ status: "withdrawn", approvals: [row] }));
      expect(text, intent).toContain(row.indication);
      expect(text, intent).toMatch(/withdrawn|withdrew/i);
      expect(text, intent).not.toMatch(/is approved for|not yet approved/);
    }
  });

  it("lurbinectedin: the standing use is current, the removed one is not", () => {
    const text = ask("treatments", drug({ approvals: LURBINECTEDIN }));
    expect(text).toContain("Fixturinib is approved for: First-line maintenance with atezolizumab in ES-SCLC (full approval) (US 2025).");
    expect(text).toMatch(/Past approvals of Fixturinib[^.]*: Metastatic SCLC after platinum chemotherapy \(accelerated\) \(US 2020: No longer an approved use/);
    const defined = ask("define", drug({ approvals: LURBINECTEDIN }));
    expect(defined).toMatch(/First approved in US in 2020 for Metastatic SCLC after platinum chemotherapy \(accelerated\)\. That approval has since ended\./);
    expect(defined).toContain("Fixturinib is approved for: First-line maintenance with atezolizumab in ES-SCLC (full approval) (US 2025).");
  });

  it("pralsetinib: a NICE refusal is stated as one, never listed with the approvals", () => {
    for (const intent of ["treatments", "approval"] as const) {
      const text = ask(intent, drug({ approvals: PRALSETINIB }));
      expect(text).toContain("Fixturinib is approved for: RET-fusion metastatic NSCLC (full approval 2023) (US 2020).");
      expect(text).toMatch(/Appraisals that did not recommend Fixturinib: .*TA812/);
    }
    const refusedOnly = ask("define", drug({ approvals: [PRALSETINIB[1]] }));
    expect(refusedOnly).not.toMatch(/First approved/);
  });

  it("states a withdrawal that only the regulatory events record", () => {
    const text = ask("treatments", drug({
      approvals: [{ region: "EU", year: 2021, indication: "Breast cancer" }],
      regulatoryEvents: [
        { date: "2024-11-22", type: "withdrawal", region: "US", indication: "Metastatic urothelial cancer", note: "Withdrawn: the indication came off the label." },
        { date: "2023-12", type: "crl", region: "US", note: "Complete response letter for full approval" },
      ],
    }));
    expect(text).toMatch(/Withdrawals and refusals recorded for Fixturinib: Withdrawal, US 2024-11-22: Metastatic urothelial cancer.*; Complete response letter \(not approved\), US 2023-12/);
  });

  it("keeps the approval sentence when only its note quotes a survival figure", () => {
    const text = ask("treatments", drug({ approvals: [{ region: "US", year: 2024, indication: "Gastric cancer", note: "Regular approval. Overall survival HR 0.70 in the pivotal trial." }] }));
    expect(text).toContain("Fixturinib is approved for: Gastric cancer (US 2024: Regular approval).");
  });

  it("carries the end of an approval into comparisons and into the retrieval passages", () => {
    const gone = drug({ status: "withdrawn", approvals: [MOBOCERTINIB] }), stands = drug({ id: "other-drug", name: "Otherinib", approvals: [LURBINECTEDIN[1]] });
    const text = ask("compare", gone, [stands], "Compare fixturinib and otherinib");
    expect(text).toMatch(/Approvals of Fixturinib: none recorded as current\. Past approvals of Fixturinib.*Withdrawn 2023-24/);
    expect(text).toMatch(/Approvals of Otherinib: 1 recorded, first 2025/);
    const passages = recordFromEntity(gone.entity, gone.route).passages.filter((p) => p.field === "approvals");
    expect(passages.map((p) => p.text)).toEqual(["Past approvals of Fixturinib, since withdrawn, expired or replaced: EGFR exon 20 insertion NSCLC after platinum (US 2021: Withdrawn 2023-24)."]);
  });

  it("lists regulatory cautions newest first, label changes only when asked", () => {
    const regulatoryEvents = [
      { date: "2022-12-08", type: "label-change", region: "US", note: "Maintenance restricted to gBRCA" },
      { date: "2024-03-26", type: "withdrawal", region: "US", note: "FDA withdrew the later-line indication" },
      { date: "2025-01-01", type: "approval", region: "US", note: "Approved" },
    ];
    expect(regulatoryCautions({ regulatoryEvents })).toEqual(["Withdrawal, US 2024-03-26: FDA withdrew the later-line indication"]);
    expect(regulatoryCautions({ regulatoryEvents }, { labelChanges: true })).toHaveLength(2);
  });
});
