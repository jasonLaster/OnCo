import type { ClaimInput } from "@/lib/reasoning/argument";
import { RESIDUAL_AFTER_IO } from "./situations";

/**
 * What has not been tested, as claims with the searches that looked. An adjuvant plan for residual disease after
 * neoadjuvant pembrolizumab borrows most of its numbers from trials run before pembrolizumab; these claims say which
 * questions no randomized trial has yet answered, and which registered trials will.
 */
const ON = "2026-12-11";
const ctgov = (cond: string, intr: string, term: string) =>
  `https://clinicaltrials.gov/api/v2/studies?query.cond=${encodeURIComponent(cond)}&query.intr=${encodeURIComponent(intr)}&query.term=${encodeURIComponent(term)}&filter.advanced=${encodeURIComponent("AREA[DesignAllocation]RANDOMIZED")}&pageSize=100`;
const pubmed = (term: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(term)}`;

const IRAE_CTGOV = "https://clinicaltrials.gov/api/v2/studies?" + new URLSearchParams({
  "query.cond": "triple negative breast cancer", "query.intr": "pembrolizumab", "query.term": '(toxicity OR "adverse event") AND (discontinuation OR cessation)',
  "filter.advanced": "AREA[DesignAllocation]RANDOMIZED", countTotal: "true", pageSize: "100",
}).toString();
const IRAE_PM = 'pembrolizumab[tiab] AND (discontinu*[tiab] OR cessation[tiab] OR rechallenge[tiab] OR resum*[tiab]) AND adjuvant[tiab] AND ("triple-negative"[tiab] OR TNBC[tiab])';
const ADC_QUERY = "condition: triple negative breast cancer; intervention: sacituzumab OR datopotamab; terms: residual disease; randomized allocation";

export const absenceClaims: ClaimInput[] = [
  {
    id: "no-reported-rct-adjuvant-adc-in-residual-tnbc",
    statement: "In PubMed and ClinicalTrials.gov searches, no randomized trial has reported an antibody-drug conjugate after surgery for residual triple-negative disease; three are running and none has posted results.",
    kind: "absence",
    situation: RESIDUAL_AFTER_IO,
    intervention: ["sacituzumab-govitecan"],
    searches: [
      { registry: "clinicaltrials.gov", query: ADC_QUERY, url: ctgov("triple negative breast cancer", "sacituzumab OR datopotamab", "residual disease"), on: ON, found: 7, ongoingTrials: ["NCT05633654", "NCT05629585", "NCT04595565"],
        reading: "Three randomize an antibody-drug conjugate after surgery for residual disease, none with results posted: NCT05633654 (sacituzumab govitecan plus pembrolizumab against physician's choice, recruiting, primary completion estimated June 2027), NCT05629585 (datopotamab deruxtecan with or without durvalumab against investigator's choice, active, not recruiting, estimated September 2027) and SASCIA (NCT04595565, HER2-negative disease, active, not recruiting, estimated March 2027). The other four are neoadjuvant or perioperative trials, or test sacituzumab tirumotecan." },
      { registry: "pubmed", query: "(sacituzumab[tiab] OR datopotamab[tiab]) AND residual[tiab] AND (triple-negative[tiab] OR TNBC[tiab]) AND randomized controlled trial[pt]", url: pubmed("(sacituzumab[tiab] OR datopotamab[tiab]) AND residual[tiab] AND (triple-negative[tiab] OR TNBC[tiab]) AND randomized controlled trial[pt]"), on: ON, found: 1,
        reading: "A molecular study of CALGB 40603 residual disease with antibody-drug conjugates tested in mouse models (PMID 42550611); no adjuvant trial result." },
    ],
  },
  {
    id: "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab",
    statement: "In PubMed and ClinicalTrials.gov searches, no randomized trial has reported adjuvant capecitabine against no capecitabine for residual triple-negative disease after neoadjuvant pembrolizumab; a three-arm trial of capecitabine, a PD-1 antibody and both (NCT07869628) is registered and not yet recruiting.",
    kind: "absence",
    situation: RESIDUAL_AFTER_IO,
    intervention: ["capecitabine"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: triple negative breast cancer; intervention: capecitabine; terms: residual disease; randomized allocation", url: ctgov("triple negative breast cancer", "capecitabine", "residual disease"), on: ON, found: 21, ongoingTrials: ["NCT07869628"],
        reading: "None randomizes capecitabine against no capecitabine after neoadjuvant immunotherapy. NCT07869628 (not yet recruiting) randomizes capecitabine plus a PD-1 antibody, a PD-1 antibody alone, and capecitabine alone after neoadjuvant chemo-immunotherapy. ASCENT-05 (NCT05633654) lets the physician add capecitabine to pembrolizumab in its control arm, so capecitabine is not the randomized comparison. NCT06134375 gives capecitabine in both arms. The rest test other drugs, or opened before neoadjuvant immunotherapy was in use (EA1131, NCT02445391, opened October 2015)." },
      { registry: "pubmed", query: "capecitabine[tiab] AND (pembrolizumab[tiab] OR \"immune checkpoint\"[tiab] OR immunotherapy[tiab]) AND residual[tiab] AND triple-negative[tiab] AND randomized controlled trial[pt]", url: pubmed("capecitabine[tiab] AND (pembrolizumab[tiab] OR \"immune checkpoint\"[tiab] OR immunotherapy[tiab]) AND residual[tiab] AND triple-negative[tiab] AND randomized controlled trial[pt]"), on: ON, found: 3,
        reading: "OXEL (PMID 38538574), MIRINAE (PMID 40997746, a genomic analysis) and a nivolumab plus ipilimumab trial (PMID 41314029) compare capecitabine with or alongside a checkpoint antibody; none compares capecitabine with no capecitabine after neoadjuvant pembrolizumab." },
      { registry: "clinicaltrials.gov", query: "condition: triple negative breast cancer; intervention: capecitabine AND pembrolizumab; terms: residual disease; any allocation", url: "https://clinicaltrials.gov/api/v2/studies?query.cond=triple%20negative%20breast%20cancer&query.intr=capecitabine%20AND%20pembrolizumab&query.term=residual%20disease&pageSize=100", on: ON, found: 17, ongoingTrials: ["NCT05973864"],
        reading: "The nearest comparison is CAPPA (NCT05973864, UNICANCER, recruiting, primary completion estimated August 2028): capecitabine plus pembrolizumab after chemo-immunotherapy and surgery, set against an external cohort given pembrolizumab alone, not a randomized arm. No randomized trial in this search compares capecitabine with no capecitabine on a pembrolizumab background." },
    ],
  },
  {
    id: "no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io",
    statement: "In PubMed and ClinicalTrials.gov searches, no randomized trial has reported whether continuing pembrolizumab after surgery adds to the neoadjuvant course in residual disease; PLANET (NCT07486687) will randomize standard adjuvant treatment with or without pembrolizumab and is not yet recruiting.",
    kind: "absence",
    situation: RESIDUAL_AFTER_IO,
    intervention: ["pembrolizumab"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: triple negative breast cancer; intervention: pembrolizumab; terms: residual disease adjuvant; randomized allocation", url: ctgov("triple negative breast cancer", "pembrolizumab", "residual disease adjuvant"), on: ON, found: 16, ongoingTrials: ["NCT07486687"],
        reading: "PLANET (NCT07486687, not yet recruiting) randomizes capecitabine or olaparib with or without pembrolizumab after neoadjuvant pembrolizumab. KEYNOTE-522 randomized pembrolizumab before and after surgery together, so it cannot separate the two phases. SWOG S1418 (NCT02954874) excluded anyone who had had a PD-1, PD-L1 or CTLA-4 antibody before. The rest are neoadjuvant trials or test other drugs." },
      { registry: "pubmed", query: "pembrolizumab[tiab] AND adjuvant[tiab] AND residual[tiab] AND triple-negative[tiab] AND randomized controlled trial[pt]", url: pubmed("pembrolizumab[tiab] AND adjuvant[tiab] AND residual[tiab] AND triple-negative[tiab] AND randomized controlled trial[pt]"), on: ON, found: 3,
        reading: "KEYNOTE-522's residual cancer burden analysis (PMID 38369015), c-TRAK TN (PMID 36423745, ctDNA-guided pembrolizumab) and I-SPY2 (PMID 32053137, neoadjuvant): none randomizes the adjuvant phase on its own." },
    ],
  },
  {
    id: "no-reported-rct-stop-pembrolizumab-after-persistent-irae",
    statement: "In PubMed and ClinicalTrials.gov searches, no randomised comparison of stopping with continuing adjuvant pembrolizumab after an immune-related side effect that persists was found, so trials have not shown how continuing changes long-term immune toxicity in residual triple-negative disease.",
    kind: "absence",
    situation: RESIDUAL_AFTER_IO,
    intervention: ["pembrolizumab"],
    searches: [
      { registry: "clinicaltrials.gov", query: 'condition: triple negative breast cancer; intervention: pembrolizumab; terms: (toxicity OR "adverse event") AND (discontinuation OR cessation); randomized allocation', url: IRAE_CTGOV, on: ON, found: 19,
        reading: "The records test treatment regimens. None of the titles describes a trial that assigns stopping or continuing pembrolizumab after a persistent side effect." },
      { registry: "pubmed", query: IRAE_PM, url: pubmed(IRAE_PM), on: ON, found: 16,
        reading: "Case reports, real-world series and subgroup updates. None randomises stopping against continuing after a side effect." },
    ],
  },
];
