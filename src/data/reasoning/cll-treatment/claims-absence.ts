import type { ClaimInput } from "@/lib/reasoning/argument";
import { cll, first, relapsed } from "./situations";

const on = "2026-12-11";
const randomizedPubmed = " AND randomized controlled trial[pt]";
function pubmed(terms: string, found: number, reading: string, suffix = randomizedPubmed) {
  const query = terms + suffix;
  return { registry: "pubmed" as const, on, query, found, reading, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query) };
}
function registry(params: Record<string, string>, found: number, reading: string, ongoingTrials?: string[]) {
  const paramsString = new URLSearchParams({
    "query.cond": "chronic lymphocytic leukemia", ...params, "filter.advanced": "AREA[DesignAllocation]RANDOMIZED",
    countTotal: "true", pageSize: "100",
  }).toString();
  return {
    registry: "clinicaltrials.gov" as const, on, query: decodeURIComponent(paramsString.replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + paramsString, found, reading, ongoingTrials,
  };
}

const btkiVersusVenetoclaxObinutuzumabSearches = [
  registry({ "query.intr": "venetoclax AND obinutuzumab AND (acalabrutinib OR zanubrutinib)" }, 8,
    "None of the eight records randomises a continuous second-generation covalent BTK inhibitor given alone against venetoclax with obinutuzumab. They include CELESTIAL-TNCLL (NCT06073821), which compares sonrotoclax with zanubrutinib against venetoclax with obinutuzumab, and a trial of acalabrutinib with venetoclax against venetoclax with obinutuzumab (NCT05057494)."),
  pubmed("(venetoclax[tiab] AND obinutuzumab[tiab]) AND (ibrutinib[tiab] OR acalabrutinib[tiab] OR zanubrutinib[tiab]) AND (chronic lymphocytic leukemia[tiab] OR CLL[tiab])", 6,
    "The records are the CLL13 primary and five-year reports, CLL17, AMPLIFY, GLOW and an indirect comparison. Only CLL17 randomises continuous treatment against fixed-duration treatment, and its continuous arm is ibrutinib."),
];

export const absenceClaims: ClaimInput[] = [
  {
    id: "cll-no-zanubrutinib-vs-acalabrutinib", kind: "absence", situation: cll,
    intervention: ["zanubrutinib"], comparator: ["acalabrutinib"],
    statement: "These searches found no randomised comparison of zanubrutinib against acalabrutinib in chronic lymphocytic leukaemia.",
    searches: [
      pubmed("(zanubrutinib[tiab] AND acalabrutinib[tiab]) AND (chronic lymphocytic leukemia[tiab] OR CLL[tiab])", 1,
        "The one record is an indirect comparison, not a randomised trial."),
      pubmed("(zanubrutinib[tiab] AND acalabrutinib[tiab]) AND (chronic lymphocytic leukemia[tiab] OR CLL[tiab])", 22,
        "The records are reviews, network meta-analyses, indirect comparisons and one reimbursement review. None reports assigning patients between zanubrutinib and acalabrutinib.",
        " AND (randomized[tiab] OR randomised[tiab])"),
      registry({ "query.intr": "zanubrutinib AND acalabrutinib" }, 4,
        "No record randomises zanubrutinib against acalabrutinib. One is a pirtobrutinib trial (NCT04666038), one compares acalabrutinib with investigator's choice in people with heart failure (NCT06651970), one concerns BTK inhibitor strategies in veterans (NCT06520098), and NCT07277231 compares sonrotoclax with zanubrutinib against venetoclax with acalabrutinib."),
    ],
  },
  {
    id: "cll-no-zanubrutinib-vs-venetoclax-obinutuzumab", kind: "absence", situation: first,
    intervention: ["zanubrutinib"], comparator: ["venetoclax", "obinutuzumab"],
    statement: "These searches found no randomised comparison of continuous zanubrutinib alone against fixed-duration venetoclax with obinutuzumab. The one randomised comparison of continuous with fixed-duration treatment, CLL17, used ibrutinib, and its overall survival is an immature secondary endpoint.",
    searches: btkiVersusVenetoclaxObinutuzumabSearches,
  },
  {
    id: "cll-no-acalabrutinib-vs-venetoclax-obinutuzumab", kind: "absence", situation: first,
    intervention: ["acalabrutinib"], comparator: ["venetoclax", "obinutuzumab"],
    statement: "These searches found no randomised comparison of continuous acalabrutinib alone against fixed-duration venetoclax with obinutuzumab. The one randomised comparison of continuous with fixed-duration treatment, CLL17, used ibrutinib, and its overall survival is an immature secondary endpoint.",
    searches: btkiVersusVenetoclaxObinutuzumabSearches,
  },
  {
    id: "cll-no-venetoclax-rituximab-vs-btk-inhibitor", kind: "absence", situation: relapsed,
    intervention: ["venetoclax", "rituximab"], comparator: ["zanubrutinib"],
    statement: "These searches found no randomised comparison of fixed-duration venetoclax with rituximab against a continuous BTK inhibitor alone in relapsed or refractory disease.",
    searches: [
      registry({ "query.intr": "venetoclax AND rituximab", "query.term": "relapsed OR refractory OR previously treated" }, 12,
        "None of the twelve records compares venetoclax with rituximab against a BTK inhibitor given alone. They add a drug to venetoclax with rituximab, or use that regimen as the control, as BRUIN CLL-322 (NCT04965493) does."),
      pubmed("(venetoclax[tiab] AND rituximab[tiab]) AND (ibrutinib[tiab] OR acalabrutinib[tiab] OR zanubrutinib[tiab] OR pirtobrutinib[tiab]) AND (relapsed[tiab] OR refractory[tiab]) AND (chronic lymphocytic leukemia[tiab] OR CLL[tiab])", 2,
        "The two records are BRUIN CLL-322, where pirtobrutinib is added to venetoclax with rituximab, and the four-year MURANO report, which compares venetoclax with rituximab against bendamustine with rituximab."),
    ],
  },
];
