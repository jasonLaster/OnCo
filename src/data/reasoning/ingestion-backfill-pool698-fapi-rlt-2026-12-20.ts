import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool698-fapi-rlt-2026-12-20.json";
import { definePool, type PoolDesign, type PoolRow, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const solidTumours = {
  cancer: "metastatic-cancer",
  disease: ["solid-tumours"],
} as const satisfies Situation;

const designs = {
  fapiRlt: {
    slice: "cup-treatment",
    population: solidTumours,
    intervention: [{ kind: "strategy", id: "90y-fapi-46-radioligand-therapy" }],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  caseSeriesResponse:
    "Retrospective single-centre compassionate-access case series of extensively pretreated patients with mixed solid tumours (sarcoma and pancreatic cancer), no control arm, no predefined imaging protocol, and short follow-up.",
  caseSeriesSafety:
    "Retrospective single-centre compassionate-access case series of extensively pretreated patients with no control arm, baseline laboratory abnormalities, and concomitant systemic therapy or rapid tumour progression confounding toxicity attribution.",
  caseSeriesLabDiscrepancy:
    "Retrospective single-centre compassionate-access case series of extensively pretreated patients with no control arm and short follow-up; the abstract reports 2 patients with new thrombocytopenia and anemia, whereas Results and Table 3 report 1 patient with new grade 3 anemia.",
} as const;

const additions = {
  "cup-treatment": {
    cohorts: [
      {
        id: "p698-ferdinandus-all",
        description:
          "Ferdinandus and colleagues compassionate-access case series: extensively pretreated patients with progressive advanced FAP-positive solid tumours (6 metastatic sarcoma, 3 pancreatic ductal adenocarcinoma) receiving 90Y-FAPI-46 radioligand therapy",
        n: 9,
      },
      {
        id: "p698-ferdinandus-recist",
        description:
          "Ferdinandus and colleagues RECIST v1.1-evaluable subset of 90Y-FAPI-46-treated solid tumour patients (8 of 9 patients with follow-up CT)",
        n: 8,
        containedIn: ["p698-ferdinandus-all"],
      },
      {
        id: "p698-ferdinandus-percist",
        description:
          "Ferdinandus and colleagues PERCIST v1.0-evaluable subset of 90Y-FAPI-46-treated solid tumour patients (7 of 9 patients with follow-up 18F-FDG PET/CT)",
        n: 7,
        containedIn: ["p698-ferdinandus-all"],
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
        "Very small retrospective single-arm compassionate-access case series with mixed solid tumours (sarcoma and pancreatic cancer).",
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
    note: "Uncontrolled retrospective compassionate-access case series with no comparator arm.",
  },
};

export const pool698 = definePool({
  pool: 698,
  results: batch,
  designs,
  limits,
  additions,
  rules,
  readings: [
    [
      "34385340-recist-orr",
      "fapiRlt",
      "objective-response",
      "caseSeriesResponse",
      "In Ferdinandus and colleagues' compassionate-access series of extensively pretreated advanced FAP-positive solid tumours (sarcoma and pancreatic cancer) treated with 90Y-FAPI-46 radioligand therapy, the RECIST v1.1 objective response rate was 0% (0 of 8 evaluable patients).",
    ],
    [
      "34385340-new-g34-lab-ae",
      "fapiRlt",
      "adverse-event",
      "caseSeriesLabDiscrepancy",
      "In Ferdinandus and colleagues' compassionate-access series of extensively pretreated advanced FAP-positive solid tumours (sarcoma and pancreatic cancer) treated with 90Y-FAPI-46 radioligand therapy, new grade 3 or 4 laboratory adverse events occurred in 44% (4 of 9 patients).",
    ],
    [
      "34385340-new-g3-thrombocytopenia",
      "fapiRlt",
      "adverse-event",
      "caseSeriesSafety",
      "In Ferdinandus and colleagues' compassionate-access series of extensively pretreated advanced FAP-positive solid tumours (sarcoma and pancreatic cancer) treated with 90Y-FAPI-46 radioligand therapy, new grade 3 thrombocytopenia possibly related to 90Y-FAPI-46 occurred in 44% (4 of 9 patients).",
    ],
  ],
});
