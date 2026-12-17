import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { BCS } from "./breast-surgery/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { studies } from "./mastectomy-type/bindings";
import { later } from "./metastatic-her2/situations";
import { STAGE_II_III_TNBC } from "./tnbc-residual/situations";

const addition = (cohorts: SliceAddition["cohorts"] = []): SliceAddition => ({ cohorts, claims: [], bindings: [], defeaters: [] });
const her2 = addition([
  { id: "b25-nala", trial: "nala", n: 621, description: "NALA, randomized after at least two HER2-directed regimens for metastatic breast cancer." },
  { id: "b25-nala-safety", trial: "nala", containedIn: "b25-nala", n: 614, description: "NALA participants who received at least one dose of investigational treatment." },
  { id: "b25-climb", trial: "her2climb-05", n: 654, description: "HER2CLIMB-05, randomized to maintenance after induction without progression." },
  { id: "b25-climb-safety", trial: "her2climb-05", containedIn: "b25-climb", n: 650, description: "HER2CLIMB-05 participants who started study treatment, 326 on tucatinib and 324 on placebo.", overlapsWith: ["b25-climb-positive", "b25-climb-negative"] },
  { id: "b25-climb-positive", trial: "her2climb-05", containedIn: "b25-climb", n: 344, description: "Hormone receptor-positive participants in HER2CLIMB-05, Table 1." },
  { id: "b25-climb-negative", trial: "her2climb-05", containedIn: "b25-climb", n: 310, description: "Hormone receptor-negative participants in HER2CLIMB-05, Table 1." },
  { id: "b25-climb-bm", trial: "her2climb-05", containedIn: "b25-climb", description: "HER2CLIMB-05 participants with brain metastases at baseline in Appendix Figure A3B." },
]);
const radiation = addition([
  { id: "b25-targit", trial: "targit-a", n: 2298, description: "TARGIT-A participants randomized before lumpectomy. The separate delayed-treatment study is excluded." },
]);
const surgery = addition([
  { id: "b25-ebct-n0", containedIn: "bsurg-ebct", n: 7287, description: "Women with pathologically negative nodes in the EBCTCG trials of radiation after breast conservation." },
]);
const mastectomy = addition([
  { id: "b25-mst-implant", containedIn: "mst-direct", n: 157, description: "Participants who chose endoscopic nipple-sparing mastectomy with immediate implant reconstruction." },
]);
const tnbc = addition();

export const wave25BreastBackfill: Record<string, SliceAddition> = {
  "metastatic-her2": her2,
  "breast-radiotherapy": radiation,
  "breast-surgery": surgery,
  "mastectomy-type": mastectomy,
  "tnbc-residual": tnbc,
};

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Arms = Omit<ResultBindingInput, "population" | "result" | "endpoint">;
type Clock = NonNullable<ClaimInput["outcome"]>["timeOrigin"];
const os = "overall-survival";
const pfs = "progression-free-survival";
const efs = "event-free-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";
const uncertain = { imprecise: "The confidence interval includes both benefit and harm." };

function comparison(slice: SliceAddition, population: Situation, arms: Arms, clock: Clock = "randomization",
  applicability: Line["applicability"] = {}) {
  return function report(key: string, endpoint: Endpoint, statement: string, limit: string,
    inference: Line["inference"] = "randomized-comparison", notes: Line["applicability"] = {},
    companion?: { key: string; overlapNote: string }) {
    const result = "b25-" + key;
    const id = result + "-claim";
    const safety = endpoint === ae || endpoint === stop || endpoint === "reconstruction-complication" || endpoint === "treatment-received";
    slice.bindings.push({ result, population, ...arms, endpoint });
    slice.claims.push({
      id, situation: population, statement,
      kind: safety ? "safety" : inference === "prognostic-association" ? "prognosis" : inference === "rate-description" ? "rate" : "effect",
      intervention: arms.intervention, comparator: arms.comparator, regimen: arms.regimen,
      outcome: safety ? { endpoint } : { endpoint, timeOrigin: clock },
      evidence: [
        { result, direction: "supports", inference, applicability: { ...applicability, ...notes } },
        ...(companion ? [{ result: "b25-" + companion.key, direction: "supports" as const, inference, overlapNote: companion.overlapNote }] : []),
      ],
    });
    slice.defeaters.push({
      id: result + "-limit", target: { claim: id }, basis: { result },
      statement: limit, kind: "undercutting", status: "residual",
    });
  };
}

