import type { ClaimInput } from "@/lib/reasoning/argument";
import { firstYear, first } from "./situations";

const on = "2026-12-11";
const query = "endometrial[tiab] AND ((dostarlimab[tiab] AND pembrolizumab[tiab]) OR (durvalumab[tiab] AND (dostarlimab[tiab] OR pembrolizumab[tiab]))) AND randomized controlled trial[pt]";

// Search each pair independently, without requiring olaparib or a particular
// recruitment status. Inspect the actual arms before naming an ongoing trial.
function registry(pair: string, found: number, reading: string) {
  const params = new URLSearchParams({ "query.cond": "endometrial cancer", "query.intr": pair, pageSize: "100", countTotal: "true" });
  return {
    registry: "clinicaltrials.gov" as const, on, found, reading,
    query: decodeURIComponent(params.toString().replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + params,
  };
}

export const noComparison: ClaimInput = {
  id: "gyn-no-head-to-head", kind: "absence", situation: first,
  statement: "The searches found no randomised trial comparing first-line dostarlimab, pembrolizumab or durvalumab with carboplatin and paclitaxel against one another, including the strategy with olaparib during durvalumab maintenance.",
  searches: [
    { registry: "pubmed", on, query, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query),
      found: 0, reading: "No indexed randomised controlled trial matched the paired drug names." },
    registry("dostarlimab AND pembrolizumab", 2,
      "Recruiting NCT07867002 tests maintenance duration. Recruiting NCT07684599 tests adding mocertatug rezetecan to maintenance. Neither assigns the choice between checkpoint inhibitors."),
    registry("dostarlimab AND durvalumab", 0, "No study listed both interventions."),
    registry("pembrolizumab AND durvalumab", 1, "NCT04631731 studies toxicity across treatment groups and does not randomise between these regimens."),
  ],
};

const gy018Query = '(NCT03914612[si] OR "NRG-GY018"[tiab] OR "KEYNOTE-868"[tiab]) AND "overall survival"[tiab]';
const duoQuery = '(NCT04269200[si] OR "DUO-E"[tiab]) AND "overall survival"[tiab]';
function pending(id: string, arm: "gy018" | "duo", statement: string, query: string, found: number, pubmedReading: string, nct: string, registryReading: string): ClaimInput {
  return {
    id, kind: "absence", situation: firstYear,
    intervention: arm === "gy018" ? ["pembrolizumab", "carboplatin", "paclitaxel"] : ["durvalumab", "carboplatin", "paclitaxel"],
    comparator: ["carboplatin", "paclitaxel"], statement,
    searches: [
      { registry: "pubmed", on, query, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query), found, reading: pubmedReading },
      { registry: "clinicaltrials.gov", on, query: nct, url: "https://clinicaltrials.gov/api/v2/studies/" + nct, found: 1, reading: registryReading, ongoingTrials: [nct] },
    ],
  };
}

export const osPending: ClaimInput[] = [
  pending("gyn-gy018-os-pending", "gy018",
    "The searches found no mature overall survival result for pembrolizumab with chemotherapy in NRG-GY018. The one report of survival calls it immature.",
    gy018Query, 10,
    "One record is the trial's own report of key secondary endpoints, which describes overall survival as immature. The others are reviews, a meta-analysis, a society statement, a news commentary and a different randomised phase 2 study, judged from their titles.",
    "NCT03914612",
    "The registry lists overall survival as a secondary outcome. The study is active, no longer recruiting, with its completion date estimated for September 2027."),
  pending("gyn-duo-os-pending", "duo",
    "The searches found no mature overall survival result for durvalumab with or without olaparib in DUO-E. The primary report gives an interim estimate.",
    duoQuery, 6,
    "One record is the primary report, which gives interim overall survival at about 28% maturity. The others are reviews, an individual patient data meta-analysis and a design paper for another trial, judged from their titles.",
    "NCT04269200",
    "The registry lists overall survival as a secondary outcome. The study is active, no longer recruiting, with its completion date estimated for April 2027."),
];
