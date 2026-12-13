import { describe, expect, it } from "vitest";
import { normalizeToxicity } from "./toxicity-normalization";

describe("controlled toxicity terms", () => {
  it.each(["pneumonitis", "drug-induced-pneumonitis", "interstitial-pneumonitis", "interstitial-lung-disease", "ILD"])(
    "keeps the source and attribution for %s", toxicity => {
      const source = { toxicity, drugId: "t-dxd", grade: 2, resolved: true };
      expect(normalizeToxicity(Object.freeze(source))).toMatchObject({
        ...source, rawTerm: toxicity, canonicalTerm: "ild", attributedDrug: "t-dxd", canonicalDrug: "trastuzumab-deruxtecan",
      });
    },
  );

  it.each(["peripheral-neuropathy", "sensory-neuropathy", "motor-neuropathy", "chemotherapy-induced-peripheral-neuropathy",
    "Peripheral neuropathy", "sensory_neuropathy"])("recognises %s without imputing resolution", toxicity => {
    const normalized = normalizeToxicity({ toxicity, grade: 3 });
    expect(normalized).toMatchObject({ rawTerm: toxicity, canonicalTerm: "neuropathy", grade: 3 });
    expect(normalized).not.toHaveProperty("resolved");
  });

  it.each(["no pneumonitis", "radiation-pneumonitis", "pneumonia", "optic-neuropathy", "rash", "wild"])(
    "does not match fragments of %s", toxicity => {
      expect(["ild", "neuropathy"]).not.toContain(normalizeToxicity({ toxicity, grade: 3 }).canonicalTerm);
    },
  );

  it("retains immune attribution without inferring a drug from arbitrary text", () => {
    const source = { toxicity: "immune-mediated pneumonitis", grade: 3, causality: "possibly pembrolizumab" };
    const normalized = normalizeToxicity(source, ["pembrolizumab"]);
    expect(normalized).toMatchObject({ ...source, canonicalTerm: "ild", immunePrefix: "immune-mediated" });
    expect(normalized.attributedDrug).toBeUndefined();
    expect(normalizeToxicity({ ...source, causality: "Pembrolizumab" }, ["pembrolizumab"]).attributedDrug).toBe("pembrolizumab");
    expect(normalizeToxicity({ ...source, drugId: "dato-dxd" }).canonicalDrug).toBe("datopotamab-deruxtecan");
  });
});