// NALA compared two combinations with different capecitabine doses and different diarrhea prophylaxis.
const nala = comparison(her2, later, {
  intervention: ["neratinib", "capecitabine"], comparator: ["lapatinib", "capecitabine"], comparatorKind: "active",
  regimen: "Neratinib versus lapatinib with capecitabine after at least two HER2-directed regimens for metastatic disease",
});
nala("nala-pfs", pfs,
  "In NALA, central review found a lower hazard of progression or death with neratinib plus capecitabine than with lapatinib plus capecitabine (hazard ratio 0.76).",
  "The curves separated late. The average hazard ratio hides how the difference changed over time.", "randomized-comparison", {},
  { key: "nala-year", overlapNote: "The one-year rates describe the same patients at a specific time." });
nala("nala-year", pfs,
  "At one year in NALA, 29% on the neratinib combination and 15% on the lapatinib combination were alive without progression.",
  "The curves overlapped during the early months. The one-year difference does not describe the entire treatment period.");
nala("nala-mean", pfs,
  "Over the first 24 months in NALA, people assigned to the neratinib combination spent an average of 2.2 months longer alive without progression.",
  "This average ends at the chosen time limit. It cannot predict how long an individual will remain free of progression.");
nala("nala-os", os,
  "After 410 deaths in NALA, the trial had not established an overall survival difference between the two combinations (hazard ratio 0.88).",
  "The abstract and Results give slightly different P values. Both exceed the trial’s threshold for overall survival.", "randomized-comparison", uncertain);
const nalaInteraction = "The authors found no significant interaction for overall survival. Testing several subgroups also increases the chance of a positive finding.";
const nalaReceptorInteraction = "Stratum-specific hazard ratios appear only in image-only Appendix Figures A1A and A2 (absent from the full-text XML). " + nalaInteraction;
nala("nala-receptor", pfs,
  "In NALA (HER2-positive metastatic breast cancer after at least two HER2-directed regimens), progression-free survival with neratinib plus capecitabine versus lapatinib plus capecitabine differed by hormone receptor status (interaction P < 0.001), with hormone receptor-negative disease deriving the greatest benefit.", nalaReceptorInteraction, "randomized-subgroup");
nala("nala-site", pfs,
  "In NALA, the effect on progression-free survival differed between people with and without visceral disease (interaction P = 0.007).", nalaInteraction, "randomized-subgroup");
nala("nala-serious", ae,
  "Serious adverse events occurred in 34.0% on the neratinib combination and 29.9% on the lapatinib combination in NALA.",
  "The safety analysis counted events after treatment began regardless of attribution.", "rate-description");
const diarrhea = "Only the neratinib arm required preventive medication for diarrhea in the first cycle. The capecitabine doses also differed.";
nala("nala-diarrhea", ae, "In NALA, grade 3 diarrhea affected 24.4% on the neratinib combination and 12.5% on the lapatinib combination.", diarrhea, "rate-description");
nala("nala-reduce", ae, "Diarrhea led to a dose reduction in 5.3% on the neratinib combination and 4.2% on the lapatinib combination in NALA.", diarrhea, "rate-description");
nala("nala-stop", stop, "In NALA, 2.6% on the neratinib combination and 2.3% on the lapatinib combination stopped permanently because of diarrhea.",
  "These figures cover only stops attributed to diarrhea. Other side effects could also lead to stopping.", "rate-description");

// The maintenance clock starts at randomization after induction. Eligibility included unresectable local disease.
const maintenance: Situation = { cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["metastatic-maintenance"] };
const antibodies = ["trastuzumab", "pertuzumab"];
const climbArms: Arms = {
  intervention: ["tucatinib", ...antibodies], comparator: antibodies, comparatorKind: "placebo",
  regimen: "Tucatinib or placebo with trastuzumab and pertuzumab after first-line induction without progression",
};
const climb = comparison(her2, maintenance, climbArms);
climb("climb-pfs", pfs,
  "In HER2CLIMB-05, adding tucatinib to maintenance trastuzumab and pertuzumab lowered the hazard of progression or death by investigator assessment (hazard ratio 0.641).",
  "The trial enrolled people whose cancer had not progressed during induction. The clock starts after that treatment.", "randomized-comparison", {},
  { key: "climb-central", overlapNote: "Central and investigator assessments read the same trial participants." });
