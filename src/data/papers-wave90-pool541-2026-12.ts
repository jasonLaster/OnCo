import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: `https://clinicaltrials.gov/study/${id}` });
const trialLink = (id: string) => ({ label: `ClinicalTrials.gov ${id}`, url: registry(id).url });
const paperLink = (pmid: string) => ({ label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

function article(
  pmid: string,
  pmcid: string,
  doi: string,
  journal: string,
  year: number,
  registrations: string[],
): Pick<PaperInput, "kind" | "paperType" | "year" | "asOf" | "pmid" | "doi" | "journal" | "reading" | "links" | "registrations"> {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper",
    paperType: "rct",
    year,
    asOf,
    pmid,
    doi,
    journal,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [{ label: journal, url: `https://doi.org/${doi}` }, paperLink(pmid), { label: "Full text", url }, ...registrations.map(trialLink)],
    registrations: registrations.map(registry),
  };
}

const rChoepDrugs = ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "etoposide", "prednisone"];
const brexEndocrineDrugs = ["anastrozole", "letrozole", "exemestane", "tamoxifen"];
const openRandomised = { method: "randomized", ratio: "1:1", masking: "open-label" } as const;

export const trialsWave90Pool541: TrialInput[] = [
  {
    kind: "trial",
    id: "r-megachoep",
    name: "R-MegaCHOEP",
    nct: "NCT00129090",
    asOf,
    phase: "3",
    status: "negative",
    enrolled: 275,
    enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov lists 450 participants under NCT00129090; the randomised R-MegaCHOEP phase 3 trial enrolled 275 younger high-risk patients and analysed 261 with radiotherapy information.",
    sponsor: "German High-Grade Non-Hodgkin's Lymphoma Study Group",
    allocation: openRandomised,
    setting: "Adults aged 18 to 60 with untreated high-risk aggressive B-cell lymphoma (age-adjusted IPI 2 to 3)",
    tldr: "High-dose chemotherapy with stem cell transplantation did not beat conventional R-CHOEP, and this long-term follow-up examined planned consolidative radiotherapy.",
    summary: "R-MegaCHOEP randomly assigned younger adults with untreated high-risk aggressive B-cell lymphoma to eight cycles of R-CHOEP or sequential high-dose R-MegaCHOEP with autologous stem cell support. The protocol also scheduled 36 Gy involved-field radiotherapy after immunochemotherapy for initial bulky disease of 7.5 cm or larger or extranodal sites, without randomising radiotherapy itself.",
    result: "Across 261 analysed patients at a median follow-up of 9.3 years, ten-year event-free survival was 54%, progression-free survival 60%, and overall survival 69%; among patients with bulky disease, ten-year survival was higher in those who received radiotherapy (72% versus 59%), though radiotherapy was not randomised.",
    arms: [
      { name: "R-MegaCHOEP with autologous stem cell transplantation", role: "experimental" },
      { name: "Conventional R-CHOEP immunochemotherapy", role: "active-comparator" },
    ],
    cancers: ["dlbcl"],
    drugs: rChoepDrugs,
    keyPapers: ["paper-oertel-rmegachoep-rt-2024"],
    links: [trialLink("NCT00129090"), paperLink("38538861")],
  },
  {
    kind: "trial",
    id: "paco",
    name: "PACO",
    nct: "NCT01631565",
    asOf,
    phase: "3",
    status: "positive",
    enrolled: 146,
    enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov lists 201 participants under NCT01631565; 201 patients were assessed for eligibility and 146 were randomised (73 per arm).",
    sponsor: "Instituto Nacional de Cancerologia de Mexico",
    allocation: { ...openRandomised, sites: 1 },
    setting: "Previously untreated metastatic non-small-cell lung cancer at a national cancer centre in Mexico",
    tldr: "Adding scheduled early multidisciplinary palliative care to standard oncology care lengthened overall survival in metastatic non-small-cell lung cancer.",
    summary: "PACO was a single-centre randomised trial in Mexico comparing standard oncology care alone with standard care plus scheduled early palliative care from a team of physicians, nurses, psychologists, and nutritionists at baseline and through the second, fourth, and sixth cycles of therapy.",
    result: "Median overall survival from diagnosis was 18.1 months with early palliative care and 10.5 months with standard care alone, while quality of life and anxiety or depression scores did not differ significantly after six cycles.",
    arms: [
      { name: "Standard oncological care plus early palliative care", role: "experimental", n: 73 },
      { name: "Standard oncological care alone", role: "active-comparator", n: 73 },
    ],
    cancers: ["nsclc"],
    keyPapers: ["paper-allende-paco-2024"],
    links: [trialLink("NCT01631565"), paperLink("38558247")],
  },
  {
    kind: "trial",
    id: "brex",
    name: "BREX",
    nct: "NCT00639210",
    asOf,
    phase: "3",
    status: "mixed",
    enrolled: 573,
    sponsor: "Finnish Breast Cancer Group",
    allocation: { ...openRandomised, sites: 3, stratifiedBy: ["Study centre", "Menopausal status", "Postmenopausal endocrine treatment", "Premenopausal age"] },
    setting: "Women aged 35 to 68 with early invasive breast cancer completing adjuvant chemotherapy or radiotherapy in Finland",
    tldr: "A one-year supervised exercise programme did not change five-to-ten-year bone mineral density, while stopping an aromatase inhibitor at five years was linked with partial spinal bone recovery.",
    summary: "BREX randomly assigned 573 premenopausal and postmenopausal women with newly diagnosed early breast cancer to a one-year progressive supervised and home exercise programme or usual activity, with serial dual-energy X-ray absorptiometry bone scans out to ten years.",
    result: "Among 372 women with ten-year bone scans, five-to-ten-year femoral neck and lumbar spine density changes did not differ between exercise and control arms; stopping an aromatase inhibitor at five years was associated with less femoral neck loss and a mean lumbar spine increase of 2.6%.",
    arms: [
      { name: "One-year supervised and home exercise programme", role: "experimental" },
      { name: "Habitual physical activity control", role: "active-comparator" },
    ],
    cancers: ["breast-cancer"],
    drugs: brexEndocrineDrugs,
    keyPapers: ["paper-blomqvist-brex-bmd-2024"],
    links: [trialLink("NCT00639210"), paperLink("38561578")],
  },
];

