import type { ClaimInput } from "@/lib/reasoning/argument";
import { dual, esr1, later, pathway, pik3ca } from "./situations";

const clinicalStage = "The advanced-disease estimate does not isolate patients with stage IV disease.";
const os = { endpoint: "overall-survival", timeOrigin: "randomization" } as const;
const pfs = { endpoint: "progression-free-survival", timeOrigin: "randomization" } as const;
const subgroup = { inference: "randomized-subgroup", direction: "supports" } as const;
const randomized = { inference: "randomized-comparison", direction: "supports" } as const;
const post = { clinicalStage, phase: "postMONARCH also allowed recurrence on or after adjuvant CDK4/6 inhibition and endocrine therapy." };
const solar = { clinicalStage, phase: "SOLAR-1 required previous endocrine therapy. Its PIK3CA cohort was not restricted to progression on a first-line metastatic CDK4/6 inhibitor." };
const comparator = ["fulvestrant"];

export const laterClaims: ClaimInput[] = [
  {
    id: "mhrpos-elacestrant-pfs", kind: "effect", situation: esr1, outcome: pfs, intervention: ["elacestrant"],
    statement: "In ER-positive disease with an ESR1 mutation after CDK4/6 inhibition, elacestrant delayed progression or death compared with standard endocrine monotherapy in EMERALD (hazard ratio 0.55, 95% CI 0.39 to 0.77).",
    evidence: [{ ...subgroup, result: "mhrpos-emerald-pfs", applicability: { clinicalStage } }],
  },
  {
    id: "mhrpos-capivasertib-pfs", kind: "effect", situation: pathway, outcome: pfs, intervention: ["capivasertib", "fulvestrant"], comparator,
    statement: "In CAPItello-291, adding capivasertib to fulvestrant after an aromatase inhibitor prolonged median progression-free survival from 3.1 to 7.3 months in cancers with PIK3CA, AKT1 or PTEN alterations (hazard ratio 0.50).",
    evidence: [{ ...subgroup, result: "mhrpos-capi-pfs", applicability: {
      clinicalStage, phase: "The trial allowed relapse or progression after an aromatase inhibitor with or without a CDK4/6 inhibitor. The 69.1% with prior CDK4/6 treatment refers to the entire trial.",
    } }],
  },
  {
    id: "mhrpos-alpelisib-pfs", kind: "effect", situation: pik3ca, outcome: pfs, intervention: ["alpelisib", "fulvestrant"], comparator,
    statement: "In the PIK3CA-mutated cohort of SOLAR-1, adding alpelisib to fulvestrant after endocrine therapy prolonged median progression-free survival from 5.7 to 11.0 months (hazard ratio 0.65).",
    evidence: [{ ...subgroup, result: "mhrpos-solar-pfs", applicability: solar }],
  },
  {
    id: "mhrpos-alpelisib-os", kind: "effect", situation: pik3ca, outcome: os, intervention: ["alpelisib", "fulvestrant"], comparator,
    statement: "In PIK3CA-mutated disease, SOLAR-1 did not establish a survival gain from adding alpelisib (hazard ratio 0.86, 95% CI 0.64 to 1.15).",
    evidence: [{ ...subgroup, result: "mhrpos-solar-os", applicability: { ...solar, imprecise: "The interval includes no difference and the trial missed its prespecified survival boundary." } }],
  },
  {
    id: "mhrpos-switch-pfs", kind: "effect", situation: later, outcome: pfs, intervention: ["abemaciclib", "fulvestrant"], comparator,
    statement: "After previous CDK4/6 inhibition, adding abemaciclib to fulvestrant delayed progression or death in postMONARCH (primary hazard ratio 0.73, updated estimate 0.78, 95% CI 0.62 to 0.99).",
    evidence: [
      { ...randomized, result: "mhrpos-post-pfs", applicability: post },
      { ...randomized, result: "mhrpos-post-pfs-primary", applicability: { ...post, superseded: "The primary comparison gave medians of 6.0 and 5.3 months. The survival report updated the hazard ratio with a nominal P value." },
        overlapNote: "Both estimates follow the same randomised population." },
    ],
  },
  {
    id: "mhrpos-switch-os", kind: "effect", situation: later, outcome: os, intervention: ["abemaciclib", "fulvestrant"], comparator,
    statement: "The final postMONARCH analysis did not establish longer survival with abemaciclib plus fulvestrant (median 32.1 versus 24.6 months, hazard ratio 0.80, 95% CI 0.60 to 1.06).",
    evidence: [{ ...randomized, result: "mhrpos-post-os", applicability: { ...post, imprecise: "The interval includes no effect and the prespecified boundary was missed." } }],
  },
  {
    id: "mhrpos-dual-translation", kind: "translation", situation: dual,
    statement: "When ESR1 and PIK3CA mutations coexist, separate endocrine trials cannot tell us which treatment gives the longest time without progression.",
    premises: ["mhrpos-elacestrant-pfs", "mhrpos-capivasertib-pfs", "mhrpos-alpelisib-pfs", "mhrpos-no-dual-comparison"],
    assumptions: [{
      id: "effect-independent-of-other-mutation", kind: "modifier-independence",
      statement: "Applying each estimate to a tumour with both mutations assumes the other mutation and previous CDK4/6 exposure do not change the effect. The trials used different controls.",
      from: ["mhrpos-elacestrant-pfs", "mhrpos-capivasertib-pfs", "mhrpos-alpelisib-pfs"],
      bridges: ["esr1Mutation", "pi3kAktPten"], carries: "relative-effect", failsTo: "unknown-direction",
      untestedPer: "mhrpos-no-dual-comparison",
    }],
  },
];
