import type { ClaimInput } from "@/lib/reasoning/argument";
import { adjuvant } from "./situations";

// The label is quoted as DailyMed prints it, read on 2026-12-11.
export const regulatoryClaims: ClaimInput[] = [
  {
    id: "hcc-us-label-atezo-bev", kind: "practice", situation: adjuvant,
    statement: "The US label covers atezolizumab with bevacizumab in hepatocellular carcinoma for unresectable or metastatic disease with no prior systemic therapy, which is not the setting after resection or ablation.",
    intervention: ["atezolizumab", "bevacizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Tecentriq label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6fa682c9-a312-4932-9831-f286908660ee", checkedOn: "2026-12-11", text: "TECENTRIQ, in combination with bevacizumab, is indicated for the treatment of adult patients with unresectable or metastatic hepatocellular carcinoma (HCC) who have not received prior systemic therapy." } },
    ],
  },
];
