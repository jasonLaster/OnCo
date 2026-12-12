import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { PROSTATE } from "./prostate-localised/situations";
import { arms as germCellArms } from "./testicular-gct/bindings";
import { highRiskStageOne } from "./testicular-gct/situations";
import { refractoryAfterTki } from "./thyroid-treatment/situations";

const germCell: SliceAddition = {
  cohorts: [
    { id: "tgct-111-eligible", trial: "111-study", containedIn: "tgct-111", n: 236, description: "Eligible patients after exclusion of ten registrations with rising tumour markers." },
    { id: "tgct-111-paired", trial: "111-study", containedIn: "tgct-111-eligible", n: 233, description: "Patients with both baseline and end-of-cycle toxicity assessments." },
    { id: "tgct-111-late-evaluable", trial: "111-study", containedIn: "tgct-111-eligible", overlapsWith: ["tgct-111-paired"], n: 184, description: "Patients with toxicity data more than two years after treatment." },
  ],
  bindings: [], claims: [], defeaters: [],
};
const prostate: SliceAddition = {
  cohorts: [
    { id: "chhip-5y-evaluable", trial: "chhip", containedIn: "chhip-itt", n: 1652, description: "Men assessed for bowel and bladder symptoms five years after radiotherapy in CHHiP. The three schedules contributed 534, 569 and 549 assessments." },
  ],
  bindings: [], claims: [], defeaters: [],
};
const melanoma: SliceAddition = {
  cohorts: [
    { id: "checkmate-067-pfs-3y", trial: "checkmate-067", containedIn: "checkmate-067-itt", n: 199, description: "Alive without progression at three years in CheckMate 067. The combination, nivolumab and ipilimumab groups contributed 100, 78 and 21 patients." },
    { id: "checkmate-067-treated", trial: "checkmate-067", containedIn: "checkmate-067-itt", n: 937, description: "CheckMate 067 safety population in the final report. The combination and nivolumab groups each included 313 treated patients and the ipilimumab group included 311." },
  ],
  bindings: [], claims: [], defeaters: [],
};
const thyroid: SliceAddition = { cohorts: [], bindings: [], claims: [], defeaters: [] };

export const wave24GmhBackfill: Record<string, SliceAddition> = {
  "testicular-gct": germCell, "prostate-localised": prostate, "melanoma-io": melanoma, "thyroid-treatment": thyroid,
};

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
type Reading = {
  kind: ClaimInput["kind"];
  inference: NonNullable<ClaimInput["evidence"]>[number]["inference"];
  applicability?: Record<string, string>;
};

// Each call binds a single contrast. Companion lines are different measurements in the same participants.
function comparison(slice: SliceAddition, population: Situation, arms: Arms) {
  return (endpoint: Endpoint, results: string[], reading: Reading, statement: string, limit: string) => {
    for (const result of results) slice.bindings.push({ result, population, endpoint, ...arms });
    const id = results[0] + "-claim";
    const { intervention, comparator, regimen } = arms;
    slice.claims.push({
      id, situation: population, kind: reading.kind, outcome: { endpoint }, intervention, comparator, regimen, statement,
      evidence: results.map((result, i) => ({
        result, direction: "supports", inference: reading.inference, applicability: reading.applicability ?? {},
        ...(i && { overlapNote: "A further analysis of the same trial participants." }),
      })),
    });
    slice.defeaters.push({
      id: results[0] + "-limit", target: { claim: id }, basis: { result: results[0] },
      kind: "undercutting", status: "residual", statement: limit,
    });
  };
}

const safety = { kind: "safety", inference: "rate-description" } as const;
const single = { kind: "rate", inference: "single-arm" } as const;
const subgroup = { kind: "effect", inference: "randomized-subgroup" } as const;
const imprecise = { kind: "effect", inference: "randomized-comparison",
  applicability: { imprecise: "The confidence interval includes both benefit and harm." } } as const;

