import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool443-w78-2026-12.json";
import { definePool } from "./ingestion-pool";

// The safety denominator spans Table 1. Its results cannot be read as breast-specific rates.
// Keep the printed organ labels without inferring histology from "Germinal", "Uterus" or "Kidney".
const breast = { cancer: "breast-cancer" };
const mixed: Situation[] = [
  breast, ...["colorectal", "lung-cancer", "prostate", "pancreatic", "melanoma", "ovarian",
    "thyroid", "cll", "non-hodgkin-lymphoma", "sarcoma", "multiple-myeloma", "gastric",
    "mesothelioma", "myeloproliferative-neoplasms"].map(cancer => ({ cancer })),
];
const diet = {
  intervention: [{ kind: "strategy" as const, id: "fasting-mimicking-diet" }],
  comparator: [],
  regimen: "Cyclic five-day fasting-mimicking diet alongside standard cancer care",
};
const safety = [
  ["severe", "adverse-event", "12.9% had grade 3 or 4 diet-related side effects (90% confidence interval 7.8% to 19.7%), below the prespecified 20% threshold."],
  ["stop", "treatment-discontinuation", "6.9% stopped the diet because of adverse events."],
  ["bmi", "treatment-discontinuation", "4% stopped the diet because they could not maintain a body mass index above 20."],
  ["serious", "adverse-event", "4 patients had serious adverse events from any cause, of which 2 cases were attributed to the diet."],
  ["total3", "adverse-event", "12 patients (11.9%) had grade 3 diet-related adverse events."],
  ["total4", "adverse-event", "1 patient (1.0%) had a grade 4 diet-related adverse event."],
  ["fatigue3", "adverse-event", "4 patients had grade 3 fatigue attributed to the diet."],
  ["hypoglycemia3", "adverse-event", "4 patients had grade 3 low blood sugar attributed to the diet."],
  ["hypoglycemia4", "adverse-event", "1 patient had grade 4 low blood sugar attributed to the diet."],
  ["nausea3", "adverse-event", "1 patient had grade 3 nausea attributed to the diet."],
  ["dizziness3", "adverse-event", "1 patient had grade 3 dizziness attributed to the diet."],
  ["syncope3", "adverse-event", "1 patient had grade 3 fainting attributed to the diet."],
  ["ast3", "adverse-event", "1 patient had a grade 3 rise in aspartate aminotransferase attributed to the diet."],
] as const;
const pooled = {
  cancer: "The trial pooled breast and other cancers, including blood cancers and tumours labelled Germinal, Uterus and Kidney. It did not give separate breast cancer safety rates.",
};
const eligibility = "Main inclusion criteria were: age > 18 years; diagnosis of any malignant neoplasm, with the exception of small cell lung cancer treated with cytotoxic ChT; baseline BMI ≥ 20 kg/m2. Main exclusion criteria were: unintentional weight loss ≥ 5% in the last three months; diagnosis of diabetes mellitus treated with insulin or insulin secretagogues; pregnancy status; severe kidney, hearth, liver or lung comorbidities.";
const neo: Situation = { cancer: "breast-cancer", clinicalStage: ["II", "III"], phase: ["neoadjuvant"] };
const slice = "breast-survivorship";
const obs = (id: string) => ({ kind: "observation", id } as const);
const response = {
  slice, population: neo, intervention: [{ kind: "strategy", id: "paclitaxel-with-or-without-mk2206-then-anthracycline" }],
  comparator: [], comparatorKind: "none",
} as const;
const after = {
  slice, population: { ...neo, phase: ["post-neoadjuvant"] } as Situation,
  comparatorKind: "observation" as const,
};
const selection = "This selected pilot cohort pooled different regimens. The observed response rate cannot separate their effects.";
const prognosis = "Only patients who reached the preoperative measurement could enter this small model. Follow-up began at consent, creating a risk of immortal-time bias. Few events and unmeasured differences between groups limit the estimate. The study did not test treatment choices based on the marker.";
const population = "In Magbanua’s I-SPY2 study of high-risk early breast cancer treated with paclitaxel with or without an AKT inhibitor followed by anthracycline chemotherapy";
const survival = "In Magbanua’s I-SPY2 analysis of 58 women with high-risk early breast cancer after preoperative chemotherapy, the hazard ratio for distant recurrence or death";

