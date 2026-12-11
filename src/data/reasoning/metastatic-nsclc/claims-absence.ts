import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { ALK, EGFR_NON_SQUAMOUS, NON_SQUAMOUS } from "./situations";

const on = "2026-12-11";
const pubmed = (query: string, found: number, reading: string) => ({
  registry: "pubmed" as const, query, found, reading, on,
  url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query),
});
const headToHead = (drugs: string, found: number, reading: string) => ({
  registry: "clinicaltrials.gov" as const, query: "Lung cancer, randomized allocation, interventions " + drugs, on, found, reading,
  url: "https://clinicaltrials.gov/api/v2/studies?query.cond=lung+cancer&query.intr=" + encodeURIComponent(drugs)
    + "&filter.advanced=AREA%5BDesignAllocation%5DRANDOMIZED&countTotal=true&pageSize=100",
});
const ongoing = (nct: string, reading: string) => ({
  registry: "clinicaltrials.gov" as const, query: nct, on, found: 1, reading, ongoingTrials: [nct],
  url: "https://clinicaltrials.gov/api/v2/studies?query.id=" + nct + "&countTotal=true",
});

export const absenceClaims: ClaimInput[] = [
  {
    id: "mnsclc-no-egfr-head-to-head", kind: "absence", situation: EGFR_NON_SQUAMOUS,
    statement: "The searches found no first-line randomized comparison of osimertinib plus platinum and pemetrexed against amivantamab plus lazertinib.",
    intervention: arms.flaura2.intervention, comparator: arms.mariposa.intervention,
    searches: [
      headToHead("amivantamab AND lazertinib AND osimertinib", 3,
        "MARIPOSA used osimertinib alone as control. PALOMA-3 compared routes of amivantamab administration. MARIPOSA-2 enrolled after osimertinib failure."),
      pubmed("amivantamab[tiab] AND lazertinib[tiab] AND osimertinib[tiab] AND randomized controlled trial[pt]", 11,
        "The reports cover MARIPOSA and its secondary analyses, PALOMA-3 and skin toxicity management in COCOON. None randomized the two intensified regimens against each other."),
    ],
  },
  {
    id: "mnsclc-no-alk-head-to-head", kind: "absence", situation: ALK,
    statement: "The searches found no randomized comparison of first-line alectinib against lorlatinib.",
    intervention: arms.alex.intervention, comparator: arms.crown.intervention,
    searches: [
      headToHead("lorlatinib AND alectinib", 1,
        "NCT03737994 was a terminated study of genotype-directed treatment in previously treated patients."),
      pubmed("alectinib[tiab] AND lorlatinib[tiab] AND lung[tiab] AND randomized controlled trial[pt]", 2,
        "One report examined subsequent treatment after brigatinib in ALTA-1L. The other discussed the lack of direct trials."),
    ],
  },
  {
    id: "mnsclc-await-crown-os", kind: "absence", situation: ALK,
    statement: "The search found no final overall survival analysis from CROWN comparing lorlatinib with crizotinib.",
    ...arms.crown, outcome: { endpoint: "overall-survival" },
    searches: [
      ongoing("NCT03052608", "Active, no longer recruiting. Earlier results include a secondary survival analysis through 33 months. The registry posting alone does not establish final survival."),
      pubmed('CROWN[ti] AND lorlatinib[ti] AND "overall survival"[tiab]', 1,
        "The seven-year report says the event requirement for the protocol-specified survival analysis had not been met."),
    ],
  },
  {
    id: "mnsclc-await-insigna", kind: "absence", situation: { ...NON_SQUAMOUS, pdl1TumourCells: ["1-to-49", "50-or-more"] },
    statement: "For non-squamous disease with PD-L1 of at least 1%, no INSIGNA survival result was found comparing immediate chemoimmunotherapy with pembrolizumab first and chemotherapy at progression, with or without continued pembrolizumab.",
    outcome: { endpoint: "overall-survival" },
    searches: [
      ongoing("NCT03793179", "Active, no longer recruiting, without posted results. INSIGNA assigns three sequences in non-squamous disease with PD-L1 of at least 1%. PERSEE tested initial treatment in high PD-L1 disease without these assigned sequences."),
      pubmed("(NCT03793179[all] OR EA5163[tiab] OR S1709[tiab] OR INSIGNA[tiab]) AND (NSCLC[tiab] OR lung[tiab] OR pembrolizumab[tiab])", 0,
        "No PubMed record matched the registry number or trial names with these disease or drug terms."),
    ],
  },
];
