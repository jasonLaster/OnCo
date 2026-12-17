import type { ClaimInput } from "@/lib/reasoning/argument";
import { GB, MID } from "./situations";

const on = "2026-12-11";
const registry = '("gallbladder polyp" OR "gallbladder polyps" OR "gall bladder polyp" OR "gall bladder polyps") AND AREA[DesignAllocation]RANDOMIZED';
const pubmed = '(gallbladder[tiab] OR "gall bladder"[tiab]) AND polyp*[tiab] AND (randomized controlled trial[pt] OR randomi*[tiab]) AND (surveillance[tiab] OR follow-up[tiab] OR cholecystectomy[tiab])';
const titles = '((TITLE:gallbladder OR TITLE:"gall bladder") AND TITLE:polyp* AND (TITLE:recommendation* OR TITLE:guideline* OR TITLE:consensus OR TITLE:ESGAR) AND FIRST_PDATE:[2025-01-01 TO 2026-12-11]) AND SRC:MED';
const societies = "TITLE:gallbladder AND TITLE:polyp* AND (ESGAR OR EAES OR EFISDS OR ESGE OR TITLE:guideline*) AND PUB_YEAR:[2025 TO 2026] AND SRC:MED";
const epmc = (query: string, found: number, reading: string) => ({
  registry: "europe-pmc" as const, query, on, found, reading,
  url: `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(query)}&format=json&resultType=core&pageSize=100`,
});

export const absenceClaims: ClaimInput[] = [
  {
    id: "gbpolyp-no-trial", kind: "absence", situation: MID,
    statement: "These searches found no randomised comparison of immediate cholecystectomy against ultrasound surveillance for intermediate-sized gallbladder polyps.",
    searches: [
      { registry: "clinicaltrials.gov", query: registry, on, found: 15,
        url: `https://clinicaltrials.gov/api/v2/studies?query.term=${encodeURIComponent(registry)}&pageSize=100&countTotal=true`,
        reading: "The registered arms compared surgical techniques, imaging, anaesthesia, perioperative care or medicines. The polyp drug study compared Danning tablets plus lifestyle intervention with lifestyle intervention alone. None assigned surgery versus surveillance." },
      { registry: "pubmed", query: pubmed, on, found: 23,
        url: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(pubmed)}`,
        reading: "Title screening and review of relevant abstracts identified technical and perioperative comparisons, a retrospective series, a symptom questionnaire and a surgeon survey. Gurusamy and colleagues found no randomised comparison through July 2008. No subsequent direct trial report appeared in these hits." },
    ],
  },
  {
    id: "gbpolyp-update-search", kind: "absence", situation: GB,
    statement: "The searches did not identify a replacement joint guideline from ESGAR, EAES, EFISDS and ESGE in the publication window searched.",
    searches: [
      epmc(titles, 11, "The first-publication search found Canadian and Korean recommendations, correspondence, reviews and evaluations including POLYP. None was a new joint European guideline."),
      epmc(societies, 13, "The publication-year search included comparisons with the existing European recommendations, other societies’ guidance and observational research. These overlapping searches cannot exclude unindexed updates."),
    ],
  },
  {
    id: "gbpolyp-bridge", kind: "translation", situation: MID,
    premises: ["gbpolyp-no-trial", "gbpolyp-by-size", "gbpolyp-operate-risk", "gbpolyp-watch-mid"],
    statement: "For intermediate sizes the European pathway uses risk factors to guide discussion of surgery or surveillance without a direct randomised estimate of benefit.",
    assumptions: [
      {
        id: "size-gradient-in-intermediate-polyps",
        kind: "mechanism",
        statement: "Size and clinical risk factors can help guide a discussion even though observed cancer rates cannot quantify the benefit of removing the gallbladder.",
        from: ["gbpolyp-by-size"],
        bridges: ["polypSizeBand"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: "gbpolyp-no-trial",
      },
    ],
  },
];
