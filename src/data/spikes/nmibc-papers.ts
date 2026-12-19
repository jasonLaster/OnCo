import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const cancerId = "non-muscle-invasive-bladder-cancer";
const bcg = "bcg-intravesical";

function paper(p: Omit<PaperInput, "kind" | "asOf" | "links"> & { doi: string; pmid: string }): PaperInput {
  return { ...p, kind: "paper", asOf, cancers: [cancerId],
    links: [{ label: p.journal, url: "https://doi.org/" + p.doi },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + p.pmid + "/" }] };
}

const papers = [
  paper({
    id: "paper-swog-s0337-gemcitabine-2018", name: "Effect of Intravesical Instillation of Gemcitabine vs Saline Immediately Following Resection of Suspected Low-Grade Non-Muscle-Invasive Bladder Cancer on Tumor Recurrence: SWOG S0337 Randomized Clinical Trial",
    pmid: "29801011", doi: "10.1001/jama.2018.4657", journal: "JAMA", year: 2018,
    authors: "Messing EM, Tangen CM, Lerner SP, et al.", paperType: "rct", trials: ["swog-s0337"], drugs: ["gemcitabine"],
    tldr: "A single dose of gemcitabine just after surgery reduced bladder tumour recurrence.",
    summary: "The trial compared gemcitabine placed in the bladder with saline immediately after removal of a suspected low-grade tumour. Fewer tumours returned with gemcitabine.",
    whatItMeans: "Ask before surgery whether an immediate dose might be appropriate.",
    caveats: ["The trial did not compare gemcitabine with mitomycin."],
  }),
  paper({
    id: "paper-swog-8507-maintenance-2000", name: "Maintenance bacillus Calmette-Guerin immunotherapy for recurrent TA, T1 and carcinoma in situ transitional cell carcinoma of the bladder: a randomized Southwest Oncology Group Study",
    pmid: "10737480", doi: "10.1016/s0022-5347(05)67707-5", journal: "The Journal of Urology", year: 2000,
    authors: "Lamm DL, Blumenstein BA, Crissman JD, et al.", paperType: "rct", drugs: [bcg],
    tldr: "Continuing BCG after the initial course kept bladder cancer from returning for longer.",
    summary: "The main comparison included people who were free of disease when assigned to maintenance or observation after induction. Median time without recurrence was longer with maintenance.",
    whatItMeans: "Ask how the team checks for a response before maintenance.",
    caveats: ["The study used BCG both in the bladder and through the skin."],
  }),
  paper({
    id: "paper-eortc-30962-maintenance-2013", name: "Final results of an EORTC-GU cancers group randomized study of maintenance bacillus Calmette-Guérin in intermediate- and high-risk Ta, T1 papillary carcinoma of the urinary bladder: one-third dose versus full dose and 1 year versus 3 years of maintenance",
    pmid: "23141049", doi: "10.1016/j.eururo.2012.10.039", journal: "European Urology", year: 2013,
    authors: "Oddens J, Brausi M, Sylvester R, et al.", paperType: "rct", trials: ["eortc-30962"], drugs: [bcg],
    tldr: "Risk group affected the discussion about how long to continue BCG.",
    summary: "With full-dose BCG, longer maintenance reduced recurrences in the high-risk group. The trial found no difference in progression or survival.",
    whatItMeans: "Ask how your risk group affects the value of extra visits.",
    caveats: ["The trial studied papillary tumours. Its duration comparison does not directly answer the question for isolated carcinoma in situ."],
  }),
  paper({
    id: "paper-potomac-durvalumab-2025", name: "Durvalumab in combination with BCG for BCG-naive, high-risk, non-muscle-invasive bladder cancer (POTOMAC): final analysis of a randomised, open-label, phase 3 trial",
    pmid: "41115436", doi: "10.1016/s0140-6736(25)01897-5", journal: "The Lancet", year: 2025,
    authors: "De Santis M, Palou Redorta J, Nishiyama H, et al.", paperType: "rct", trials: ["potomac"], drugs: ["durvalumab", bcg],
    tldr: "Adding durvalumab to BCG improved disease-free survival in high-risk disease.",
    summary: "In people who had never received BCG, the combination with induction and maintenance delayed high-risk recurrence or death. Severe treatment-related side effects were more frequent.",
    whatItMeans: "Ask how the potential benefit compares with the extra risk of severe side effects.",
    caveats: ["The primary comparison included BCG maintenance in both groups."],
  }),
  paper({
    id: "paper-crest-sasanlimab-2025", name: "Sasanlimab plus BCG in BCG-naive, high-risk non-muscle invasive bladder cancer: the randomized phase 3 CREST trial",
    pmid: "40450141", doi: "10.1038/s41591-025-03738-z", journal: "Nature Medicine", year: 2025,
    authors: "Shore ND, Powles TB, Bedke J, et al.", paperType: "rct", trials: ["nct04165317"], drugs: ["sasanlimab", bcg],
    tldr: "Sasanlimab with BCG improved event-free survival in high-risk disease.",
    summary: "The primary comparison tested adding sasanlimab to induction and maintenance BCG in people who had never received BCG. More people remained free of a study event with the combination.",
    whatItMeans: "Ask what counted as an event and whether the treatment is available.",
    caveats: ["The trial did not compare sasanlimab with durvalumab."],
  }),
  paper({
    id: "paper-bond-003-cretostimogene-2026", name: "Intravesical cretostimogene grenadenorepvec oncolytic immunotherapy in high-risk, BCG-unresponsive, non-muscle-invasive bladder cancer with carcinoma in situ (BOND-003 Cohort C): a single-arm, phase 3 trial",
    pmid: "42508433", doi: "10.1016/s1470-2045(26)00194-4", journal: "The Lancet Oncology", year: 2026,
    authors: "Tyson MD, Nam JK, Joshi SS, et al.", paperType: "nonrandomized-trial", trials: ["bond-003"], drugs: ["cretostimogene"],
    tldr: "Investigators saw complete responses with cretostimogene in BCG-unresponsive carcinoma in situ.",
    summary: "In cohort C, independent central review assessed response at any time. People with persistent disease could receive another induction course.",
    whatItMeans: "Ask what follow-up is needed after a response.",
    caveats: ["The trial had no control group and cannot compare this approach with surgery."],
  }),
  paper({
    id: "paper-yim-gemcitabine-docetaxel-2023", name: "Sequential intravesical gemcitabine/docetaxel provides a durable remission in recurrent high-risk NMIBC following BCG therapy",
    pmid: "37690933", doi: "10.1016/j.urolonc.2023.06.018", journal: "Urologic Oncology", year: 2023,
    authors: "Yim K, Melnick K, Mott SL, et al.", paperType: "observational", drugs: ["gemcitabine", "docetaxel"],
    tldr: "A retrospective study followed people who received gemcitabine then docetaxel in the bladder.",
    summary: "The researchers measured how long people with BCG-unresponsive disease remained free of a high-grade recurrence. Some developed muscle-invasive disease.",
    whatItMeans: "Ask what would prompt the team to revisit surgery.",
    caveats: ["There was no comparison group. These records cannot show how outcomes would have differed with surgery."],
  }),
];

