import type { ClaimInput } from "@/lib/reasoning/argument";
import { LOW, SUPERFICIAL } from "./situations";

// ClinicalTrials.gov v2 and PubMed ESearch, with returned titles and available abstracts checked through Europe PMC.
function searches(term: string, found: number, nct: string, registryReading: string, query: string, hits: number, reading: string) {
  const on = "2026-12-11";
  const params = new URLSearchParams({
    "query.cond": "Basal Cell Carcinoma", "query.term": term,
    "filter.advanced": "AREA[DesignAllocation]RANDOMIZED", countTotal: "true", pageSize: "100",
  });
  return [
    { registry: "clinicaltrials.gov" as const, query: params.toString(), url: `https://clinicaltrials.gov/api/v2/studies?${params}`,
      on, found, reading: registryReading, ongoingTrials: [nct] },
    { registry: "pubmed" as const, query, url: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}`, on, found: hits, reading },
  ];
}

export const absenceClaims: ClaimInput[] = [
  {
    id: "bcc-watch-satisfaction", kind: "absence", situation: LOW,
    statement: "These searches found no reported randomized comparison of satisfaction after a year of surveillance versus usual treatment in older adults with low-risk BCC.",
    searches: searches('"active surveillance"', 7, "NCT06539468",
      "Part B measures satisfaction at week 52. Active, no longer recruiting, no results posted. NCT05110924 terminated without posted results. The other records concern advanced cancer, prevention or drug studies.",
      '"basal cell carcinoma"[tiab] AND ("active surveillance"[tiab] OR "watchful waiting"[tiab]) AND (satisfaction[tiab] OR randomized[tiab] OR randomised[tiab])', 1,
      "The only hit was a systematic review of observational management, with no randomized satisfaction comparison."),
  },
  {
    id: "bcc-short-course-clearance", kind: "absence", situation: SUPERFICIAL, intervention: ["fluorouracil"],
    statement: "These searches found no randomized three-year clearance result for short-course fluorouracil plus calcipotriene versus standard fluorouracil for superficial BCC.",
    searches: searches("calcipotriene OR calcipotriol", 1, "NCT05381597",
      "Recruiting without posted results. The study compares 7 to 14 days of combination cream against 28 days of fluorouracil and includes squamous cell carcinoma in situ as well as superficial BCC. Clearance is assessed at 3 months and 3 years.",
      '"basal cell carcinoma"[tiab] AND (calcipotriene[tiab] OR calcipotriol[tiab]) AND (fluorouracil[tiab] OR 5-FU[tiab])', 6,
      "An expert panel and correspondence, two reviews, a porokeratosis reference and a prevention study. Prevention after treating actinic keratoses does not measure clearance of an existing BCC."),
  },
];
