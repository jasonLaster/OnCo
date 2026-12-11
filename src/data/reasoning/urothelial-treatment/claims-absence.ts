import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { afterCystectomy, cis, uro } from "./situations";

const on = "2026-12-11";
const randomized = " AND (randomized[tiab] OR randomised[tiab] OR randomized controlled trial[pt])";
function pubmed(terms: string, found: number, reading: string) {
  const query = terms + randomized;
  return { registry: "pubmed" as const, on, query, found, reading, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query) };
}
function registry(params: Record<string, string>, found: number, reading: string, ongoingTrials?: string[]) {
  const paramsString = new URLSearchParams({
    "query.cond": "urothelial", ...params, "filter.advanced": "AREA[DesignAllocation]RANDOMIZED",
    countTotal: "true", pageSize: "100",
  }).toString();
  return {
    registry: "clinicaltrials.gov" as const, on, query: decodeURIComponent(paramsString.replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + paramsString, found, reading, ongoingTrials,
  };
}

export const absenceClaims: ClaimInput[] = [
  {
    id: "uro-no-head-to-head", kind: "absence", situation: cis,
    intervention: arms.ev.intervention, comparator: arms.cm901.intervention,
    statement: "The searches found no randomised first-line comparison of enfortumab vedotin plus pembrolizumab against nivolumab plus gemcitabine and cisplatin in cisplatin-eligible advanced urothelial cancer.",
    searches: [
      pubmed("urothelial[tiab] AND enfortumab[tiab] AND pembrolizumab[tiab] AND nivolumab[tiab]", 7,
        "Reviews, indirect comparisons and real-world analyses did not assign patients between these regimens."),
      registry({ "query.intr": "enfortumab AND nivolumab" }, 1,
        "NCT07720284 lists both regimens' component drugs as options in a single control arm after surgery."),
    ],
  },
  {
    id: "uro-no-switch", kind: "absence", situation: { ...afterCystectomy, phase: ["post-neoadjuvant"], neoadjuvantImmunotherapy: ["given"] },
    intervention: ["nivolumab"], comparator: ["durvalumab"],
    statement: "After durvalumab with chemotherapy before cystectomy, the searches found no completed randomised comparison of switching to nivolumab against continuing durvalumab.",
    searches: [
      pubmed("bladder[tiab] AND durvalumab[tiab] AND nivolumab[tiab] AND cystectomy[tiab]", 2,
        "A network meta-analysis and a systematic review compared strategies across trials."),
      registry({ "query.intr": "durvalumab AND nivolumab" }, 2,
        "NCT04637594 studies treatment duration. Recruiting NCT07720284 compares new adjuvant regimens with usual care and does not randomise between the usual care options."),
    ],
  },
  {
    id: "uro-no-second-line", kind: "absence",
    situation: { ...uro, phase: ["metastatic-later-line"], urothelialFirstLine: ["ev-pembrolizumab"] },
    statement: "The searches found no reported randomised comparison establishing which second-line treatment works best after progression on first-line enfortumab vedotin plus pembrolizumab.",
    searches: [
      pubmed('urothelial[tiab] AND enfortumab[tiab] AND pembrolizumab[tiab] AND ("second-line"[tiab] OR "subsequent therapy"[tiab])', 3,
        "Two reviews and a first-line comparison of enfortumab with or without pembrolizumab provided no randomised second-line answer."),
      registry({ "query.term": "AREA[EligibilityCriteria]enfortumab" }, 16,
        "NCT04579224 tests eribulin regimens after prior enfortumab. NCT06524544 compares sacituzumab govitecan plus pembrolizumab with chemotherapy. NCT07087860 tests plasma exchange and retreatment. These ongoing studies allow broader treatment histories. NCT07460245 will randomise maintenance only after second-line platinum.",
        ["NCT04579224", "NCT06524544", "NCT07087860"]),
    ],
  },
];
