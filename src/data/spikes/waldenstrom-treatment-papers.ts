import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const wm = "waldenstrom";
const drc = ["dexamethasone", "rituximab", "cyclophosphamide"];
const ir = ["ibrutinib", "rituximab"];
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });
const registry = (nct: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${nct}` });

function paper(p: Omit<PaperInput, "kind" | "asOf" | "links" | "cancers"> & { pmid: string; doi: string }): PaperInput {
  return { ...p, kind: "paper", asOf, cancers: [wm], links: [pubmed(p.pmid), { label: p.journal, url: "https://doi.org/" + p.doi }] };
}

const papers: PaperInput[] = [
  paper({
    id: "paper-wm-aspen-wild", name: "ASPEN cohort 2, zanubrutinib in MYD88 wild-type Waldenström macroglobulinaemia",
    pmid: "33284944", doi: "10.1182/bloodadvances.2020003010", journal: "Blood Advances", year: 2020,
    authors: "Dimopoulos M, Sanz RG, Lee HP, et al.", paperType: "nonrandomized-trial", studyRole: "primary-report",
    trials: ["aspen-wm"], drugs: ["zanubrutinib"],
    tldr: "Half the people with confirmed wild-type disease had at least a partial response to zanubrutinib.",
    summary: "Of 28 participants, 26 had confirmed wild-type disease and two had unknown mutation status. Most had already received treatment.",
    whatItMeans: "This group gives information about zanubrutinib when the MYD88 mutation is absent.",
    caveats: ["Everyone received zanubrutinib. The randomised comparison with ibrutinib was in a different group."],
  }),
  paper({
    id: "paper-wm-aspen-final", name: "ASPEN final analysis of zanubrutinib and ibrutinib in Waldenström macroglobulinaemia",
    pmid: "37478390", doi: "10.1200/JCO.22.02830", journal: "Journal of Clinical Oncology", year: 2023,
    authors: "Dimopoulos MA, Opat S, D'Sa S, et al.", paperType: "rct", studyRole: "updated-analysis",
    trials: ["aspen-wm"], drugs: ["zanubrutinib", "ibrutinib"],
    tldr: "Fewer people taking zanubrutinib developed atrial fibrillation or flutter. More developed low neutrophil counts.",
    summary: "After a median of 44.4 months, the combined complete and very good partial response rates in the randomised group were 36.3% with zanubrutinib and 25.3% with ibrutinib. The separate wild-type cohort received only zanubrutinib.",
    whatItMeans: "Heart rhythm and blood counts are both relevant when weighing the two medicines.",
    caveats: ["The original comparison did not establish superiority on response. Median overall survival had not been reached."],
  }),
  paper({
    id: "paper-wm-innovate", name: "iNNOVATE, adding ibrutinib to rituximab for Waldenström macroglobulinaemia",
    pmid: "29856685", doi: "10.1056/NEJMoa1802917", journal: "New England Journal of Medicine", year: 2018,
    authors: "Dimopoulos MA, Tedeschi A, Trotman J, et al.", paperType: "rct", studyRole: "primary-report",
    trials: ["innovate-wm"], drugs: ir, participants: 150,
    tldr: "Adding ibrutinib to rituximab delayed worsening of symptomatic disease.",
    summary: "At 30 months, 82% were alive without progression on the combination versus 28% on rituximab and placebo. Severe atrial fibrillation was more frequent with ibrutinib.",
    whatItMeans: "The trial tested the contribution of ibrutinib when both groups received rituximab.",
    caveats: ["This comparison cannot tell us what rituximab adds to ibrutinib alone."],
  }),
  paper({
    id: "paper-wm-innovate-final", name: "iNNOVATE final analysis in symptomatic Waldenström macroglobulinaemia",
    pmid: "34606378", doi: "10.1200/JCO.21.00838", journal: "Journal of Clinical Oncology", year: 2022,
    authors: "Buske C, Tedeschi A, Trotman J, et al.", paperType: "rct", studyRole: "updated-analysis",
    trials: ["innovate-wm"], drugs: ir,
    tldr: "The delay in progression with ibrutinib and rituximab persisted at longer follow-up.",
    summary: "At a median follow-up of 50 months the hazard ratio for progression or death was 0.25. Investigators reported benefit across MYD88 and CXCR4 groups.",
    whatItMeans: "This updates the same randomised comparison with placebo and rituximab.",
    caveats: ["Neither group had reached median overall survival. Prior rituximab required at least a minor response to the last rituximab regimen."],
  }),
  paper({
    id: "paper-wm-drc", name: "First treatment with dexamethasone, rituximab and cyclophosphamide for Waldenström macroglobulinaemia",
    pmid: "17577016", doi: "10.1200/JCO.2007.10.9926", journal: "Journal of Clinical Oncology", year: 2007,
    authors: "Dimopoulos MA, Anagnostopoulos A, Kyrtsonis MC, et al.", paperType: "nonrandomized-trial", studyRole: "primary-report",
    trials: ["drc-wm"], drugs: drc,
    tldr: "Most participants had a response to a six-month course of treatment.",
    summary: "The response rate included minor responses. Some participants developed severe neutropenia, a fall in infection-fighting white blood cells.",
    whatItMeans: "The study describes a treatment with a planned end date.",
    caveats: ["There was no comparison group."],
  }),
  paper({
    id: "paper-wm-drc-final", name: "Final analysis of first-line dexamethasone, rituximab and cyclophosphamide in Waldenström macroglobulinaemia",
    pmid: "26359434", doi: "10.1182/blood-2015-05-647420", journal: "Blood", year: 2015,
    authors: "Kastritis E, Gavriatopoulou M, Kyrtsonis MC, et al.", paperType: "nonrandomized-trial", studyRole: "updated-analysis",
    trials: ["drc-wm"], drugs: drc,
    tldr: "This is the follow-up report of the original DRC study.",
    summary: "Kastritis and colleagues published the final analysis of the phase 2 study of DRC as first treatment.",
    whatItMeans: "The two reports follow the same group of patients.",
    caveats: ["PubMed lists no abstract for this report. No long-term estimates were extracted."],
  }),
  paper({
    id: "paper-wm-bruin", name: "BRUIN, pirtobrutinib after prior treatment for Waldenström macroglobulinaemia",
    pmid: "42069409", doi: "10.1016/S2352-3026(26)00037-2", journal: "The Lancet Haematology", year: 2026,
    authors: "Palomba ML, Patel MR, Eyre TA, et al.", paperType: "nonrandomized-trial", studyRole: "secondary-analysis",
    trials: ["nct03740529"], drugs: ["pirtobrutinib"],
    tldr: "Responses occurred even after prior treatment with a covalent BTK inhibitor.",
    summary: "The report describes 80 people with Waldenström macroglobulinaemia in a larger trial of B-cell cancers. The investigators reported response separately for the 63 who had already received a covalent BTK inhibitor.",
    whatItMeans: "The response estimate for that subgroup is the relevant one after prior covalent BTK inhibition.",
    caveats: ["There was no control group. The safety figures cover the whole Waldenström cohort."],
  }),
  paper({
    id: "paper-wm-venetoclax", name: "Venetoclax in previously treated Waldenström macroglobulinaemia",
    pmid: "34793256", doi: "10.1200/JCO.21.01194", journal: "Journal of Clinical Oncology", year: 2022,
    authors: "Castillo JJ, Allan JN, Siddiqi T, et al.", paperType: "nonrandomized-trial", studyRole: "primary-report",
    trials: ["nct02677324"], drugs: ["venetoclax"],
    tldr: "Responses to venetoclax took longer in people who had previously received a BTK inhibitor.",
    summary: "All 32 evaluable patients had the MYD88 L265P mutation. Half had received a BTK inhibitor. Severe neutropenia was the recurring treatment-related side effect.",
    whatItMeans: "The overall response rate combines people with and without prior BTK inhibitor treatment.",
    caveats: ["There was no control group and no wild-type cohort."],
  }),
  paper({
    id: "paper-wm-iwwm-first", name: "IWWM consensus on observation and first treatment of Waldenström macroglobulinaemia",
    pmid: "37099027", doi: "10.1053/j.seminhematol.2023.03.005", journal: "Seminars in Hematology", year: 2023,
    authors: "Buske C, Castillo JJ, Abeykoon JP, et al.", paperType: "guideline",
    tldr: "People without symptoms can usually be monitored if blood cell production is preserved and IgM is not critically high.",
    summary: "The panel describes fixed-duration chemoimmunotherapy and continuous BTK inhibition for symptomatic disease. It advises checking MYD88 and CXCR4 when possible before treatment.",
    whatItMeans: "First establish whether treatment is needed. Symptoms, blood counts and the IgM level matter.",
    caveats: ["This is expert consensus. It does not compare regimens in a randomised trial."],
  }),
];

const papersFor = (trial: string) => papers.filter(p => p.trials?.includes(trial)).map(p => p.id);
const trials: TrialInput[] = [
  {
    kind: "trial", id: "innovate-wm", name: "iNNOVATE", nct: "NCT02165397", phase: "3", status: "positive",
    asOf, yearReported: 2018, cancers: [wm], drugs: ir, keyPapers: papersFor("innovate-wm"),
    setting: "Untreated or recurrent symptomatic Waldenström macroglobulinaemia",
    tldr: "Adding ibrutinib to rituximab delayed progression compared with placebo and rituximab.",
    summary: "The trial randomly assigned people with Waldenström macroglobulinaemia to ibrutinib or placebo alongside rituximab. The primary endpoint was progression-free survival.",
    result: "The delay persisted at the final analysis. Severe atrial fibrillation was more frequent with ibrutinib.",
    links: [registry("NCT02165397"), pubmed("29856685"), pubmed("34606378")],
  },
  {
    kind: "trial", id: "stil-nhl1", name: "StiL NHL1", nct: "NCT00991211", phase: "3", design: "non-inferiority", status: "positive",
    asOf, yearReported: 2013, cancers: ["mantle-cell-lymphoma", wm], keyPapers: ["paper-rummel-lancet"],
    drugs: ["bendamustine", "rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
    setting: "First treatment of advanced indolent and mantle cell lymphoma",
    tldr: "Bendamustine and rituximab delayed progression compared with R-CHOP across the lymphomas studied.",
    summary: "Both groups received rituximab. The trial compared bendamustine with cyclophosphamide, doxorubicin, vincristine and prednisone. The abstract gives a pooled estimate across lymphoma types and no separate figure for Waldenström macroglobulinaemia.",
    result: "The per-protocol analysis favoured bendamustine and rituximab for progression-free survival in the combined population.",
    links: [registry("NCT00991211"), pubmed("23433739"), { label: "Waldenström subgroup context", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9058343/" }],
  },
  {
    kind: "trial", id: "drc-wm", name: "DRC for Waldenström macroglobulinaemia", phase: "2", asOf, yearReported: 2007,
    cancers: [wm], drugs: drc, keyPapers: papersFor("drc-wm"), setting: "Previously untreated symptomatic Waldenström macroglobulinaemia",
    tldr: "The study followed people receiving dexamethasone, rituximab and cyclophosphamide for six months.",
    summary: "All participants received DRC. The study counted minor responses alongside partial and complete responses.",
    result: "Most patients responded. The trial had no control group.", links: [pubmed("17577016"), pubmed("26359434")],
  },
  {
    kind: "trial", id: "nct02677324", name: "Venetoclax for previously treated Waldenström macroglobulinaemia",
    nct: "NCT02677324", phase: "2", asOf, yearReported: 2022, cancers: [wm], drugs: ["venetoclax"], keyPapers: papersFor("nct02677324"),
    setting: "Previously treated Waldenström macroglobulinaemia",
    tldr: "This study followed people taking venetoclax alone.",
    summary: "All evaluable participants had MYD88 L265P disease. The study included people with and without prior BTK inhibitor treatment.",
    result: "Responses occurred in this single group. The study cannot compare venetoclax with other treatments.",
    links: [registry("NCT02677324"), pubmed("34793256")],
  },
];

const spike: Spike = {
  cancerId: wm,
  patch: { trials: [...trials.map(t => t.id), "nct03740529"], keyPapers: ["paper-wm-iwwm-first"] },
  entities: [...papers, ...trials],
  supplements: [
    { id: "paper-tam-blood", trials: ["aspen-wm"], cancers: [wm], drugs: ["zanubrutinib", "ibrutinib"], studyRole: "primary-report" },
    { id: "paper-rummel-lancet", trials: ["stil-nhl1"], studyRole: "primary-report" },
    { id: "aspen-wm", keyPapers: ["paper-tam-blood", ...papersFor("aspen-wm"), "paper-aspen-neuropathy", "paper-aspen-hrqol"] },
    { id: "nct03740529", keyPapers: papersFor("nct03740529"), cancers: [wm],
      notes: ["The separate Waldenström macroglobulinaemia report describes responses to pirtobrutinib after covalent BTK inhibition. The mantle cell lymphoma estimates above belong to a different cohort."] },
  ],
};
export default spike;
