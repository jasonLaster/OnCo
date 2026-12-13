import type { Defeater } from "@/lib/reasoning/argument";
import { checkedOn, dinutuximabInfo, review } from "./claims";
import { nbl } from "./cohorts";

function limit(id: string, issue: string, statement: string, basis: Defeater["basis"] = { result: nbl(id) }): Defeater {
  return { id: nbl(id) + "-" + issue, target: { claim: nbl(id) }, status: "open",
    kind: issue === "no-control" ? "undermining" : "undercutting", basis, statement };
}

export const defeaters: Defeater[] = [
  limit("observation", "no-control", "Families chose observation. The study cannot compare it fairly with immediate surgery or extend it to larger or spreading masses."),
  limit("surgery", "no-control", "This survival estimate covers the whole low-risk cohort. Some children received chemotherapy, so it cannot isolate the effect of surgery."),
  limit("intermediate", "no-control", "Treatment duration depended on tumour features and response. The study cannot show whether a shorter course would work for every child."),
  limit("tandem", "selection", "Only some eligible children entered the randomised comparison. Transplant requires recovery from induction, enough stem cells and adequate organ function.",
    { quote: { label: "ANBL0532, consolidation criteria", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6714031/", checkedOn,
      text: "Eligibility for consolidation therapy included no disease progression; no uncontrolled infection; recovery from induction therapy toxicity; sufficient PBSC level (≥4×106 CD34+ cells/kg); and adequate kidney, cardiac, and liver function." } }),
  limit("tandem-os", "analysis", "The investigators analysed overall survival after the fact. The study cannot establish that the approaches are equivalent."),
  limit("antibody", "surrogate", "The event-free survival result alone cannot show how long children lived. The trial assessed overall survival separately.",
    { quote: { label: "ANBL0032, trial endpoints", url: "https://pubmed.ncbi.nlm.nih.gov/20879881/", checkedOn,
      text: "Event-free survival and overall survival were compared between the immunotherapy group and the standard-therapy group, on an intention-to-treat basis." } }),
  limit("antibody", "regimen", "The trial stopped randomisation early for benefit. Its regimen included interleukin-2. The trial cannot isolate the effect of dinutuximab alone."),
  limit("antibody", "selection", "The randomised comparison excluded children with biopsy-proven persistent disease after transplant.",
    { quote: { label: "ANBL0032, eligibility", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3086629/", checkedOn,
      text: "Patients with biopsy-proven residual disease after autologous stem-cell transplantation were eligible for enrollment but not for randomization and were nonrandomly assigned to receive immunotherapy." } }),
  limit("pain", "no-control", "This safety group included children who did not enter the randomised comparison. Pain rates may differ with today's regimen."),
  limit("dfmo", "surrogate", "The event-free survival estimate alone cannot show how long children lived. The separate overall survival comparison also relied on external controls."),
  limit("dfmo", "external", "Patients came from different studies. Matching cannot rule out differences in follow-up, treatment timing or who was well enough to start maintenance."),
  limit("dfmo", "selection", "The matched analysis also required no evidence of disease in the bone marrow at the end of immunotherapy. The US indication is broader.",
    { quote: { label: "FDA review, matched population", url: review, checkedOn,
      text: "The ECT efficacy population for the comparative analysis of Study 3(b) and ANBL0032 included patients from both studies who were less than 21 years of age with histologic confirmation of HRNB and who demonstrated at least a PR based on imaging, with no evidence of disease in the bone marrow at the end of immunotherapy, and did not experience an EFS event prior to starting eflornithine (for Study 3(b)), or for at least 30 days from the end of immunotherapy (for ANBL0032)." } }),
  limit("relapse", "no-control", "The expanded group includes the original dinutuximab arm. It has no concurrent comparison for the full group."),
  limit("relapse", "surrogate", "Tumour shrinkage may be temporary. Response alone cannot show whether children live longer."),
  limit("relapse-pain", "no-control", "The safety analysis excluded children who received no treatment. It cannot compare pain with another treatment."),
  limit("nerve", "allergy", "The team needs to review any past allergic reaction before considering another infusion.",
    { quote: { label: "MedlinePlus, precautions for dinutuximab", url: dinutuximabInfo, checkedOn,
      text: "tell your doctor and pharmacist if your child is allergic to dinutuximab, any other medications, or any of the ingredients in dinutuximab injection." } }),
];