climb("climb-central", pfs,
  "Independent central review in HER2CLIMB-05 also found a lower hazard of progression or death with tucatinib (hazard ratio 0.654).",
  "The two assessments come from the same participants and cannot count as independent studies.");
climb("climb-os", os,
  "HER2CLIMB-05 recorded 51 of the planned 252 deaths at this analysis, with an early hazard ratio for death of 0.539.",
  "Neither group had reached median survival. The estimate could change substantially as follow-up continues.",
  "randomized-comparison", { immature: "Only a fifth of the required deaths had occurred." });
climb("climb-cns", pfs,
  "Across HER2CLIMB-05, the trial did not establish a difference in time to progression in the brain or death (hazard ratio 0.846).",
  "Neither group had reached the median for this outcome at the primary analysis.", "randomized-comparison", uncertain);
comparison(her2, { ...maintenance, cnsMetastasisStatus: ["stable-treated", "active-untreated", "active-progressing"] }, climbArms)(
  "climb-cns-bm", pfs,
  "Among HER2CLIMB-05 participants with brain metastases at baseline, the effect on progression in the brain or death remained uncertain (hazard ratio 0.719, 95% confidence interval 0.406 to 1.273).",
  "Eligibility required asymptomatic brain metastases. This analysis cannot distinguish effects by previous local treatment.",
  "randomized-subgroup", { ...uncertain, subgroup: "The report does not state whether this analysis of the brain-specific outcome was prespecified." });
for (const [status, ratio] of [["negative", "0.554"], ["positive", "0.725"]] as const) {
  comparison(her2, { ...maintenance, hormoneReceptor: [status] }, climbArms)("climb-" + status, pfs,
    `In hormone receptor-${status} disease, the HER2CLIMB-05 hazard ratio for progression or death with tucatinib was ${ratio}.`,
    "The subgroup estimates alone cannot show whether hormone receptor status changes the treatment effect.", "randomized-subgroup");
}
const treated = "The safety analysis included people who started treatment. It counted new events regardless of their cause.";
for (const [key, event, tuc, placebo] of [
  ["grade", "Grade 3 or higher adverse events", "42.3", "24.4"],
  ["diarrhea", "Grade 3 or higher diarrhea", "6.1", "4.0"],
  ["alt", "Grade 3 or higher elevations of the liver enzyme ALT", "13.5", "0.6"],
  ["ast", "Grade 3 or higher elevations of the liver enzyme AST", "7.1", "0.6"],
  ["serious", "Serious adverse events", "16.9", "8.0"],
] as const) {
  climb("climb-" + key, ae, `${event} affected ${tuc}% on tucatinib and ${placebo}% on placebo during HER2CLIMB-05 maintenance.`, treated, "rate-description");
}
climb("climb-fatal", ae, "During HER2CLIMB-05 maintenance, one person in each group had a fatal adverse event.",
  "The tucatinib arm included a fatal liver injury. Other medicines that can harm the liver complicated the assessment of its cause.", "rate-description");
climb("climb-related", ae, "Investigators in HER2CLIMB-05 attributed grade 3 or higher events to treatment in 31.0% on tucatinib and 12.7% on placebo.",
  "Attribution depends on clinical judgment. Both groups also received trastuzumab and pertuzumab.", "rate-description");
climb("climb-related-fatal", ae, "HER2CLIMB-05 classified one fatal event on tucatinib and none on placebo as treatment-related.",
  "The reported death involved liver injury in a person also taking other medicines that can damage the liver.", "rate-description");
