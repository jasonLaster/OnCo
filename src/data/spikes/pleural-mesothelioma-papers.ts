import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-11";
const cancerId = "pleural-mesothelioma";
const registration = (nct: string) => ({ label: "ClinicalTrials.gov " + nct, url: "https://clinicaltrials.gov/study/" + nct });

function paper(input: Omit<PaperInput, "kind" | "asOf" | "links"> & { nct: string; pmid: string; doi: string }): PaperInput {
  const { nct, ...fields } = input;
  return { ...fields, kind: "paper", asOf, links: [
    { label: "DOI", url: "https://doi.org/" + fields.doi },
    { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + fields.pmid + "/" },
    registration(nct),
  ] };
}

const papers = [
  paper({
    id: "paper-checkmate-743-three-years", name: "CheckMate 743 survival after three years of follow-up",
    pmid: "35124183", doi: "10.1016/j.annonc.2022.01.074", nct: "NCT02899299", trials: ["checkmate-743"],
    journal: "Annals of Oncology", year: 2022, authors: "Peters S, Scherpereel A, Cornelissen R, et al.",
    paperType: "rct", studyRole: "updated-analysis", cancers: [cancerId], drugs: ["nivolumab", "ipilimumab", "pemetrexed"],
    tldr: "More people were alive three years after starting dual immunotherapy than after chemotherapy.",
    summary: "The investigators followed the same people who had been assigned to nivolumab and ipilimumab or platinum and pemetrexed. Some responses lasted after treatment stopped.",
    whatItMeans: "The survival advantage persisted beyond the planned immunotherapy period.",
    caveats: ["Abstract extraction. The analysis of people who stopped because of side effects was retrospective."],
  }),
  paper({
    id: "paper-checkmate-743-five-years", name: "Five-year survival by histology in CheckMate 743",
    pmid: "41734361", doi: "10.1200/JCO-25-01328", nct: "NCT02899299", trials: ["checkmate-743"],
    journal: "Journal of Clinical Oncology", year: 2026, authors: "Scherpereel A, Baas P, Nowak AK, et al.",
    paperType: "rct", studyRole: "updated-analysis", cancers: [cancerId], drugs: ["nivolumab", "ipilimumab", "pemetrexed"],
    tldr: "The survival advantage of nivolumab with ipilimumab over chemotherapy persisted at five years.",
    summary: "The difference was larger in non-epithelioid disease. In epithelioid disease the range of plausible effects included no difference.",
    whatItMeans: "The type of cells seen under the microscope helps put the average survival benefit in context.",
    caveats: ["Some patients assigned to chemotherapy later received immunotherapy. The treatment-switching analysis depends on modelling assumptions."],
  }),
  paper({
    id: "paper-maps-bevacizumab", name: "MAPS trial of bevacizumab with cisplatin and pemetrexed",
    pmid: "26719230", doi: "10.1016/S0140-6736(15)01238-6", nct: "NCT00651456", trials: ["maps"],
    journal: "The Lancet", year: 2016, authors: "Zalcman G, Mazieres J, Margery J, et al.",
    paperType: "rct", studyRole: "primary-report", cancers: [cancerId], drugs: ["bevacizumab", "cisplatin", "pemetrexed"],
    tldr: "Adding bevacizumab helped people live longer but increased severe high blood pressure and blood clots.",
    summary: "The French trial compared the same chemotherapy with and without bevacizumab in people whose pleural mesothelioma could not be removed by surgery.",
    whatItMeans: "Heart and blood vessel conditions and medicines that affect clotting matter when discussing this combination.",
    caveats: ["Abstract extraction. People with substantial cardiovascular disease and those taking certain blood thinners were excluded."],
  }),
  paper({
    id: "paper-beat-meso-atezolizumab", name: "BEAT-meso trial of atezolizumab with bevacizumab and chemotherapy",
    pmid: "39814199", doi: "10.1016/j.annonc.2024.12.014", nct: "NCT03762018", trials: ["beat-meso"],
    journal: "Annals of Oncology", year: 2025, authors: "Felip E, Popat S, Dafni U, et al.",
    paperType: "rct", studyRole: "primary-report", cancers: [cancerId], drugs: ["atezolizumab", "bevacizumab", "carboplatin", "pemetrexed"],
    tldr: "Adding atezolizumab delayed progression. The trial did not show that people lived longer overall.",
    summary: "Both groups received bevacizumab, carboplatin and pemetrexed. A planned analysis found that the survival effect differed by cell type, with a more favourable result in non-epithelioid disease.",
    whatItMeans: "The subgroup result helps explain why the average may fit some people better than others.",
    caveats: ["Abstract extraction. The trial missed its primary survival endpoint in the full population."],
  }),
  paper({
    id: "paper-confirm-nivolumab", name: "CONFIRM trial of nivolumab after platinum chemotherapy for mesothelioma",
    pmid: "34656227", doi: "10.1016/S1470-2045(21)00471-X", nct: "NCT03063450", trials: ["nct03063450"],
    journal: "The Lancet Oncology", year: 2021, authors: "Fennell DA, Ewings S, Ottensmeier C, et al.",
    paperType: "rct", studyRole: "primary-report", cancers: [cancerId, "peritoneal-mesothelioma"], drugs: ["nivolumab"],
    tldr: "The first report found longer survival with nivolumab than with placebo after platinum chemotherapy.",
    summary: "The blinded study included people with pleural or peritoneal disease that had grown after chemotherapy. Nivolumab also delayed progression.",
    whatItMeans: "This report describes early follow-up. The later analysis is important for interpreting survival.",
    caveats: ["People who had already received checkpoint inhibitors were excluded."],
  }),
  paper({
    id: "paper-confirm-long-term", name: "Longer follow-up and tumour immune features in CONFIRM",
    pmid: "40691143", doi: "10.1038/s41467-025-61691-4", nct: "NCT03063450", trials: ["nct03063450"],
    journal: "Nature Communications", year: 2025, authors: "Fennell DA, Hill K, Zhang M, et al.",
    paperType: "rct", studyRole: "updated-analysis", cancers: [cancerId, "peritoneal-mesothelioma"], drugs: ["nivolumab"],
    tldr: "With longer follow-up, nivolumab delayed progression but the trial could no longer establish a gain in overall survival.",
    summary: "This update compares nivolumab with placebo in the same randomised groups. The researchers also studied immune cells in a smaller set of tumour samples.",
    whatItMeans: "More time before the cancer grew was the clearest benefit at longer follow-up.",
    caveats: ["Some people assigned to placebo later received immunotherapy. The tissue findings were exploratory."],
  }),
  paper({
    id: "paper-pre0505-durvalumab", name: "PrE0505 trial of durvalumab and platinum with pemetrexed",
    pmid: "34750557", doi: "10.1038/s41591-021-01541-0", nct: "NCT02899195", trials: ["nct02899195"],
    journal: "Nature Medicine", year: 2021, authors: "Forde PM, Anagnostou V, Sun Z, et al.",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: [cancerId], drugs: ["durvalumab", "pemetrexed"],
    tldr: "Survival with durvalumab and chemotherapy looked promising compared with an earlier study.",
    summary: "Everyone in this phase two study received durvalumab with chemotherapy. The investigators compared survival with a historical benchmark.",
    whatItMeans: "A separate randomised trial, DREAM3R, tested the combination against other first treatments.",
    caveats: ["Without a concurrent control group the study cannot isolate the effect of adding durvalumab."],
  }),
];

