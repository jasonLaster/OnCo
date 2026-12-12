import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { capecitabineClaims } from "./claims-capecitabine";
import { perioperativeClaims } from "./claims-perioperative";
import { olaparibClaims } from "./claims-olaparib";
import { pembrolizumabClaims } from "./claims-pembrolizumab";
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

export const claims: ClaimInput[] = [...absenceClaims, ...capecitabineClaims, ...olaparibClaims, ...pembrolizumabClaims, ...prognosisClaims, ...timingClaims, ...perioperativeClaims, ...cardiacSafety];
