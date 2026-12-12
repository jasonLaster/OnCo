import type { ClaimInput } from "@/lib/reasoning/argument";
import { breast } from "./situations";

const on = "2026-12-11";
const pubmed = '("nipple sparing"[tiab] OR "nipple preserving"[tiab] OR "subcutaneous mastectomy"[tiab] OR NSM[tiab]) AND mastectom*[tiab] AND (random*[tiab] OR randomized controlled trial[pt])';
const registry = '"nipple sparing" OR "nipple preserving" OR "subcutaneous mastectomy" OR "NSM" AND "mastectomy"';

export const absenceClaims: ClaimInput[] = [{
  id: "mst-no-direct-trial", kind: "absence", situation: breast,
  statement: "These searches found no randomised survival or local recurrence results directly comparing therapeutic nipple-sparing mastectomy with skin-sparing mastectomy or breast conservation.",
  searches: [
    {
      registry: "pubmed", query: pubmed, on, found: 100,
      url: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(pubmed)}`,
      reading: "The direct conservation comparison (PMID 28361955) was nonrandomised. PMID 34597010 randomised robotic versus open nipple preservation. PMID 35501091 is a protocol for endoscopic nipple preservation versus conventional open mastectomy. It gives no outcomes. Older randomised trials of conservation versus conventional mastectomy address a different comparison.",
    },
    {
      registry: "clinicaltrials.gov", query: registry, on, found: 107,
      url: `https://clinicaltrials.gov/api/v2/studies?query.term=${encodeURIComponent(registry)}&countTotal=true&pageSize=1000`,
      // No directly eligible ongoing trial. The engine displays ongoingTrials as potential answers.
      reading: "NCT04461847 has unknown status and no posted results. Its arms say endoscopic versus subcutaneous mastectomy, while the protocol describes conventional open surgery as control. NCT05490433 (recruiting) and NCT05720039 (active, closed to enrolment) randomise technique with nipple preservation in both arms. NCT05213962 observes radiation after surgery by invitation. NCT06888388 is a recruiting hereditary prevention cohort. NCT07984210 is a robotic registry yet to recruit. None directly answers this comparison.",
    },
  ],
}];
