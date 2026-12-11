import { describe, expect, it } from "vitest";
import { graph } from "./graph";
import { PaperResultSchema, numericText, unsourcedNumbers, type PaperResult } from "./paper-result";
import { PaperSchema } from "./schema";
import { paperResults } from "../data/paper-results";

const all = Object.entries(paperResults).flatMap(([pmid, results]) => results.map(r => ({ pmid, r })));
const pick = <K extends PaperResult["kind"]>(pmid: string, kind: K) =>
  paperResults[pmid].find((r): r is Extract<PaperResult, { kind: K }> => r.kind === kind)!;

describe("publication results", () => {
  it("preserves each reviewed result in the graph", () => {
    const papers = graph().kind("paper");
    for (const [pmid, results] of Object.entries(paperResults)) {
      expect(papers.find(p => (p.pmid ?? p.pubmedIndex?.pmid) === pmid)?.reportedResults, pmid).toEqual(results);
    }
  });

  it("finds every recorded number in the sentence it was read from", () => {
    const missing = all.flatMap(({ pmid, r }) => unsourcedNumbers(r).map(n => `${pmid} ${r.kind}: ${n}`));
    expect(missing).toEqual([]);
  });

  it("rejects impossible counts, count fields on estimates and repeated group labels", () => {
    const pcr = pick("32966830", "observed-proportion");
    expect(PaperResultSchema.safeParse({ ...pcr, groups: [{ group: "Arm", numerator: 3, denominator: 2 }] }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...pcr, groups: [pcr.groups[0], pcr.groups[0]] }).success).toBe(false);
    const estimate = pick("32053137", "model-estimated-proportion");
    expect(PaperResultSchema.safeParse({
      ...estimate, groups: [{ ...estimate.groups[0], numerator: 3, denominator: 5 }],
    }).success).toBe(false);
  });

  it("requires an interval or a test before a ratio can be read", () => {
    const bare = { ...pick("41062831", "relative-effect"), confidenceInterval: undefined };
    expect(PaperResultSchema.safeParse(bare).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...bare, hypothesisTest: { pValue: 0.01 } }).success).toBe(true);
  });

  it("keeps the two co-primary significance decisions distinct", () => {
    const decisions = paperResults["32966830"].map(r => {
      const test = r.kind === "observed-proportion" ? r.hypothesisTest : undefined;
      return test?.prespecifiedAlpha === undefined || test.pValue === undefined ? undefined : test.pValue < test.prespecifiedAlpha;
    });
    expect(decisions).toEqual([true, false]);
  });

  it("separates a randomized treatment effect from a prognostic association", () => {
    // KEYNOTE-522 compares assigned arms; BRE12-158 compares patients by measured ctDNA status.
    expect(pick("35139274", "relative-effect").groupBasis).toBe("assigned-treatment");
    expect(pick("32644110", "relative-effect").groupBasis).toBe("measured-characteristic");
    // FUTURE-SUPER randomized patients to acting on a subtype, not to one drug.
    expect(pick("38211606", "relative-effect").groupBasis).toBe("assigned-strategy");
  });

  it("keeps medians that were not reached as a stated value rather than a number", () => {
    expect(pick("32644110", "median-time-to-event").groups.map(g => g.median)).toEqual([32.5, "not-reached"]);
  });

  it("reads numbers the way publications print them, without inventing any", () => {
    expect(numericText("six of 13; Twenty-seven; 1,047 specimens; P = 7.1 × 10^-3; r − 0.76")).toBe("6 of 13; 27; 1047 specimens; P = 7.1 0.0071; r -0.76");
    expect(numericText("one-sided")).not.toContain("2");
  });

  it("keeps a single group single, and a ratio either between groups or per unit", () => {
    const hr = pick("35139274", "relative-effect");
    expect(PaperResultSchema.safeParse({ ...hr, perUnit: "per 10 percentage points" }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...hr, group: undefined, referenceGroup: undefined, perUnit: "per 10 percentage points" }).success).toBe(true);
    const pcr = pick("32966830", "observed-proportion");
    expect(PaperResultSchema.safeParse({ ...pcr, groupBasis: "single-group" }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...pcr, groupBasis: "single-group", groups: [pcr.groups[0]] }).success).toBe(true);
  });

  it("holds what full texts report beyond counts and ratios", () => {
    const kinds = new Set(all.map(({ r }) => r.kind));
    for (const k of ["comparison-test", "interaction-test", "continuous-summary", "correlation", "diagnostic-accuracy", "adverse-event-table", "categorical-distribution", "dose-response"] as const) expect(kinds.has(k), k).toBe(true);
    // A randomized contrast inside a measured stratum says that the stratum itself was not randomized.
    expect(all.some(({ r }) => "subgroup" in r && r.groupBasis === "assigned-treatment" && r.subgroup?.basis === "measured-characteristic")).toBe(true);
  });

  it("keeps a safety table's counts inside its own groups", () => {
    const table = all.map(({ r }) => r).find((r): r is Extract<PaperResult, { kind: "adverse-event-table" }> => r.kind === "adverse-event-table")!;
    const stray = { ...table, events: [{ term: "Fatigue", counts: [{ group: "An arm the table does not have", n: 1 }] }] };
    expect(PaperResultSchema.safeParse(stray).success).toBe(false);
  });

  it("records how KEYNOTE-173 allocated patients, as its paper states it", () => {
    const k173 = graph().get("nct02622074") as { allocation?: { method: string } } | undefined;
    expect(k173?.allocation?.method).toBe("partly-randomized");
  });

  it("holds paper-level provenance: sponsor roles, competing interests, data access, registrations, related trials, unshown claims and limitations", () => {
    const basePaper = {
      id: "paper-provenance-test",
      kind: "paper" as const,
      name: "Provenance test article",
      tldr: "Plain summary.",
      summary: "Technical summary.",
      asOf: "2026-12-10",
      journal: "Test Journal",
      year: 2025,
      authors: "Author A, et al.",
      paperType: "basic" as const,
      whatItMeans: "What it means.",
    };
    expect(PaperSchema.safeParse({
      ...basePaper,
      fundedBy: {
        sources: ["Sponsor Co"],
        industry: true,
        sponsorRole: { involved: true, roles: ["design", "analysis", "writing", "proprietary-platform"], note: "Sponsor employees designed and analysed the study." },
      },
      dataAvailability: "not-shared",
      dataAccess: { restrictionReason: "Industry alliance restricts sharing raw data.", materialsAvailability: "mta-required" },
      competingInterests: {
        status: "declared",
        items: [{ kind: "patent", party: "Sponsor Co", companyId: "gritstone", authors: "Author A", scope: "this-study", detail: "Pending patent on platform." }],
      },
      registrations: [
        { id: "NCT03060356", registry: "ClinicalTrials.gov", statedIn: "abstract", conflictsWith: "NCT01837602" },
        { id: "NCT01837602", registry: "ClinicalTrials.gov", statedIn: "methods", conflictsWith: "NCT03060356", note: "Abstract and Methods cite different NCT identifiers." },
      ],
      relatedTrials: [{ registration: "NCT06082557", relation: "warns", note: "Preclinical humanized-mouse model showed lethal lung toxicity." }],
      unshownClaims: [{ claim: "Anti-PD1 did not improve in vivo efficacy in a pilot experiment.", status: "data-not-shown", quote: "anti-PD1 blocking antibody in vivo did not enhance the efficacy (data not shown)." }],
      studyLimitations: [{ kind: "retrospective" }, { kind: "regimen-generalizability", detail: "Not tested with checkpoint-inhibitor chemoimmunotherapy." }],
    }).success).toBe(true);

    expect(PaperSchema.safeParse({ ...basePaper, dataAvailability: "in-article", competingInterests: { status: "none-declared" }, fundedBy: { sources: ["Public Grant"], industry: false, sponsorRole: { involved: false } } }).success).toBe(true);

    // Refinements reject inconsistent provenance states.
    expect(PaperSchema.safeParse({ ...basePaper, fundedBy: { sources: ["Public Grant"], industry: false, sponsorRole: { involved: false, roles: ["design"] } } }).success).toBe(false);
    expect(PaperSchema.safeParse({ ...basePaper, competingInterests: { status: "declared" } }).success).toBe(false);
    expect(PaperSchema.safeParse({ ...basePaper, competingInterests: { status: "none-declared", items: [{ kind: "patent" }] } }).success).toBe(false);
    expect(PaperSchema.safeParse({ ...basePaper, dataAccess: {} }).success).toBe(false);
    expect(PaperSchema.safeParse({ ...basePaper, relatedTrials: [{ relation: "warns", note: "Missing trial link." }] }).success).toBe(false);
  });
});
