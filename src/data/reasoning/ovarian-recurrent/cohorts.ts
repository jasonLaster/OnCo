import type { Cohort } from "@/lib/reasoning/argument";

function cohort(id: string, description: string, extra: Partial<Cohort> = {}): Cohort {
  return { id: "ovrec-" + id, description, ...extra, ...(extra.containedIn ? { containedIn: "ovrec-" + extra.containedIn } : {}) };
}

export const cohorts: Cohort[] = [
  cohort("mirasol", "MIRASOL intention-to-treat population: platinum-resistant high-grade serous ovarian cancer with high folate receptor alpha expression, one to three prior lines", { trial: "mirasol", n: 453 }),
  cohort("mirasol-safety", "MIRASOL participants who received study treatment", { trial: "mirasol", containedIn: "mirasol" }),
  cohort("mirasol-prior-bev", "MIRASOL participants with previous exposure to bevacizumab, an exploratory subgroup", { trial: "mirasol", containedIn: "mirasol" }),
  cohort("soraya", "SORAYA single-arm cohort: platinum-resistant high-grade serous ovarian cancer with high folate receptor alpha expression, previous bevacizumab", { trial: "soraya", n: 106 }),
  cohort("aurelia", "AURELIA intention-to-treat population: platinum-resistant ovarian cancer, at most two prior regimens", { trial: "aurelia", n: 361 }),
  cohort("aurelia-bev", "AURELIA participants treated with bevacizumab", { trial: "aurelia", containedIn: "aurelia" }),
  cohort("rosella", "ROSELLA intention-to-treat population: platinum-resistant ovarian cancer after bevacizumab, one to three prior lines", { trial: "rosella", n: 381 }),
  cohort("rosella-safety", "ROSELLA participants who received relacorilant with nab-paclitaxel", { trial: "rosella", containedIn: "rosella" }),
  cohort("oceans", "OCEANS intention-to-treat population: platinum-sensitive recurrent ovarian cancer", { n: 484, envelope: {"ageMin": 18, "sources": [{"label": "ClinicalTrials.gov NCT00434642, inclusion criteria", "url": "https://clinicaltrials.gov/study/NCT00434642", "text": "Age ≥ 18 years", "checkedOn": "2026-12-17"}]} }),
  cohort("gog213-bev", "Bevacizumab objective of the Gynecologic Oncology Group trial 0213: platinum-sensitive recurrent ovarian cancer", { n: 674 }),
  cohort("gog213-bev-safety", "Participants of the bevacizumab objective who initiated treatment", { containedIn: "gog213-bev" }),
  cohort("gog213-surgery", "Surgical objective of the Gynecologic Oncology Group trial 0213: platinum-sensitive relapse with investigator-judged resectable disease", { n: 485 }),
  cohort("desktop3", "DESKTOP III intention-to-treat population: first platinum-sensitive relapse with a positive AGO score", { trial: "desktop-iii", n: 407 }),
  cohort("solo2", "SOLO2 intention-to-treat population: platinum-sensitive relapsed ovarian cancer with a BRCA1 or BRCA2 mutation", { trial: "nct01874353", n: 295 }),
  cohort("solo2-safety", "SOLO2 participants who received at least one dose", { trial: "nct01874353", containedIn: "solo2" }),
  cohort("ariel3", "ARIEL3 intention-to-treat population: platinum-sensitive high-grade ovarian carcinoma in response to platinum, no previous PARP inhibitor", { n: 564, envelope: {"ageMin": 18, "sources": [{"label": "ClinicalTrials.gov NCT01968213, minimum age field", "url": "https://clinicaltrials.gov/study/NCT01968213", "text": "18 Years", "checkedOn": "2026-12-17"}]} }),
  cohort("ariel3-brca", "ARIEL3 patients with a BRCA-mutant carcinoma", { containedIn: "ariel3-hrd" }),
  cohort("ariel3-hrd", "ARIEL3 patients with a homologous recombination deficient carcinoma, which includes the BRCA-mutant group", { containedIn: "ariel3" }),
  cohort("ariel3-safety", "ARIEL3 participants who received at least one dose", { containedIn: "ariel3" }),
  cohort("nova-gbrca", "NOVA germline BRCA mutation cohort", { n: 203 }),
  cohort("nova-nongbrca", "NOVA cohort without a germline BRCA mutation", { n: 350 }),
  cohort("oreo-brca", "OReO BRCA-mutated cohort: platinum-sensitive relapse after one prior PARP inhibitor", { n: 112, envelope: {"ecogMax": 1, "ageMin": 18, "sources": [{"label": "ClinicalTrials.gov NCT03106987, inclusion criteria", "url": "https://clinicaltrials.gov/study/NCT03106987", "text": "Female patients ≥18 years of age", "checkedOn": "2026-12-17"}, {"label": "ClinicalTrials.gov NCT03106987, inclusion criteria", "url": "https://clinicaltrials.gov/study/NCT03106987", "text": "Eastern Cooperative Oncology Group performance status 0-1", "checkedOn": "2026-12-17"}]} }),
  cohort("oreo-nonbrca", "OReO non-BRCA-mutated cohort: platinum-sensitive relapse after one prior PARP inhibitor", { n: 108, envelope: {"ecogMax": 1, "ageMin": 18, "sources": [{"label": "ClinicalTrials.gov NCT03106987, inclusion criteria", "url": "https://clinicaltrials.gov/study/NCT03106987", "text": "Female patients ≥18 years of age", "checkedOn": "2026-12-17"}, {"label": "ClinicalTrials.gov NCT03106987, inclusion criteria", "url": "https://clinicaltrials.gov/study/NCT03106987", "text": "Eastern Cooperative Oncology Group performance status 0-1", "checkedOn": "2026-12-17"}]} }),
  cohort("ariel4", "ARIEL4 intention-to-treat population: relapsed BRCA-mutated ovarian carcinoma, at least two prior chemotherapy regimens", { n: 349, envelope: {"ageMin": 18, "sources": [{"label": "ClinicalTrials.gov NCT02855944, inclusion criteria", "url": "https://clinicaltrials.gov/study/NCT02855944", "text": "Be 18 years of age at the time the informed consent form is signed", "checkedOn": "2026-12-17"}]} }),
  cohort("dpt02-ovarian", "DESTINY-PanTumor02 ovarian cancer cohort", { trial: "destiny-pantumor02", n: 40, containedIn: "dpt02-gyn" }),
  cohort("dpt02-ovarian-ihc3", "DESTINY-PanTumor02 ovarian patients with HER2 immunohistochemistry 3+ on central testing", { trial: "destiny-pantumor02", containedIn: "dpt02-ovarian" }),
  cohort("dpt02-gyn", "DESTINY-PanTumor02 endometrial, cervical and ovarian cohorts combined", { trial: "destiny-pantumor02", n: 120, containedIn: "dpt02-all" }),
  cohort("dpt02-all", "DESTINY-PanTumor02 treated patients across seven tumour cohorts", { trial: "destiny-pantumor02", n: 267 }),
];
