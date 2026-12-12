import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { ae, arms, discontinue, os, pfs, response, ttp } from "./bindings";
import { net } from "./cohorts";
import {
  cabinetExtrapancreatic, cabinetPancreatic, clarinet, compete, initialPancreaticPrrt, netter1, netter2, oclurandom,
  promid, radiant3, radiant4,
} from "./situations";

type Arm = keyof typeof arms;
type Line = NonNullable<ClaimInput["evidence"]>[number];

function line(id: string, inference: Line["inference"], applicability?: Record<string, string>, overlapNote?: string): Line {
  return { result: net(id), direction: "supports", inference, applicability, overlapNote };
}
const randomised = (id: string, applicability?: Record<string, string>) => line(id, "randomized-comparison", applicability);
const sameCurve = (id: string, applicability?: Record<string, string>) =>
  line(id, "randomized-comparison", applicability, "These absolute estimates come from the same patients as the hazard ratio.");
const imprecise = { imprecise: "The confidence interval includes no effect." };
const immatureOs = { ...imprecise, immature: "Overall survival was immature at the published data cutoff." };

function claim(id: string, kind: ClaimInput["kind"], arm: Arm, population: Situation, endpoint: Endpoint,
  statement: string, evidence: Line[]): ClaimInput {
  const { intervention, comparator } = arms[arm];
  return { id: net(id), kind, situation: population, intervention, comparator, outcome: { endpoint }, statement, evidence };
}

function effect(id: string, arm: Arm, population: Situation, endpoint: Endpoint, statement: string, evidence = [randomised(id)]) {
  return claim(id, "effect", arm, population, endpoint, statement, evidence);
}

function safety(id: string, arm: Arm, population: Situation, statement: string,
  endpoint: Endpoint = ae, inference: Line["inference"] = "rate-description") {
  return claim(id, "safety", arm, population, endpoint, statement, [line(id, inference)]);
}

export const checkedOn = "2026-12-11";

export function quote(label: string, url: string, text: string) {
  return { label, checkedOn, url, text };
}

const relatedSearch: NonNullable<ClaimInput["searches"]>[number] = {
  registry: "clinicaltrials.gov", on: checkedOn,
  query: "query.cond=neuroendocrine tumor&query.term=(DOTATATE OR Lutathera OR oxodotreotide) AND (everolimus OR cabozantinib)",
  url: "https://clinicaltrials.gov/api/v2/studies?countTotal=true&pageSize=100&query.cond=neuroendocrine+tumor&query.term=%28DOTATATE+OR+Lutathera+OR+oxodotreotide%29+AND+%28everolimus+OR+cabozantinib%29",
  found: 7,
  reading: "NET RETREAT tests repeat dotatate after prior radioligand therapy against investigator choice of everolimus, sunitinib or cabozantinib. The other records covered a different radioligand after prior therapy, combinations, a bronchial trial, transplant or observational treatment patterns.",
};

function registeredTrial(nct: string, reading: string): NonNullable<ClaimInput["searches"]>[number] {
  return { registry: "clinicaltrials.gov", on: checkedOn, query: "query.id=" + nct,
    url: "https://clinicaltrials.gov/api/v2/studies/" + nct, found: 1, reading };
}

const registryContext = [
  relatedSearch,
  registeredTrial("NCT03049189", "COMPETE compared lutetium-177 edotreotide with everolimus in progressive gastroenteropancreatic tumours."),
  registeredTrial("NCT04919226", "COMPOSE compares lutetium-177 edotreotide with a choice of capecitabine and temozolomide, everolimus or FOLFOX."),
  registeredTrial("NCT02230176", "OCLURANDOM allocated patients with pancreatic tumours to lutetium-177 dotatate or sunitinib. It was designed with an internal control and without a formal between-arm superiority test."),
  registeredTrial("NCT05773274", "NET RETREAT requires prior dotatate and assigns repeat dotatate versus investigator choice. It addresses retreatment and does not answer this question about the first course."),
];

function pancreaticAbsence(drug: "everolimus" | "cabozantinib"): ClaimInput {
  return {
    id: net("no-initial-dotatate-vs-" + drug), kind: "absence", situation: initialPancreaticPrrt,
    intervention: arms.dotatate.intervention, comparator: arms[drug].intervention,
    statement: `The registry search identified no dedicated randomised trial of initial lutetium dotatate versus ${drug} alone in progressive pancreatic neuroendocrine tumours.`,
    searches: registryContext,
  };
}

