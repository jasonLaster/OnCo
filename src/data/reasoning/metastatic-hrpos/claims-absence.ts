import type { ClaimInput } from "@/lib/reasoning/argument";
import { dual, low } from "./situations";

// ClinicalTrials.gov v2 records screened by design, arms, status and results.
// PubMed ESearch records screened by title, with abstracts checked for candidate comparisons.
const on = "2026-12-11";
function registry(params: Record<string, string>, found: number, reading: string, ongoingTrials?: string[]) {
  const query = new URLSearchParams({ "query.cond": "breast cancer", ...params, countTotal: "true", pageSize: "100" });
  return { registry: "clinicaltrials.gov" as const, query: decodeURIComponent(query.toString().replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + query, on, found, reading, ongoingTrials };
}
function pubmed(drugs: string, found: number, reading: string, filter = "(randomized controlled trial[pt] OR random*[tiab])") {
  const query = drugs + " AND breast[tiab] AND " + filter;
  return { registry: "pubmed" as const, query, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query), on, found, reading };
}

const conjugates = "(trastuzumab deruxtecan[tiab] OR T-DXd[tiab]) AND (sacituzumab govitecan[tiab] OR SG[tiab])";

export const absenceClaims: ClaimInput[] = [
  {
    id: "mhrpos-no-adc-order", kind: "absence", situation: low,
    intervention: ["trastuzumab-deruxtecan", "sacituzumab-govitecan"], regimen: "tdxd-then-sg-vs-sg-then-tdxd",
    statement: "The searches found no reported randomised comparison establishing whether trastuzumab deruxtecan or sacituzumab govitecan should come first in HR-positive, HER2-low metastatic disease.",
    searches: [
      registry({ "query.intr": "trastuzumab deruxtecan AND sacituzumab govitecan", "query.term": '("sequencing" OR "sequence" OR "sequential")' }, 8,
        "NCT07368543 lists randomised allocation and plans to compare sequences, but was not yet recruiting and lists receptor cohorts as arms. NCT06665178 studies sacituzumab after trastuzumab deruxtecan in one arm. NCT06877416 is retrospective. None reports a randomised comparison of the two orders.",
        ["NCT07368543", "NCT06877416"]),
      pubmed(conjugates, 21,
        "The sequencing meta-analysis (PMID 43002259) included retrospective studies and identified confounding by tumour subtype. Other records include reviews and trials of different interventions. None reported randomisation to the two sequences."),
    ],
  },
  {
    id: "mhrpos-no-sg-predictor", kind: "absence", situation: low, intervention: ["sacituzumab-govitecan"],
    statement: "The searches found no prospective validation of a genomic predictor of benefit from sacituzumab govitecan after trastuzumab deruxtecan in ER-positive, HER2-low disease.",
    searches: [
      registry({ "query.intr": "trastuzumab deruxtecan AND sacituzumab govitecan" }, 21,
        "NCT06665178 is recruiting and compares altered genes in patients with longer and shorter progression-free survival on sacituzumab after trastuzumab deruxtecan. This is a single-arm search for markers. No prospective validation result was posted.", ["NCT06665178"]),
      pubmed(conjugates, 3,
        "A position statement and two observational reports. The sequential cohort in PMID 40440568 reports an association of PTEN loss with resistance to trastuzumab deruxtecan. It did not validate selection for subsequent sacituzumab.",
        "(sequenc*[tiab] OR sequential[tiab]) AND (genomic*[tiab] OR transcriptom*[tiab])"),
    ],
  },
  {
    id: "mhrpos-no-dual-comparison", kind: "absence", situation: dual,
    intervention: ["elacestrant"], comparator: ["capivasertib", "fulvestrant"],
    statement: "The searches found no reported randomised comparison of elacestrant alone with capivasertib plus fulvestrant after CDK4/6 inhibition in disease with both ESR1 and PIK3CA mutations.",
    searches: [
      registry({ "query.intr": "elacestrant AND capivasertib" }, 2,
        "NCT05826964 randomises the timing of a treatment change guided by circulating tumour DNA. NCT05563220 studies combinations including elacestrant with capivasertib without random allocation. Neither assigns these two competing regimens."),
      pubmed("elacestrant[tiab] AND capivasertib[tiab]", 3,
        "A narrative review and two evidence syntheses considered treatments after CDK4/6 inhibition. None reported the direct comparison in co-mutated disease."),
    ],
  },
];
