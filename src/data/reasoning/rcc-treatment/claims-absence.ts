import type { ClaimInput } from "@/lib/reasoning/argument";
import { FIRST_LINE, FIRST_LINE_FAVORABLE, FIRST_LINE_INTERMEDIATE_POOR } from "./situations";

/**
 * What has not been tested, with the searches that looked. Run on 11 December 2026 against the ClinicalTrials.gov v2 API
 * and PubMed; every record returned was read by title, status and arms, and those that could bear on the question were read in full.
 */
const ON = "2026-12-11";
const ctgov = (params: [string, string][]) =>
  `https://clinicaltrials.gov/api/v2/studies?${params.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
const RANDOMIZED: [string, string] = ["filter.advanced", "AREA[DesignAllocation]RANDOMIZED"];
const pubmed = (term: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(term)}`;

const H2H_PUBMED = "(nivolumab[tiab] AND ipilimumab[tiab]) AND (axitinib[tiab] OR cabozantinib[tiab] OR lenvatinib[tiab]) AND (\"renal cell carcinoma\"[tiab] OR \"kidney cancer\"[tiab]) AND randomized controlled trial[pt]";
const FAV_PUBMED = "(\"renal cell carcinoma\"[tiab]) AND (favorable[tiab] OR favourable[tiab]) AND (\"overall survival\"[tiab]) AND (pembrolizumab[tiab] OR nivolumab[tiab] OR lenvatinib[tiab] OR cabozantinib[tiab] OR axitinib[tiab] OR ipilimumab[tiab]) AND randomized controlled trial[pt]";

const CN_CTGOV_DATE = "2026-12-12";
const CN_PUBMED = "(\"cytoreductive nephrectomy\"[tiab]) AND (nivolumab[tiab] OR pembrolizumab[tiab] OR ipilimumab[tiab] OR \"immune checkpoint\"[tiab]) AND (randomized controlled trial[pt] OR randomized[tiab] OR randomised[tiab])";