export const claims: ClaimInput[] = [
  {
    id: net("digestive-nec-platinum"), kind: "practice", intervention: ["carboplatin", "etoposide"],
    situation: { cancer: "extrapulmonary-nec", netSetting: ["metastatic-first-line"],
      netPrimary: ["pancreas", "midgut", "hindgut", "other-gastrointestinal"] },
    statement: "For metastatic poorly differentiated neuroendocrine carcinoma of the digestive system, ENETS recommends carboplatin and etoposide as first treatment. The trials of well-differentiated tumours address a different diagnosis.",
    evidence: [{ direction: "supports", inference: "guideline", quote: {
      label: "ENETS guidance for digestive neuroendocrine carcinoma (2023)", checkedOn: "2026-12-12",
      url: "https://pubmed.ncbi.nlm.nih.gov/36924180/",
      text: "Carboplatin in combination with etoposide is recommended as first-line treatment for metastatic disease.",
    } }],
  },
  {
    id: net("dotatate-nice"), kind: "practice", intervention: ["lutathera"],
    situation: compete,
    statement: "Under the commercial arrangement, NICE recommends lutetium dotatate for adults with progressive, unresectable or metastatic, receptor-positive, well-differentiated gastroenteropancreatic tumours of grade one or two.",
    evidence: [{ direction: "supports", inference: "guideline", quote: {
      label: "NICE TA539, recommendation 1.1 (29 August 2018)", checkedOn: "2026-12-12",
      url: "https://www.nice.org.uk/guidance/ta539/chapter/1-Recommendations",
      text: "Lutetium (177Lu) oxodotreotide is recommended, within its marketing authorisation, as an option for treating unresectable or metastatic, progressive, well-differentiated (grade 1 or grade 2), somatostatin receptor-positive gastroenteropancreatic neuroendocrine tumours (NETs) in adults. It is recommended only if the company provides it according to the commercial arrangement.",
    } }],
  },
  effect("clarinet-pfs", "clarinet", clarinet, pfs,
    "Lanreotide delayed progression or death compared with placebo in advanced nonfunctioning, receptor-positive enteropancreatic tumours.",
    [randomised("clarinet-pfs"), sameCurve("clarinet-landmark")]),
  safety("clarinet-diarrhoea", "clarinet", clarinet, "Treatment-related diarrhoea was more frequent with lanreotide."),
  effect("promid-ttp", "promid", promid, ttp,
    "Octreotide LAR delayed tumour progression versus placebo in treatment-naive metastatic midgut tumours.",
    [randomised("promid-ttp"), sameCurve("promid-median")]),
  effect("promid-os", "promid", promid, os, "Long-term follow-up did not demonstrate longer survival with initial octreotide LAR.",
    [randomised("promid-os", imprecise)]),
  effect("netter2-pfs", "netter", netter2, pfs,
    "First-line lutetium dotatate with octreotide LAR prolonged time without progression versus high-dose octreotide LAR in the pooled higher-grade, receptor-positive gastroenteropancreatic population.",
    [randomised("netter2-pfs"), sameCurve("netter2-median")]),
  safety("netter2-ae", "netter", netter2, "Adverse events were frequent in both treatment groups."),
  safety("netter2-high-grade", "netter", netter2, "Severe adverse events were more frequent with the radioligand combination."),
  effect("netter2-os", "netter", netter2, os, "Overall survival was immature at the primary progression-free survival analysis.",
    [randomised("netter2-os", { immature: "The quoted survival data precede the planned final analysis." })]),
  effect("netter1-pfs", "netter", netter1, pfs,
    "After progression on fixed-dose octreotide, lutetium dotatate with octreotide LAR delayed progression or death compared with high-dose octreotide alone.",
    [randomised("netter1-pfs"), sameCurve("netter1-landmark")]),
  effect("netter1-response", "netter", netter1, response,
    "Tumour responses were more frequent with radioligand therapy in the patients evaluable for response."),
  effect("netter1-os", "netter", netter1, os,
    "The prespecified final survival analysis did not establish longer overall survival with lutetium dotatate.",
    [randomised("netter1-os", imprecise)]),
  safety("netter1-lymphopenia", "netter", netter1, "Severe lymphopenia was reported in the radioligand group."),
  safety("netter1-mds", "netterSafety", netter1, "Myelodysplastic syndrome occurred after radioligand treatment during long-term follow-up.",
    ae, "single-arm"),
  effect("radiant3-pfs", "everolimus", radiant3, pfs,
    "Everolimus delayed progression or death relative to placebo in advanced progressive pancreatic tumours.",
    [randomised("radiant3-pfs"), sameCurve("radiant3-median")]),
  effect("radiant3-os", "everolimus", radiant3, os, "The final analysis did not establish longer overall survival with everolimus.",
    [randomised("radiant3-os", imprecise)]),
  safety("radiant3-stomatitis", "everolimus", radiant3, "Severe mouth sores were more frequent with everolimus."),
  safety("radiant3-pneumonitis", "everolimus", radiant3, "Severe treatment-related pneumonitis occurred with everolimus."),
  safety("radiant3-discontinuation", "everolimus", radiant3, "More patients stopped everolimus because of treatment-related adverse events.", discontinue),
  effect("radiant4-pfs", "everolimus", radiant4, pfs,
    "Everolimus improved progression-free survival versus placebo in a pooled population with nonfunctioning gastrointestinal or lung tumours.",
    [randomised("radiant4-pfs"), sameCurve("radiant4-median")]),
  effect("radiant4-os", "everolimus", radiant4, os, "The final survival analysis reported in product information found no statistically significant difference.", [{
    direction: "supports", inference: "randomized-comparison",
    quote: quote("Everolimus product information, final RADIANT-4 survival", "https://www.medicines.org.uk/emc/product/12240/smpc",
      "The final overall survival (OS) analysis did not show a statistically significant difference"),
  }]),
  safety("radiant4-stomatitis", "everolimus", radiant4, "Severe drug-related mouth sores were more frequent with everolimus."),
  effect("cabinet-ep-pfs", "cabozantinib", cabinetExtrapancreatic, pfs,
    "Cabozantinib delayed progression or death versus placebo in the previously treated extrapancreatic cohort.",
    [randomised("cabinet-ep-pfs"), sameCurve("cabinet-ep-median")]),
  effect("cabinet-ep-os", "cabozantinib", cabinetExtrapancreatic, os,
    "The published extrapancreatic analysis did not establish an overall survival advantage.",
    [randomised("cabinet-ep-os", immatureOs)]),
  safety("cabinet-ep-high-grade", "cabozantinib", cabinetExtrapancreatic, "Severe treatment-related adverse events were more frequent with cabozantinib in the extrapancreatic cohort."),
  safety("cabinet-ep-discontinue", "cabozantinib", cabinetExtrapancreatic, "More extrapancreatic patients stopped cabozantinib because of adverse events.", discontinue),
  effect("cabinet-p-pfs", "cabozantinib", cabinetPancreatic, pfs,
    "Cabozantinib delayed progression or death versus placebo in the previously treated pancreatic cohort.",
    [randomised("cabinet-p-pfs"), sameCurve("cabinet-p-median")]),
  effect("cabinet-p-os", "cabozantinib", cabinetPancreatic, os,
    "The published pancreatic analysis did not establish an overall survival advantage.",
    [randomised("cabinet-p-os", immatureOs)]),
  safety("cabinet-p-high-grade", "cabozantinib", cabinetPancreatic, "Severe treatment-related adverse events were more frequent with cabozantinib in the pancreatic cohort."),
  safety("cabinet-p-discontinue", "cabozantinib", cabinetPancreatic, "More pancreatic patients stopped cabozantinib because of adverse events.", discontinue),
  effect("sun-investigator-pfs", "sunitinib", radiant3, pfs, "Sunitinib delayed progression or death versus placebo in progressive pancreatic tumours.",
    [randomised("sun-investigator-pfs"), sameCurve("sun-central-pfs", { analysis: "This was a retrospective blinded review of the same trial scans." })]),
  effect("sun-os", "sunitinib", radiant3, os, "The final randomised analysis did not establish longer overall survival with sunitinib.",
    [randomised("sun-os", imprecise)]),
  effect("compete-pfs", "compete", compete, pfs,
    "Lutetium edotreotide prolonged progression-free survival compared with everolimus in the pooled progressive gastroenteropancreatic population.",
    [randomised("compete-pfs"), sameCurve("compete-median")]),
  safety("compete-high-grade", "compete", compete, "Severe treatment-related adverse events were less frequent with edotreotide in the reported safety populations."),
  claim("oclurandom-dotatate-pfs", "rate", "dotatate", oclurandom, pfs,
    "OCLURANDOM documented disease control after lutetium dotatate in pretreated, receptor-positive pancreatic tumours.",
    [line("oclurandom-dotatate-pfs", "rate-description")]),
  safety("oclurandom-dotatate-high-grade", "dotatate", oclurandom, "Severe adverse events occurred during the radioligand treatment phase.",
    ae, "single-arm"),
  pancreaticAbsence("everolimus"),
  pancreaticAbsence("cabozantinib"),
];
