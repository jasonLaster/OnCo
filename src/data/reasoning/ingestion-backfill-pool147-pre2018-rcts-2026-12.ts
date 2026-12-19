import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool147-pre2018-rcts-2026-12.json";
import { tamoxifen } from "./breast-survivorship/bindings";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MHSPC } from "./metastatic-prostate/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing. Phase and endpoint clocks
// checked against ClinicalTrials.gov. N107C has no matching corpus trial id.
// PMC5538020 NCT01358877 d9553c75b9b04b6a09f25a878ea7b5656d53d0510b6ed65815d62ee9aee7146b
// PMC4341825 NCT00066690 4c236d447d4ad10eb8e40f302ccec3bd069a0660198a2a2cc50c0fe240dccf6a
// PMC3682658 NCT00002651 d67a1c827798399b0f7bf147627a5fea15ccfef970c53f6e6bdc3038826f31a0
// PMC5568757 NCT01372774 1b543e15cd0473c780e9a312de870f05cb1f62bc679d2710430b9f4e7787aed7

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

const additions = {
  "her2-residual": addition([
    { id: "p147-aph-negative", containedIn: "aphinity-itt", description: "APHINITY participants with high-risk node-negative disease." },
    { id: "p147-aph-safe", containedIn: "aphinity-itt", description: "APHINITY safety population by exposure, 2364 who received pertuzumab and 2405 who received study medication without pertuzumab." },
  ]),
  "breast-survivorship": addition([
    { id: "p147-soft", trial: "soft-text", containedIn: "bsurv-soft", n: 2033, description: "SOFT primary comparison of the two tamoxifen arms after exclusions." },
    { id: "p147-soft-chemo", containedIn: "p147-soft", n: 1084, description: "Women who remained premenopausal after chemotherapy in the two tamoxifen arms." },
    { id: "p147-soft-safe", containedIn: "p147-soft", n: 2011, description: "SOFT participants who started assigned treatment and contributed safety data in the two tamoxifen arms." },
  ]),
  "metastatic-prostate": addition([
    { id: "p147-swog", trial: "swog-9346", n: 1535, description: "SWOG 9346 primary analysis after induction. Randomisation required stable or falling PSA no higher than 4 ng/mL at months six and seven." },
    { id: "p147-swog-minimal", containedIn: "p147-swog", description: "SWOG minimal disease confined to spine, pelvic bones or lymph nodes." },
    { id: "p147-swog-extensive", containedIn: "p147-swog", description: "SWOG extensive disease involving ribs, long bones or visceral organs." },
    { id: "p147-swog-qol", containedIn: "p147-swog", n: 1162, description: "SWOG participants with quality-of-life data at randomisation. The paired analysis denominator varied by domain." },
  ]),
  // The CNS slice also holds non-glioma studies. Bind only to brain metastases.
  "glioblastoma-mgmt": addition([
    { id: "p147-n107c", n: 194, description: "N107C/CEC.3 (NCT01372774), one resected brain metastasis with a cavity under 5 cm and up to three unresected metastases." },
    { id: "p147-n107c-tested", containedIn: "p147-n107c", description: "Participants evaluated for cognitive decline at six months, 54 after radiosurgery and 48 after whole-brain radiotherapy." },
    { id: "p147-n107c-long", containedIn: "p147-n107c", n: 54, description: "Survivors tested at or beyond twelve months. Only those tested at twelve months contributed to that visit." },
    { id: "p147-n107c-safe", containedIn: "p147-n107c", description: "Treated participants with at least one toxicity evaluation, 93 after radiosurgery and 92 after whole-brain radiotherapy." },
  ]),
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: keyof typeof additions;
  population: Situation;
};

const aph: Design = {
  slice: "her2-residual",
  population: { cancer: "breast-cancer", phase: ["adjuvant-after-primary-surgery"], receptorStatus: ["her2-positive"] },
  intervention: ["pertuzumab"], comparator: [], comparatorKind: "placebo",
  regimen: "Pertuzumab or placebo added to trastuzumab and chemotherapy after primary surgery",
};
const soft: Design = {
  slice: "breast-survivorship", population: tamoxifen.situation,
  intervention: tamoxifen.intervention, comparator: tamoxifen.comparator, comparatorKind: "active",
};
const swog: Design = {
  slice: "metastatic-prostate", population: MHSPC,
  intervention: [{ kind: "strategy", id: "intermittent-androgen-deprivation" }],
  comparator: [{ kind: "strategy", id: "continuous-androgen-deprivation" }], comparatorKind: "active",
  regimen: "Intermittent versus continuous androgen deprivation after a PSA response to induction",
};
const brain: Design = {
  slice: "glioblastoma-mgmt", population: { cancer: "secondary-brain-tumours" },
  intervention: [{ kind: "radiotherapy", id: "radiosurgery-srs", qualifier: "resection cavity" }],
  comparator: [{ kind: "radiotherapy", id: "whole-brain-radiotherapy" }], comparatorKind: "active",
  regimen: "Postoperative cavity radiosurgery versus whole-brain radiotherapy, with radiosurgery to unresected lesions in both arms",
};

