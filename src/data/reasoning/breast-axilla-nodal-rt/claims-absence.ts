import type { ClaimInput } from "@/lib/reasoning/argument";
import { negativeSample, residualSample } from "./situations";

const on = "2026-12-11";
const registry = (trial: string, reading: string) => ({
  registry: "clinicaltrials.gov" as const, query: trial, on, found: 1, reading, ongoingTrials: [trial],
  url: `https://clinicaltrials.gov/api/v2/studies/${trial}`,
});
const pubmed = (query: string, found: number, reading: string) => ({
  registry: "pubmed" as const, query, on, found, reading,
  url: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}`,
});

// Registry posting and publication are separate checks. These are searches for named studies.
export const absenceClaims: ClaimInput[] = [
  {
    id: "axrt-residual-pending", kind: "absence", situation: residualSample,
    statement: "These searches found no primary randomised outcome from Alliance A011202 or TAXIS establishing that axillary irradiation can replace completion dissection for residual nodal metastases after chemotherapy.",
    searches: [
      registry("NCT01901094", "Alliance A011202 is active, no longer recruiting, with no posted results. For cT1–3 N1 M0, a clinically negative axilla after chemotherapy and a deposit over 0.2 mm at sentinel surgery, both arms receive nodal radiation. The comparison is dissection versus radiation covering the full axilla."),
      pubmed("NCT01901094 OR A011202[tiab]", 11, "Titles included reviews and reports on residual disease and patterns of dissection. No primary randomised invasive breast cancer recurrence-free interval report identified."),
      registry("NCT03513614", "TAXIS is active, no longer recruiting, with no posted results. Both groups receive tailored surgery and nodal irradiation. The group without dissection has the full axilla irradiated. Eligibility also includes primary surgery and can include residual isolated cells."),
      pubmed("NCT03513614 OR (TAXIS[tiab] AND axillary[tiab])", 11, "Protocol, feasibility, localisation and other secondary reports. No primary randomised disease-free survival comparison identified."),
    ],
  },
  {
    id: "axrt-response-pending", kind: "absence", situation: negativeSample,
    statement: "The searches found no primary ATNEC outcome establishing that both dissection and axillary radiotherapy can be omitted after negative sentinel staging. AXSANA follows surgical staging strategies observationally.",
    searches: [
      registry("NCT04109079", "ATNEC is recruiting, with no posted results. It randomises further axillary treatment versus omission after a negative sentinel biopsy following chemotherapy for biopsy-proven nodal disease."),
      pubmed("NCT04109079 OR ATNEC[tiab]", 0, "Neither identifier matched a PubMed record."),
      registry("NCT04373655", "AXSANA is recruiting, with no posted results. This prospective cohort compares staging procedures after clinical nodal response. It does not randomise omission of axillary treatment."),
      pubmed("NCT04373655 OR AXSANA[tiab]", 10, "Titles included marker studies, ultrasound and residual low-volume disease. These are separate from a randomised test of omitting all further treatment."),
    ],
  },
];
