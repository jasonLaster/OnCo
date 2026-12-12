import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-11";
const cancerId = "neuroendocrine";
const midgut = "small-intestinal-net";
const pancreatic = "pancreatic-net";
const lung = "lung-net";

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
    id: "paper-promid-long-term-os", name: "PROMID long-term survival after randomised octreotide LAR",
    pmid: "26731483", doi: "10.1159/000443612", nct: "NCT00171873", trials: ["promid"],
    journal: "Neuroendocrinology", year: 2016, authors: "Rinke A, Wittenberg M, Schade-Brittinger C, et al.",
    paperType: "rct", studyRole: "updated-analysis", cancers: [midgut], drugs: ["octreotide-lanreotide"],
    tldr: "Long-term follow-up found similar survival in the groups assigned to octreotide and placebo.",
    summary: "PROMID followed the original randomised cohort for survival. Most placebo recipients received octreotide when their disease progressed, so the survival comparison includes access to later treatment.",
    whatItMeans: "The follow-up helps separate the evidence for delaying tumour growth from the evidence for longer survival.",
    caveats: ["Crossover may have affected the survival comparison."],
  }),
  paper({
    id: "paper-netter-1-final-os", name: "NETTER-1 final overall survival and long-term safety",
    pmid: "34793718", doi: "10.1016/S1470-2045(21)00572-6", nct: "NCT01578239", trials: ["netter-1"],
    journal: "The Lancet Oncology", year: 2021, authors: "Strosberg JR, Caplin ME, Kunz PL, et al.",
    paperType: "rct", studyRole: "updated-analysis", cancers: [midgut], drugs: ["lutathera", "octreotide-lanreotide"],
    tldr: "The final analysis did not establish longer survival with lutetium dotatate in progressive midgut tumours.",
    summary: "The prespecified analysis compared survival after assignment to radioligand therapy plus octreotide or to high-dose octreotide. Long-term surveillance recorded myelodysplastic syndrome after radioligand treatment.",
    whatItMeans: "This report gives the final survival result and clarifies what was observed during long-term safety follow-up.",
    caveats: ["Adverse events of special interest during extended follow-up were collected in the radioligand arm."],
  }),
  paper({
    id: "paper-radiant-3-final-os", name: "RADIANT-3 final overall survival after randomised everolimus",
    pmid: "27621394", doi: "10.1200/JCO.2016.68.0702", nct: "NCT00510068", trials: ["radiant-3-4"],
    journal: "Journal of Clinical Oncology", year: 2016, authors: "Yao JC, Pavel M, Lombard-Bohas C, et al.",
    paperType: "rct", studyRole: "updated-analysis", cancers: [pancreatic], drugs: ["everolimus"],
    tldr: "The final survival comparison did not establish longer survival with everolimus.",
    summary: "This report followed patients with advanced, progressive pancreatic neuroendocrine tumours after randomisation. Most patients initially assigned to placebo eventually received everolimus.",
    whatItMeans: "The final survival result puts the earlier progression-free survival benefit in context.",
    caveats: ["Crossover limits what the randomised survival comparison can say about early treatment versus never receiving everolimus."],
  }),
  paper({
    id: "paper-sunitinib-pnet-final-os", name: "Sunitinib for pancreatic neuroendocrine tumours, updated progression and final survival",
    pmid: "27836885", doi: "10.1093/annonc/mdw561", nct: "NCT00428597", trials: ["nct00428597"],
    journal: "Annals of Oncology", year: 2017, authors: "Faivre S, Niccoli P, Castellano D, et al.",
    paperType: "rct", studyRole: "updated-analysis", cancers: [pancreatic], drugs: ["sunitinib"],
    tldr: "Blinded review confirmed the delay in progression with sunitinib. Final randomised survival remained uncertain.",
    summary: "The report re-read the original phase three trial scans under blinded central review and reported the final survival comparison. Many participants assigned to placebo later received sunitinib.",
    whatItMeans: "The updated report confirms the progression finding and replaces the early survival estimate.",
    caveats: ["The blinded review used the original trial population. Crossover complicates overall survival interpretation."],
  }),
  paper({
    id: "paper-compete-edotreotide-lancet-2026", name: "COMPETE, lutetium edotreotide versus everolimus",
    pmid: "42392118", doi: "10.1016/S0140-6736(26)00604-5", nct: "NCT03049189", trials: ["compete"],
    journal: "The Lancet", year: 2026, authors: "Walter T, Jann H, Ansquer C, et al.",
    paperType: "rct", studyRole: "primary-report", cancers: [cancerId, midgut, pancreatic], drugs: ["itm-11", "everolimus"],
    tldr: "Lutetium edotreotide prolonged progression-free survival compared with everolimus in progressive gastroenteropancreatic tumours.",
    summary: "The phase three trial compared edotreotide with everolimus in receptor-positive gastroenteropancreatic tumours. The primary analysis pooled pancreatic and other gastroenteropancreatic primary sites.",
    whatItMeans: "This is a direct comparison for edotreotide in the pooled trial population.",
    caveats: ["Edotreotide and dotatate are distinct radioligands. The result is specific to the product tested."],
  }),
  paper({
    id: "paper-oclurandom-dotatate-lancet-oncol-2026", name: "OCLURANDOM, lutetium dotatate in progressive pancreatic neuroendocrine tumours",
    pmid: "42225102", doi: "10.1016/S1470-2045(26)00108-7", nct: "NCT02230176", trials: ["nct02230176"],
    journal: "The Lancet Oncology", year: 2026, authors: "Baudin E, Durand A, Beron A, et al.",
    paperType: "rct", studyRole: "primary-report", cancers: [pancreatic], drugs: ["lutathera", "sunitinib"],
    tldr: "The dotatate arm showed disease control in pretreated, receptor-positive pancreatic tumours.",
    summary: "This randomised phase two study assessed antitumour activity with sunitinib as an internal control. The report identified late adverse events after radioligand treatment, including a treatment-related death from acute leukaemia.",
    whatItMeans: "The study provides radioligand activity and safety evidence for pretreated pancreatic tumours.",
    caveats: ["The trial used a non-comparative design and did not test formal superiority over sunitinib."],
  }),
];