export const papersWave90Pool541: PaperInput[] = [
  {
    ...article("38538861", "PMC11073960", "10.1038/s41375-024-02231-9", "Leukemia", 2024, ["NCT00129090"]),
    id: "paper-oertel-rmegachoep-rt-2024",
    name: "R-MegaCHOEP: ten-year radiotherapy outcomes in younger patients with high-risk aggressive B-cell lymphoma",
    authors: "Oertel M, Ziepert M, Frontzek F, et al.",
    studyRole: "secondary-analysis",
    participants: 261,
    trials: ["r-megachoep"],
    cancers: ["dlbcl"],
    drugs: rChoepDrugs,
    analysisTiming: { medianFollowUpMonths: 111.6, population: "All 261 intention-to-treat patients with radiotherapy data (median follow-up 9.3 years)" },
    tldr: "In long-term follow-up of R-MegaCHOEP, patients with bulky lymphoma who received consolidative radiotherapy lived longer, though radiotherapy was not randomised and showed no benefit in those already in complete remission.",
    summary: "Oertel and colleagues reviewed radiotherapy records from 261 younger high-risk patients in the phase 3 R-MegaCHOEP trial over a median follow-up of 9.3 years. Consolidative radiotherapy (median 36 Gy) was planned for initial bulky or extranodal disease rather than assigned by randomisation, and 120 patients were irradiated. Outcomes were compared by radiotherapy receipt across the overall cohort, bulky and extranodal subgroups, and post-chemotherapy remission categories.",
    findings: [
      "Across all 261 patients, ten-year event-free survival was 54%, progression-free survival 60%, and overall survival 69%; irradiated patients had higher ten-year event-free survival (64% versus 46%) and progression-free survival (67% versus 54%) but not overall survival (73% versus 66%).",
      "Among 157 patients with bulky disease, those receiving radiotherapy had higher ten-year event-free survival (64% versus 35%), progression-free survival (68% versus 47%), and overall survival (72% versus 59%), whereas no event-free survival difference was seen among patients already in complete remission after systemic therapy (p = 0.798 overall; p = 0.693 in bulky disease).",
      "Acute radiotherapy adverse events included 24 grade 3 and 8 grade 4 events (mostly haematological), and secondary malignancy rates did not differ significantly between irradiated and non-irradiated patients (10.1% versus 7.1%, p = 0.504).",
    ],
    whatItMeans: "Consolidative radiotherapy appeared most relevant for bulky lymphoma with incomplete response after chemotherapy, while its added value after complete remission remains unproven.",
    caveats: [
      "Patients were randomised between R-CHOEP and R-MegaCHOEP, not to radiotherapy versus no radiotherapy, so radiotherapy comparisons are confounded by indication and baseline imbalances.",
      "Forty patients who qualified for radiotherapy did not receive it as protocol violations, and the trial preceded routine end-of-treatment PET response assessment.",
    ],
  },
  {
    ...article("38557775", "PMC11208295", "10.1182/blood.2023021620", "Blood", 2024, ["NCT03391466"]),
    id: "paper-locke-zuma7-mtv-2024",
    name: "ZUMA-7: second-line axicabtagene ciloleucel outcomes by baseline metabolic tumour volume",
    authors: "Locke FL, Oluwole OO, Kuruvilla J, et al.",
    studyRole: "secondary-analysis",
    participants: 340,
    trials: ["zuma-7"],
    cancers: ["dlbcl"],
    drugs: ["axicabtagene-ciloleucel"],
    analysisTiming: { medianFollowUpMonths: 24.9, dataCutoff: "2021-03-18", population: "All 359 randomised patients (340 evaluable for baseline MTV)" },
    tldr: "Axicabtagene ciloleucel beat standard care on event-free and progression-free survival in both high and low baseline metabolic tumour volume subgroups in ZUMA-7, while higher tumour volume predicted worse outcomes and more severe CAR-T toxicities.",
    summary: "Locke and colleagues conducted an exploratory analysis of baseline whole-body FDG PET metabolic tumour volume (MTV) in 340 of 359 randomised patients from the phase 3 ZUMA-7 trial in second-line large B-cell lymphoma. Patients were grouped above or at-or-below the overall median MTV of 231.07 mL, and associations with survival, response, and severe cytokine release syndrome or neurologic events were evaluated.",
    findings: [
      "Axicabtagene ciloleucel prolonged event-free survival over standard care in both high MTV (hazard ratio 0.417, 95% CI 0.293 to 0.592) and low MTV (hazard ratio 0.421, 95% CI 0.286 to 0.619), with consistent progression-free survival gains in high MTV (hazard ratio 0.523) and low MTV (hazard ratio 0.501).",
      "Within arms, high versus low baseline MTV was associated with shorter progression-free survival on axicabtagene ciloleucel (hazard ratio 1.660) and standard care (hazard ratio 1.635), though adjusted median-cut multivariate hazard ratios crossed 1 in both arms.",
      "Among axicabtagene ciloleucel patients, median baseline MTV was higher in those who developed grade 3 or higher neurologic events (320.93 versus 195.46 mL) or grade 3 or higher cytokine release syndrome (582.93 versus 205.73 mL).",
    ],
    whatItMeans: "High baseline tumour burden did not erase the second-line advantage of axicabtagene ciloleucel over salvage chemotherapy and transplant, but it identified patients at higher risk of progression and severe CAR-T toxicity.",
    caveats: [
      "All analyses were exploratory with descriptive P values and no formal adjustment for multiplicity.",
      "Baseline MTV was measured before optional bridging corticosteroids, and best-threshold multivariate cutoffs were derived from the same dataset without external validation.",
    ],
  },
  {
    ...article("38558247", "PMC11449095", "10.1093/oncolo/oyae050", "The Oncologist", 2024, ["NCT01631565"]),
    id: "paper-allende-paco-2024",
    name: "PACO: early multidisciplinary palliative care in metastatic non-small-cell lung cancer",
    authors: "Allende S, Turcott JG, Verástegui E, et al.",
    studyRole: "primary-report",
    participants: 146,
    trials: ["paco"],
    cancers: ["nsclc"],
    analysisTiming: { medianFollowUpMonths: 10.9, population: "All 146 randomised patients" },
    tldr: "Scheduled early palliative care lengthened median overall survival from 10.5 to 18.1 months in metastatic non-small-cell lung cancer in Mexico, without significant differences in quality of life or mood scores at six cycles.",
    summary: "Allende and colleagues randomly assigned 146 patients with newly diagnosed, untreated metastatic non-small-cell lung cancer at the National Cancer Institute of Mexico to standard oncological care alone or standard care plus scheduled early multidisciplinary palliative care. Overall survival measured from diagnosis was the primary endpoint, with longitudinal quality of life, anxiety, depression, and caregiver burden as secondary outcomes.",
    findings: [
      "Median overall survival from diagnosis was 18.1 months (95% CI 7.9 to 28.4) with early palliative care versus 10.5 months (95% CI 4.7 to 16.2) with standard care alone (log-rank P = 0.029; multivariate control-arm hazard ratio 1.5, 95% CI 1.03 to 2.3).",
      "After six cycles, changes from baseline in EORTC QLQ-C30 global health status (mean difference -8.1, 95% CI -21.0 to 4.7, P = 0.213), functional subscales, pain, and depression prevalence did not differ significantly between arms.",
      "In post hoc subgroup analyses, survival favoured early palliative care in patients with ECOG 0 to 1 (21.1 versus 13.8 months) and baseline global quality of life above 70 (38.7 versus 21.4 months), but not in those with baseline quality of life of 70 or lower (11.5 versus 8.0 months, P = 0.325).",
    ],
    whatItMeans: "Structured early palliative care can be delivered alongside standard cancer treatment in a resource-limited setting and was associated with longer survival, though quality-of-life gains were not demonstrated among six-cycle completers.",
    caveats: [
      "Single-centre open-label trial with 55 of 201 screened patients excluded because of travel or support barriers and substantial attrition before six-cycle questionnaires (42 of 73 EPC and 34 of 73 SOC patients completed all four visits).",
      "The paper contains minor printing discrepancies: Table 2 gives univariate overall survival hazard ratio 1.6 (95% CI 1.04 to 2.3) while Results prose prints 1.5, and Results prose prints -38 instead of Table 3's -3.8 for emotional functioning change.",
    ],
  },
  {
    ...article("38561578", "PMC11182844", "10.1007/s10549-024-07252-7", "Breast Cancer Research and Treatment", 2024, ["NCT00639210"]),
    id: "paper-blomqvist-brex-bmd-2024",
    name: "BREX: ten-year bone mineral density and aromatase inhibitor withdrawal in early breast cancer",
    authors: "Blomqvist C, Vehmanen L, Kellokumpu-Lehtinen PL, et al.",
    studyRole: "secondary-analysis",
    participants: 372,
    trials: ["brex"],
    cancers: ["breast-cancer"],
    drugs: brexEndocrineDrugs,
    analysisTiming: { medianFollowUpMonths: 120, population: "372 of 573 randomised women attending the 10-year DXA follow-up visit" },
    tldr: "Ten years after randomisation in BREX, the one-year exercise intervention did not alter five-to-ten-year bone density, whereas stopping an aromatase inhibitor at five years was associated with partial lumbar spine recovery and slower femoral neck loss.",
    summary: "Blomqvist and colleagues reported ten-year dual-energy X-ray absorptiometry bone mineral density follow-up for 372 early breast cancer survivors from the Finnish BREX randomised exercise trial. Because five-to-ten-year bone changes did not differ between exercise and control arms, both arms were pooled to examine bone density trajectories after stopping aromatase inhibitor therapy at five years across premenopausal and postmenopausal groups.",
    findings: [
      "Five-to-ten-year bone density changes did not differ between the randomised exercise and control groups at the femoral neck (-2.8% versus -2.7%, p = 0.94) or lumbar spine (+0.5% versus +0.4%, p = 0.92).",
      "Stopping an aromatase inhibitor at five years was associated with smaller femoral neck bone loss (-1.4% versus -3.8%, p = 0.00003) and a lumbar spine density gain (+2.6% versus -1.3%, p = 0.0000007), with no significant interaction by baseline menopausal status.",
      "Among the 372 ten-year participants, 16 (4%) discontinued adjuvant endocrine therapy prematurely before the five-year visit.",
    ],
    whatItMeans: "Aromatase inhibitor-related bone loss appears partly reversible in the lumbar spine after completing five years of therapy, while a one-year post-treatment exercise course alone did not maintain a late bone density difference.",
    caveats: [
      "Adjuvant endocrine therapy and aromatase inhibitor discontinuation were not randomised, and the comparator group combined tamoxifen, no endocrine therapy, and continued aromatase inhibitors.",
      "Only 372 of 573 randomised women attended the ten-year DXA visit, different DXA scanners were used across centres, and clinical fracture data were not yet mature.",
    ],
  },
];
