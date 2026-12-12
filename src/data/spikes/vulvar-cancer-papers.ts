import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });
const pmc = (pmcid: string) => ({ label: "Full text at PubMed Central", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/` });

function paper({ pmcid, ...p }: Omit<PaperInput, "kind" | "asOf" | "links" | "cancers"> & {
  pmid: string; pmcid?: string;
}): PaperInput {
  return { kind: "paper", asOf, studyRole: "primary-report", cancers: ["vulvar"], ...p,
    links: [pubmed(p.pmid), ...(p.doi ? [{ label: p.journal, url: "https://doi.org/" + encodeURI(p.doi) }] : []), ...(pmcid ? [pmc(pmcid)] : [])] };
}

const papers = [
  paper({
    id: "paper-te-grootenhuis-groinss-v-long-term-vulvar-2016", name: "GROINSS-V I long-term follow-up of sentinel node biopsy in vulvar cancer",
    pmid: "26428940", doi: "10.1016/j.ygyno.2015.09.077", journal: "Gynecologic Oncology", year: 2016, authors: "Te Grootenhuis NC, van der Zee AG, van Doorn HC, et al.",
    paperType: "observational", studyRole: "updated-analysis", journals: ["gynecologic-oncology"],
    tldr: "With longer follow-up, cancer rarely came back only in the groin after a clear sentinel node, but it often came back on the vulva.",
    summary: "Long-term follow-up of 377 people with unifocal vulvar squamous cell carcinoma under 4 cm who had sentinel node biopsy. Median follow-up was 105 months. Isolated groin recurrence at 5 years was 2.5% after a clear node and 8.0% after a positive node. Local recurrence at 10 years was 39.5% overall.",
    whatItMeans: "Follow-up of the vulva remains needed for years, whatever the sentinel node showed.",
    caveats: ["Not a randomised comparison with removal of the groin nodes.", "Only people with sentinel node metastases went on to have groin node removal."],
  }),
  paper({
    id: "paper-homesley-radiotherapy-pelvic-node-resection-vulvar-1986", name: "Radiotherapy compared with pelvic node resection for vulvar cancer with positive groin nodes",
    pmid: "3785783", journal: "Obstetrics and Gynecology", year: 1986, authors: "Homesley HD, Bundy BN, Sedlis A, et al.",
    paperType: "rct",
    tldr: "In a randomised trial of people with positive groin nodes, radiotherapy to the groins and pelvis led to better survival than removing the pelvic nodes.",
    summary: "A Gynecologic Oncology Group trial randomised 114 people with invasive squamous cell carcinoma of the vulva and positive groin nodes. Estimated survival at two years was 68% with radiotherapy and 54% with pelvic node resection.",
    whatItMeans: "The trial supports radiotherapy after surgery when groin nodes are involved, most clearly with fixed or suspicious nodes or two or more positive nodes.",
    caveats: ["The comparison was with pelvic node resection, not with no further treatment.", "The radiotherapy methods are older than those used now."],
  }),
  paper({
    id: "paper-kunos-radiotherapy-pelvic-node-resection-vulvar-2009", name: "Long-term results of radiotherapy and pelvic node resection for node-positive vulvar cancer",
    pmid: "19701032", doi: "10.1097/AOG.0b013e3181b12f99", journal: "Obstetrics and Gynecology", year: 2009, authors: "Kunos C, Simpkins F, Gibbons H, et al.",
    paperType: "rct", studyRole: "updated-analysis",
    tldr: "At long follow-up there were fewer deaths from cancer after radiotherapy, while the difference in overall survival was uncertain.",
    summary: "Long-term report of the randomised trial of 114 people. Cancer-related death at 6 years was 29% after radiotherapy and 51% after pelvic node resection. Overall survival at 6 years was 51% and 41%, with a confidence interval that included no difference.",
    whatItMeans: "Fewer deaths from cancer did not translate into a clear overall survival difference by 6 years.",
    caveats: ["The analyses were retrospective analyses of the trial population.", "More deaths from other causes occurred after radiotherapy."],
  }),
  paper({
    id: "paper-moore-preoperative-chemoradiation-vulvar-1998", name: "Preoperative chemoradiation with cisplatin and fluorouracil for advanced vulvar cancer",
    pmid: "9747823", doi: "10.1016/s0360-3016(98)00193-x", journal: "International Journal of Radiation Oncology, Biology, Physics", year: 1998, authors: "Moore DH, Thomas GM, Montana GS, et al.",
    paperType: "nonrandomized-trial", drugs: ["cisplatin", "fluorouracil"], journals: ["ijrobp"],
    tldr: "Split-course radiotherapy with chemotherapy before surgery often left no visible tumour in advanced vulvar cancer.",
    summary: "A single-arm Gynecologic Oncology Group study of 73 people with stage III or IV vulvar squamous cell carcinoma. Of 71 assessed at the planned operation, 33 had no visible cancer and 2 had cancer that could not be removed.",
    whatItMeans: "This approach may reduce the extent of surgery, but it was not compared with another treatment.",
    caveats: ["No comparison group.", "Skin reactions and wound complications were the most common harms."],
  }),
  paper({
    id: "paper-moore-weekly-cisplatin-radiotherapy-vulvar-2012", name: "Radiotherapy with weekly cisplatin for locally advanced vulvar cancer",
    pmid: "22079361", doi: "10.1016/j.ygyno.2011.11.003", journal: "Gynecologic Oncology", year: 2012, authors: "Moore DH, Ali S, Koh WJ, et al.",
    paperType: "nonrandomized-trial", drugs: ["cisplatin"], journals: ["gynecologic-oncology"],
    tldr: "Radiotherapy with weekly cisplatin led to no visible tumour in many people with advanced vulvar cancer.",
    summary: "A single-arm phase 2 Gynecologic Oncology Group study. Among 58 evaluable people, 37 had a complete clinical response and 40 completed study treatment. Of 34 who then had a surgical biopsy, 29 had no cancer in it.",
    whatItMeans: "The study supports this combination for tumours that cannot be removed, without comparing it with radiotherapy alone.",
    caveats: ["No comparison group.", "The paper gives 78% for 29 of 34, which does not match those counts."],
  }),
  paper({
    id: "paper-horowitz-cisplatin-gemcitabine-imrt-vulvar-2024", name: "Cisplatin, gemcitabine and intensity-modulated radiotherapy for locally advanced vulvar cancer",
    pmid: "38574312", doi: "10.1200/JCO.23.02235", pmcid: "PMC11585925", journal: "Journal of Clinical Oncology", year: 2024, authors: "Horowitz NS, Deng W, Peterson I, et al.",
    paperType: "nonrandomized-trial", drugs: ["cisplatin", "gemcitabine"], journals: ["jco"],
    tldr: "Adding weekly gemcitabine to cisplatin and modern radiotherapy often cleared the tumour under the microscope.",
    summary: "A single-arm phase 2 study. Of 52 people available for pathological assessment, 38 had a complete pathological response. There was one grade 5 event, judged unlikely to be related to treatment.",
    whatItMeans: "The results are encouraging but do not show that adding gemcitabine is better than cisplatin alone.",
    caveats: ["No comparison group.", "The most common severe side effects affected the blood and the skin."],
  }),
  paper({
    id: "paper-mahner-ago-care-1-vulvar-2015", name: "AGO-CaRE-1: adjuvant treatment in node-positive vulvar cancer",
    pmid: "25618900", doi: "10.1093/jnci/dju426", pmcid: "PMC4356703", journal: "Journal of the National Cancer Institute", year: 2015, authors: "Mahner S, Jueckstock J, Hilpert F, et al.",
    paperType: "observational", journals: ["jnci"],
    tldr: "In German records, radiotherapy after surgery was linked with better outcomes when nodes were positive. The study was not randomised.",
    summary: "A retrospective multicentre cohort study. Of 1249 people with surgical groin staging, 447 had positive nodes. Three-year progression-free survival was 39.6% with radiotherapy directed at the groins and 25.9% without adjuvant treatment.",
    whatItMeans: "The association supports radiotherapy but cannot prove that it caused the difference.",
    caveats: ["Retrospective and not randomised.", "Radiotherapy fields varied and treated patients tended to be younger and fitter."],
  }),
  paper({
    id: "paper-shapira-frommer-pembrolizumab-vulvar-2022", name: "Pembrolizumab for previously treated vulvar squamous cell carcinoma in KEYNOTE-158",
    pmid: "35361487", doi: "10.1016/j.ygyno.2022.01.029", journal: "Gynecologic Oncology", year: 2022, authors: "Shapira-Frommer R, Mileshkin L, Manzyuk L, et al.",
    paperType: "nonrandomized-trial", drugs: ["pembrolizumab"], trials: ["keynote-158"], journals: ["gynecologic-oncology"],
    tldr: "Pembrolizumab shrank a small share of tumours, and some of those responses lasted.",
    summary: "The vulvar cohort of a phase 2 study enrolled 101 people. The objective response rate was 10.9% and median overall survival 6.2 months. Two deaths from hepatitis were considered related to treatment.",
    whatItMeans: "A minority benefit for some time; the study has no comparison group.",
    caveats: ["No comparison group.", "The PD-L1-negative group was very small."],
  }),
  paper({
    id: "paper-witteveen-eortc-paclitaxel-vulvar-2009", name: "EORTC study of paclitaxel for advanced or recurrent vulvar cancer",
    pmid: "19487487", doi: "10.1093/annonc/mdp043", pmcid: "PMC2731017", journal: "Annals of Oncology", year: 2009, authors: "Witteveen PO, van der Velden J, Vergote I, et al.",
    paperType: "nonrandomized-trial", drugs: ["paclitaxel"], journals: ["annals-of-oncology"],
    tldr: "Paclitaxel shrank a few tumours, usually for a short time.",
    summary: "A phase 2 study of 31 people. The response rate was 13.8% and median progression-free survival 2.6 months. Severe neutropenia occurred, with one treatment-related death.",
    whatItMeans: "The activity was modest and the study had no comparison group.",
    caveats: ["No comparison group."],
  }),
  paper({
    id: "paper-cormio-cisplatin-vinorelbine-vulvar-2009", name: "Cisplatin and vinorelbine for recurrent vulvar carcinoma",
    pmid: "19923866", doi: "10.1159/000259259", journal: "Oncology", year: 2009, authors: "Cormio G, Loizzi V, Gissi F, et al.",
    paperType: "nonrandomized-trial", drugs: ["cisplatin", "vinorelbine"], journals: ["oncology-karger"],
    tldr: "In a very small study, several people responded to cisplatin with vinorelbine.",
    summary: "A phase 2 series of 16 people with recurrent vulvar carcinoma not previously treated with chemotherapy. Of 15 assessed, 6 had an objective response.",
    whatItMeans: "The numbers are too small to judge how often this works.",
    caveats: ["Very small study with no comparison group."],
  }),
  paper({
    id: "paper-han-weekly-carboplatin-paclitaxel-vulvar-2012", name: "Weekly paclitaxel and carboplatin for vulvar cancer: a pilot study",
    pmid: "22552830", doi: "10.1097/IGC.0b013e31824b4058", journal: "International Journal of Gynecological Cancer", year: 2012, authors: "Han SN, Vergote I, Amant F",
    paperType: "nonrandomized-trial", drugs: ["carboplatin", "paclitaxel"], journals: ["international-journal-of-gynecological-cancer"],
    tldr: "A very small study of a weekly schedule saw no tumour responses.",
    summary: "A single-centre pilot study treated 6 people with locally advanced or recurrent vulvar squamous cell carcinoma. No objective response was observed.",
    whatItMeans: "This says little about other schedules of the same two drugs.",
    caveats: ["Six people only.", "No comparison group."],
  }),
  paper({
    id: "paper-thigpen-gog-cisplatin-piperazinedione-vulvar-1986", name: "Gynecologic Oncology Group studies of cisplatin and piperazinedione in vulvar cancer",
    pmid: "3754234", doi: "10.1016/0090-8258(86)90138-1", journal: "Gynecologic Oncology", year: 1986, authors: "Thigpen JT, Blessing JA, Homesley HD, et al.",
    paperType: "nonrandomized-trial", drugs: ["cisplatin"], journals: ["gynecologic-oncology"],
    tldr: "Neither drug on its own shrank tumours at the doses tested.",
    summary: "Two phase 2 studies in advanced or recurrent squamous cell carcinoma of the vulva. Of 22 people evaluable for response on cisplatin, none had an objective regression.",
    whatItMeans: "Cisplatin on its own showed no activity at this dose and schedule.",
    caveats: ["An older study with no comparison group."],
  }),
];

const existing = [
  "paper-groinss-v-sentinel-node-vulvar-cancer-jco-2008",
  "paper-groinss-v-ii-radiotherapy-vulvar-micrometastases-jco-2021",
  "paper-checkmate-358-j-clin-oncol-2019",
];

const spike: Spike = {
  cancerId: "vulvar", entities: papers,
  patch: { keyPapers: [...existing, ...papers.map(p => p.id)] },
  supplements: [
    { id: "vaginal", keyPapers: ["paper-checkmate-358-j-clin-oncol-2019"] },
    ...existing.slice(0, 2).map(id => ({ id, cancers: ["vulvar"] })),
    { id: "paper-checkmate-358-j-clin-oncol-2019", cancers: ["vulvar", "vaginal"],
      caveats: ["The five people with vaginal or vulvar cancer are reported together. People with tumours known to be HPV-negative could not join."] },
  ],
};
export default spike;
