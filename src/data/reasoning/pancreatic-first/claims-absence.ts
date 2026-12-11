import type { ClaimInput } from "@/lib/reasoning/argument";
import { MET, RESECTABLE, goodPS } from "./situations";

// Counts from ClinicalTrials.gov v2 and PubMed ESearch. An ongoing trial belongs
// only to the question its arms could answer. A search with no match proves no equivalence.
const on = "2026-12-11";
const registry = (query: string, found: number, reading: string, ongoingTrials?: string[]) => ({
  registry: "clinicaltrials.gov" as const, on, query, found, reading, ongoingTrials,
  url: `https://clinicaltrials.gov/api/v2/studies?query.term=${encodeURIComponent(query)}&countTotal=true&pageSize=100`,
});
const literature = (query: string, found: number, reading: string) => ({
  registry: "pubmed" as const, on, query, found, reading,
  url: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}`,
});

export const absenceClaims: ClaimInput[] = [
  {
    id: "panc-await-sequence", kind: "absence", situation: RESECTABLE, intervention: ["folfirinox"], comparator: ["folfirinox"],
    statement: "The searches found no overall survival results from Alliance A021806 or PREOPANC-3 comparing perioperative with entirely postoperative modified FOLFIRINOX in resectable disease.",
    searches: [
      registry("NCT04340141 OR NCT04927780", 2, "Both trials are active, no longer recruiting, with overall survival as the primary outcome and no results posted.", ["NCT04340141", "NCT04927780"]),
      literature('NCT04340141 OR NCT04927780 OR A021806 OR "PREOPANC-3"', 4, "Two articles discuss treatment sequencing, one describes the Alliance design and one is the PREOPANC-3 protocol. PubMed did not index the Alliance registry number in this search, so the trial name matters."),
    ],
  },
  {
    id: "panc-no-triplet-comparison", kind: "absence", situation: goodPS(MET), intervention: ["nalirifox"], comparator: ["folfirinox"],
    statement: "The searches found no reported randomized first-line comparison of NALIRIFOX against conventional or modified FOLFIRINOX alone in metastatic pancreatic cancer.",
    searches: [
      registry("pancreatic AND NALIRIFOX AND (FOLFIRINOX OR mFOLFIRINOX) AND AREA[DesignAllocation]RANDOMIZED", 3,
        "The protocols involve AK104, setidegrasib or adaptive radiation in locally advanced disease. None reports the comparison of the two chemotherapy regimens alone."),
      literature("NALIRIFOX AND (mFOLFIRINOX OR FOLFIRINOX) AND randomized controlled trial[pt]", 0,
        "No indexed randomized trial matched. Publication-type indexing can lag."),
      literature("NALIRIFOX[Title] AND FOLFIRINOX[Title]", 5,
        "Three evidence syntheses including one on second-line treatment, a propensity-matched study and a commentary. None assigned the two regimens head to head."),
    ],
  },
  {
    id: "panc-await-ras", kind: "absence", situation: MET, intervention: ["daraxonrasib", "gemcitabine-nab-paclitaxel"], comparator: ["gemcitabine-nab-paclitaxel"],
    statement: "The searches found no randomized first-line results from RASolute-303 for adding daraxonrasib to gemcitabine and nab-paclitaxel.",
    searches: [
      registry("daraxonrasib AND first-line AND metastatic pancreatic", 3,
        "RASolute 303 is recruiting with no results posted. It also tests daraxonrasib alone. The other records concern a dual RAS regimen and a study of navlimetostat.", ["NCT07491445"]),
      literature("daraxonrasib AND pancreatic AND randomized controlled trial[pt]", 1,
        "The randomized publication concerns previously treated metastatic disease (RASolute 302), a different line of therapy."),
      literature('("RASolute 303" OR "RASolute-303" OR NCT07491445) AND pancreatic', 1,
        "The article describes ongoing first-line trials and the three treatment groups. It gives no randomized outcome for this comparison. PubMed matched the trial name only."),
    ],
  },
];