const results = new Map([...Object.keys(batch), "29863451"].flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

type HeadLine = NonNullable<SliceAddition["claims"][number]["evidence"]>[number];
function cite(result: string, design: Design, endpoint: Endpoint, statement: string, limit: string, superseded?: string, head?: HeadLine) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 147 result " + result);
  const { slice, population, comparatorKind, ...contrast } = design;
  const extra = additions[slice];
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });

  const applicability: Record<string, string> = {};
  if (superseded) applicability.superseded = superseded;
  if (r.analysis === "interim" || r.maturity?.final === false) applicability.immature = limit;
  if (r.analysis === "post-hoc" || r.analysis === "exploratory") applicability.analysis = limit;
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }

  const id = result + "-claim";
  const safety = r.endpointType === "safety";
  const descriptive = r.kind === "observed-proportion" || r.kind === "reported-percentage" || r.kind === "landmark-rate";
  const evidence: HeadLine[] = [{
    result, direction: "supports", applicability,
    inference: safety && r.groupBasis === "received-treatment" ? "observational-comparison"
      : descriptive ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
  }];
  if (head) evidence.push(head);
  extra.claims.push({
    id, statement, situation: population, ...contrast,
    outcome: head ? { endpoint } : { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : descriptive ? "rate" : "effect",
    evidence,
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

const os = "overall-survival";
const idfs = "invasive-disease-free-survival";
const dfs = "disease-free-survival";
const ae = "adverse-event";

const early = "The early follow-up limits the assessment of later recurrences. The endpoint excludes second primary cancers outside the breast.";
const nodes = "The authors found no significant interaction with nodal status. Separate subgroup estimates cannot establish a difference in treatment benefit.";
const exposure = "The safety analysis grouped patients by actual exposure. The group without pertuzumab included anyone given study medication who received no pertuzumab.";
cite("p147-aph-idfs", aph, idfs,
  "Adding pertuzumab to trastuzumab and chemotherapy reduced the hazard of an invasive disease event or death at the first analysis (hazard ratio 0.81).", early);
cite("p147-aph-idfs-3y", aph, idfs,
  "Estimated three-year invasive disease-free survival was 94.1% with pertuzumab and 93.2% with placebo.", early);
cite("p147-aph-os", aph, os,
  "At the first interim analysis, the hazard ratio for death with pertuzumab versus placebo was 0.89.",
  "The interval includes no difference. Only 169 of the planned 640 deaths had occurred.");
cite("p147-aph-nodes", aph, idfs,
  "The authors reported no clear evidence that the effect of pertuzumab differed by nodal status.", nodes);
cite("p147-aph-positive", { ...aph, population: { ...aph.population, axillaryNodes: ["1-3", "4-or-more"] } }, idfs,
  "In node-positive disease the early hazard ratio for an invasive disease event or death with pertuzumab was 0.77.", nodes,
  "This is the original node-positive analysis. The later APHINITY report updates the same comparison.",
  {
    result: "aphinity-idfs-hr-node-positive-2024", direction: "supports", inference: "randomized-subgroup",
    applicability: {
      subgroup: nodes,
      axillaryNodes: "The 2024 binding models node-positive disease via its cohort without subdividing axillary node count.",
      regimen: "The 2024 binding omits the full adjuvant backbone text but reports the same APHINITY pertuzumab-plus-trastuzumab-chemotherapy comparison.",
    },
    overlapNote: "The eight-year APHINITY update follows the same node-positive participants.",
  });
cite("p147-aph-negative", { ...aph, population: { ...aph.population, axillaryNodes: ["none"] } }, idfs,
  "In high-risk node-negative disease the hazard ratio for an invasive disease event or death with pertuzumab was 1.13.",
  "Few events occurred and the interval includes benefit and harm. The subgroup estimate cannot establish a different effect by nodal status.");
cite("p147-aph-node-pos-3y", { ...aph, population: { ...aph.population, axillaryNodes: ["1-3", "4-or-more"] } }, idfs,
  "In APHINITY for node-positive HER2-positive breast cancer, estimated three-year invasive disease-free survival was 92.0% with pertuzumab and 90.2% with placebo, both alongside trastuzumab and chemotherapy.", nodes);
cite("p147-aph-stop", aph, "treatment-discontinuation",
  "In APHINITY, 7.8% of patients assigned pertuzumab and 6.4% assigned placebo stopped treatment for safety reasons.",
  "The one-year treatment course included other drugs. The reason for stopping does not establish which drug caused the problem.");
cite("p147-aph-severe", aph, ae,
  "Grade 3 or higher adverse events affected 1518 of 2364 patients given pertuzumab and 1379 of 2405 given study medication without it.", exposure);
cite("p147-aph-diarrhoea", aph, ae,
  "Grade 3 or higher diarrhoea occurred in 9.8% with pertuzumab and 3.7% without it.",
  "These rates include the chemotherapy period. The rates were lower after chemotherapy ended.");
// Head claim superseded by the 74-month cardiac safety analysis (PMID 36681013, pool 566); cites only the latest cut.
additions["her2-residual"].bindings.push({
  result: "p147-aph-cardiac", population: aph.population, endpoint: "cardiac-event",
  comparatorKind: aph.comparatorKind, intervention: aph.intervention, comparator: aph.comparator, regimen: aph.regimen,
});
additions["her2-residual"].claims.push({
  id: "p147-aph-cardiac-claim",
  statement: "In APHINITY at 74 months median follow-up, primary cardiac events occurred in 18 of 2364 patients (0.8%) who received pertuzumab plus trastuzumab and 8 of 2405 (0.3%) who received placebo plus trastuzumab.",
  situation: aph.population, intervention: aph.intervention, comparator: aph.comparator, regimen: aph.regimen,
  outcome: { endpoint: "cardiac-event" }, kind: "safety",
  evidence: [{
    result: "p566-aph-primary-ce", direction: "supports", inference: "observational-comparison",
    applicability: { analysis: "Exploratory safety analysis grouped by treatment received in a trial cohort requiring preserved baseline left ventricular ejection fraction; few patients experienced primary cardiac events, and this composite excludes milder cardiac dysfunction." },
  }],
});
additions["her2-residual"].defeaters.push({
  id: "p147-aph-cardiac-claim-limit", target: { claim: "p147-aph-cardiac-claim" }, basis: { result: "p566-aph-primary-ce" },
  kind: "undercutting", status: "residual",
  statement: "Exploratory safety analysis grouped by treatment received in a trial cohort requiring preserved baseline left ventricular ejection fraction; few patients experienced primary cardiac events, and this composite excludes milder cardiac dysfunction.",
});

const softEarly = "The trial enrolled more women at low risk than expected. This early analysis had limited power and the interval for the primary comparison includes no difference.";
const softSurvival = "Few deaths had occurred and the interval includes no difference. The authors described the survival analysis as premature.";
cite("p147-soft-dfs", soft, dfs,
  "At the primary analysis, adding ovarian suppression to tamoxifen gave a hazard ratio of 0.83 for recurrence, second invasive cancer or death.", softEarly,
  "The eight-year and final SOFT reports update the same comparison.",
  {
    result: "p118-soft-dfs-hr", direction: "supports", inference: "randomized-comparison",
    overlapNote: "The final SOFT analysis follows the same participants for fifteen years.",
  });
cite("p172-soft-dfs", soft, dfs,
  "At eight years in SOFT, the hazard ratio for recurrence, a second invasive cancer or death with ovarian suppression plus tamoxifen versus tamoxifen alone was 0.76 (95% CI 0.62 to 0.93).",
  "The composite includes events other than distant recurrence.", "The final SOFT report follows the same comparison for longer.",
  {
    result: "p118-soft-dfs-hr", direction: "supports", inference: "randomized-comparison",
    overlapNote: "The final SOFT analysis follows the same participants for fifteen years.",
  });
cite("p172-soft-her2", soft, dfs,
  "The eight-year SOFT analysis suggested a larger disease-free survival benefit from adding ovarian suppression to tamoxifen in HER2-positive than HER2-negative disease (interaction P = 0.04).",
  "The researchers examined several subgroups. This analysis alone cannot establish that HER2 status predicts benefit.");
cite("p172-soft-distant", soft, "distant-metastasis",
  "In SOFT, the hazard ratio for distant recurrence with ovarian suppression plus tamoxifen versus tamoxifen alone was 0.86 (95% CI 0.66 to 1.13).",
  "The interval for this secondary endpoint includes both fewer and more distant recurrences with ovarian suppression.");
cite("p147-soft-dfs-5y", soft, dfs,
  "Estimated five-year disease-free survival was 86.6% with ovarian suppression plus tamoxifen and 84.7% with tamoxifen alone.", softEarly);
cite("p147-soft-adjusted", soft, dfs,
  "After adjustment for prognostic factors, the hazard ratio for a disease-free survival event with ovarian suppression plus tamoxifen versus tamoxifen alone was 0.78.",
  "This secondary model used the same participants as the primary analysis. The conclusion depends on adjustment for prognostic factors.");
cite("p147-soft-bcfi", soft, "breast-cancer-free-interval",
  "The hazard ratio for breast cancer recurrence with ovarian suppression plus tamoxifen versus tamoxifen alone was 0.81.",
  "This secondary endpoint excludes second cancers outside the breast and deaths without recurrence. The interval includes no difference.");
cite("p147-soft-os", soft, os,
  "In the initial analysis, the hazard ratio for death with ovarian suppression plus tamoxifen versus tamoxifen alone was 0.74.", softSurvival,
  "This estimate records the early analysis. Later SOFT reports follow the same comparison for longer.",
  {
    result: "p118-soft-os-hr", direction: "supports", inference: "randomized-comparison",
    applicability: { imprecise: "The interval includes no survival difference." },
    overlapNote: "The fifteen-year final SOFT analysis follows the same participants.",
  });
cite("p147-soft-os-5y", soft, os,
  "Estimated five-year overall survival was 96.7% with ovarian suppression plus tamoxifen and 95.1% with tamoxifen alone.", softSurvival);
cite("p147-soft-her2", soft, dfs,
  "The investigators described a possible larger benefit from adding ovarian suppression in HER2-positive disease.",
  "The report describes a subgroup pattern without a numeric interaction test in the text. It cannot establish that HER2 status predicts benefit.");
cite("p147-soft-chemo", soft, "breast-cancer-free-interval",
  "Among women still premenopausal after chemotherapy, the hazard ratio for breast cancer recurrence with ovarian suppression plus tamoxifen versus tamoxifen alone was 0.78.",
  "The interval includes no effect. Prior chemotherapy reflected clinical risk and the trial did not assign chemotherapy at random.");
cite("p147-soft-severe", soft, ae,
  "Grade 3 or higher targeted adverse events occurred in 31.3% with ovarian suppression plus tamoxifen and 23.7% with tamoxifen alone.",
  "The comparison includes participants who started assigned treatment and had safety data. It counts selected adverse events.");
cite("p147-soft-stop", soft, "treatment-discontinuation",
  "Early tamoxifen discontinuation occurred in 16.7% with ovarian suppression and 21.7% with tamoxifen alone.",
  "Some women switched to another endocrine therapy. Stopping tamoxifen does not necessarily mean stopping endocrine treatment.");

const nonInferiority = "The interval includes both no difference and the prespecified margin. The trial could establish neither noninferiority nor worse survival with intermittent treatment.";
const extent = "This post hoc analysis used the SWOG definition of disease extent. Wide intervals include no difference, and separate estimates cannot establish an interaction.";
const questionnaire = "Participants knew their assignment. The number of paired responses varied by domain and the trial set a stricter threshold for the five comparisons. Early differences may fade.";
cite("p147-swog-os", swog, os,
  "The primary comparison of intermittent versus continuous androgen deprivation was inconclusive (hazard ratio for death 1.10, 90% confidence interval 0.99 to 1.23).", nonInferiority);
cite("p147-swog-os-secondary", swog, os,
  "The secondary two-sided analysis gave a 95% confidence interval of 0.97 to 1.25 for the hazard ratio for death with intermittent versus continuous therapy.",
  "This interval comes from a second analysis of the same deaths. It spans both no difference and the noninferiority margin.");
cite("p147-swog-median", swog, os,
  "Median survival from randomisation was 5.1 years with intermittent and 5.8 years with continuous androgen deprivation.",
  "Randomisation followed induction and required a PSA response. Survival from enrolment includes the additional induction period.");
cite("p147-swog-extent", swog, os,
  "The investigators described the survival results as generally consistent across subgroups.", extent);
cite("p147-swog-extensive", swog, os,
  "With extensive disease by SWOG criteria, the hazard ratio for death with intermittent versus continuous therapy was 1.02.", extent);
cite("p147-swog-minimal", swog, os,
  "With minimal disease by SWOG criteria, the hazard ratio for death with intermittent versus continuous therapy was 1.19.", extent);
cite("p147-swog-severe", swog, ae,
  "Grade 3 or 4 treatment-related adverse events occurred in 30.4% with intermittent and 32.7% with continuous therapy.",
  "The comparison covers events attributed to treatment. The absence of a clear difference cannot establish equal safety.");
cite("p147-swog-erectile", swog, "erectile-function",
  "At three months, the difference in change in erectile dysfunction was −10 percentage points (intermittent minus continuous therapy).", questionnaire);
cite("p147-swog-libido", swog, "quality-of-life",
  "At three months, the change in the share reporting high libido was +16 percentage points with intermittent therapy and −2 with continuous therapy.",
  "Few men answered this item. Some answered outside the requested period of sexual activity, and the comparison missed the prespecified significance threshold.");
cite("p147-swog-vitality", swog, "quality-of-life",
  "The difference in mean change in vitality at three months was 1.32 points for intermittent versus continuous therapy.", questionnaire);
cite("p147-swog-mental", swog, "quality-of-life",
  "The difference in mean change in mental health at three months favoured intermittent therapy by 2.88 points.", questionnaire);
cite("p147-swog-physical", swog, "quality-of-life",
  "The difference in mean change in physical functioning at three months was 1.83 points for intermittent versus continuous therapy.", questionnaire);

const cognition = "The trial counted early death and certain missing evaluations as cognitive deterioration. This endpoint includes events without a confirmed decline on testing.";
const survival = "The interval includes benefit and harm. The comparison cannot establish equal survival. Some patients initially assigned radiosurgery later received whole-brain treatment.";
const toxicity = "Only treated participants with a toxicity assessment contributed. Patients and clinicians knew the assignment, and follow-up may miss delayed effects.";
cite("p147-n107c-cognition", brain, "event-free-survival",
  "After resection of a brain metastasis, cognitive-deterioration-free survival favoured cavity radiosurgery over whole-brain radiotherapy (hazard ratio 0.47).", cognition);
cite("p147-n107c-cognition-median", brain, "event-free-survival",
  "Median cognitive-deterioration-free survival was 3.7 months with cavity radiosurgery and 3.0 months with whole-brain radiotherapy.", cognition);
cite("p147-n107c-os", brain, os,
  "The hazard ratio for death with cavity radiosurgery versus whole-brain radiotherapy was 1.07.", survival);
cite("p147-n107c-os-median", brain, os,
  "Median overall survival was 12.2 months with radiosurgery and 11.6 months with whole-brain radiotherapy.", survival);
cite("p147-n107c-intracranial", brain, "clinical-progression",
  "Intracranial progression occurred sooner with cavity radiosurgery than with whole-brain radiotherapy (hazard ratio 2.45).",
  "This secondary outcome includes progression elsewhere in the brain. Death was a competing event. The authors made no adjustment for multiple secondary comparisons.");
cite("p147-n107c-decline", brain, ae,
  "Among those tested at six months, cognitive deterioration affected 28 of 54 after radiosurgery and 41 of 48 after whole-brain radiotherapy.",
  "The comparison excludes patients who died or missed testing. Test completion can depend on health after treatment.");
cite("p147-n107c-long", brain, ae,
  "Among long-term survivors tested at twelve months, cognitive deterioration affected 15 of 25 after radiosurgery and 21 of 23 after whole-brain radiotherapy.",
  "Survival and testing determined subgroup membership after randomisation. These observations cannot estimate the treatment effect among everyone enrolled.");
cite("p147-n107c-severe", brain, ae,
  "Grade 3 or worse toxic effects regardless of attribution affected 36 of 93 after radiosurgery and 37 of 92 after whole-brain radiotherapy.", toxicity);
cite("p147-n107c-related", brain, ae,
  "Grade 3 or worse toxic effects considered at least possibly treatment related affected 11 of 93 after radiosurgery and 17 of 92 after whole-brain radiotherapy.", toxicity);

export function appendPool147(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name as keyof typeof additions];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
