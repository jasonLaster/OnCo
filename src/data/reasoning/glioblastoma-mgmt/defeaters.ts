import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "gbm-historical-diagnosis", target: { claim: "gbm-standard" }, kind: "undercutting", status: "residual",
    statement: "The original trial required histological glioblastoma. Its survival estimates cannot be read as measurements restricted to today's IDH-wildtype population.",
    basis: { quote: { label: "EORTC-NCIC eligibility", url: "https://clinicaltrials.gov/study/NCT00006353", checkedOn: "2026-12-11",
      text: "Histologically confirmed newly diagnosed glioblastoma multiforme by biopsy or surgical resection Grade IV disease" } },
  },
  {
    id: "gbm-interaction-power", target: { claim: "gbm-mgmt" }, kind: "undercutting", status: "open",
    statement: "The size of the difference in benefit from combined treatment by MGMT status remains uncertain. Comparing significance within the two subgroups cannot establish an interaction.",
    basis: { result: "gbm-hegi-interaction" },
  },
  {
    id: "gbm-ce6-selection", target: { claim: "gbm-perry-os" }, kind: "undercutting", status: "residual",
    statement: "CE.6 required ECOG 0 to 2 and excluded candidates for conventional chemoradiation. Both arms used short-course radiation. The trial cannot compare the two radiation schedules or speak for every frail person.",
    basis: { quote: { label: "CE.6 eligibility", url: "https://clinicaltrials.gov/study/NCT00482677", checkedOn: "2026-12-11",
      text: "Not a candidate for standard radiotherapy (60Gy/30 fractions over 6 weeks) in combination with temozolomide" } },
  },
  {
    id: "gbm-single-arm-marker", target: { claim: "gbm-nordic-marker" }, kind: "undercutting", status: "residual",
    statement: "Nordic compared marker groups within each therapy. Those associations alone cannot estimate the effect of choosing chemotherapy over radiation within each marker group.",
    basis: { result: "gbm-nordic-tmz" },
  },
  {
    id: "gbm-device-selection", target: { claim: "gbm-ef-os" }, kind: "undercutting", status: "residual",
    statement: "The open-label comparison began after chemoradiation, a median 3.8 months after diagnosis. Its survival times cannot be compared directly with medians from initial treatment trials.",
    basis: { result: "gbm-ef-os" },
  },
  {
    id: "gbm-ceteg-precision", target: { claim: "gbm-ceteg-os" }, kind: "undermining", status: "open",
    statement: "The small open-label trial analysed 129 of 141 randomised patients in its primary comparison and changed the chemotherapy schedule. Independent confirmation of the survival difference remains outstanding.",
    basis: { claim: "gbm-lomustine-pending" },
  },
  {
    id: "gbm-bev-endpoints", target: { claim: "gbm-ava-pfs" }, kind: "undercutting", status: "residual",
    statement: "Longer time without progression in AVAglio cannot establish longer life. Both trials measured overall survival directly.",
    basis: { claim: "gbm-bev-os" },
  },
];
