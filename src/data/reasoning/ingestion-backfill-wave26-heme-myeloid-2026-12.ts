import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { first } from "./cml-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./mpn-treatment/bindings";
import { comfort1, proud } from "./mpn-treatment/situations";
import { maia } from "./myeloma-treatment/bindings";

function addition(...cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { bindings: [], claims: [], defeaters: [], cohorts };
}

const aml = addition(
  { id: "aml-morpho-itt", trial: "morpho", n: 356, description: "Adults randomised after engraftment in first remission from FLT3-ITD AML." },
  { id: "aml-morpho-detected", trial: "morpho", n: 180, containedIn: "aml-morpho-itt",
    description: "FLT3-ITD residual disease detected in marrow before or after transplant, before randomisation." },
  { id: "aml-morpho-undetected", trial: "morpho", n: 176, containedIn: "aml-morpho-itt",
    description: "No detectable FLT3-ITD residual disease around transplant in the randomised comparison." },
  { id: "aml-morpho-safety", trial: "morpho", n: 355, containedIn: "aml-morpho-itt",
    description: "MORPHO participants who took study drug, grouped by treatment received." },
);
const all = addition(
  { id: "all-esphall-randomised", trial: "esphall", n: 90,
    description: "EsPhALL2004 good-risk children assigned intermittent imatinib or no imatinib after induction." },
  { id: "all-esphall-treated", trial: "esphall", n: 89, containedIn: "all-esphall-randomised",
    description: "Good-risk children analysed by actual treatment, including 12 who crossed to imatinib." },
);
const mpn = addition(
  { id: "mpn-proud-pv-safety", trial: "proud-pv", n: 254, containedIn: "mpn-proud-pv-12m",
    description: "All patients treated in PROUD-PV, including follow-up in CONTINUATION-PV for those who entered." },
  { id: "mpn-comfort1-safety", trial: "comfort-i", containedIn: "mpn-comfort-1-itt",
    description: "COMFORT-I safety population, 155 on initial ruxolitinib and 151 on placebo before crossover or discontinuation." },
);
const cml = addition(
  { id: "cml-enestnd-under-60", trial: "cml-enestnd", containedIn: "cml-enestnd", description: "ENESTnd participants younger than 60 at baseline." },
  { id: "cml-enestnd-60-plus", trial: "cml-enestnd", containedIn: "cml-enestnd", description: "ENESTnd participants aged 60 or older at baseline." },
);
const myeloma = addition(
  { id: "mm-maia-lt70", trial: "maia", containedIn: "mm-maia", description: "MAIA participants younger than 70 at baseline." },
  { id: "mm-maia-70-74", trial: "maia", containedIn: "mm-maia", description: "MAIA participants aged 70 to 74 at baseline." },
  { id: "mm-maia-ge75", trial: "maia", containedIn: "mm-maia", description: "MAIA participants aged 75 or older at baseline." },
  { id: "mm-maia-ge80", trial: "maia", containedIn: "mm-maia-ge75", description: "MAIA participants aged 80 or older at baseline." },
);

export const wave26HemeMyeloidBackfill: Record<string, SliceAddition> = {
  "aml-mds-treatment": aml,
  "all-treatment": all,
  "mpn-treatment": mpn,
  "cml-treatment": cml,
  "myeloma-treatment": myeloma,
};

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
const os = "overall-survival";
const dfs = "disease-free-survival";
const rfs = "recurrence-free-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";
const imprecise = "The confidence interval includes no difference.";

function report(slice: SliceAddition, prefix: string, population: Situation, arms: Arms) {
  return (key: string, endpoint: Endpoint, statement: string, limitation: string,
    inference: Line["inference"] = "rate-description", applicability?: Line["applicability"], companion?: Line) => {
    const id = prefix + key;
    slice.bindings.push({ result: id, population, endpoint, comparatorKind: "active", ...arms });
    slice.claims.push({
      id, statement, situation: population, outcome: { endpoint },
      intervention: arms.intervention, comparator: arms.comparator, regimen: arms.regimen,
      kind: endpoint === ae || endpoint === stop ? "safety" : inference.startsWith("randomized") ? "effect" : "rate",
      evidence: [{ result: id, direction: "supports", inference, applicability }, ...(companion ? [companion] : [])],
    });
    slice.defeaters.push({
      id: id + "-limit", status: "open", kind: "undercutting",
      target: { claim: id }, basis: { result: id }, statement: limitation,
    });
  };
}

