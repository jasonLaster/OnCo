// Pool 25. The neoadjuvant trials describe response at surgery and toxicity
// before surgery. None assigned treatment on the basis of residual disease.
import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import results from "../paper-results-fulltext-pool25-breast-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { NEOADJUVANT } from "./hr-positive-cdk46/situations";
import { advanced } from "./metastatic-hrpos/situations";

type Arm = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay"> & {
  situation: Situation;
};
const monarch: Arm = {
  situation: { ...advanced, phase: ["metastatic-first-line"] },
  intervention: ["abemaciclib"], comparatorKind: "placebo",
  regimen: "Abemaciclib or placebo added to anastrozole or letrozole",
};
const keynote: Arm = {
  situation: NEOADJUVANT, intervention: ["pembrolizumab"], comparatorKind: "placebo",
  regimen: "Pembrolizumab or placebo with paclitaxel followed by anthracycline and cyclophosphamide",
};
// The available CPS bands only represent the cut at ten exactly. Keep the
// other cutoffs in the subgroup definition, claim and nested cohorts.
const cps: Arm = { ...keynote, assay: "PD-L1 IHC 22C3 pharmDx (CPS)" };
const her2: Situation = { cancer: "breast-cancer", phase: ["neoadjuvant"], receptorStatus: ["her2-positive"] };
const kn: Arm = {
  situation: her2, intervention: ["kn026", "hb1801"], comparatorKind: "active",
  comparator: ["trastuzumab", "pertuzumab", "docetaxel"],
  regimen: "Anbenitamab plus HB1801 versus trastuzumab, pertuzumab and docetaxel, with optional carboplatin in either arm",
};
function schedule(regimen: string, hormoneReceptor?: Situation["hormoneReceptor"]): Arm {
  return {
    situation: hormoneReceptor ? { ...her2, hormoneReceptor } : her2,
    intervention: ["tqb2102"], comparatorKind: "none", regimen,
  };
}
const arms = {
  monarch, keynote, cps,
  cpsTen: { ...cps, situation: { ...NEOADJUVANT, pdl1Cps: ["10-or-more"] } },
  kn,
  knpos: { ...kn, situation: { ...her2, hormoneReceptor: ["positive"] } },
  knneg: { ...kn, situation: { ...her2, hormoneReceptor: ["negative"] } },
  kncb: {
    ...kn, situation: { ...her2, neoadjuvantPlatinum: ["given"] },
    intervention: ["kn026", "hb1801", "carboplatin"],
    comparator: ["trastuzumab", "pertuzumab", "docetaxel", "carboplatin"],
    regimen: "Anbenitamab plus HB1801 versus trastuzumab, pertuzumab and docetaxel, both with carboplatin",
  },
  knnocb: {
    ...kn, situation: { ...her2, neoadjuvantPlatinum: ["not-given"] },
    regimen: "Anbenitamab plus HB1801 versus trastuzumab, pertuzumab and docetaxel without carboplatin",
  },
  tqb1: schedule("TQB2102 6.0 mg/kg every three weeks for six cycles"),
  tqb1Pos: schedule("TQB2102 6.0 mg/kg every three weeks for six cycles", ["positive"]),
  tqb1Neg: schedule("TQB2102 6.0 mg/kg every three weeks for six cycles", ["negative"]),
  tqb2: schedule("TQB2102 6.0 mg/kg every three weeks for eight cycles"),
  tqb2Pos: schedule("TQB2102 6.0 mg/kg every three weeks for eight cycles", ["positive"]),
  tqb2Neg: schedule("TQB2102 6.0 mg/kg every three weeks for eight cycles", ["negative"]),
  tqb3: schedule("TQB2102 7.5 mg/kg every three weeks for six cycles"),
  tqb3Pos: schedule("TQB2102 7.5 mg/kg every three weeks for six cycles", ["positive"]),
  tqb3Neg: schedule("TQB2102 7.5 mg/kg every three weeks for six cycles", ["negative"]),
  tqb4: schedule("TQB2102 7.5 mg/kg every three weeks for eight cycles"),
  tqb4Pos: schedule("TQB2102 7.5 mg/kg every three weeks for eight cycles", ["positive"]),
  tqb4Neg: schedule("TQB2102 7.5 mg/kg every three weeks for eight cycles", ["negative"]),
} satisfies Record<string, Arm>;

