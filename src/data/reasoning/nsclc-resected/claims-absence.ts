import type { ClaimInput } from "@/lib/reasoning/argument";
import { AFTER_NEOADJUVANT_IO, ALK_RESECTED, EGFR_RESECTED, NO_DRIVER_AFTER_CHEMO, RESECTED } from "./situations";

/**
 * Questions no reported trial answers, with the searches that looked. Each counts what the search returned and says
 * what reading the records found.
 */
const ON = "2026-12-11";
const ctgov = (cond: string, intr: string, term: string) =>
  `https://clinicaltrials.gov/api/v2/studies?query.cond=${encodeURIComponent(cond)}&query.intr=${encodeURIComponent(intr)}&query.term=${encodeURIComponent(term)}&filter.advanced=${encodeURIComponent("AREA[DesignAllocation]RANDOMIZED")}&pageSize=100`;
const pubmed = (term: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(term)}`;
const CHECKPOINTS = "atezolizumab OR pembrolizumab OR durvalumab OR nivolumab OR tislelizumab OR toripalimab OR sintilimab OR camrelizumab";
const IO_EGFR_PUBMED = "(atezolizumab[tiab] OR pembrolizumab[tiab] OR durvalumab[tiab] OR nivolumab[tiab]) AND adjuvant[tiab] AND (EGFR[tiab] OR ALK[tiab]) AND (resected[tiab] OR resection[tiab]) AND lung[tiab] AND randomized controlled trial[pt]";

export const absenceClaims: ClaimInput[] = [
  {
    id: "nsclc-no-rct-adjuvant-checkpoint-in-egfr-alk",
    statement: "No randomized trial has reported an adjuvant checkpoint antibody in resected EGFR-mutated or ALK-positive disease as its own population; the trials that did report either excluded these people or did not separate them in the papers read.",
    kind: "absence",
    situation: { ...RESECTED, driverAlteration: ["egfr-sensitizing", "alk-rearranged"] },
    intervention: ["atezolizumab", "pembrolizumab", "durvalumab", "nivolumab"],
    searches: [
      { registry: "clinicaltrials.gov", query: `condition: non-small cell lung cancer; intervention: ${CHECKPOINTS}; terms: EGFR AND adjuvant; randomized allocation`,
        url: ctgov("non-small cell lung cancer", CHECKPOINTS, "EGFR AND adjuvant"), on: ON, found: 7,
        reading: "None randomizes a checkpoint antibody after surgery in EGFR-mutated or ALK-positive disease. LungMate-008 (NCT04772287) and ECTOP-1030 (NCT07554846) enrol only disease without EGFR or ALK drivers; NEO-LISI (NCT07038460, not yet recruiting) is an EGFR-mutant neoadjuvant phase 2 adding sintilimab before surgery; NCT02273375 (adjuvant durvalumab, results posted) is not restricted by driver in the record's summary; MOTION-NSCLC (NCT06709274, not yet recruiting) randomizes minimal residual disease-guided adjuvant treatment against standard care in stage I; the other two are a neoadjuvant and a first-line trial." },
      { registry: "clinicaltrials.gov", query: `condition: non-small cell lung cancer; intervention: ${CHECKPOINTS}; terms: ALK AND adjuvant; randomized allocation`,
        url: ctgov("non-small cell lung cancer", CHECKPOINTS, "ALK AND adjuvant"), on: ON, found: 7,
        reading: "The same trials as the EGFR search, with NCT05157776 (neoadjuvant sintilimab, no driver mutations) in place of NEO-LISI: none in ALK-positive disease." },
      { registry: "pubmed", query: IO_EGFR_PUBMED, url: pubmed(IO_EGFR_PUBMED), on: ON, found: 5,
        reading: "AEGEAN's update (PMID 42664473, excluded EGFR and ALK from efficacy), ANVIL (PMID 42224490, excluded sensitizing EGFR and ALK in adenocarcinoma), IMpower010 five-year (PMID 40446184, reports a PD-L1 50% or more group without EGFR or ALK, not one with them), a surgical-outcomes report of neoadjuvant and adjuvant durvalumab (PMID 40545237) and a minimal residual disease study (PMID 41537692). None reports a randomized result in EGFR or ALK disease." },
    ],
  },
  {
    id: "nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io",
    statement: "No randomized trial has reported whether the year of immunotherapy after surgery adds to neoadjuvant chemo-immunotherapy; ADOPT-lung (NCT06284317) and RICA (NCT07748325) randomize adjuvant immunotherapy against observation after it and are recruiting.",
    kind: "absence",
    situation: AFTER_NEOADJUVANT_IO,
    intervention: ["durvalumab"],
    searches: [
      { registry: "clinicaltrials.gov", query: `condition: non-small cell lung cancer; intervention: ${CHECKPOINTS}; terms: neoadjuvant AND adjuvant AND observation; randomized allocation`,
        url: ctgov("non-small cell lung cancer", CHECKPOINTS, "neoadjuvant AND adjuvant AND observation"), on: ON, found: 4,
        ongoingTrials: ["NCT06284317", "NCT07748325"],
        reading: "ADOPT-lung (NCT06284317, recruiting, primary completion estimated October 2029) randomizes adjuvant durvalumab against observation after neoadjuvant chemotherapy with durvalumab and surgery. RICA (NCT07748325, phase 2, recruiting, estimated December 2027) randomizes adjuvant sintilimab against observation after neoadjuvant immunochemotherapy in high-risk disease. Neither has posted results. The other two are a neoadjuvant atezolizumab trial and a HER2 trial." },
      { registry: "clinicaltrials.gov", query: `condition: non-small cell lung cancer; intervention: ${CHECKPOINTS}; terms: neoadjuvant versus perioperative; randomized allocation`,
        url: ctgov("non-small cell lung cancer", CHECKPOINTS, "neoadjuvant versus perioperative"), on: ON, found: 5,
        reading: "PROSPECT LUNG (NCT06632327, active, not recruiting, estimated April 2029) compares perioperative against adjuvant systemic therapy, not the adjuvant phase on its own. ECTOP-1030 (NCT07554846, found by the earlier search) randomizes perioperative, neoadjuvant-only and adjuvant-only toripalimab. Its perioperative arm also adds a cycle of postoperative chemotherapy, so the comparison with neoadjuvant treatment alone cannot isolate the antibody. None has reported." },
    ],
  },
  {
    id: "nsclc-no-reported-os-benefit-adjuvant-alectinib",
    statement: "No overall survival benefit from adjuvant alectinib has been reported: ALINA's overall survival data were immature at its primary report, and no later survival analysis was found.",
    kind: "absence",
    situation: ALK_RESECTED,
    intervention: ["alectinib"],
    searches: [
      { registry: "pubmed", query: "(alectinib[tiab]) AND (resected[tiab] OR adjuvant[tiab]) AND \"overall survival\"[tiab] AND randomized controlled trial[pt]",
        url: pubmed("(alectinib[tiab]) AND (resected[tiab] OR adjuvant[tiab]) AND \"overall survival\"[tiab] AND randomized controlled trial[pt]"), on: ON, found: 1,
        ongoingTrials: ["NCT03456076"],
        reading: "The 2024 ALINA report (PMID 38598794), whose abstract says 'Data for overall survival were immature.' A 2026 ALINA quality-of-life and safety report (PMID 42636834), found by a title search, does not mention overall survival in its abstract. ALINA (NCT03456076) remains active, not recruiting, with overall survival as a secondary endpoint." },
    ],
  },
  {
    id: "nsclc-no-reported-os-benefit-adjuvant-pembrolizumab",
    statement: "No overall survival benefit from adjuvant pembrolizumab after resection has been reported in a paper; the US label says overall survival was not mature, with 42% of the planned events.",
    kind: "absence",
    situation: NO_DRIVER_AFTER_CHEMO,
    intervention: ["pembrolizumab"],
    evidence: [
      { quote: { label: "KEYTRUDA US prescribing information, section 14 (DailyMed, effective 16 October 2026)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287",
          text: "OS results were not mature with only 42% of pre-specified OS events in the overall population.", checkedOn: ON },
        direction: "supports", inference: "regulatory" },
    ],
    searches: [
      { registry: "pubmed", query: "pembrolizumab[tiab] AND adjuvant[tiab] AND (resected[tiab]) AND lung[tiab] AND \"overall survival\"[tiab] AND randomized controlled trial[pt]",
        url: pubmed("pembrolizumab[tiab] AND adjuvant[tiab] AND (resected[tiab]) AND lung[tiab] AND \"overall survival\"[tiab] AND randomized controlled trial[pt]"), on: ON, found: 0,
        reading: "No record. The PEARLS report found by title (PMID 36108662, second interim analysis) gives disease-free survival only in its abstract." },
    ],
  },
  {
    id: "nsclc-no-rct-osimertinib-instead-of-chemotherapy",
    statement: "No randomized trial has compared adjuvant osimertinib with adjuvant chemotherapy; ADAURA compared it with placebo after chemotherapy had or had not been given by choice, so whether osimertinib can replace chemotherapy is not tested.",
    kind: "absence",
    situation: EGFR_RESECTED,
    intervention: ["osimertinib"],
    searches: [
      { registry: "clinicaltrials.gov", query: "condition: non-small cell lung cancer; intervention: osimertinib; terms: adjuvant; randomized allocation",
        url: ctgov("non-small cell lung cancer", "osimertinib", "adjuvant"), on: ON, found: 7,
        reading: "None randomizes osimertinib against adjuvant chemotherapy. ADAURA (NCT02511106) and ADAURA2 (NCT05120349, stage IA2 to IA3, active, not recruiting) compare osimertinib with placebo; ECTOP-1022 (NCT06323148) randomizes osimertinib against none in ctDNA-positive patients; NeoADAURA (NCT04351555), NEO-LISI (NCT07038460) and NCT07256509 are neoadjuvant; MOTION-NSCLC (NCT06709274) tests a minimal residual disease-guided strategy." },
    ],
  },
];