const trials: TrialInput[] = [
  {
    kind: "trial", id: "nct01524783", nct: "NCT01524783", name: "RADIANT-4",
    phase: "3", status: "positive", sponsor: "Novartis Pharmaceuticals", asOf, yearReported: 2016, enrolled: 302,
    cancers: [cancerId, midgut, lung], drugs: ["everolimus"],
    setting: "Advanced progressive nonfunctioning gastrointestinal or lung neuroendocrine tumours",
    tldr: "Everolimus delayed progression or death compared with placebo.",
    summary: "This separate RADIANT trial studied gastrointestinal and lung primaries. Both arms received supportive care.",
    links: [registration("NCT01524783")], keyPapers: ["paper-radiant-4-everolimus-lancet-2016"],
  },
  {
    kind: "trial", id: "nct00428597", nct: "NCT00428597", name: "Sunitinib phase three pancreatic neuroendocrine tumour trial",
    phase: "3", status: "positive", sponsor: "Pfizer", asOf, yearReported: 2011, enrolled: 171,
    cancers: [cancerId, pancreatic], drugs: ["sunitinib"],
    setting: "Progressive advanced well-differentiated pancreatic neuroendocrine tumours",
    tldr: "Sunitinib delayed progression or death compared with placebo in this early-stopped trial.",
    summary: "The published trial and subsequent blinded scan review both found a progression-free survival benefit. The final randomised survival comparison remained uncertain.",
    links: [registration("NCT00428597")],
    keyPapers: ["paper-raymond-sunitinib-pnet-nejm-2011", "paper-sunitinib-pnet-final-os"],
  },
  {
    kind: "trial", id: "nct02230176", nct: "NCT02230176", name: "OCLURANDOM",
    phase: "2", status: "completed", sponsor: "Gustave Roussy, Cancer Campus, Grand Paris", asOf, yearReported: 2026, enrolled: 84,
    cancers: [cancerId, pancreatic], drugs: ["lutathera", "sunitinib"],
    setting: "Previously treated progressive metastatic receptor-positive pancreatic neuroendocrine tumours",
    tldr: "The dotatate arm showed antitumour activity in a trial that used sunitinib as an internal control.",
    summary: "The phase two trial randomised patients to lutetium dotatate or sunitinib and was designed to estimate activity without formal between-arm superiority testing.",
    links: [registration("NCT02230176")], keyPapers: ["paper-oclurandom-dotatate-lancet-oncol-2026"],
  },
];

const spike: Spike = {
  cancerId, patch: { trials: trials.map(trial => trial.id) }, entities: [...papers, ...trials],
  supplements: [
    { id: "promid", keyPapers: ["paper-promid-rinke-jco-2009", "paper-promid-long-term-os"] },
    { id: "clarinet", keyPapers: ["paper-clarinet-lanreotide-nejm-2014"] },
    { id: "netter-1", keyPapers: ["paper-netter-1-nejm-2017", "paper-netter-1-final-os"] },
    { id: "nct03972488", keyPapers: ["paper-netter-2-lancet-2024"] },
    { id: "radiant-3-4", keyPapers: ["paper-radiant-3-everolimus-pnet-yao-nejm-2011", "paper-radiant-3-final-os"] },
    { id: "cabinet", keyPapers: ["paper-cabinet-cabozantinib-nejm-2024"] },
    { id: "compete", keyPapers: ["paper-compete-edotreotide-lancet-2026"] },
    { id: "paper-radiant-3-everolimus-pnet-yao-nejm-2011", trials: ["radiant-3-4"] },
    { id: "paper-radiant-4-everolimus-lancet-2016", trials: ["nct01524783"] },
    { id: "paper-raymond-sunitinib-pnet-nejm-2011", trials: ["nct00428597"] },
  ],
};
export default spike;
