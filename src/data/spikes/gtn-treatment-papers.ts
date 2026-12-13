import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const cancerId = "gestational-trophoblastic";
const low = "low-risk-gtn";
const high = "high-risk-gtn";
const agents = ["methotrexate", "dactinomycin"];
const emaCo = ["etoposide", ...agents, "cyclophosphamide", "vincristine"];
const osborne = "paper-gog-174-methotrexate-vs-dactinomycin-low-risk-gtn-jco-2011";
const schink = "paper-schink-gog-275-gtn-2020";
const jiang = "paper-jiang-gtn-methotrexate-folinic-2025";
const pubmed = (pmid: string) => ({ label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid });

function paper(p: Omit<PaperInput, "kind" | "asOf" | "links"> & { pmid: string; doi: string }): PaperInput {
  return { ...p, kind: "paper", asOf, cancers: [cancerId, ...(p.cancers ?? [])],
    links: [pubmed(p.pmid), { label: p.journal, url: "https://doi.org/" + p.doi }] };
}

const papers = [
  // No matching Iranian trial in ClinicalTrials.gov. Keep the published comparison without assigning an NCT.
  paper({
    id: "paper-yarandi-pulse-gtn-2008", name: "Pulse methotrexate versus pulse actinomycin D in low-risk gestational trophoblastic neoplasia",
    pmid: "18632105", doi: "10.1016/j.ijgo.2008.05.013", year: 2008, journal: "International Journal of Gynecology & Obstetrics",
    authors: "Yarandi F, Eftekhar Z, Shojaei H, et al.", paperType: "rct", participants: 131, cancers: [low], drugs: agents,
    tldr: "More people reached remission with pulsed dactinomycin than with weekly methotrexate.",
    summary: "In this randomised study, complete remission occurred in 48.14% with weekly intramuscular methotrexate and 90% with intravenous dactinomycin every two weeks.",
    whatItMeans: "Check which methotrexate schedule your centre uses.", caveats: ["The trial did not test methotrexate with folinic acid."],
  }),
  paper({
    id: "paper-lawrie-first-line-gtn-2016", name: "First-line chemotherapy in low-risk gestational trophoblastic neoplasia",
    pmid: "27281496", doi: "10.1002/14651858.CD007102.pub4", year: 2016, journal: "Cochrane Database of Systematic Reviews",
    authors: "Lawrie TA, Alazzam M, Tidy J, et al.", paperType: "meta-analysis", cancers: [low], drugs: agents,
    tldr: "First treatment was more likely to fail with methotrexate in the pooled trials.",
    summary: "The review included seven randomised trials. Six contributed data on treatment failure in 577 participants. The risk ratio was 3.55 for methotrexate compared with dactinomycin.",
    whatItMeans: "The schedule matters when comparing results.", caveats: ["Schedules varied. Estimates of serious side effects were uncertain."],
  }),
  paper({
    id: schink, name: "NRG/GOG 275 multi-day methotrexate and pulsed actinomycin D for low-risk GTN",
    pmid: "32460997", doi: "10.1016/j.ygyno.2020.05.013", year: 2020, journal: "Gynecologic Oncology",
    authors: "Schink JC, Filiaci V, Huang HQ, et al.", paperType: "rct", studyRole: "primary-report", participants: 57,
    trials: ["gog-0275"], cancers: [low], drugs: [...agents, "leucovorin"],
    tldr: "The trial closed too early to settle the comparison.",
    summary: "Complete responses occurred in 23 of 26 people on multi-day methotrexate and 22 of 28 on pulsed dactinomycin. Mouth sores and eye pain were more frequent on methotrexate.",
    whatItMeans: "Ask about visits and side effects as well as remission.", caveats: ["Centres could choose a five-day or eight-day methotrexate schedule. Recruitment was low."],
  }),
  paper({
    id: jiang, name: "Biweekly actinomycin D versus eight-day methotrexate with folinic acid in low-risk GTN",
    pmid: "40543844", doi: "10.1016/j.annonc.2025.06.006", year: 2025, journal: "Annals of Oncology",
    authors: "Jiang F, Guan CL, Jiao LZ, et al.", paperType: "rct", studyRole: "primary-report", participants: 228,
    trials: ["pumch-gtn"], cancers: [low], drugs: [...agents, "leucovorin"],
    tldr: "More people reached remission on the first drug with pulsed dactinomycin.",
    summary: "Across eight centres in China, single-agent remission was 72.8% with dactinomycin and 54.4% with methotrexate and folinic acid. Nausea, vomiting and hair loss were more frequent with dactinomycin.",
    whatItMeans: "The difference concerns remission before any change in treatment.", caveats: ["Only scores of 0 to 4 were included."],
  }),
  paper({
    id: "paper-braga-gtn-resistance-2021", name: "Predictors of single-agent resistance in GTN with FIGO scores of 5 or 6",
    pmid: "34181884", doi: "10.1016/S1470-2045(21)00262-X", year: 2021, journal: "The Lancet Oncology",
    authors: "Braga A, Paiva G, Ghorani E, et al.", paperType: "observational", cancers: [low], drugs: agents,
    tldr: "Disease spread, choriocarcinoma and higher starting hCG were associated with resistance.",
    summary: "In records from three centres, 141 of 351 patients developed resistance to single agents and needed combination treatment.",
    whatItMeans: "The same score can lead to different treatment discussions.", caveats: ["The study excluded people who started with combination therapy."],
  }),
  paper({
    id: "paper-branco-silva-primary-mtx-resistance-2026", name: "Dactinomycin or EMA-CO after primary methotrexate resistance in low-risk GTN",
    pmid: "42618370", doi: "10.1016/j.ijgc.2026.104904", year: 2026, journal: "International Journal of Gynecological Cancer",
    authors: "Branco-Silva M, Charfare F, Ghorani E, et al.", paperType: "observational", participants: 30, cancers: [low], drugs: emaCo,
    tldr: "Sustained remission was more frequent in the group given combination treatment.",
    summary: "In a Charing Cross review, hCG stayed normal for a year after second-line therapy alone in 2 of 7 people given dactinomycin and 21 of 23 given EMA-CO.",
    whatItMeans: "Ask whether hCG ever responded to methotrexate.", caveats: ["The groups had different starting hCG levels. These data concern resistance from the start."],
  }),
  paper({
    id: "paper-alifrangis-gtn-induction-2013", name: "Selective low-dose etoposide and cisplatin before EMA-CO for high-risk GTN",
    pmid: "23233709", doi: "10.1200/JCO.2012.43.1817", year: 2013, journal: "Journal of Clinical Oncology",
    authors: "Alifrangis C, Agarwal R, Short D, et al.", paperType: "observational", cancers: [high], drugs: [...emaCo, "cisplatin"],
    tldr: "Early deaths were less frequent during the period when the centre offered induction to selected patients.",
    summary: "At Charing Cross, 33 of 140 high-risk patients received induction. Early deaths occurred in 0.7% of the entire later high-risk group and 7.2% of the earlier group.",
    whatItMeans: "A specialist may discuss starting gently when there is extensive disease.", caveats: ["This historical comparison cannot separate induction from changes in diagnosis or other care."],
  }),
  paper({
    id: "paper-mao-ep-ema-gtn-2007", name: "EP-EMA for relapsed or refractory gestational trophoblastic neoplasia after EMA-CO",
    pmid: "17481633", doi: "10.1016/j.ijgo.2007.03.037", year: 2007, journal: "International Journal of Gynecology & Obstetrics",
    authors: "Mao Y, Wan X, Lv W, Xie X.", paperType: "observational", participants: 18, cancers: [high], drugs: ["etoposide", "cisplatin", ...agents],
    tldr: "Some people reached remission with EP-EMA after EMA-CO.",
    summary: "In a retrospective series 12 of 18 patients reached complete remission. Bone marrow suppression and liver toxicity limited the planned treatment.",
    whatItMeans: "Discuss monitoring of blood counts and liver function.", caveats: ["The small series combined relapse and resistance and had no control group."],
  }),
  paper({
    id: "paper-ghorani-pembrolizumab-gtn-2026", name: "An international study of pembrolizumab for drug-resistant gestational trophoblastic neoplasia",
    pmid: "42937425", doi: "10.1056/EVIDoa2600044", year: 2026, journal: "NEJM Evidence",
    authors: "Ghorani E, Hayes EJ, Maher GJ, et al.", paperType: "observational", participants: 76, cancers: [high], drugs: ["pembrolizumab"],
    tldr: "Some people with measurable resistant disease had a complete response to pembrolizumab.",
    summary: "This international review of records found complete responses in 43 of 60 people with measurable disease. Another 16 received pembrolizumab as additional treatment after remission.",
    whatItMeans: "Ask whether the measurable disease group resembles your situation.", caveats: ["Centres submitted selected cases. There was no control group."],
  }),
];

