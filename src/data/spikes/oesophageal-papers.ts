import type { PaperInput, TrialInput } from "@/lib/schema";
import { supplement } from "../supplement";
import type { Spike } from "./index";

const asOf = "2026-12-11";
const registrations: Record<string, string> = {
  "cross": "NTR487",
  "esopec": "NCT02509286",
  "checkmate-577": "NCT02743494",
  "neo-aegis": "NCT01726452",
  "keynote-590": "NCT03189719",
  "checkmate-648": "NCT03143153",
  "rationale-306": "NCT03783442",
};

// PubMed XML matched to Europe PMC. CROSS has a Netherlands Trial Register number.
// The published meeting abstract has a DOI only and is quoted directly in defeaters.ts.
function paper({ trial, ...p }: Omit<PaperInput, "kind" | "asOf" | "links" | "cancers" | "paperType" | "trials"> & {
  trial: string; doi: string;
}): PaperInput {
  const registry = registrations[trial];
  return {
    ...p, kind: "paper", asOf, cancers: ["esophageal"], trials: [trial], paperType: "rct", tags: ["reasoning-pilot"],
    links: [
      { label: p.journal, url: "https://doi.org/" + p.doi },
      ...(p.pmid ? [{ label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + p.pmid + "/" }] : []),
      ...(registry.startsWith("NCT") ? [{ label: registry, url: "https://clinicaltrials.gov/study/" + registry }] : []),
    ],
  };
}

