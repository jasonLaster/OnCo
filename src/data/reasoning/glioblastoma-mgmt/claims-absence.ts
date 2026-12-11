import type { ClaimInput } from "@/lib/reasoning/argument";
import { M, U } from "./situations";

const on = "2026-12-11";
const registry = (query: string, reading: string) => ({
  registry: "clinicaltrials.gov" as const, query, on, found: 1, reading, ongoingTrials: [query],
  url: `https://clinicaltrials.gov/api/v2/studies?query.term=${query}&countTotal=true`,
});
const pubmed = (query: string, found: number, reading: string) => ({
  registry: "pubmed" as const, query, on, found, reading,
  url: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}`,
});

// These searches concern overall survival in the named studies only.
export const absenceClaims: ClaimInput[] = [
  {
    id: "gbm-niraparib-pending", kind: "absence", situation: U,
    statement: "The searches found no overall survival result from the phase III trial testing niraparib in place of temozolomide for newly diagnosed MGMT-unmethylated glioblastoma.",
    searches: [
      registry("NCT06388733", "Active, no longer recruiting. The randomised trial compares niraparib with temozolomide. Overall survival is primary and no results were posted."),
      pubmed("NCT06388733 OR (niraparib[tiab] AND glioblastoma[tiab] AND unmethylated[tiab])", 0,
        "PubMed did not match the registry number. The title and abstract terms returned no records."),
    ],
  },
  {
    id: "gbm-lomustine-pending", kind: "absence", situation: M,
    statement: "The searches found no overall survival report from either of the two phase III trials seeking to confirm the CeTeG result in MGMT-methylated glioblastoma.",
    searches: [
      registry("NCT05095376", "NRG-BN011 is active, no longer recruiting. It compares lomustine and temozolomide with standard temozolomide alongside radiation. Overall survival is primary and no results were posted."),
      registry("NCT06419946", "Recruiting. This trial compares the chemotherapy schedules in IDH-wildtype disease with or without tumour treating fields. Overall survival is primary and no results were posted."),
      pubmed('NCT05095376 OR NCT06419946 OR "NRG-BN011"[tiab] OR (glioblastoma[tiab] AND "lomustine"[tiab] AND "phase III"[tiab] AND methylated[tiab])', 2,
        "PubMed did not match the registry numbers or protocol code. The two hits examined blood toxicity in CeTeG and imaging after off-study treatment. Neither reported a confirmatory trial."),
    ],
  },
];
