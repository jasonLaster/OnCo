import type { Cohort } from "@/lib/reasoning/argument";

export const id = (key: string) => "sts-" + key;
function cohort(key: string, trial: string, n: number, description: string, parent?: string): Cohort {
  return { id: id(key), trial, n, description, ...(parent ? { containedIn: id(parent) } : {}) };
}

export const cohorts: Cohort[] = [
  cohort("isg", "isg-sts-1001", 287, "Randomised high-risk limb or trunk wall sarcomas across five histologies"),
  cohort("isg-early", "isg-sts-1001", 286, "Early efficacy analysis excluding one standard-arm participant", "isg"),
  cohort("isg-treated", "isg-sts-1001", 239, "Participants in the initial safety analysis", "isg"),
  cohort("strass", "strass", 266, "Primary operable retroperitoneal sarcoma suitable for radiotherapy"),
  cohort("strass-treated", "strass", 255, "Participants starting assigned treatment", "strass"),
  { id: id("strexit"), n: 321, description: "Liposarcoma in pooled STRASS and matched off-trial STREXIT cohorts", overlapsWith: [id("strass")] },
  cohort("eortc", "eortc-62012", 455, "Advanced high-grade soft-tissue sarcoma in fit adults aged 18 to 60"),
  cohort("eortc-treated", "eortc-62012", 447, "Both safety groups in the intensified treatment comparison", "eortc"),
  cohort("lms", "lms-04", 150, "Chemotherapy-naive uterine or soft-tissue leiomyosarcoma"),
  cohort("geddis", "geddis", 257, "Randomised first-line sarcoma population"),
  cohort("geddis-treated", "geddis", 254, "Received at least one dose of assigned chemotherapy", "geddis"),
  cohort("announce", "announce", 509, "Anthracycline-naive advanced soft-tissue sarcoma"),
  cohort("announce-lms", "announce", 234, "Leiomyosarcoma co-primary population", "announce"),
  cohort("announce-treated", "announce", 506, "Treated safety population", "announce"),
  cohort("palette", "palette", 369, "Randomised after chemotherapy, excluding adipocytic sarcoma"),
  cohort("palette-treated", "palette", 363, "Safety population in the registry adverse event table", "palette"),
  cohort("trab", "sar-3007", 577, "Randomised population at the final survival analysis"),
  cohort("trab-early", "sar-3007", 518, "Final progression and interim survival analyses", "trab"),
  cohort("trab-treated", "sar-3007", 495, "Safety population at the first report", "trab-early"),
  cohort("eri", "eribulin-309", 452, "Liposarcoma or leiomyosarcoma after at least two regimens"),
  cohort("eri-treated", "eribulin-309", 450, "Participants who received study treatment", "eri"),
  cohort("eri-lipo", "eribulin-309", 143, "Randomised liposarcoma stratum", "eri"),
  cohort("eri-lms", "eribulin-309", 309, "Randomised leiomyosarcoma stratum", "eri"),
  cohort("eri-lms-treated", "eribulin-309", 308, "Leiomyosarcoma safety analysis", "eri-lms"),
  cohort("spear", "nct04044768", 52, "Infused first cohort, including myxoid round cell liposarcoma"),
  cohort("spear-synovial", "nct04044768", 44, "Infused patients with synovial sarcoma", "spear"),
];