const papers = [
  paper({
    id: "paper-cross-lancet-oncol-2015", name: "Neoadjuvant chemoradiotherapy plus surgery versus surgery alone for oesophageal or junctional cancer (CROSS): long-term results of a randomised controlled trial",
    pmid: "26254683", doi: "10.1016/s1470-2045(15)00040-6", journal: "Lancet Oncol", year: 2015,
    authors: "Shapiro J, van Lanschot JJB, Hulshof MCCM, et al.", trial: "cross", studyRole: "updated-analysis",
    drugs: ["carboplatin", "paclitaxel"],
    tldr: "People lived longer after chemotherapy and radiation before surgery in both main types of oesophageal cancer.",
    summary: "The longer follow-up of CROSS reported median survival of 48.6 months with chemoradiotherapy and surgery versus 24.0 months with surgery alone. The authors also reported estimates for squamous cell carcinoma and adenocarcinoma separately.",
    whatItMeans: "The difference between the two estimates alone cannot establish that one tumour type benefits more.",
    caveats: ["The follow-up collected no further adverse event data. Extraction is limited to the abstract."],
  }),
  paper({
    id: "paper-cross-jco-2021", name: "Ten-Year Outcome of Neoadjuvant Chemoradiotherapy Plus Surgery for Esophageal Cancer: The Randomized Controlled CROSS Trial",
    pmid: "33891478", doi: "10.1200/jco.20.03614", journal: "J Clin Oncol", year: 2021,
    authors: "Eyck BM, van Lanschot JJB, Hulshof MCCM, et al.", trial: "cross", studyRole: "updated-analysis",
    drugs: ["carboplatin", "paclitaxel"],
    tldr: "The survival benefit of chemotherapy and radiation before surgery was still visible ten years later.",
    summary: "At ten years, 38% of people assigned chemoradiotherapy before surgery were alive compared with 25% assigned surgery alone. Median follow-up was 147 months.",
    whatItMeans: "The comparison was against surgery alone. It cannot choose between two different preoperative treatments.",
    caveats: ["This follows the same CROSS participants. Extraction is limited to the abstract."],
  }),
  paper({
    id: "paper-esopec-nejm-2025", name: "Perioperative Chemotherapy or Preoperative Chemoradiotherapy in Esophageal Cancer",
    pmid: "39842010", doi: "10.1056/nejmoa2409408", journal: "N Engl J Med", year: 2025,
    authors: "Hoeppner J, Brunner T, Schmoor C, et al.", trial: "esopec", studyRole: "primary-report",
    drugs: ["flot", "carboplatin", "paclitaxel"],
    tldr: "People with operable oesophageal adenocarcinoma lived longer with chemotherapy around surgery than with chemotherapy and radiation before surgery.",
    summary: "ESOPEC assigned 438 people to perioperative FLOT or preoperative carboplatin, paclitaxel and radiotherapy, each with surgery. Three-year overall survival was 57.4% and 50.7%, respectively.",
    whatItMeans: "This trial directly compared the two approaches in adenocarcinoma. The comparison did not include planned nivolumab after surgery for residual disease.",
    caveats: ["The study excluded metastatic disease and did not test squamous cell carcinoma. The published analysis measures survival from randomisation, while the registry describes a start at treatment initiation."],
  }),
  paper({
    id: "paper-neo-aegis-2023", name: "Trimodality therapy versus perioperative chemotherapy in the management of locally advanced adenocarcinoma of the oesophagus and oesophagogastric junction (Neo-AEGIS): an open-label, randomised, phase 3 trial",
    pmid: "37734399", doi: "10.1016/s2468-1253(23)00243-1", journal: "Lancet Gastroenterol Hepatol", year: 2023,
    authors: "Reynolds JV, Preston SR, O'Neill B, et al.", trial: "neo-aegis", studyRole: "primary-report",
    drugs: ["flot", "epirubicin", "carboplatin", "paclitaxel"],
    tldr: "A study that stopped early left uncertainty about how two approaches to surgery compare.",
    summary: "Neo-AEGIS compared chemotherapy before and after surgery with chemoradiotherapy before surgery for oesophageal and junction adenocarcinoma. Most participants receiving chemotherapy alone around surgery received a modified MAGIC regimen. Three-year survival was 55% and 57%, respectively.",
    whatItMeans: "Similar observed survival does not establish that the treatments work equally well.",
    caveats: ["The trial closed early. It lacked power to establish non-inferiority and only later allowed FLOT."],
  }),
  paper({
    id: "paper-checkmate-577-asco-2025", name: "Adjuvant nivolumab in resected esophageal or gastroesophageal junction cancer (EC/GEJC) following neoadjuvant chemoradiotherapy (CRT): First results of overall survival (OS) from CheckMate 577",
    doi: "10.1200/jco.2025.43.16_suppl.4000", journal: "J Clin Oncol (meeting abstract)", year: 2025,
    authors: "Kelly RJ, Ajani JA, Kuzdzal J, et al.", trial: "checkmate-577", studyRole: "updated-analysis",
    drugs: ["nivolumab"],
    tldr: "Longer follow-up after surgery still showed a delay in recurrence or death, but the difference in overall survival remained uncertain.",
    summary: "The final overall survival analysis of CheckMate 577 reported median survival of 51.7 months with nivolumab and 35.3 months with placebo. The difference did not reach statistical significance.",
    whatItMeans: "The trial enrolled people with residual cancer after chemoradiation and surgery with clear margins. Its primary outcome was disease-free survival.",
    caveats: ["This is a meeting abstract. The overall survival interval includes no difference."],
  }),
  paper({
    id: "paper-keynote-590-esmo-open-2025", name: "Pembrolizumab plus chemotherapy versus chemotherapy for advanced esophageal cancer: 5-year extended follow-up for the randomized phase III KEYNOTE-590 study",
    pmid: "41259897", doi: "10.1016/j.esmoop.2025.105854", journal: "ESMO Open", year: 2025,
    authors: "Metges JP, Kato K, Sun JM, et al.", trial: "keynote-590", studyRole: "updated-analysis",
    drugs: ["pembrolizumab", "cisplatin", "fluorouracil"],
    tldr: "More people were alive at five years after starting pembrolizumab with chemotherapy for advanced oesophageal cancer.",
    summary: "In KEYNOTE-590, five-year survival was 10.6% with pembrolizumab and chemotherapy and 3.0% with placebo and chemotherapy. The trial included squamous cancers and adenocarcinomas.",
    whatItMeans: "The overall result includes several tumour types and immune marker scores. The group with squamous cancer and a score below one was small.",
    caveats: ["The follow-up had no new formal hypothesis tests."],
  }),
  paper({
    id: "paper-checkmate-648-cancer-med-2024", name: "Nivolumab plus chemotherapy or ipilimumab versus chemotherapy in patients with advanced esophageal squamous cell carcinoma (CheckMate 648): 29-month follow-up from a randomized, open-label, phase III trial",
    pmid: "38716626", doi: "10.1002/cam4.7235", journal: "Cancer Med", year: 2024,
    authors: "Kato K, Doki Y, Chau I, et al.", trial: "checkmate-648", studyRole: "updated-analysis",
    drugs: ["nivolumab", "ipilimumab", "cisplatin", "fluorouracil"],
    tldr: "Both nivolumab combinations continued to show longer survival than chemotherapy alone in advanced squamous oesophageal cancer.",
    summary: "CheckMate 648 followed participants for at least 29 months. The two groups received nivolumab with chemotherapy or with ipilimumab. Each was compared with chemotherapy alone.",
    whatItMeans: "The trial cannot determine which nivolumab combination works better.",
    caveats: ["The progression results differed between combinations in tumours with positive staining."],
  }),
  paper({
    id: "paper-checkmate-648-ann-oncol-2026", name: "Nivolumab plus chemotherapy or ipilimumab versus chemotherapy as first-line treatment for advanced esophageal squamous cell carcinoma: 5-year follow-up results from CheckMate 648",
    pmid: "42575473", doi: "10.1016/j.annonc.2026.08.001", journal: "Ann Oncol", year: 2026,
    authors: "Kato K, Ajani J, Doki Y, et al.", trial: "checkmate-648", studyRole: "updated-analysis",
    drugs: ["nivolumab", "ipilimumab", "cisplatin", "fluorouracil"],
    tldr: "After five years of follow-up, people given either nivolumab combination still showed a survival advantage over chemotherapy alone.",
    summary: "The five-year CheckMate 648 report found longer overall survival with each combination versus chemotherapy in both the tumour-cell marker positive population and all randomised participants.",
    whatItMeans: "Only the combination with chemotherapy showed a clear delay in progression or death in the marker positive population.",
    caveats: ["The two experimental arms shared a control group. Extraction is limited to the abstract."],
  }),
  paper({
    id: "paper-rationale-306-lancet-oncol-2023", name: "Tislelizumab plus chemotherapy versus placebo plus chemotherapy as first-line treatment for advanced or metastatic oesophageal squamous cell carcinoma (RATIONALE-306): a global, randomised, placebo-controlled, phase 3 study",
    pmid: "37080222", doi: "10.1016/s1470-2045(23)00108-0", journal: "Lancet Oncol", year: 2023,
    authors: "Xu J, Kato K, Raymond E, et al.", trial: "rationale-306", studyRole: "primary-report",
    drugs: ["tislelizumab", "cisplatin", "oxaliplatin"],
    tldr: "Adding tislelizumab to chemotherapy prolonged survival in advanced squamous oesophageal cancer.",
    summary: "RATIONALE-306 assigned 649 people to tislelizumab or placebo with a platinum-based chemotherapy combination. Median survival was 17.2 and 10.6 months, respectively.",
    whatItMeans: "The trial allowed a choice of chemotherapy partners and tested the addition of tislelizumab.",
    caveats: ["The interim analysis met the planned superiority boundary. Extraction is limited to the abstract."],
  }),
  paper({
    id: "paper-rationale-306-nat-commun-2026", name: "First-line tislelizumab plus chemotherapy versus placebo plus chemotherapy in unresectable advanced/metastatic esophageal squamous cell carcinoma: minimum 3-year survival follow-up of a randomized phase 3 trial (RATIONALE-306)",
    pmid: "42834033", doi: "10.1038/s41467-026-77327-0", journal: "Nat Commun", year: 2026,
    authors: "Yoon HH, Kato K, Raymond E, et al.", trial: "rationale-306", studyRole: "updated-analysis",
    drugs: ["tislelizumab", "cisplatin", "oxaliplatin"],
    tldr: "The survival advantage with tislelizumab and chemotherapy persisted with longer follow-up.",
    summary: "The exploratory three-year follow-up of RATIONALE-306 reported a hazard ratio for death of 0.70 with tislelizumab plus chemotherapy versus placebo plus chemotherapy.",
    whatItMeans: "The estimate updates the same trial. The analysis also reports severe adverse events and treatment discontinuations.",
    caveats: ["The upper confidence limit for survival is 0.80 in the abstract and 0.83 in the main text. The extraction retains both."],
  }),
  paper({
    id: "paper-rationale-306-tap-2026", name: "Tislelizumab plus chemotherapy for advanced or metastatic esophageal squamous-cell carcinoma in patients with PD-L1 Tumor Area Positivity score ≥5%: a post hoc, exploratory, long-term follow-up of RATIONALE-306",
    pmid: "42659894", doi: "10.1016/j.esmoop.2026.108362", journal: "ESMO Open", year: 2026,
    authors: "Tougeron D, Xu J, Raymond E, et al.", trial: "rationale-306", studyRole: "secondary-analysis",
    drugs: ["tislelizumab"],
    tldr: "In a group selected by how much of the tumour area stained for an immune marker, adding tislelizumab to chemotherapy was linked to longer survival.",
    summary: "Among 358 participants with tumour area positivity of at least 5%, median survival was 19.1 months with tislelizumab and 10.0 months with placebo alongside chemotherapy.",
    whatItMeans: "The score takes account of the area covered by stained cells. It differs from counting stained tumour cells alone.",
    caveats: ["The investigators selected the subgroup after the trial began. It overlaps with the full trial population."],
  }),
];

