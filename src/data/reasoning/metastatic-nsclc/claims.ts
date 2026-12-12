import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { immunotherapyClaims } from "./claims-immunotherapy";
import { targetedClaims } from "./claims-targeted";
import { AFTER_LORLATINIB } from "./situations";

// Platinum alternatives follow the same convention as FLAURA2 and KEYNOTE-189 in bindings.ts.
export const platinumPemetrexed = ["pemetrexed", "carboplatin", "cisplatin"];
const afterLorlatinib: ClaimInput = {
  id: "mnsclc-platinum-after-lorlatinib", kind: "practice", situation: AFTER_LORLATINIB,
  intervention: platinumPemetrexed, regimen: "pemetrexed-with-either-platinum",
  statement: "For ALK-positive non-squamous NSCLC that progresses on lorlatinib, the Pan-Asian adapted ESMO guideline recommends pemetrexed with a platinum drug.",
  evidence: [{
    direction: "supports", inference: "guideline",
    quote: {
      label: "Pan-Asian adapted ESMO guideline for metastatic NSCLC, recommendation 3s",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11648200/",
      text: "Following progression on lorlatinib, ChT with a platinum-pemetrexed-based combination is recommended [III, A].",
      checkedOn: "2026-12-12",
    },
  }],
};

export const claims: ClaimInput[] = [...targetedClaims, ...immunotherapyClaims, ...absenceClaims, afterLorlatinib];
