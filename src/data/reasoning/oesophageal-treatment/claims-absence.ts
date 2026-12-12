import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { adeno, escc } from "./situations";

function searches(terms: string, interventions: string, reading: string): ClaimInput["searches"] {
  const on = "2026-12-11";
  const query = "(esophageal[tiab] OR oesophageal[tiab] OR gastroesophageal[tiab] OR ESCC[tiab]) AND " + terms +
    " AND (randomized[tiab] OR randomised[tiab] OR randomized controlled trial[pt])";
  const params = new URLSearchParams({
    "query.cond": "Esophageal Cancer", "query.intr": interventions,
    "filter.advanced": "AREA[DesignAllocation]RANDOMIZED", countTotal: "true", pageSize: "100",
  });
  return [
    { registry: "pubmed", on, query, found: 3, reading, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query) },
    { registry: "clinicaltrials.gov", on, found: 0, query: decodeURIComponent(params.toString().replaceAll("+", " ")),
      url: "https://clinicaltrials.gov/api/v2/studies?" + params,
      reading: "No randomised registration matched this combination of intervention terms. Different registry wording could miss a study." },
  ];
}

export const absenceClaims: ClaimInput[] = [
  {
    id: "oes-no-sequence", kind: "absence", situation: adeno,
    intervention: arms.eso.intervention, comparator: [...arms.cross.intervention, { kind: "strategy", id: "nivolumab-if-residual-after-r0" }],
    statement: "The searches found no randomised comparison of perioperative FLOT against CROSS with planned nivolumab for residual disease after surgery with clear margins.",
    searches: searches("FLOT[tiab] AND nivolumab[tiab] AND (chemoradiotherapy[tiab] OR chemoradiation[tiab] OR CROSS[tiab])",
      "FLOT AND nivolumab AND (radiation OR radiotherapy OR chemoradiotherapy OR paclitaxel)",
      "Two treatment reviews and a durvalumab reimbursement review did not report this comparison of complete strategies."),
  },
  {
    id: "oes-no-pembro-vs-dual", kind: "absence", situation: escc,
    intervention: arms.key.intervention, comparator: arms.ni.intervention,
    statement: "The searches found no first-line randomised trial comparing pembrolizumab plus chemotherapy directly with nivolumab plus ipilimumab in advanced squamous oesophageal cancer.",
    searches: searches("squamous[tiab] AND pembrolizumab[tiab] AND ipilimumab[tiab] AND nivolumab[tiab]",
      "pembrolizumab AND ipilimumab AND nivolumab AND (cisplatin OR fluorouracil OR chemotherapy)",
      "Two network meta-analyses and a clinical guideline discuss treatments across trials. None reports this direct randomisation."),
  },
];
