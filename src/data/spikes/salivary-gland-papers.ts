import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const cancerId = "salivary-gland";
const acc = "adenoid-cystic-carcinoma";
const duct = "salivary-duct-carcinoma";
const msk = "Memorial Sloan Kettering Cancer Center";
const len = "paper-tchekmedyian-lenvatinib-adenoid-cystic-jco-2019";
const eortc = "paper-licitra-eortc-1206-2024";
const li = "paper-li-salivary-tdm1-2019";
const alliance = "paper-ho-a091404-2022";
const ho = "paper-ho-axitinib-acc-2016";
const kang = "paper-kang-axitinib-acc-2021";
const dxd = "paper-takahashi-salivary-deruxtecan-2024";
const le = "paper-le-salivary-larotrectinib-2022";
const demetri = "paper-demetri-entrectinib-ntrk-2022";
const eortcDrugs = ["triptorelin", "bicalutamide", "cisplatin", "doxorubicin", "carboplatin", "paclitaxel"];

function paper(p: Omit<PaperInput, "kind" | "asOf" | "links"> & { doi: string }): PaperInput {
  return { ...p, kind: "paper", asOf, cancers: [cancerId, ...(p.cancers ?? [])],
    links: [{ label: p.journal, url: "https://doi.org/" + p.doi },
      ...(p.pmid ? [{ label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + p.pmid + "/" }] : [])] };
}

