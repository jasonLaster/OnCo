import type { ClaimInput, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as consolidation } from "./nsclc-stage3/bindings";
import { concurrent } from "./nsclc-stage3/situations";
import { arms as mesothelioma } from "./pleural-mesothelioma/bindings";
import { epi, first, non } from "./pleural-mesothelioma/situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
export const ingestionBackfillThoracic: Record<string, SliceAddition> = {};

// Each group of evidence lines describes one endpoint in one population.
// Keep the limits with the claim even when its binding and population match.
function comparison(slice: string, population: Situation, arms: Arms) {
  const additions = (ingestionBackfillThoracic[slice] ??= { bindings: [], claims: [], cohorts: [], defeaters: [] });
  return (endpoint: ResultBindingInput["endpoint"], keys: string[], statement: string, limit: string,
    inference: Line["inference"] = "rate-description", applicability: Line["applicability"] = {}) => {
    const results = keys.map(k => "thoracic-" + k);
    const id = results[0] + "-claim";
    additions.bindings.push(...results.map(result => ({ result, population, endpoint, ...arms })));
    additions.claims.push({
      id, statement, situation: population, intervention: arms.intervention, comparator: arms.comparator,
      kind: endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety"
        : inference === "rate-description" ? "rate" : "effect",
      outcome: { endpoint },
      evidence: results.map((result, i): Line => ({
        result, direction: "supports", inference, applicability,
        ...(i ? { overlapNote: "The same participants contribute to both findings in this report." } : {}),
      })),
    });
    additions.defeaters.push({
      id: results[0] + "-limit", kind: "undercutting", status: "residual",
      target: { claim: id }, basis: { result: results[0] }, statement: limit,
    });
  };
}

const ae = "adverse-event";
const stop = "treatment-discontinuation";
const os = "overall-survival";
const dfs = "disease-free-survival";
const surgery = comparison("nsclc-early-local", { cancer: "nsclc", lungStage: ["IA"] }, {
  intervention: [{ kind: "procedure", id: "sublobar-resection" }],
  comparator: [{ kind: "procedure", id: "lobectomy" }], comparatorKind: "active",
});
ingestionBackfillThoracic["nsclc-early-local"].cohorts.push({
  id: "thoracic-calgb-itt", trial: "calgb-140503", n: 697,
  description: "CALGB 140503 participants with a peripheral tumour of 2 cm or less and negative nodes confirmed during surgery",
});
const limited = "Patients had small peripheral tumours. Surgeons confirmed the absence of cancer in sampled hilar and mediastinal nodes before randomisation.";
surgery(dfs, ["calgb-dfs"], "For small peripheral, node-negative tumours, removing less than a lobe met the trial's non-inferiority margin for disease-free survival compared with lobectomy.",
  limited, "randomized-comparison", { imprecise: "The interval includes no difference and stays within the prespecified margin." });
surgery(dfs, ["calgb-sites"], "After accounting for differences between trial sites, the disease-free survival hazard ratio for sublobar resection versus lobectomy was 0.99.",
  "This sensitivity analysis uses the same patients as the primary comparison.", "randomized-comparison",
  { imprecise: "The interval includes no difference between the operations." });
surgery(dfs, ["calgb-subgroups"], "The authors described consistent disease-free survival findings by sex in their subgroup analysis.",
  "Few events occurred within individual groups. The report gives no interaction test for these comparisons.", "randomized-comparison",
  { analysis: "The authors examined these subgroups after seeing the data." });
surgery(os, ["calgb-os"], "At a median follow-up of 7 years, the trial did not establish an overall survival difference between sublobar resection and lobectomy.",
  "The trial tested non-inferiority for disease-free survival. Overall survival was a secondary outcome.", "randomized-comparison",
  { imprecise: "The confidence interval for death includes benefit and harm." });
surgery(ae, ["calgb-deaths"], "The investigators reported 4 treatment-related deaths after sublobar resection and 6 after lobectomy within 90 days of surgery.",
  "The recurrence analysis excluded people who died of treatment-related causes during this period.");

const neoadjuvant = comparison("nsclc-resected", { cancer: "nsclc", phase: ["neoadjuvant"], lungStage: ["IB", "II", "IIIA"] }, {
  intervention: ["nivolumab"], comparator: [], comparatorKind: "active",
});
neoadjuvant("event-free-survival", ["cm816-efs-1y", "cm816-efs-2y"],
  "With nivolumab plus chemotherapy, estimated event-free survival was 76.1% at one year and 63.8% at two years. With chemotherapy alone it was 63.4% and 45.3%.",
  "Follow-up began at randomisation before surgery. Progression that prevented surgery counted as an event.");
neoadjuvant("event-free-survival", ["cm816-stage"],
  "The authors described a larger event-free survival benefit with preoperative nivolumab plus chemotherapy in stage IIIA than in stage IB or II disease.",
  "A smaller proportion of patients in the earlier stages had experienced an event. The main text gives no interaction test establishing a difference by stage.", "randomized-comparison");