const stopped = "People could stop the study tablet and continue the antibodies, or stop the antibodies and continue the tablet.";
climb("climb-stop", stop, "Adverse events led 13.8% on tucatinib and 4.6% on placebo to stop at least one HER2CLIMB-05 treatment.", stopped, "rate-description");
climb("climb-oral-stop", stop, "In HER2CLIMB-05, adverse events led 13.5% to stop tucatinib and 2.2% to stop placebo.", stopped, "rate-description");
climb("climb-hepatic-stop", stop, "Liver problems led 25 people to stop tucatinib and none to stop placebo in HER2CLIMB-05.",
  "The category includes abnormal blood tests as well as liver injury. It does not describe a single level of severity.", "rate-description");

// Immediate TARGIT-A compared policies. Supplemental external radiation was part of the experimental policy.
const targit = comparison(radiation, { ...BCS, clinicalStage: ["I", "II"] }, {
  regimen: "Risk-adapted radiation during lumpectomy versus postoperative whole-breast radiation", comparatorKind: "active",
  sourceInterval: { dimension: "ageBand", min: 45, unit: "years" },
}, "randomization", { ageBand: "The study enrolled women aged 45 or older with unifocal invasive ductal cancer suitable for conservation." });
targit("targit-local", "local-recurrence",
  "In TARGIT-A, local recurrence by five years was 2.11% with immediate risk-adapted radiation and 0.95% with whole-breast radiation. The difference met the 2.5 percentage point non-inferiority margin.",
  "The trial allowed additional whole-breast radiation after surgery when pathology showed higher risk. These results cannot establish the effect of intraoperative radiation alone.");
targit("targit-lrfs", "recurrence-free-survival",
  "At a median follow-up of 8.6 years, TARGIT-A found no clear difference in local recurrence-free survival (hazard ratio 1.13).",
  "This longer-term measure counts deaths as well as local recurrences. The original local recurrence comparison counted recurrences alone.", "randomized-comparison", uncertain);
targit("targit-ddfs", "distant-disease-free-survival",
  "TARGIT-A did not establish a difference in distant disease-free survival (hazard ratio 0.88).",
  "The non-inferiority margin for local recurrence does not apply to distant disease.", "randomized-comparison", uncertain);
targit("targit-os", os,
  "After a median follow-up of 8.6 years, TARGIT-A found no clear overall survival difference between radiation policies (hazard ratio 0.82).",
  "This analysis covers immediate treatment during lumpectomy. A separate trial group received delayed treatment.", "randomized-comparison", uncertain);

// Table 2 tests variation in absolute risk reduction, not relative hazards. The table excludes unknown categories.
const rt: Arms = { comparatorKind: "observation", regimen: "Radiation versus no radiation after breast-conserving surgery" };
comparison(surgery, BCS, rt, "not-stated")("ebct-death", os,
  "In the EBCTCG trials after breast conservation, radiation reduced the 15-year risk of death from any cause by 3.0 percentage points (95% confidence interval 0.6 to 5.4).",
  "Screening, surgery, radiation and drug treatment have changed since these trials began. That limits how well the absolute difference applies today.", "systematic-review");
const ebct = comparison(surgery, { ...BCS, axillaryNodes: ["none"] }, rt, "not-stated");
const absolute = "The test concerns absolute reductions in any first recurrence among women with negative nodes. Baseline risk influences the size of an absolute reduction.";
ebct("ebct-age", "time-to-recurrence",
  "In node-negative disease, the absolute reduction in recurrence with radiation varied by age at entry in the EBCTCG trials (adjusted P = 0.0002).", absolute, "randomized-subgroup");
ebct("ebct-grade", "time-to-recurrence",
  "In the node-negative EBCTCG group, the absolute reduction in recurrence with radiation varied by tumour grade (adjusted P < 0.00001).", absolute, "randomized-subgroup");
ebct("ebct-size", "time-to-recurrence",
  "In the node-negative EBCTCG group, the adjusted test did not establish that tumour size changed the absolute reduction in recurrence with radiation (P = 0.06).",
  "Tumour size predicted the underlying recurrence risk. The separate test of variation in radiation benefit was inconclusive.", "randomized-subgroup");
ebct("ebct-er", "time-to-recurrence",
  "Among women with negative nodes, the EBCTCG absolute reduction in recurrence varied across groups defined by oestrogen receptor status and tamoxifen policy (adjusted P = 0.003).",
  "The grouping combines tumour biology with trial policy. It cannot isolate the effect of tamoxifen.", "randomized-subgroup");
