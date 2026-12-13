import type { Cohort } from "@/lib/reasoning/argument";

export const cup = (id: string) => "cup-" + id;

export const cohorts: Cohort[] = [
  { id: cup("enrolled"), trial: "cupisco", n: 636, description: "CUPISCO enrolment in the primary report" },
  { id: cup("randomised"), trial: "cupisco", n: 436, containedIn: cup("enrolled"),
    description: "CUPISCO participants randomised after disease control, shared by the primary and updated reports" },
  { id: cup("safety"), trial: "cupisco", n: 414, containedIn: cup("randomised"), description: "CUPISCO safety-evaluable population" },
  { id: cup("hayashi"), n: 130, description: "Hayashi trial participants randomly assigned with sufficient tissue" },
  { id: cup("efficacy"), n: 101, containedIn: cup("hayashi"), description: "Hayashi efficacy analysis with 50 and 51 people in the two groups" },
  { id: cup("fudan"), trial: "fudan-cup-001", n: 182, description: "Fudan CUP-001 intention-to-treat population" },
  { id: cup("huebner"), description: "People treated in the Huebner trial of two chemotherapy combinations" },
  { id: cup("dpt-ihc3"), trial: "destiny-pantumor02", n: 75, containedIn: "ovrec-dpt02-all",
    description: "Central HER2 IHC 3+ group across tumour types in DESTINY-PanTumor02" },
  { id: cup("nivocup"), n: 56, description: "All NivoCUP participants, including the exploratory untreated group" },
  { id: cup("pretreated"), n: 45, containedIn: cup("nivocup"), description: "NivoCUP principal population after systemic chemotherapy" },
];
