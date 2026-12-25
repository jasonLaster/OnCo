import { describe, expect, it } from "vitest";
import { graph } from "./graph";
import type { Drug } from "./schema";
import { modalityGroup } from "./modality-group";
import { modalityClass as sideEffectClass, symptomGroup } from "./side-effects";
import { buildBrowser } from "./kind-browser";
import { engine } from "./modular";
import { subgroupOf } from "./sequencing";

/**
 * Fragments that fired from the middle of a word and put a wrong label on a record (found by
 * scripts/link-sense-audit.ts, fragment class). Each case is the record or text that was mislabelled before November
 * 2026: "agonist" inside "antagonist", "imid" inside benzimidazole and pyrimidine, "til" inside "instilled" and
 * "pastille", "alpha" inside "PI3K-alpha" and "alpha-gal", "MET" inside "metabolite", "menin" inside "meningeal", "endocrine" inside "neuroendocrine", "egfr" inside "vegfr".
 */
const drug = (id: string): Drug => {
  const d = graph().get(id);
  if (!d || d.kind !== "drug") throw new Error(`no drug ${id}`);
  return d;
};

describe("classifier patterns are word-bounded", () => {
  it("benzimidazoles, nitroimidazoles and pyrimidines are not IMiD degraders", () => {
    for (const id of ["mebendazole", "fenbendazole", "nimorazole", "anagrelide", "uridine-triacetate"]) expect(modalityGroup(drug(id).modality), id).not.toBe("Degrader");
    expect(modalityGroup("Oral IMiD (cereblon-binding immunomodulatory drug)")).toBe("Degrader");
    expect(modalityGroup("IMiD")).toBe("Degrader");
  });

  it("'instilled', 'pastille' and 'volatile' are not tumour-infiltrating lymphocytes", () => {
    for (const id of ["hexaminolevulinate", "iothalamate-meglumine", "apg-157", "toby-urine-mced"]) expect(sideEffectClass(drug(id).modality), id).not.toBe("Cell therapy");
    for (const id of ["ksq-001ex", "mightytil", "agx-148"]) expect(sideEffectClass(drug(id).modality), id).toBe("Cell therapy");
    expect(sideEffectClass("Autologous TIL therapy")).toBe("Cell therapy");
  });

  it("'alpha' in a receptor or antigen name is not an alpha emitter", () => {
    for (const id of ["rec-7735", "algenpantucel-l", "tasonermin", "olaratumab"]) {
      expect(sideEffectClass(drug(id).modality), id).not.toBe("Radiopharmaceutical");
    }
    expect(sideEffectClass("Targeted alpha therapy (actinium-225)")).toBe("Radiopharmaceutical");
    const kb = new Map(buildBrowser("drug").rows.map((r) => [r.id, r.facets.modality]));
    expect(kb.get("rec-7735")).not.toContain("Radiopharmaceutical");
    expect(kb.get("tilmanocept-tc99m")).not.toContain("Cell therapy");
  });

  it("the modular engine reads antagonists, metabolites and gene symbols by whole word", () => {
    const cls = new Map(engine().formats.flatMap((f) => f.drugs).map((d) => [d.id, d.components.mechanismClass?.id]));
    for (const id of ["enzalutamide", "darolutamide", "plerixafor", "zibotentan"]) expect(cls.get(id), id).toBe("receptor-antagonist");
    expect(cls.get("bexarotene")).toBe("receptor-agonist");
    expect(cls.get("soquelitinib")).toBe("kinase-inhibitor");
    for (const id of ["acitretin", "isotretinoin", "dronabinol", "hr070803", "allopurinol"]) expect(cls.get(id), id).not.toBe("kinase-inhibitor");
    expect(cls.get("hr070803")).not.toBe("metabolic-inhibitor");
  });

  it("standard-of-care subgroups do not read a marker inside a longer word", () => {
    expect(subgroupOf("Neuroendocrine carcinoma (poorly differentiated)")).toBe("All comers");
    expect(subgroupOf("Driver-positive lung cancer, asymptomatic metastases")).not.toBe("HR-positive");
    expect(subgroupOf("Brain and leptomeningeal metastases")).not.toBe("KMT2A");
    expect(subgroupOf("Advanced, first line", "Pazopanib or other VEGFR inhibitor")).toBe("All comers");
    expect(subgroupOf("Metastatic, HR-positive")).toBe("HR-positive");
    expect(subgroupOf("Advanced, endocrine-sensitive")).toBe("HR-positive");
    expect(subgroupOf("Metastatic, EGFR-mutant")).toBe("EGFR");
    expect(subgroupOf("Relapsed, menin inhibitor")).toBe("KMT2A");
  });

  it("side-effects rejects mid-word fragments while keeping compounds", () => {
    expect(symptomGroup("Backbone chemotherapy")).not.toBe("Bone loss or fractures");
    expect(symptomGroup("Bone pain")).toBe("Bone loss or fractures");
    expect(symptomGroup("Noradrenaline reuptake inhibition")).not.toBe("Adrenal insufficiency");
    expect(symptomGroup("Adrenal insufficiency")).toBe("Adrenal insufficiency");
    expect(symptomGroup("Wheelchair use")).not.toBe("Hair loss");
    expect(symptomGroup("Hair thinning")).toBe("Hair loss");
    expect(symptomGroup("Metallic aftertaste")).toBe("Taste changes");
    expect(sideEffectClass("TOPARP-A study regimen")).not.toBe("PARP inhibitor");
    expect(sideEffectClass("Oral PARP inhibitor")).toBe("PARP inhibitor");
  });

  it("keeps a suffixed spelling of the same marker", () => {
    expect(sideEffectClass("Small-molecule PARP1 inhibitor")).toBe("PARP inhibitor");
  });

  it("modular engine does not read irreversible as reversible or mid-word fragments as components", () => {
    const byId = new Map(engine().formats.flatMap((f) => f.drugs).map((d) => [d.id, d]));
    expect(byId.get("osimertinib")?.components.binding?.id).toBe("covalent");
    expect(byId.get("bempegaldesleukin")?.components.cytokine?.id).toBe("il-2");
    expect(byId.get("ropeginterferon-alfa-2b")?.components.cytokine?.id).toBe("ifn-alpha");
  });
});