// The original publications remain linked. These trial headlines report the later estimates.
export const oesophagealReadouts: Partial<Record<string, string>> = {
  "keynote-590": "At five-year follow-up, median survival was 12.3 versus 9.8 months (hazard ratio 0.72). Five-year survival was 10.6% versus 3.0%.",
  "rationale-306": "At extended follow-up, median survival was 17.2 versus 10.6 months with tislelizumab versus placebo alongside chemotherapy (hazard ratio 0.70).",
};

const neoAegis: TrialInput = {
  kind: "trial", id: "neo-aegis", name: "Neo-AEGIS", asOf, nct: registrations["neo-aegis"],
  phase: "3", status: "mixed", design: "non-inferiority", yearReported: 2023, enrolled: 377, sponsor: "Cancer Trials Ireland",
  cancers: ["esophageal", "oesophageal-adenocarcinoma"], drugs: ["flot", "epirubicin", "carboplatin", "paclitaxel"],
  keyPapers: ["paper-neo-aegis-2023"],
  setting: "Resectable oesophageal or junction adenocarcinoma, perioperative chemotherapy versus preoperative chemoradiation",
  tldr: "Survival looked similar with the two approaches, but the study ended too early to show whether chemotherapy alone around surgery worked just as well.",
  summary: "Neo-AEGIS randomised 377 people. The survival analysis included 362 who received study drug. The chemotherapy regimen was usually modified MAGIC, with FLOT allowed from 2018. More tumours disappeared completely at surgery after chemoradiotherapy.",
  result: "Three-year survival was 55% with perioperative chemotherapy and 57% with preoperative chemoradiotherapy. The trial did not establish non-inferiority.",
  links: [
    { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT01726452" },
    { label: "Lancet Gastroenterology and Hepatology", url: "https://pubmed.ncbi.nlm.nih.gov/37734399/" },
  ],
};

const spike: Spike = {
  cancerId: "esophageal",
  entities: [neoAegis, ...papers],
  patch: { trials: ["neo-aegis"], keyPapers: papers.map(p => p.id) },
  supplements: [
    supplement<TrialInput>({ kind: "trial", id: "cross", keyPapers: ["paper-cross-nejm-2012", "paper-cross-lancet-oncol-2015", "paper-cross-jco-2021"] }),
    supplement<TrialInput>({ kind: "trial", id: "esopec", keyPapers: ["paper-esopec-nejm-2025"] }),
    supplement<TrialInput>({ kind: "trial", id: "checkmate-577", keyPapers: ["paper-checkmate-577-nejm-2021", "paper-checkmate-577-asco-2025"] }),
    supplement<TrialInput>({ kind: "trial", id: "keynote-590", keyPapers: ["paper-keynote-590-lancet-2021", "paper-keynote-590-esmo-open-2025"] }),
    supplement<TrialInput>({ kind: "trial", id: "checkmate-648", keyPapers: ["paper-checkmate-648-nejm-2022", "paper-checkmate-648-japan-kato-2023", "paper-checkmate-648-cancer-med-2024", "paper-checkmate-648-ann-oncol-2026"] }),
    supplement<TrialInput>({ kind: "trial", id: "rationale-306", keyPapers: ["paper-rationale-306-lancet-oncol-2023", "paper-rationale-306-nat-commun-2026", "paper-rationale-306-tap-2026"] }),
    { id: "paper-cross-nejm-2012", studyRole: "primary-report" },
    { id: "paper-checkmate-577-nejm-2021", studyRole: "primary-report" },
    { id: "paper-keynote-590-lancet-2021", studyRole: "primary-report" },
    { id: "paper-checkmate-648-nejm-2022", studyRole: "primary-report" },
  ],
};
export default spike;
