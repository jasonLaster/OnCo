import type { ClaimInput } from "@/lib/reasoning/argument";
import { later, low } from "./situations";

const ascent = { clinicalStage: "The shared binding omits stage. ASCENT measured relapsed or refractory metastatic disease without brain metastases." };
const db04 = {
  clinicalStage: "The trial also allowed unresectable disease.",
  subgroup: "The corrected hormone receptor-negative group included only 40 and 18 patients. Prespecification of this subgroup analysis is unclear.",
  analysis: "Exploratory subgroup in the update. The original primary endpoint was in hormone receptor-positive disease.",
};

export const laterClaims: ClaimInput[] = [
  {
    id: "mtnbc-ascent-pfs", situation: later, kind: "effect", intervention: ["sacituzumab-govitecan"],
    statement: "In previously treated metastatic disease without brain metastases, sacituzumab govitecan prolonged progression-free survival versus single-agent chemotherapy (ASCENT hazard ratio 0.41).",
    outcome: { endpoint: "progression-free-survival" },
    evidence: [{ result: "ascent-pfs-hr-brain-metastasis-negative", direction: "supports", inference: "randomized-comparison", applicability: ascent }],
  },
  {
    id: "mtnbc-ascent-os", situation: later, kind: "effect", intervention: ["sacituzumab-govitecan"],
    statement: "In the same ASCENT population without brain metastases, sacituzumab govitecan improved overall survival versus chemotherapy (hazard ratio 0.48).",
    outcome: { endpoint: "overall-survival" },
    evidence: [{ result: "ascent-os-hr-brain-metastasis-negative", direction: "supports", inference: "randomized-comparison", applicability: ascent }],
  },
  {
    id: "mtnbc-db04-pfs", situation: low, kind: "effect", intervention: ["trastuzumab-deruxtecan"],
    statement: "Investigator-assessed progression-free survival favoured trastuzumab deruxtecan over chemotherapy in the small exploratory hormone receptor-negative HER2-low subgroup at longer follow-up (hazard ratio 0.29).",
    outcome: { endpoint: "progression-free-survival" },
    evidence: [{ result: "mtnbc-db04-pfs", direction: "supports", inference: "randomized-subgroup", applicability: db04 }],
  },
  {
    id: "mtnbc-db04-os", situation: low, kind: "effect", intervention: ["trastuzumab-deruxtecan"],
    statement: "In the exploratory hormone receptor-negative HER2-low subgroup, the updated survival estimate favoured trastuzumab deruxtecan but remained uncertain (hazard ratio 0.58, 95% CI 0.31 to 1.08).",
    outcome: { endpoint: "overall-survival" },
    evidence: [{ result: "mtnbc-db04-os", direction: "supports", inference: "randomized-subgroup",
      applicability: { ...db04, imprecise: "The interval includes no effect and possible harm." } }],
  },
  {
    id: "mtnbc-adc-orders", situation: low, kind: "prognosis",
    statement: "Across receptor groups in ADC-Low, median progression-free survival from starting the second conjugate was 3.1 months for trastuzumab deruxtecan after sacituzumab and 2.2 months in reverse order.",
    outcome: { endpoint: "progression-free-survival", timeOrigin: "start-of-treatment" },
    evidence: [{ result: "mtnbc-adc-low-pfs", direction: "supports", inference: "observational-comparison",
      applicability: { receptorStatus: "Most triple-negative patients received sacituzumab first and most hormone receptor-positive patients received trastuzumab deruxtecan first. The medians cannot rank the sequences." } }],
  },
  {
    id: "mtnbc-adc-sg-first", situation: low, kind: "prognosis",
    statement: "Among triple-negative patients who received sacituzumab govitecan first in ADC-Low, median progression-free survival from starting trastuzumab deruxtecan was 3.2 months.",
    outcome: { endpoint: "progression-free-survival", timeOrigin: "start-of-treatment" },
    evidence: [{ result: "mtnbc-adc-low-tnbc-sg-first-pfs", direction: "supports", inference: "rate-description" }],
  },
];
