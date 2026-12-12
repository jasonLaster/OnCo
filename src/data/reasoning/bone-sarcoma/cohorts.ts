import type { Cohort } from "@/lib/reasoning/argument";

export const id = (key: string) => "bone-sarcoma-" + key;

function cohort(key: string, n: number, description: string, trial?: string, parent?: string): Cohort {
  return { id: id(key), n, description, trial, ...(parent && { containedIn: id(parent) }) };
}

export const cohorts: Cohort[] = [
  cohort("euramos", 2260, "Registered with resectable high-grade osteosarcoma", "euramos-1"),
  cohort("good", 716, "Randomised after a good histological response", "euramos-1", "euramos"),
  cohort("poor", 618, "Randomised after a poor histological response", "euramos-1", "euramos"),
  cohort("mtp", 662, "Resectable osteosarcoma without detectable metastases in the factorial comparison", "int-0133"),
  cohort("rego", 43, "Adults treated in the REGOBONE osteosarcoma cohort", "regobone"),
  cohort("rego-evaluable", 38, "Evaluable for efficacy after protocol exclusions", "regobone", "rego"),
  cohort("sarc024", 42, "SARC024 progressive metastatic osteosarcoma cohort"),
  cohort("cabo-osteo", 45, "Osteosarcoma cohort in CABONE", "cabone"),
  cohort("cabo-osteo-evaluable", 42, "Osteosarcoma assessable for efficacy", "cabone", "cabo-osteo"),
  cohort("cabo-ewing", 45, "Ewing sarcoma cohort in CABONE", "cabone"),
  cohort("cabo-ewing-evaluable", 39, "Ewing sarcoma assessable for efficacy", "cabone", "cabo-ewing"),
  cohort("int", 518, "Eligible patients with Ewing sarcoma or related bone tumours", "int-0091"),
  cohort("int-local", 398, "Without metastases at diagnosis", "int-0091", "int"),
  cohort("interval", 587, "Randomised with localised Ewing sarcoma", "aews0031"),
  cohort("interval-eligible", 568, "Eligible in the interval comparison", "aews0031", "interval"),
  cohort("euro", 640, "Randomised in EURO EWING 2012 across disease stages", "euro-ewing-2012"),
  cohort("vtc", 642, "Enrolled with nonmetastatic Ewing sarcoma", "aews1031"),
  { id: id("vtc-eligible"), containedIn: id("vtc"), trial: "aews1031", description: "Eligible patients receiving standard or experimental therapy" },
  cohort("high-risk", 240, "Randomised after induction for localised high-risk Ewing sarcoma"),
  cohort("pulmonary", 287, "Randomised with pulmonary or pleural metastases only in R2Pulm"),
];