const limits = {
  initial: "The trial enrolled postmenopausal women starting systemic treatment for advanced disease.",
  central: "The blinded review reassessed the same participants as the investigators.",
  crude: "These counts do not account for different lengths of follow-up.",
  response: "The response rate includes unconfirmed responses and does not describe how long shrinkage lasted.",
  exposure: "This comparison includes treated patients only. Treatment duration differed between groups.",
  deaths: "Deaths in this safety window can have causes other than the study drugs.",
  pathology: "The pathologist assessed response at surgery. Longer-term outcomes were immature at this analysis.",
  definition: "This secondary definition differs from the trial’s primary definition of complete response.",
  strata: "These subgroup estimates do not establish that the treatment effect differs between groups.",
  crosses: "The interval includes no difference. These estimates do not establish an interaction.",
  posthoc: "The investigators examined this cutoff after seeing the data. The subgroup overlaps the other positive score groups.",
  neoSafety: "These events cover the period before surgery. The safety analysis included patients who received a trial drug or underwent surgery.",
  immune: "Investigators recorded events of possible immune origin regardless of whether they attributed them to treatment.",
  historical: "The test used an assumed historical response rate. Patients entered the dose groups at different times.",
  small: "These small hormone receptor subgroups cannot establish which patients benefit more.",
  schedule: "Duration was randomised within each dose. The dose groups enrolled sequentially.",
  combination: "The trial changed both the antibody and the taxane, so it cannot isolate the contribution of either drug.",
  secondary: "This secondary assessment differs from the primary blinded pathology review.",
  platinum: "Investigators selected carboplatin use before randomisation. These strata cannot isolate its effect.",
  tableSafety: "These are events attributed to treatment during the preoperative phase, with optional carboplatin in either group.",
  discordance: "The prose gives higher counts than the table for this grade. This result uses the separate grade columns.",
};

type Row = [result: string, arm: keyof typeof arms, endpoint: Endpoint, statement: string, limit: keyof typeof limits];
const byId = new Map(Object.values(results).flat().map(r => [r.id, r]));

