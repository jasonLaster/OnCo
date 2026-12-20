import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms, lowActivity, noRadioiodine, physicianChoiceMki } from "./bindings";
import { mtcProgressive, retMutant, thyroid } from "./situations";
import type { Situation } from "@/lib/reasoning/situation";

const reason = (claim: string, summary: string) => ({ claim: "thy-" + claim, summary });
// The options name papillary and follicular thyroid cancer, so medullary and anaplastic disease are outside them.
const differentiated = (s: Omit<Situation, "cancer">): Situation[] =>
  (["papillary-thyroid-cancer", "follicular-thyroid-cancer"] as const).map(cancer => ({ cancer, ...s }));

const noRai = "thy-no-radioiodine";
const lowRai = "thy-low-activity-radioiodine";
const lenvatinib = "thy-lenvatinib";
const sorafenib = "thy-sorafenib";
const cabozantinib = "thy-cabozantinib-after-vegfr";
const selpercatinib = "thy-selpercatinib";
const multikinase = "thy-cabozantinib-or-vandetanib";

const afterSurgery = { thyroidSurgery: ["total-thyroidectomy"], phase: ["adjuvant-after-primary-surgery"] } satisfies Partial<Situation>;
const refractoryCourse = { raiRefractory: ["refractory"], thyroidDiseaseCourse: ["progressive-or-symptomatic"] } satisfies Partial<Situation>;

