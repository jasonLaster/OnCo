import type { ClaimInput } from "@/lib/reasoning/argument";
import { first } from "./situations";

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
