import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

// Testicular germ cell tumour papers and trials for src/data/reasoning/testicular-gct. PubMed abstracts and registry
// records read on 2026-12-12. Only records the corpus did not already hold are added; the MRC TE19 first report, the
// GETUG 13 first report and trial record, the IGCCCG Update non-seminoma paper and TIGER were already held.
const asOf = "2026-12-12";
const BOTH = ["testicular", "seminoma", "non-seminoma"];
const SEM = ["testicular", "seminoma"];
const NS = ["testicular", "non-seminoma"];
const BEP = ["bleomycin", "etoposide", "cisplatin"];
const TIP = ["paclitaxel", "ifosfamide", "cisplatin"];
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });
const doiLink = (label: string, doi: string) => ({ label, url: `https://doi.org/${doi}` });

function paper({ nct, ...p }: Omit<PaperInput, "kind" | "asOf" | "links"> & {
  pmid: string; doi: string; nct?: string;
}): PaperInput {
  return {
    ...p, kind: "paper", asOf,
    links: [
      doiLink(p.journal, p.doi),
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
      ...(nct ? [ct(nct)] : []),
    ],
  };
}

const papers: PaperInput[] = [
  paper({
    id: "paper-mrc-te19-mature-results-seminoma-jco-2011", name: "MRC TE19/EORTC 30982: mature results of carboplatin against radiotherapy in stage I seminoma",
    pmid: "21282539", doi: "10.1200/JCO.2009.26.4655", journal: "Journal of Clinical Oncology", year: 2011, authors: "Oliver RT, Mead GM, Rustin GJ, et al.",
    paperType: "rct", studyRole: "updated-analysis", cancers: SEM, drugs: ["carboplatin"], trials: ["mrc-te19"],
    tldr: "With longer follow-up, one dose of carboplatin still prevented relapse about as well as radiotherapy.",
    summary: "Stage I testicular seminoma after orchidectomy: one dose of carboplatin or radiotherapy. At a median follow-up of 6.5 years, five-year relapse-free rates were 94.7% and 96.0% (hazard ratio 1.25). New germ cell tumours in the other testicle were seen in 2 people after carboplatin and 15 after radiotherapy.",
    whatItMeans: "Carboplatin is an alternative to radiotherapy for people who choose treatment over surveillance.",
    caveats: ["The report gives 1,447 as the number randomised beside arms of 573 and 904, which add to 1,477.", "Surveillance was not one of the arms."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-kollmannsberger-surveillance-stage-i-testicular-jco-2015", name: "Active surveillance for stage I testicular cancer: patterns of relapse",
    pmid: "25135991", doi: "10.1200/JCO.2014.56.2116", journal: "Journal of Clinical Oncology", year: 2015, authors: "Kollmannsberger C, Tandstad T, Bedard PL, et al.",
    paperType: "observational", studyRole: "pooled-analysis", cancers: BOTH,
    tldr: "In a large look back at people watched after surgery, some relapsed, mostly early, and very few died of the cancer.",
    summary: "Retrospective study of 2,483 people with stage I testicular cancer on active surveillance: 1,139 non-seminoma and 1,344 seminoma. Relapse occurred in 19% and 13%. Five-year disease-specific survival was 99.7%.",
    whatItMeans: "Watching after surgery, and treating only a relapse, gives excellent results.",
    caveats: ["Retrospective.", "No comparison with treatment straight after surgery."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-111-one-cycle-bep-stage-i-nsgct-eur-urol-2020", name: "111 study: one cycle of BEP for high-risk stage I non-seminoma",
    pmid: "31901440", doi: "10.1016/j.eururo.2019.11.022", journal: "European Urology", year: 2020, authors: "Cullen M, Huddart R, Joffe J, et al.",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: NS, drugs: BEP, trials: ["111-study"],
    tldr: "After a single cycle of chemotherapy, few people with high-risk stage I non-seminoma had the cancer return.",
    summary: "246 people with vascular invasion-positive stage I non-seminomatous germ cell tumours of the testis received one cycle of bleomycin, etoposide and cisplatin. The two-year malignant recurrence rate was 1.3%. Grade 3 to 4 febrile neutropenia occurred in 6.8%.",
    whatItMeans: "One cycle is an option for people with high-risk stage I disease who prefer treatment to surveillance.",
    caveats: ["No comparison group.", "Ten people with rising tumour markers at the start were excluded."],
  }),
  paper({
    id: "paper-sems-rplnd-seminoma-jco-2023", name: "SEMS: lymph node surgery as first treatment for seminoma with small retroperitoneal nodes",
    pmid: "36913642", doi: "10.1200/JCO.22.00624", journal: "Journal of Clinical Oncology", year: 2023, authors: "Daneshmand S, Cary C, Masterson T, et al.", nct: "NCT02537548",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: SEM, trials: ["sems-trial"],
    tldr: "Surgery alone kept most people with seminoma and small lymph nodes free of the cancer for two years.",
    summary: "55 people with testicular seminoma and isolated retroperitoneal nodes of 1 to 3 cm had lymph node dissection. Two-year recurrence-free survival was 81%. Those whose cancer returned were treated and were disease-free at last follow-up.",
    whatItMeans: "Surgery is an option that may spare chemotherapy or radiotherapy.",
    caveats: ["No comparison group.", "Done by certified surgeons at 12 sites."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-sakk-01-10-carboplatin-node-radiotherapy-seminoma-lancet-oncol-2022", name: "SAKK 01/10: carboplatin and involved-node radiotherapy for stage IIA and IIB seminoma",
    pmid: "36228644", doi: "10.1016/S1470-2045(22)00564-2", journal: "The Lancet Oncology", year: 2022, authors: "Papachristofilou A, Bedke J, Hayoz S, et al.", nct: "NCT01593241",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: SEM, drugs: ["carboplatin"], trials: ["sakk-01-10"],
    tldr: "A lighter combination of one dose of carboplatin and focused radiotherapy worked well, though it just missed the target the trial had set.",
    summary: "116 people with stage IIA or IIB testicular seminoma received one dose of carboplatin and radiotherapy to the involved nodes. Three-year progression-free survival was 93.7%. The target was 95%, so the primary endpoint was not met.",
    whatItMeans: "A possible alternative to standard treatment, which needs more research.",
    caveats: ["No comparison group.", "Primary endpoint not met."],
    journals: ["lancet-oncology"],
  }),
  paper({
    id: "paper-bep-three-versus-four-cycles-good-prognosis-jco-2001", name: "Three or four cycles of BEP for good-prognosis germ cell cancer",
    pmid: "11250991", doi: "10.1200/JCO.2001.19.6.1629", journal: "Journal of Clinical Oncology", year: 2001, authors: "de Wit R, Roberts JT, Wilkinson PM, et al.",
    paperType: "rct", studyRole: "primary-report", cancers: BOTH, drugs: BEP, trials: ["eortc-mrc-bep-three-versus-four"],
    tldr: "Three cycles of chemotherapy worked as well as four for good-outlook testicular cancer, with better quality of life.",
    summary: "812 people with good-prognosis germ cell cancer were assigned to three or four cycles of bleomycin, etoposide and cisplatin. Projected two-year progression-free survival was 90.4% and 89.4%.",
    whatItMeans: "Three cycles are enough for good-prognosis disease.",
    caveats: ["Equivalence was judged with 80% confidence limits."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-getug-t93bp-three-bep-four-ep-ann-oncol-2007", name: "GETUG T93BP: three cycles of BEP or four of EP for good-risk non-seminoma",
    pmid: "17351252", doi: "10.1093/annonc/mdm062", journal: "Annals of Oncology", year: 2007, authors: "Culine S, Kerbrat P, Kramar A, et al.",
    paperType: "rct", studyRole: "primary-report", cancers: NS, drugs: BEP, trials: ["getug-t93bp"],
    tldr: "Leaving out bleomycin and giving a fourth cycle gave similar results, though the trial was too small to compare survival well.",
    summary: "People with good-risk metastatic non-seminomatous germ cell tumours of the testis and other sites received three cycles of bleomycin, etoposide and cisplatin or four of etoposide and cisplatin. Four-year event-free survival was 91% and 86% (P = 0.135).",
    whatItMeans: "Four cycles without bleomycin are a choice when bleomycin is unsafe; the authors preferred three cycles with it.",
    caveats: ["Underpowered for survival.", "Non-seminoma only."],
    journals: ["annals-of-oncology"],
  }),
  paper({
    id: "paper-getug-13-long-term-update-jco-2024", name: "GETUG 13: long-term results of marker-guided chemotherapy",
    pmid: "39167741", doi: "10.1200/JCO.23.01960", journal: "Journal of Clinical Oncology", year: 2024, authors: "Fizazi K, Le Teuff G, Fléchon A, et al.", nct: "NCT00104676",
    paperType: "rct", studyRole: "updated-analysis", cancers: NS, drugs: ["bleomycin", "etoposide", "cisplatin", "paclitaxel", "oxaliplatin", "ifosfamide"], trials: ["getug-13"],
    tldr: "Years later, stronger chemotherapy still kept more people free of progression; a difference in survival could be chance.",
    summary: "Long-term report for poor-prognosis non-seminomatous germ cell tumours. With slowly falling markers, five-year progression-free survival was 58.9% with dose-dense chemotherapy (paclitaxel, bleomycin, etoposide, cisplatin and oxaliplatin, then cisplatin, ifosfamide and bleomycin) and 46.7% with BEP. Five-year overall survival was 70.9% and 61.3% (hazard ratio 0.74, 95% CI 0.46 to 1.20).",
    whatItMeans: "The delay in progression lasted, and side effects mostly settled.",
    caveats: ["The survival difference was not statistically significant."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-igcccg-update-seminoma-beyer-jco-2021", name: "IGCCCG Update Consortium: survival and prognosis in metastatic seminoma",
    pmid: "33729863", doi: "10.1200/JCO.20.03292", journal: "Journal of Clinical Oncology", year: 2021, authors: "Beyer J, Collette L, Sauvé N, et al.",
    paperType: "observational", studyRole: "pooled-analysis", cancers: SEM, drugs: ["etoposide", "cisplatin"],
    tldr: "People with metastatic seminoma now live longer than the older figures suggested.",
    summary: "2,451 people with metastatic testicular seminoma treated with cisplatin and etoposide-based chemotherapy. Five-year overall survival was 95% in the good-prognosis group and 88% in the intermediate group.",
    whatItMeans: "Modern benchmarks for metastatic seminoma, with a raised LDH as an extra warning sign.",
    caveats: ["Pooled trial and registry data from 1990 to 2013."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-tip-second-line-testicular-gct-jco-2005", name: "Paclitaxel, ifosfamide and cisplatin as second treatment for relapsed testicular germ cell tumours",
    pmid: "16170162", doi: "10.1200/JCO.2005.19.638", journal: "Journal of Clinical Oncology", year: 2005, authors: "Kondagunta GV, Bacik J, Donadio A, et al.",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: ["testicular"], drugs: TIP, trials: ["tip-second-line-gct"],
    tldr: "In selected people whose testicular cancer came back, this second chemotherapy often cleared it for good.",
    summary: "46 people with relapsed testicular germ cell tumours, a testis primary and an earlier complete response received paclitaxel, ifosfamide and cisplatin. 32 had a complete response, and two-year progression-free survival was 65%.",
    whatItMeans: "A strong second-line option for people with favourable features.",
    caveats: ["No comparison group.", "Selected for favourable features."],
    journals: ["jco"],
  }),
];

type Trial = Omit<TrialInput, "kind" | "asOf" | "links"> & { doi: string; journal: string };

function trial({ doi, journal, ...t }: Trial): TrialInput {
  return { ...t, kind: "trial", asOf, links: [...(t.nct ? [ct(t.nct)] : []), doiLink(journal, doi)] };
}

const trials: TrialInput[] = [
  trial({
    id: "mrc-te19", name: "MRC TE19 (EORTC 30982)", nct: "NCT00003014", phase: "3", status: "positive", design: "non-inferiority", yearReported: 2005,
    setting: "Stage I seminoma, a testicular germ cell tumour, after orchidectomy: one dose of carboplatin or radiotherapy",
    tldr: "One dose of carboplatin prevented relapse about as well as radiotherapy.",
    summary: "A randomised non-inferiority trial in stage I testicular seminoma. Relapse-free rates were similar, with fewer new tumours in the other testicle after carboplatin.",
    result: "Five-year relapse-free rate 94.7% with carboplatin and 96.0% with radiotherapy (hazard ratio 1.25).",
    drugs: ["carboplatin"], cancers: SEM,
    keyPapers: ["paper-mrc-te19-carboplatin-seminoma-oliver-lancet-2005", "paper-mrc-te19-mature-results-seminoma-jco-2011"],
    journal: "Lancet 2005", doi: "10.1016/S0140-6736(05)66984-X",
  }),
  trial({
    id: "111-study", name: "111 study", nct: "NCT01726374", phase: "3", status: "positive", yearReported: 2020,
    setting: "High-risk stage I non-seminoma, a testicular germ cell tumour with vascular invasion: one cycle of bleomycin, etoposide and cisplatin (BEP), single group",
    tldr: "One cycle of chemotherapy was followed by few recurrences.",
    summary: "A single-group study of 246 people in the United Kingdom with vascular invasion-positive stage I non-seminomatous testicular germ cell tumours.",
    result: "Two-year malignant recurrence 1.3% (95% CI 0.3 to 3.7%), with no comparison group.",
    drugs: BEP, cancers: NS, keyPapers: ["paper-111-one-cycle-bep-stage-i-nsgct-eur-urol-2020"],
    journal: "Eur Urol 2020", doi: "10.1016/j.eururo.2019.11.022",
  }),
  trial({
    id: "sems-trial", name: "SEMS (Surgery in Early Metastatic Seminoma)", nct: "NCT02537548", phase: "2", status: "completed", yearReported: 2023,
    setting: "Testicular seminoma, a germ cell tumour, with isolated retroperitoneal nodes of 1 to 3 cm: lymph node dissection as first treatment, single group",
    tldr: "Surgery alone kept most people free of the cancer for two years.",
    summary: "A single-group phase 2 study at 12 sites in the United States and Canada.",
    result: "Two-year recurrence-free survival 81%, with no comparison group.",
    cancers: SEM, keyPapers: ["paper-sems-rplnd-seminoma-jco-2023"],
    journal: "J Clin Oncol 2023", doi: "10.1200/JCO.22.00624",
  }),
  trial({
    id: "sakk-01-10", name: "SAKK 01/10", nct: "NCT01593241", phase: "2", status: "mixed", design: "de-escalation", yearReported: 2022,
    setting: "Stage IIA or IIB seminoma, a testicular germ cell tumour: one dose of carboplatin then involved-node radiotherapy, single group",
    tldr: "Lighter treatment worked well but narrowly missed the trial's target.",
    summary: "A single-group phase 2 study at Swiss and German centres. The target three-year progression-free survival was 95%.",
    result: "Three-year progression-free survival 93.7%; the primary endpoint was not met.",
    drugs: ["carboplatin"], cancers: SEM, keyPapers: ["paper-sakk-01-10-carboplatin-node-radiotherapy-seminoma-lancet-oncol-2022"],
    journal: "Lancet Oncol 2022", doi: "10.1016/S1470-2045(22)00564-2",
  }),
  trial({
    id: "eortc-mrc-bep-three-versus-four", name: "EORTC/MRC three versus four cycles of BEP", phase: "3", status: "positive", design: "equivalence", yearReported: 2001,
    setting: "Good-prognosis germ cell cancer, including testicular seminoma and non-seminoma: three or four cycles of bleomycin, etoposide and cisplatin",
    tldr: "Three cycles worked as well as four.",
    summary: "A randomised trial of 812 people with good-prognosis testicular or other germ cell cancer, which also compared five-day and three-day schedules.",
    result: "Projected two-year progression-free survival 90.4% with three cycles and 89.4% with four.",
    drugs: BEP, cancers: BOTH, keyPapers: ["paper-bep-three-versus-four-cycles-good-prognosis-jco-2001"],
    journal: "J Clin Oncol 2001", doi: "10.1200/JCO.2001.19.6.1629",
  }),
  trial({
    id: "getug-t93bp", name: "GETUG T93BP", phase: "3", status: "mixed", yearReported: 2007,
    setting: "Good-risk metastatic non-seminoma, a testicular germ cell tumour: three cycles of bleomycin, etoposide and cisplatin or four cycles of etoposide and cisplatin",
    tldr: "Both regimens gave similar response rates.",
    summary: "A randomised French trial. It was too small to compare survival reliably, and the authors preferred three cycles of BEP.",
    result: "Four-year event-free survival 91% with three cycles of BEP and 86% with four of EP (P = 0.135).",
    drugs: BEP, cancers: NS, keyPapers: ["paper-getug-t93bp-three-bep-four-ep-ann-oncol-2007"],
    journal: "Ann Oncol 2007", doi: "10.1093/annonc/mdm062",
  }),
  trial({
    id: "tip-second-line-gct", name: "Second-line TIP study in testicular germ cell tumours", phase: "2", status: "positive", yearReported: 2005,
    setting: "Relapsed testicular germ cell tumours after a complete response to first chemotherapy: paclitaxel, ifosfamide and cisplatin (TIP), single group",
    tldr: "TIP often cleared relapsed testicular cancer in selected people.",
    summary: "A single-group study of 46 people with a testis primary and a prior complete response.",
    result: "Complete response in 32 of 46; two-year progression-free survival 65%, with no comparison group.",
    drugs: TIP, cancers: ["testicular"], keyPapers: ["paper-tip-second-line-testicular-gct-jco-2005"],
    journal: "J Clin Oncol 2005", doi: "10.1200/JCO.2005.19.638",
  }),
];

const spike: Spike = {
  cancerId: "testicular", patch: {}, entities: [...papers, ...trials],
  supplements: [
    { id: "paper-mrc-te19-carboplatin-seminoma-oliver-lancet-2005", trials: ["mrc-te19"] },
    { id: "getug-13", keyPapers: ["paper-getug-13-long-term-update-jco-2024"] },
    { id: "seminoma", keyPapers: ["paper-kollmannsberger-surveillance-stage-i-testicular-jco-2015", "paper-igcccg-update-seminoma-beyer-jco-2021", "paper-mrc-te19-mature-results-seminoma-jco-2011"] },
    { id: "non-seminoma", keyPapers: ["paper-kollmannsberger-surveillance-stage-i-testicular-jco-2015", "paper-111-one-cycle-bep-stage-i-nsgct-eur-urol-2020"] },
  ],
};

export default spike;
