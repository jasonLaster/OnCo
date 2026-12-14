import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

// Europe PMC identities and reports checked 11 December 2026. The publication
// results keep the initial and later estimates under their respective PMIDs.
function paper(p: Omit<PaperInput, "kind" | "asOf" | "links" | "cancers"> & { doi: string; pmid: string; nct: string }): PaperInput {
  const { nct, ...rest } = p;
  return {
    ...rest, kind: "paper", asOf: "2026-12-11", cancers: ["multiple-myeloma"], tags: ["reasoning-pilot"],
    links: [
      { label: p.journal, url: `https://doi.org/${p.doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
      { label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` },
    ],
  };
}

const spike: Spike = {
  cancerId: "multiple-myeloma",
  patch: {},
  entities: [
    paper({
      id: "paper-imroz-nejm-2024", name: "Isatuximab, Bortezomib, Lenalidomide, and Dexamethasone for Multiple Myeloma",
      authors: "Facon T, Dimopoulos MA, Leleu XP, et al.", journal: "N Engl J Med", year: 2024,
      doi: "10.1056/nejmoa2400712", pmid: "38832972", nct: "NCT03319667", participants: 446, paperType: "rct", studyRole: "primary-report",
      tldr: "Adding isatuximab to the first treatment kept myeloma under control longer in adults up to age 80 who could not have a transplant.",
      summary: "IMROZ randomly assigned 446 adults aged 18 to 80 to bortezomib, lenalidomide and dexamethasone (VRd) with or without isatuximab. At five years, an estimated 63.2% with isatuximab and 45.2% without it were alive without progression. More patients on isatuximab had a complete response with no detectable residual disease. Serious adverse events were common in both groups.",
      findings: ["The hazard ratio for progression or death was 0.60 (98.5% confidence interval 0.41 to 0.88).", "MRD-negative complete response occurred in 55.5% versus 40.9%."],
      whatItMeans: "The comparison tells us what adding isatuximab did in this age group. It leaves the choice between isatuximab and daratumumab open.",
      trials: ["imroz"], drugs: ["isatuximab", "bortezomib", "lenalidomide", "dexamethasone"],
    }),
    paper({
      id: "paper-maia-long-term-leukemia-2025", name: "Daratumumab/lenalidomide/dexamethasone in transplant-ineligible newly diagnosed myeloma: MAIA long-term outcomes",
      authors: "Facon T, Moreau P, Weisel K, et al.", journal: "Leukemia", year: 2025,
      doi: "10.1038/s41375-024-02505-2", pmid: "40016302", nct: "NCT02252172", participants: 737, paperType: "rct", studyRole: "updated-analysis",
      tldr: "People who could not have a transplant lived longer when daratumumab was added to lenalidomide and dexamethasone.",
      summary: "MAIA followed 737 people with newly diagnosed myeloma for a median of 64.5 months. Patients assigned daratumumab with lenalidomide and dexamethasone had a median of 61.9 months without progression compared with 34.4 months on the two drugs alone. The chance of being alive at five years was also higher with daratumumab. Severe infections were more common.",
      findings: ["Five-year survival was 66.6% versus 53.6%.", "Grade 3 or 4 infections occurred in 42.6% versus 29.6%."],
      whatItMeans: "MAIA shows a survival gain from adding daratumumab to this two-drug combination. Neither group received bortezomib as part of the study regimen.",
      trials: ["maia"], drugs: ["daratumumab", "lenalidomide", "dexamethasone"],
    }),
    paper({
      id: "paper-maia-final-leukemia-2026", name: "Daratumumab, lenalidomide, and dexamethasone in transplant-ineligible newly diagnosed multiple myeloma: MAIA final survival analysis",
      authors: "Facon T, Kumar SK, Orlowski RZ, et al.", journal: "Leukemia", year: 2026,
      doi: "10.1038/s41375-026-03097-9", pmid: "42637879", nct: "NCT02252172", participants: 737, paperType: "rct", studyRole: "updated-analysis",
      tldr: "After seven years, more than half of those assigned daratumumab alongside lenalidomide and dexamethasone were alive, compared with about four in ten on the two drugs alone.",
      summary: "MAIA followed 737 people with newly diagnosed myeloma who could not have a transplant. The trial continued to collect survival data after the earlier report. At a median follow-up of 89.3 months, median overall survival was 90.3 months with daratumumab plus lenalidomide and dexamethasone and 64.1 months with lenalidomide and dexamethasone alone.",
      findings: ["Seven-year survival was 53.1% versus 39.3%.", "The hazard ratio for death was 0.67 (95% confidence interval 0.55 to 0.82)."],
      whatItMeans: "The final analysis confirms a survival benefit for adding daratumumab to the two-drug regimen in this population.",
      trials: ["maia"], drugs: ["daratumumab", "lenalidomide", "dexamethasone"],
    }),
    paper({
      id: "paper-cartitude-4-os-lancet-oncol-2026", name: "Cilta-cel in lenalidomide-refractory multiple myeloma (CARTITUDE-4): an updated analysis including overall survival from an open-label, multicentre, randomised, phase 3 trial",
      authors: "Einsele H, San-Miguel J, Dhakal B, et al.", journal: "Lancet Oncol", year: 2026,
      doi: "10.1016/s1470-2045(25)00653-9", pmid: "41519141", nct: "NCT04181827", participants: 419, paperType: "rct", studyRole: "updated-analysis",
      tldr: "People whose myeloma had stopped responding to lenalidomide lived longer when assigned to cilta-cel than to standard drug combinations.",
      summary: "CARTITUDE-4 compared a strategy of cell collection, bridging treatment and cilta-cel with a choice of two pomalidomide combinations after one to three lines of treatment. At 33.6 months of median follow-up, the second planned interim survival analysis favoured cilta-cel. Neither group had reached median overall survival. The analysis counted everyone from randomisation, including those who never received the infusion.",
      findings: ["The hazard ratio for death was 0.55 (95% confidence interval 0.39 to 0.79).", "The updated hazard ratio for progression or death was 0.29."],
      whatItMeans: "The survival result applies to the whole treatment strategy, including the time waiting for the cells.",
      trials: ["cartitude-4"], drugs: ["ciltacabtagene-autoleucel"],
    }),
    paper({
      id: "paper-karmma-3-update-blood-2024", name: "Ide-cel vs standard regimens in triple-class-exposed relapsed and refractory multiple myeloma: updated KarMMa-3 analyses",
      authors: "Ailawadhi S, Arnulf B, Patel K, et al.", journal: "Blood", year: 2024,
      doi: "10.1182/blood.2024024582", pmid: "39197072", nct: "NCT03651128", participants: 386, paperType: "rct", studyRole: "updated-analysis",
      tldr: "Ide-cel delayed worsening of myeloma. More than half of those assigned standard treatment later received ide-cel, making the survival comparison harder to interpret.",
      summary: "KarMMa-3 enrolled people previously treated with three drug classes over two to four regimens. The final analysis of progression-free survival favoured ide-cel. The interim analysis of overall survival showed no clear difference between the assigned groups. Two analyses adjusting for the switch to ide-cel favoured earlier use, but those estimates depend on assumptions about what would have happened without switching.",
      findings: ["Median progression-free survival was 13.8 versus 4.4 months.", "At progression 56% of controls crossed over to ide-cel.", "The interim hazard ratio for death was 1.01 (95% confidence interval 0.73 to 1.40)."],
      whatItMeans: "The randomised survival comparison includes later access to ide-cel in the control group.",
      trials: ["karmma-3"], drugs: ["idecabtagene-vicleucel"],
    }),
    paper({
      id: "paper-majestec-1-cohort-c-blood-2024", name: "Efficacy and safety of teclistamab in patients with relapsed/refractory multiple myeloma after BCMA-targeting therapies",
      authors: "Touzeau C, Krishnan AY, Moreau P, et al.", journal: "Blood", year: 2024,
      doi: "10.1182/blood.2023023616", pmid: "39172760", nct: "NCT04557098", participants: 40, paperType: "nonrandomized-trial", studyRole: "primary-report",
      tldr: "About half of a small group responded to teclistamab after earlier treatment aimed at the same target. Four patients died of infections.",
      summary: "MajesTEC-1 cohort C enrolled 40 people who had received a BCMA-directed antibody-drug conjugate, CAR-T cells or both. They had received a median of six previous lines of treatment. All received teclistamab. At a median follow-up of 28 months, 52.5% had a response and median progression-free survival was 4.5 months. Infections affected 28 patients, including four with fatal infections.",
      findings: ["The response rate was 52.5% across the combined cohort.", "Prior treatments included an antibody-drug conjugate in 29 people and CAR-T in 15, with four counted in both groups."],
      whatItMeans: "Some people responded to a second treatment targeting BCMA. The study cannot tell us which order works best.",
      caveats: ["Single-arm study with several different previous treatments."],
      trials: ["majestec-1"], drugs: ["teclistamab"],
    }),
    paper({
      id: "paper-magnetismm-3-update-hemasphere-2024", name: "Long-term survival and safety of elranatamab in patients with relapsed or refractory multiple myeloma: Update from the MagnetisMM-3 study",
      authors: "Tomasson MH, Iida S, Niesvizky R, et al.", journal: "HemaSphere", year: 2024,
      doi: "10.1002/hem3.136", pmid: "39055646", nct: "NCT04649359", participants: 123, paperType: "nonrandomized-trial", studyRole: "updated-analysis",
      tldr: "Longer follow-up of people given elranatamab shows how long they lived without their myeloma getting worse. Everyone in the group received the same treatment.",
      summary: "MagnetisMM-3 followed 123 people who had received several classes of treatment for myeloma but no previous treatment directed at BCMA. At a median follow-up of 28.4 months, 61.0% had responded to elranatamab. Median time without progression was 17.2 months and median survival was 24.6 months. Severe infections were common.",
      findings: ["Grade 3 or 4 infections occurred in 42.3% of patients.", "Cytokine release syndrome affected 57.7% of patients, all grade 1 or 2."],
      whatItMeans: "This follow-up describes outcomes in the original cohort. It cannot establish a survival advantage over another treatment.",
      trials: ["magnetismm-3"], drugs: ["elranatamab"],
    }),
  ],
  supplements: [
    { id: "nct03539744", keyPapers: ["paper-canova-popat-jco-2026"] },
    { id: "paper-perseus-dara-vrd-transplant-nejm-2024", pmid: "38084760" },
    { id: "paper-maia-daratumumab-rd-nejm-2019", pmid: "31141632", trials: ["maia"] },
    { id: "paper-cartitude-4-cilta-cel-nejm-2023", pmid: "37272512" },
    { id: "paper-karmma-3-ide-cel-nejm-2023", pmid: "36762851" },
    { id: "paper-majestec-1-teclistamab-nejm-2022", pmid: "35661166" },
    { id: "magnetismm-3", keyPapers: ["paper-magnetismm-3-update-hemasphere-2024"] },
    { id: "imroz", keyPapers: ["paper-imroz-nejm-2024"] },
    { id: "maia", keyPapers: ["paper-maia-long-term-leukemia-2025", "paper-maia-final-leukemia-2026"] },
    { id: "cartitude-4", keyPapers: ["paper-cartitude-4-os-lancet-oncol-2026"] },
    { id: "karmma-3", keyPapers: ["paper-karmma-3-update-blood-2024"] },
    { id: "majestec-1", keyPapers: ["paper-majestec-1-cohort-c-blood-2024"] },
  ],
};
export default spike;
