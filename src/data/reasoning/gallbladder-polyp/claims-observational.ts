import type { ClaimInput } from "@/lib/reasoning/argument";
import { GB, REACHED } from "./situations";

const rate = { direction: "supports", inference: "rate-description" } as const;
const detection = { endpoint: "gallbladder-cancer-detection", timeOrigin: "index-ultrasound" } as const;

export const observationalClaims: ClaimInput[] = [
  {
    id: "gbpolyp-crude", kind: "rate", situation: GB, outcome: detection,
    statement: "Among 622,227 adults scanned, the crude cancer proportions were similar with and without polyps (0.053% and 0.054% in the comparison groups).",
    evidence: [{ ...rate, result: "gbpolyp-crude" }],
  },
  {
    id: "gbpolyp-by-size", kind: "prognosis", situation: GB, outcome: detection,
    statement: "Unadjusted cancer rates per 100,000 person-years were 1.3 for initial polyps below 6 mm, 8.7 for 6 to below 10 mm and 128.2 for 10 mm or larger.",
    evidence: [{ direction: "supports", inference: "prognostic-association", result: "gbpolyp-by-size" }],
  },
  {
    id: "gbpolyp-yield", kind: "rate", situation: GB, outcome: detection,
    statement: "For initial sizes below 10 mm, the authors estimated 95,624 annual ultrasound examinations per cancer detected after the first year from a rate of 1.05 per 100,000 person-years.",
    evidence: [{ ...rate, result: "gbpolyp-after-year" }],
  },
  {
    id: "gbpolyp-growth", kind: "rate", situation: GB, outcome: { endpoint: "polyp-growth", timeOrigin: "index-ultrasound" },
    statement: "Among people with repeat measurements, estimated 10-year probabilities of growth by at least 2 mm were 66.2% below 6 mm initially and 52.9% at 6 to below 10 mm initially.",
    evidence: [{ ...rate, result: "gbpolyp-growth" }],
  },
  {
    id: "gbpolyp-after-growth", kind: "rate", situation: REACHED, outcome: { endpoint: "gallbladder-cancer-detection" },
    statement: "Among 507 people whose smaller polyps reached 10 mm or more, no cancer was diagnosed over 1,549 person-years of follow-up and 163 underwent surgery.",
    evidence: [{ ...rate, result: "gbpolyp-reached" }],
  },
  {
    id: "gbpolyp-pathology", kind: "rate", situation: GB, outcome: { endpoint: "polyp-size" },
    statement: "In Dutch surgical pathology reports with size recorded, 535 of 1,059 polyps met the 1 cm threshold, which had 68.1% sensitivity and 70.2% specificity for neoplasia.",
    evidence: [{ ...rate, result: "gbpolyp-pathology" }],
  },
  {
    id: "gbpolyp-pain", kind: "rate", situation: GB, outcome: { endpoint: "persistent-symptoms", timeOrigin: "surgery" },
    statement: "The guideline describes ongoing pain after surgery in 85 of 140 symptomatic patients (60.7%) in one series.",
    evidence: [{ ...rate, result: "gbpolyp-pain" }],
  },
  {
    id: "gbpolyp-elmasry", kind: "rate", situation: GB, outcome: { endpoint: "polyp-malignancy" },
    statement: "Elmasry and colleagues reported malignancy in 0.57% of 5,482 ultrasound-detected polyps and identified age over 60 and Indian ethnicity as risk factors.",
    evidence: [{ ...rate, result: "gbpolyp-elmasry" }],
  },
  {
    id: "gbpolyp-bhatt", kind: "prognosis", situation: GB, outcome: { endpoint: "polyp-malignancy" },
    statement: "Bhatt and colleagues identified sessile shape, a solitary polyp and age over 50 as independent risk factors and estimated an approximately zero probability of malignancy below 4.15 mm.",
    evidence: [{ direction: "supports", inference: "prognostic-association", result: "gbpolyp-bhatt" }],
  },
  {
    id: "gbpolyp-babu", kind: "rate", situation: GB, outcome: { endpoint: "polyp-malignancy" },
    statement: "Babu and colleagues reported that malignant polyps measuring less than 5 mm accounted for 0% of polyps in their review of 43 reports.",
    evidence: [{ ...rate, result: "gbpolyp-babu" }],
  },
];