const morpho = report(aml, "aml-morpho-", {
  cancer: "aml", amlSetting: ["first-remission"], flt3Status: ["itd-positive"],
}, { intervention: ["gilteritinib"], comparator: [], comparatorKind: "placebo", regimen: "Maintenance after allogeneic transplant and engraftment" });
const power = "The primary analysis had fewer events than planned. A benefit remains possible but the result missed the prespecified threshold.";
const gatekeeping = "The primary relapse-free survival test missed its threshold, so the protocol treated overall survival as exploratory.";
const withinStratum = "Each P value compares arms within a subgroup. Neither tests whether the treatment effect differs by residual disease status. The authors made no adjustment for multiple subgroup analyses.";
const treated = "The analysis grouped patients by treatment received. One person assigned placebo took gilteritinib and one assigned gilteritinib took no study drug.";
const disposition = "The disposition figure uses the randomised groups. Its denominators differ from the safety analysis.";
morpho("rfs", rfs, "MORPHO did not establish that gilteritinib reduced relapse or death compared with placebo after transplant.",
  power, "randomized-comparison", { imprecise });
morpho("rfs-2y", rfs, "At two years, an estimated 77.2% on gilteritinib and 69.9% on placebo were alive without relapse.",
  power);
morpho("os", os, "Overall survival did not clearly differ between gilteritinib and placebo after transplant.",
  gatekeeping, "randomized-comparison", { analysis: gatekeeping, imprecise });
// Pair the prespecified strata without interpreting either within-stratum P value as an interaction.
morpho("rfs-detected", rfs, "Relapse-free survival favoured gilteritinib when residual disease was detectable around transplant. The comparison was inconclusive when it was undetectable.",
  withinStratum, "randomized-subgroup", {}, {
    result: "aml-morpho-rfs-undetected", direction: "supports", inference: "randomized-subgroup",
    applicability: { imprecise }, overlapNote: "These are disjoint residual disease strata of the same randomised trial.",
  });
morpho("rfs-undetected", rfs, "Without detectable residual disease around transplant, relapse-free survival did not clearly differ between arms.",
  withinStratum, "randomized-subgroup", { imprecise });
morpho("severe", ae, "Grade 3 or higher adverse events affected 82% on gilteritinib and 53.1% on placebo.",
  treated);
morpho("neutrophils", ae, "The proportion with a low neutrophil count of grade 3 or higher was 36% on gilteritinib and 13% on placebo.",
  treated);
morpho("platelets", ae, "The proportion with a low platelet count of grade 3 or higher was 21.3% on gilteritinib and 11.3% on placebo.",
  treated);
morpho("anaemia", ae, "The proportion with anaemia of grade 3 or higher was 9.6% on gilteritinib and 7.9% on placebo.",
  treated);
morpho("wbc", ae, "The proportion with a low white cell count of grade 3 or higher was 10.1% on gilteritinib and 1.7% on placebo.",
  treated);
morpho("alt", ae, "The proportion with raised ALT of grade 3 or higher was 6.2% on gilteritinib and 4.5% on placebo.",
  treated);
morpho("ast", ae, "The proportion with raised AST of grade 3 or higher was 6.2% on gilteritinib and 3.4% on placebo.",
  treated);
morpho("hypertension", ae, "The proportion with high blood pressure of grade 3 or higher was 6.2% on gilteritinib and 3.4% on placebo.",
  treated);
morpho("cpk", ae, "The proportion with raised creatine phosphokinase of grade 3 or higher was 7.9% on gilteritinib and 0.6% on placebo.",
  treated);
morpho("stop", stop, "Adverse events led 17.4% assigned gilteritinib and 5.6% assigned placebo to stop maintenance.",
  disposition);

const backbone = { kind: "strategy", id: "frontline-chemotherapy" } as const;
const esphall = report(all, "all-esphall-", { cancer: "all-paediatric-ph-positive" }, {
  intervention: ["imatinib", backbone], comparator: [backbone], regimen: "EsPhALL2004 good-risk post-induction comparison",
});
const earlyClosure = "Enrolment stopped early. Some children assigned chemotherapy alone received imatinib, and the trial could not rule out benefit or harm.";
const transplant = "Transplantation was common. The two analyses use the same children and differ in how they count follow-up after transplant.";
const asTreated = "The table groups children by treatment received. Some children crossed over, so the original randomisation no longer protects the comparison.";
esphall("dfs-4y", dfs, "Four-year disease-free survival was estimated at 72.9% with imatinib and 61.7% without it in the good-risk group.",
  earlyClosure);
