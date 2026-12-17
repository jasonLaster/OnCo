import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-17";
const pmc = { label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11529396/" };

// Summary reproduces the indexed PubMed abstract verbatim.
export const papersWave76Pool438: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-martin-alonso-cfdna-priming-agents-science-2024",
    asOf,
    name: "Priming agents transiently reduce the clearance of cell-free DNA to improve liquid biopsies",
    authors: "Martin-Alonso C, Tabrizi S, Xiong K, Blewett T, Sridhar S, Crnjac A, Patel S, An Z, Bekdemir A, Shea D, Wang ST, Rodriguez-Aponte S, Naranjo CA, Rhoades J, Kirkpatrick JD, Fleming HE, Amini AP, Golub TR, Love JC, Bhatia SN, Adalsteinsson VA.",
    journal: "Science",
    year: 2024,
    doi: "10.1126/science.adf2341",
    pmid: "38236959",
    paperType: "translational",
    studyRole: "primary-report",
    changedPractice: false,
    journals: ["science"],
    technologies: ["liquid-biopsy", "mrd-testing", "mced"],
    terms: ["ctdna"],
    institutions: ["broad-institute", "mit-koch", "mgh"],
    people: ["viktor-adalsteinsson", "todd-golub"],
    tldr: "In mouse models, intravenous priming agents given 1 to 2 hours before a blood draw temporarily slowed cell-free DNA clearance and recovered more than 10 times as much circulating tumour DNA. Neither agent has been tested in people.",
    summary: "Liquid biopsies enable early detection and monitoring of diseases such as cancer, but their sensitivity remains limited by the scarcity of analytes such as cell-free DNA (cfDNA) in blood. Improvements to sensitivity have primarily relied on enhancing sequencing technology ex vivo. We sought to transiently augment the level of circulating tumor DNA (ctDNA) in a blood draw by attenuating its clearance in vivo. We report two intravenous priming agents given 1 to 2 hours before a blood draw to recover more ctDNA. Our priming agents consist of nanoparticles that act on the cells responsible for cfDNA clearance and DNA-binding antibodies that protect cfDNA. In tumor-bearing mice, they greatly increase the recovery of ctDNA and improve the sensitivity for detecting small tumors.",
    findings: [
      "Succinyl phosphoethanolamine liposomes inhibited macrophage uptake of mononucleosomes in vitro and transiently raised endogenous plasma cell-free DNA in healthy mice by 10.3-fold at 30 minutes (100 mg/kg) and 78.0-fold at 3 hours (300 mg/kg), returning to baseline within 5 and 24 hours.",
      "In a murine lung metastasis model tracked with a 1,822-variant tumour-informed assay, liposome priming (100 mg/kg) increased mutant molecule recovery by 4-fold, 19-fold and 60-fold at weeks 1, 2 and 3, and raised low-burden tumour detection sensitivity at a threshold of 2 variants from none detected to 75%.",
      "An engineered DNA-binding monoclonal antibody with abrogated Fc-gamma-receptor binding (aST3) increased plasma exogenous mononucleosome recovery at 60 minutes (0.641 versus 0.004 pg/uL, P = 0.007), raised mutant molecule recovery by a median of 19-fold at 4.0 mg/kg, and increased median tumour variants detected from 15% to 77%.",
    ],
    whatItMeans: "These preclinical experiments show a way to raise the amount of circulating tumour DNA available in a blood draw before sequencing begins, rather than only improving sequencing afterwards. Whether either priming agent is safe, well tolerated and effective in people remains untested.",
    caveats: [
      "Preclinical mouse and in vitro proof-of-concept study only; neither the liposomal priming agent nor the engineered DNA-binding antibody has undergone clinical testing in people.",
      "Investigators were not blinded to treatment groups during animal experiments, and liposome priming significantly lowered tumour fraction in an independent replicate cohort (P < 0.05), likely reflecting white blood cell DNA release at higher concentrations.",
      "Sensitivity estimates for smaller panels and tumour fractions of 1 to 10 parts per million (including 86% sensitivity at a 1 in 100,000 tumour fraction) rely on computational binomial down-sampling of mouse plasma rather than direct clinical blood draws.",
      "The abstract describes small-tumour detection sensitivity increasing from below 10% to above 75%, whereas Results reports no tumours detected in untreated low-burden mice and 75% in liposome-primed mice.",
    ],
    links: [
      pmc,
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/38236959/" },
      { label: "Science", url: "https://doi.org/10.1126/science.adf2341" },
    ],
    tags: ["europepmc-ingest"],
  },
];
