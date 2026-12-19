import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";
import { doi, pubmed } from "./gallbladder-evidence-shared";

// The follow-up reports of six DLBCL trials whose primary reports the corpus already holds. Each record was resolved
// on Europe PMC by PubMed id on 2026-12-11 and its figures read from the indexed abstract. The argument graph in
// src/data/reasoning/dlbcl-treatment cites results from every one of them.
const DLBCL = "dlbcl";
const paper = (p: Omit<PaperInput, "kind" | "asOf" | "links" | "doi" | "pmid"> & { doi: string; pmid: string }): PaperInput => ({
  kind: "paper", asOf: "2026-12-11", cancers: [DLBCL], tags: ["dlbcl-reasoning"], ...p,
  links: [doi(p.doi, p.journal), pubmed(p.pmid)],
});

const spike: Spike = {
  cancerId: DLBCL,
  patch: {},
  entities: [
    paper({
      id: "paper-polarix-five-year-jco-2025", name: "Five-Year Outcomes of the POLARIX Study Comparing Pola-R-CHP and R-CHOP in Patients With Diffuse Large B-Cell Lymphoma",
      authors: "Morschhauser F, Salles G, Sehn LH, et al.", journal: "Journal of Clinical Oncology", year: 2025,
      doi: "10.1200/JCO-25-00925", pmid: "40991874", paperType: "rct", studyRole: "updated-analysis", participants: 879,
      trials: ["polarix"], drugs: ["polatuzumab-vedotin", "rituximab", "cyclophosphamide", "doxorubicin", "prednisone", "vincristine"],
      related: ["paper-polarix-polatuzumab-rchp-nejm-2022"],
      tldr: "Five years on, polatuzumab vedotin in place of vincristine still delayed progression in untreated large B-cell lymphoma. Survival did not differ significantly.",
      summary: "POLARIX randomised 879 people with untreated intermediate-risk or high-risk diffuse large B-cell lymphoma. At a median follow-up of 64.1 months the progression hazard ratio was 0.77 (95% CI 0.62 to 0.97), with 5-year progression-free survival of 64.9% on Pola-R-CHP and 59.1% on R-CHOP.",
      findings: ["The overall survival hazard ratio was 0.85 (95% CI 0.63 to 1.15) at 5 years, against 0.94 (0.67 to 1.33) at the 2-year cut.", "Exploratory analyses favoured Pola-R-CHP in activated B-cell disease and in an International Prognostic Index score of 3 to 5."],
      whatItMeans: "The progression benefit lasted, but the trial has not shown that more people live longer.",
      caveats: ["The subgroup analyses are exploratory.", "A published erratum to this paper exists; its content was not read for this record."],
    }),
    paper({
      id: "paper-zuma-7-overall-survival-nejm-2023", name: "Survival with Axicabtagene Ciloleucel in Large B-Cell Lymphoma",
      authors: "Westin JR, Oluwole OO, Kersten MJ, et al.", journal: "New England Journal of Medicine", year: 2023,
      doi: "10.1056/NEJMoa2301665", pmid: "37272527", paperType: "rct", studyRole: "updated-analysis", participants: 359,
      trials: ["zuma-7"], drugs: ["axicabtagene-ciloleucel"], related: ["paper-zuma-7-axi-cel-second-line-nejm-2022"],
      tldr: "Axicabtagene ciloleucel as second-line treatment gave longer survival than chemotherapy and transplant in early relapsed large B-cell lymphoma.",
      summary: "ZUMA-7 randomised 359 people to axicabtagene ciloleucel or standard care. At a median follow-up of 47.2 months, 4-year overall survival was 54.6% and 46.0% (hazard ratio for death 0.73, 95% CI 0.54 to 0.98).",
      findings: ["Median investigator-assessed progression-free survival was 14.7 months against 3.7 months (hazard ratio 0.51, 95% CI 0.38 to 0.67)."],
      whatItMeans: "It is the one second-line CAR T-cell trial with a significant overall survival result.",
      caveats: ["The standard-care arm could go on to receive CAR T-cell therapy."],
    }),
    paper({
      id: "paper-transform-primary-analysis-blood-2023", name: "Lisocabtagene maraleucel as second-line therapy for large B-cell lymphoma: primary analysis of the phase 3 TRANSFORM study",
      authors: "Abramson JS, Solomon SR, Arnason J, et al.", journal: "Blood", year: 2023,
      doi: "10.1182/blood.2022018730", pmid: "36542826", paperType: "rct", studyRole: "primary-report", participants: 184,
      trials: ["transform"], drugs: ["lisocabtagene-maraleucel"], related: ["paper-transform-liso-cel-lancet-2022"],
      tldr: "Lisocabtagene maraleucel beat chemotherapy and transplant on event-free survival for people with early relapsed large B-cell lymphoma who could have a transplant.",
      summary: "TRANSFORM randomised 184 transplant-eligible adults. At a 17.5-month median follow-up the complete response rate was 74% on lisocabtagene maraleucel against 43% on standard care, with progression-free survival hazard ratio 0.400.",
      findings: ["Median overall survival was not reached against 29.9 months (hazard ratio 0.724, P = 0.0987).", "Grade 3 cytokine release syndrome occurred in 1% and grade 3 neurological events in 4%."],
      whatItMeans: "A second CAR T-cell product confirmed the benefit that ZUMA-7 found, in a transplant-eligible population.",
      caveats: ["The overall survival comparison was not significant, and standard-care patients could cross over."],
    }),
    paper({
      id: "paper-transform-three-year-jco-2025", name: "Lisocabtagene Maraleucel Versus Standard of Care for Second-Line Relapsed/Refractory Large B-Cell Lymphoma: 3-Year Follow-Up From the Randomized, Phase III TRANSFORM Study",
      authors: "Kamdar M, Solomon SR, Arnason J, et al.", journal: "Journal of Clinical Oncology", year: 2025,
      doi: "10.1200/JCO-25-00399", pmid: "40623279", paperType: "rct", studyRole: "updated-analysis", participants: 184,
      trials: ["transform"], drugs: ["lisocabtagene-maraleucel"], related: ["paper-transform-primary-analysis-blood-2023"],
      tldr: "At three years, lisocabtagene maraleucel still showed longer event-free survival than standard care, and overall survival was not significantly longer.",
      summary: "At a median follow-up of 33.9 months, median event-free survival was 29.5 months against 2.4 months (hazard ratio 0.375, 95% CI 0.259 to 0.542). Results are reported descriptively.",
      findings: ["Overall survival hazard ratio was 0.757 (95% CI 0.481 to 1.191), with 66% of the standard-care arm crossing over to receive lisocabtagene maraleucel.", "The hazard ratio was 0.566 (0.359 to 0.895) when accounting for crossover."],
      whatItMeans: "The event-free survival benefit has lasted. Crossover limits what the survival comparison can show.",
      caveats: ["The adjusted hazard ratio is from a model, not a randomized comparison."],
    }),
    paper({
      id: "paper-starglo-three-year-blood-advances-2026", name: "Glofitamab plus gemcitabine and oxaliplatin for relapsed/refractory DLBCL: 3-year follow-up of STARGLO",
      authors: "Abramson JS, Townsend W, Fox CP, et al.", journal: "Blood Advances", year: 2026,
      doi: "10.1182/bloodadvances.2026019764", pmid: "42269085", paperType: "rct", studyRole: "updated-analysis",
      trials: ["starglo"], drugs: ["glofitamab", "gemcitabine", "oxaliplatin", "rituximab"], related: ["paper-glofitamab-dlbcl-lancet-2024"],
      tldr: "Three years on, glofitamab with chemotherapy still gave longer survival than rituximab with the same chemotherapy for people who could not have a transplant.",
      summary: "After a median follow-up of 35.1 months, median overall survival was 25.5 against 12.5 months (hazard ratio 0.60, 95% CI 0.4 to 0.8) and the complete response rate 58.5% against 25.3%.",
      findings: ["The 3-year survival rate was 54.6% against 33.2% in the second line compared with the third line or later, in subgroups."],
      whatItMeans: "The survival gain held at three years, and was larger when glofitamab was used earlier.",
      caveats: ["The line-of-therapy comparison is a subgroup analysis."],
    }),
    paper({
      id: "paper-epcore-nhl-1-three-year-ann-hematol-2026", name: "Efficacy and safety of epcoritamab in relapsed or refractory large B-cell lymphoma: 3-year update from the EPCORE NHL-1 trial",
      authors: "Karimi YH, Cheah CY, Clausen MR, et al.", journal: "Annals of Hematology", year: 2026,
      doi: "10.1007/s00277-026-06798-4", pmid: "41634395", paperType: "nonrandomized-trial", studyRole: "updated-analysis",
      trials: ["epcore-nhl-1"], drugs: ["epcoritamab"], related: ["paper-epcore-nhl-1-epcoritamab-jco-2023"],
      tldr: "Some people who responded to epcoritamab stayed in remission for years. The trial had no comparison group.",
      summary: "At a median follow-up of 37.1 months, 59% responded and 41% had a complete response by investigator assessment. Median overall survival was 18.5 months (95% CI 11.7 to 27.7).",
      findings: ["Median duration of complete response was 36.1 months.", "Cytokine release syndrome occurred in 51% of patients."],
      whatItMeans: "Responses were durable in the people who had a complete response, in a single-arm trial.",
      caveats: ["With no control arm the figures describe what happened and not what epcoritamab caused."],
    }),
  ],
  supplements: [
    // The two primary reports the corpus holds without their PubMed ids; both resolved on Europe PMC by PMID on 2026-12-11
    // (10.1056/NEJMoa2115304 and 10.1056/NEJMoa2116133). The reasoning slice's results are keyed by PubMed id.
    { id: "paper-polarix-polatuzumab-rchp-nejm-2022", pmid: "34904799", related: ["paper-polarix-five-year-jco-2025"] },
    { id: "paper-zuma-7-axi-cel-second-line-nejm-2022", pmid: "34891224", related: ["paper-zuma-7-overall-survival-nejm-2023"] },
    { id: "polarix", keyPapers: ["paper-polarix-five-year-jco-2025", "paper-polarix-patient-symptoms"], related: ["paper-polarix-five-year-jco-2025"] },
    { id: "zuma-7", keyPapers: ["paper-zuma-7-overall-survival-nejm-2023", "paper-zuma-7-subsequent-therapies-blood-adv-2024"], related: ["paper-zuma-7-overall-survival-nejm-2023"] },
    { id: "transform", keyPapers: ["paper-transform-primary-analysis-blood-2023", "paper-transform-three-year-jco-2025"], related: ["paper-transform-primary-analysis-blood-2023", "paper-transform-three-year-jco-2025"] },
    { id: "starglo", keyPapers: ["paper-starglo-three-year-blood-advances-2026"], related: ["paper-starglo-three-year-blood-advances-2026"] },
    { id: "epcore-nhl-1", keyPapers: ["paper-epcore-nhl-1-three-year-ann-hematol-2026"], related: ["paper-epcore-nhl-1-three-year-ann-hematol-2026"] },
  ],
};

export default spike;