esphall("dfs-hr", dfs, "The unadjusted comparison did not establish a difference in disease-free survival with imatinib in the good-risk group.",
  earlyClosure, "randomized-comparison", { imprecise });
esphall("dfs-adjusted", dfs, "After adjustment for residual disease, the comparison did not establish a difference in disease-free survival with imatinib in the good-risk group.",
  earlyClosure, "randomized-comparison", { imprecise });
esphall("os-4y", os, "Four-year overall survival was estimated at 85.1% with imatinib and 72.9% without it in the good-risk group.",
  earlyClosure);
esphall("os-hr", os, "The unadjusted comparison did not establish a difference in overall survival with imatinib in the good-risk group.",
  earlyClosure, "randomized-comparison", { imprecise });
esphall("os-adjusted", os, "After adjustment for residual disease, the comparison did not establish a difference in overall survival with imatinib in the good-risk group.",
  earlyClosure, "randomized-comparison", { imprecise });
esphall("dfs-2y-censored", dfs, "Censoring at transplant, estimated two-year disease-free survival was 81.2% with imatinib and 65.4% without it.",
  transplant);
esphall("dfs-2y-uncensored", dfs, "Without censoring at transplant, estimated two-year disease-free survival was 78.9% with imatinib and 67.6% without it.",
  transplant);
esphall("serious", ae, "In the good-risk group, serious adverse events affected 16 of 58 children who took imatinib and 10 of 31 who did not.",
  asTreated);
esphall("infection", ae, "In the good-risk group, serious infections affected 7 of 58 children who took imatinib and 5 of 31 who did not.",
  asTreated);

const pv = report(mpn, "mpn-proud-pv-", proud, {
  intervention: arms.proud.intervention, comparator: [{ kind: "strategy", id: "hydroxyurea-then-best-available-treatment" }],
});
const extension = "Safety follow-up covered all treated patients. The control arm could switch from hydroxyurea to another available treatment after the first year.";
pv("any", ae, "Across the trial and extension, 116 of 127 patients on ropeginterferon and 117 of 127 controls had at least one adverse event.",
  extension);
pv("serious", ae, "Across the trial and extension, 30 of 127 patients on ropeginterferon and 32 of 127 controls had a serious adverse event.",
  extension);
pv("serious-related", ae, "Across the trial and extension, 4 of 127 patients on ropeginterferon and 5 of 127 controls had a serious treatment-related event.",
  extension);
pv("related", ae, "Across the trial and extension, 100 of 127 patients on ropeginterferon and 100 of 127 controls had a treatment-related event.",
  extension);
pv("grade3", ae, "Across the trial and extension, 21 of 127 patients on ropeginterferon and 20 of 127 controls had a grade 3 treatment-related event.",
  extension);
pv("grade4", ae, "Across the trial and extension, 1 of 127 patients on ropeginterferon and 0 of 127 controls had a grade 4 treatment-related event.",
  extension);
pv("fatal", ae, "Across the trial and extension, 0 of 127 patients on ropeginterferon and 1 of 127 controls had a grade 5 treatment-related event.",
  extension);
pv("severe", ae, "Across the trial and extension, 21 of 127 patients on ropeginterferon and 21 of 127 controls had a treatment-related event of grade 3 or higher.",
  extension);
pv("stop", stop, "Across the trial and extension, 13 of 127 patients on ropeginterferon and 4 of 127 controls had a treatment-related event leading to discontinuation.",
  extension);
pv("thrombosis", ae, "Across the trial and extension, 4 of 127 patients on ropeginterferon and 5 of 127 controls had a major thromboembolic event.",
  extension);

const comfort = report(mpn, "mpn-comfort1-", comfort1, { ...arms.comfort1, comparatorKind: "placebo" });
const exposure = "Patients spent much longer on ruxolitinib. The placebo column stops at crossover and excludes later events on ruxolitinib. These are descriptive safety figures.";
const attribution = exposure + " Timing alone cannot establish drug causation.";
const switching = "Many participants switched from placebo to ruxolitinib. The comparison follows the original groups regardless of switching.";
comfort("median", os, "In COMFORT-I for myelofibrosis, median survival was unreached with ruxolitinib and 200 weeks for all patients assigned placebo.",
  switching, "randomized-comparison");
comfort("deaths", os, "In COMFORT-I for myelofibrosis, 69 patients assigned ruxolitinib and 82 assigned placebo died.",
  switching);
