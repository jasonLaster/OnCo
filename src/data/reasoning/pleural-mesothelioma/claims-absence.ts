import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { meso } from "./cohorts";
import { first } from "./situations";

export const checkedOn = "2026-12-11";

function search(interventions: string, found: number, reading: string) {
  const query = "query.cond=mesothelioma&query.intr=" + interventions;
  const fields = "NCTId,BriefTitle,InterventionName,ArmGroupLabel,DesignAllocation,StudyType";
  return {
    registry: "clinicaltrials.gov" as const, on: checkedOn, query, found, reading,
    url: "https://clinicaltrials.gov/api/v2/studies?" + query.replaceAll(" ", "+")
      + "&countTotal=true&pageSize=1000&fields=" + encodeURIComponent(fields),
  };
}

export const comparisonGap: ClaimInput = {
  id: meso("no-direct-comparison"), kind: "absence", situation: first,
  intervention: arms.cm.intervention, comparator: arms.kn.intervention,
  statement: "The registry search found no randomised first-line comparison of nivolumab plus ipilimumab against pembrolizumab plus platinum and pemetrexed for unresectable pleural mesothelioma.",
  searches: [
    search("nivolumab AND ipilimumab AND pembrolizumab", 1,
      "NCT07892300 studies drug responses with an implanted microdevice. It has no randomised systemic treatment comparison."),
    search("nivolumab AND pembrolizumab", 2,
      "The wider search also returned NCT04631731, a study of immune side effects across cancers. Its groups do not compare these regimens in pleural mesothelioma."),
    {
      registry: "clinicaltrials.gov", on: checkedOn, query: "query.id=NCT04334759", found: 1,
      url: "https://clinicaltrials.gov/api/v2/studies/NCT04334759",
      ongoingTrials: ["NCT04334759"],
      reading: "DREAM3R has an ipilimumab and nivolumab control cohort. The experimental treatment uses durvalumab with chemotherapy, so it cannot answer the pembrolizumab question.",
    },
  ],
};