export const absenceClaims: ClaimInput[] = [
  {
    id: "rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head",
    statement: "No completed randomized trial has compared a first-line checkpoint inhibitor plus VEGFR inhibitor directly with nivolumab plus ipilimumab for IMDC intermediate- or poor-risk disease; CARE1 (NCT06364631) is recruiting to do so with overall survival as its primary outcome, and until it reports the choice rests on separate trials against sunitinib.",
    kind: "absence",
    situation: FIRST_LINE_INTERMEDIATE_POOR,
    intervention: ["nivolumab", "ipilimumab", "axitinib", "pembrolizumab"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: renal cell carcinoma; intervention: nivolumab AND ipilimumab AND (axitinib OR cabozantinib OR lenvatinib OR pembrolizumab); randomized allocation",
        url: ctgov([["query.cond", "renal cell carcinoma"], ["query.intr", "nivolumab AND ipilimumab AND (axitinib OR cabozantinib OR lenvatinib OR pembrolizumab)"], ["pageSize", "100"], RANDOMIZED]),
        on: ON, found: 12, ongoingTrials: ["NCT06364631"],
        reading: "CARE1 (NCT06364631, recruiting, estimated 1250) randomizes IMDC intermediate- or poor-risk clear-cell disease to nivolumab plus ipilimumab or to investigator's choice of an immune checkpoint inhibitor plus VEGFR inhibitor, with overall survival primary. PDIGREE (NCT03793166) gives every patient nivolumab plus ipilimumab and randomizes only the maintenance that follows (nivolumab alone or with cabozantinib). COSMIC-313 (NCT03937219) adds cabozantinib to nivolumab plus ipilimumab and does not test the TKI combination against it. The rest are not head-to-head: CheckMate 9ER (NCT03141177) against sunitinib, add-on or radiotherapy studies (NCT07383441, NCT05327686, NCT06903312, NCT04203901, NCT04157985, NCT05817903), a phase 2 triplet study in brain metastases (NCT05048212) and a randomized phase 2 in TFE-rearranged disease (NCT07947277)." },
      { registry: "pubmed", query: H2H_PUBMED, url: pubmed(H2H_PUBMED), on: ON, found: 7,
        reading: "COSMIC-313 (PMID 37163623) and its final report (PMID 41720427) test cabozantinib added to nivolumab plus ipilimumab against nivolumab plus ipilimumab. The others are a partitioned survival analysis of CheckMate 9ER (PMID 41617395), an unanchored simulated indirect comparison (PMID 39885377), a review of triplet strategies (PMID 37207297), a randomized phase 1 of cabozantinib and nivolumab with or without a live bacterial supplement (PMID 38942995) and results from the discontinued triplet arm of CheckMate 9ER (PMID 36327527). None is a randomized comparison of the two regimen families." },
    ],
  },
  {
    id: "rcc-no-favorable-risk-only-survival-trial",
    statement: "No randomized trial has enrolled only IMDC favourable-risk disease to test whether a first-line checkpoint inhibitor combination improves overall survival over sunitinib; every favourable-risk estimate is a subgroup of a trial open to all risk groups.",
    kind: "absence",
    situation: FIRST_LINE_FAVORABLE,
    intervention: ["nivolumab", "ipilimumab", "pembrolizumab", "axitinib"],
    comparator: ["sunitinib"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: renal cell carcinoma; terms: favorable AND IMDC in the eligibility criteria; randomized allocation",
        url: ctgov([["query.cond", "renal cell carcinoma"], ["query.term", "AREA[EligibilityCriteria]favorable AND AREA[EligibilityCriteria]IMDC"], ["pageSize", "100"], RANDOMIZED]),
        on: ON, found: 8,
        reading: "None restricts entry to favourable-risk disease with a survival comparison of a checkpoint combination against sunitinib. SOAR (NCT05863351) randomizes stereotactic radiotherapy for oligometastatic disease in favorable- or intermediate-risk patients; BioFront (NCT07383441) adds a live biotherapeutic to standard immunotherapy and requires favorable-risk patients to receive an immune checkpoint inhibitor with a TKI; the phase 3 bempegaldesleukin trial (NCT03729245) enrolled any IMDC risk against sunitinib or cabozantinib and was terminated; the others are a nephrectomy trial (NCT02535351), a non-clear-cell phase 2 (NCT03075423), a botensilimab phase 2 (NCT05928806), and two phase 1 studies (NCT03829111, NCT06049576)." },
      { registry: "pubmed", query: FAV_PUBMED, url: pubmed(FAV_PUBMED), on: ON, found: 21,
        reading: "The records are subgroup or extended-follow-up reports of CheckMate 214 (PMIDs 41786248, 39098455, 33246931, 32661118, 31427204), KEYNOTE-426 (PMID 30779529), CLEAR (PMIDs 38582713, 36720658) and JAVELIN Renal 101 (PMIDs 35397432, 31883418), or concern other questions: radium-223 with cabozantinib in bone metastases (PMID 42507969), a risk-score validation in the adjuvant PROSPER trial (PMID 41693026) and nivolumab switch maintenance after a TKI (PMID 37758574). None is a randomized trial restricted to favourable-risk disease." },
    ],
  },
  {
    id: "rcc-no-reported-randomized-cytoreductive-nephrectomy-with-immunotherapy",
    statement: "The searches found no reported randomized trial of whether removing the primary kidney tumor adds to immunotherapy-based first-line treatment for metastatic clear-cell renal cell carcinoma; PROBE (NCT04510597), NORDIC-SUN (NCT03977571) and ITALIC-RCC (NCT06903312) are testing it and were still recruiting.",
    kind: "absence",
    situation: FIRST_LINE,
    intervention: [{ kind: "procedure", id: "cytoreductive-nephrectomy" }],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: renal cell carcinoma; intervention: nephrectomy; terms: nivolumab OR pembrolizumab OR immunotherapy; randomized allocation",
        url: ctgov([["query.cond", "renal cell carcinoma"], ["query.intr", "nephrectomy"], ["query.term", "nivolumab OR pembrolizumab OR immunotherapy"], ["pageSize", "100"], RANDOMIZED]),
        on: CN_CTGOV_DATE, found: 19, ongoingTrials: ["NCT04510597", "NCT03977571", "NCT06903312", "NCT05753839"],
        reading: "Four recruiting trials randomize people whose primary tumor is in place and have overall survival as a main outcome: PROBE (NCT04510597, systemic therapy with or without nephrectomy), NORDIC-SUN (NCT03977571, deferred nephrectomy or no surgery), ITALIC-RCC (NCT06903312, after early benefit: nephrectomy, radiotherapy or neither) and SEVURO-CN (NCT05753839, upfront, deferred or no surgery). NAMECAR (NCT06882486) asks the narrower question after a major response. PrimerX (NCT05941169) and a comparison of immediate with deferred surgery (NCT07233668) had not started recruiting. The rest concern adjuvant or neoadjuvant treatment, radiotherapy or ablation alone." },
      { registry: "pubmed", query: CN_PUBMED, url: pubmed(CN_PUBMED), on: CN_CTGOV_DATE, found: 24,
        reading: "None reports a randomized comparison of nephrectomy with no nephrectomy under immunotherapy. One randomized report (PMID 37401306) gave nephrectomy to both groups and compared its timing around nivolumab. The others are reviews and meta-analyses, trial protocols (PMIDs 38961439, 39483517, 42433301), observational series and other questions." },
    ],
  },
];
