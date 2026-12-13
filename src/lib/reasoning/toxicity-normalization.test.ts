import { describe, expect, it } from "vitest";
import { normalizeToxicity } from "./toxicity-normalization";

describe("controlled toxicity terms", () => {
  it.each(["pneumonitis", "drug-induced-pneumonitis", "interstitial-pneumonitis", "interstitial-lung-disease", "ILD",
    "drug induced interstitial lung disease", "drug-induced interstitial lung disease", "drug-induced ILD", "drug induced ILD"])(
    "keeps the source and attribution for %s", toxicity => {
      const source = { toxicity, drugId: "t-dxd", grade: 2, resolved: true };
      expect(normalizeToxicity(Object.freeze(source))).toMatchObject({
        ...source, rawTerm: toxicity, canonicalTerm: "ild", attributedDrug: "t-dxd", canonicalDrug: "trastuzumab-deruxtecan",
      });
    },
  );

  it.each([
    ["Anaphylaxis", "anaphylaxis"], ["anaphylactic reaction", "anaphylaxis"], ["anaphylactic shock", "anaphylaxis"],
    ["severe hypersensitivity", "severe-hypersensitivity"], ["severe hypersensitivity reaction", "severe-hypersensitivity"],
    ["hypersensitivity reaction", "hypersensitivity"],
    ["gastrointestinal perforation", "gastrointestinal-perforation"], ["GI perforation", "gastrointestinal-perforation"],
    ["Stevens-Johnson syndrome", "sjs"], ["Stevens–Johnson syndrome", "sjs"], ["SJS", "sjs"],
    ["Stevens Johnson syndrome (SJS)", "sjs"], ["SJS/TEN", "sjs-ten"], ["SJS/TEN overlap", "sjs-ten"],
    ["toxic epidermal necrolysis", "ten"], ["Toxic epidermal necrolysis (TEN)", "ten"], ["TEN", "ten"],
    ["progressive multifocal leukoencephalopathy", "pml"], ["Progressive multifocal leukoencephalopathy (PML)", "pml"],
    ["PML", "pml"], ["severe rash", "rash"], ["skin rash", "rash"],
    ["symptomatic congestive heart failure", "symptomatic-chf"], ["symptomatic CHF", "symptomatic-chf"],
    ["symptomatic congestive heart failure (CHF)", "symptomatic-chf"],
    ["pulmonary arterial hypertension", "pah"], ["pulmonary arterial hypertension (PAH)", "pah"], ["PAH", "pah"],
    ["confirmed pulmonary arterial hypertension", "pah"], ["confirmed pulmonary arterial hypertension (PAH)", "pah"],
    ["confirmed PAH", "pah"],
    ["retinal vein occlusion", "rvo"], ["retinal vein occlusion (RVO)", "rvo"], ["RVO", "rvo"],
    ["documented retinal vein occlusion", "rvo"], ["documented retinal vein occlusion (RVO)", "rvo"], ["documented RVO", "rvo"],
    ["thrombotic microangiopathy", "tma"], ["thrombotic microangiopathy (TMA)", "tma"], ["TMA", "tma"],
    ["severe cutaneous reaction", "cutaneous-reaction"], ["severe cutaneous adverse reaction", "cutaneous-reaction"],
  ])("retains the original term for %s", (toxicity, canonicalTerm) => {
    const source = { toxicity, grade: 4, resolved: true };
    expect(normalizeToxicity(source)).toMatchObject({ ...source, canonicalTerm, rawTerm: toxicity });
  });

  it.each(["peripheral-neuropathy", "sensory-neuropathy", "motor-neuropathy", "chemotherapy-induced-peripheral-neuropathy",
    "Peripheral neuropathy", "sensory_neuropathy"])("recognises %s without imputing resolution", toxicity => {
    const normalized = normalizeToxicity({ toxicity, grade: 3 });
    expect(normalized).toMatchObject({ rawTerm: toxicity, canonicalTerm: "neuropathy", grade: 3 });
    expect(normalized).not.toHaveProperty("resolved");
  });

  it.each(["no pneumonitis", "radiation-pneumonitis", "pneumonia", "optic-neuropathy", "rash", "wild",
    "no drug-induced ILD", "no anaphylaxis", "possible severe hypersensitivity", "no GI perforation", "ear drum perforation",
    "no SJS", "possible Stevens-Johnson syndrome", "tenderness", "no TEN", "PML-RARA", "PML ruled out", "leukoencephalopathy",
    "CHF", "congestive heart failure", "asymptomatic CHF", "asymptomatic LVEF decline", "no symptomatic CHF",
    "pulmonary hypertension", "suspected PAH", "unconfirmed pulmonary arterial hypertension", "PAH ruled out",
    "retinal artery occlusion", "possible RVO", "no retinal vein occlusion", "microangiopathy", "TMA ruled out"])(
    "does not match fragments of %s", toxicity => {
      expect(["ild", "neuropathy", "anaphylaxis", "severe-hypersensitivity", "hypersensitivity", "gastrointestinal-perforation",
        "sjs", "ten", "sjs-ten", "pml", "symptomatic-chf", "pah", "rvo", "tma"])
        .not.toContain(normalizeToxicity({ toxicity, grade: 3 }).canonicalTerm);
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