export const decisions: DecisionModelInput[] = [{
  id: "thyroid-treatment-decision", title: "Trial evidence for differentiated and medullary thyroid cancer", situation: thyroid,
  options: [
    {
      id: noRai, label: "No radioactive iodine after total thyroidectomy for low-risk differentiated thyroid cancer",
      appliesTo: differentiated({ ...afterSurgery, dtcPathT: ["t1a-unifocal", "t1a-multifocal", "t1b", "t2"], dtcNodes: ["n0-or-nx"] }),
      intervention: [noRadioiodine], conflictsWith: [lowRai],
      argumentsFor: [reason("estimabl2-noninferior", "Non-inferior to ablation at five years in the smallest tumours."),
        reason("ion-noninferior", "Non-inferior to ablation for recurrence-free survival in a wider low-risk group.")],
    },
    {
      id: lowRai, label: "Low-activity radioactive iodine when ablation is chosen",
      appliesTo: differentiated({ ...afterSurgery, dtcPathT: ["t1a-unifocal", "t1a-multifocal", "t1b", "t2", "t3"] }),
      intervention: [lowActivity], conflictsWith: [noRai],
      argumentsFor: [reason("hilo-ablation", "Ablation succeeded about as often as with high activity."),
        reason("hilo-adverse-events", "Fewer adverse events than high activity."),
        reason("hilo-recurrence", "Recurrence was not higher over long follow-up.")],
    },
    {
      id: lenvatinib, label: "Lenvatinib for progressive radioiodine-refractory differentiated thyroid cancer",
      appliesTo: differentiated(refractoryCourse), intervention: arms.select.intervention, conflictsWith: [sorafenib],
      uncertainties: ["thy-no-lenvatinib-vs-sorafenib"],
      argumentsFor: [reason("select-pfs", "Much longer time alive without progression than placebo."),
        reason("select-orr", "Many more responses than placebo."),
        reason("select-older-os", "Longer survival in the prespecified older subgroup.")],
      argumentsAgainst: [reason("select-os", "No significant overall survival difference in the whole trial."),
        { claim: "34326132-os-hr-claim", summary: "In the Chinese trial, the survival interval included both benefit and harm. Some people assigned placebo later received lenvatinib." },
        reason("select-hypertension", "Severe high blood pressure was common."),
        reason("select-proteinuria", "Severe protein loss in the urine occurred."),
        reason("select-discontinuation", "More people stopped treatment for adverse effects than on placebo."),
        reason("select-drug-deaths", "Some deaths during treatment were judged drug-related.")],
    },
    {
      id: sorafenib, label: "Sorafenib for progressive radioiodine-refractory differentiated thyroid cancer without earlier targeted therapy",
      appliesTo: differentiated({ ...refractoryCourse, thyroidPriorTki: ["none"] }), intervention: arms.decision.intervention,
      conflictsWith: [lenvatinib], uncertainties: ["thy-no-lenvatinib-vs-sorafenib"],
      argumentsFor: [reason("decision-pfs", "Longer time alive without progression than placebo."),
        reason("decision-orr", "More responses than placebo.")],
      argumentsAgainst: [reason("decision-os", "No significant overall survival difference."),
        reason("decision-hfsr", "Hand-foot skin reaction was very common."),
        reason("decision-dose-reduction", "Adverse events often forced a lower dose.")],
    },
    {
      id: cabozantinib, label: "Cabozantinib after earlier lenvatinib or sorafenib for radioiodine-refractory differentiated thyroid cancer",
      appliesTo: differentiated({ ...refractoryCourse, thyroidPriorTki: ["given"] }), intervention: arms.cosmic.intervention,
      argumentsFor: [reason("cosmic-pfs", "Longer time alive without progression than placebo after earlier treatment."),
        reason("cosmic-os", "The survival estimate favoured cabozantinib, but the confidence interval included no difference. Crossover from placebo complicates interpretation.")],
      argumentsAgainst: [reason("exam-os", "EXAM studied medullary cancer, so its survival result does not answer this question in differentiated cancer."),
        reason("exam-os-m918t", "The exploratory survival finding in RET M918T-positive medullary cancer also cannot be applied here."),
        reason("cosmic-orr", "The response-rate target was not met."),
        reason("cosmic-grade34", "Severe adverse events were more frequent."),
        reason("cosmic-serious", "Serious treatment-related events were more frequent.")],
    },
    {
      id: selpercatinib, label: "Selpercatinib for progressive RET-mutant medullary thyroid cancer",
      appliesTo: retMutant, intervention: arms.libretto531.intervention, conflictsWith: [multikinase],
      uncertainties: ["thy-no-after-selpercatinib"],
      argumentsFor: [reason("l531-pfs", "Longer time alive without progression than the multikinase inhibitors."),
        reason("l531-tffs", "Longer time without treatment failure."),
        reason("l531-os", "Longer survival at the final analysis."),
        reason("l531-orr", "More responses."),
        reason("l531-dose-reduction", "Far fewer dose reductions for adverse events."),
        reason("l531-tolerability", "Less time bothered by side effects."),
        reason("l001-orr-pretreated", "Responses after earlier multikinase inhibitors, without a control group.")],
      argumentsAgainst: [reason("l001-hypertension", "Severe high blood pressure occurred."),
        reason("l001-qt", "Some heart tracing changes were severe.")],
    },
    {
      id: multikinase, label: "Cabozantinib or vandetanib for progressive medullary thyroid cancer",
      appliesTo: mtcProgressive, intervention: [physicianChoiceMki], conflictsWith: [selpercatinib],
      argumentsFor: [reason("exam-pfs", "Cabozantinib lengthened time without progression against placebo."),
        reason("zeta-pfs", "Vandetanib lengthened time without progression against placebo."),
        reason("exam-os-m918t", "An exploratory analysis suggested longer survival in one mutation group.")],
      argumentsAgainst: [reason("l531-pfs", "Selpercatinib did better in RET-mutant disease."),
        reason("exam-os", "No significant overall survival difference for cabozantinib."),
        reason("cosmic-os", "The separate cabozantinib survival analysis in differentiated thyroid cancer cannot establish benefit in medullary disease."),
        reason("zeta-os", "Overall survival data for vandetanib were immature at the initial analysis."),
        reason("exam-grade34", "Severe adverse events were common with cabozantinib."),
        reason("vandetanib-boxed-qt", "Vandetanib carries a boxed warning about the heart rhythm.")],
    },
  ],
}];
