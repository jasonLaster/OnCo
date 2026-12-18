import type { EnrolmentEnvelope, SourceQuote } from "@/lib/reasoning/argument";

/**
 * Protocol envelopes for trial cohorts that share a registered protocol with a cohort already covered under the
 * same ClinicalTrials.gov registration (`enrolment-envelopes-wave16.ts`), plus the DESTINY-Breast04 hormone-receptor-
 * positive cohort. Each quotation was checked on 17 December 2026 against the live v2 API record (eligibility text,
 * minimum or maximum age field) or, for one line, the open-access full text. A bound the registry does not print is
 * left out, as is any bound with an alternative route the envelope cannot carry (the AUGMENT-101 Karnofsky route).
 */
const checkedOn = "2026-12-17";
const registry = (nct: string, field: string, text: string): SourceQuote => ({
  label: `ClinicalTrials.gov ${nct}, ${field}`, url: `https://clinicaltrials.gov/study/${nct}`, text, checkedOn,
});
const paper = (label: string, pmc: string, text: string): SourceQuote => ({ label, url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmc}/`, text, checkedOn });

type Protocol = { trial: string; cohorts: string[]; envelope: EnrolmentEnvelope };
export const flagshipProtocols: Protocol[] = [
  {
    trial: "sysucc-001", cohorts: ["sysucc-001-fas"],
    envelope: {
      ageMin: 18, ageMax: 70, cns: "excluded",
      sources: [
        registry("NCT01112826", "eligibility criteria", "Patients must be >=18 years of age;"),
        registry("NCT01112826", "maximum age field", "70 Years"),
        registry("NCT01112826", "eligibility criteria", "Chest, abdominal, bone imaging performed with 3 months prior to randomization must not reveal the presence of distant spread;"),
      ],
    },
  },
  {
    trial: "keynote-355", cohorts: ["keynote-355-asia-cps1"],
    envelope: {
      ecogMax: 1, ageMin: 18, cns: "treated-stable-only",
      sources: [
        registry("NCT02819518", "minimum age field", "18 Years"),
        registry("NCT02819518", "eligibility criteria", "Has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1, as assessed within 10 days prior to the start of study drug."),
        registry("NCT02819518", "eligibility criteria", "Has known active central nervous system (CNS) metastases and/or carcinomatous meningitis. Participants with previously treated brain metastases may participate provided they have stable brain metastases and did not receive chemotherapy for metastatic breast cancer."),
      ],
    },
  },
  {
    trial: "destiny-breast04", cohorts: ["mhrpos-db04"],
    envelope: {
      ageMin: 18, cns: "treated-stable-only",
      sources: [
        registry("NCT03734029", "minimum age field", "18 Years"),
        registry("NCT03734029", "eligibility criteria", "Is the age of majority in their country"),
        registry("NCT03734029", "eligibility criteria", "Has spinal cord compression or clinically active central nervous system metastases"),
        paper("DESTINY-Breast04, eligibility", "PMC10561652", "Patients with treated, stable brain metastases were eligible"),
      ],
    },
  },
  {
    trial: "majestec-1", cohorts: ["mm-majestec-c"],
    envelope: {
      ecogMax: 1,
      sources: [
        registry("NCT04557098", "eligibility criteria", "Eastern Cooperative Oncology Group (ECOG) Performance Status score of 0 or 1"),
      ],
    },
  },
  {
    trial: "javelin-merkel-200", cohorts: ["csccm-jav-b"],
    envelope: {
      ecogMax: 1, ageMin: 18, cns: "treated-stable-only",
      sources: [
        registry("NCT02155647", "eligibility criteria", "Age 18 years and above"),
        registry("NCT02155647", "eligibility criteria", "Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1"),
        registry("NCT02155647", "eligibility criteria", "Participants with active central nervous system (CNS) metastases are excluded. Participants with a history of treated CNS metastases (by surgery or radiation therapy) are not eligible unless they have fully recovered from treatment, demonstrated no progression for at least 2 months, and do not require continued steroid therapy"),
      ],
    },
  },
  {
    trial: "keynote-158", cohorts: ["anal-scc-keynote"],
    envelope: {
      ecogMax: 1,
      sources: [
        registry("NCT02628067", "eligibility criteria", "Performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Scale within 3 days prior to first dose of pembrolizumab"),
      ],
    },
  },
  {
    trial: "aspen-wm", cohorts: ["wm-aspen-second"],
    envelope: {
      ecogMax: 2, ageMin: 18,
      sources: [
        registry("NCT03053440", "eligibility criteria", "Age ≥ 18 years old"),
        registry("NCT03053440", "eligibility criteria", "Eastern Cooperative Oncology Group (ECOG) performance status of 0-2"),
      ],
    },
  },
  {
    trial: "sunrise-1", cohorts: ["p14-gu-sun-c2"],
    envelope: {
      ecogMax: 2, cns: "excluded",
      sources: [
        registry("NCT04640623", "eligibility criteria", "Eastern Cooperative Oncology Group (ECOG) performance status Grade 0, 1, or 2"),
        registry("NCT04640623", "eligibility criteria", "Presence or history of histologically confirmed, muscle-invasive, locally advanced, nonresectable, or metastatic urothelial carcinoma (that is, T2, T3, T4, and/or Stage IV)"),
      ],
    },
  },
  {
    trial: "nct03740529", cohorts: ["iml-bruin-all"],
    envelope: {
      ecogMax: 2,
      sources: [
        registry("NCT03740529", "eligibility criteria", "Eastern Cooperative Oncology Group (ECOG) 0-2."),
      ],
    },
  },
  {
    trial: "actg-a5263", cohorts: ["ks-a5263-bv"],
    envelope: {
      ageMin: 18,
      sources: [
        registry("NCT01435018", "minimum age field", "18 Years"),
      ],
    },
  },
  {
    trial: "anbl1221", cohorts: ["nbl-expanded"],
    envelope: {
      ecogMax: 2,
      sources: [
        registry("NCT01767194", "eligibility criteria", "Patients must have a performance status corresponding to Eastern Cooperative Oncology Group (ECOG) scores of 0, 1 or 2; use Karnofsky for patients \\> 16 years of age and Lansky for patients =\\< 16 years of age"),
      ],
    },
  },
  {
    trial: "cml-euro-ski", cohorts: ["cml-euro-ski-final"],
    envelope: {
      ageMin: 18,
      sources: [
        registry("NCT01596114", "minimum age field", "18 Years"),
      ],
    },
  },
];
