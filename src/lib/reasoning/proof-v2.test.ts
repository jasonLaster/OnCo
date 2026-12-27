import { describe, expect, it } from "vitest";
import { argumentData, argumentGraph } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { ArgumentGraph } from "./argument";
import { impactOfClaimChange, impactOfRegulatoryChange, impactOfResultChange, traceRegulatoryWithdrawal } from "./impact";

const g = argumentGraph();

describe("reverse dependencies", () => {
  it("traces PACIFIC through a superseding result, its binding, objection and options", () => {
    const impact = impactOfResultChange(g, [], "32209338");
    expect(impact.resultIds).toEqual(expect.arrayContaining(["siii-low-os", "siii-low-os-intermediate"]));
    expect(impact.bindingIds).toEqual(impact.resultIds);
    expect(impact.claimIds).toContain("siii-low-os");
    expect(impact.defeaterIds).toContain("siii-low-limit");
    expect(impact.optionIds).toContain("nsclc-stage3-decision/siii-pacific");
    const byResult = impactOfResultChange(g, [], "siii-low-os-intermediate");
    expect(byResult.resultIds).toEqual(["siii-low-os", "siii-low-os-intermediate"]);
    expect(byResult.bindingIds).toEqual(byResult.resultIds);
  });

  it("walks transitive premises and defeater bases even when a premise does not appear in a model", () => {
    const original = g.claims.get("siii-low-os")!;
    const extra = ["first", "second", "basis"].map(id => ({ ...original, id, premises: id === "second" ? ["first"] : [] }));
    const claims = [...argumentData.claims.map(c => c === original ? { ...c, premises: ["second"] } : c), ...extra];
    const defeaters = [...argumentData.defeaters, {
      id: "test-objection", target: { claim: original.id }, kind: "undercutting" as const, status: "open" as const,
      basis: { claim: "basis" }, statement: "Test objection",
    }];
    const edited = new ArgumentGraph({ ...argumentData, claims, defeaters }, g.results, { cancerParents: g.cancerParents });
    const dependency = impactOfClaimChange(edited, [], "first");
    expect(dependency.claimIds).toEqual(expect.arrayContaining(["first", "second", original.id]));
    expect(impactOfClaimChange(edited, [], "basis").claimIds).toContain(original.id);
  });

  it("simulates KEYTRUDA withdrawal through all declared and transitively affected claims, options and routes", () => {
    const id = "fda-keytruda-label-2026-10-16";
    const record = REGULATORY_RECORDS.find(r => r.id === id)!;
    const impact = traceRegulatoryWithdrawal(id, g, []);
    expect(impact.claimIds).toEqual(expect.arrayContaining(record.affectedClaims));
    expect(impact.optionIds).toContain("gyn-endometrial-decision/gyn-gy018-p");
    expect(impact.claimIds).toContain("kn522-fatal-sepsis-with-mi");
    expect(impact.routes).toEqual(expect.arrayContaining(["/drugs/pembrolizumab/", "/cancers/hodgkin-lymphoma/"]));
    expect(impact.routes).toEqual([...new Set(impact.routes)].sort());
    expect(impact.regulatoryIds).not.toContain("ema-keytruda-epar");
    expect(record.status).toBe("active-label");
    expect(() => traceRegulatoryWithdrawal("missing", g, [])).toThrow(/Unknown regulatory/);
  });

  it("keeps TA798 limited to its recorded access claim and follows the NG122 revision to PACIFIC", () => {
    const access = impactOfRegulatoryChange(g, [], "nice-ta798");
    expect(access.regulatoryIds).toEqual(["nice-ta798-2022-06-22"]);
    expect(access.claimIds).toContain("nsclc3-nice-ta798-access");
    expect(access.cardIds).toEqual([]);
    const guidance = impactOfRegulatoryChange(g, [], "nice-ng122-2019-03");
    expect(guidance.regulatoryIds).toContain("nice-ng122-2024-03");
    expect(guidance.claimIds).toContain("nsclc-ng122-durvalumab-after-chemoradiotherapy");
  });
});