const bep = comparison(germCell, highRiskStageOne, germCellArms.oneCycle);
bep("recurrence-free-survival", ["tgct-111-rfs-2y"], single,
  "Two years from registration, 97% were alive without relapse after one cycle of BEP.",
  "This endpoint counted both relapse and death. The study had no comparison group.");
bep("overall-survival", ["tgct-111-os-2y"], single,
  "Two-year overall survival after one cycle of BEP was 99%.",
  "The study had no control group. The report does not specify when the overall survival clock started.");
bep("adverse-event", ["tgct-111-acute"], safety,
  "After one cycle of BEP, 41% of people with paired assessments had a grade 3 or 4 side effect within four weeks.",
  "Only people with both a baseline and an end-of-cycle assessment contributed to this rate.");
bep("adverse-event", ["tgct-111-late"], safety,
  "More than two years after BEP, 3 of 184 people assessed had a grade 3 or higher health problem.",
  "Fewer people contributed to late follow-up. The table includes problems reported during that period regardless of when they started.");

const failure = "biochemical-or-clinical-failure";
const schedule = (dose: string) => ({ kind: "radiotherapy", id: "radiotherapy", qualifier: dose } as const);
for (const dose of [60, 57] as const) {
  const chhip = comparison(prostate, PROSTATE, {
    intervention: [schedule(dose + "-gy")], comparator: [schedule("74-gy")], comparatorKind: "active",
  });
  const prefix = "chhip-" + dose + "-vs-74-";
  if (dose === 57) chhip(failure, [prefix + "failure"], imprecise,
    "CHHiP could not establish that 57 Gy kept the risk of biochemical or clinical failure within the agreed margin compared with 74 Gy.",
    "The upper confidence limit exceeded the non-inferiority margin. This result alone does not establish inferiority.");
  chhip(failure, [prefix + "age", prefix + "risk"], subgroup,
    dose === 60
      ? "In CHHiP, older men had fewer biochemical or clinical failures with 60 Gy than with 74 Gy. Younger men showed no clear difference (age interaction P = 0.01). There was no clear interaction with risk group (P = 0.45)."
      : "For 57 Gy versus 74 Gy in CHHiP, there was no clear interaction with age (P = 0.73) or risk group (P = 0.17).",
    "The investigators tested several subgroups. The age finding differed between the two shorter schedules and cannot by itself guide dose selection.");
  chhip("overall-survival", [prefix + "os"], imprecise,
    "CHHiP found no clear overall survival difference between " + dose + " Gy and 74 Gy.",
    "Overall survival was secondary. Most deaths across the trial were from causes other than prostate cancer.");
  chhip("adverse-event", [prefix + "bowel", prefix + "bladder"], safety,
    "At the five-year visit in CHHiP, severe bowel and bladder problems were uncommon after both " + dose + " Gy and 74 Gy.",
    "These counts describe people assessed at that visit. They miss earlier symptoms that had resolved.");
}

const docetaxel = comparison(prostate, PROSTATE, {
  intervention: ["docetaxel"], comparatorKind: "active", regimen: "docetaxel-for-nonmetastatic-disease",
});
docetaxel("progression-free-survival", ["stampede-m0-mpfs"], imprecise,
  "For STAMPEDE participants without metastases, adding docetaxel to standard care showed no clear improvement in time to metastasis or death from prostate cancer.",
  "This endpoint excludes deaths from other causes. The study had limited power to detect a modest difference.");
docetaxel("progression-free-survival", ["nodes", "gleason", "age", "performance", "recurrent"].map(key => "stampede-m0-interaction-" + key),
  { ...subgroup, applicability: { analysis: "These were exploratory tests in the nonmetastatic population." } },
  "STAMPEDE found no clear difference in the effect of docetaxel on metastatic progression-free survival by nodal status, Gleason score, age, performance status or recurrent disease.",
  "Some subgroups had few events. These tests cannot establish that the effect is the same for everyone.");
docetaxel("overall-survival", ["stampede-m0-os-5y"], { kind: "rate", inference: "rate-description" },
  "In the nonmetastatic STAMPEDE group, estimated five-year survival was 87% with added docetaxel and 81% with standard care alone.",
  "The trial did not establish a survival advantage. The estimates at five years are one point on the survival curves.");
