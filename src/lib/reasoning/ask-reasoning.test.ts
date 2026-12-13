import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { composeTemplated, regionDrugs } from "../ask-compose";
import { askHarness } from "../ask-harness";
import { ASK_INDICATIONS } from "../ask-reasoning";
import { interventionDrugs } from "./intervention";

describe("indication-level approval answers", () => {
  it("covers every withdrawal and checks the drug and cancer together against one affected claim", () => {
    const g = argumentGraph();
    for (const r of REGULATORY_RECORDS.filter(r => r.status === "withdrawn")) expect(ASK_INDICATIONS).toHaveProperty(r.id);
    for (const [id, { drug, cancer, decision }] of Object.entries(ASK_INDICATIONS)) {
      const record = REGULATORY_RECORDS.find(r => r.id === id)!;
      expect(record, id).toMatchObject(decision);
      expect(record.affectedClaims.some(key => {
        const claim = g.claims.get(key)!;
        return claim.situation.cancer === cancer && interventionDrugs(claim.intervention).includes(drug);
      }), id).toBe(true);
    }
  });

  it("reports the dated FDA withdrawal without product-wide approval snippets", async () => {
    const answer = await askHarness().ask("Is pralsetinib approved in the US for medullary thyroid cancer?");
    expect(answer.sentences.map(s => s.text)).toEqual([
      expect.stringMatching(/FDA.*2023-07-20.*withdrawal.*pralsetinib.*medullary thyroid cancer/i),
    ]);
    expect(answer.readMore.some(x => x.href.includes("213721Orig1s014ltr.pdf"))).toBe(true);
    const lung = await askHarness().ask("Is pralsetinib approved in the US for RET fusion-positive non-small cell lung cancer?");
    expect(lung.sentences.some(s => /pralsetinib/i.test(s.text) && /approved|full approval/i.test(s.text))).toBe(true);
  });

  it("filters the regional list and handles drug-first questions with shared FDA source URLs", () => {
    const { index, load } = askHarness();
    const lookup = (id: string) => index.entries.find(e => e.id === id);
    expect(regionDrugs(load("medullary-thyroid-cancer")!, lookup, "US").map(d => d.id)).not.toContain("pralsetinib");
    const answer = composeTemplated({
      question: "Is ibrutinib FDA approved for mantle cell lymphoma?", intent: "approval",
      primary: load("ibrutinib")!, secondary: [load("mantle-cell-lymphoma")!], primaryStrong: true,
      lookup, related: [], retrieved: [], alternates: [], resolvedNotes: [],
    });
    expect(answer.sentences.map(s => s.text)).toEqual([expect.stringMatching(/2023-05-18.*withdrawal.*ibrutinib/i)]);
  });
});
