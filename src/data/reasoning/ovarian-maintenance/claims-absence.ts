import type { ClaimInput } from "@/lib/reasoning/argument";
import { mutated, response, withHrd } from "./situations";

const on = "2026-12-11";
function pubmed(query: string, found: number, reading: string) {
  return { registry: "pubmed" as const, query, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query), on, found, reading };
}
function registry(params: Record<string, string>, found: number, reading: string, ongoingTrials?: string[]) {
  const query = new URLSearchParams({ "query.cond": "ovarian cancer", ...params, countTotal: "true", pageSize: "100" }).toString();
  return { registry: "clinicaltrials.gov" as const, query: decodeURIComponent(query.replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + query, on, found, reading, ongoingTrials };
}
const randomized = "AREA[DesignAllocation]RANDOMIZED";
const firstLine = ' AND maintenance[tiab] AND ("first-line"[tiab] OR "newly diagnosed"[tiab]) AND randomized controlled trial[pt]';
const olaBev = { "query.intr": "olaparib AND bevacizumab", "filter.advanced": randomized };

export const absenceClaims: ClaimInput[] = [
  {
    id: "ovarian-no-head-to-head", kind: "absence", situation: mutated, intervention: ["olaparib"], comparator: ["niraparib"],
    statement: "The searches found no reported randomised head-to-head comparison of olaparib and niraparib as first-line maintenance in BRCA-mutated ovarian cancer.",
    searches: [
      registry({ "query.intr": "olaparib AND niraparib", "filter.advanced": randomized }, 2,
        "NCT06915025 lists both maintenance drugs in both arms and randomises IMNN-001. NCT07550205 studies insomnia interventions."),
      pubmed("ovarian[tiab] AND olaparib[tiab] AND niraparib[tiab]" + firstLine, 1,
        "The AGO-OVAR 28 design paper compares strategies with and without bevacizumab. Both include niraparib."),
    ],
  },
  {
    id: "ovarian-no-add-bev-to-ola", kind: "absence", situation: mutated, intervention: ["olaparib", "bevacizumab"], comparator: ["olaparib"],
    statement: "The searches found no randomised result comparing olaparib plus bevacizumab directly with olaparib alone for first-line maintenance in BRCA-mutated disease.",
    searches: [
      registry(olaBev, 10, "PAOLA-1 continued bevacizumab in both arms. NCT06580314 varies duration, NCT07647653 varies the PARP inhibitor and the other records address different strategies or settings."),
      pubmed("ovarian[tiab] AND olaparib[tiab] AND bevacizumab[tiab]" + firstLine, 19,
        "The SOLO1 versus PAOLA-1 analysis is an adjusted indirect comparison. The PAOLA-1 reports, immunotherapy studies and other records provide no randomised olaparib-only comparison."),
    ],
  },
  {
    id: "ovarian-no-shorter-ola", kind: "absence", situation: withHrd(response), intervention: ["olaparib"],
    statement: "The searches found no randomised result establishing whether one year of first-line olaparib preserves progression-free survival compared with two years.",
    searches: [
      registry(olaBev, 10, "NCT06580314 is recruiting and randomises duration with optional bevacizumab in BRCA-mutated or HRD-positive disease. None of the records reported this comparison.", ["NCT06580314"]),
      pubmed('ovarian[tiab] AND olaparib[tiab] AND maintenance[tiab] AND (duration[tiab] OR "one year"[tiab] OR "1 year"[tiab] OR NCT06580314[si] OR NCT06580314[tiab]) AND randomized controlled trial[pt]', 10,
        "PubMed dropped the unmatched registry identifier. The returned reports include SOLO1, recurrent disease and a niraparib trial design. None randomised olaparib duration."),
    ],
  },
  {
    id: "ovarian-no-bev-with-niraparib", kind: "absence", situation: response, intervention: ["niraparib", "bevacizumab"], comparator: ["niraparib"],
    statement: "The searches found no reported randomised first-line progression-free survival comparison of niraparib maintenance strategies with and without bevacizumab begun during chemotherapy.",
    searches: [
      registry({ "query.term": "AREA[InterventionName]niraparib AND AREA[InterventionName]bevacizumab AND maintenance AND " + randomized }, 3,
        "NCT05009082 and NCT05183984 are recruiting and randomise the whole strategy, including chemotherapy. NCT03574779 does not test that contrast.", ["NCT05009082", "NCT05183984"]),
      pubmed("ovarian[tiab] AND niraparib[tiab] AND bevacizumab[tiab] AND maintenance[tiab] AND randomized controlled trial[pt]", 6,
        "AGO-OVAR 28 reports the design. AVANOVA2 studied recurrence. The other reports concern chemotherapy duration, immunotherapy or recurrent disease."),
    ],
  },
];
