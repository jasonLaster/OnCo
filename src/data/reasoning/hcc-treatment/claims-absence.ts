import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { first, taceEligible } from "./situations";

const on = "2026-12-11";
type Combination = "im150" | "stride" | "cm9dw";
function comparison(a: Combination, b: Combination, statement: string, pubmedHits: number, found: number, reading: string): ClaimInput {
  const intervention = arms[a].intervention;
  const comparator = arms[b].intervention;
  const query = ["hepatocellular", ...intervention, ...comparator].map(term => term + "[tiab]").join(" AND ") + " AND randomized controlled trial[pt]";
  const params = new URLSearchParams({
    "query.cond": "Hepatocellular Carcinoma",
    "query.intr": intervention[0] + " AND " + (b === "stride" ? "tremelimumab" : "ipilimumab"),
    "filter.advanced": "AREA[DesignAllocation]RANDOMIZED", pageSize: "100", countTotal: "true",
  });
  return {
    id: "hcc-no-" + a + "-vs-" + b, kind: "absence", situation: first, intervention, comparator, statement,
    searches: [
      { registry: "pubmed", on, query, found: pubmedHits, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query),
        reading: pubmedHits ? "TRIPLET-HCC tests adding ipilimumab to atezolizumab plus bevacizumab." : "No indexed randomised trial matched all four drug names." },
      { registry: "clinicaltrials.gov", on, query: decodeURIComponent(params.toString().replaceAll("+", " ")),
        url: "https://clinicaltrials.gov/api/v2/studies?" + params, found, reading },
    ],
  };
}

const survivalQuery = '("EMERALD-1"[tiab] OR NCT03778957[si]) AND (hepatocellular[tiab] OR HCC[tiab]) AND (randomized controlled trial[pt] OR "overall survival"[Title])';
function survivalGap(arm: "emerald" | "emeraldDurva", id: string, addition: string): ClaimInput {
  return {
    id, kind: "absence", situation: taceEligible, ...arms[arm],
    statement: `The searches found no final overall survival result for adding ${addition} to chemoembolisation in EMERALD-1.`,
    searches: [
      { registry: "pubmed", on, query: survivalQuery, found: 1, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(survivalQuery),
        reading: "The randomised trial report deferred overall survival to a later publication." },
      { registry: "clinicaltrials.gov", on, query: "NCT03778957", url: "https://clinicaltrials.gov/api/v2/studies/NCT03778957", found: 1,
        reading: "The registry lists overall survival as a secondary outcome. The study is active, no longer recruiting and has no posted results.",
        ongoingTrials: ["NCT03778957"] },
    ],
  };
}

export const survivalGaps: ClaimInput[] = [
  survivalGap("emerald", "hcc-emerald-os-pending", "durvalumab and bevacizumab"),
  survivalGap("emeraldDurva", "hcc-emerald-durva-os-pending", "durvalumab alone"),
];

export const firstLineGaps: ClaimInput[] = [
  comparison("im150", "stride",
    "The searches found no randomised first-line comparison of atezolizumab plus bevacizumab against STRIDE.", 1, 5,
    "NCT06109272 leaves the control regimen to the investigator. HELIO-RT randomises radiation. Other studies test radiation with a treatment switch, radioembolisation combinations or rilvegostomig."),
  comparison("im150", "cm9dw",
    "The searches found no randomised first-line comparison of atezolizumab plus bevacizumab against nivolumab plus ipilimumab.", 0, 3,
    "NCT05665348 adds ipilimumab to the doublet. HELIO-RT tests radiation. The remaining study tests treatment duration."),
  comparison("stride", "cm9dw",
    "The searches found no randomised first-line comparison of STRIDE against nivolumab plus ipilimumab.", 0, 1,
    "Recruiting HELIO-RT (NCT07166406) allows both combinations in both arms. Randomisation determines whether radiation is added."),
];
