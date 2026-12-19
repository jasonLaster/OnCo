import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

type Report = Omit<PaperInput, "kind" | "asOf" | "links" | "pubmedIndex" | "pmid" | "doi"> & {
  pmid: string;
  doi: string;
  registration: string;
  publicationTypes: string[];
  pmcid?: string;
};

function paper({ registration, publicationTypes, pmcid, ...report }: Report): PaperInput {
  return {
    kind: "paper",
    asOf: "2026-12-11",
    ...report,
    pubmedIndex: { pmid: report.pmid, doi: report.doi, registrations: [registration], publicationTypes, pmcid },
    links: [
      { label: report.journal, url: `https://doi.org/${report.doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${report.pmid}/` },
      { label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${registration}` },
    ],
  };
}

// The pivotal PACIFIC, LAURA, dose comparison and PACIFIC-5 reports already have paper records.
const update = paper({
  id: "paper-pacific-31622733", name: "Three-year overall survival with durvalumab after chemoradiotherapy in PACIFIC",
  authors: "Gray JE, Villegas A, Daniel D, et al.", journal: "Journal of Thoracic Oncology", year: 2020,
  pmid: "31622733", doi: "10.1016/j.jtho.2019.10.002", registration: "NCT02125461", pmcid: "PMC7244187",
  publicationTypes: ["Clinical Trial, Phase III", "Research Support, Non-U.S. Gov't", "Randomized Controlled Trial", "Journal Article"],
  paperType: "rct", studyRole: "updated-analysis", participants: 713,
  cancers: ["nsclc", "stage-iii-unresectable-nsclc"], trials: ["pacific"], drugs: ["durvalumab"],
  tldr: "More people were alive at three years with durvalumab than with placebo.",
  summary: "The researchers followed people whose lung cancer had not progressed after concurrent chemotherapy and radiotherapy. They measured survival from randomisation.",
  whatItMeans: "The difference in survival persisted beyond the year of study treatment.",
  caveats: ["The later five-year report updates survival in the same people."],
});

const low = paper({
  id: "paper-pacific-32209338", name: "Outcomes by tumour PD-L1 expression in PACIFIC",
  authors: "Paz-Ares L, Spira A, Raben D, et al.", journal: "Annals of Oncology", year: 2020,
  pmid: "32209338", doi: "10.1016/j.annonc.2020.03.287", registration: "NCT02125461", pmcid: "PMC8412232",
  publicationTypes: ["Research Support, Non-U.S. Gov't", "Journal Article"],
  paperType: "rct", studyRole: "biomarker-substudy", participants: 713,
  cancers: ["nsclc", "stage-iii-unresectable-nsclc"], trials: ["pacific"], drugs: ["durvalumab"],
  tldr: "The survival effect of durvalumab was uncertain in the group with the least tumour staining.",
  summary: "The investigators tested available tumour samples taken before chemoradiotherapy. For tumours with staining on less than one percent of cells, the survival interval allowed benefit or harm.",
  whatItMeans: "These data cannot tell an individual with low staining whether durvalumab will help.",
  caveats: ["This cutoff was chosen after the trial was designed. Many participants had no usable sample."],
});

const egfr = paper({
  id: "paper-pacific-36841540", name: "Durvalumab after chemoradiotherapy in the EGFR-mutant subgroup of PACIFIC",
  authors: "Naidoo J, Antonia S, Wu YL, et al.", journal: "Journal of Thoracic Oncology", year: 2023,
  pmid: "36841540", doi: "10.1016/j.jtho.2023.02.009", registration: "NCT02125461",
  publicationTypes: ["Research Support, Non-U.S. Gov't", "Randomized Controlled Trial", "Journal Article"],
  paperType: "rct", studyRole: "secondary-analysis", participants: 35,
  cancers: ["nsclc", "stage-iii-unresectable-nsclc"], trials: ["pacific"], drugs: ["durvalumab"],
  tldr: "The small subgroup with an EGFR mutation left the effect of durvalumab on survival uncertain.",
  summary: "The researchers compared durvalumab with placebo in participants whose local tests found an EGFR mutation. The estimates for both survival and time without progression were imprecise.",
  whatItMeans: "The trial leaves open whether durvalumab helps people whose cancer has an EGFR mutation.",
  caveats: ["Only the abstract was available for extraction. This was a post hoc analysis."],
});

const lung = paper({
  id: "paper-pacific-38455595", name: "Symptomatic pneumonitis after concurrent chemoradiotherapy in PACIFIC",
  authors: "Vansteenkiste JF, Naidoo J, Faivre-Finn C, et al.", journal: "JTO Clinical and Research Reports", year: 2024,
  pmid: "38455595", doi: "10.1016/j.jtocrr.2024.100638", registration: "NCT02125461", pmcid: "PMC10918565",
  publicationTypes: ["Journal Article"],
  paperType: "rct", studyRole: "secondary-analysis", participants: 709,
  cancers: ["nsclc", "stage-iii-unresectable-nsclc"], trials: ["pacific"], drugs: ["durvalumab"],
  tldr: "People in both groups developed lung inflammation after chemoradiotherapy.",
  summary: "The safety analysis counted symptomatic pneumonitis, including radiation pneumonitis, in people who received durvalumab or placebo. Severe events occurred at similar rates.",
  whatItMeans: "The combined rates describe lung symptoms after treatment and cannot identify their cause in an individual.",
  caveats: ["The combined outcome does not separate the effects of radiation and immunotherapy."],
});

const early = paper({
  id: "paper-pacific-2-41082707", name: "Simultaneous durvalumab and platinum-based chemoradiotherapy in PACIFIC-2",
  authors: "Bradley JD, Sugawara S, Lee KH, et al.", journal: "Journal of Clinical Oncology", year: 2025,
  pmid: "41082707", doi: "10.1200/jco-25-00036", registration: "NCT03519971", pmcid: "PMC12622289",
  publicationTypes: ["Clinical Trial, Phase III", "Research Support, Non-U.S. Gov't", "Multicenter Study", "Randomized Controlled Trial", "Journal Article", "Research Support, N.I.H., Extramural"],
  paperType: "rct", studyRole: "primary-report", participants: 328,
  cancers: ["nsclc", "stage-iii-unresectable-nsclc"], trials: ["pacific-2"], drugs: ["durvalumab"],
  tldr: "Starting durvalumab alongside chemotherapy and radiation did not significantly lengthen the time people lived without progression.",
  summary: "People started durvalumab or placebo with concurrent chemoradiotherapy. Those without progression continued their assigned treatment. More people stopped durvalumab because of side effects.",
  whatItMeans: "This result gives no evidence for moving the first dose into the radiation course.",
  caveats: ["The control group received placebo throughout, so this trial cannot compare starting durvalumab early with starting it only after chemoradiotherapy."],
});

const gem = paper({
  id: "paper-gemstone-301-35038429", name: "Sugemalimab after concurrent or sequential chemoradiotherapy in GEMSTONE-301",
  authors: "Zhou Q, Chen M, Jiang O, et al.", journal: "The Lancet Oncology", year: 2022,
  pmid: "35038429", doi: "10.1016/s1470-2045(21)00630-6", registration: "NCT03728556",
  publicationTypes: ["Clinical Trial, Phase III", "Comparative Study", "Research Support, Non-U.S. Gov't", "Multicenter Study", "Journal Article"],
  paperType: "rct", studyRole: "primary-report", participants: 381,
  cancers: ["nsclc", "stage-iii-unresectable-nsclc"], trials: ["gemstone-301"], drugs: ["sugemalimab"],
  tldr: "In a trial in China, people who received sugemalimab lived longer without progression than those who received placebo.",
  summary: "The trial included people whose lung cancer had not progressed after chemotherapy and radiation given together or one after the other. The main comparison combined both schedules.",
  whatItMeans: "The study includes people who could only receive chemotherapy and radiotherapy in sequence.",
  caveats: ["The interim abstract gives a combined estimate. It does not establish an overall survival benefit or a separate effect after sequential treatment."],
});

const spike: Spike = {
  cancerId: "nsclc",
  patch: {},
  entities: [update, low, egfr, lung, early, gem],
  supplements: [
    { id: "romana-1-2", keyPapers: ["paper-romana-mgps-laird-2025"] },
    { id: "pacific", keyPapers: [update.id, low.id, egfr.id, lung.id] },
    { id: "pacific-2", keyPapers: [early.id] },
    { id: "gemstone-301", keyPapers: [gem.id] },
  ],
};

export default spike;
