import type { Defeater } from "@/lib/reasoning/argument";
import { checkedOn, claims } from "./claims";
import { tet } from "./cohorts";

function open(claim: string, issue: string, statement: string, basis: Defeater["basis"],
  kind: Defeater["kind"] = "undercutting"): Defeater {
  return { id: claim + "-" + issue, kind, status: "open", target: { claim }, statement, basis };
}

/** A side effect quoted in words has no result row of its own; its study's response row carries the design. */
const sameStudyRow: Partial<Record<string, string>> = {
  [tet("cap-toxicity")]: tet("cap-response"), [tet("octreotide-toxicity")]: tet("octreotide-cr"),
};

export const defeaters: Defeater[] = [
  // Two distinct limitations. Without a control, selection and the natural course of disease can bias
  // attribution to the drug. Even a reliably measured response does not establish longer survival.
  ...claims.filter(c => c.id !== tet("port-os") && c.id !== tet("immune-overlap")).map(c =>
    open(c.id, "no-control", c.kind === "safety"
      ? "There was no control group. The study cannot measure how much the drug changed this risk."
      : "There was no control group. Who entered the study and how the disease would have behaved anyway can affect the result.",
    { result: sameStudyRow[c.id] ?? c.id }, "undermining")),
  ...claims.filter(c => c.kind === "rate").map(c =>
    open(c.id, "surrogate", c.outcome?.endpoint === "progression-free-survival"
      ? "Time without progression does not establish an overall survival benefit."
      : "Tumour shrinkage does not establish an overall survival benefit.",
    { result: c.id })),
  open(tet("immune-overlap"), "case-report", "One case illustrates a possible complication. It cannot tell us how often this happens.",
    { quote: { label: "Komatsu and colleagues, case report", url: "https://pubmed.ncbi.nlm.nih.gov/43051912/", checkedOn,
      text: "We report a 74-year-old man with pre-existing thymoma and anti-acetylcholine receptor antibody positivity who developed pembrolizumab-induced MMM complicated by gastrointestinal pseudo-obstruction (GIPO)." } }),
  open(tet("port-os"), "selection", "This retrospective study did not assign treatment at random. People who received radiotherapy were younger and more often had stage III disease.",
    { quote: { label: "ITMIG, patient and disease characteristics", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5257334/", checkedOn,
      text: "Patients who received PORT had a younger median age, were more likely of male gender, had a higher rate of myasthenia gravis, higher proportion of stage III disease, larger tumors, more likely WHO type B1, B2 or B3 histology than A or AB and less likely to having received chemotherapy." } }),
  open(tet("lemma-c-response"), "histology", "The historical group included B3 thymoma. Its response rate cannot be assigned to carcinoma alone.",
    { quote: { label: "E1C99, pathology groups", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3107762/", checkedOn,
      text: "In this analysis, patients with WHO classifications B3 and C were grouped together and labeled as the thymic carcinoma cohort (n = 23); all others (classifications A, AB, B1, B2, and thymoma-NOS) were grouped together and labeled as the thymoma cohort (n = 21)." } }),
  open(tet("giaccone-response"), "autoimmunity", "The study excluded people with a history of autoimmune disease. It cannot establish safety for someone with myasthenia gravis.",
    { quote: { label: "Giaccone and colleagues, eligibility", url: "https://pubmed.ncbi.nlm.nih.gov/29395863/", checkedOn,
      text: "Key inclusion criteria were an Eastern Cooperative Oncology Group performance status of 0-2, no history of autoimmune disease or other malignancy requiring treatment or laboratory abnormality, and adequate organ function." } }),
];
