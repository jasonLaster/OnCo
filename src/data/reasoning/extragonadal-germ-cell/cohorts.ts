import type { Cohort } from "@/lib/reasoning/argument";

export const egct = (id: string) => "egct-" + id;

export const cohorts: Cohort[] = [
  { id: egct("international"), n: 635, description: "Extragonadal tumours treated at eleven centres in the shared Hartmann and Bokemeyer series" },
  { id: egct("mediastinal"), n: 287, containedIn: egct("international"), description: "Primary mediastinal non-seminoma in the international series" },
  { id: egct("nichols"), n: 304, description: "Men randomised to VIP or BEP for advanced disseminated germ cell tumours across primary sites" },
  { id: egct("surgery"), n: 255, description: "Patients undergoing surgery for primary mediastinal non-seminoma at Indiana University" },
  { id: egct("exposure"), n: 246, containedIn: egct("surgery"), description: "Patients in the two reported groups with and without bleomycin before surgery" },
  { id: egct("indiana"), n: 32, overlapsWith: [egct("surgery")], description: "Indiana patients with primary mediastinal non-seminoma receiving high-dose salvage treatment" },
];