const papers = [
  paper({
    id: "paper-geiger-salivary-asco-2021", name: "Management of Salivary Gland Malignancy: ASCO Guideline",
    pmid: "33900808", doi: "10.1200/JCO.21.00449", year: 2021, journal: "Journal of Clinical Oncology",
    authors: "Geiger JL, Ismaila N, Beadle B, et al.", paperType: "guideline", cancers: [acc, duct],
    tldr: "Pathology guides the discussion about radiation after surgery.",
    summary: "ASCO recommends offering postoperative radiation for resected adenoid cystic carcinoma and for high-risk features such as a positive margin or cancer in lymph nodes.",
    whatItMeans: "Ask whether the tumour reached the cut edge or came close to it.", caveats: ["The recommendation for a close margin alone is weaker."],
  }),
  paper({
    id: "paper-terhaard-salivary-radiotherapy-2005", name: "The role of radiotherapy in the treatment of malignant salivary gland tumors",
    pmid: "15629600", doi: "10.1016/j.ijrobp.2004.03.018", year: 2005, journal: "International Journal of Radiation Oncology, Biology, Physics",
    authors: "Terhaard CH, Lubsen H, Rasch CR, et al.", paperType: "observational", participants: 538,
    tldr: "Dutch centres reported better local control with postoperative radiation in high-risk groups.",
    summary: "Among people with T3 or T4 tumours, local control at ten years was 84% with radiation after surgery and 18% with surgery alone.",
    whatItMeans: "The comparison concerns control at the original site.", caveats: ["Treatment was not randomised. Adverse features were more common in the radiation group."],
  }),
  paper({
    id: alliance, name: "Phase II Study of Enzalutamide for Patients With Androgen Receptor-Positive Salivary Gland Cancers (Alliance A091404)",
    pmid: "35867947", doi: "10.1200/JCO.22.00229", year: 2022, journal: "Journal of Clinical Oncology",
    authors: "Ho AL, Foster NR, Zoroufy AJ, et al.", paperType: "nonrandomized-trial", studyRole: "primary-report",
    trials: ["alliance-a091404"], drugs: ["enzalutamide"], participants: 46,
    tldr: "Enzalutamide alone missed the trial response goal.",
    summary: "Only two of seven partial responses met the confirmation rule. The confirmed response rate was 4.3%.",
    whatItMeans: "Ask how confirmed responses differ from temporary changes on scans.", caveats: ["There was no comparison group. Many participants had previous treatment."],
  }),
  // These meeting abstracts resolve at Crossref but have no matching PubMed record.
  paper({
    id: eortc, name: "LBA36 A randomised phase II study of androgen deprivation therapy versus chemotherapy in recurrent or metastatic androgen receptor expressing salivary gland cancers",
    doi: "10.1016/j.annonc.2024.08.2275", year: 2024, journal: "Annals of Oncology", authors: "Licitra LFL, Locati LD, Digue L, et al.",
    paperType: "rct", trials: ["eortc-1206"], drugs: eortcDrugs, cancers: [duct],
    tldr: "The trial did not establish an advantage for androgen deprivation over chemotherapy.",
    summary: "In the randomised cohort, median time without progression was 4.0 months on androgen deprivation and 6.5 months with chemotherapy. The comparison did not establish equivalence either.",
    whatItMeans: "This study used triptorelin with bicalutamide.", caveats: ["Conference report. Only the group without previous chemotherapy was randomised."],
  }),
  paper({
    id: li, name: "Ado-trastuzumab emtansine in patients with HER2 amplified salivary gland cancers (SGCs): Results from a phase II basket trial",
    doi: "10.1200/JCO.2019.37.15_suppl.6001", year: 2019, journal: "Journal of Clinical Oncology", authors: "Li BT, Shen R, Offin M, et al.",
    paperType: "nonrandomized-trial", trials: ["sgc-tdm1-basket"], drugs: ["trastuzumab-emtansine"], participants: 10,
    tldr: "The salivary group in a basket trial showed responses to trastuzumab emtansine.",
    summary: "Nine of ten people with HER2 amplification responded. The researchers allowed either anatomical or metabolic response criteria.",
    whatItMeans: "Ask whether testing confirmed extra copies of the gene.", caveats: ["Small conference cohort without a control group."],
  }),
  paper({
    id: dxd, name: "Trastuzumab deruxtecan in patients with human epidermal growth factor receptor 2-expressing salivary gland carcinoma: a pooled analysis of two phase I studies",
    pmid: "38231777", doi: "10.1093/jjco/hyad181", year: 2024, journal: "Japanese Journal of Clinical Oncology",
    authors: "Takahashi S, Bando H, Kinoshita I, et al.", paperType: "nonrandomized-trial", studyRole: "pooled-analysis",
    trials: ["sgc-dxd-fih", "sgc-dxd-ddi"], drugs: ["trastuzumab-deruxtecan"], participants: 17,
    tldr: "The pooled salivary group had responses and a risk of lung inflammation.",
    summary: "In 17 people the confirmed response rate was 58.8%. Five developed drug-related interstitial lung disease.",
    whatItMeans: "Discuss lung symptoms and monitoring before treatment.", caveats: ["No control group. Most had already received HER2 treatment."],
  }),
  paper({
    id: le, name: "Larotrectinib Treatment for Patients With TRK Fusion-Positive Salivary Gland Cancers",
    pmid: "35536733", doi: "10.1093/oncolo/oyac080", year: 2022, journal: "The Oncologist",
    authors: "Le X, Baik C, Bauman J, et al.", paperType: "nonrandomized-trial", studyRole: "pooled-analysis",
    trials: ["sgc-laro-phase-one", "navigate"], drugs: ["larotrectinib"], participants: 24,
    tldr: "Most people in this fusion-selected salivary group responded to larotrectinib.",
    summary: "Among 24 people with an ETV6-NTRK3 fusion across two trials, 92% had an objective response.",
    whatItMeans: "Ask which fusion the laboratory found.", caveats: ["There was no control group. Secretory carcinoma was the most common subtype."],
  }),
  paper({
    id: demetri, name: "Updated Integrated Analysis of the Efficacy and Safety of Entrectinib in Patients With NTRK Fusion-Positive Solid Tumors",
    pmid: "35144967", doi: "10.1158/1078-0432.CCR-21-3597", year: 2022, journal: "Clinical Cancer Research",
    authors: "Demetri GD, De Braud F, Drilon A, et al.", paperType: "nonrandomized-trial", studyRole: "pooled-analysis",
    trials: ["startrk-1", "nct02568267"], drugs: ["entrectinib"], participants: 121,
    tldr: "Independent review confirmed responses to entrectinib in salivary secretory carcinoma.",
    summary: "The updated analysis combined ALKA-372-001 and both adult STARTRK studies. Table 3 reports responses in 20 of 24 people with salivary secretory carcinoma.",
    whatItMeans: "The salivary estimate applies to people with a confirmed fusion.", caveats: ["No control group. The efficacy analysis excluded previous TRK inhibitor treatment."],
  }),
  paper({
    id: ho, name: "A phase II study of axitinib (AG-013736) in patients with incurable adenoid cystic carcinoma",
    pmid: "27566443", doi: "10.1093/annonc/mdw287", year: 2016, journal: "Annals of Oncology",
    authors: "Ho AL, Dunn L, Sherman EJ, et al.", paperType: "nonrandomized-trial", studyRole: "primary-report",
    trials: ["sgc-axitinib"], drugs: ["axitinib"], cancers: [acc], participants: 33,
    tldr: "Few people had a confirmed partial response on axitinib.",
    summary: "Three of 33 people had a confirmed partial response. The study missed its main goal. High blood pressure, mouth pain and fatigue could be severe.",
    whatItMeans: "A small change on scans may fall short of a response.", caveats: ["Any primary site was eligible. There was no control group."],
  }),
  paper({
    id: kang, name: "Randomized Phase II Study of Axitinib versus Observation in Patients with Recurred or Metastatic Adenoid Cystic Carcinoma",
    pmid: "34315722", doi: "10.1158/1078-0432.CCR-21-1061", year: 2021, journal: "Clinical Cancer Research",
    authors: "Kang EJ, Ahn MJ, Ock CY, et al.", paperType: "rct", studyRole: "primary-report",
    trials: ["sgc-axitinib-observation"], drugs: ["axitinib"], cancers: [acc], participants: 60,
    tldr: "More people were free of progression at six months on axitinib than with observation.",
    summary: "After progression within nine months, 60 people entered the randomised comparison. At six months, 73% on axitinib and 23% under observation were free of progression.",
    whatItMeans: "Ask how quickly the cancer is changing.", caveats: ["Participants could switch to axitinib at progression. Stable disease at entry was excluded."],
  }),
];

