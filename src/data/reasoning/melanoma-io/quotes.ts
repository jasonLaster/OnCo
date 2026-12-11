/**
 * Sentences quoted from trial registry records and full texts where they carry a fact the abstracts do not. Read on
 * 2026-12-11; registry text is ClinicalTrials.gov's, full text is PubMed Central's.
 */
const checkedOn = "2026-12-11";

export const NADINA_ARM_A = { label: "NADINA registry record (NCT04949113), arm A: Neoadjuvant", url: "https://clinicaltrials.gov/study/NCT04949113", checkedOn,
  text: "Patients with a pathologic partial or non-response in arm A will also receive adjuvant nivolumab 480 mg every 4 weeks 11 cycles. In case of BRAF V600E/K mutation-positivity, patients will be treated with adjuvant dabrafenib plus trametinib for 46 weeks instead." };

export const DREAMSEQ_BOUNDARY = { label: "DREAMseq, J Clin Oncol 2023 (PMC9839305), Results", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9839305/", checkedOn,
  text: "The protocol-specified comparison of 2-year OS rates by the Mantel-Haenszel chi-square test did not cross the efficacy boundary ( P = .163); however, 2-year OS rates from a Kaplan-Meier analysis indicated a significant difference and crossed the O'Brien Fleming boundary at 59% information time." };

export const DREAMSEQ_PRIOR_ADJUVANT = { label: "DREAMseq registry record (NCT02224781), eligibility", url: "https://clinicaltrials.gov/study/NCT02224781", checkedOn,
  text: "Patients may have had prior systemic therapy in the adjuvant setting; however this adjuvant treatment must not have included a CTLA4 or PD1 pathway blocking antibody or a BRAF/MEK inhibitor." };