comfort("risk", os, "In COMFORT-I, the authors described nonsignificant trends towards longer survival with ruxolitinib versus placebo in both intermediate-2 and high-risk myelofibrosis.",
  "The text gives no interaction test. Separate trends cannot establish a difference between risk groups.", "randomized-subgroup");
comfort("cellulitis", ae, "In COMFORT-I, rates of grade 3 or 4 cellulitis per 100 patient-years were 0.4 on initial ruxolitinib and zero during placebo exposure.",
  exposure);
comfort("upper", ae, "In COMFORT-I, rates of grade 3 or 4 upper respiratory tract infection per 100 patient-years were zero on initial ruxolitinib and 1 during placebo exposure.",
  exposure);
comfort("stop-5y", stop, "Adverse events led 50 of 155 patients starting ruxolitinib and 19 of 151 taking placebo to stop treatment.",
  exposure);
comfort("fatal-5y", ae, "Fatal treatment-emergent events affected 18.1% starting ruxolitinib and 7.3% during placebo exposure.",
  attribution);
comfort("uti-severe-5y", ae, "Rates of grade 3 or 4 urinary tract infection per 100 patient-years were 1 on initial ruxolitinib and 1 during placebo exposure.",
  exposure);
comfort("pneumonia-severe-5y", ae, "Rates of grade 3 or 4 pneumonia per 100 patient-years were 5.1 on initial ruxolitinib and 7.8 during placebo exposure.",
  exposure);
comfort("sinusitis-severe-5y", ae, "Rates of grade 3 or 4 sinusitis per 100 patient-years were 0.2 on initial ruxolitinib and 1 during placebo exposure.",
  exposure);
comfort("sepsis-severe-5y", ae, "Rates of grade 3 or 4 sepsis per 100 patient-years were 1.7 on initial ruxolitinib and 1 during placebo exposure.",
  exposure);

// The two dose comparisons share the imatinib arm. Five- and ten-year landmarks remain distinct.
const nominal = "The two doses share an imatinib control. The authors reported nominal tests without adjustment for multiple comparisons.";
const risk = "The report does not identify these comparisons as prespecified. The rates cannot establish that treatment effects differ between subgroups.";
const core = "The laboratory results cover the core treatment period. Survival follow-up also includes the extension.";
for (const dose of [300, 400]) {
  const lower = dose === 300;
  const enest = report(cml, "cml-enestnd-" + dose + "-", first, {
    intervention: [{ kind: "drug", id: "nilotinib", qualifier: dose + "-mg-twice-daily" }], comparator: ["imatinib"],
  });
  const drug = "nilotinib " + dose + " mg twice daily";
  enest("pfs-hr-10y", pfs, `At final follow-up, progression-free survival did not clearly differ between ${drug} and imatinib.`,
    nominal, "randomized-comparison", { imprecise });
  for (const [key, stratum, treated, control] of [
    ["low", "with low Sokal risk", lower ? 94.7 : 94.1, 98.8],
    ["intermediate", "with intermediate Sokal risk", lower ? 88 : 89.6, 84.3],
    ["high", "with high Sokal risk", lower ? 76.5 : 85.9, 78.9],
    ["under-60", "younger than 60", lower ? 92.7 : 94.5, 89.7],
    ["60-plus", "aged 60 or older", lower ? 67 : 69.4, 83.4],
  ]) {
    enest(key + "-os-10y", os, `For patients ${stratum}, estimated ten-year survival was ${treated}% with ${drug} and ${control}% with imatinib.`,
      risk, "rate-description", { subgroup: risk });
  }
  enest("glucose-10y", ae, `Grade 3 or 4 glucose elevations occurred in ${lower ? 8.6 : 7.6}% on ${drug} and 0.4% on imatinib.`, core);
  enest("lipase-10y", ae, `Grade 3 or 4 lipase elevations occurred in ${lower ? 10.4 : 10.8}% on ${drug} and 4.3% on imatinib.`, core);
}

const { situation, ...maiaArms } = maia;
const maiaFinal = report(myeloma, "mm-maia-final-", situation, maiaArms);
const exploratory = "The authors treated all subgroup analyses as exploratory. With multiple tests, an isolated signal may arise by chance and a null test cannot establish identical effects.";
const ageBands = "These age bands were analysed after the fact. The oldest group is also included in the group aged 75 or older. The overall age interaction was inconclusive.";
const collection = "In the extension, the team collected reasons for stopping and information on deaths. It did not collect a complete new adverse-event history.";
const related = collection + " One control death from an adverse event lacked a treatment attribution.";
const deathWindow = "This window includes deaths already counted in the full study, so the two counts must not be added.";
maiaFinal("os-interaction-sex", os, "MAIA found no clear interaction between treatment and sex for overall survival (P = 0.73).",
  exploratory, "rate-description", { analysis: exploratory });
