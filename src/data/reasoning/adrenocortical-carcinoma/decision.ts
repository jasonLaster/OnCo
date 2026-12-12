import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms, edpMitotane, gemcitabine, streptozocinMitotane, surveillance } from "./bindings";
import { highRiskGap, mitotaneAloneGap, salvageGap } from "./claims-absence";
import { accId } from "./cohorts";
import * as s from "./situations";

export const accDecisionId = "adrenocortical-carcinoma-decision";
const reason = (id: string, summary: string) => ({ claim: accId(id), summary });

const adrenal = reason("label-adrenal", "Mitotane can cause adrenal insufficiency and crisis, so replacement steroids and monitoring are needed.");
const levels = reason("label-levels", "Mitotane needs blood tests to keep its level in range.");
const interactions = reason("label-cyp3a", "Mitotane is a strong CYP3A inducer and can weaken other medicines.");

export const decisions: DecisionModelInput[] = [{
  id: accDecisionId,
  title: "Trial and record-based evidence for adrenocortical carcinoma after surgery, when advanced and after earlier treatment",
  situation: s.acc,
  options: [
    {
      id: accId("surveillance-low-risk"), label: "Watching without mitotane after complete removal of a lower-risk tumour (surveillance)",
      appliesTo: s.lowRisk, intervention: [surveillance], conflictsWith: [accId("mitotane-low-risk")],
      argumentsFor: [reason("adiuvo-os-5y", "The randomised trial found no significant difference from mitotane in overall survival, or in its main measure, recurrence-free survival.")],
      argumentsAgainst: [],
    },
    {
      id: accId("mitotane-low-risk"), label: "Mitotane after complete removal of a lower-risk tumour",
      appliesTo: s.lowRisk, intervention: arms.adjuvant.intervention, conflictsWith: [accId("surveillance-low-risk")],
      argumentsFor: [],
      argumentsAgainst: [reason("adiuvo-rfs-hr", "The randomised trial showed no significant gain over surveillance."),
        reason("adiuvo-discontinued", "Everyone who took it had side effects and some stopped."), adrenal, levels, interactions],
    },
    {
      id: accId("margin-review"), label: "Review the uncertain surgical margin with the specialist team",
      appliesTo: s.uncertainMargin, intervention: [{ kind: "strategy", id: "expert-pathology-review" }],
      argumentsFor: [reason("ese-margin-review", "Ask whether the tumour was completely removed before applying evidence from people with clear margins.")],
    },
    {
      id: accId("mitotane-high-risk"), label: "Mitotane after surgery when the risk of return is high",
      appliesTo: s.highRisk, intervention: ["mitotane"], uncertainties: [highRiskGap.id],
      argumentsFor: [reason("ese-adjuvant-high-risk", "The European guideline suggests it for high-risk disease."),
        reason("terzolo-hr-italy", "After complete removal, a retrospective series found fewer and later recurrences. It cannot establish the benefit if the margin is involved or uncertain."),
        reason("berruti-rfs-italy", "The delay in recurrence held with longer follow-up of that series."),
        reason("calabrese-recurrence", "A second hospital series also saw fewer recurrences after complete removal."),
        reason("calabrese-os-ki67", "An exploratory look saw a lower risk of death with a raised Ki-67 or in stage III.")],
      argumentsAgainst: [reason("berruti-os-italy", "The survival findings were not consistent between comparison groups."),
        reason("calabrese-os", "Overall survival was not significantly different at one hospital."),
        adrenal, levels, interactions],
    },
    {
      id: accId("edp-mitotane"), label: "Etoposide, doxorubicin and cisplatin with mitotane (EDP-mitotane) as first treatment for advanced disease",
      appliesTo: s.advanced, intervention: edpMitotane, conflictsWith: [accId("streptozocin-mitotane"), accId("mitotane-alone")],
      argumentsFor: [reason("firmact-pfs-hr", "It delayed progression longer than streptozocin with mitotane."),
        reason("firmact-orr", "Tumours shrank in more people."),
        reason("ese-advanced-edp-mitotane", "The European guideline names it for advanced disease.")],
      argumentsAgainst: [reason("firmact-os-hr", "The difference in overall survival was not significant."), adrenal, interactions],
    },
    {
      id: accId("streptozocin-mitotane"), label: "Streptozocin with mitotane as first treatment for advanced disease",
      appliesTo: s.advanced, intervention: streptozocinMitotane, conflictsWith: [accId("edp-mitotane")],
      argumentsFor: [reason("firmact-sae", "Serious side effects were not significantly different from EDP-mitotane.")],
      argumentsAgainst: [reason("firmact-pfs-hr", "The cancer progressed sooner than with EDP-mitotane."),
        reason("firmact-orr", "Fewer tumours shrank."), adrenal, interactions],
    },
    {
      id: accId("mitotane-alone"), label: "Mitotane on its own as first treatment for advanced disease",
      appliesTo: s.advanced, intervention: ["mitotane"], uncertainties: [mitotaneAloneGap.id], conflictsWith: [accId("edp-mitotane")],
      argumentsFor: [reason("ese-advanced-mitotane", "The European guideline keeps it as a choice for some people.")],
      argumentsAgainst: [adrenal, levels, interactions],
    },
    {
      id: accId("cabozantinib"), label: "Cabozantinib after earlier treatment",
      appliesTo: s.treated, intervention: ["cabozantinib"], uncertainties: [salvageGap.id],
      argumentsFor: [reason("cabo-pfs-4m", "Many people had not progressed at four months in a single-group trial."),
        reason("cabo-mpfs", "Median time without progression was some months.")],
      argumentsAgainst: [reason("cabo-trae", "Serious side effects were common."),
        reason("label-cabozantinib-inducer", "Strong inducers such as mitotane can lower cabozantinib levels."), interactions],
    },
    {
      id: accId("pembrolizumab"), label: "Pembrolizumab after earlier treatment",
      appliesTo: s.treated, intervention: ["pembrolizumab"], uncertainties: [salvageGap.id],
      argumentsFor: [reason("pembro-npr-27w", "Some people were still free of progression at 27 weeks in a single-group trial."),
        reason("pembro-orr", "A few tumours partly shrank.")],
      argumentsAgainst: [reason("pembro-trae", "A few people had severe side effects.")],
    },
    {
      id: accId("gemcitabine-fluoropyrimidine"), label: "Gemcitabine with capecitabine, with mitotane continued, after earlier treatment",
      appliesTo: s.treated, intervention: gemcitabine, uncertainties: [salvageGap.id],
      argumentsFor: [reason("sperone-nonprogression-4m", "Under half had not progressed at four months in a small trial."),
        reason("henning-pr", "Some people in routine care had a response or stable disease.")],
      argumentsAgainst: [reason("henning-mpfs", "In routine care the typical time without progression was short."),
        reason("henning-toxicity", "Some people had serious side effects."), adrenal],
    },
    {
      id: accId("nivolumab"), label: "Nivolumab after earlier treatment (limited activity in a small study)",
      appliesTo: s.treated, intervention: ["nivolumab"], uncertainties: [salvageGap.id],
      argumentsFor: [],
      argumentsAgainst: [reason("nivo-mpfs", "The cancer progressed quickly for most in a very small trial.")],
    },
    {
      id: accId("avelumab"), label: "Avelumab after platinum-based chemotherapy",
      appliesTo: s.treatedPlatinum, intervention: ["avelumab"], uncertainties: [salvageGap.id],
      argumentsFor: [reason("avel-orr", "A few tumours shrank in a single-group study."),
        reason("avel-mos", "Survival figures from that single group.")],
      argumentsAgainst: [reason("avel-mpfs", "The typical time without progression was short.")],
    },
    {
      id: accId("linsitinib"), label: "Linsitinib after earlier treatment (did not work in its phase 3 trial)",
      appliesTo: s.treated, intervention: ["linsitinib"],
      argumentsFor: [],
      argumentsAgainst: [reason("galacctic-os-hr", "It did not help people live longer than placebo.")],
    },
  ],
}];