export const pool443 = definePool({
  pool: 443, results: batch,
  additions: {
    [slice]: {
      cohorts: [
        {
          id: "p443-fmd", n: 101, description: "Vernieri single-arm safety trial across cancer types and stages, including 56 patients with breast cancer.",
          envelope: {
            organNotes: eligibility,
            sources: [{ label: "Vernieri, Supplementary Methods, Patient selection", checkedOn: "2026-12-17",
              url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9762338/", text: eligibility }],
          },
        },
        { id: "p443-met", n: 99, containedIn: "p443-fmd", description: "Patients evaluable for metabolic changes." },
        // The existing parent trial carries the protocol eligibility envelope.
        { id: "p443-all", trial: "i-spy-2", containedIn: "ispy2-trial", n: 84, description: "I-SPY 2 women with high-risk stage II or III breast cancer and paired blood and imaging data." },
        { id: "p443-baseline", n: 53, containedIn: "p443-all", description: "Baseline circulating tumour DNA-positive subgroup in the early response analysis." },
        { id: "p443-survival", n: 75, containedIn: "p443-all", description: "Patients with follow-up for distant recurrence or death." },
        { id: "p443-paired", n: 58, containedIn: "p443-survival", description: "Paired preoperative measurements and survival data in the two-marker Cox model." },
      ],
      // PoolDesign takes one Situation. These mixed-population rows require union bindings.
      bindings: safety.map(([key, endpoint]) => ({
        result: "34789537-" + key, population: mixed, endpoint, ...diet, comparatorKind: "none" as const,
      })),
      claims: safety.map(([key, endpoint, finding]) => ({
        id: `34789537-${key}-claim`, situation: breast, ...diet, kind: "safety" as const, outcome: { endpoint },
        statement: `In Vernieri’s single-arm trial of a fasting-mimicking diet alongside standard care in 101 people with different cancers, ${finding}`,
        evidence: [{ result: "34789537-" + key, direction: "supports" as const, inference: "single-arm" as const, applicability: pooled }],
      })),
      defeaters: safety.map(([key]) => ({
        id: `34789537-${key}-claim-no-control`, target: { claim: `34789537-${key}-claim` },
        basis: { result: "34789537-" + key }, kind: "undercutting" as const, status: "open" as const,
        statement: "There was no control group. Cancer treatments varied and could also cause symptoms. The study excluded people with recent substantial weight loss, so the risk may differ for them.",
      })),
    },
  },
  designs: {
    response,
    dna: { ...after, intervention: [obs("ctdna-detected")], comparator: [obs("ctdna-undetected")] },
    volume: { ...after, intervention: [obs("higher-functional-tumour-volume")], comparator: [obs("lower-functional-tumour-volume")] },
  },
  readings: [
    ["33767190-all", "response", "pathologic-complete-response", selection,
      `${population}, 23 of 84 women (27%) had no invasive cancer in the breast or regional nodes at surgery.`],
    ["33767190-baseline", "response", "pathologic-complete-response", selection + " This subgroup was defined before treatment and was not stated to be prespecified.",
      `${population}, 18 of 53 women (34%) with detectable circulating tumour DNA before treatment had a pathologic complete response at surgery.`],
    ["33767190-ctdna", "dna", "distant-disease-free-survival", prognosis,
      `${survival} was 13.40 (95% confidence interval 2.97 to 60.50) for detectable versus undetectable circulating tumour DNA before surgery, adjusted for functional tumour volume.`],
    ["33767190-ftv", "volume", "distant-disease-free-survival", prognosis,
      `${survival} was 1.03 (95% confidence interval 1.01 to 1.05) per unit increase in functional tumour volume before surgery, adjusted for circulating tumour DNA status.`],
  ],
  rules: {
    applicability: (r, { limit }): Record<string, string> => r.subgroup ? { subgroup: limit } : {},
    kind: r => r.groupBasis === "single-group" ? "rate" : "prognosis",
    inference: r => r.groupBasis === "single-group" ? "observational-rate" : "prognostic-association",
    uncontrolled: { when: () => true, note: "There was no randomized comparison for this analysis. " },
  },
});
