import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { capecitabineClaims } from "./claims-capecitabine";
import { perioperativeClaims } from "./claims-perioperative";
import { olaparibClaims } from "./claims-olaparib";
import { pembrolizumabClaims } from "./claims-pembrolizumab";
import { practiceClaims } from "./claims-practice";
import { prognosisClaims } from "./claims-prognosis";
import { timingClaims } from "./claims-timing";
import { NEOADJUVANT_TNBC, STAGE_II_III_TNBC } from "./situations";

// Each report describes one arm. Neither isolates the effect of an anthracycline.
const cardiacSafety: ClaimInput[] = [
  {
    id: "kn522-fatal-sepsis-with-mi", kind: "safety", situation: STAGE_II_III_TNBC,
    intervention: ["pembrolizumab", "paclitaxel", "carboplatin", { kind: "strategy", id: "doxorubicin-or-epirubicin" }, "cyclophosphamide"],
    outcome: { endpoint: "adverse-event" },
    statement: "The pembrolizumab label reports that 1 of 778 people treated with the drug in KEYNOTE-522 died of sepsis with multiple organ dysfunction and a heart attack. This report covers both treatment phases and cannot isolate the role of the anthracycline.",
    evidence: [{ result: "keynote-522-fatal-sepsis-with-mi", direction: "supports", inference: "rate-description", applicability: {} }],
  },
  {
    id: "neopact-death-after-mi", kind: "safety", situation: { ...NEOADJUVANT_TNBC, clinicalStage: ["I", "II", "III"] },
    intervention: ["pembrolizumab", "carboplatin", "docetaxel"],
    outcome: { endpoint: "adverse-event" },
    statement: "In NeoPACT, 1 of 115 people died following a second heart attack 3 weeks after stopping study treatment. The investigators counted the death as treatment-related because it occurred within 30 days of stopping. This single-arm trial cannot establish whether omitting an anthracycline reduces cardiac risk.",
    evidence: [{ result: "neopact-death-after-mi", direction: "supports", inference: "single-arm", applicability: {} }],
  },
];

// What a germline result means for the person and their relatives, as patient charities explain it. Read on the live
// pages on 12 December 2026: Breast Cancer Now lists triple-negative disease before 60 among its reasons for testing and
// says how long results take; Cancer Research UK gives the chance that a child inherits a parent's gene change.
const BCN = { label: "Breast Cancer Now, genetic testing for altered breast cancer genes", url: "https://breastcancernow.org/about-breast-cancer/awareness/breast-cancer-in-families/genetic-testing-for-altered-breast-cancer-genes", checkedOn: "2026-12-12" };
const bcn = (text: string) => ({ direction: "supports" as const, inference: "guideline" as const, quote: { ...BCN, text } });
const CRUK = { label: "Cancer Research UK, family history and inherited cancer genes", url: "https://www.cancerresearchuk.org/about-cancer/causes-of-cancer/inherited-cancer-genes-and-increased-cancer-risk/family-history-and-inherited-cancer-genes", checkedOn: "2026-12-12" };
const germlineTesting: ClaimInput[] = [
  {
    id: "tnbc-germline-testing-and-relatives", kind: "practice", situation: { cancer: "breast-cancer", receptorStatus: ["triple-negative"] },
    statement: "Breast Cancer Now lists triple-negative breast cancer diagnosed before the age of 60 among the reasons for genetic testing, says results are usually available within 1 to 3 months, and explains that once an altered gene is found, relatives can be tested for the same alteration; Cancer Research UK explains that each child of a parent with a gene change has a 1 in 2 chance of inheriting it.",
    evidence: [
      bcn("If an altered gene is found (a positive result), this confirms your chances of developing breast cancer are higher than the general population. You may also have a higher chance of developing other types of cancer."),
      bcn("Your genetics team will know which altered gene runs in your family. They can then search for the alteration more easily in other family members, who can be tested to see if they also carry it (predictive genetic testing)."),
      bcn("You have or have had breast or ovarian cancer and meet at least one of the following:"),
      bcn("You were diagnosed with triple negative breast cancer before the age of 60"),
      bcn("Your results will usually be available within 1 to 3 months."),
      { direction: "supports" as const, inference: "guideline" as const, quote: { ...CRUK, text: "If a parent has a gene change, then each child has a 1 in 2 chance (50%) of inheriting it." } },
    ],
  },
];

export const claims: ClaimInput[] = [...absenceClaims, ...capecitabineClaims, ...olaparibClaims, ...pembrolizumabClaims, ...prognosisClaims, ...timingClaims, ...perioperativeClaims, ...cardiacSafety, ...germlineTesting, ...practiceClaims];
