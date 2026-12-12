import type { Defeater } from "@/lib/reasoning/argument";
import { checkedOn } from "./claims";
import { ksId } from "./cohorts";

const pm = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
const quote = (label: string, pmid: string, text: string) => ({ quote: { label, url: pm(pmid), text, checkedOn } });
const registry = (nct: string, text: string) => ({ quote: { label: `ClinicalTrials.gov ${nct}, eligibility`, url: `https://clinicaltrials.gov/study/${nct}`, text, checkedOn } });
const result = (id: string) => ({ result: ksId(id) });

function limit(id: string, claim: string, basis: Defeater["basis"], statement: string,
  status: Defeater["status"] = "residual", kind: Defeater["kind"] = "undercutting"): Defeater {
  return { id: ksId(id), kind, status, target: { claim: ksId(claim) }, statement, basis };
}

const noControl = (claim: string, basis: Defeater["basis"]) => limit(claim + "-no-control", claim, basis,
  "There was no control group, so this cannot show how the drug compares with any other choice, or that it changes overall survival.", "open");

const surrogate = (claim: string, basis: Defeater["basis"], statement = "This measures the sarcoma, not overall survival, and the abstract reports no overall survival comparison.") =>
  limit(claim + "-surrogate", claim, basis, statement, "open", "undermining");

const pomDesign = quote("Pomalidomide trial treatment", "34862247",
  "Participants with KS with or without HIV were treated with pomalidomide 5 mg once daily for 21 days per 28-day cycle with aspirin 81 mg daily for thromboprophylaxis.");
const delyonDesign = quote("Pembrolizumab trial design", "35279271",
  "We did a multicentre, single-arm, proof-of-concept, phase 2 trial in adults aged 18 years or older with histologically proven classic or endemic Kaposi's sarcoma with progressive cutaneous extension requiring systemic treatment");
const zerDesign = quote("Nivolumab and ipilimumab trial enrolment", "35339649",
  "Eighteen male patients (median age 76.5 years) were enrolled between April 2018 and December 2020.");
const stalloneDesign = quote("Sirolimus series design", "15800227",
  "We stopped cyclosporine therapy in 15 kidney-transplant recipients who had biopsy-proven Kaposi's sarcoma and began sirolimus therapy.");
const oldEra = "Antiretroviral therapy when this trial ran was not today's, so how much the difference holds with modern HIV treatment is not shown.";

export const defeaters: Defeater[] = [
  noControl("pom-orr", pomDesign),
  noControl("pom-orr-hiv", pomDesign),
  noControl("pom-orr-hivneg", pomDesign),
  noControl("pom-pfs", pomDesign),
  noControl("pom-neutropenia", pomDesign),
  noControl("delyon-orr", delyonDesign),
  noControl("delyon-ae", delyonDesign),
  noControl("zer-orr", zerDesign),
  noControl("zer-pfs6", zerDesign),
  noControl("zer-ae", zerDesign),
  noControl("stallone-remission", stalloneDesign),

  surrogate("northfelt-orr", result("northfelt-orr")),
  surrogate("stewart-orr", result("stewart-orr")),
  surrogate("martin-response", result("martin-response")),
  surrogate("a5263-etop-pfs", result("a5263-etop-pfs")),
  surrogate("a5263-bv-pfs", result("a5263-bv-pfs")),
  surrogate("a5264-response", result("a5264-response")),
  surrogate("a5264-progression", result("a5264-progression")),
  surrogate("gill-orr", result("gill-os"), "Response is not overall survival; the trial's survival medians are reported separately and did not differ significantly."),
  surrogate("cianfrocca-orr", result("cianfrocca-os"), "Response is not overall survival; 2-year survival was similar on the two drugs."),
  surrogate("cianfrocca-pfs", result("cianfrocca-os"), "Progression is not overall survival; 2-year survival was similar on the two drugs."),
  surrogate("kaart-response", result("kaart-os"), "Response is not overall survival; the trial found no survival difference at 12 months."),

  limit("northfelt-era", "northfelt-orr", registry("NCT00002318",
    "Prophylaxis for PCP, cryptococcal, and herpes infections, and antiretroviral therapy (e.g., AZT, ddC, ddI) provided these doses have been stable for at least 1 month."), oldEra),
  limit("stewart-era", "stewart-orr", registry("NCT00002105",
    "Prophylaxis for PCP, cryptococcal, and herpes infections, and antiretroviral therapy (e.g., AZT, ddC, ddI) provided these doses have been stable for at least 1 month."), oldEra),
  limit("gill-similar-not-equivalent", "gill-os", result("gill-orr"),
    "A difference that is not significant does not show the two treatments are equivalent."),
  limit("cianfrocca-small", "cianfrocca-os", quote("Paclitaxel and liposomal doxorubicin trial size", "20564162",
    "The study included 73 analyzable patients enrolled between 1998 and 2002, including 36 in the paclitaxel arm and 37 in the PLD arm"),
    "A trial this small cannot show that the two drugs are equivalent."),
  limit("a5263-bv-open-label", "a5263-bv-pfs", quote("A5263 design", "32145827",
    "In this open-label, non-inferiority trial, we enrolled people with HIV and advanced stage AIDS-associated Kaposi sarcoma attending 11 AIDS Clinical Trials Group sites in Brazil, Kenya, Malawi, South Africa, Uganda, and Zimbabwe."),
    "Open-label, and run in six countries with limited resources."),
  limit("a5264-t1", "a5264-response", registry("NCT01352117", "Limited stage KS defined as stage T0 and some presentations of stage T1."),
    "The trial also took some people with stage T1 disease, so it is not a study of T0 alone."),
  limit("kaart-urgent-excluded", "kaart-response", quote("KAART enrolment", "22395672",
    "with HIV-KS, but no symptomatic visceral disease or fungating lesions requiring urgent chemotherapy, were randomized to HAART alone or HAART and chemotherapy (CXT)."),
    "People who needed chemotherapy urgently were not randomised, so this does not apply to them."),
  limit("martin-small", "martin-response", quote("Liposomal doxorubicin with HIV treatment, enrolment", "15280789",
    "Twenty-eight HIV patients either naive or failing highly active antiretroviral therapy (HAART)with moderate-advanced Kaposi's sarcoma (KS)were randomly chosen"),
    "The trial had 28 people."),
  limit("delyon-excluded", "delyon-orr", registry("NCT03469804", "Has a known history of organ transplantation or HIV (HIV 1/2 antibodies detected at selection)"),
    "People with HIV or a transplant could not join, so this says nothing about them."),
  limit("stallone-kidney-only", "stallone-remission", stalloneDesign,
    "Only kidney transplant recipients were studied; other organs, where losing the graft is more dangerous, were not."),
];