ebct("ebct-additional", "time-to-recurrence",
  "The node-negative EBCTCG analysis found no clear variation in absolute recurrence benefit by trial policy on additional therapy (adjusted P = 0.45).",
  "The policy included several kinds of additional treatment. A null test across these groups cannot establish equivalence.", "randomized-subgroup");

const { population, intervention, comparator, sourceInterval } = studies.direct;
const age = { ageBand: "The surgical study enrolled women aged 18 to 60, a narrower group than everyone under 70." };
const surgical = comparison(mastectomy, population, { intervention, comparator, comparatorKind: "active", sourceInterval }, undefined, age);
const selection = "Participants chose their operation and eligibility differed by procedure. These rates cannot establish that either procedure is safer.";
surgical("mst-infection", ae, "Postoperative infection affected 5 of 157 women after endoscopic nipple preservation with an implant and 8 of 189 after breast conservation.", selection, "observational-comparison");
surgical("mst-necrosis", ae, "Tissue at the incision edge died in 11 of 157 women after endoscopic nipple preservation with an implant and 16 of 189 after breast conservation.", selection, "observational-comparison");
surgical("mst-swelling", ae, "Arm lymphoedema affected 15 of 157 women after endoscopic nipple preservation with an implant and 23 of 189 after breast conservation.",
  "The groups also differed in lymph node surgery and radiation, which limits attribution to the breast operation.", "observational-comparison");
comparison(mastectomy, population, { intervention, comparatorKind: "none", sourceInterval }, undefined, age)(
  "mst-nipple", "reconstruction-complication", "After endoscopic nipple-sparing mastectomy with an implant, 7 of 157 women had partial loss of nipple tissue.",
  "The study selected women for this procedure by breast size and shape. It reported this complication only for the implant group.", "observational-rate");

// CALGB 40603 excluded people who withdrew before treatment. Response was observed after randomization.
comparison(tnbc, STAGE_II_III_TNBC, { intervention: ["bevacizumab"], comparatorKind: "observation" })(
  "calgb-bev", efs, "CALGB 40603 did not establish an event-free survival benefit from adding bevacizumab to preoperative chemotherapy (hazard ratio 0.92).",
  "The trial was designed to detect a change in response at surgery and had limited power for survival.", "randomized-comparison", uncertain);
const pooled = comparison(tnbc, STAGE_II_III_TNBC, { comparatorKind: "none", regimen: "All CALGB 40603 treatment arms combined" });
const started = "The analysis includes people who started protocol treatment and pools the treatment groups. It cannot compare the drugs.";
pooled("calgb-os", os, "Across treatment groups in CALGB 40603, estimated five-year overall survival was 75.0% from randomization.", started, "rate-description");
pooled("calgb-efs", efs, "Across treatment groups in CALGB 40603, estimated five-year event-free survival was 70.3% from randomization.", started, "rate-description");
const response = comparison(tnbc, STAGE_II_III_TNBC, { comparatorKind: "none", regimen: "Pathologic complete response versus residual disease at surgery" });
const prognostic = "Response was measured after treatment began. The comparison describes prognosis and cannot tell whether a treatment that raises response rates improves survival.";
response("calgb-response-os", os, "In CALGB 40603, complete response at surgery was associated with a lower hazard of death than residual disease (hazard ratio 0.28, 98% confidence interval 0.18 to 0.43).", prognostic, "prognostic-association");
response("calgb-response-efs", efs, "People with a complete response at surgery in CALGB 40603 had better event-free survival than those with residual disease (hazard ratio 0.29).", prognostic, "prognostic-association");
comparison(tnbc, STAGE_II_III_TNBC, { intervention: ["carboplatin"], comparatorKind: "observation" })(
  "calgb-missed", "treatment-received", "In CALGB 40603, 35% assigned to carboplatin and 15% assigned to no carboplatin missed multiple weekly paclitaxel doses.",
  "Protocol rules required skipping doses for some blood count changes. Missing doses did not necessarily mean stopping treatment.", "rate-description");
