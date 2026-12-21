import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool720-theranostics-trop2-2026-12-20.json";
import { definePool, type PoolDesign, type PoolRow, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const solidTumours = {
  cancer: "metastatic-cancer",
  disease: ["solid-tumours"],
} as const satisfies Situation;

const designs = {
  fap2286Ptrt: {
    slice: "cup-treatment",
    population: solidTumours,
    intervention: [{ kind: "strategy", id: "177lu-fap-2286-ptrt" }],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  compassionateSafety:
    "Small retrospective single-centre compassionate-use series of 11 patients with heterogeneous advanced adenocarcinomas (pancreas, breast, ovary, rectum), no control arm, individualised dosing and cycle numbers, and preexisting cytopenias or recent prior therapies confounding toxicity attribution.",
} as const;

const additions = {
  "cup-treatment": {
    cohorts: [
      {
        id: "p720-baum-all",
        description:
          "Baum and colleagues first-in-humans compassionate-use series: 11 patients with progressive metastatic FAP-positive adenocarcinomas (5 pancreas, 4 breast, 1 ovary, 1 rectum) treated with 177Lu-FAP-2286 peptide-targeted radionuclide therapy",
        n: 11,
      },
      {
        id: "p720-baum-bone-lesions",
        description:
          "Baum and colleagues bone metastasis lesions evaluated for 177Lu-FAP-2286 SPECT/CT dosimetry",
        n: 13,
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const rules: PoolRules = {
  applicability(_r, _c) {
    return {
      imprecise:
        "Small retrospective single-arm first-in-humans compassionate-use series across four adenocarcinoma types (pancreas, breast, ovary, rectum).",
    };
  },
  kind(r, c) {
    if (r.endpointType === "safety" || c.endpoint === "adverse-event") {
      return "safety";
    }
    return "rate";
  },
  inference(_r, _c) {
    return "single-arm";
  },
  uncontrolled: {
    when: (_r: PoolRow, c) => c.design.comparatorKind === "none",
    note: "Uncontrolled retrospective compassionate-use case series with no comparator arm.",
  },
};

export const pool720 = definePool({
  pool: 720,
  results: batch,
  designs,
  limits,
  additions,
  rules,
  readings: [
    [
      "34168013-grade3-ae",
      "fap2286Ptrt",
      "adverse-event",
      "compassionateSafety",
      "In Baum and colleagues' first-in-humans compassionate-use series of advanced FAP-positive adenocarcinomas treated with 177Lu-FAP-2286 peptide-targeted radionuclide therapy, grade 3 adverse events occurred in 3 of 11 patients (1 pancytopenia, 1 leukocytopenia, and 1 pain flare-up).",
    ],
    [
      "34168013-grade4-ae",
      "fap2286Ptrt",
      "adverse-event",
      "compassionateSafety",
      "In Baum and colleagues' first-in-humans compassionate-use series of advanced FAP-positive adenocarcinomas treated with 177Lu-FAP-2286 peptide-targeted radionuclide therapy, grade 4 adverse events occurred in 0 of 11 patients.",
    ],
    [
      "34168013-new-anemia",
      "fap2286Ptrt",
      "adverse-event",
      "compassionateSafety",
      "In Baum and colleagues' first-in-humans compassionate-use series of advanced FAP-positive adenocarcinomas treated with 177Lu-FAP-2286 peptide-targeted radionuclide therapy, new grade 1 or 2 anemia occurred in 3 of 11 patients.",
    ],
  ],
});