maiaFinal("os-interaction-age", os, "MAIA found no clear interaction between treatment and age for overall survival (P = 0.92).",
  exploratory, "rate-description", { analysis: exploratory });
maiaFinal("os-interaction-race", os, "MAIA found no clear interaction between treatment and race for overall survival (P = 0.35).",
  exploratory, "rate-description", { analysis: exploratory });
maiaFinal("os-interaction-region", os, "MAIA found no clear interaction between treatment and region for overall survival (P = 0.3).",
  exploratory, "rate-description", { analysis: exploratory });
maiaFinal("os-interaction-renal", os, "MAIA found no clear interaction between treatment and baseline renal function for overall survival (P = 0.11).",
  exploratory, "rate-description", { analysis: exploratory });
maiaFinal("os-interaction-hepatic", os, "The exploratory test suggested that the overall survival comparison varied with baseline liver function (interaction P = 0.041).",
  exploratory, "rate-description", { analysis: exploratory });
maiaFinal("os-interaction-iss-i", os, "MAIA found no clear interaction between treatment and ISS stage I for overall survival (P = 0.55).",
  exploratory, "rate-description", { analysis: exploratory });
maiaFinal("os-interaction-iss-ii", os, "MAIA found no clear interaction between treatment and ISS stage II for overall survival (P = 0.74).",
  exploratory, "rate-description", { analysis: exploratory });
maiaFinal("os-interaction-type", os, "MAIA found no clear interaction between treatment and type of multiple myeloma for overall survival (P = 0.24).",
  exploratory, "rate-description", { analysis: exploratory });
maiaFinal("os-interaction-cytogenetics", os, "MAIA found no clear interaction between treatment and cytogenetic risk at study entry for overall survival (P = 0.97).",
  exploratory, "rate-description", { analysis: exploratory });
maiaFinal("os-interaction-ecog-0", os, "MAIA found no clear interaction between treatment and ECOG performance status score of 0 for overall survival (P = 0.64).",
  exploratory, "rate-description", { analysis: exploratory });
maiaFinal("os-interaction-ecog-1", os, "MAIA found no clear interaction between treatment and ECOG performance status score of 1 for overall survival (P = 0.82).",
  exploratory, "rate-description", { analysis: exploratory });
maiaFinal("os-median-lt70", os, "Neither group reached median overall survival among patients under 70.",
  ageBands, "rate-description", { analysis: ageBands, subgroup: ageBands });
maiaFinal("os-median-70-74", os, "Among patients aged 70 to under 75, median overall survival was not reached with D-Rd and was 77.6 months with Rd.",
  ageBands, "rate-description", { analysis: ageBands, subgroup: ageBands });
maiaFinal("os-median-ge75", os, "Among patients aged 75 or older, median overall survival was 72.3 months with D-Rd and 54.8 months with Rd.",
  ageBands, "rate-description", { analysis: ageBands, subgroup: ageBands });
maiaFinal("os-median-ge80", os, "Among patients aged 80 or older, median overall survival was 67.6 months with D-Rd and 48.9 months with Rd.",
  ageBands, "rate-description", { analysis: ageBands, subgroup: ageBands });
maiaFinal("stop", stop, "Adverse events led 60 of 364 patients taking D-Rd and 94 of 365 taking Rd to stop treatment.",
  collection);
maiaFinal("fatal", ae, "An adverse event was the primary cause of death for 44 of 364 patients on D-Rd and 40 of 365 on Rd.",
  related);
maiaFinal("related", ae, "Investigators attributed a fatal adverse event to treatment for 14 of 364 patients on D-Rd and 10 of 365 on Rd.",
  related);
maiaFinal("fatal-30d", ae, "An adverse event was the primary cause of death within 30 days of the last dose for 29 of 364 patients on D-Rd and 32 of 365 on Rd.",
  deathWindow);
maiaFinal("related-30d", ae, "Investigators attributed a fatal event within 30 days of the last dose to treatment for 11 of 364 patients on D-Rd and 10 of 365 on Rd.",
  deathWindow);
