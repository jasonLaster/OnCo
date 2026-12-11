import type { ClaimInput } from "@/lib/reasoning/argument";
import { DEEP, INVASIVE, T1B } from "./situations";

const on = "2026-12-11";
const registry = (query: string, found: number, reading: string, ongoingTrials?: string[]) => ({
  registry: "clinicaltrials.gov" as const, query, on, found, reading, ongoingTrials,
  url: `https://clinicaltrials.gov/api/v2/studies?query.term=${encodeURIComponent(query)}&countTotal=true&pageSize=100`,
});
const pubmed = (query: string, found: number, reading: string) => ({
  registry: "pubmed" as const, query, on, found, reading,
  url: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}`,
});

export const absenceClaims: ClaimInput[] = [
  {
    id: "igbc-t1b-trial", kind: "absence", situation: T1B,
    statement: "These searches found no randomised comparison of completion surgery with observation for incidental T1b disease.",
    searches: [
      registry('"gallbladder cancer" AND "T1b"', 1, "NCT06061744 compares approaches to radical surgery observationally. It has no observation arm."),
      pubmed("gallbladder[tiab] AND T1b[tiab] AND cholecystectomy[tiab] AND (randomized controlled trial[pt] OR random*[tiab])", 8,
        "The records included reviews, guidance and observational studies. One random split was for nomogram validation. Cho included non-randomised cohorts. None assigned the operation at random."),
    ],
  },
  {
    id: "igbc-timing-trial", kind: "absence", situation: INVASIVE,
    statement: "These searches found no trial randomly assigning the interval to completion surgery while keeping other treatment the same.",
    searches: [
      registry('"gallbladder cancer" AND "re-resection"', 4, "NCT05114369 studied timing observationally. Two records were withdrawn. OPT-IN changes chemotherapy sequencing, so it cannot isolate waiting time."),
      pubmed("gallbladder[tiab] AND incidental[tiab] AND (reresection[tiab] OR re-resection[tiab] OR revision surgery[tiab]) AND (timing[tiab] OR interval[tiab]) AND (randomized controlled trial[pt] OR random*[tiab])", 0,
        "No record matched these interval, surgery and randomisation terms."),
    ],
  },
  {
    id: "igbc-opt-in", kind: "absence", situation: DEEP,
    statement: "The searches found no OPT-IN overall survival result for chemotherapy before and after re-resection versus after re-resection alone.",
    searches: [
      registry('"incidental gallbladder cancer" OR "incidental gallbladder carcinoma"', 12,
        "OPT-IN is active, no longer recruiting, with no posted results. It requires incidental T2 or T3 and excludes T1b. GAIN is a separate completed study.", ["NCT04559139"]),
      pubmed("NCT04559139 OR (EA2197[tiab] AND gallbladder[tiab])", 0, "Neither trial identifier matched a PubMed report in this search."),
    ],
  },
];
