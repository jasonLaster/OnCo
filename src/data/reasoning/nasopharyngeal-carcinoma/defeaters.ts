import type { Defeater } from "@/lib/reasoning/argument";
import { checkedOn } from "./claims-absence";
import { npcId } from "./cohorts";

const pm = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
const quote = (label: string, url: string, text: string) => ({ quote: { label, url, text, checkedOn } });
const result = (id: string) => ({ result: npcId(id) });

function limit(id: string, claim: string, basis: Defeater["basis"], statement: string,
  status: Defeater["status"] = "residual", kind: Defeater["kind"] = "undercutting"): Defeater {
  return { id: npcId(id), kind, status, target: { claim: npcId(claim) }, statement, basis };
}

const noControl = (claim: string) => limit(claim + "-no-control", claim,
  quote("POLARIS-02 design", pm("33492986"), "In this single-arm, multicenter phase II study"),
  "This was a single-arm study with no control group, so the figure cannot show how much of it is due to the drug.", "open");

export const defeaters: Defeater[] = [
  noControl("polaris-orr"),
  noControl("polaris-pfs"),
  noControl("polaris-os"),

  limit("int0099-era", "int0099-os-3y", quote("Intergroup 0099 radiotherapy", pm("9552031"),
    "Radiotherapy was administered in both arms: 1.8- to 2.0-Gy/d fractions Monday to Friday for 35 to 39 fractions for a total dose of 70 Gy."),
  "The report describes daily-fraction radiotherapy and does not mention intensity-modulated radiotherapy, which the later trials used."),
  limit("int0099-eligible-only", "int0099-pfs-3y", quote("Intergroup 0099 analysis set", pm("9552031"),
    "Of 193 patients registered, 147 (69 radiotherapy and 78 chemoradiotherapy) were eligible for primary analysis for survival and toxicity."),
  "The main analysis left out registered patients who were not eligible."),

  limit("gem2012-setting", "gem2012-os-hr", quote("GEM2012 registered site in Guangzhou", "https://clinicaltrials.gov/study/NCT01872962",
    "Sun Yat-sen University Cancer Center"),
  "The registry lists a site in Guangzhou, China. How well the results apply where this cancer is rare remains uncertain.", "open"),
  limit("gem2012-histology", "gem2012-os-hr", quote("GEM2012 exclusions", "https://clinicaltrials.gov/study/NCT01872962",
    "WHO Type keratinizing squamous cell carcinoma or basaloid squamous cell carcinoma."),
  "Keratinising and basaloid tumours were excluded, so the result does not describe them."),
  limit("gem2012-low-ebv", "gem2012-os-hr", quote("GEM2012 final analysis, EBV DNA", pm("35709465"),
    "patients with a low pretreatment cell-free Epstein-Barr virus DNA load (< 4,000 copies/mL) might not benefit from induction chemotherapy"),
  "The authors report that people with little Epstein-Barr virus DNA in the blood before treatment might not benefit."),

  limit("cont-survival", "cont-efs-hr", quote("CONTINUUM interpretation", pm("38824941"),
    "Longer follow-up is necessary to determine whether this regimen can be considered as the standard of care for patients with high-risk locoregionally advanced nasopharyngeal carcinoma."),
  "The published report gives no overall survival result and says longer follow-up is needed, so it has not shown that people live longer.", "open"),
  limit("cont-setting", "cont-efs-hr", quote("CONTINUUM setting", pm("38824941"),
    "This multicentre, open-label, parallel-group, randomised, controlled, phase 3 trial was conducted at nine hospitals in China."),
  "Every patient was treated in China, where this cancer is common and tied to Epstein-Barr virus. The result may not carry to places where it is rare or to other tumour types.", "open"),

  limit("dipper-survival", "dipper-efs-hr", quote("DIPPER secondary end points", pm("40079940"),
    "Secondary end points included distant metastasis-free survival, locoregional relapse-free survival, overall survival, safety, and health-related quality of life."),
  "Overall survival was a secondary end point and the report's summary gives no result for it, so it has not shown that people live longer.", "open"),
  limit("dipper-setting", "dipper-efs-hr", quote("DIPPER setting", pm("40079940"),
    "Randomized, open-label, multicenter, phase 3 clinical trial conducted from August 2018 to November 2021 at 11 centers in China"),
  "Every patient was treated in China, where this cancer is common. The result may not carry to places where it is rare.", "open"),

  limit("gem2011-setting", "gem2011-pfs-hr", quote("GEM20110714 setting", pm("27567279"),
    "patients with recurrent or metastatic nasopharyngeal carcinoma were recruited from 22 hospitals in China."),
  "Every patient was treated in China, so the result may not carry to places where this cancer is rare.", "open"),
  limit("gem2011-correction", "gem2011-pfs-hr", result("gem2011-pfs-hr"),
    "The journal published a correction to this report. Its text was not retrieved for this record, so check it before quoting a figure."),

  limit("jup-setting", "jup-os-hr", quote("JUPITER-02 setting", pm("38015220"),
    "conducted in NPC-endemic regions, including mainland China, Taiwan, and Singapore."),
  "All patients came from regions where this cancer is common, so the result may not carry to places where it is rare.", "open"),
  limit("cap-setting", "cap-os-hr", quote("CAPTAIN-1st setting", pm("41609753"),
    "The CAPTAIN-1st trial was a randomized, double-blind, phase 3 trial conducted at 28 hospitals in China."),
  "Every patient was treated in China, so the result may not carry to places where this cancer is rare.", "open"),
  limit("cap-age", "cap-os-hr", quote("CAPTAIN-1st baseline balance", pm("41609753"),
    "baseline characteristics were generally balanced between groups, except for age."),
  "The groups differed in age at the start."),
  limit("r309-setting", "r309-os-hr", quote("RATIONALE-309 setting", pm("41746630"),
    "The RATIONALE-309 trial was a double-blind, placebo-controlled phase 3 randomized clinical trial conducted in Asia from April 2019 to December 2023."),
  "The study took place in Asia. How well the results apply in other regions remains uncertain.", "open"),
  limit("r309-crossover", "r309-os-hr", quote("RATIONALE-309 crossover", pm("41746630"),
    "Participants in the placebo arm could cross over to tislelizumab monotherapy at disease progression."),
  "People on placebo could receive tislelizumab later, which can shrink the difference in survival."),
  limit("kn122-histology", "kn122-os-hr", quote("KEYNOTE-122 inclusion criteria", "https://clinicaltrials.gov/study/NCT02611960",
    "Histologically confirmed non-keratinizing differentiated NPC or undifferentiated NPC"),
  "Only people with non-keratinising differentiated or undifferentiated tumours were eligible. The result does not establish what happens in keratinising disease.", "open"),
  limit("kn122-open-label", "kn122-os-hr", quote("KEYNOTE-122 design", pm("36535566"),
    "KEYNOTE-122 was an open-label, randomized study conducted at 29 sites, globally."),
  "Patients and doctors knew which treatment was given."),
];
