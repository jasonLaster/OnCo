import type { ClaimInput } from "@/lib/reasoning/argument";
import { csccm } from "./cohorts";
import * as s from "./situations";

export const checkedOn = "2026-12-12";

const fields = "NCTId,BriefTitle,InterventionName,ArmGroupLabel,DesignAllocation,StudyType,Phase,OverallStatus";
type Search = NonNullable<ClaimInput["searches"]>[number];

function registry(condition: string, interventions: string, found: number, reading: string, term?: string, ongoingTrials?: string[]): Search {
  const query = "query.cond=" + condition + "&query.intr=" + interventions + (term ? "&query.term=" + term : "");
  return {
    registry: "clinicaltrials.gov", on: checkedOn, query, found, reading,
    url: "https://clinicaltrials.gov/api/v2/studies?" + query.replaceAll(" ", "+").replaceAll("[", "%5B").replaceAll("]", "%5D")
      + "&countTotal=true&pageSize=1000&fields=" + encodeURIComponent(fields),
    ...(ongoingTrials && { ongoingTrials }),
  };
}

function pubmed(query: string, found: number, reading: string): Search {
  return { registry: "pubmed", on: checkedOn, query, found, reading, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query) };
}

export const csccGap: ClaimInput = {
  id: csccm("no-cemiplimab-vs-pembrolizumab"), kind: "absence", situation: s.advanced,
  intervention: ["cemiplimab"], comparator: ["pembrolizumab"],
  statement: "The dated registry and literature searches found no randomised comparison of cemiplimab against pembrolizumab in advanced skin squamous cell carcinoma.",
  searches: [
    registry("cutaneous squamous cell carcinoma", "cemiplimab AND pembrolizumab", 3,
      "The records study photoimmunotherapy, exercise during immunotherapy, and a stopped injection combination. None assigns people to one antibody or the other."),
    pubmed('cemiplimab AND pembrolizumab AND ("cutaneous squamous" OR "squamous cell carcinoma, skin") AND randomized controlled trial[pt]', 0,
      "No randomised publication comparing the two was returned."),
  ],
};

export const merkelGap: ClaimInput = {
  id: csccm("no-avelumab-vs-pembrolizumab"), kind: "absence", situation: s.metastaticFirst,
  intervention: ["avelumab"], comparator: ["pembrolizumab"],
  statement: "The dated registry and literature searches found no randomised comparison of avelumab against pembrolizumab as first systemic treatment for metastatic Merkel cell carcinoma.",
  searches: [
    registry("Merkel cell carcinoma", "avelumab AND pembrolizumab", 7,
      "The records are combination, cell therapy, injection and exercise studies. None assigns people to avelumab or pembrolizumab for comparison."),
    registry("Merkel cell carcinoma", "retifanlimab AND (avelumab OR pembrolizumab)", 1,
      "The single record is a stopped single-arm study of a radioactive drug. It compares neither antibody with retifanlimab."),
    pubmed("avelumab AND pembrolizumab AND Merkel[tiab] AND randomized controlled trial[pt]", 0,
      "No randomised publication comparing the two was returned."),
  ],
};

export const adjuvantGap: ClaimInput = {
  id: csccm("adjuvant-merkel-pending"), kind: "absence", situation: s.resectedMcc,
  intervention: ["pembrolizumab"], comparator: [{ kind: "observation", id: "observation" }],
  statement: "The searches found a single published randomised report of an adjuvant checkpoint inhibitor in Merkel cell carcinoma, the interim nivolumab report; the searches found no published results from the larger trials of pembrolizumab and avelumab.",
  searches: [
    registry("Merkel cell carcinoma", "pembrolizumab OR avelumab OR nivolumab", 15,
      "Randomised records include the completed nivolumab trial and the pembrolizumab and avelumab adjuvant trials, which are active and not recruiting.",
      "AREA[DesignAllocation]RANDOMIZED", ["NCT03712605", "NCT03271372", "NCT04291885"]),
    pubmed("Merkel[tiab] AND adjuvant AND (nivolumab OR pembrolizumab OR avelumab) AND randomized controlled trial[pt]", 1,
      "The only result is the interim disease-free survival report of the nivolumab trial."),
    pubmed("(EA6174 OR STAMP[ti]) AND Merkel", 1,
      "The only result is the 2022 description of the pembrolizumab trial design, with no results."),
    pubmed("ADAM[tiab] AND Merkel[tiab] AND avelumab", 1,
      "The only result is a 2025 review article. It is not a report of the avelumab trial's results."),
  ],
};
