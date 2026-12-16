import type { ClaimInput } from "@/lib/reasoning/argument";
import { POSTOP } from "./situations";

const on = "2026-12-11";
const pubmed = "breast[tiab] AND (radiotherapy[tiab] OR radiation[tiab] OR chemoradiation[tiab]) AND (capecitabine[tiab] OR pembrolizumab[tiab] OR olaparib[tiab]) AND (concurrent*[tiab] OR sequential*[tiab] OR concomitant*[tiab] OR timing[tiab])";
const terms = "(radiotherapy OR radiation OR chemoradiation) AND (capecitabine OR pembrolizumab OR olaparib) AND (concurrent OR sequential OR concomitant OR timing)";
const interventions = "(radiotherapy OR radiation OR irradiation) AND (capecitabine OR pembrolizumab OR olaparib)";
const registry = "https://clinicaltrials.gov/api/v2/studies?query.cond=Breast%20Cancer&pageSize=1000&countTotal=true";

// The searches cover all three drugs, but each question concerns just one drug and radiation.
// A statement naming two drugs would also be read as a question about combining those drugs.
const europa = "EUROPA[tiab] AND breast[tiab] AND radiotherapy[tiab] AND endocrine[tiab]";
const omission = new URLSearchParams({
  "query.cond": "breast cancer", "query.intr": "radiotherapy AND endocrine therapy", "query.term": "omission OR exclusive AND (elderly OR older)",
  "filter.advanced": "AREA[DesignAllocation]RANDOMIZED", countTotal: "true", pageSize: "100",
}).toString();
const tumourControl: ClaimInput = {
  id: "brt-no-europa-recurrence-result", kind: "absence",
  situation: { ...POSTOP, receptorStatus: ["hr-positive-her2-negative"], hormoneReceptor: ["positive"], ageBand: ["70-or-older"], breastProcedure: ["conservation"] },
  statement: "In PubMed and ClinicalTrials.gov searches, no tumour recurrence result was reported from EUROPA, which randomised older people to radiotherapy alone or endocrine therapy alone after breast-conserving surgery; its published interim result concerns quality of life.",
  searches: [
    { registry: "pubmed", on, query: europa, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(europa), found: 2,
      reading: "PMID 39675376 is the EUROPA interim quality-of-life report. The other record is a population cohort, not EUROPA." },
    { registry: "clinicaltrials.gov", on, query: decodeURIComponent(omission.replaceAll("+", " ")),
      url: "https://clinicaltrials.gov/api/v2/studies?" + omission, found: 5, ongoingTrials: ["NCT04134598"],
      reading: "EUROPA (NCT04134598) is active, no longer recruiting, with no results posted on the registry." },
  ],
};

const drugs = ["pembrolizumab", "capecitabine", "olaparib"] as const;
export const absenceClaims: ClaimInput[] = [tumourControl, ...drugs.map((drug): ClaimInput => ({
  id: `brt-no-randomized-timing-${drug}`, kind: "absence", situation: POSTOP,
  intervention: [drug], comparator: [drug], regimen: "Concurrent versus sequential with adjuvant breast radiotherapy",
  statement: `In PubMed and ClinicalTrials.gov searches, no randomized comparison of concurrent versus sequential ${drug} with adjuvant breast radiotherapy was identified.`,
  searches: [
    { registry: "pubmed", on, query: pubmed, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(pubmed), found: 78,
      reading: "The direct capecitabine timing comparison was retrospective (PMID 39672514). Pembrolizumab reports included a retrospective comparison with radiotherapy alone and a prospective series without a timing control. The randomized olaparib study tested adding the drug." },
    { registry: "clinicaltrials.gov", on, query: "Breast Cancer, terms " + terms, url: registry + "&query.term=" + encodeURIComponent(terms), found: 32,
      reading: "NCT06839560 compares concurrent and delayed radiation for brain metastases. OPT-PEMBRO tests whether to continue pembrolizumab after complete response. Neither assigns the timing of the same drug during postoperative breast irradiation." },
    { registry: "clinicaltrials.gov", on, query: "Breast Cancer, randomized allocation, interventions " + interventions,
      url: registry + "&query.intr=" + encodeURIComponent(interventions) + "&filter.advanced=AREA%5BDesignAllocation%5DRANDOMIZED", found: 22,
      reading: "Without timing keywords, NCT03598257 compares radiation with or without olaparib for inflammatory breast cancer. The pembrolizumab trials include preoperative radiation and postoperative treatment versus observation. No relevant randomized timing comparison was identified." },
  ],
}))];
