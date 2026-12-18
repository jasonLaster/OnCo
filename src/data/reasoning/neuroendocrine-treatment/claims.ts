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
    "In CLARINET for advanced nonfunctioning, somatostatin receptor-positive enteropancreatic neuroendocrine tumours, lanreotide prolonged progression-free survival over placebo (median not reached versus 18.0 months; hazard ratio 0.47, 95% CI 0.30 to 0.73, P < 0.001; 24-month progression-free survival 65.1% versus 33.0%).",
    [randomised("clarinet-pfs"), sameCurve("clarinet-landmark")]),
  safety("clarinet-diarrhoea", "clarinet", clarinet, "In CLARINET, treatment-related diarrhoea occurred in 26% with lanreotide versus 9% with placebo."),
  effect("promid-ttp", "promid", promid, ttp,
    "In PROMID for treatment-naive metastatic midgut neuroendocrine tumours, octreotide LAR prolonged time to tumour progression over placebo (median 14.3 versus 6 months; hazard ratio 0.34, 95% CI 0.20 to 0.59, P = 0.000072).",
    [randomised("promid-ttp"), sameCurve("promid-median")]),
  effect("promid-os", "promid", promid, os, "In PROMID long-term follow-up for metastatic midgut neuroendocrine tumours, initial octreotide LAR did not establish longer overall survival over placebo (median 84.7 versus 83.7 months; hazard ratio 0.83, 95% CI 0.47 to 1.46, P = 0.51).",
    [randomised("promid-os", imprecise)]),
  effect("netter2-pfs", "netter", netter2, pfs,
    "In NETTER-2 for first-line higher-grade somatostatin receptor-positive gastroenteropancreatic neuroendocrine tumours, lutetium-177 dotatate plus octreotide LAR prolonged progression-free survival over high-dose octreotide LAR (median 22.8 versus 8.5 months; stratified hazard ratio 0.276, 95% CI 0.182 to 0.418, P < 0.0001).",
    [randomised("netter2-pfs"), sameCurve("netter2-median")]),
  safety("netter2-ae", "netter", netter2, "Adverse events were frequent in both treatment groups."),
  safety("netter2-high-grade", "netter", netter2, "In NETTER-2 for higher-grade gastroenteropancreatic neuroendocrine tumours, grade 3 or worse adverse events occurred in 35% (52 patients) with lutetium-177 dotatate plus octreotide LAR versus 27% (20 patients) with high-dose octreotide LAR."),
  effect("netter2-os", "netter", netter2, os, "In NETTER-2 for higher-grade gastroenteropancreatic neuroendocrine tumours, overall survival was immature at the primary progression-free survival analysis, with median overall survival not reached in either the lutetium dotatate plus octreotide LAR arm or the high-dose octreotide LAR arm.",
    [randomised("netter2-os", { immature: "The quoted survival data precede the planned final analysis." })]),
  effect("netter1-pfs", "netter", netter1, pfs,
    "In NETTER-1 for midgut neuroendocrine tumours progressing on fixed-dose octreotide, lutetium-177 dotatate plus octreotide LAR prolonged progression-free survival over high-dose octreotide LAR (median not reached versus 8.4 months; hazard ratio 0.21, 95% CI 0.13 to 0.33, P < 0.001; 20-month rate 65.2% versus 10.8%).",
    [randomised("netter1-pfs"), sameCurve("netter1-landmark")]),
  effect("netter1-response", "netter", netter1, response,
    "In NETTER-1 among evaluable patients with progressive midgut neuroendocrine tumours, objective response rate was 18% with lutetium-177 dotatate plus octreotide LAR versus 3% with high-dose octreotide LAR (P < 0.001)."),
  effect("netter1-os", "netter", netter1, os,
    "In the prespecified final overall survival analysis of NETTER-1 for progressive midgut neuroendocrine tumours, lutetium-177 dotatate plus octreotide LAR did not establish longer overall survival over high-dose octreotide LAR (median 48.0 versus 36.3 months; hazard ratio 0.84, 95% CI 0.60 to 1.17; two-sided P = 0.30).",
    [randomised("netter1-os", imprecise)]),
  safety("netter1-lymphopenia", "netter", netter1, "In NETTER-1, grade 3 or 4 lymphopenia occurred in 9% (10 patients) with lutetium-177 dotatate plus octreotide LAR versus 0% with high-dose octreotide LAR (P < 0.001)."),
  safety("netter1-mds", "netterSafety", netter1, "In NETTER-1 long-term follow-up, myelodysplastic syndrome occurred in 2% (2 of 111) of patients given lutetium-177 dotatate, including 1 treatment-related death at 33 months.",
    ae, "single-arm"),
  effect("radiant3-pfs", "everolimus", radiant3, pfs,
    "In RADIANT-3 for progressive advanced low- or intermediate-grade pancreatic neuroendocrine tumours, everolimus prolonged investigator-assessed progression-free survival over placebo (median 11.0 versus 4.6 months; hazard ratio 0.35, 95% CI 0.27 to 0.45, P < 0.001).",
    [randomised("radiant3-pfs"), sameCurve("radiant3-median")]),
  effect("radiant3-os", "everolimus", radiant3, os, "In the final overall survival analysis of RADIANT-3 for progressive pancreatic neuroendocrine tumours, everolimus did not establish longer survival over placebo (median 44.0 versus 37.7 months; hazard ratio 0.94, 95% CI 0.73 to 1.20, P = 0.30).",
    [randomised("radiant3-os", imprecise)]),
  safety("radiant3-stomatitis", "everolimus", radiant3, "In RADIANT-3, grade 3 or 4 stomatitis occurred in 7% (14 patients) with everolimus versus 0% with placebo."),
  safety("radiant3-pneumonitis", "everolimus", radiant3, "In RADIANT-3, grade 3 or 4 pneumonitis occurred in 2% (5 patients) with everolimus versus 0% with placebo."),
  safety("radiant3-discontinuation", "everolimus", radiant3, "In RADIANT-3, treatment-related adverse events led to discontinuation in 13% with everolimus versus 2% with placebo.", discontinue),
  effect("radiant4-pfs", "everolimus", radiant4, pfs,
    "In RADIANT-4 for advanced progressive nonfunctioning lung or gastrointestinal neuroendocrine tumours, everolimus prolonged central progression-free survival over placebo (median 11.0 versus 3.9 months; hazard ratio 0.48, 95% CI 0.35 to 0.67, P < 0.00001).",
    [randomised("radiant4-pfs"), sameCurve("radiant4-median")]),
  effect("radiant4-os", "everolimus", radiant4, os, "The final survival analysis reported in product information found no statistically significant difference.", [{
    direction: "supports", inference: "randomized-comparison",
    quote: quote("Everolimus product information, final RADIANT-4 survival", "https://www.medicines.org.uk/emc/product/12240/smpc",
      "The final overall survival (OS) analysis did not show a statistically significant difference"),
  }]),
  safety("radiant4-stomatitis", "everolimus", radiant4, "In RADIANT-4, grade 3 or 4 drug-related stomatitis occurred in 9% (18 of 202) with everolimus versus 0% (0 of 98) with placebo."),
  effect("cabinet-ep-pfs", "cabozantinib", cabinetExtrapancreatic, pfs,
    "In the CABINET extrapancreatic cohort (203 patients with previously treated advanced neuroendocrine tumours), cabozantinib prolonged progression-free survival over placebo (median 8.4 versus 3.9 months; stratified hazard ratio 0.38, 95% CI 0.25 to 0.59, P < 0.001).",
    [randomised("cabinet-ep-pfs"), sameCurve("cabinet-ep-median")]),
  effect("cabinet-ep-os", "cabozantinib", cabinetExtrapancreatic, os,
    "In the CABINET extrapancreatic cohort, immature overall survival did not establish an advantage for cabozantinib over placebo (median 21.9 versus 19.7 months; hazard ratio 0.86, 95% CI 0.56 to 1.31).",
    [randomised("cabinet-ep-os", immatureOs)]),
  safety("cabinet-ep-high-grade", "cabozantinib", cabinetExtrapancreatic, "In the CABINET extrapancreatic cohort, grade 3 or higher treatment-related adverse events occurred in 62% with cabozantinib versus 27% with placebo."),
  safety("cabinet-ep-discontinue", "cabozantinib", cabinetExtrapancreatic, "In the CABINET extrapancreatic cohort, adverse events led to discontinuation in 31% (34 patients) with cabozantinib versus 15% (9 patients) with placebo.", discontinue),
  effect("cabinet-p-pfs", "cabozantinib", cabinetPancreatic, pfs,
    "In the CABINET pancreatic cohort (95 patients with previously treated advanced pancreatic neuroendocrine tumours), cabozantinib prolonged progression-free survival over placebo (median 13.8 versus 4.4 months; stratified hazard ratio 0.23, 95% CI 0.12 to 0.42, P < 0.001).",
    [randomised("cabinet-p-pfs"), sameCurve("cabinet-p-median")]),
  effect("cabinet-p-os", "cabozantinib", cabinetPancreatic, os,
    "In the CABINET pancreatic cohort, immature overall survival did not establish an advantage for cabozantinib over placebo (median 40 versus 31.1 months; hazard ratio 0.95, 95% CI 0.45 to 2.00).",
    [randomised("cabinet-p-os", immatureOs)]),
  safety("cabinet-p-high-grade", "cabozantinib", cabinetPancreatic, "In the CABINET pancreatic cohort, grade 3 or 4 treatment-related adverse events occurred in 65% with cabozantinib versus 23% with placebo."),
  safety("cabinet-p-discontinue", "cabozantinib", cabinetPancreatic, "In the CABINET pancreatic cohort, adverse events led to discontinuation in 20% (10 patients) with cabozantinib versus 0% with placebo.", discontinue),
  effect("sun-investigator-pfs", "sunitinib", radiant3, pfs, "In the phase 3 trial by Raymond and colleagues in progressive pancreatic neuroendocrine tumours, sunitinib prolonged progression-free survival over placebo (investigator-assessed median 11.4 versus 5.5 months, hazard ratio 0.42, 95% CI 0.26 to 0.66, P < 0.001; blinded central review by Faivre and colleagues median 12.6 versus 5.8 months, hazard ratio 0.32, 95% CI 0.18 to 0.55, P = 0.000015).",
    [randomised("sun-investigator-pfs"), sameCurve("sun-central-pfs", { analysis: "This was a retrospective blinded review of the same trial scans." })]),
  effect("sun-os", "sunitinib", radiant3, os, "In the final 5-year survival update by Faivre and colleagues for progressive pancreatic neuroendocrine tumours (with 69% placebo crossover), sunitinib did not establish longer overall survival over placebo (median 38.6 versus 29.1 months; hazard ratio 0.73, 95% CI 0.50 to 1.06, P = 0.094).",
    [randomised("sun-os", imprecise)]),
  effect("compete-pfs", "compete", compete, pfs,
    "Lutetium edotreotide prolonged progression-free survival compared with everolimus in the pooled progressive gastroenteropancreatic population.",
    [randomised("compete-pfs"), sameCurve("compete-median")]),
  safety("compete-high-grade", "compete", compete, "Severe treatment-related adverse events were less frequent with edotreotide in the reported safety populations."),
  claim("oclurandom-dotatate-pfs", "rate", "dotatate", oclurandom, pfs,
    "In OCLURANDOM for progressive receptor-positive pancreatic neuroendocrine tumours, 12-month progression-free survival with lutetium-177 dotatate was 80.5% (33 of 41 patients, 90% CI 67.5 to 89.9).",
    [line("oclurandom-dotatate-pfs", "rate-description")]),
  safety("oclurandom-dotatate-high-grade", "dotatate", oclurandom, "In OCLURANDOM for progressive pancreatic neuroendocrine tumours, grade 3 or 4 adverse events occurred in 44% (18 of 41) of patients receiving lutetium-177 dotatate.",
    ae, "single-arm"),
  pancreaticAbsence("everolimus"),
  pancreaticAbsence("cabozantinib"),
];
