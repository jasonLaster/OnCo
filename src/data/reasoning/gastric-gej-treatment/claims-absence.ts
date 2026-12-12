import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { overlap } from "./situations";

const on = "2026-12-11";
const query = "(gastric[tiab] OR gastroesophageal[tiab]) AND zolbetuximab[tiab] AND (pembrolizumab[tiab] OR nivolumab[tiab] OR PD-1[tiab]) AND (randomized[tiab] OR randomised[tiab] OR randomized controlled trial[pt])";
const params = new URLSearchParams({
  "query.intr": "zolbetuximab", "filter.advanced": "AREA[DesignAllocation]RANDOMIZED", pageSize: "100", countTotal: "true",
});

export const absenceClaims: ClaimInput[] = (["cm", "k859"] as const).map(trial => ({
  id: "gge-no-zol-vs-" + trial, kind: "absence", situation: overlap,
  intervention: arms.zol.intervention, comparator: arms[trial].intervention,
  statement: `For tumours positive for both markers, the searches found no randomised first-line comparison of zolbetuximab plus chemotherapy against ${arms[trial].intervention[0]} plus chemotherapy.`,
  searches: [
    { registry: "pubmed", on, query, found: 6, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query),
      reading: "Reviews, a guideline, a combination cohort and the LUCERNA design describe other comparisons or combinations." },
    { registry: "clinicaltrials.gov", on, found: 8, query: decodeURIComponent(params.toString().replaceAll("+", " ")),
      url: "https://clinicaltrials.gov/api/v2/studies?" + params,
      reading: "Recruiting LUCERNA (NCT06901531) tests adding zolbetuximab to pembrolizumab and chemotherapy. Recruiting NCT07431281 lists nivolumab and zolbetuximab in separate control cohorts selected by PD-L1 and checkpoint eligibility. Neither randomises between the two strategies in the overlap group." },
  ],
}));