const treated = "Both groups received chemotherapy. The safety analysis included only patients who started study treatment.";
neoadjuvant(stop, ["cm816-stop"], "Treatment-related side effects led 10.2% to stop nivolumab plus chemotherapy and 9.7% to stop chemotherapy alone before surgery.", treated);
neoadjuvant(ae, ["cm816-neutropenia"], "Severe treatment-related neutropenia occurred in 8.5% with nivolumab plus chemotherapy and 11.9% with chemotherapy alone.",
  "The authors reported neutropenia and decreased neutrophil count separately. The two categories may overlap.");
neoadjuvant(ae, ["cm816-delay", "cm816-cancel"], "Adverse events delayed surgery for 3.4% with nivolumab plus chemotherapy and 5.1% with chemotherapy alone. They led to cancellation for 1.1% and 0.6%, respectively.",
  "These figures cover delays and cancellations due to adverse events. Disease progression could also prevent surgery.");

// Membership in the pneumonitis group was determined after treatment began.
const prp = comparison("nsclc-stage3", concurrent, { ...consolidation.pacific, comparatorKind: "placebo" });
ingestionBackfillThoracic["nsclc-stage3"].cohorts.push(
  { id: "thoracic-pacific-prp", trial: "pacific", n: 127, containedIn: "siii-pacific-treated",
    description: "PACIFIC participants with symptomatic pneumonitis or radiation pneumonitis on study, 94 receiving durvalumab and 33 receiving placebo" },
  { id: "thoracic-pacific-durva", trial: "pacific", n: 475, containedIn: "siii-pacific-treated", overlapsWith: ["thoracic-pacific-prp"],
    description: "PACIFIC participants who received durvalumab, including the two assigned to placebo who received durvalumab" },
);
const selected = "These descriptive rates concern patients who developed symptomatic pneumonitis or radiation pneumonitis after treatment began. The subgroup was defined by a later event.";
const notes = { subgroup: selected, analysis: "This exploratory analysis grouped people by treatment received." };
prp(stop, ["pacific-stop"], "Among patients with symptomatic pneumonitis or radiation pneumonitis, 29.8% permanently stopped durvalumab and 30.3% stopped placebo to manage it.",
  selected, "rate-description", notes);
prp(ae, ["pacific-steroids"], "Among patients with symptomatic pneumonitis or radiation pneumonitis, 26.6% on durvalumab and 15.2% on placebo needed corticosteroids for at least 12 continuous weeks.",
  selected, "rate-description", notes);
prp(ae, ["pacific-severe"], "Among patients with symptomatic pneumonitis or radiation pneumonitis, 34.0% on durvalumab and 27.3% on placebo had a grade 3 or 4 adverse event of any cause.",
  selected, "rate-description", notes);
const risk = comparison("nsclc-stage3", concurrent, { intervention: consolidation.pacific.intervention, comparator: [], comparatorKind: "none" });
const exploratory = "The model used backward selection among durvalumab recipients. It cannot show whether these factors change the effect of durvalumab compared with placebo.";
risk(ae, ["pacific-region"], "In durvalumab recipients, the association between region and symptomatic pneumonitis or radiation pneumonitis varied with prior induction chemotherapy in the final exploratory model (nominal P value 0.0215).",
  exploratory, "prognostic-association", { analysis: exploratory });
risk(ae, ["pacific-ps"], "The exploratory pneumonitis model retained an interaction between performance status and prior chronic obstructive pulmonary disease with a nominal P value of 0.0558.",
  exploratory, "prognostic-association", { analysis: exploratory });

const meso = comparison("pleural-mesothelioma", first, mesothelioma.cm);
const allCauses = "The table includes events regardless of cause, from the first dose through thirty days after the last dose.";
meso(ae, ["cm743-severe"], "Grade 3 or 4 adverse events of any cause occurred in 53% on nivolumab plus ipilimumab and 42% on chemotherapy.", allCauses);
meso(stop, ["cm743-stop", "cm743-severe-stop"], "Adverse events led to discontinuation in 29% with nivolumab plus ipilimumab and 20% with chemotherapy. Severe events led to discontinuation in 20% and 10%, respectively.", allCauses);
meso(stop, ["cm743-related-stop", "cm743-severe-related-stop"], "Treatment-related adverse events led to discontinuation in 23% with nivolumab plus ipilimumab and 16% with chemotherapy. Severe treatment-related events led to discontinuation in 15% and 7%, respectively.",
  "The supplement uses a longer reporting window for treatment-related events than for events of any cause.");
const histology = "The authors did not adjust these exploratory comparisons for multiple testing. Separate rates cannot establish whether treatment benefit differs by histology.";
const subgroup = { subgroup: "The analysis was restricted by tumour histology.", analysis: histology };
comparison("pleural-mesothelioma", epi, mesothelioma.cm)(os, ["cm743-epi"],
  "In epithelioid mesothelioma, five-year overall survival was 14% with nivolumab plus ipilimumab and 8% with chemotherapy.", histology, "rate-description", subgroup);
comparison("pleural-mesothelioma", non, mesothelioma.cm)(os, ["cm743-non"],
  "In non-epithelioid mesothelioma, five-year overall survival was 12% with nivolumab plus ipilimumab and 1% with chemotherapy.", histology, "rate-description", subgroup);
