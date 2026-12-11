import type { ClaimInput } from "@/lib/reasoning/argument";
import { highCps, low, later } from "./situations";

const on = "2026-12-11";
function registry(interventions: string, found: number, reading: string, ongoingTrials?: string[]) {
  const query = new URLSearchParams({
    "query.cond": "breast cancer", "query.intr": interventions, "filter.advanced": "AREA[DesignAllocation]RANDOMIZED",
    countTotal: "true", pageSize: "100",
  });
  return { registry: "clinicaltrials.gov" as const, on, query: `Breast cancer, randomized allocation, interventions ${interventions}`,
    url: `https://clinicaltrials.gov/api/v2/studies?${query}`, found, reading, ongoingTrials };
}
function pubmed(query: string, found: number, reading: string) {
  return { registry: "pubmed" as const, on, query, url: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}`, found, reading };
}

const adc = "sacituzumab govitecan AND trastuzumab deruxtecan";
const adcReports = pubmed("breast[tiab] AND sacituzumab[tiab] AND trastuzumab deruxtecan[tiab] AND randomized controlled trial[pt]", 2,
  "CALGB 40603 studied residual disease and tested conjugates in mouse models. TROPION-Breast01 tested datopotamab deruxtecan in hormone receptor-positive disease. Neither randomised the order or alternation of these drugs.");

export const absenceClaims: ClaimInput[] = [
  {
    id: "mtnbc-no-order-rct", kind: "absence", situation: low,
    statement: "These searches found no reported randomised comparison of sacituzumab govitecan followed at progression by trastuzumab deruxtecan versus the reverse order in HER2-low metastatic triple-negative disease.",
    searches: [
      registry(adc, 7, "No posted results. NCT07368543 is not yet recruiting. It lists both orders with up to one intervening therapy, but its arms describe receptor cohorts and its summary describes biomarker prioritisation. Random assignment to order is unclear. NCT07657130 compares an ADC before or after chemotherapy. ALTER alternates drugs.", ["NCT07368543"]),
      adcReports,
      pubmed("breast[tiab] AND sacituzumab[tiab] AND trastuzumab deruxtecan[tiab] AND (sequenc*[tiab] OR sequential[tiab]) AND randomized controlled trial[pt]", 0, "No indexed randomised trial report matched the additional sequencing terms."),
    ],
  },
  {
    id: "mtnbc-no-alternation-rct", kind: "absence", situation: later,
    statement: "These searches found no reported randomised comparison of alternating sacituzumab govitecan and trastuzumab deruxtecan against sacituzumab govitecan alone in advanced triple-negative disease.",
    searches: [
      registry(adc, 7, "ALTER (NCT07151586) is recruiting and directly tests alternation. No results were posted. Switching at progression is a different strategy.", ["NCT07151586"]),
      adcReports,
    ],
  },
  {
    id: "mtnbc-no-parp-io-rct", kind: "absence", situation: { ...highCps, germlineBrca: ["pathogenic-variant"] },
    statement: "These searches found no randomised first-line report comparing olaparib or talazoparib alone against pembrolizumab plus chemotherapy in high-CPS metastatic triple-negative disease with an inherited BRCA variant.",
    searches: [
      registry("(olaparib OR talazoparib) AND pembrolizumab", 10, "KEYLYNK-009 (NCT04191135) and NCT05174832 test therapy after induction. The other records concern early disease, local treatment or different drugs. No direct ongoing comparison was identified."),
      pubmed("breast[tiab] AND (olaparib[tiab] OR talazoparib[tiab]) AND pembrolizumab[tiab] AND randomized controlled trial[pt]", 1,
        "KEYLYNK-009 (PMID 41405563) randomised patients benefiting from initial pembrolizumab and chemotherapy. Both arms continued pembrolizumab."),
    ],
  },
];
