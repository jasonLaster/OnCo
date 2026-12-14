import batch from "../paper-results-fulltext-pool303-ang-pecoma-2026-12.json";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC4810029  e98f92f4d4ec27512e62527c7f4fac40c79bd1fb36f3a98c0f0c78ef57cab66b
// PMC2943767  ad8d87c9a78f71962037225340e42eada4f55c9d1073d55ee49a3a3fa16bb21f

// RTOG 0129 randomised radiotherapy fractionation in head and neck cancer. The HPV analysis was post hoc and in
// oropharyngeal cancer only. The situation vocabulary has no oropharynx dimension, so each statement names it.
// The PEComa report is three patients with no comparison group.
const chemoradiation: Situation = { cancer: "head-and-neck", hnsccPathway: ["definitive-radiotherapy"], hnsccCisplatinFitness: ["eligible"] };
const radiotherapy = (qualifier: string): InterventionItem => ({ kind: "radiotherapy", id: "definitive-radiotherapy", qualifier });
const prognosisDesign = {
  slice: "hnscc-treatment", population: chemoradiation,
  intervention: ["cisplatin", radiotherapy("either fractionation")], comparatorKind: "none" as const,
};

export const pool303 = definePool({
  pool: 303, results: batch, prefix: "p303-",
  additions: {
    "hnscc-treatment": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p303-ang-all", trial: "rtog-0129", n: 721, description: "RTOG 0129 eligible randomised patients with stage III or IV head and neck squamous cell carcinoma" },
        { id: "p303-ang-opc", trial: "rtog-0129", n: 433, containedIn: "p303-ang-all", description: "RTOG 0129 patients with oropharyngeal cancer" },
        { id: "p303-ang-hpv-known", trial: "rtog-0129", n: 323, containedIn: "p303-ang-opc", description: "Oropharyngeal cancer with tumour HPV status determined" },
        { id: "p303-ang-hpvpos", trial: "rtog-0129", n: 206, containedIn: "p303-ang-hpv-known", description: "HPV-positive oropharyngeal cancer" },
        { id: "p303-ang-hpvneg", trial: "rtog-0129", n: 117, containedIn: "p303-ang-hpv-known", description: "HPV-negative oropharyngeal cancer" },
        { id: "p303-ang-p16", trial: "rtog-0129", containedIn: "p303-ang-opc", description: "Oropharyngeal cancer with p16 expression assessed" },
        { id: "p303-ang-complete", trial: "rtog-0129", n: 266, containedIn: "p303-ang-hpv-known", description: "Oropharyngeal cancer with HPV status and pack-years recorded" },
      ],
    },
    "soft-tissue-sarcoma": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p303-peco", n: 3, description: "Three consecutive patients with metastatic PEComa treated off label with sirolimus" },
        { id: "p303-peco-patient-1", n: 1, containedIn: "p303-peco", description: "PEComa case series, patient 1" },
        { id: "p303-peco-patient-2", n: 1, containedIn: "p303-peco", description: "PEComa case series, patient 2" },
        { id: "p303-peco-patient-3", n: 1, containedIn: "p303-peco", description: "PEComa case series, patient 3" },
      ],
    },
  },
  designs: {
    fractionation: {
      slice: "hnscc-treatment", population: chemoradiation,
      intervention: ["cisplatin", radiotherapy("accelerated fractionation with concomitant boost")],
      comparator: ["cisplatin", radiotherapy("standard fractionation")], comparatorKind: "active",
    },
    prognosis: prognosisDesign,
    pecoma: { slice: "soft-tissue-sarcoma", population: { cancer: "pecoma" }, intervention: ["sirolimus"], comparator: [], comparatorKind: "none" },
  },
  limits: {
    fractionation: "This trial compared two radiotherapy schedules, and both groups received cisplatin. It did not show a clear difference in survival, which does not prove the schedules are equal.",
    toxicity: "These are overall rates of serious harm in each radiotherapy group. A difference that is not clear does not prove the harms are the same.",
    hpv: "This was an analysis added after the trial was designed, in oropharyngeal cancer with tumour available. HPV status was not assigned at random, and the results describe outlook, not which treatment to choose.",
    model: "These risk groups were built from this same trial population and the authors said they needed checking in other patients.",
    pecoma: "These were three patients treated off label, with no comparison group and no standard response criteria stated. Responses in two of them did not last.",
  },
  readings: [
    ["ang-hr-arm-all", "fractionation", "overall-survival", "fractionation", "In RTOG 0129, accelerated radiotherapy with cisplatin did not clearly change the risk of death compared with standard radiotherapy with cisplatin."],
    ["ang-tox-acute", "fractionation", "adverse-event", "toxicity", "In RTOG 0129, serious short-term side effects were common with both radiotherapy schedules given with cisplatin."],
    ["ang-tox-late", "fractionation", "adverse-event", "toxicity", "In RTOG 0129, some people in both radiotherapy groups had serious late side effects."],
    ["ang-adj-os-hpv-cc", "prognosis", "overall-survival", "hpv", "In RTOG 0129, people with HPV-positive oropharyngeal cancer had a lower risk of death than people with HPV-negative oropharyngeal cancer, after adjusting for other factors."],
    ["ang-adj-pfs-hpv-cc", "prognosis", "progression-free-survival", "hpv", "In RTOG 0129, people with HPV-positive oropharyngeal cancer had a lower risk of relapse or death than people with HPV-negative oropharyngeal cancer, after adjusting for other factors."],
    ["ang-hr-p16-os-adj", "prognosis", "overall-survival", "hpv", "In RTOG 0129, a positive p16 test in oropharyngeal cancer went with a lower risk of death after adjusting for other factors."],
    ["ang-rpa-os3", "prognosis", "overall-survival", "model", "In RTOG 0129, survival of oropharyngeal cancer differed between risk groups built from HPV status, smoking history and cancer stage."],
    ["peco-response", "pecoma", "objective-response", "pecoma", "All three people in an early report of metastatic PEComa had some tumour shrinkage on scans with sirolimus."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.id === "p303-ang-hr-arm-all" ? "effect" : r.id === "p303-peco-response" ? "rate" : "prognosis",
    inference: r => r.endpointType === "safety" ? "rate-description" : r.id === "p303-ang-hr-arm-all" ? "randomized-comparison" : r.id === "p303-peco-response" ? "single-arm" : "prognostic-association",
    uncontrolled: { when: r => r.id === "p303-peco-response", note: "There was no comparison group. " },
  },
});