docetaxel("adverse-event", ["stampede-m0-grade3", "stampede-m0-grade5"], safety,
  "In the first year, 36% of people who started docetaxel and 15% of controls had grade 3 to 5 adverse events. Three people in the docetaxel group and one in the control group had a fatal event.",
  "The safety analysis counted people who never started docetaxel as controls. The table does not attribute every fatal event to treatment.");

const advanced: Situation = {
  cancer: "melanoma", clinicalStage: ["III", "IV"], melanomaPrimary: ["cutaneous", "unknown-primary", "mucosal"], phase: ["metastatic-first-line"],
};
for (const [key, drug, rate] of [["nivo", "nivolumab", "9.3%"], ["ipi", "ipilimumab", "15.1%"]] as const) {
  const cm = comparison(melanoma, advanced, {
    intervention: ["ipilimumab", "nivolumab"], comparator: [drug], comparatorKind: "active",
  });
  const prefix = "cm067-combination-vs-" + key;
  if (key === "nivo") cm("disease-specific-survival", ["cm067-braf-melanoma-survival"],
    { ...subgroup, applicability: { analysis: "Melanoma-specific survival was a post hoc analysis." } },
    "In CheckMate 067, the authors described a larger difference in ten-year melanoma-specific survival between the combination and nivolumab alone in BRAF V600 mutation-positive disease than in BRAF wild-type disease.",
    "The comparison was descriptive. The reported subgroup rates do not establish that BRAF status changes the treatment effect.");
  cm("treatment-discontinuation", [prefix + "-stop-severe"], safety,
    "In CheckMate 067, grade 3 or 4 treatment-related side effects led to stopping treatment in 33.5% with nivolumab plus ipilimumab and " + rate + " with " + drug + " alone.",
    "These percentages cover severe side effects in treated patients. Stopping for any side effect was more common.");
  cm("adverse-event", [prefix + "-fatal"], safety,
    "CheckMate 067 attributed two deaths to drug toxicity with nivolumab plus ipilimumab and one with " + drug + " alone.",
    "Both deaths attributed to the combination occurred more than a hundred days after the last dose. The small counts limit comparisons.");
}

const cosmic = comparison(thyroid, refractoryAfterTki, { intervention: ["cabozantinib"], comparatorKind: "placebo" });
const exploratory = { analysis: "The extended COSMIC-311 analysis was descriptive." };
cosmic("overall-survival", ["thy-cosmic-deaths"], { kind: "rate", inference: "rate-description", applicability: exploratory },
  "At the extended COSMIC-311 cutoff, 37 of 170 people assigned cabozantinib and 21 of 88 assigned placebo had died.",
  "These are counts at the cutoff. People assigned placebo could switch to cabozantinib, which complicates the survival comparison.");
cosmic("progression-free-survival", ["thy-cosmic-prior"], { ...subgroup, applicability: exploratory },
  "The authors reported longer progression-free survival with cabozantinib after lenvatinib, sorafenib or both.",
  "The report gives estimates within prior treatment groups without an interaction P-value. It cannot establish equal benefit across groups.");
cosmic("adverse-event", ["thy-cosmic-fatal-all", "thy-cosmic-fatal-other"], safety,
  "In COSMIC-311, 14 people taking cabozantinib and one taking placebo had a fatal adverse event. The event was unrelated to thyroid cancer in four people taking cabozantinib and one taking placebo. Investigators attributed none to study treatment.",
  "The count excluding thyroid cancer covers events through thirty days after the last dose. It is part of the all-cause count.");
cosmic("treatment-discontinuation", ["thy-cosmic-stop-other"], safety,
  "In COSMIC-311, adverse events unrelated to thyroid cancer led 9% to stop cabozantinib and 0% to stop placebo.",
  "This measure excludes stopping because the cancer progressed. An event unrelated to the cancer may have other causes besides treatment.");
