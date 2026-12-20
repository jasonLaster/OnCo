import type { PaperInput, TrialInput } from "@/lib/schema";

export const papersPool594: PaperInput[] = [
  {
    "kind": "paper",
    "id": "paper-comen-cryoablation",
    "name": "Preoperative immune checkpoint inhibition and cryoablation in early-stage breast cancer.",
    "pmid": "38333710",
    "doi": "10.1016/j.isci.2024.108880",
    "year": 2024,
    "journal": "iScience",
    "authors": "Comen E, Budhu S, Elhanati Y, et al.",
    "paperType": "nonrandomized-trial",
    "studyRole": "primary-report",
    "findings": [
      "All five women had their planned breast surgery on time after cryoablation and immunotherapy."
    ],
    "caveats": [
      "This small pilot had no control group. An unplanned operation on the lymph nodes was delayed and ultimately declined."
    ],
    "whatItMeans": "Meeting the surgery schedule does not rule out serious side effects later.",
    "cancers": [
      "breast-cancer"
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10850740/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT02833233"
      }
    ],
    "asOf": "2026-12-19",
    "tldr": "All five women had their planned breast surgery on time after cryoablation and immunotherapy.",
    "summary": "Women received ipilimumab and nivolumab before the tumour was frozen. One woman later developed severe liver toxicity while also taking exemestane.",
    "trials": [
      "nct02833233"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT02833233",
        "url": "https://clinicaltrials.gov/study/NCT02833233",
        "relation": "primary-study"
      }
    ]
  },
  {
    "kind": "paper",
    "id": "paper-nova-hrr",
    "name": "Ad hoc Analysis of the Phase III ENGOT-OV16/NOVA Study: Niraparib Efficacy in Germline BRCA Wild-type Recurrent Ovarian Cancer with Homologous Recombination Repair Defects.",
    "pmid": "36970052",
    "doi": "10.1158/2767-9764.CRC-22-0240",
    "year": 2022,
    "journal": "Cancer research communications",
    "authors": "Mirza MR, Lindahl G, Mahner S, et al.",
    "paperType": "rct",
    "studyRole": "biomarker-substudy",
    "findings": [
      "In NOVA, researchers looked at how long recurrent ovarian cancer stayed under control in groups defined by tumour DNA repair genes."
    ],
    "caveats": [
      "The researchers chose these analyses after the trial began and did not adjust for multiple comparisons. Some groups were small."
    ],
    "whatItMeans": "The subgroup estimates cannot establish which test should guide treatment.",
    "cancers": [
      "ovarian"
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10035404/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT01847274"
      }
    ],
    "asOf": "2026-12-19",
    "tldr": "In NOVA, researchers looked at how long recurrent ovarian cancer stayed under control in groups defined by tumour DNA repair genes.",
    "summary": "The analysis compared niraparib maintenance with placebo in patients without an inherited BRCA mutation. Median time without progression varied across tumour groups.",
    "trials": [
      "nct01847274"
    ],
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT01847274",
        "url": "https://clinicaltrials.gov/study/NCT01847274",
        "relation": "parent-trial"
      }
    ]
  },
  {
    "kind": "paper",
    "id": "paper-levee-pembrolizumab",
    "name": "Impact of neoadjuvant pembrolizumab adherence on pathologic complete response in triple-negative breast cancer: a real-world analysis.",
    "pmid": "38656345",
    "doi": "10.1093/oncolo/oyae064",
    "year": 2024,
    "journal": "The oncologist",
    "authors": "LeVee A, Wong M, Flores S, et al.",
    "paperType": "real-world",
    "studyRole": "primary-report",
    "findings": [
      "Patients who completed at least eight cycles of pembrolizumab before surgery had higher odds of a complete response."
    ],
    "caveats": [
      "Patients were not randomly assigned to a number of cycles. Follow-up after surgery was short."
    ],
    "whatItMeans": "The study cannot tell whether giving more cycles would cause more complete responses.",
    "cancers": [
      "tnbc"
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11224989/"
      }
    ],
    "asOf": "2026-12-19",
    "tldr": "Patients who completed at least eight cycles of pembrolizumab before surgery had higher odds of a complete response.",
    "summary": "City of Hope researchers reviewed records of patients with early triple-negative breast cancer who received chemotherapy and pembrolizumab. They checked for invasive cancer in the breast and lymph nodes at surgery."
  }
];

export const trialsPool594: TrialInput[] = [
  {
    "kind": "trial",
    "id": "nct02833233",
    "name": "Preoperative cryoablation with ipilimumab and nivolumab",
    "nct": "NCT02833233",
    "setting": "Operable early breast cancer",
    "phase": "not-applicable",
    "keyPapers": [
      "paper-comen-cryoablation"
    ],
    "result": "All five women had their planned breast surgery on time after cryoablation and immunotherapy.",
    "cancers": [
      "breast-cancer"
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10850740/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT02833233"
      }
    ],
    "asOf": "2026-12-19",
    "tldr": "All five women had their planned breast surgery on time after cryoablation and immunotherapy.",
    "summary": "Women received ipilimumab and nivolumab before the tumour was frozen. One woman later developed severe liver toxicity while also taking exemestane."
  },
  {
    "kind": "trial",
    "id": "nct01847274",
    "name": "ENGOT-OV16/NOVA",
    "nct": "NCT01847274",
    "setting": "Maintenance after platinum chemotherapy for recurrent ovarian cancer",
    "phase": "3",
    "keyPapers": [
      "paper-nova-hrr",
      "paper-niraparib-ovarian-n-engl-j-med-2016"
    ],
    "result": "In NOVA, researchers looked at how long recurrent ovarian cancer stayed under control in groups defined by tumour DNA repair genes.",
    "cancers": [
      "ovarian"
    ],
    "links": [
      {
        "label": "Full text",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10035404/"
      },
      {
        "label": "ClinicalTrials.gov",
        "url": "https://clinicaltrials.gov/study/NCT01847274"
      }
    ],
    "asOf": "2026-12-19",
    "tldr": "In NOVA, researchers looked at how long recurrent ovarian cancer stayed under control in groups defined by tumour DNA repair genes.",
    "summary": "The analysis compared niraparib maintenance with placebo in patients without an inherited BRCA mutation. Median time without progression varied across tumour groups."
  }
];
