import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

// Uveal melanoma papers and trials for src/data/reasoning/uveal-melanoma. PubMed abstracts and ClinicalTrials.gov
// records read on 2026-12-12. Only records the corpus did not already hold are added. The two earlier IMCgp100-202
// reports, the FOCUS single-arm report and the IMCgp100-202 and FOCUS trial records were already held.
const asOf = "2026-12-12";
const UM = ["uveal-melanoma"];
const NIVO_IPI = ["nivolumab", "ipilimumab"];
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });
const doiLink = (label: string, doi: string) => ({ label, url: `https://doi.org/${doi}` });

function paper({ nct, ...p }: Omit<PaperInput, "kind" | "asOf" | "links"> & {
  pmid: string; doi: string; nct?: string;
}): PaperInput {
  return {
    ...p, kind: "paper", asOf,
    links: [
      doiLink(p.journal, p.doi),
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
      ...(nct ? [ct(nct)] : []),
    ],
  };
}

const papers: PaperInput[] = [
  paper({
    id: "paper-coms-iodine-125-five-year-mortality-arch-ophthalmol-2001", name: "COMS report 18: death rates after iodine-125 brachytherapy or removal of the eye",
    pmid: "11448319", doi: "10.1001/archopht.119.7.969", journal: "Archives of Ophthalmology", year: 2001, authors: "Diener-West M, Earle JD, Fine SL, et al.",
    paperType: "rct", studyRole: "primary-report", cancers: UM, trials: ["coms-medium-tumour"], participants: 1317,
    tldr: "Treating a medium-sized eye melanoma with a radiation plaque did not change death rates compared with removing the eye.",
    summary: "1,317 people with medium-sized choroidal melanoma, a form of uveal melanoma, were randomly assigned to removal of the eye or iodine-125 plaque brachytherapy. Five-year survival was 81% and 82%. The adjusted risk ratio for death with brachytherapy was 0.99.",
    whatItMeans: "For tumours of this size, keeping the eye with a radiation plaque did not cost survival.",
    caveats: ["Only medium-sized tumours.", "Proton beam treatment was not tested."],
  }),
  paper({
    id: "paper-coms-iodine-125-twelve-year-mortality-arch-ophthalmol-2006", name: "COMS report 28: twelve-year death rates after iodine-125 brachytherapy or removal of the eye",
    pmid: "17159027", doi: "10.1001/archopht.124.12.1684", journal: "Archives of Ophthalmology", year: 2006, authors: "Collaborative Ocular Melanoma Study Group",
    paperType: "rct", studyRole: "updated-analysis", cancers: UM, trials: ["coms-medium-tumour"], participants: 1317,
    tldr: "Twelve years on, there was still no survival difference between the radiation plaque and removing the eye.",
    summary: "Longer follow-up of 1,317 people with choroidal melanoma, a form of uveal melanoma. By 12 years, 43% after iodine-125 brachytherapy and 41% after removal of the eye had died. Death with confirmed melanoma spread was 21% and 17%.",
    whatItMeans: "The early finding held. Spread of the cancer remained a risk after either treatment, so follow-up continues for years.",
    caveats: ["515 people were eligible for the full 12 years of follow-up."],
  }),
  paper({
    id: "paper-coms-iodine-125-visual-acuity-ophthalmology-2001", name: "COMS report 16: vision in the three years after iodine-125 brachytherapy",
    pmid: "11158813", doi: "10.1016/s0161-6420(00)00526-1", journal: "Ophthalmology", year: 2001, authors: "Melia BM, Abramson DH, Albert DM, et al.",
    paperType: "observational", studyRole: "secondary-analysis", cancers: UM, trials: ["coms-medium-tumour"], participants: 623,
    tldr: "Keeping the eye does not mean keeping the sight: many treated eyes lost much of their vision within three years.",
    summary: "Vision in 623 people given iodine-125 brachytherapy for choroidal melanoma, a form of uveal melanoma. By three years, an estimated 43% of eyes that started better than 20/200 had fallen to 20/200 or worse, and 49% had lost six or more lines on the eye chart.",
    whatItMeans: "Loss of vision is common, especially with thicker tumours and tumours close to the centre of the retina.",
    caveats: ["One treatment group of the trial only.", "Includes eyes removed within three years."],
  }),
  paper({
    id: "paper-imcgp100-202-five-year-ann-oncol-2026", name: "IMCgp100-202: five-year survival with tebentafusp in metastatic uveal melanoma",
    pmid: "42162665", doi: "10.1016/j.annonc.2026.05.695", journal: "Annals of Oncology", year: 2026, authors: "Piperno-Neumann S, Rutkowski P, Hassel JC, et al.", nct: "NCT03070392",
    paperType: "rct", studyRole: "updated-analysis", cancers: UM, drugs: ["tebentafusp", "pembrolizumab", "ipilimumab", "dacarbazine"], trials: ["imcgp100-202"], participants: 378,
    tldr: "After five years, about twice as many people given tebentafusp were alive as among those given the doctor's choice of older medicine.",
    summary: "Final five-year analysis in previously untreated, HLA-A*02:01-positive metastatic uveal melanoma: tebentafusp against the investigator's choice of pembrolizumab, ipilimumab or dacarbazine. Median overall survival was 21.6 and 16.9 months (hazard ratio 0.67). Five-year survival was 16% and 8%.",
    whatItMeans: "The survival gain lasted. Most people in both groups had still died within five years.",
    caveats: ["Only people with the HLA-A*02:01 tissue type.", "Open-label trial."],
    journals: ["annals-of-oncology"],
  }),
  paper({
    id: "paper-scandium-isolated-hepatic-perfusion-jco-2023", name: "SCANDIUM: isolated liver perfusion with melphalan, tumour response and time to growth",
    pmid: "36940407", doi: "10.1200/JCO.22.01705", journal: "Journal of Clinical Oncology", year: 2023, authors: "Olofsson Bagge R, Nelson A, Shafazand A, et al.", nct: "NCT01785316",
    paperType: "rct", studyRole: "primary-report", cancers: UM, drugs: ["melphalan"], trials: ["scandium"], participants: 87,
    tldr: "A one-off operation that flushes the liver with chemotherapy shrank tumours far more often and held them back longer than the usual alternatives.",
    summary: "SCANDIUM randomised 93 people with previously untreated uveal melanoma spread to the liver only. The analysis included 87 people, 43 assigned to isolated hepatic perfusion with melphalan and 44 to best alternative care. Response rates were 40% and 4.5%. Median progression-free survival was 7.4 and 3.3 months (hazard ratio 0.21).",
    whatItMeans: "It controls liver disease for longer. This report did not give the survival result.",
    caveats: ["Open-label.", "Alternatives in the control group varied.", "One treatment-related death with perfusion."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-scandium-survival-ann-surg-2025", name: "SCANDIUM: final survival and quality of life after isolated liver perfusion",
    pmid: "38420778", doi: "10.1097/SLA.0000000000006255", journal: "Annals of Surgery", year: 2025, authors: "Olofsson Bagge R, Nelson A, Shafazand A, et al.",
    paperType: "rct", studyRole: "updated-analysis", cancers: UM, drugs: ["melphalan"], trials: ["scandium"], participants: 87,
    tldr: "The liver operation did not reach its main goal of showing that more people were alive at two years.",
    summary: "Final results in uveal melanoma spread to the liver: 24-month survival was 46.5% with isolated hepatic perfusion with melphalan and 29.5% with best alternative care (P = 0.12). Median survival was 21.7 and 17.6 months (hazard ratio 0.64, 95% CI 0.37 to 1.10).",
    whatItMeans: "Survival may be better, but the trial did not show it. The primary endpoint was not met.",
    caveats: ["Primary endpoint not met.", "Small trial."],
  }),
  paper({
    id: "paper-gem-1402-nivolumab-ipilimumab-uveal-jco-2021", name: "GEM-1402: first-line nivolumab and ipilimumab in metastatic uveal melanoma",
    pmid: "33417511", doi: "10.1200/JCO.20.00550", journal: "Journal of Clinical Oncology", year: 2021, authors: "Piulats JM, Espinosa E, de la Cruz Merino L, et al.", nct: "NCT02626962",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: UM, drugs: NIVO_IPI, trials: ["gem-1402"], participants: 52,
    tldr: "Two immune medicines together helped some people with eye melanoma that had spread, but far fewer than in skin melanoma.",
    summary: "52 people with previously untreated metastatic uveal melanoma received nivolumab and ipilimumab. 51.9% were alive at 12 months. Median overall survival was 12.7 months and median progression-free survival 3.0 months. There was no comparison group.",
    whatItMeans: "An option where tebentafusp cannot be used, with modest and uncontrolled evidence.",
    caveats: ["No comparison group.", "Judged against past chemotherapy results."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-chopin-perfusion-ipilimumab-nivolumab-lancet-oncol-2026", name: "CHOPIN: liver perfusion with or without ipilimumab and nivolumab",
    pmid: "41785896", doi: "10.1016/S1470-2045(25)00720-X", journal: "The Lancet Oncology", year: 2026, authors: "van den Hoek L, Burgmans M, Tong T, et al.", nct: "NCT04283890",
    paperType: "rct", studyRole: "primary-report", cancers: UM, drugs: ["melphalan", ...NIVO_IPI], trials: ["chopin"], participants: 76,
    tldr: "Adding two immune medicines to liver perfusion held the cancer back longer, with many more severe side effects.",
    summary: "76 people with untreated liver-only or liver-dominant metastatic uveal melanoma were randomised to percutaneous hepatic perfusion with melphalan plus ipilimumab and nivolumab or perfusion alone. One-year progression-free survival was 54.7% and 15.8% (hazard ratio 0.34). Grade 3 or 4 treatment-related side effects occurred in 82% and 41%.",
    whatItMeans: "Promising, from one small phase 2 trial at one centre.",
    caveats: ["Phase 2, single centre.", "The primary measure was time without progression, not survival.", "One treatment-related death from triple M syndrome with the combination."],
    journals: ["lancet-oncology"],
  }),
];

const trials: TrialInput[] = [
  {
    id: "coms-medium-tumour", kind: "trial", asOf, name: "COMS medium tumour trial", aka: ["Collaborative Ocular Melanoma Study, iodine-125 brachytherapy trial"],
    nct: "NCT00000124", phase: "3", status: "completed", yearReported: 2001, sponsor: "National Eye Institute", enrolled: 1317,
    setting: "Medium-sized choroidal melanoma, a form of uveal melanoma, without spread: iodine-125 plaque brachytherapy against removal of the eye",
    tldr: "The trial that showed a radiation plaque can replace removing the eye for medium-sized eye melanoma without changing death rates.",
    summary: "The Collaborative Ocular Melanoma Study randomised 1,317 people with medium-sized choroidal melanoma, a form of uveal melanoma, to iodine-125 plaque brachytherapy or enucleation. Five-year survival was 82% and 81%, and no survival difference appeared with follow-up to 12 years.",
    result: "Five-year survival 82% with brachytherapy and 81% with enucleation (risk ratio 0.99).",
    cancers: UM, technologies: ["brachytherapy"],
    keyPapers: ["paper-coms-iodine-125-five-year-mortality-arch-ophthalmol-2001", "paper-coms-iodine-125-twelve-year-mortality-arch-ophthalmol-2006", "paper-coms-iodine-125-visual-acuity-ophthalmology-2001"],
    links: [ct("NCT00000124"), doiLink("Archives of Ophthalmology 2006", "10.1001/archopht.124.12.1684")],
  },
  {
    id: "scandium", kind: "trial", asOf, name: "SCANDIUM", nct: "NCT01785316", phase: "3", status: "negative", yearReported: 2023,
    sponsor: "Vastra Gotaland Region", enrolled: 93,
    setting: "Previously untreated uveal melanoma spread to the liver only: one isolated hepatic perfusion with melphalan against best alternative care",
    tldr: "Flushing the liver with chemotherapy during an operation controlled tumours longer, but did not clearly lengthen life.",
    summary: "SCANDIUM randomised people with isolated liver metastases from uveal melanoma to isolated hepatic perfusion with melphalan or best alternative care. Response and progression-free survival favoured perfusion. The primary endpoint, survival at 24 months, was not met.",
    result: "24-month survival 46.5% against 29.5% (P = 0.12); median progression-free survival 7.4 against 3.3 months.",
    drugs: ["melphalan"], cancers: UM,
    keyPapers: ["paper-scandium-isolated-hepatic-perfusion-jco-2023", "paper-scandium-survival-ann-surg-2025"],
    links: [ct("NCT01785316"), doiLink("Journal of Clinical Oncology 2023", "10.1200/JCO.22.01705")],
  },
  {
    id: "gem-1402", kind: "trial", asOf, name: "GEM-1402", nct: "NCT02626962", phase: "2", status: "completed", yearReported: 2021,
    sponsor: "Grupo Español Multidisciplinar de Melanoma", enrolled: 52,
    setting: "Previously untreated metastatic uveal melanoma: nivolumab with ipilimumab, one group",
    tldr: "A one-group study of two immune medicines in eye melanoma that had spread.",
    summary: "GEM-1402 gave nivolumab and ipilimumab to 52 people with previously untreated metastatic uveal melanoma. Twelve-month overall survival was 51.9%. There was no comparison group.",
    result: "12-month survival 51.9%; median overall survival 12.7 months.",
    drugs: NIVO_IPI, cancers: UM, technologies: ["checkpoint-inhibitor"],
    keyPapers: ["paper-gem-1402-nivolumab-ipilimumab-uveal-jco-2021"],
    links: [ct("NCT02626962"), doiLink("Journal of Clinical Oncology 2021", "10.1200/JCO.20.00550")],
  },
  {
    id: "chopin", kind: "trial", asOf, name: "CHOPIN", nct: "NCT04283890", phase: "2", status: "positive", yearReported: 2026,
    sponsor: "Leiden University Medical Center", enrolled: 76,
    setting: "Untreated liver-only or liver-dominant metastatic uveal melanoma: percutaneous hepatic perfusion with melphalan, with or without ipilimumab and nivolumab",
    tldr: "Tests whether adding two immune medicines to liver perfusion holds eye melanoma back longer. It did, with more side effects.",
    summary: "CHOPIN randomised 76 eligible people with uveal melanoma spread mainly to the liver to percutaneous hepatic perfusion with melphalan alone or with ipilimumab and nivolumab. One-year progression-free survival was higher with the combination, as were severe side effects.",
    result: "One-year progression-free survival 54.7% against 15.8% (hazard ratio 0.34).",
    drugs: ["melphalan", ...NIVO_IPI], cancers: UM, technologies: ["percutaneous-hepatic-perfusion", "checkpoint-inhibitor"],
    keyPapers: ["paper-chopin-perfusion-ipilimumab-nivolumab-lancet-oncol-2026"],
    links: [ct("NCT04283890"), doiLink("The Lancet Oncology 2026", "10.1016/S1470-2045(25)00720-X")],
  },
];

/**
 * The IMCgp100-202 record printed the first analysis. Its headline is replaced with the five-year figures (applied by
 * src/data/spikes/index.ts), so that the trial page and the argument graph state the same cut.
 */
export const uvealReadouts: Record<string, string> = {
  "imcgp100-202": "After at least five years, median overall survival was 21.6 months with tebentafusp and 16.9 months with investigator's choice (hazard ratio 0.67); 16% and 8% were alive at five years.",
};

const spike: Spike = {
  cancerId: "uveal-melanoma", patch: {}, entities: [...papers, ...trials],
  supplements: [
    { id: "paper-imcgp100-202-n-engl-j-med-2021", cancers: UM, drugs: ["tebentafusp"] },
    { id: "paper-imcgp100-202-n-engl-j-med-2023-update", cancers: UM, drugs: ["tebentafusp"] },
    { id: "paper-zager-ann-surg-oncol", cancers: UM, drugs: ["melphalan"], trials: ["nct02678572"] },
    { id: "imcgp100-202", cancers: UM, keyPapers: ["paper-imcgp100-202-five-year-ann-oncol-2026"] },
    {
      id: "uveal-melanoma",
      trials: ["coms-medium-tumour", "imcgp100-202", "scandium", "nct02678572", "gem-1402", "chopin"],
      keyPapers: [
        "paper-coms-iodine-125-twelve-year-mortality-arch-ophthalmol-2006", "paper-imcgp100-202-five-year-ann-oncol-2026",
        "paper-scandium-survival-ann-surg-2025", "paper-chopin-perfusion-ipilimumab-nivolumab-lancet-oncol-2026",
      ],
    },
  ],
};

export default spike;
