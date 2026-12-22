# Convex content fixes, 2026-12-22

Bundle: `src/data/corrections/convex-content-fixes-2026-12-22.bundle.json`. Not published. Base edition: sequence 60
(manifest `0bd531aa…`). No record overlaps the approved-products recheck bundle (89 drug records).

## Changed

| Record | Change | Source read on 2026-12-22 |
| --- | --- | --- |
| `paper-epcore-nhl-1-epcoritamab-jco-2023` | Removed trial `starglo` (a glofitamab trial). | [PMID 36548927](https://pubmed.ncbi.nlm.nih.gov/36548927/): the paper reports NCT03625037 only. |
| `trisst` | Added NCT00589537, its link and an enrolment note. | [ClinicalTrials.gov](https://clinicaltrials.gov/study/NCT00589537): secondary id ISRCTN65987321, 660 estimated. |
| `nct07512271` | Summary now says active, not recruiting. | [ClinicalTrials.gov](https://clinicaltrials.gov/study/NCT07512271) (updated 12 November 2026) and the [UCSF listing](https://clinicaltrials.ucsf.edu/trial/NCT07512271). |
| `cll-treatment-decision`, triplet option | The immature OS claim is no longer an argument against; the PFS summary says it is too early to tell about survival. | [PMC13634592](https://pmc.ncbi.nlm.nih.gov/articles/PMC13634592/): HR 0.891, 95% CI 0.568 to 1.398, immature. |
| Four `34069003-*-claim-no-control` defeaters | Replaced "a poor prognosis" with the study's selection criteria. | [PMID 34069003](https://pubmed.ncbi.nlm.nih.gov/34069003/) abstract. |

## Not changed

- `gupta-carboplatin-tnbc`: NCT03168880 is correct (its registry record names CTRI/2012/07/002802), but the record
  `nct03168880` already holds it. Adding it would give two trials one registry id. The two need the
  [merge rule](../../DUPLICATE-RECORDS.md); a bundle cannot retire a record.
- Mesothelioma: the epithelioid subgroup figures match their sources (KEYNOTE-483 HR 0.89, 0.70 to 1.13; CheckMate 743
  HR 0.85, 0.69 to 1.03). Recording them as disputing follows the reviewed rule in
  [the subgroup review](../../REASONING-CLOSURE.md), and a test pins the chemotherapy verdict as contested.
- "Arm size stored as count" (111 rows): the flagged rows are mostly equal counts over different denominators. Sampled rows
  were real counts. No row was shown to be wrong.
- Defeaters for PMID 41142474: 51% ER-positive and 37% HER2-positive match Supplemental Table 1. The figures are right; the
  held results do not quote them.
