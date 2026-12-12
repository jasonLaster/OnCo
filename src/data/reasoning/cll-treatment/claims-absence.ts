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
  {
    id: "cll-no-randomised-double-exposed", kind: "absence", situation: { ...relapsed, cllPriorTargeted: ["btk-inhibitor-and-venetoclax-exposed"] },
    intervention: [{ kind: "strategy", id: "any-treatment-after-btk-inhibitor-and-venetoclax" }], comparator: [{ kind: "strategy", id: "investigator-choice-after-btk-inhibitor-and-venetoclax" }],
    statement: "These searches found no completed randomised comparison of treatments in chronic lymphocytic leukaemia after both a BTK inhibitor and venetoclax. No option here applies to that situation, and the evidence cited for neighbouring groups does not cover it.",
    searches: [
      registry({ "query.term": "(prior OR previously) AND venetoclax AND (BTK OR ibrutinib OR acalabrutinib OR zanubrutinib) AND (refractory OR relapsed)" }, 6,
        "None of the six records, read by title and eligibility, compares treatments in people given both drug classes. The three first-line trials are CLL13 (NCT02950051), CLL17 (NCT04608318) and GLOW (NCT02910583). NCT05091424 requires progression on a BTK inhibitor and excludes venetoclax in the previous twelve months. NCT06708897 has a part for people given a BTK inhibitor and venetoclax, but its title names one new drug and no comparator, and NCT07014917 concerns first-line venetoclax with acalabrutinib."),
      registry({ "query.intr": "pirtobrutinib OR lisocabtagene maraleucel OR liso-cel" }, 11,
        "The one record that requires both a BTK inhibitor and venetoclax before randomisation, a trial of lisocabtagene maraleucel against investigator's choice (NCT06205290), is withdrawn. The trials that require a covalent BTK inhibitor (NCT04666038, NCT06973187, NCT07516093, NCT07342478, NCT06588478) do not, in the criteria read, require earlier venetoclax. NCT04965493 is BRUIN CLL-322, which compares pirtobrutinib added to venetoclax with rituximab against venetoclax with rituximab. The other four concern, by title, Richter transformation, advanced blood cancers, untreated disease, or pirtobrutinib against ibrutinib."),
      pubmed('(venetoclax[tiab] AND (ibrutinib[tiab] OR acalabrutinib[tiab] OR zanubrutinib[tiab] OR "BTK inhibitor"[tiab])) AND (double-refractory[tiab] OR "double exposed"[tiab] OR "double-exposed"[tiab] OR "double refractory"[tiab] OR "BTK inhibitor and venetoclax"[tiab] OR "BTKi and BCL2i"[tiab]) AND (chronic lymphocytic leukemia[tiab] OR CLL[tiab])', 0,
        "No randomised trial report was found for this population."),
    ],
  },
];