function trial(id: string, name: string, nct: string, sponsor: string, enrolled: number | undefined,
  drug: string, report: string, setting: string, summary: string): TrialInput {
  return { id, name, nct, sponsor, enrolled, drugs: [drug], setting, summary, kind: "trial", asOf,
    status: "completed", phase: "3", cancers: [cancerId], keyPapers: [report], tldr: name + " studied " + setting + ".",
    links: [{ label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/" + nct }] };
}

const trials = [
  trial("swog-s0337", "SWOG S0337", "NCT00445601", "SWOG Cancer Research Network", 406, "gemcitabine",
    "paper-swog-s0337-gemcitabine-2018", "immediate chemotherapy after removal of suspected low-grade bladder cancer",
    "The randomised trial compared a single dose of gemcitabine in the bladder with saline. Fewer tumours returned with gemcitabine."),
  // The registry gives an estimate. The publication supplies the analysed population.
  trial("eortc-30962", "EORTC 30962", "NCT00002990", "European Organisation for Research and Treatment of Cancer", undefined, bcg,
    "paper-eortc-30962-maintenance-2013", "BCG dose and duration for intermediate-risk and high-risk papillary bladder cancer",
    "The study compared full and reduced doses and shorter and longer maintenance. The recurrence benefit of longer maintenance appeared in high-risk disease at full dose."),
  {
    ...trial("nadofaragene-cs-003", "Nadofaragene firadenovec CS-003", "NCT02773849", "Ferring Pharmaceuticals", 157, "nadofaragene-firadenovec",
      "paper-nadofaragene-firadenovec-lancet-oncol-2021", "gene therapy for high-grade BCG-unresponsive bladder cancer",
      "The trial measured complete response in the group with carcinoma in situ. All participants received the gene therapy."),
    keyPapers: ["paper-nadofaragene-firadenovec-lancet-oncol-2021", "paper-nadofaragene-cs003-5yr-jurol-2024"],
  },
];

const spike: Spike = {
  cancerId, entities: [...papers, ...trials],
  patch: {
    keyPapers: [...papers.map(p => p.id), "paper-chamie-nejm-evid", "paper-sunrise-1-jco-2025"],
    trials: [...trials.map(t => t.id), "potomac", "nct04165317", "quilt-3-032", "sunrise-1", "bond-003"],
  },
  supplements: [
    { id: "paper-nadofaragene-firadenovec-lancet-oncol-2021", trials: ["nadofaragene-cs-003"] },
    { id: "paper-chamie-nejm-evid", cancers: [cancerId], drugs: ["nogapendekin-alfa", bcg], trials: ["quilt-3-032"] },
    { id: "nadofaragene-firadenovec", trials: ["nadofaragene-cs-003"] },
    { id: "potomac", cancers: [cancerId], keyPapers: ["paper-potomac-durvalumab-2025"] },
    { id: "nct04165317", drugs: [bcg], keyPapers: ["paper-crest-sasanlimab-2025"] },
    { id: "bond-003", cancers: [cancerId], keyPapers: ["paper-bond-003-cretostimogene-2026"] },
    { id: "quilt-3-032", cancers: [cancerId], keyPapers: ["paper-chamie-nejm-evid"] },
    { id: "sunrise-1", cancers: [cancerId], keyPapers: ["paper-sunrise-1-jco-2025"] },
  ],
};
export default spike;
