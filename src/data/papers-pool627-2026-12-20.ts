import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";
const registry = (id: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${id}` });
const article = (pmcid: string) => ({ label: "Full article", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/` });

function report(pmid: string, pmcid: string, doi: string, trial: string, nct: string, studyRole: PaperInput["studyRole"]) {
  return {
    kind: "paper" as const, paperType: "rct" as const, year: 2022, asOf, pmid, doi, studyRole,
    trials: [trial], registrations: [{ registry: "ClinicalTrials.gov", id: nct, relation: "primary-study" as const }],
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url: article(pmcid).url, accessed: asOf },
    links: [article(pmcid), { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` }, registry(nct)],
  };
}

export const pool627Papers = [
  {
    ...report("35020465", "PMC8966968", "10.1200/JCO.21.02054", "finxx", "NCT00114816", "updated-analysis"),
    id: "paper-finxx-15yr-os-jco-2022",
    name: "FinXX: 15-year overall survival with adjuvant capecitabine in early breast cancer",
    authors: "Joensuu H, Kellokumpu-Lehtinen PL, Huovinen R, et al.",
    journal: "Journal of Clinical Oncology",
    cancers: ["breast-cancer"],
    drugs: ["capecitabine", "docetaxel", "cyclophosphamide", "epirubicin", "fluorouracil"],
    participants: 1500,
    sampleFlow: [
      { stage: "Randomised", n: 1500 },
      { stage: "Intention-to-treat analysis", n: 1495, excluded: [{ reason: "Withdrew consent (2) or overt distant metastases at entry (3)", n: 5 }] },
    ],
    analysisTiming: {
      dataCutoff: "2020-12-31",
      population: "Surviving participants in the intention-to-treat population",
      arms: [{ name: "TX-CEX", medianFollowUpMonths: 183.6 }, { name: "T-CEF", medianFollowUpMonths: 184.8 }],
    },
    cohorts: [
      { name: "FinXX intention-to-treat population", role: "study-cohort", n: 1495 },
      { name: "Triple-negative breast cancer subgroup", role: "study-cohort", n: 202, composition: "93 assigned TX-CEX and 109 assigned T-CEF" },
    ],
    tldr: "At 15 years of follow-up in the FinXX trial, adding capecitabine to adjuvant docetaxel, epirubicin, and cyclophosphamide was associated with longer overall survival in early breast cancer.",
    summary: "FinXX randomly assigned 1,500 people in Finland and Sweden with node-positive or high-risk node-negative early breast cancer to six cycles of adjuvant chemotherapy with capecitabine (TX-CEX) or a standard fluorouracil-containing control regimen (T-CEF). This protocol-scheduled 15-year analysis used national death registries to report overall survival in 1,495 intention-to-treat participants.",
    findings: [
      "Over a median follow-up of 15.3 years in the TX-CEX arm and 15.4 years in the T-CEF arm, 171 (22.8%) and 204 (27.4%) participants died (hazard ratio 0.81, 95% confidence interval 0.66 to 0.99; log-rank P = 0.037).",
      "Estimated 15-year overall survival was 77.6% with TX-CEX and 73.3% with T-CEF.",
      "In an exploratory subgroup analysis of 202 participants with triple-negative breast cancer, the hazard ratio for death was 0.59 (95% confidence interval 0.36 to 0.97; log-rank P = 0.051), with 15-year survival of 74.5% versus 64.2%.",
    ],
    whatItMeans: "Long-term registry follow-up showed a modest overall survival advantage for integrating capecitabine into this adjuvant taxane-anthracycline regimen, although the trial was powered for recurrence-free survival and subgroup findings are exploratory.",
    caveats: [
      "The primary endpoint of recurrence-free survival was not re-analysed at 15 years because site follow-up for recurrence generally stopped after 10 years.",
      "Hormone receptor negativity was defined using a 10% threshold rather than the current 1% standard, and subgroup interaction tests were not statistically significant.",
      "The docetaxel dose was lower in the capecitabine arm (60 mg/m2) than in the control arm (80 mg/m2).",
    ],
  },
  {
    ...report("35021599", "PMC9425310", "10.3324/haematol.2021.279012", "illuminate", "NCT02264574", "updated-analysis"),
    id: "paper-illuminate-final-haematologica-2022",
    name: "iLLUMINATE: final analysis of first-line ibrutinib plus obinutuzumab versus chlorambucil plus obinutuzumab in CLL",
    authors: "Moreno C, Greil R, Demirkan F, et al.",
    journal: "Haematologica",
    cancers: ["cll"],
    drugs: ["ibrutinib", "obinutuzumab", "chlorambucil"],
    participants: 229,
    analysisTiming: {
      medianFollowUpMonths: 45,
      population: "Intention-to-treat population at study completion",
      arms: [{ name: "Ibrutinib plus obinutuzumab", medianFollowUpMonths: 45.5 }, { name: "Chlorambucil plus obinutuzumab", medianFollowUpMonths: 43 }],
    },
    cohorts: [
      { name: "iLLUMINATE intention-to-treat population", role: "study-cohort", n: 229, composition: "113 assigned ibrutinib plus obinutuzumab and 116 assigned chlorambucil plus obinutuzumab" },
      { name: "High-risk CLL subgroup", role: "study-cohort", n: 148, composition: "del(17p), TP53 mutation, del(11q), or unmutated IGHV" },
    ],
    tldr: "At a median follow-up of 45 months in the final iLLUMINATE analysis, first-line ibrutinib plus obinutuzumab sustained a large progression-free survival advantage over chlorambucil plus obinutuzumab in older or comorbid CLL, with no overall survival difference.",
    summary: "iLLUMINATE was an open-label phase 3 trial comparing continuous ibrutinib plus six cycles of obinutuzumab against six cycles of chlorambucil plus obinutuzumab in 229 previously untreated people with CLL or SLL who were aged 65 years or older or had coexisting conditions. This final analysis reports investigator-assessed progression-free survival, response, minimal residual disease, overall survival, and long-term ibrutinib safety.",
    findings: [
      "Median progression-free survival was not reached (95% confidence interval 49 months to not estimable) with ibrutinib plus obinutuzumab versus 22 months (95% confidence interval 18 to 27 months) with chlorambucil plus obinutuzumab (hazard ratio 0.25, 95% confidence interval 0.16 to 0.39; P < 0.0001).",
      "Estimated 42-month progression-free survival was 74% versus 33% overall and 70% versus 12% in the high-risk subgroup (hazard ratio 0.17, 95% confidence interval 0.10 to 0.28).",
      "Overall survival did not differ between arms (hazard ratio 1.08, 95% confidence interval 0.60 to 1.97; P = 0.793), with 43% of control-arm patients subsequently receiving ibrutinib.",
      "Undetectable minimal residual disease (<0.01% in bone marrow or peripheral blood) was achieved in 43 of 113 (38%) versus 29 of 116 (25%) participants (P = 0.033).",
    ],
    whatItMeans: "Ibrutinib plus obinutuzumab substantially delayed disease progression and next-line treatment compared with chlorambucil plus obinutuzumab across genomic risk groups, though crossover and shorter adverse-event reporting in the control arm complicate overall survival and safety comparisons.",
    caveats: [
      "Final efficacy assessments were investigator-assessed rather than independently reviewed, and 50 of 116 (43%) control-arm participants subsequently received ibrutinib via crossover or commercial supply.",
      "Extended safety follow-up beyond the primary analysis was collected only for the ibrutinib plus obinutuzumab arm because chlorambucil plus obinutuzumab had completed its fixed-duration reporting window.",
      "The overall survival text reports 22 deaths (19%) in the ibrutinib plus obinutuzumab arm, whereas disposition text (42 deaths total) and Supplementary Table S4 list 21 deaths (19%) in that arm.",
    ],
  },
  {
    ...report("35030011", "PMC9061149", "10.1200/JCO.21.01601", "combi-i", "NCT02967692", "primary-report"),
    id: "paper-combi-i-primary-jco-2022",
    name: "COMBI-i part 3: primary analysis of spartalizumab plus dabrafenib and trametinib in BRAF V600-mutant melanoma",
    authors: "Dummer R, Long GV, Robert C, et al.",
    journal: "Journal of Clinical Oncology",
    cancers: ["melanoma"],
    drugs: ["spartalizumab", "dabrafenib", "trametinib"],
    participants: 532,
    analysisTiming: { dataCutoff: "2020-07-01", medianFollowUpMonths: 27.2 },
    cohorts: [
      { name: "COMBI-i part 3 full analysis set", role: "study-cohort", n: 532, composition: "267 assigned spartalizumab plus dabrafenib and trametinib and 265 assigned placebo plus dabrafenib and trametinib" },
      { name: "COMBI-i part 3 safety analysis set", role: "study-cohort", n: 531, composition: "267 treated in the spartalizumab arm and 264 treated in the placebo arm" },
    ],
    tldr: "In the primary phase 3 COMBI-i analysis, adding spartalizumab to dabrafenib and trametinib did not meet its primary progression-free survival endpoint and increased severe treatment-related side effects.",
    summary: "COMBI-i part 3 randomly assigned 532 people with previously untreated BRAF V600-mutant unresectable or metastatic cutaneous melanoma to spartalizumab or placebo alongside dabrafenib and trametinib. At a median follow-up of 27.2 months, the triplet missed its primary investigator-assessed progression-free survival threshold and caused more grade 3 or higher toxicity and dose modifications.",
    findings: [
      "Median progression-free survival was 16.2 months (95% confidence interval 12.7 to 23.9) with spartalizumab versus 12.0 months (95% confidence interval 10.2 to 15.4) with placebo (hazard ratio 0.82, 95% confidence interval 0.66 to 1.03; one-sided P = 0.042, nonsignificant against the prespecified one-sided alpha of 0.025).",
      "Objective response occurred in 183 of 267 (69%) versus 170 of 265 (64%) participants, and interim overall survival had a hazard ratio of 0.79 (95% confidence interval 0.59 to 1.05; not formally tested).",
      "Grade 3 or higher treatment-related adverse events occurred in 146 of 267 (55%) versus 88 of 264 (33%) treated participants, and permanent discontinuation of all three study drugs for treatment-related adverse events occurred in 33 of 267 (12%) versus 21 of 264 (8%).",
    ],
    whatItMeans: "These primary results did not support routine first-line addition of spartalizumab to dabrafenib and trametinib, given the missed primary endpoint and higher toxicity burden.",
    caveats: [
      "Because the primary progression-free survival endpoint was not met, overall survival could not be formally tested and secondary analyses are descriptive.",
      "Higher rates of dose interruptions and reductions in the spartalizumab arm lowered relative dose intensity of dabrafenib and trametinib (87% versus 98%).",
      "A later long-term survival update of COMBI-i was subsequently published in 2026 (PMID 42585631).",
    ],
  },
  {
    ...report("35081255", "PMC9197557", "10.1182/blood.2021011583", "admiral", "NCT02421939", "updated-analysis"),
    id: "paper-admiral-2yr-followup-blood-2022",
    name: "ADMIRAL: 2-year follow-up of gilteritinib versus salvage chemotherapy in relapsed or refractory FLT3-mutated AML",
    authors: "Perl AE, Larson RA, Podoltsev NA, et al.",
    journal: "Blood",
    cancers: ["aml", "aml-flt3"],
    drugs: ["gilteritinib"],
    participants: 371,
    analysisTiming: { dataCutoff: "2020-09-20", medianFollowUpMonths: 37.1 },
    cohorts: [
      { name: "ADMIRAL intention-to-treat population", role: "study-cohort", n: 371, composition: "247 assigned gilteritinib and 124 assigned salvage chemotherapy" },
      { name: "Gilteritinib safety analysis set", role: "study-cohort", n: 246 },
    ],
    tldr: "Two years after the ADMIRAL primary analysis, gilteritinib maintained its overall survival advantage over salvage chemotherapy in relapsed or refractory FLT3-mutated AML, with declining rates of adverse events of interest in year 2.",
    summary: "This 2-year follow-up of the phase 3 ADMIRAL trial reports long-term overall survival (median follow-up 37.1 months), subgroup estimates, cumulative relapse rates, post-transplant maintenance outcomes, and year-1 versus year-2 adverse events of interest in 371 randomised patients with relapsed or refractory FLT3-mutated acute myeloid leukaemia.",
    findings: [
      "Median overall survival remained 9.3 months with gilteritinib versus 5.6 months with salvage chemotherapy (hazard ratio 0.665, 95% confidence interval 0.518 to 0.853; two-sided P = 0.0013), with 2-year estimated survival of 20.6% versus 14.2%.",
      "The 2-year cumulative incidence of relapse in gilteritinib-treated patients who achieved composite complete remission was 75.7% (52.6% after complete remission), with relapses rarely occurring after 18 months.",
      "In the gilteritinib safety set (n = 246), 31 patients (13%) discontinued gilteritinib for adverse events overall, 50 (20.3%) experienced serious adverse events of interest, and 13 (5.3%) discontinued because of adverse events of interest.",
    ],
    whatItMeans: "Extended follow-up confirms the durable survival benefit of gilteritinib over salvage chemotherapy and shows that long-term remissions can persist after transplant and maintenance therapy without new late safety signals.",
    caveats: [
      "Subgroup analyses were not adjusted for multiplicity and included small numbers of patients, with confidence intervals crossing no effect in the FLT3-TKD and low FLT3-ITD allelic ratio subgroups.",
      "Cumulative relapse rates could not be meaningfully assessed in the salvage chemotherapy arm because marrow sampling ended at treatment discontinuation and most control patients stopped within two cycles.",
      "Outcomes among patients who survived 2 or more years without relapse or who resumed gilteritinib after transplant are descriptive post-randomisation subsets.",
    ],
  },
] satisfies PaperInput[];

export const pool627Studies = [
  {
    id: "finxx",
    kind: "trial",
    name: "FinXX",
    nct: "NCT00114816",
    phase: "3",
    sponsor: "Finland Breast Cancer Group",
    yearReported: 2022,
    enrolled: 1500,
    asOf,
    cancers: ["breast-cancer"],
    drugs: ["capecitabine", "docetaxel", "cyclophosphamide", "epirubicin", "fluorouracil"],
    keyPapers: ["paper-finxx-15yr-os-jco-2022"],
    setting: "Adjuvant treatment of axillary node-positive or high-risk node-negative early breast cancer",
    tldr: "In the FinXX phase 3 trial, adding capecitabine to adjuvant docetaxel, epirubicin, and cyclophosphamide was associated with longer 15-year overall survival in early breast cancer.",
    summary: "FinXX randomly assigned 1,500 people in Finland and Sweden with early breast cancer to six cycles of adjuvant TX-CEX or T-CEF chemotherapy. At a median follow-up of more than 15 years, overall survival was higher in the capecitabine arm.",
    result: "15-year overall survival was 77.6% with TX-CEX versus 73.3% with T-CEF (hazard ratio 0.81, 95% confidence interval 0.66 to 0.99; P = 0.037).",
    links: [registry("NCT00114816"), article("PMC8966968")],
  },
  {
    id: "illuminate",
    kind: "trial",
    name: "iLLUMINATE",
    nct: "NCT02264574",
    phase: "3",
    sponsor: "Pharmacyclics LLC",
    yearReported: 2022,
    enrolled: 229,
    asOf,
    cancers: ["cll"],
    drugs: ["ibrutinib", "obinutuzumab", "chlorambucil"],
    keyPapers: ["paper-illuminate-final-haematologica-2022", "paper-illuminate-infusion-reactions-2021"],
    setting: "First-line treatment of chronic lymphocytic leukaemia or small lymphocytic lymphoma in older (aged 65 years or older) or comorbid patients",
    tldr: "In the iLLUMINATE phase 3 trial, first-line ibrutinib plus obinutuzumab substantially prolonged progression-free survival compared with chlorambucil plus obinutuzumab in older or comorbid CLL.",
    summary: "iLLUMINATE randomly assigned 229 previously untreated people with CLL or SLL to continuous ibrutinib plus obinutuzumab or fixed-duration chlorambucil plus obinutuzumab. At final analysis (median follow-up 45 months), progression-free survival remained significantly longer with ibrutinib plus obinutuzumab, while overall survival did not differ.",
    result: "Median progression-free survival was not reached versus 22 months (hazard ratio 0.25, 95% confidence interval 0.16 to 0.39; P < 0.0001); overall survival hazard ratio was 1.08 (95% confidence interval 0.60 to 1.97).",
    links: [registry("NCT02264574"), article("PMC9425310")],
  },
] satisfies TrialInput[];
