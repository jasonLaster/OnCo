import type { ClaimInput } from "@/lib/reasoning/argument";
import { monarchESubgroups } from "./claims-abemaciclib";
import { AFTER_SURGERY, HR_POS, NODE_POSITIVE, RESIDUAL_GBRCA } from "./situations";

/**
 * What can and cannot be said of the CDK4/6 inhibitors as a class in the adjuvant setting. Two trials found a benefit
 * and two did not; the defeaters (defeaters.ts) carry each source's own reasons for the split.
 */
export const classClaims: ClaimInput[] = [
  {
    id: "hrpos-cdk46-class-idfs",
    statement: "Adding a CDK4/6 inhibitor to adjuvant endocrine therapy lowers invasive recurrence in high-risk disease for abemaciclib (monarchE hazard ratio 0.734) and ribociclib (NATALEE 0.741), but not for palbociclib (PALLAS 0.88, 95% CI 0.77 to 1.01; PENELOPE-B 0.93, 95% CI 0.74 to 1.17), so the benefit is not a property of the class.",
    kind: "effect",
    situation: NODE_POSITIVE,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["abemaciclib", "ribociclib", "palbociclib"],
    evidence: [
      { result: "monarche-idfs-hr-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { intervention: "Tests abemaciclib alone against endocrine therapy; one of three drugs weighed in this class-level claim." } },
      ...monarchESubgroups.map(line => ({
        ...line, applicability: { ...line.applicability, intervention: "These monarchE subgroups inform only the abemaciclib comparison." },
      })),
      { result: "natalee-idfs-hr-itt-6y", direction: "supports", inference: "randomized-comparison",
        applicability: {
          axillaryNodes: "NATALEE enrolled stage II to III disease including high-risk node-negative patients, broader than monarchE's node-positive entry.",
          intervention: "Tests ribociclib alone against an aromatase inhibitor; one of three drugs weighed in this class-level claim.",
        } },
      { result: "pallas-idfs-hr-itt-2026", direction: "disputes", inference: "randomized-comparison",
        applicability: {
          axillaryNodes: "PALLAS enrolled stage II to III disease rather than restricting entry to node-positive high-risk patients; subgroup analyses by nodal status were also null.",
          intervention: "Tests palbociclib alone against endocrine therapy; disputes a class-wide effect.",
        } },
      { result: "penelope-b-idfs-hr-itt-2021", direction: "disputes", inference: "randomized-comparison",
        applicability: {
          axillaryNodes: "PENELOPE-B enrolled residual disease after neoadjuvant chemotherapy by CPS-EG score (majority ypN+, not restricted by node count alone).",
          intervention: "Tests palbociclib alone against placebo; disputes a class-wide effect.",
        } },
    ],
  },
  {
    id: "hrpos-cdk46-class-os",
    statement: "Overall survival improved with abemaciclib in monarchE, favoured ribociclib in a descriptive analysis of NATALEE and showed no significant benefit with palbociclib in PALLAS or PENELOPE-B.",
    kind: "effect",
    situation: { ...HR_POS, phase: AFTER_SURGERY },
    outcome: { endpoint: "overall-survival" },
    intervention: ["abemaciclib", "ribociclib", "palbociclib"],
    premises: ["hrpos-abemaciclib-os-node-positive", "hrpos-ribociclib-os-stage-ii-iii", "hrpos-palbociclib-os-pallas", "hrpos-palbociclib-os-penelope-b"],
  },
  {
    id: "hrpos-cdk46-indirect-comparison",
    statement: "For someone who meets both sets of entry criteria, monarchE and NATALEE show what each drug added to endocrine therapy but cannot establish which drug prevents more recurrences.",
    kind: "translation",
    situation: NODE_POSITIVE,
    intervention: ["abemaciclib", "ribociclib"],
    premises: ["hrpos-no-cdk46-head-to-head", "hrpos-abemaciclib-idfs-node-positive", "hrpos-ribociclib-idfs-stage-ii-iii"],
    assumptions: [{
      id: "each-effect-carries-to-overlap", kind: "effect-homogeneity",
      statement: "Applying both trials to the same person assumes each effect carries over to the overlapping population despite differences in risk, endocrine therapy and treatment duration.",
      from: ["hrpos-abemaciclib-idfs-node-positive", "hrpos-ribociclib-idfs-stage-ii-iii"],
      bridges: ["intervention", "axillaryNodes"], carries: "relative-effect", failsTo: "unknown-direction",
      untestedPer: "hrpos-no-cdk46-head-to-head",
    }],
  },
  {
    id: "hrpos-cdk46-after-olaparib-gbrca",
    statement: "For a germline BRCA carrier with residual hormone-receptor-positive disease after neoadjuvant chemotherapy, a plan that gives abemaciclib or ribociclib after or alongside olaparib borrows each drug's effect from a trial that did not give the other.",
    kind: "translation",
    situation: RESIDUAL_GBRCA,
    intervention: ["abemaciclib", "olaparib"],
    premises: ["hrpos-abemaciclib-idfs-residual-after-nac", "olaparib-idfs-gbrca-residual-without-io", "hrpos-no-cdk46-after-olaparib-gbrca"],
    assumptions: [{
      id: "olaparib-and-cdk46-effects-add", kind: "modifier-independence",
      statement: "The effects of olaparib (OlympiA) and of abemaciclib (monarchE) add when given in sequence or together. No randomized trial has tested the sequence or the combination in early breast cancer; ROYAL (NCT07151911) is an observational study of patients given abemaciclib, olaparib and endocrine therapy.",
      from: ["hrpos-abemaciclib-idfs-residual-after-nac", "olaparib-idfs-gbrca-residual-without-io"],
      bridges: ["germlineBrca", "receptorStatus", "intervention"], carries: "relative-effect", failsTo: "smaller-effect",
      untestedPer: "hrpos-no-cdk46-after-olaparib-gbrca",
    }],
  },
];
