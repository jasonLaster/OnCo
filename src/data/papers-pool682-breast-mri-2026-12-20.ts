import type { PaperInput } from "@/lib/schema";

export const papersPool682: PaperInput[] = [
  {
    id: "paper-dalonzo-3d-automated-mri-nac-involvement-eur-radiol-exp-2019",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Nipple-sparing mastectomy: external validation of a three-dimensional automated method to predict nipple occult tumour involvement on preoperative breast MRI",
    journal: "European Radiology Experimental",
    authors: "D'Alonzo M, Martincich L, Fenoglio A, et al.",
    year: 2019,
    pmid: "31388834",
    doi: "10.1186/s41747-019-0108-3",
    paperType: "observational",
    studyRole: "primary-report",
    participants: 77,
    cancers: ["breast-cancer"],
    drugs: [],
    trials: [],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6684692/",
      },
    ],
    tldr: "In an external validation cohort of 72 patients with breast cancer who underwent total or skin-sparing mastectomy after preoperative MRI (23 with occult nipple involvement at pathology), a 3D automated tumour-to-nipple-areola complex distance method had an AUC of 0.76 versus 0.72 for 2D manual measurement (P = 0.431).",
    summary:
      "This single-centre retrospective study evaluated a previously developed 3D automated preoperative breast MRI segmentation and tumour-to-nipple-areola complex (NAC) distance algorithm against standard 2D manual axial measurement on an external 1.5-T MRI dataset from 77 total or skin-sparing mastectomy patients (72 evaluable; 23 [32%] with occult NAC tumour involvement on final paraffin pathology). Diagnostic accuracy was compared across ROC-optimal cut-offs (≤30 mm automated versus ≤21 mm manual) and fixed clinical thresholds (≤5 mm, ≤10 mm, and ≤20 mm).",
    whatItMeans:
      "On an external MRI scanner and protocol, the 3D automated method achieved overall discrimination comparable to 2D manual measurement without a statistically significant AUC difference. At the ≤10 mm threshold, automated measurement showed 100.0% specificity and 100.0% positive predictive value but only 26.1% sensitivity, meaning intraoperative subareolar frozen-section pathology remains necessary when selecting candidates for nipple-sparing mastectomy.",
    caveats: [
      "Retrospective single-centre cohort: 77 patients with complete MRI datasets were retrieved from 403 mastectomy specimens, and 72 were evaluated after excluding 2 tumour-detection failures, 2 nipple segmentation or malposition failures, and 1 missing pathology specification; no prospective surgical decision-making outcomes were measured.",
      "Internal printing discrepancies exist in the published article: the Abstract reports automated AUC 0.77 and swaps positive predictive value (87.5%) and negative predictive value (56.3%) compared with Results (AUC 0.76) and Table 2 (PPV 56.3%, NPV 87.5%); at the 20 mm cut-off, Results states automated sensitivity was higher than manual (P < 0.001), whereas Table 2 lists automated sensitivity 34.8% versus manual 73.9%; Results also reports 141 of 154 properly segmented nipples while referring to both nipples of 72 patients.",
      "The optimal automated cut-off shifted from ≤21 mm in the development study to ≤30 mm in this external dataset, and sensitivity at ≤10 mm (26.1%) leaves most patients with occult NAC involvement undetected on MRI alone.",
    ],
    findings: [
      "The 3D automated tumour-to-NAC distance was computed in 72 of 77 patients (93.5%), with 97% per-lesion tumour detection sensitivity (95% CI 91% to 100%) and 141 of 154 nipples properly segmented (92%, 95% CI 86% to 95%); occult NAC tumour involvement was present at pathology in 23 of 72 patients (32%).",
      "Overall ROC discrimination did not differ significantly between 3D automated and 2D manual tumour-to-NAC distance (AUC 0.76 in Results [0.77 in Abstract] versus 0.72; P = 0.431).",
      "At ROC-optimal cut-offs (≤30 mm automated versus ≤21 mm manual) in Table 2, sensitivity was 78.3% versus 73.9% (P = 0.537), specificity 71.4% versus 61.2% (P = 0.197), PPV 56.3% versus 47.2% (P = 0.276), NPV 87.5% versus 83.3% (P = 0.477), and accuracy 73.6% versus 65.3% (P = 0.281).",
      "At ≤10 mm, automated measurement achieved 100.0% specificity, 100.0% PPV, 26.1% sensitivity, 74.3% NPV, and 76.4% accuracy, compared with 85.7% specificity, 58.8% PPV, 43.5% sensitivity, 76.4% NPV, and 72.2% accuracy for manual measurement.",
    ],
  },
];
