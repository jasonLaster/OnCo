import type { Defeater } from "@/lib/reasoning/argument";

const on = "2026-12-11";
const pubmed = (label: string, pmid: string, text: string) => ({ quote: { label, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, checkedOn: on, text } });
const doubt = (id: string, claim: string, statement: string, basis: Defeater["basis"]): Defeater =>
  ({ id: "thy-" + id, kind: "undercutting", status: "residual", target: { claim: "thy-" + claim }, statement, basis });

export const defeaters: Defeater[] = [
  doubt("estimabl2-scope", "estimabl2-noninferior",
    "ESTIMABL2 randomised only people who had a total thyroidectomy and no suspicious findings on neck ultrasonography afterwards. It does not cover lobectomy, higher-risk tumours or abnormal scans.",
    pubmed("ESTIMABL2 five-year abstract", "39586309", "Patients treated with total thyroidectomy with or without prophylactic neck lymph node dissection, without postoperative suspicious findings on neck ultrasonography, were randomly assigned")),
  doubt("ion-stage", "ion-noninferior",
    "Recurrence was more frequent with larger tumours reaching beyond the thyroid, so the authors limit their conclusion to smaller tumours without adverse features.",
    { result: "thy-ion-recurrence-t3" }),
  doubt("ion-nodes", "ion-noninferior",
    "Recurrence was more frequent when central neck nodes were involved. The authors do not extend their conclusion to that group.",
    { result: "thy-ion-recurrence-n1a" }),
  doubt("hilo-follow-up-harms", "hilo-recurrence",
    "Adverse events were not collected during long-term follow-up, so the trial does not compare late harms of the two activities.",
    pubmed("HiLo long-term abstract", "30501974", "Data on adverse events were not collected during follow-up.")),
  doubt("select-os-crossover", "select-os",
    "Most people on placebo went on to lenvatinib at progression, which can hide a survival difference.",
    { result: "thy-select-crossover" }),
  doubt("select-older-subgroup", "select-older-os",
    "Overall survival in the whole trial did not differ significantly. The older group is a subgroup of it.",
    { claim: "thy-select-os" }),
  doubt("decision-os-crossover", "decision-os",
    "Most people on placebo went on to sorafenib at progression, which can hide a survival difference.",
    { result: "thy-decision-crossover" }),
  doubt("cosmic-os-crossover", "cosmic-os",
    "Placebo participants could switch to cabozantinib at progression, so the survival estimate is not a clean comparison.",
    pubmed("COSMIC-311 extended abstract", "36259380", "Placebo patients could cross over to open-label cabozantinib upon radiographic disease progression.")),
  doubt("l531-first-line", "l531-pfs",
    "LIBRETTO-531 enrolled only people with recently progressive disease who had not had a kinase inhibitor, and chose the comparator drug for each person.",
    pubmed("LIBRETTO-531 abstract", "37870969", "We conducted a phase 3, randomized trial comparing selpercatinib as first-line therapy with the physician's choice of cabozantinib or vandetanib (control group).")),
  doubt("l001-no-control", "l001-orr-pretreated",
    "A response rate without a control group cannot show that selpercatinib lengthens life after earlier multikinase inhibitors.",
    { result: "thy-l001-orr-pretreated" }),
  doubt("exam-pfs-no-os", "exam-pfs",
    "The progression-free survival gain did not carry through to a significant overall survival difference in the same trial.",
    { claim: "thy-exam-os" }),
  doubt("exam-m918t-exploratory", "exam-os-m918t",
    "The difference by mutation was found in an exploratory analysis; tumours without the mutation showed no survival advantage.",
    { result: "thy-exam-os-m918t-negative" }),
  doubt("zeta-os-crossover", "zeta-os",
    "Placebo participants could take vandetanib after progression, which can hide a survival difference.",
    pubmed("ZETA abstract", "22025146", "On objective disease progression, patients could elect to receive open-label vandetanib.")),
];
