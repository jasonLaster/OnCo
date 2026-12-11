import type { ClaimInput } from "@/lib/reasoning/argument";
import { MEL_ADVANCED_FIRST, MEL_III_MACRO, MEL_III_RESECTED_BRAF } from "./situations";

/**
 * What has not been tested or reported, with the searches that looked. Registry searches use the ClinicalTrials.gov
 * v2 API with randomized allocation; PubMed searches use E-utilities. Read 2026-12-11.
 */
const ON = "2026-12-11";
const ctgov = (cond: string, intr: string, term: string) =>
  `https://clinicaltrials.gov/api/v2/studies?query.cond=${encodeURIComponent(cond)}&query.intr=${encodeURIComponent(intr)}${term ? `&query.term=${encodeURIComponent(term)}` : ""}&filter.advanced=${encodeURIComponent("AREA[DesignAllocation]RANDOMIZED")}&pageSize=100`;
const pubmed = (term: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(term)}`;

const NEO_PEMBRO_IPI_PUBMED = "neoadjuvant[tiab] AND pembrolizumab[tiab] AND ipilimumab[tiab] AND melanoma[tiab] AND randomized controlled trial[pt]";
const RELA_IPI_PUBMED = "relatlimab[tiab] AND ipilimumab[tiab] AND melanoma[tiab] AND randomized controlled trial[pt]";
const ADJ_DT_PD1_PUBMED = "adjuvant[tiab] AND dabrafenib[tiab] AND (nivolumab[tiab] OR pembrolizumab[tiab]) AND melanoma[tiab] AND randomized controlled trial[pt]";
const NEO_OS_PUBMED = "neoadjuvant[tiab] AND melanoma[tiab] AND \"overall survival\"[tiab] AND adjuvant[tiab] AND randomized controlled trial[pt]";

export const absenceClaims: ClaimInput[] = [
  {
    id: "mel-no-rct-nadina-vs-s1801",
    statement: "No phase 3 trial has reported a comparison of neoadjuvant ipilimumab plus nivolumab with a PD-1 antibody alone before surgery for macroscopic stage III melanoma, so NADINA's and S1801's approaches have not been set against each other; SWE-NEO (NCT06794775), a phase 3 trial of 128 planned patients randomizing neoadjuvant nivolumab against nivolumab plus ipilimumab, is recruiting.",
    kind: "absence",
    situation: MEL_III_MACRO,
    intervention: ["ipilimumab", "nivolumab"],
    comparator: ["pembrolizumab"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: melanoma; intervention: ipilimumab AND nivolumab; terms: neoadjuvant; randomized allocation", url: ctgov("melanoma", "ipilimumab AND nivolumab", "neoadjuvant"), on: ON, found: 18, ongoingTrials: ["NCT06794775", "NCT07740941", "NCT06999980"],
        reading: "SWE-NEO (NCT06794775, phase 3, 128 planned, recruiting since 2025) randomizes neoadjuvant nivolumab against nivolumab plus ipilimumab with event-free survival as its primary end point. NCT02519322, a completed phase 2 trial of 53 patients, assigned neoadjuvant nivolumab, nivolumab plus ipilimumab or nivolumab plus relatlimab with pathological response as its primary end point. NASA (NCT07740941) and Neo IRENIE (NCT06999980) are phase 2. The others compare neoadjuvant with adjuvant treatment (NADINA), choose adjuvant treatment by response (NCT04013854), assign arms by PD-L1 status (NCT06295159), test another drug, biosimilar, exercise or brain metastases, or were withdrawn." },
      { registry: "clinicaltrials.gov", query: "condition: melanoma; intervention: ipilimumab AND pembrolizumab; terms: neoadjuvant; randomized allocation", url: ctgov("melanoma", "ipilimumab AND pembrolizumab", "neoadjuvant"), on: ON, found: 4, ongoingTrials: ["NCT07740941", "NCT06999980"],
        reading: "NASA (NCT07740941, phase 2, 55 planned, started 2026) randomizes two infusions of pembrolizumab against ipilimumab plus nivolumab before surgery, with no adjuvant treatment, and has overall survival as its primary end point. Neo IRENIE (NCT06999980, phase 2, 494 planned) includes a pembrolizumab arm among six and has pathological response as its primary end point. The other two are an adjuvant interferon or ipilimumab against pembrolizumab trial (NCT02506153) and an exercise trial (NCT05358938)." },
      { registry: "pubmed", query: NEO_PEMBRO_IPI_PUBMED, url: pubmed(NEO_PEMBRO_IPI_PUBMED), on: ON, found: 3,
        reading: "Morpheus-Melanoma (PMID 40993242) compares investigational combinations with nivolumab plus ipilimumab; PMID 36738540 is an opinion piece and PMID 30249211 concerns sarcoma. None compares the two neoadjuvant approaches." },
    ],
  },
  {
    id: "mel-no-rct-relatlimab-vs-ipi-nivo",
    statement: "No randomized trial has compared nivolumab plus relatlimab with nivolumab plus ipilimumab as first treatment for advanced melanoma.",
    kind: "absence",
    situation: MEL_ADVANCED_FIRST,
    intervention: ["relatlimab-nivolumab"],
    comparator: ["ipilimumab", "nivolumab"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: melanoma; intervention: relatlimab AND ipilimumab; randomized allocation", url: ctgov("melanoma", "relatlimab AND ipilimumab", ""), on: ON, found: 10,
        reading: "None randomizes the two combinations as first treatment for advanced disease. Three are neoadjuvant (NCT06295159, which assigns arms by PD-L1 status; Neo IRENIE, NCT06999980; NCT02519322, completed); SUPRAME (NCT06743126) uses them only in a control arm after earlier treatment; the rest test diet, exercise, timing of infusions, sarilumab, LNS8801 or brain metastases." },
      { registry: "pubmed", query: RELA_IPI_PUBMED, url: pubmed(RELA_IPI_PUBMED), on: ON, found: 1,
        reading: "The one result (PMID 40940136) is a RELATIVITY-047 analysis against nivolumab, not against nivolumab plus ipilimumab." },
    ],
  },
  {
    id: "mel-no-rct-adjuvant-dt-vs-pd1",
    statement: "No randomized trial has compared adjuvant dabrafenib plus trametinib with an adjuvant PD-1 antibody after resection of BRAF V600-mutant stage III melanoma.",
    kind: "absence",
    situation: MEL_III_RESECTED_BRAF,
    intervention: ["dabrafenib", "trametinib"],
    comparator: ["nivolumab"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: melanoma; intervention: dabrafenib AND (nivolumab OR pembrolizumab); terms: adjuvant; randomized allocation", url: ctgov("melanoma", "dabrafenib AND (nivolumab OR pembrolizumab)", "adjuvant"), on: ON, found: 1,
        reading: "Only NADINA (NCT04949113), which gives dabrafenib plus trametinib to BRAF-mutant patients without a major response to neoadjuvant treatment and does not randomize that choice." },
      { registry: "clinicaltrials.gov", query: "condition: melanoma; intervention: dabrafenib AND trametinib; terms: adjuvant; randomized allocation", url: ctgov("melanoma", "dabrafenib AND trametinib", "adjuvant"), on: ON, found: 4,
        reading: "COMBI-AD (against placebo), COMBI-d (metastatic), NADINA, and a perioperative trial in acral melanoma of other drugs (NCT07854522). None compares the two adjuvant treatments." },
      { registry: "pubmed", query: ADJ_DT_PD1_PUBMED, url: pubmed(ADJ_DT_PD1_PUBMED), on: ON, found: 3,
        reading: "NeoTrio (PMID 38907159) is neoadjuvant; PMID 35432383 is a vaccine trial and PMID 34129153 a cost-effectiveness model. None is a randomized comparison of the two adjuvant treatments." },
    ],
  },
  {
    id: "mel-no-phase3-os-neoadjuvant",
    statement: "No phase 3 trial has reported overall survival for treatment before surgery against the same treatment after it in stage III melanoma; the only randomized survival figures found come from OpACIN, which randomized 20 patients and gave 5-year overall survival of 90% with neoadjuvant and 70% with adjuvant ipilimumab plus nivolumab.",
    kind: "absence",
    situation: MEL_III_MACRO,
    intervention: ["ipilimumab", "nivolumab"],
    outcome: { endpoint: "overall-survival" },
    searches: [
      { registry: "pubmed", query: NEO_OS_PUBMED, url: pubmed(NEO_OS_PUBMED), on: ON, found: 3, ongoingTrials: ["NCT04949113", "NCT03698019"],
        reading: "The OpACIN survival update (PMID 36681299): \"In OpACIN, 20 patients with macroscopic stage III melanoma were randomized\"; \"The estimated 5-year RFS and OS rates for the neoadjuvant arm were 70% and 90% versus 60% and 70% for the adjuvant arm.\" NeoTrio (PMID 38907159) compares neoadjuvant regimens and PMID 36738540 is an opinion piece. NADINA (NCT04949113) lists overall survival as a secondary end point and S1801 (NCT03698019) a two-year overall survival rate; both are active and not recruiting, and no report of overall survival from either was found in Europe PMC." },
    ],
  },
];