function trial(id: string, name: string, nct: string, sponsor: string, enrolled: number, report: string, pmid: string, summary: string): TrialInput {
  const china = id === "pumch-gtn";
  return {
    id, name, kind: "trial", nct, sponsor, enrolled, asOf, phase: china ? "not-applicable" : "3",
    status: china ? "active" : "completed", setting: "First treatment of low-risk gestational trophoblastic neoplasia",
    cancers: [cancerId, low], drugs: id === "gog-0174" ? agents : [...agents, "leucovorin"],
    tldr: name + " compared methotrexate and pulsed dactinomycin.", summary, keyPapers: [report],
    links: [{ label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/" + nct }, pubmed(pmid)],
  };
}
const trials = [
  trial("gog-0174", "GOG-0174", "NCT00003702", "Gynecologic Oncology Group", 240, osborne, "21263100",
    "Among 216 eligible people, more had a complete response with pulsed dactinomycin than with weekly intramuscular methotrexate."),
  trial("gog-0275", "NRG/GOG-0275", "NCT01535053", "GOG Foundation", 57, schink, "32460997",
    "Recruitment stopped early. The study could not establish whether multi-day methotrexate was as effective as pulsed dactinomycin."),
  trial("pumch-gtn", "Peking Union low-risk GTN trial", "NCT04562558", "xiang yang", 228, jiang, "40543844",
    "In people with scores of 0 to 4, single-agent remission was more frequent with dactinomycin than with eight-day methotrexate and folinic acid. Recruitment has closed."),
];

const spike: Spike = {
  cancerId, entities: [...papers, ...trials],
  patch: { keyPapers: [osborne, ...papers.map(p => p.id)], trials: ["trophimmun", ...trials.map(t => t.id)] },
};
export default spike;