function compile(rows: Row[], cohorts: SliceAddition["cohorts"]): SliceAddition {
  const slice: SliceAddition = { cohorts, bindings: [], claims: [], defeaters: [] };
  for (const [result, arm, endpoint, statement, limit] of rows) {
    const r = byId.get(result)!;
    const { situation, ...treatment }: Arm = arms[arm];
    const single = treatment.comparatorKind === "none";
    const subgroup = "subgroup" in r ? r.subgroup : undefined;
    const safety = r.endpointType === "safety";
    const inference = single ? "single-arm" : safety ? "rate-description" : subgroup ? "randomized-subgroup" : "randomized-comparison";
    const applicability: Record<string, string> = {};
    if (subgroup && !("prespecified" in subgroup && subgroup.prespecified)) {
      applicability.subgroup = "The report does not establish prespecification of this subgroup analysis.";
    }
    if ("analysis" in r && (r.analysis === "exploratory" || r.analysis === "post-hoc")) {
      applicability.analysis = limits[limit];
    }
    const id = result + "-claim";
    const kind: ClaimInput["kind"] = safety ? "safety" : r.kind === "observed-proportion" || r.kind === "reported-percentage" ? "rate" : "effect";
    slice.bindings.push({ result, population: situation, endpoint, ...treatment });
    slice.claims.push({
      id, kind, statement, situation, outcome: endpoint === "progression-free-survival" ? { endpoint, timeOrigin: "randomization" } : { endpoint },
      intervention: treatment.intervention, comparator: treatment.comparator, regimen: treatment.regimen, assay: treatment.assay,
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    slice.defeaters.push({
      id: result + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: single ? "This schedule has no concurrent standard treatment control. " + limits[limit] : limits[limit],
    });
  }
  return slice;
}

const monarchRows: Row[] = [
  ["p25-br-m3-median", "monarch", "progression-free-survival", "In MONARCH 3, median time to progression or death was 28.18 months with abemaciclib and 14.76 months with placebo, each added to an aromatase inhibitor.", "initial"],
  ["p25-br-m3-central", "monarch", "progression-free-survival", "On blinded central review in MONARCH 3, the hazard ratio for progression or death with abemaciclib versus placebo added to an aromatase inhibitor was 0.465 (95% CI 0.339 to 0.636).", "central"],
  ["p25-br-m3-events", "monarch", "progression-free-survival", "In MONARCH 3, progression or death occurred in 138 of 328 patients assigned abemaciclib and 108 of 165 assigned placebo on the same endocrine treatment.", "crude"],
  ["p25-br-m3-orr", "monarch", "objective-response", "In MONARCH 3 overall, objective response occurred in 163 of 328 with abemaciclib and 61 of 165 with placebo, each with an aromatase inhibitor.", "response"],
  ["p25-br-m3-orr-measurable", "monarch", "objective-response", "In MONARCH 3 among patients with measurable disease, objective response occurred in 163 of 267 with abemaciclib and 60 of 132 with placebo, each with an aromatase inhibitor.", "response"],
  ["p25-br-m3-any", "monarch", "adverse-event", "In MONARCH 3, 323 of 327 patients taking abemaciclib and 152 of 161 taking placebo experienced any adverse event while on study treatment.", "exposure"],
  ["p25-br-m3-grade3", "monarch", "adverse-event", "In MONARCH 3, 169 of 327 patients taking abemaciclib and 36 of 161 taking placebo experienced a grade 3 adverse event while on study treatment.", "exposure"],
  ["p25-br-m3-grade4", "monarch", "adverse-event", "In MONARCH 3, 22 of 327 patients taking abemaciclib and 4 of 161 taking placebo experienced a grade 4 adverse event while on study treatment.", "exposure"],
  ["p25-br-m3-diarrhoea", "monarch", "adverse-event", "In MONARCH 3, 269 of 327 patients taking abemaciclib and 52 of 161 taking placebo experienced diarrhoea while on study treatment.", "exposure"],
  ["p25-br-m3-diarrhoea-g3", "monarch", "adverse-event", "In MONARCH 3, 31 of 327 patients taking abemaciclib and 2 of 161 taking placebo experienced grade 3 diarrhoea while on study treatment.", "exposure"],
  ["p25-br-m3-neutropenia", "monarch", "adverse-event", "In MONARCH 3, 143 of 327 patients taking abemaciclib and 3 of 161 taking placebo experienced neutropenia while on study treatment.", "exposure"],
  ["p25-br-m3-neutropenia-g3", "monarch", "adverse-event", "In MONARCH 3, 72 of 327 patients taking abemaciclib and 1 of 161 taking placebo experienced grade 3 neutropenia while on study treatment.", "exposure"],
  ["p25-br-m3-neutropenia-g4", "monarch", "adverse-event", "In MONARCH 3, 6 of 327 patients taking abemaciclib and 1 of 161 taking placebo experienced grade 4 neutropenia while on study treatment.", "exposure"],
  ["p25-br-m3-fatigue", "monarch", "adverse-event", "In MONARCH 3, 135 of 327 patients taking abemaciclib and 54 of 161 taking placebo experienced fatigue while on study treatment.", "exposure"],
  ["p25-br-m3-anaemia-g3", "monarch", "adverse-event", "In MONARCH 3, 23 of 327 patients taking abemaciclib and 2 of 161 taking placebo experienced grade 3 anaemia while on study treatment.", "exposure"],
  ["p25-br-m3-leukopenia-g3", "monarch", "adverse-event", "In MONARCH 3, 27 of 327 patients taking abemaciclib and 0 of 161 taking placebo experienced grade 3 leukopenia while on study treatment.", "exposure"],
  ["p25-br-m3-alt-g3", "monarch", "adverse-event", "In MONARCH 3, 20 of 327 patients taking abemaciclib and 3 of 161 taking placebo experienced a grade 3 ALT increase while on study treatment.", "exposure"],
  ["p25-br-m3-vte", "monarch", "adverse-event", "In MONARCH 3, 20 of 327 patients on abemaciclib and 1 of 161 on placebo had a venous thromboembolic event.", "exposure"],
  ["p25-br-m3-reduce", "monarch", "adverse-event", "In MONARCH 3, 152 of 327 patients on abemaciclib and 10 of 161 on placebo had the dose of abemaciclib or placebo reduced because of an adverse event.", "exposure"],
  ["p25-br-m3-stop-any", "monarch", "treatment-discontinuation", "In MONARCH 3, 82 of 327 patients on abemaciclib and 7 of 161 on placebo stopped at least one study drug because of an adverse event.", "exposure"],
  ["p25-br-m3-stop-all", "monarch", "treatment-discontinuation", "In MONARCH 3, 54 of 327 patients on abemaciclib and 5 of 161 on placebo stopped all study treatment because of an adverse event.", "exposure"],
  ["p25-br-m3-deaths", "monarch", "adverse-event", "In MONARCH 3, 15 of 327 patients on abemaciclib and 3 of 161 on placebo died during therapy or within 30 days of stopping it.", "deaths"],
];

const keynoteRows: Row[] = [
  ["p25-br-k756-pcr", "keynote", "pathologic-complete-response", "At surgery in KEYNOTE-756, 154 of 635 patients assigned pembrolizumab plus chemotherapy and 100 of 643 assigned placebo plus chemotherapy had no invasive cancer in the breast or nodes, an estimated difference of 8.5 percentage points (95% CI 4.2 to 12.8).", "pathology"],
  ["p25-br-k756-strict", "keynote", "pathologic-complete-response", "In KEYNOTE-756, 21.3% with pembrolizumab and 12.8% with placebo, each added to chemotherapy, had no invasive or in situ cancer in the breast and no nodal disease at surgery.", "definition"],
  ["p25-br-k756-breast", "keynote", "pathologic-complete-response", "In KEYNOTE-756, 29.4% with pembrolizumab and 18.2% with placebo, each added to chemotherapy, had no invasive cancer in the breast regardless of nodal status at surgery.", "definition"],
  ["p25-br-k756-er-low", "keynote", "pathologic-complete-response", "In KEYNOTE-756 with ER positivity below 10%, pathologic complete response occurred in 19 of 34 with pembrolizumab and 13 of 43 with placebo, both with chemotherapy.", "strata"],
  ["p25-br-k756-er-high", "keynote", "pathologic-complete-response", "In KEYNOTE-756 with ER positivity at least 10%, pathologic complete response occurred in 135 of 601 with pembrolizumab and 87 of 600 with placebo, both with chemotherapy.", "strata"],
  ["p25-br-k756-cps-neg", "cps", "pathologic-complete-response", "In KEYNOTE-756 patients with PD-L1 CPS below 1, the estimated difference in pathologic complete response with pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 4.5 percentage points (95% CI -0.4 to 10.1).", "crosses"],
  ["p25-br-k756-cps-pos", "cps", "pathologic-complete-response", "In KEYNOTE-756 patients with PD-L1 CPS at least 1, the estimated difference in pathologic complete response with pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 9.8 percentage points (95% CI 4.4 to 15.2).", "strata"],
  ["p25-br-k756-cps-ten", "cpsTen", "pathologic-complete-response", "In KEYNOTE-756 patients with PD-L1 CPS at least 10, the estimated difference in pathologic complete response with pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 13.2 percentage points (95% CI 4.9 to 21.4).", "strata"],
  ["p25-br-k756-cps-twenty", "cps", "pathologic-complete-response", "In KEYNOTE-756 patients with PD-L1 CPS at least 20, the estimated difference in pathologic complete response with pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 17.4 percentage points (95% CI 5.1 to 29.1).", "posthoc"],
  ["p25-br-k756-any", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 634 of 634 patients on pembrolizumab and 638 of 642 on placebo, each with chemotherapy, had adverse events.", "neoSafety"],
  ["p25-br-k756-severe", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 381 of 634 patients on pembrolizumab and 350 of 642 on placebo, each with chemotherapy, had grade 3 or higher adverse events.", "neoSafety"],
  ["p25-br-k756-related", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 624 of 634 patients on pembrolizumab and 633 of 642 on placebo, each with chemotherapy, had treatment-related adverse events.", "neoSafety"],
  ["p25-br-k756-related-severe", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 333 of 634 patients on pembrolizumab and 298 of 642 on placebo, each with chemotherapy, had grade 3 or higher treatment-related adverse events.", "neoSafety"],
  ["p25-br-k756-anaemia", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 21 of 634 patients on pembrolizumab and 18 of 642 on placebo, each with chemotherapy, had grade 3 or higher treatment-related anaemia.", "neoSafety"],
  ["p25-br-k756-neutropenia", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 85 of 634 patients on pembrolizumab and 101 of 642 on placebo, each with chemotherapy, had grade 3 or higher treatment-related neutropenia.", "neoSafety"],
  ["p25-br-k756-immune", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 208 of 634 patients on pembrolizumab and 45 of 642 on placebo, each with chemotherapy, had immune-mediated adverse events.", "immune"],
  ["p25-br-k756-immune-severe", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 45 of 634 patients on pembrolizumab and 8 of 642 on placebo, each with chemotherapy, had grade 3 or higher immune-mediated adverse events.", "immune"],
  ["p25-br-k756-hypothyroidism", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 111 of 634 patients on pembrolizumab and 11 of 642 on placebo, each with chemotherapy, had hypothyroidism.", "immune"],
  ["p25-br-k756-hyperthyroidism", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 57 of 634 patients on pembrolizumab and 3 of 642 on placebo, each with chemotherapy, had hyperthyroidism.", "immune"],
  ["p25-br-k756-pneumonitis", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 18 of 634 patients on pembrolizumab and 9 of 642 on placebo, each with chemotherapy, had pneumonitis.", "immune"],
  ["p25-br-k756-pneumonitis-severe", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 9 of 634 patients on pembrolizumab and 2 of 642 on placebo, each with chemotherapy, had grade 3 or higher pneumonitis.", "immune"],
  ["p25-br-k756-adrenal", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 16 of 634 patients on pembrolizumab and 0 of 642 on placebo, each with chemotherapy, had adrenal insufficiency.", "immune"],
  ["p25-br-k756-hypophysitis", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 12 of 634 patients on pembrolizumab and 1 of 642 on placebo, each with chemotherapy, had hypophysitis.", "immune"],
  ["p25-br-k756-hepatitis", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 7 of 634 patients on pembrolizumab and 0 of 642 on placebo, each with chemotherapy, had grade 3 or higher hepatitis.", "immune"],
  ["p25-br-k756-colitis", "keynote", "adverse-event", "Before surgery in KEYNOTE-756, 6 of 634 patients on pembrolizumab and 5 of 642 on placebo, each with chemotherapy, had colitis.", "immune"],
  ["p25-br-k756-stop", "keynote", "treatment-discontinuation", "Before surgery in KEYNOTE-756, treatment-related adverse events led 121 of 634 patients on pembrolizumab and 65 of 642 on placebo to stop at least one component of treatment.", "neoSafety"],
];

const tqbRows: Row[] = [
  ["p25-br-tqb-c1-pcr", "tqb1", "pathologic-complete-response", "Among patients assigned six cycles of TQB2102 at 6.0 mg/kg, 15 of 26 had no invasive cancer left in the breast or nodes at surgery (90% CI 43.2% to 71.3%).", "historical"],
  ["p25-br-tqb-c1-pcr-positive", "tqb1Pos", "pathologic-complete-response", "Among patients with hormone receptor-positive disease assigned six cycles of TQB2102 at 6.0 mg/kg, 7 of 13 had a pathologic complete response.", "small"],
  ["p25-br-tqb-c1-pcr-negative", "tqb1Neg", "pathologic-complete-response", "Among patients with hormone receptor-negative disease assigned six cycles of TQB2102 at 6.0 mg/kg, 8 of 13 had a pathologic complete response.", "small"],
  ["p25-br-tqb-c1-severe", "tqb1", "adverse-event", "Among patients assigned six cycles of TQB2102 at 6.0 mg/kg, 6 of 26 had grade 3 or higher treatment-related adverse events.", "schedule"],
  ["p25-br-tqb-c1-neutrophils", "tqb1", "adverse-event", "Among patients assigned six cycles of TQB2102 at 6.0 mg/kg, 1 of 26 had a grade 3 or higher decrease in neutrophil count related to treatment.", "schedule"],
  ["p25-br-tqb-c1-alt", "tqb1", "adverse-event", "Among patients assigned six cycles of TQB2102 at 6.0 mg/kg, 1 of 26 had a grade 3 or higher rise in ALT related to treatment.", "schedule"],
  ["p25-br-tqb-c1-potassium", "tqb1", "adverse-event", "Among patients assigned six cycles of TQB2102 at 6.0 mg/kg, 2 of 26 had grade 3 or higher hypokalaemia related to treatment.", "schedule"],
  ["p25-br-tqb-c1-reduction", "tqb1", "adverse-event", "Among patients assigned six cycles of TQB2102 at 6.0 mg/kg, 1 of 26 had a dose reduction.", "schedule"],
  ["p25-br-tqb-c1-vomiting", "tqb1", "adverse-event", "Among patients assigned six cycles of TQB2102 at 6.0 mg/kg, 0 of 26 had a dose reduction due to vomiting.", "schedule"],
  ["p25-br-tqb-c2-pcr", "tqb2", "pathologic-complete-response", "Among patients assigned eight cycles of TQB2102 at 6.0 mg/kg, 20 of 26 had no invasive cancer left in the breast or nodes at surgery (90% CI 62.3% to 87.6%).", "historical"],
  ["p25-br-tqb-c2-pcr-positive", "tqb2Pos", "pathologic-complete-response", "Among patients with hormone receptor-positive disease assigned eight cycles of TQB2102 at 6.0 mg/kg, 7 of 12 had a pathologic complete response.", "small"],
  ["p25-br-tqb-c2-pcr-negative", "tqb2Neg", "pathologic-complete-response", "Among patients with hormone receptor-negative disease assigned eight cycles of TQB2102 at 6.0 mg/kg, 13 of 14 had a pathologic complete response.", "small"],
  ["p25-br-tqb-c2-severe", "tqb2", "adverse-event", "Among patients assigned eight cycles of TQB2102 at 6.0 mg/kg, 8 of 26 had grade 3 or higher treatment-related adverse events.", "schedule"],
  ["p25-br-tqb-c2-neutrophils", "tqb2", "adverse-event", "Among patients assigned eight cycles of TQB2102 at 6.0 mg/kg, 1 of 26 had a grade 3 or higher decrease in neutrophil count related to treatment.", "schedule"],
  ["p25-br-tqb-c2-alt", "tqb2", "adverse-event", "Among patients assigned eight cycles of TQB2102 at 6.0 mg/kg, 3 of 26 had a grade 3 or higher rise in ALT related to treatment.", "schedule"],
  ["p25-br-tqb-c2-potassium", "tqb2", "adverse-event", "Among patients assigned eight cycles of TQB2102 at 6.0 mg/kg, 1 of 26 had grade 3 or higher hypokalaemia related to treatment.", "schedule"],
  ["p25-br-tqb-c2-reduction", "tqb2", "adverse-event", "Among patients assigned eight cycles of TQB2102 at 6.0 mg/kg, 1 of 26 had a dose reduction.", "schedule"],
  ["p25-br-tqb-c2-vomiting", "tqb2", "adverse-event", "Among patients assigned eight cycles of TQB2102 at 6.0 mg/kg, 1 of 26 had a dose reduction due to vomiting.", "schedule"],
  ["p25-br-tqb-c3-pcr", "tqb3", "pathologic-complete-response", "Among patients assigned six cycles of TQB2102 at 7.5 mg/kg, 16 of 26 had no invasive cancer left in the breast or nodes at surgery (90% CI 46.5% to 74.8%).", "historical"],
  ["p25-br-tqb-c3-pcr-positive", "tqb3Pos", "pathologic-complete-response", "Among patients with hormone receptor-positive disease assigned six cycles of TQB2102 at 7.5 mg/kg, 5 of 14 had a pathologic complete response.", "small"],
  ["p25-br-tqb-c3-pcr-negative", "tqb3Neg", "pathologic-complete-response", "Among patients with hormone receptor-negative disease assigned six cycles of TQB2102 at 7.5 mg/kg, 11 of 12 had a pathologic complete response.", "small"],
  ["p25-br-tqb-c3-severe", "tqb3", "adverse-event", "Among patients assigned six cycles of TQB2102 at 7.5 mg/kg, 8 of 26 had grade 3 or higher treatment-related adverse events.", "schedule"],
  ["p25-br-tqb-c3-neutrophils", "tqb3", "adverse-event", "Among patients assigned six cycles of TQB2102 at 7.5 mg/kg, 3 of 26 had a grade 3 or higher decrease in neutrophil count related to treatment.", "schedule"],
  ["p25-br-tqb-c3-alt", "tqb3", "adverse-event", "Among patients assigned six cycles of TQB2102 at 7.5 mg/kg, 3 of 26 had a grade 3 or higher rise in ALT related to treatment.", "schedule"],
  ["p25-br-tqb-c3-potassium", "tqb3", "adverse-event", "Among patients assigned six cycles of TQB2102 at 7.5 mg/kg, 2 of 26 had grade 3 or higher hypokalaemia related to treatment.", "schedule"],
  ["p25-br-tqb-c3-reduction", "tqb3", "adverse-event", "Among patients assigned six cycles of TQB2102 at 7.5 mg/kg, 1 of 26 had a dose reduction.", "schedule"],
  ["p25-br-tqb-c3-vomiting", "tqb3", "adverse-event", "Among patients assigned six cycles of TQB2102 at 7.5 mg/kg, 1 of 26 had a dose reduction due to vomiting.", "schedule"],
  ["p25-br-tqb-c4-pcr", "tqb4", "pathologic-complete-response", "Among patients assigned eight cycles of TQB2102 at 7.5 mg/kg, 18 of 26 had no invasive cancer left in the breast or nodes at surgery (90% CI 54.6% to 81.3%).", "historical"],
  ["p25-br-tqb-c4-pcr-positive", "tqb4Pos", "pathologic-complete-response", "Among patients with hormone receptor-positive disease assigned eight cycles of TQB2102 at 7.5 mg/kg, 8 of 13 had a pathologic complete response.", "small"],
  ["p25-br-tqb-c4-pcr-negative", "tqb4Neg", "pathologic-complete-response", "Among patients with hormone receptor-negative disease assigned eight cycles of TQB2102 at 7.5 mg/kg, 10 of 13 had a pathologic complete response.", "small"],
  ["p25-br-tqb-c4-severe", "tqb4", "adverse-event", "Among patients assigned eight cycles of TQB2102 at 7.5 mg/kg, 7 of 26 had grade 3 or higher treatment-related adverse events.", "schedule"],
  ["p25-br-tqb-c4-neutrophils", "tqb4", "adverse-event", "Among patients assigned eight cycles of TQB2102 at 7.5 mg/kg, 3 of 26 had a grade 3 or higher decrease in neutrophil count related to treatment.", "schedule"],
  ["p25-br-tqb-c4-alt", "tqb4", "adverse-event", "Among patients assigned eight cycles of TQB2102 at 7.5 mg/kg, 0 of 26 had a grade 3 or higher rise in ALT related to treatment.", "schedule"],
  ["p25-br-tqb-c4-potassium", "tqb4", "adverse-event", "Among patients assigned eight cycles of TQB2102 at 7.5 mg/kg, 2 of 26 had grade 3 or higher hypokalaemia related to treatment.", "schedule"],
  ["p25-br-tqb-c4-reduction", "tqb4", "adverse-event", "Among patients assigned eight cycles of TQB2102 at 7.5 mg/kg, 5 of 26 had a dose reduction.", "schedule"],
  ["p25-br-tqb-c4-vomiting", "tqb4", "adverse-event", "Among patients assigned eight cycles of TQB2102 at 7.5 mg/kg, 3 of 26 had a dose reduction due to vomiting.", "schedule"],
];

const knRows: Row[] = [
  ["p25-br-kn-pcr", "kn", "pathologic-complete-response", "Blinded review found no invasive cancer in the breast or nodes in 164 of 263 patients assigned anbenitamab plus HB1801 and 132 of 258 assigned trastuzumab, pertuzumab and docetaxel, an estimated difference of 11.4 percentage points (95% CI 3.2 to 19.6).", "combination"],
  ["p25-br-kn-secondary", "kn", "pathologic-complete-response", "In the trial of anbenitamab plus HB1801 versus trastuzumab, pertuzumab and docetaxel, 168 of 263 and 132 of 258 patients, respectively, had total pathologic complete response on secondary assessment.", "secondary"],
  ["p25-br-kn-breast", "kn", "pathologic-complete-response", "In the trial of anbenitamab plus HB1801 versus trastuzumab, pertuzumab and docetaxel, 173 of 263 and 143 of 258 patients, respectively, had pathologic complete response in the breast.", "secondary"],
  ["p25-br-kn-orr", "kn", "objective-response", "In the trial of anbenitamab plus HB1801 versus trastuzumab, pertuzumab and docetaxel, 248 of 263 and 238 of 258 patients, respectively, had an overall response.", "secondary"],
  ["p25-br-kn-pcr-cb", "kncb", "pathologic-complete-response", "Among patients with planned carboplatin, pathologic complete response occurred in 74 of 111 on anbenitamab plus HB1801 and 61 of 112 on trastuzumab, pertuzumab and docetaxel.", "strata"],
  ["p25-br-kn-severe-cb", "kncb", "adverse-event", "Among patients with planned carboplatin, grade 3 or 4 treatment-related adverse events occurred in 38 of 111 on anbenitamab plus HB1801 and 34 of 112 on trastuzumab, pertuzumab and docetaxel.", "platinum"],
  ["p25-br-kn-pcr-nocb", "knnocb", "pathologic-complete-response", "Among patients with no planned carboplatin, pathologic complete response occurred in 90 of 152 on anbenitamab plus HB1801 and 71 of 146 on trastuzumab, pertuzumab and docetaxel.", "strata"],
  ["p25-br-kn-severe-nocb", "knnocb", "adverse-event", "Among patients with no planned carboplatin, grade 3 or 4 treatment-related adverse events occurred in 39 of 152 on anbenitamab plus HB1801 and 39 of 146 on trastuzumab, pertuzumab and docetaxel.", "platinum"],
  ["p25-br-kn-pcr-pos", "knpos", "pathologic-complete-response", "Among patients with hormone receptor-positive disease, pathologic complete response occurred in 77 of 149 on anbenitamab plus HB1801 and 63 of 142 on trastuzumab, pertuzumab and docetaxel.", "strata"],
  ["p25-br-kn-pcr-neg", "knneg", "pathologic-complete-response", "Among patients with hormone receptor-negative disease, pathologic complete response occurred in 87 of 114 on anbenitamab plus HB1801 and 69 of 116 on trastuzumab, pertuzumab and docetaxel.", "strata"],
  ["p25-br-kn-pcr-early", "kn", "pathologic-complete-response", "Among patients with early-stage disease, pathologic complete response occurred in 111 of 174 on anbenitamab plus HB1801 and 87 of 168 on trastuzumab, pertuzumab and docetaxel.", "strata"],
  ["p25-br-kn-pcr-local", "kn", "pathologic-complete-response", "Among patients with locally advanced disease, pathologic complete response occurred in 53 of 89 on anbenitamab plus HB1801 and 45 of 90 on trastuzumab, pertuzumab and docetaxel.", "strata"],
  ["p25-br-kn-leukopenia", "kn", "adverse-event", "The safety table reports grade 3 treatment-related leukopenia in 16 of 263 on anbenitamab plus HB1801 and 18 of 258 on trastuzumab, pertuzumab and docetaxel.", "tableSafety"],
  ["p25-br-kn-leukopenia-g4", "kn", "adverse-event", "The safety table reports grade 4 treatment-related leukopenia in 4 of 263 on anbenitamab plus HB1801 and 4 of 258 on trastuzumab, pertuzumab and docetaxel.", "tableSafety"],
  ["p25-br-kn-neutropenia", "kn", "adverse-event", "The safety table reports grade 3 treatment-related neutropenia in 20 of 263 on anbenitamab plus HB1801 and 15 of 258 on trastuzumab, pertuzumab and docetaxel.", "discordance"],
  ["p25-br-kn-neutropenia-g4", "kn", "adverse-event", "The safety table reports grade 4 treatment-related neutropenia in 10 of 263 on anbenitamab plus HB1801 and 13 of 258 on trastuzumab, pertuzumab and docetaxel.", "tableSafety"],
  ["p25-br-kn-platelets", "kn", "adverse-event", "The safety table reports grade 3 treatment-related thrombocytopenia in 6 of 263 on anbenitamab plus HB1801 and 2 of 258 on trastuzumab, pertuzumab and docetaxel.", "tableSafety"],
  ["p25-br-kn-anaemia", "kn", "adverse-event", "The safety table reports grade 3 treatment-related anaemia in 17 of 263 on anbenitamab plus HB1801 and 13 of 258 on trastuzumab, pertuzumab and docetaxel.", "tableSafety"],
  ["p25-br-kn-diarrhoea", "kn", "adverse-event", "The safety table reports grade 3 treatment-related diarrhoea in 8 of 263 on anbenitamab plus HB1801 and 7 of 258 on trastuzumab, pertuzumab and docetaxel.", "tableSafety"],
  ["p25-br-kn-alt", "kn", "adverse-event", "The safety table reports grade 3 treatment-related ALT elevation in 2 of 263 on anbenitamab plus HB1801 and 5 of 258 on trastuzumab, pertuzumab and docetaxel.", "tableSafety"],
  ["p25-br-kn-potassium", "kn", "adverse-event", "The safety table reports grade 3 treatment-related hypokalaemia in 4 of 263 on anbenitamab plus HB1801 and 3 of 258 on trastuzumab, pertuzumab and docetaxel.", "tableSafety"],
  ["p25-br-kn-stop", "kn", "treatment-discontinuation", "Treatment stopped early in 13 of 263 patients on anbenitamab plus HB1801 and 9 of 258 on trastuzumab, pertuzumab and docetaxel.", "combination"],
];

export const pool25BreastBackfill: Record<string, SliceAddition> = {
  "metastatic-hrpos": compile(monarchRows, [
    { id: "p25-br-m3-measurable", trial: "monarch-3", containedIn: "mhrpos-m3", n: 399, description: "MONARCH 3 participants with measurable disease at baseline" },
    { id: "p25-br-m3-safety", trial: "monarch-3", containedIn: "mhrpos-m3", description: "MONARCH 3 participants who received at least one dose of study treatment" },
  ]),
  "hr-positive-cdk46": compile(keynoteRows, [
    { id: "p25-br-k756-itt", trial: "nct03725059", n: 1278, description: "KEYNOTE-756 randomised participants with high-risk ER-positive, HER2-negative breast cancer" },
    { id: "p25-br-k756-safety", trial: "nct03725059", containedIn: "p25-br-k756-itt", description: "KEYNOTE-756 patients who received a trial drug, underwent surgery or both" },
    { id: "p25-br-k756-er-low", trial: "nct03725059", containedIn: "p25-br-k756-itt", description: "KEYNOTE-756 participants with ER positivity below 10%" },
    { id: "p25-br-k756-er-high", trial: "nct03725059", containedIn: "p25-br-k756-itt", description: "KEYNOTE-756 participants with ER positivity at least 10%" },
    { id: "p25-br-k756-cps-neg", trial: "nct03725059", containedIn: "p25-br-k756-itt", n: 307, description: "KEYNOTE-756 participants with PD-L1 CPS below 1" },
    { id: "p25-br-k756-cps-pos", trial: "nct03725059", containedIn: "p25-br-k756-itt", n: 971, description: "KEYNOTE-756 participants with PD-L1 CPS at least 1" },
    { id: "p25-br-k756-cps-ten", trial: "nct03725059", containedIn: "p25-br-k756-cps-pos", n: 512, description: "KEYNOTE-756 participants with PD-L1 CPS at least 10" },
    { id: "p25-br-k756-cps-twenty", trial: "nct03725059", containedIn: "p25-br-k756-cps-ten", n: 254, description: "KEYNOTE-756 participants with PD-L1 CPS at least 20" },
  ]),
  "her2-residual": compile([...tqbRows, ...knRows], [
    { id: "p25-br-tqb-all", trial: "nct06198751", n: 104, description: "TQB2102-II-01, all randomised patients received study treatment" },
    { id: "p25-br-tqb-c1", trial: "nct06198751", containedIn: "p25-br-tqb-all", n: 26, description: "TQB2102-II-01 cohort 1, six cycles of TQB2102 at 6.0 mg/kg" },
    { id: "p25-br-tqb-c1-positive", trial: "nct06198751", containedIn: "p25-br-tqb-c1", n: 13, description: "TQB2102-II-01 cohort 1 with hormone receptor-positive disease" },
    { id: "p25-br-tqb-c1-negative", trial: "nct06198751", containedIn: "p25-br-tqb-c1", n: 13, description: "TQB2102-II-01 cohort 1 with hormone receptor-negative disease" },
    { id: "p25-br-tqb-c2", trial: "nct06198751", containedIn: "p25-br-tqb-all", n: 26, description: "TQB2102-II-01 cohort 2, eight cycles of TQB2102 at 6.0 mg/kg" },
    { id: "p25-br-tqb-c2-positive", trial: "nct06198751", containedIn: "p25-br-tqb-c2", n: 12, description: "TQB2102-II-01 cohort 2 with hormone receptor-positive disease" },
    { id: "p25-br-tqb-c2-negative", trial: "nct06198751", containedIn: "p25-br-tqb-c2", n: 14, description: "TQB2102-II-01 cohort 2 with hormone receptor-negative disease" },
    { id: "p25-br-tqb-c3", trial: "nct06198751", containedIn: "p25-br-tqb-all", n: 26, description: "TQB2102-II-01 cohort 3, six cycles of TQB2102 at 7.5 mg/kg" },
    { id: "p25-br-tqb-c3-positive", trial: "nct06198751", containedIn: "p25-br-tqb-c3", n: 14, description: "TQB2102-II-01 cohort 3 with hormone receptor-positive disease" },
    { id: "p25-br-tqb-c3-negative", trial: "nct06198751", containedIn: "p25-br-tqb-c3", n: 12, description: "TQB2102-II-01 cohort 3 with hormone receptor-negative disease" },
    { id: "p25-br-tqb-c4", trial: "nct06198751", containedIn: "p25-br-tqb-all", n: 26, description: "TQB2102-II-01 cohort 4, eight cycles of TQB2102 at 7.5 mg/kg" },
    { id: "p25-br-tqb-c4-positive", trial: "nct06198751", containedIn: "p25-br-tqb-c4", n: 13, description: "TQB2102-II-01 cohort 4 with hormone receptor-positive disease" },
    { id: "p25-br-tqb-c4-negative", trial: "nct06198751", containedIn: "p25-br-tqb-c4", n: 13, description: "TQB2102-II-01 cohort 4 with hormone receptor-negative disease" },
    { id: "p25-br-kn-itt", trial: "nct06747338", n: 521, description: "Anbenitamab and HB1801 trial, randomised population in China" },
    { id: "p25-br-kn-safety", trial: "nct06747338", containedIn: "p25-br-kn-itt", n: 521, description: "Anbenitamab and HB1801 trial, participants receiving at least one dose" },
    { id: "p25-br-kn-cb", trial: "nct06747338", containedIn: "p25-br-kn-itt", n: 223, description: "Anbenitamab and HB1801 trial, planned carboplatin" },
    { id: "p25-br-kn-nocb", trial: "nct06747338", containedIn: "p25-br-kn-itt", n: 298, description: "Anbenitamab and HB1801 trial, no planned carboplatin" },
    { id: "p25-br-kn-pos", trial: "nct06747338", containedIn: "p25-br-kn-itt", n: 291, description: "Anbenitamab and HB1801 trial, hormone receptor-positive disease" },
    { id: "p25-br-kn-neg", trial: "nct06747338", containedIn: "p25-br-kn-itt", n: 230, description: "Anbenitamab and HB1801 trial, hormone receptor-negative disease" },
    { id: "p25-br-kn-early", trial: "nct06747338", containedIn: "p25-br-kn-itt", n: 342, description: "Anbenitamab and HB1801 trial, early-stage disease" },
    { id: "p25-br-kn-local", trial: "nct06747338", containedIn: "p25-br-kn-itt", n: 179, description: "Anbenitamab and HB1801 trial, locally advanced disease" },
  ]),
};
