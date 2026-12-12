import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { cps20, perioperativeCps1, refractory } from "./situations";

const on = "2026-12-11";
const randomized = " AND (randomized[tiab] OR randomised[tiab] OR randomized controlled trial[pt])";
function pubmed(terms: string, found: number, reading: string) {
  const query = terms + randomized;
  return { registry: "pubmed" as const, on, query, found, reading, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query) };
}
function registry(params: Record<string, string>, found: number, reading: string, ongoingTrials?: string[]) {
  const paramsString = new URLSearchParams({
    "query.cond": "head and neck squamous cell carcinoma", ...params, "filter.advanced": "AREA[DesignAllocation]RANDOMIZED",
    countTotal: "true", pageSize: "100",
  }).toString();
  return {
    registry: "clinicaltrials.gov" as const, on, query: decodeURIComponent(paramsString.replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + paramsString, found, reading, ongoingTrials,
  };
}

const perioperativeQuery = '("KEYNOTE-689"[tiab] OR NCT03765918[si]) AND ("overall survival"[tiab])';

export const absenceClaims: ClaimInput[] = [
  {
    id: "hn-no-mono-vs-combo", kind: "absence", situation: cps20,
    intervention: arms.cross.comparator, comparator: arms.combo.intervention,
    statement: "These searches found no randomised comparison of pembrolizumab alone against pembrolizumab with platinum and fluorouracil in first-line recurrent or metastatic disease with a PD-L1 combined positive score of 20 or more.",
    searches: [
      pubmed('(head and neck[tiab] OR HNSCC[tiab]) AND pembrolizumab[tiab] AND (monotherapy[tiab] OR alone[tiab]) AND chemotherapy[tiab] AND ("PD-L1"[tiab] OR CPS[tiab])', 12,
        "The records are the KEYNOTE-048 reports, reviews, a cost-effectiveness model and a vaccine trial. One 2026 report rebuilt the two pembrolizumab arms from published curves and compared them after the fact. KEYNOTE-048 randomised both against cetuximab with chemotherapy and did not assign patients between them."),
      registry({ "query.intr": "pembrolizumab AND chemotherapy" }, 32,
        "No record randomises pembrolizumab alone against pembrolizumab with platinum and fluorouracil for a score of 20 or more. The nearest, NCT05721755, gives every participant pembrolizumab with chemotherapy first and then randomises radiotherapy. NCT06699212 uses pembrolizumab with or without chemotherapy as one investigator-chosen control arm."),
    ],
  },
  {
    id: "hn-no-nivo-vs-pembro", kind: "absence", situation: refractory,
    intervention: arms.nivolumab.intervention, comparator: arms.k040.intervention,
    statement: "These searches found no randomised comparison of nivolumab against pembrolizumab in recurrent or metastatic disease that progressed after platinum.",
    searches: [
      pubmed("(head and neck[tiab] OR HNSCC[tiab]) AND pembrolizumab[tiab] AND nivolumab[tiab]", 37,
        "The titles describe network meta-analyses, systematic reviews, safety pooling and narrative reviews. None reports assigning patients between nivolumab and pembrolizumab."),
      registry({ "query.intr": "pembrolizumab AND nivolumab" }, 6,
        "None of the six records compares the two antibodies: they cover radiotherapy with or without an anti-PD-1 antibody, a dosing-frequency study, a phase 1 study, route of administration, an anti-PD-1 add-on and treatment duration."),
    ],
  },
  {
    id: "hn-no-perioperative-os", kind: "absence", situation: perioperativeCps1,
    intervention: arms.perioperative.intervention, comparator: arms.perioperative.comparator,
    statement: "These searches found no report of overall survival for neoadjuvant and adjuvant pembrolizumab in resectable locally advanced head and neck cancer.",
    searches: [
      {
        registry: "pubmed", on, query: perioperativeQuery, found: 5, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(perioperativeQuery),
        reading: "The records are reviews, a meta-analysis of phase 3 trials and a comparison of KEYNOTE-689 with NIVOPOSTOP, judged from their titles. None is the trial's own report of survival.",
      },
      {
        registry: "clinicaltrials.gov", on, query: "NCT03765918", url: "https://clinicaltrials.gov/api/v2/studies/NCT03765918", found: 1,
        reading: "The registry lists overall survival, in all participants and by score, as a secondary outcome, with no results posted for it. The study is active and no longer recruiting.",
        ongoingTrials: ["NCT03765918"],
      },
    ],
  },
];
