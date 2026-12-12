import type { ClaimInput } from "@/lib/reasoning/argument";
import { surveillance } from "./situations";

const on = "2026-12-11";
const pubmed = 'breast cancer[tiab] AND (surveillance[tiab] OR "intensive follow-up"[tiab]) AND (ctDNA[tiab] OR "circulating tumor DNA"[tiab] OR "PET/CT"[tiab] OR "tumor markers"[tiab]) AND (randomized[tiab] OR randomised[tiab] OR randomized controlled trial[pt]) AND (survival[tiab] OR mortality[tiab])';
const registry = new URLSearchParams({
  "query.cond": "breast cancer",
  "query.term": '(surveillance OR "molecular relapse") AND (ctDNA OR "circulating tumor DNA" OR "liquid biopsy" OR "PET/CT" OR "tumor markers")',
  "filter.advanced": "AREA[DesignAllocation]RANDOMIZED", countTotal: "true", pageSize: "100",
}).toString();

export const absenceClaims: ClaimInput[] = [{
  id: "bsurv-modern-surveillance", kind: "absence", situation: surveillance, outcome: { endpoint: "overall-survival" },
  statement: "These searches found no randomised evidence that routine ctDNA, tumour marker or PET/CT surveillance after curative treatment prolongs life in people without symptoms.",
  searches: [
    {
      registry: "pubmed", on, found: 12, query: pubmed, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(pubmed),
      reading: "The SURVIVE and INSPIRE reports describe study plans. Other reports include prognostic test performance and treatment changes in advanced disease. None established a survival gain from routine surveillance after curative treatment.",
    },
    {
      registry: "clinicaltrials.gov", on, found: 10, query: decodeURIComponent(registry.replaceAll("+", " ")),
      url: "https://clinicaltrials.gov/api/v2/studies?" + registry, ongoingTrials: ["NCT05658172", "NCT04985266"],
      reading: "SURVIVE (NCT05658172) was recruiting and compares standard with liquid biopsy-guided intensive follow-up, with overall survival and lead time as primary outcomes. TRAK-ER (NCT04985266) was active, no longer recruiting. It tests a treatment change after molecular relapse in ER-positive, HER2-negative disease, with relapse-free survival as the treatment endpoint. Neither had posted results.",
    },
  ],
}];
