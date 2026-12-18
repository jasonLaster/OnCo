import type { ClaimInput } from "@/lib/reasoning/argument";
import { ADJUVANT } from "./situations";

const randomized = { direction: "supports", inference: "randomized-comparison" } as const;
const biliary = {
  cancer: "The estimate pools biliary primary sites, including cancers of the bile ducts.",
  gallbladderT: "The comparison does not isolate the aid's T categories.",
  gallbladderOperation: "The trial required resection but did not require discovery at an earlier cholecystectomy.",
};
const bilcap = { ...biliary, cancer: "BILCAP combined cholangiocarcinoma and muscle-invasive gallbladder cancer and required recovery from surgery and good performance status." };
const cape = { situation: ADJUVANT, intervention: ["capecitabine"] };
const doublet = { situation: ADJUVANT, intervention: ["cisplatin", "gemcitabine"], comparator: ["capecitabine"] };

export const trialClaims: ClaimInput[] = [
  {
    id: "igbc-schedule", kind: "practice", ...cape,
    statement: "BILCAP assigned capecitabine 1,250 mg/m² twice daily on days 1 to 14 of a 21-day cycle for eight cycles.",
    evidence: [{ ...randomized, result: "igbc-bilcap-primary", applicability: {
      ...bilcap, superseded: "The updated analysis replaces the survival estimate. The original methods document the assigned dose and schedule.",
    } }, { ...randomized, result: "igbc-bilcap-update", applicability: bilcap, overlapNote: "Longer follow-up of the same assignment." }],
  },
  {
    id: "igbc-bilcap", kind: "effect", ...cape, outcome: { endpoint: "overall-survival" },
    statement: "The primary BILCAP survival analysis missed significance (HR 0.81, P = 0.097) and the longer follow-up remained inconclusive (HR 0.84, 95% CI 0.67 to 1.06).",
    evidence: [
      { ...randomized, result: "igbc-bilcap-primary", applicability: { ...bilcap,
        superseded: "The later analysis adds follow-up. The original test establishes the primary finding.",
        imprecise: "The primary interval included no benefit." } },
      { ...randomized, result: "igbc-bilcap-update", overlapNote: "The same participants contribute to both analyses.",
        applicability: { ...bilcap, imprecise: "The updated interval remains compatible with benefit and with no effect." } },
    ],
  },
  {
    id: "igbc-sensitivity", kind: "effect", ...cape, outcome: { endpoint: "overall-survival" },
    statement: "BILCAP favoured capecitabine in the original per-protocol analysis (HR 0.75) and the planned sensitivity analysis at longer follow-up (HR 0.74).",
    evidence: [
      { ...randomized, result: "igbc-bilcap-sensitivity", applicability: bilcap },
      { ...randomized, result: "igbc-bilcap-pp", applicability: bilcap, overlapNote: "The per-protocol population is a selected subset of the randomised trial." },
    ],
  },
  {
    id: "igbc-toxicity", kind: "safety", ...cape, outcome: { endpoint: "adverse-event" },
    statement: "In BILCAP, 94 of 213 people (44%) who received at least one cycle of capecitabine had at least one grade 3 toxicity.",
    evidence: [{ direction: "supports", inference: "single-arm", result: "igbc-bilcap-toxicity", applicability: bilcap }],
  },
  {
    id: "igbc-adjuvant", kind: "translation", ...cape, premises: ["igbc-offer", "igbc-bilcap", "igbc-sensitivity", "igbc-toxicity"],
    statement: "After recovery from definitive surgery for muscle-invasive incidental cancer, discuss capecitabine without promising a stage-specific survival gain.",
    assumptions: [
      {
        id: "bilcap-after-incidental-discovery",
        kind: "effect-homogeneity",
        statement: "Applying the mixed-site evidence assumes the benefit and harms transfer to patients with incidentally detected disease at a similar level of fitness.",
        from: ["igbc-bilcap", "igbc-sensitivity", "igbc-toxicity"],
        bridges: ["cancer", "gallbladderT", "gallbladderOperation"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
      },
    ],
  },
  {
    id: "igbc-acticca", kind: "effect", ...doublet, outcome: { endpoint: "disease-free-survival" },
    statement: "In ACTICCA-1, 16.2% had gallbladder cancer and the disease-free survival log-rank test was inconclusive (P = 0.097), although the restricted mean favoured the doublet by 2.6 months over 3 years (P = 0.011).",
    evidence: [{ ...randomized, result: "igbc-acticca-dfs", applicability: biliary },
      { ...randomized, result: "igbc-acticca-rmst", applicability: biliary, overlapNote: "The same comparison was analysed using restricted means because hazards were not proportional." }],
  },
  {
    id: "igbc-acticca-harms", kind: "safety", ...doublet, outcome: { endpoint: "adverse-event" },
    statement: "ACTICCA-1 reported an adverse event rate of 74.7% with the doublet versus 69.5% with capecitabine.",
    evidence: [{ ...randomized, result: "igbc-acticca-ae", applicability: biliary }],
  },
  {
    id: "igbc-acticca-survival", kind: "effect", ...doublet, outcome: { endpoint: "overall-survival" },
    statement: "ACTICCA-1 did not find a significant overall survival improvement with the doublet compared with capecitabine.",
    evidence: [{ ...randomized, result: "igbc-acticca-os", applicability: biliary }],
  },
];
