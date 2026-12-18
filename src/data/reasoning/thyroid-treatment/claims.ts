import type { ClaimInput, Endpoint, InterventionItem } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { ablation, ae, arms, efs, orr, os, pfs, qol, recurrence, rfs, stop } from "./bindings";
import { absenceClaims } from "./claims-absence";
import {
  estimabl2, hilo, ion, mtc, mtcProgressive, refractory, refractoryAfterTki, refractoryTkiNaive, retMutantAfterTki,
  retMutantTkiNaive,
} from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Context = [arm: keyof typeof arms, situation: Situation];
const line = (id: string, applicability: Record<string, string> = {}, overlapNote?: string,
  inference: Line["inference"] = "randomized-comparison"): Line =>
  ({ result: "thy-" + id, direction: "supports", inference, applicability, overlapNote });

const imprecise = { imprecise: "The confidence interval includes no difference." };
const exploratory = { analysis: "The paper labels this an exploratory analysis." };
const sameCurves = "This estimate comes from the same participants and survival curves.";
const older = { subgroup: "The estimate is for participants older than sixty-five years only." };
const interim = { immature: "This is the protocol-specified interim efficacy analysis of progression-free survival." };

const estimabl: Context = ["noAblation", estimabl2];
const ioN: Context = ["noAblation", ion];
const hiloActivity: Context = ["hiloActivity", hilo];
const hiloPrep: Context = ["hiloPreparation", hilo];
const select: Context = ["select", refractory];
const dec: Context = ["decision", refractoryTkiNaive];
const cosmic: Context = ["cosmic", refractoryAfterTki];
const l531: Context = ["libretto531", retMutantTkiNaive];
const l001Naive: Context = ["libretto001", retMutantTkiNaive];
const l001Pre: Context = ["libretto001", retMutantAfterTki];
const l001All: Context = ["libretto001", { ...mtc, mtcRetStatus: ["ret-mutant"] }];
const exam: Context = ["exam", mtcProgressive];
const zeta: Context = ["zeta", mtc];

function claim(id: string, kind: "effect" | "safety" | "rate", [arm, situation]: Context, endpoint: Endpoint,
  statement: string, evidence: Line[]): ClaimInput {
  return { id: "thy-" + id, kind, situation, ...arms[arm], outcome: { endpoint }, statement, evidence };
}

function safety(id: string, context: Context, statement: string, results: string[], endpoint: Endpoint = ae,
  inference: Line["inference"] = "rate-description") {
  return claim(id, "safety", context, endpoint, statement, results.map(r => line(r, {}, undefined, inference)));
}

const vandetanib: InterventionItem[] = ["vandetanib"];

