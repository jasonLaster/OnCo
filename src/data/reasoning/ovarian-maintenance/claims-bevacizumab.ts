import type { ClaimInput } from "@/lib/reasoning/argument";
import { response } from "./situations";

// The decision is after response. The evidence instead randomised the whole
// strategy before chemotherapy and includes other grades.
const base = { situation: response, intervention: ["bevacizumab"] };
const entry = {
  platinumResponse: "Treatment was assigned before response was known. The comparison includes bevacizumab during chemotherapy and cannot isolate the maintenance phase.",
  ovarianGrade: "Entry was not limited to high-grade cancers.",
};
const os = { endpoint: "overall-survival", timeOrigin: "randomization" } as const;
export const bevacizumabClaims: ClaimInput[] = [
  {
    ...base, id: "ovarian-bev-pfs", kind: "effect", outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
    statement: "In GOG-0218, starting bevacizumab with chemotherapy and continuing it afterwards delayed progression or death versus placebo (median 14.1 versus 10.3 months, hazard ratio 0.717).",
    evidence: [{ result: "gog218-pfs-throughout", direction: "supports", inference: "randomized-comparison", applicability: entry }],
  },
  {
    ...base, id: "ovarian-bev-os", kind: "effect", outcome: os,
    statement: "Neither GOG-0218 (hazard ratio for death 0.96) nor ICON7 (mean survival over five years 45.5 versus 44.6 months) showed a clear overall survival benefit from starting bevacizumab with chemotherapy and continuing it afterwards.",
    evidence: [
      { result: "gog218-os-throughout", direction: "supports", inference: "randomized-comparison",
        applicability: { ...entry, imprecise: "The interval from 0.85 to 1.09 includes no effect." } },
      { result: "icon7-rmst-itt", direction: "supports", inference: "randomized-comparison",
        applicability: { ...entry, clinicalStage: "ICON7 also included earlier stages, including high-risk early disease." } },
    ],
  },
  {
    ...base, id: "ovarian-bev-high-risk", kind: "effect", outcome: os,
    statement: "In ICON7's exploratory high-risk subgroup, mean survival over five years was 39.3 months with bevacizumab during and after chemotherapy versus 34.5 months with chemotherapy alone.",
    evidence: [{ result: "icon7-rmst-high", direction: "supports", inference: "randomized-subgroup", applicability: entry }],
  },
  {
    ...base, id: "ovarian-bev-kelim", kind: "effect", outcome: { endpoint: "progression-free-survival" },
    statement: "A post hoc GOG-0218 analysis found that the progression-free survival difference with concurrent and continued bevacizumab varied with the fall in CA-125 during chemotherapy (KELIM interaction P = 0.01).",
    evidence: [{ result: "gog218-kelim-pfs-interaction", direction: "supports", inference: "randomized-subgroup",
      applicability: { ...entry, analysis: "KELIM was calculated after randomisation. This landmark analysis excluded early progression and cannot establish who should start bevacizumab." } }],
  },
  {
    ...base, id: "ovarian-bev-safety", kind: "safety", outcome: { endpoint: "adverse-event" },
    statement: "In GOG-0218, hypertension needing treatment occurred in 22.9% with concurrent and continued bevacizumab versus 7.2% with placebo.",
    evidence: [{ result: "gog218-hypertension", direction: "supports", inference: "rate-description", applicability: entry }],
  },
];
