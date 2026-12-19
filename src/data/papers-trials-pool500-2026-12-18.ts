import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registration = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: `https://clinicaltrials.gov/study/${id}` });
const registryLink = (id: string) => ({ label: `ClinicalTrials.gov ${id}`, url: registration(id).url });

const auriga = {
  cancers: ["multiple-myeloma"], drugs: ["daratumumab", "lenalidomide"],
  tldr: "After a transplant for myeloma, more people had no detectable disease in their bone marrow when they took daratumumab with lenalidomide than when they took lenalidomide alone.",
  summary: "AURIGA enrolled 200 people who still had detectable myeloma after a stem cell transplant. They had at least a very good partial response and had never received a drug targeting CD38. By a year after starting maintenance, the marrow test turned negative in 50 of 99 people assigned to both drugs and 19 of 101 assigned to lenalidomide alone.",
  links: [registryLink("NCT03901963"), { label: "AURIGA primary report in Blood", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11775507/" }],
};
const anaemia = {
  terms: ["anaemia"], drugs: ["epoetin-alfa"],
  tldr: "In people with anaemia during chemotherapy, haemoglobin rose by a similar amount with roxadustat tablets and erythropoietin injections.",
  summary: "The trial randomly assigned 159 people in China with cancers outside the myeloid cell line. The main analysis included 140 who met the protocol criteria. From baseline to the average over weeks 9 to 13, the adjusted rise in haemoglobin was 17.1 g/L with roxadustat and 15.4 g/L with erythropoietin. The difference was 1.7 g/L (95% confidence interval −3.39 to 6.84), above the lower limit of −6.6 g/L set for non-inferiority.",
  links: [registryLink("NCT05301517"), { label: "Lu and colleagues in the Journal of Clinical Oncology", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11708981/" }],
};
const apl = {
  cancers: ["apl"], drugs: ["realgar-indigo-naturalis", "arsenic-trioxide", "tretinoin-atra"],
  tldr: "After remission from low or intermediate risk acute promyelocytic leukaemia, about 97 in 100 people on either treatment were alive without relapse at two years.",
  summary: "All participants had initial treatment with all-trans retinoic acid and intravenous arsenic trioxide. After remission they continued the retinoic acid with either oral Realgar-Indigo naturalis formula at home or intravenous arsenic trioxide. Among 108 people in the main analysis, two-year disease-free survival was 97% with the oral formula and 98% with intravenous arsenic. The paper gives different non-inferiority margins in its methods and results.",
  links: [registryLink("NCT02899169"), { label: "Chen and colleagues in Haematologica", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11873696/" }],
};
const melanoma = {
  cancers: ["melanoma", "stage-iii-melanoma"],
  links: [registryLink("NCT00636168"), { label: "Weber and colleagues in the Journal of Clinical Oncology", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11895827/" }],
};

export const trialsPool500: TrialInput[] = [
  {
    ...auriga, kind: "trial", id: "auriga", name: "AURIGA", asOf, nct: "NCT03901963", phase: "3", status: "positive",
    setting: "Maintenance after autologous transplant for newly diagnosed myeloma with measurable residual disease",
    sponsor: "Janssen Research & Development, LLC", enrolled: 200, keyPapers: ["paper-auriga-maintenance-badros"],
  },
  {
    ...anaemia, kind: "trial", id: "roxadustat-cia", name: "Roxadustat for chemotherapy-induced anaemia", asOf,
    nct: "NCT05301517", phase: "3", status: "positive", design: "non-inferiority",
    setting: "Anaemia during chemotherapy for nonmyeloid cancers in China",
    enrolled: 159, keyPapers: ["paper-roxadustat-anaemia-lu"],
  },
  {
    ...melanoma, kind: "trial", id: "eortc-18071", name: "EORTC 18071", asOf,
    nct: "NCT00636168", phase: "3", status: "completed", sponsor: "Bristol-Myers Squibb",
    setting: "Ipilimumab or placebo after resection of high-risk stage III melanoma",
    drugs: ["ipilimumab"], keyPapers: ["paper-melanoma-cure-models-weber"],
    tldr: "This trial tested whether ipilimumab after surgery could delay the return of melanoma.",
    summary: "People with stage III melanoma received ipilimumab or placebo for up to three years after surgery. The main outcome was how long people lived without the melanoma returning. A later analysis used recurrence data from 951 participants to estimate how many might stay free of melanoma over the long term.",
  },
  {
    ...apl, kind: "trial", id: "apl-rif-consolidation", name: "Oral or intravenous arsenic after remission in acute promyelocytic leukaemia", asOf,
    nct: "NCT02899169", phase: "3", design: "non-inferiority",
    setting: "Consolidation for low or intermediate risk acute promyelocytic leukaemia in China",
    keyPapers: ["paper-apl-rif-chen"],
  },
];

export const papersPool500: PaperInput[] = [
  {
    ...auriga, kind: "paper", id: "paper-auriga-maintenance-badros", asOf,
    name: "Daratumumab with lenalidomide as maintenance after transplant in newly diagnosed multiple myeloma: the AURIGA study",
    journal: "Blood", year: 2025, authors: "Badros A, Foster L, et al.", doi: "10.1182/blood.2024025746", pmid: "39331724",
    paperType: "rct", studyRole: "primary-report", trials: ["auriga"], registrations: [registration("NCT03901963")],
    analysisTiming: { medianFollowUpMonths: 32.3 },
    findings: ["Grade 3 or 4 infections occurred in 18.8% on the combination and 13.3% on lenalidomide alone."],
    whatItMeans: "Adding daratumumab increased the chance that the marrow test turned negative. Whether people lived longer remained uncertain.",
    caveats: ["The interim comparison of progression or death did not meet the trial’s stopping threshold. The groups also differed in genetic risk at diagnosis.", "Some subgroup estimates appear only in graphs and could not be verified as text."],
  },
  {
    ...anaemia, kind: "paper", id: "paper-roxadustat-anaemia-lu", asOf,
    name: "Efficacy and Safety of Roxadustat for Anemia in Patients Receiving Chemotherapy for Nonmyeloid Malignancies: A Randomized, Open-Label, Active-Controlled Phase III Study",
    journal: "Journal of Clinical Oncology", year: 2025, authors: "Lu S, Wu J, et al.", doi: "10.1200/JCO.23.02742", pmid: "39353163",
    paperType: "rct", studyRole: "primary-report", trials: ["roxadustat-cia"], registrations: [registration("NCT05301517")],
    cohorts: [
      { name: "Per-protocol population", role: "study-cohort", n: 140, description: "Primary analysis, with 78 on roxadustat and 62 on erythropoietin." },
      { name: "Safety population", role: "study-cohort", n: 155, description: "Treated participants, including those in the per-protocol analysis." },
    ],
    sampleFlow: [{ stage: "Screened", n: 307 }, { stage: "Randomly assigned", n: 159 }, { stage: "Treated", n: 155 }, { stage: "Per protocol", n: 140 }],
    findings: ["Nine people died in the roxadustat group and two in the erythropoietin group. Investigators judged none of the deaths to be drug related."],
    whatItMeans: "The tablets met the trial’s target for the rise in haemoglobin. The short study leaves uncertainty about differences in safety.",
    caveats: ["Participants and clinicians knew which treatment they received. More people stopped erythropoietin early. The trial excluded people receiving chemotherapy intended to cure their cancer.", "The data supplement was unavailable for checking the detailed subgroup and quality of life results."],
  },
  {
    ...melanoma, kind: "paper", id: "paper-melanoma-cure-models-weber", asOf,
    name: "Estimating Long-Term Survivorship Rates Among Patients With Resected Stage III/IV Melanoma: Analyses From CheckMate 238 and European Organization for Research and Treatment of Cancer 18071 Trials",
    journal: "Journal of Clinical Oncology", year: 2025, authors: "Weber JS, Middleton MR, et al.", doi: "10.1200/JCO.24.00237", pmid: "39378385",
    paperType: "computational", studyRole: "pooled-analysis", trials: ["checkmate-238", "eortc-18071"],
    registrations: [registration("NCT02388906"), registration("NCT00636168")],
    drugs: ["nivolumab", "ipilimumab"], links: [...melanoma.links, registryLink("NCT02388906")],
    tldr: "Researchers used two melanoma trials to estimate how many people might remain free of melanoma for life after surgery. The estimates depend on assumptions about what happens after follow-up ends.",
    summary: "The model assumed that people it classified as cured would have no recurrence and would face the same risk of death as similar people in the general population. In CheckMate 238 it estimated this share at 48.3% with nivolumab and 38.2% with ipilimumab. In EORTC 18071 it estimated 38.0% with ipilimumab and 29.2% with placebo.",
    whatItMeans: "The researchers projected long-term outcomes from recurrence data. They could not tell which individual patients would stay free of melanoma.",
    caveats: ["The comparison of nivolumab with placebo was indirect. The trials differed in the stages included and how long people could receive ipilimumab.", "The available figure files had no text layer for verifying extra model estimates."],
  },
  {
    ...apl, kind: "paper", id: "paper-apl-rif-chen", asOf,
    name: "Arsenic trioxide versus Realgar-Indigo naturalis formula in non-high-risk acute promyelocytic leukemia: a multicenter, randomized trial",
    journal: "Haematologica", year: 2025, authors: "Chen S, Qin W, et al.", doi: "10.3324/haematol.2024.285905", pmid: "39506905",
    paperType: "rct", studyRole: "primary-report", trials: ["apl-rif-consolidation"], registrations: [registration("NCT02899169")],
    analysisTiming: { medianFollowUpMonths: 29 },
    sampleFlow: [{ stage: "Enrolled", n: 114, excluded: [{ reason: "Died within 72 hours", n: 3 }, { reason: "Severe kidney dysfunction", n: 2 }, { reason: "Consent missing", n: 1 }] }, { stage: "Main analysis after induction", n: 108 }],
    whatItMeans: "The oral group could take treatment at home. Both groups received the same initial treatment to bring the leukaemia into remission.",
    caveats: ["The methods give a margin of −5 percentage points and the results give −10. The reported difference was −1 percentage point (95% confidence interval −4.8 to 6.9). The registry describes a superiority aim.", "Three early deaths were excluded before the comparison. The main tables were images, so arm counts for serious side effects could not be verified. The authors planned to report quality of life separately."],
  },
];