function trial(id: string, name: string, nct: string, sponsor: string, enrolled: number | undefined, drugs: string[], report: string | undefined,
  setting: string, summary: string, status: "active" | "completed" = "completed", phase: TrialInput["phase"] = "2"): TrialInput {
  return { id, name, nct, sponsor, enrolled, drugs, setting, summary, status, phase, kind: "trial", asOf,
    tldr: name + " studied " + setting + ".", cancers: [cancerId], keyPapers: report ? [report] : [],
    links: [{ label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/" + nct }] };
}

// Basket enrolment is for the whole protocol. The salivary denominators belong to the papers.
const trials = [
  trial("rtog-1008", "RTOG 1008", "NCT01220583", "Radiation Therapy Oncology Group", 252, ["cisplatin"], undefined,
    "high-risk salivary cancer after surgery", "The trial compares radiation with or without cisplatin. It is active, closed to recruitment and has no results posted on ClinicalTrials.gov.", "active"),
  // The registry total differs from the abstract. Keep the randomised cohort separate from crossover.
  trial("eortc-1206", "EORTC 1206", "NCT01969578", "European Organisation for Research and Treatment of Cancer", undefined, eortcDrugs, eortc,
    "androgen receptor-positive salivary cancer", "Only the group without previous chemotherapy was randomised between chemotherapy and triptorelin with bicalutamide. The registry and conference report differ on enrolment."),
  trial("alliance-a091404", "Alliance A091404", "NCT02749903", "Alliance for Clinical Trials in Oncology", 46, ["enzalutamide"], alliance,
    "androgen receptor-positive salivary cancer", "This single-arm study of enzalutamide is closed to recruitment.", "active"),
  trial("sgc-tdm1-basket", "Trastuzumab emtansine basket study", "NCT02675829", msk, 131, ["trastuzumab-emtansine"], li,
    "cancers with HER2 amplification or mutation", "The salivary report describes a small group with gene amplification."),
  trial("sgc-dxd-fih", "First human study of DS-8201a", "NCT02564900", "Daiichi Sankyo", 292, ["trastuzumab-deruxtecan"], dxd,
    "advanced solid tumours", "Some participants contributed to the pooled salivary analysis.", "completed", "1"),
  trial("sgc-dxd-ddi", "DS-8201a interaction study", "NCT03383692", "Daiichi Sankyo", 40, ["trastuzumab-deruxtecan"], dxd,
    "drug interactions in advanced solid tumours", "This study also contributed to the pooled salivary analysis.", "completed", "1"),
  trial("sgc-laro-phase-one", "Adult larotrectinib dose study", "NCT02122913", "Bayer", 75, ["larotrectinib"], le,
    "larotrectinib in adults with solid tumours", "Researchers combined salivary cases from this study and NAVIGATE.", "completed", "1"),
  trial("startrk-1", "STARTRK-1", "NCT02097810", "Hoffmann-La Roche", 84, ["entrectinib"], demetri,
    "entrectinib for advanced cancer", "The integrated analysis combined this study with two others.", "completed", "1"),
  trial("sgc-lenvatinib", "Lenvatinib in progressive adenoid cystic carcinoma", "NCT02780310", msk, 33, ["lenvatinib"], len,
    "recurrent or metastatic adenoid cystic carcinoma", "This single-arm study is closed to recruitment. The response analysis included 32 participants.", "active"),
  trial("sgc-axitinib", "Axitinib in incurable adenoid cystic carcinoma", "NCT01558661", msk, 33, ["axitinib"], ho,
    "progressive or symptomatic adenoid cystic carcinoma", "This study assessed tumour response without a control group."),
  trial("sgc-axitinib-observation", "Axitinib versus observation", "NCT02859012", "Seoul National University Hospital", 60, ["axitinib"], kang,
    "recently progressing adenoid cystic carcinoma", "The randomised study allowed participants under observation to switch to axitinib at progression."),
];

const spike: Spike = {
  cancerId, entities: [...papers, ...trials],
  patch: {
    keyPapers: [len, "paper-fushimi-androgen-deprivation-salivary-duct-ann-oncol-2018",
      "paper-takahashi-trastuzumab-docetaxel-salivary-duct-jco-2019", "paper-van-herpen-esmo-open", ...papers.map(p => p.id)],
    trials: [...trials.map(t => t.id), "navigate", "nct02568267"],
  },
};
export default spike;
