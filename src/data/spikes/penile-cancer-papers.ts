import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });
const registry = (nct: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${nct}` });
const tipPaper = "paper-pagliaro-neoadjuvant-tip-penile-cancer-jco-2010";
const guideline = "paper-eau-asco-penile-cancer-guideline-eur-urol-2023";
const tip = ["paclitaxel", "ifosfamide", "cisplatin"];
const pf = ["cisplatin", "fluorouracil"];
const hercules = ["pembrolizumab", "fluorouracil", "cisplatin", "carboplatin"];

function paper(p: Omit<PaperInput, "kind" | "asOf" | "links" | "cancers"> & { pmid: string; doi: string }): PaperInput {
  return { ...p, kind: "paper", asOf, cancers: ["penile"],
    links: [pubmed(p.pmid), { label: p.journal, url: "https://doi.org/" + p.doi }] };
}

const surgery = paper({
  id: "paper-sakalis-penile-primary-review-2022", name: "Treatment of the primary tumour in invasive penile cancer",
  pmid: "35540709", doi: "10.1016/j.euros.2022.04.002", journal: "European Urology Open Science", year: 2022,
  authors: "Sakalis VI, Campi R, Barreto L, et al.", paperType: "review",
  tldr: "Keeping more of the penis may help preserve sexual function, with a risk of the cancer coming back locally.",
  summary: "A systematic review of 88 studies covering 9,578 men found only case series and nonrandomised comparisons. Both kinds of surgery affected sexual function and wellbeing. People who had part or all of the penis removed reported more concerns about appearance.",
  whatItMeans: "Ask what can be removed with clear margins and what follow-up and reconstruction would involve.",
  caveats: ["The choice of operation depended on the tumour. The groups cannot establish equal cancer control."],
});
const recurrence = paper({
  id: "paper-leijte-penile-recurrence-2008", name: "Patterns of recurrence after treatment of penile squamous cell carcinoma",
  pmid: "18440124", doi: "10.1016/j.eururo.2008.04.016", journal: "European Urology", year: 2008,
  authors: "Leijte JA, Kirrander P, Antonini N, et al.", paperType: "observational", participants: 700,
  tldr: "Cancer came back locally more often after treatment that kept the penis.",
  summary: "Two referral centres reviewed records of 700 patients. Local recurrence was recorded in 27.7% after penile preservation and 5.3% after partial or total amputation.",
  whatItMeans: "The comparison helps explain the need for regular examinations after treatment.",
  caveats: ["Retrospective records with no random allocation. The figures combine several stages and procedures."],
});
const sentinel = paper({
  id: "paper-leijte-penile-sentinel-2009", name: "Dynamic sentinel node biopsy for penile squamous cell carcinoma at two centres",
  pmid: "19414668", doi: "10.1200/jco.2008.20.6870", journal: "Journal of Clinical Oncology", year: 2009,
  authors: "Leijte JA, Hughes B, Graafland NM, et al.", paperType: "observational", participants: 323,
  tldr: "A sentinel node biopsy missed some cancer in groin nodes that felt normal.",
  summary: "The study included 323 people scheduled for biopsy. The combined false-negative rate was 7%. Complications affected 4.7% of explored groins.",
  whatItMeans: "Follow-up still matters after a negative biopsy.",
  caveats: ["The unit was a groin. A person could have both groins assessed. There was no comparison group."],
});
const doublet = paper({
  id: "paper-di-lorenzo-penile-pf-2012", name: "Cisplatin and fluorouracil for inoperable penile squamous cell carcinoma",
  pmid: "22958571", doi: "10.1111/j.1464-410x.2012.11453.x", journal: "BJU International", year: 2012,
  authors: "Di Lorenzo G, Buonerba C, Federico P, et al.", paperType: "observational", drugs: pf, participants: 25,
  tldr: "Some tumours shrank on this combination. A fall in infection-fighting white blood cells was a serious risk.",
  summary: "A retrospective review across four centres found partial responses in 8 of 25 people given first-line cisplatin and fluorouracil. Severe neutropenia affected 20%.",
  whatItMeans: "This describes one option for easing the effects of metastatic cancer.",
  caveats: ["No comparison group. Assessment required available scan reports."],
});
const lacog = paper({
  id: "paper-hercules-penile-pembrolizumab-2025", name: "HERCULES (LACOG 0218) pembrolizumab with platinum chemotherapy for advanced penile cancer",
  pmid: "40965911", doi: "10.1001/jamaoncol.2025.3266", journal: "JAMA Oncology", year: 2025,
  authors: "Cotait Maluf F, Trindade K, Preto D, et al.", paperType: "nonrandomized-trial", studyRole: "primary-report",
  trials: ["hercules-penile"], drugs: hercules, participants: 37,
  tldr: "Tumours shrank in some people. Without a chemotherapy-only group the study cannot tell how much pembrolizumab added.",
  summary: "This Brazilian phase 2 trial gave pembrolizumab with fluorouracil and either cisplatin or carboplatin, followed by pembrolizumab alone if the cancer had not grown. Investigators recorded responses in 13 of 33 eligible patients. Among all 37 treated, 19 had severe treatment-related side effects.",
  whatItMeans: "The results describe the combination as first treatment for advanced disease beyond curative local treatment.",
  caveats: ["Single group. The small exploratory biomarker groups cannot establish a way to choose treatment by PD-L1."],
});
const basket = paper({
  id: "paper-hahn-penile-pembrolizumab-2021", name: "Pembrolizumab for advanced penile cancer in a rare tumour trial",
  pmid: "33770291", doi: "10.1007/s10637-021-01100-x", journal: "Investigational New Drugs", year: 2021,
  authors: "Hahn AW, Chahoud J, Campbell MT, et al.", paperType: "case-report", participants: 3,
  trials: ["pembrolizumab-rare-tumours"], drugs: ["pembrolizumab"],
  tldr: "The one tumour with high microsatellite instability shrank on pembrolizumab after platinum treatment.",
  summary: "Three people with advancing penile cancer received pembrolizumab in a phase 2 basket trial. The person whose tumour shrank also had surgery. Both people with microsatellite-stable tumours had progression.",
  whatItMeans: "Ask about testing for microsatellite instability and problems with DNA mismatch repair.",
  caveats: ["A case series with no control group cannot predict the chance of response."],
});
const orpheus = paper({
  id: "paper-orpheus-penile-retifanlimab-2025", name: "ORPHEUS study of retifanlimab in advanced penile squamous cell carcinoma",
  pmid: "38749903", doi: "10.1016/j.euo.2024.04.021", journal: "European Urology Oncology", year: 2025,
  authors: "García Del Muro X, Páez López-Bravo D, Cuéllar-Rivas MA, et al.", paperType: "nonrandomized-trial",
  trials: ["orpheus-penile"], drugs: ["retifanlimab"], participants: 18,
  tldr: "A small trial found partial responses to retifanlimab in some people with advanced penile cancer.",
  summary: "In this single-group phase 2 study, 3 of 18 people had a partial response. Median duration of response was 3.3 months.",
  whatItMeans: "The study describes people who had not had a previous PD-1 or PD-L1 inhibitor.",
  caveats: ["No control group. The small number of responses makes the estimate uncertain."],
});
const pericles = paper({
  id: "paper-pericles-penile-atezolizumab-2023", name: "PERICLES study of atezolizumab with or without radiotherapy for advanced penile cancer",
  pmid: "37487169", doi: "10.1200/jco.22.02894", journal: "Journal of Clinical Oncology", year: 2023,
  authors: "de Vries HM, Rafael TS, Gil-Jimenez A, et al.", paperType: "nonrandomized-trial",
  trials: ["pericles-penile"], drugs: ["atezolizumab"], participants: 32,
  tldr: "Some tumours shrank, but the study missed its main goal for keeping cancer from progressing.",
  summary: "All 32 participants received atezolizumab. The team selected 20 for additional radiotherapy. At one year 12.5% were alive without progression. The response rate among 30 assessable participants was 16.7%.",
  whatItMeans: "The combined results cannot separate the effects of the drug and radiation.",
  caveats: ["No random allocation or control group without atezolizumab."],
});

const trials: TrialInput[] = [
  {
    kind: "trial", id: "penile-tip", name: "TIP before lymph node surgery for penile cancer", asOf,
    nct: "NCT00512096", phase: "2", status: "completed", sponsor: "M.D. Anderson Cancer Center", enrolled: 30,
    setting: "Bulky regional nodes without distant spread", cancers: ["penile", "node-positive-penile-cancer"], drugs: tip,
    tldr: "This trial tested chemotherapy before surgery for cancer in groin or pelvic nodes.",
    summary: "Paclitaxel, ifosfamide and cisplatin were given before planned node removal. Half of the 30 participants had a response. There was no surgery-first group.",
    keyPapers: [tipPaper], links: [registry("NCT00512096"), pubmed("20625118")],
  },
  {
    kind: "trial", id: "pembrolizumab-rare-tumours", name: "Pembrolizumab for unresectable or metastatic rare tumours", asOf,
    nct: "NCT02721732", phase: "2", status: "active", sponsor: "M.D. Anderson Cancer Center", enrolled: 157,
    setting: "Rare cancers that have spread or cannot be removed", cancers: ["penile"], drugs: ["pembrolizumab"],
    tldr: "This basket trial studies pembrolizumab in several rare cancers, including penile cancer.",
    summary: "The registry lists 157 people across tumour types and says recruitment has closed. The penile cancer report covers only three people whose cancer grew after platinum treatment.",
    keyPapers: [basket.id], links: [registry("NCT02721732"), pubmed("33770291")],
  },
];

function completed(name: string, report: PaperInput, nct: string, sponsor: string, setting: string): TrialInput {
  return {
    kind: "trial", id: report.trials![0], name, asOf, phase: "2", status: "completed", sponsor, setting,
    nct, enrolled: report.participants, cancers: ["penile"], drugs: report.drugs,
    tldr: report.tldr, summary: report.summary, keyPapers: [report.id], links: [registry(nct), pubmed(report.pmid!)],
  };
}

trials.push(
  completed("HERCULES (LACOG 0218)", lacog, "NCT04224740", "Latin American Cooperative Oncology Group", "First treatment of advanced penile cancer beyond curative local treatment"),
  completed("ORPHEUS", orpheus, "NCT04231981", "MedSIR", "Unresectable or metastatic penile cancer without prior checkpoint treatment"),
  completed("PERICLES", pericles, "NCT03686332", "The Netherlands Cancer Institute", "Advanced squamous cell carcinoma of the penis or distal urethra"),
);

const papers = [surgery, recurrence, sentinel, doublet, lacog, basket, orpheus, pericles];
const spike: Spike = {
  cancerId: "penile", entities: [...papers, ...trials],
  patch: { keyPapers: [guideline, tipPaper, ...papers.map(p => p.id)], trials: ["inpact", ...trials.map(t => t.id)] },
  supplements: [{ id: guideline, cancers: ["penile"] }],
};
export default spike;
