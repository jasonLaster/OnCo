import type { ClaimInput } from "@/lib/reasoning/argument";
import { BCS, MASTECTOMY } from "./situations";

const on = "2026-12-11";
const registry = (query: string, trial: string, reading: string) => ({
  registry: "clinicaltrials.gov" as const, query, on, found: 1, reading, ongoingTrials: [trial],
  url: `https://clinicaltrials.gov/api/v2/studies?query.term=${encodeURIComponent(query)}&countTotal=true`,
});
const pubmed = (query: string, found: number, reading: string) => ({
  registry: "pubmed" as const, query, on, found, reading,
  url: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}`,
});

// Searches concern the named trials' outcomes only. Neither search tests all radiotherapy omission evidence.
export const absenceClaims: ClaimInput[] = [
  {
    id: "bsurg-debra-pending", kind: "absence", situation: BCS,
    statement: "The searches found no DEBRA primary result on whether endocrine therapy alone after lumpectomy preserves same-breast control in its genomically selected population.",
    searches: [
      registry('"NRG-BR007"', "NCT04852887", "DEBRA randomises endocrine treatment with or without breast irradiation. The registry lists recruiting, with no results posted. The primary outcome is time to invasive or noninvasive ipsilateral breast tumour recurrence."),
      pubmed('NCT04852887 OR "NRG-BR007"[tiab] OR (DEBRA[tiab] AND breast[tiab] AND radiation[tiab])', 1,
        "The single record was a commentary on omission for low-risk disease. PubMed did not match the quoted protocol code. No primary DEBRA outcome report was found."),
    ],
  },
  {
    id: "bsurg-tailor-pending", kind: "absence", situation: MASTECTOMY,
    statement: "The searches found no TAILOR RT result for omitting chest-wall and regional irradiation after mastectomy in biomarker-selected disease.",
    searches: [
      registry('"MA.39" AND "breast"', "NCT03488693", "Active, no longer recruiting, no results posted. After mastectomy the arms are no radiation versus chest-wall and regional radiation. After conservation both arms receive whole-breast radiation. The primary outcome is breast cancer recurrence-free interval."),
      pubmed('NCT03488693 OR "TAILOR RT"[tiab] OR ("MA.39"[tiab] AND breast[tiab])', 8,
        "One review discusses TAILOR RT, one observational study models its eligibility and six hits use tailor as a verb. The registry number did not match in PubMed. None reports the randomised outcome."),
    ],
  },
];