const trials: TrialInput[] = [
  {
    kind: "trial", id: "nct03063450", nct: "NCT03063450", name: "CONFIRM in relapsed mesothelioma",
    phase: "3", status: "mixed", sponsor: "University of Southampton", asOf, yearReported: 2021, enrolled: 332,
    cancers: [cancerId, "peritoneal-mesothelioma"], drugs: ["nivolumab"],
    setting: "Pleural or peritoneal mesothelioma progressing after platinum chemotherapy without prior checkpoint inhibition",
    tldr: "Nivolumab delayed progression compared with placebo. Longer follow-up left the effect on overall survival uncertain.",
    summary: "The trial had two main outcomes. The first report favoured nivolumab on both. At longer follow-up only the delay in progression remained statistically significant.",
    links: [registration("NCT03063450")], keyPapers: ["paper-confirm-nivolumab", "paper-confirm-long-term"],
  },
  {
    kind: "trial", id: "nct02899195", nct: "NCT02899195", name: "PrE0505",
    phase: "2", status: "positive", sponsor: "PrECOG, LLC.", asOf, yearReported: 2021, enrolled: 55,
    cancers: [cancerId], drugs: ["durvalumab", "pemetrexed"], setting: "Previously untreated unresectable pleural mesothelioma",
    tldr: "Survival exceeded the historical benchmark in this single group of patients.",
    summary: "All participants received durvalumab with platinum and pemetrexed. Differences from the earlier patients could have affected the comparison.",
    links: [registration("NCT02899195")], keyPapers: ["paper-pre0505-durvalumab"],
  },
  {
    kind: "trial", id: "nct00005636", nct: "NCT00005636", name: "Cisplatin with or without pemetrexed in pleural mesothelioma",
    phase: "3", status: "positive", sponsor: "Memorial Sloan Kettering Cancer Center", asOf, yearReported: 2003, enrolled: 456,
    cancers: [cancerId], drugs: ["cisplatin", "pemetrexed"], setting: "Previously untreated pleural mesothelioma unsuitable for curative surgery",
    tldr: "Adding pemetrexed to cisplatin improved survival compared with cisplatin alone.",
    summary: "This randomised trial established the chemotherapy combination. Folic acid and vitamin supplements were added during the study to reduce side effects.",
    links: [registration("NCT00005636")], keyPapers: ["paper-vogelzang-pemetrexed-mesothelioma-jco-2003"],
  },
];

const spike: Spike = {
  cancerId, patch: { trials: trials.map(trial => trial.id) }, entities: [...papers, ...trials],
  supplements: [
    { id: "pleural-mesothelioma", keyPapers: ["paper-vim-fennell-eclinm-2022"] },
    { id: "checkmate-743", keyPapers: ["paper-checkmate-743-lancet-2021", "paper-checkmate-743-three-years", "paper-checkmate-743-five-years"] },
    { id: "keynote-483", keyPapers: ["paper-keynote-483-lancet-2023"] },
    { id: "maps", keyPapers: ["paper-maps-bevacizumab"] },
    { id: "mars-2", keyPapers: ["paper-mars-2-lancet-respir-med-2024"] },
    { id: "beat-meso", keyPapers: ["paper-beat-meso-atezolizumab"] },
    { id: "paper-vogelzang-pemetrexed-mesothelioma-jco-2003", trials: ["nct00005636"] },
  ],
};
export default spike;