export const claims: ClaimInput[] = [
  claim("estimabl2-noninferior", "effect", estimabl, efs,
    "In ESTIMABL2, for low-risk differentiated thyroid cancer staged pT1am or pT1b with no known involved nodes, follow-up without radioactive iodine was non-inferior to ablation. At five years 93.2% without and 94.8% with radioactive iodine had no functional, structural or biologic abnormality.",
    [line("estimabl2-5y"), line("estimabl2-3y", {}, "The three-year primary analysis of the same randomised comparison.")]),
  claim("ion-noninferior", "effect", ioN, rfs,
    "In IoN, omitting radioactive iodine ablation after total thyroidectomy was non-inferior for five-year recurrence-free survival: 97.9% without ablation and 96.3% with it.",
    [line("ion-rfs-5y")]),
  safety("ion-fatigue", ioN, "In IoN, fatigue was reported by 25% of people without ablation and 28% with it, in the per-protocol safety population.", ["ion-fatigue"]),
  claim("hilo-ablation", "effect", hiloActivity, ablation,
    "In HiLo, low-activity radioactive iodine ablated the thyroid remnant about as often as high activity: 85.0% against 88.9% at six to nine months, within the non-inferiority range.",
    [line("hilo-ablation-activity")]),
  claim("hilo-recurrence", "effect", hiloActivity, recurrence,
    "Over long follow-up in HiLo, recurrence after low-activity ablation was not higher than after high activity, with a hazard ratio of 1.10.",
    [line("hilo-recurrence-hr", imprecise), line("hilo-recurrence-5y", {}, sameCurves)]),
  safety("hilo-adverse-events", hiloActivity,
    "In HiLo, adverse events occurred in 21% of the low-activity group and 33% of the high-activity group.", ["hilo-adverse-events"], ae, "randomized-comparison"),
  claim("hilo-preparation-ablation", "effect", hiloPrep, ablation,
    "In HiLo, preparing for ablation with thyrotropin alfa gave similar ablation success to thyroid hormone withdrawal.",
    [line("hilo-ablation-preparation")]),
  claim("hilo-preparation-recurrence", "effect", hiloPrep, recurrence,
    "In HiLo long-term follow-up, recurrence risk did not clearly differ between preparation with thyrotropin alfa and thyroid hormone withdrawal.",
    [line("hilo-rhtsh-recurrence-hr", imprecise)]),

  claim("select-pfs", "effect", select, pfs,
    "In progressive radioiodine-refractory differentiated thyroid cancer, lenvatinib lengthened progression-free survival against placebo, with a median of 18.3 against 3.6 months.",
    [line("select-pfs-hr"), line("select-pfs-median", {}, sameCurves),
      line("select-older-pfs", older, "A prespecified age subgroup of the same trial.", "randomized-subgroup")]),
  claim("select-orr", "effect", select, orr,
    "Responses occurred in 64.8% with lenvatinib and 1.5% with placebo.", [line("select-orr")]),
  claim("select-os", "effect", select, os,
    "Overall survival in SELECT did not differ significantly between lenvatinib and placebo, with a hazard ratio of 0.73.",
    [line("select-os-hr", imprecise, undefined, "randomized-comparison")]),
  claim("select-older-os", "effect", select, os,
    "In the prespecified subgroup of SELECT participants older than sixty-five years, overall survival was longer with lenvatinib than with placebo, with a hazard ratio of 0.53.",
    [line("select-older-os", older, undefined, "randomized-subgroup")]),
  safety("select-discontinuation", select,
    "Adverse effects led 14.2% of lenvatinib participants and 2.3% of placebo participants to stop the study drug.", ["select-discontinuation"], stop, "randomized-comparison"),
  safety("select-drug-deaths", select,
    "In SELECT for radioiodine-refractory differentiated thyroid cancer, 6 of 20 deaths during treatment in the lenvatinib group were judged drug-related.", ["select-drug-deaths"], ae, "single-arm"),
  safety("select-hypertension", select,
    "Grade three or four hypertension occurred in 44% with lenvatinib and 4% with placebo.", ["select-hypertension"], ae, "randomized-comparison"),
  safety("select-proteinuria", select,
    "Grade three or four proteinuria occurred in 11% with lenvatinib and in none with placebo.", ["select-proteinuria"], ae, "randomized-comparison"),
  safety("select-age-grade3", select,
    "Grade three or higher treatment-related adverse events on lenvatinib were more frequent over age sixty-five (89%) than at sixty-five or younger (67%).",
    ["select-age-grade3"]),

  claim("decision-pfs", "effect", dec, pfs,
    "In progressive radioiodine-refractory differentiated thyroid cancer not previously treated with a targeted drug, sorafenib lengthened progression-free survival against placebo, with a median of 10.8 against 5.8 months.",
    [line("decision-pfs-hr"), line("decision-pfs-median", {}, sameCurves)]),
  claim("decision-orr", "effect", dec, orr,
    "Responses occurred in 12.2% with sorafenib and 0.5% with placebo.", [line("decision-orr")]),
  claim("decision-os", "effect", dec, os,
    "Overall survival in DECISION did not differ significantly between sorafenib and placebo, with a hazard ratio of 0.80.",
    [line("decision-os-hr", imprecise)]),
  claim("decision-hfsr", "safety", dec, ae,
    "Hand-foot skin reaction affected 76.3% of people on sorafenib, and grade three reaction affected 20.3% against none on placebo.",
    [line("decision-hfsr", {}, undefined, "rate-description"),
      line("decision-hfsr-grade3", {}, "The same participants; grade three reactions are part of the any-grade figure.", "rate-description")]),
  safety("decision-dose-reduction", dec,
    "Adverse events led to dose reductions in 64.3% with sorafenib and 9.1% with placebo.", ["decision-dose-reduction"], ae, "randomized-comparison"),

  claim("cosmic-pfs", "effect", cosmic, pfs,
    "After earlier lenvatinib or sorafenib, cabozantinib lengthened progression-free survival against placebo, with a median of 11.0 against 1.9 months at the extended data cut.",
    [line("cosmic-pfs-hr", exploratory), line("cosmic-pfs-median", exploratory, sameCurves)]),
  claim("cosmic-orr", "effect", cosmic, orr,
    "Responses occurred in 15% with cabozantinib and none with placebo among the first hundred participants. This did not meet the trial's prespecified significance level.",
    [line("cosmic-orr")]),
  claim("cosmic-os", "effect", cosmic, os,
    "At the extended data cut, the hazard ratio for overall survival was 0.76 in favour of cabozantinib, with placebo participants able to cross over.",
    [line("cosmic-os-hr", { ...imprecise, ...exploratory })]),
  safety("cosmic-grade34", cosmic,
    "Grade three or four adverse events occurred in 62% with cabozantinib and 28% with placebo.", ["cosmic-grade34"], ae, "randomized-comparison"),
  safety("cosmic-serious", cosmic,
    "Serious treatment-related adverse events occurred in 16% with cabozantinib and 2% with placebo.", ["cosmic-serious"], ae, "randomized-comparison"),

  claim("l531-pfs", "effect", l531, pfs,
    "For progressive RET-mutant medullary thyroid cancer not previously treated with a kinase inhibitor, selpercatinib lengthened progression-free survival against cabozantinib or vandetanib, with a hazard ratio of 0.28.",
    [line("l531-pfs-hr", interim), line("l531-pfs-median", interim, sameCurves), line("l531-pfs-12m", interim, sameCurves)]),
  claim("l531-tffs", "effect", l531, efs,
    "In LIBRETTO-531 for progressive RET-mutant medullary thyroid cancer, selpercatinib prolonged treatment failure-free survival over cabozantinib or vandetanib (median not reached versus 13.9 months; hazard ratio 0.25, 95% CI 0.15 to 0.42, P < 0.001).",
    [line("l531-tffs-hr")]),
  claim("l531-orr", "effect", l531, orr,
    "Overall response was 69.4% with selpercatinib and 38.8% with cabozantinib or vandetanib.", [line("l531-orr")]),
  claim("l531-os", "effect", l531, os,
    "In the final overall survival analysis of LIBRETTO-531 for progressive RET-mutant medullary thyroid cancer, selpercatinib improved survival over cabozantinib or vandetanib (hazard ratio 0.34, 95% CI 0.19 to 0.59).",
    [line("l531-os-hr")]),
  safety("l531-dose-reduction", l531,
    "In LIBRETTO-531, adverse events led to dose reduction in 38.9% with selpercatinib versus 77.3% with cabozantinib or vandetanib.", ["l531-dose-reduction"], ae, "randomized-comparison"),
  safety("l531-discontinuation", l531,
    "Adverse events led 4.7% on selpercatinib and 26.8% on cabozantinib or vandetanib to stop treatment.", ["l531-discontinuation"], stop, "randomized-comparison"),
  claim("l531-tolerability", "effect", l531, qol,
    "People given selpercatinib spent less of their treatment time bothered a lot by side effects: 8% against 24%.",
    [line("l531-tolerability")]),

  claim("l001-orr-naive", "rate", l001Naive, orr,
    "In the single-arm LIBRETTO-001 trial, the response rate was 82.5% in RET-mutant medullary thyroid cancer without previous cabozantinib or vandetanib.",
    [line("l001-orr-naive", {}, undefined, "single-arm")]),
  claim("l001-orr-pretreated", "rate", l001Pre, orr,
    "In the single-arm LIBRETTO-001 trial, the response rate was 77.6% in RET-mutant medullary thyroid cancer previously treated with a multikinase inhibitor.",
    [line("l001-orr-pretreated", {}, undefined, "single-arm")]),
  claim("l001-pfs-pretreated", "rate", l001Pre, pfs,
    "In the previously treated LIBRETTO-001 group, median progression-free survival was 41.4 months. There was no control group.",
    [line("l001-pfs-pretreated", {}, undefined, "single-arm")]),
  safety("l001-hypertension", l001All,
    "In LIBRETTO-001 for RET-mutant medullary thyroid cancer, grade 3 or higher hypertension occurred in 21.6% of patients given selpercatinib.", ["l001-hypertension"], ae, "single-arm"),
  safety("l001-qt", l001All,
    "In LIBRETTO-001 for RET-mutant medullary thyroid cancer, grade 3 or higher QT interval prolongation occurred in 4.3% of patients given selpercatinib.", ["l001-qt"], ae, "single-arm"),

  claim("exam-pfs", "effect", exam, pfs,
    "In progressive metastatic medullary thyroid cancer, cabozantinib lengthened progression-free survival against placebo, with a median of 11.2 against 4.0 months.",
    [line("exam-pfs-hr"), line("exam-pfs-median", {}, sameCurves)]),
  claim("exam-orr", "effect", exam, orr,
    "Responses occurred in 28% with cabozantinib and none with placebo.", [line("exam-orr")]),
  claim("exam-os", "effect", exam, os,
    "The final overall survival analysis of EXAM did not show a significant difference between cabozantinib and placebo, with a hazard ratio of 0.85.",
    [line("exam-os-hr", imprecise), line("exam-os-median", {}, sameCurves)]),
  claim("exam-os-m918t", "effect", exam, os,
    "In an exploratory analysis, the survival hazard ratio with cabozantinib was 0.60 in tumours with the RET M918T mutation.",
    [line("exam-os-m918t-positive", { ...exploratory, subgroup: "Only tumours with the RET M918T mutation; not adjusted for multiple comparisons." }, undefined, "randomized-subgroup")]),
  safety("exam-grade34", exam,
    "Grade three or four adverse events occurred in 69% with cabozantinib and 33% with placebo.", ["exam-grade34"], ae, "randomized-comparison"),
  safety("exam-discontinuation", exam,
    "Adverse events led 16% on cabozantinib and 8% on placebo to stop treatment.", ["exam-discontinuation"], stop, "randomized-comparison"),

  claim("zeta-pfs", "effect", zeta, pfs,
    "In locally advanced or metastatic medullary thyroid cancer, vandetanib lengthened progression-free survival against placebo, with a hazard ratio of 0.46.",
    [line("zeta-pfs-hr")]),
  claim("zeta-os", "effect", zeta, os,
    "In ZETA for unresectable locally advanced or metastatic medullary thyroid cancer, overall survival was immature at data cutoff and showed no clear difference between vandetanib and placebo (hazard ratio 0.89, 95% CI 0.48 to 1.65).",
    [line("zeta-os-hr", { ...imprecise, immature: "The paper calls overall survival immature at this data cut." })]),
  safety("zeta-diarrhea", zeta, "Diarrhea occurred in 56% with vandetanib and 26% with placebo.", ["zeta-diarrhea"], ae, "randomized-comparison"),
  safety("zeta-qtc", zeta,
    "Protocol-defined QT prolongation developed in 8% of people given vandetanib; no torsades de pointes was reported in the trial.", ["zeta-qtc"]),
  safety("zeta-discontinuation", zeta,
    "Adverse events led 12% on vandetanib and 3% on placebo to stop treatment.", ["zeta-discontinuation"], stop, "randomized-comparison"),
  {
    id: "thy-vandetanib-boxed-qt", kind: "safety", situation: mtc, intervention: vandetanib, comparator: [],
    outcome: { endpoint: ae },
    statement: "The US label for vandetanib carries a boxed warning for QT prolongation, torsades de pointes and sudden death, and says not to use it with low calcium, potassium or magnesium or with long QT syndrome.",
    evidence: [{ direction: "supports", inference: "regulatory", quote: {
      label: "Caprelsa US prescribing information, boxed warning",
      url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e5721cb8-4185-47b9-bbb3-1c587e558a03",
      text: "WARNING: QT PROLONGATION, TORSADES DE POINTES, AND SUDDEN DEATH CAPRELSA can prolong the QT interval. Torsades de pointes and sudden death have occurred in patients receiving CAPRELSA. Do not use CAPRELSA in patients with hypocalcemia, hypokalemia, hypomagnesemia, or long QT syndrome.",
      checkedOn: "2026-12-11",
    } }],
  },
  {
    id: "thy-anaplastic-braf-v600e", kind: "practice", situation: { cancer: "anaplastic-thyroid-cancer" },
    intervention: ["dabrafenib", "trametinib"],
    statement: "Anaplastic thyroid cancer has a separate treatment pathway. The US label covers dabrafenib plus trametinib for locally advanced or metastatic disease when an FDA-approved test confirms BRAF V600E and there is no satisfactory local or regional treatment.",
    evidence: [{ direction: "supports", inference: "regulatory", quote: {
      label: "Tafinlar US prescribing information, section 1.5", checkedOn: "2026-12-12",
      url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=fee1e6b1-e1a5-4254-9f2e-a70e0f8dbdea",
      text: "TAFINLAR is indicated, in combination with trametinib, for the treatment of patients with locally advanced or metastatic anaplastic thyroid cancer (ATC) with BRAF V600E mutation, as detected by an FDA-approved test, and with no satisfactory locoregional treatment options",
    } }],
  },
  ...absenceClaims,
];
