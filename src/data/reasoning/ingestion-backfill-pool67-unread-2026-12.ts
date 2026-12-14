import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { first } from "./metastatic-colorectal/situations";

// Europe PMC fullTextXML, SHA-256 before parsing.
// PMC9036145 6e7e86b5738b63991e84f2ffb32f3aadb12061bd991a59defb11ff386756a1b4
// PMC9638025 4cbd92ee74a34a48eeca3dc3e25d513ca401bfd962de9e02484dce8538ae0a12
// PMC7619610 484510b8f20036df6805008a8688abb33651f5a56009d435c90d260b3074be88
// PMC13668664 831fa8b7236f7e81582cd9cb9f6b242637e67c60360bfc85ad802666f2924e6c

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const colorectal = addition([
  { id: "p67-f-induction", trial: "focus4", containedIn: "focus4-registered", n: 1315, description: "FOCUS4 participants completing 16 weeks of induction therapy." },
  { id: "p67-f-eligible", trial: "focus4", containedIn: "p67-f-induction", n: 908, description: "Stable or responding disease after induction and potentially eligible for randomisation." },
]);

// The comparison is with historical cohorts. Each antigen has its own per-protocol denominator.
const prevention = addition([
  { id: "p67-d-cvt", description: "DoRIS (NCT02834637), bivalent single-dose recipients in Tanzania and historical bivalent recipients in Costa Rica, negative at baseline for the relevant antibody and HPV DNA." },
  { id: "p67-d-india", description: "DoRIS (NCT02834637), nonavalent single-dose recipients and historical quadrivalent recipients in India, negative for the relevant antibody at baseline." },
  { id: "p67-d-young", containedIn: "p67-d-india", description: "The same DoRIS girls compared with Indian participants vaccinated before age 15." },
]);

// Both NHS-Galleri reports share the randomised cohort. The aggregate counts tests across visits.
const screening = addition([
  { id: "p67-g-all", trial: "nhs-galleri", n: 142250, description: "NHS-Galleri, all randomised participants in England aged 50 to 77 at enrolment." },
  { id: "p67-g-tested", trial: "nhs-galleri", containedIn: "p67-g-all", n: 71122, description: "Assigned to testing. The performance analysis includes 197,146 evaluable screening episodes across three rounds." },
  { id: "p67-g-cancer", trial: "nhs-galleri", containedIn: "p67-g-tested", n: 3637, description: "Participants diagnosed with cancer in the intervention arm." },
  { id: "p67-g-positive", trial: "nhs-galleri", containedIn: "p67-g-cancer", n: 937, description: "Participants with a primary cancer detected by Galleri." },
  { id: "p67-g-r1", trial: "nhs-galleri", containedIn: "p67-g-tested", n: 70325, overlapsWith: ["p67-g-r2", "p67-g-r3"], description: "Evaluable first-round screening tests." },
  { id: "p67-g-r2", trial: "nhs-galleri", containedIn: "p67-g-tested", n: 64498, overlapsWith: ["p67-g-r3"], description: "Evaluable second-round tests after excluding prior cancer diagnoses during the trial." },
  { id: "p67-g-r3", trial: "nhs-galleri", containedIn: "p67-g-tested", n: 62323, description: "Evaluable third-round tests after excluding prior cancer diagnoses during the trial." },
]);

const limits = {
  induction: "Completion describes the first-line phase before allocation to a maintenance strategy.",
  specimens: "The denominator is submitted samples analysed by the laboratories. A successful test did not guarantee a place in a trial.",
  eligibility: "The paper prints 68% alongside counts of 908 and 1,315. The counts are retained because that percentage does not round consistently. Stable disease counted towards eligibility.",
  entry: "Assignment describes access to the maintenance trials. It does not establish that a participant took a study drug.",
  attrition: "The discussion gives approximate reasons for attrition without exact denominators. They cannot be added across different stages of eligibility.",
  cvt: "The Costa Rican cohort was older with no age overlap for adjustment. This is an antibody response measured by ELISA, with no direct measure of cancer prevention.",
  india: "Age and vaccine formulation differed between cohorts. The measured response was an antibody concentration or seroconversion. Clinical protection was not measured.",
  discrepancy: "The abstract gives the estimate for the younger subgroup. The main Results and the comparison table agree on the estimate across ages. This comparison used historical controls.",
  young: "The age restriction was post hoc. The comparison used different vaccine formulations and measured antibody response only.",
  primary: "The event was the first qualifying diagnosis by any route during follow-up. The trial was not powered to establish a mortality benefit.",
  sequence: "Formal testing stopped at the first comparison. These intervals have no multiplicity adjustment and cannot establish benefit.",
  round: "Each round is descriptive. A diagnosis in an earlier round changes who remains at risk in later rounds.",
  return: "A return visit does not guarantee an evaluable test. Control samples were stored.",
  harms: "After referral, events depended on direct reports from participants or clinicians. Harms during diagnostic workup could have been missed.",
  route: "The denominator includes only intervention participants diagnosed with cancer. The percentage does not measure benefit from screening.",
  window: "These estimates use new primary cancers recorded within the screening window. A later cancer may fall outside that window.",
  aggregate: "People could contribute tests in several rounds. The pooled denominator counts screening episodes.",
  origin: "The analysis was restricted to true positives with predictions. Correct localisation among them does not measure sensitivity in the screening population.",
  sites: "Sensitivity varied by cancer type. Estimates for the selected cancers cannot be applied uniformly to each site.",
  stage: "Stage at detection describes the cancers found. It cannot establish that screening reduced late diagnoses.",
  mix: "This is the distribution among people with a detected cancer. It does not measure how often the assay missed this cancer type.",
  missed: "The denominator includes only people with a negative result and a subsequent cancer diagnosis within the study window.",
  recurrence: "This exploratory definition counts adjudicated recurrences as true positives. The main analysis counts only primary cancers.",
};

type Design = { noControl: string } | { historical: string } | { usualCare: true };
function study(data: SliceAddition, prefix: string, situation: Situation, endpoint: Endpoint,
  strategy: string, regimen: string, design: Design) {
  const intervention = [{ kind: "strategy" as const, id: strategy }];
  const comparator = "historical" in design ? [{ kind: "strategy" as const, id: design.historical }] : [];
  const comparatorKind = "historical" in design ? "active" : "noControl" in design ? "none" : "observation";
  const inference = "historical" in design ? "cross-trial" : "noControl" in design ? "single-arm" : "randomized-comparison";
  return (key: string, statement: string, limit: keyof typeof limits) => {
    const result = "p67-" + prefix + "-" + key;
    const id = result + "-claim";
    const applicability: Record<string, string> = {};
    if (limit === "young") applicability.subgroup = limits.young;
    if (limit === "young" || limit === "recurrence" || key === "late-second") applicability.analysis = limits[limit];
    data.bindings.push({ result, population: situation, intervention, comparator, comparatorKind, regimen, endpoint });
    data.claims.push({
      id, statement, situation, intervention, comparator, regimen, outcome: { endpoint },
      kind: endpoint === "adverse-event" ? "safety" : "rate",
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    const target = { claim: id };
    const basis = { result };
    data.defeaters.push({ id: id + "-limit", target, basis, kind: "undercutting", status: "residual", statement: limits[limit] });
    if ("noControl" in design) {
      data.defeaters.push({ id: id + "-no-control", target, basis, kind: "undercutting", status: "open", statement: design.noControl });
    }
  };
}

const platform = { noControl: "The registration phase had no parallel control. It cannot show whether this platform improved access or outcomes." };
const focus = study(colorectal, "f", first, "treatment-received", "focus4-registration", "First-line care and entry to randomised maintenance trials", platform);

const vaccine = { cancer: "prevention" };
const costa = study(prevention, "d", vaccine, "objective-response", "doris-bivalent", "HPV antibody response at 24 months after one dose, DoRIS versus CVT", { historical: "cvt-bivalent" });
const india = study(prevention, "d", vaccine, "objective-response", "doris-nonavalent", "HPV antibody response at 24 months after one dose, DoRIS versus IARC India", { historical: "iarc-india-quadrivalent" });

const screened = { cancer: "early-detection" };
const usual = { usualCare: true } as const;
const arm = { noControl: "This analysis describes only the tested arm of NHS-Galleri. It cannot establish the effect of adding screening to usual care." };
const strategy = "annual-galleri-screening";
// The first-event clock runs from randomisation until a qualifying diagnosis or censoring.
// The reported estimates are incidence rates and rate ratios, never survival probabilities.
const incidence = study(screening, "g", screened, "event-free-survival", strategy, "First qualifying cancer diagnosis per person-time at risk with testing versus usual care", usual);
const attend = study(screening, "g", screened, "treatment-received", strategy, "Attendance for annual blood collection in both arms", usual);
const safety = study(screening, "g", screened, "adverse-event", strategy, "Related events with testing versus usual care", usual);
const safetyArm = study(screening, "g", screened, "adverse-event", strategy, "Related events in the testing arm", arm);
const detected = study(screening, "g", screened, "ctdna-detection", strategy, "Route to diagnosis in the testing arm", arm);
const test = study(screening, "p", screened, "ctdna-detection", strategy, "Detection of cancer signals in cell-free DNA and confirmation of cancer", arm);

// PMC9036145
focus("induction", "Of 1,434 people registered with FOCUS4, 1,315 completed the initial course of first-line treatment.", "induction");
focus("eligible", "After first-line therapy, 908 of 1,315 FOCUS4 participants who completed induction had stable or responding disease and could be considered for randomisation.", "eligibility");
focus("stratification", "FOCUS4 laboratories assigned a molecular subgroup to 1,291 of 1,382 samples (93%).", "specimens");
focus("entry", "Of 1,434 patients registered in FOCUS4, 361 (25%) entered a randomised sub-trial.", "entry");
focus("molecular", "Of 1,434 patients registered in FOCUS4, 107 (7.5%) entered a molecularly stratified trial.", "entry");
focus("allocated", "Of 908 potential candidates in FOCUS4, 361 entered a randomised maintenance trial.", "entry");
focus("sample", "The FOCUS4 investigators reported 10% for insufficient sample submission or analysis when describing barriers to randomisation.", "attrition");
focus("progression", "The FOCUS4 investigators reported 27% for death or disease progression during induction when describing barriers to randomisation.", "attrition");
focus("access", "The FOCUS4 investigators reported that 60% of potential candidates lacked a suitable molecular trial or did not consent.", "entry");

// PMC9638025
costa("cvt-16-level", "For HPV16, the geometric mean antibody concentration after a single dose was 22.9 IU/mL in DoRIS and 17.7 IU/mL in Costa Rica.", "cvt");
costa("cvt-16-ratio", "The HPV16 antibody concentration ratio for DoRIS versus Costa Rica was 1.3 (95% CI 1 to 1.68).", "cvt");
costa("cvt-16-seropositive", "For HPV16, 147 of 148 participants in DoRIS and 96 of 97 in Costa Rica had detectable antibodies after a single dose.", "cvt");
costa("cvt-18-level", "For HPV18, the geometric mean antibody concentration after a single dose was 9.9 IU/mL in DoRIS and 8 IU/mL in Costa Rica.", "cvt");
costa("cvt-18-ratio", "The HPV18 antibody concentration ratio for DoRIS versus Costa Rica was 1.23 (95% CI 0.95 to 1.6).", "cvt");
costa("cvt-18-seropositive", "For HPV18, 139 of 141 participants in DoRIS and 96 of 97 in Costa Rica had detectable antibodies after a single dose.", "cvt");
india("india-16-level", "For HPV16, the geometric mean antibody concentration after a single dose was 13.7 IU/mL in DoRIS and 6.7 IU/mL in India.", "india");
india("india-16-ratio", "The HPV16 antibody concentration ratio for DoRIS versus India was 2.05 (95% CI 1.61 to 2.61).", "india");
india("india-16-adjusted", "The age-adjusted HPV16 antibody concentration ratio for DoRIS versus India was 1.29 (95% CI 0.91 to 1.82).", "india");
india("india-16-seropositive", "For HPV16, 144 of 145 participants in DoRIS and 121 of 131 in India had detectable antibodies after a single dose.", "india");
india("india-18-level", "For HPV18, the geometric mean antibody concentration after a single dose was 5.7 IU/mL in DoRIS and 2.2 IU/mL in India.", "india");
india("india-18-ratio", "The HPV18 antibody concentration ratio for DoRIS versus India was 2.57 (95% CI 2.02 to 3.27).", "discrepancy");
india("india-18-adjusted", "The age-adjusted HPV18 antibody concentration ratio for DoRIS versus India was 1.75 (95% CI 1.22 to 2.5).", "india");
india("india-18-seropositive", "For HPV18, 133 of 136 participants in DoRIS and 99 of 129 in India had detectable antibodies after a single dose.", "india");
india("young-16-ratio", "The HPV16 antibody concentration ratio for DoRIS versus India (younger girls) was 1.42 (95% CI 1.1 to 1.83).", "young");
india("young-16-adjusted", "The age-adjusted HPV16 antibody concentration ratio for DoRIS versus India (younger girls) was 1.29 (95% CI 0.94 to 1.76).", "young");
india("young-16-seropositive", "In the younger subgroup, the HPV16 seroconversion difference between DoRIS and India was -0.7 percentage points (95% CI -4 to 5).", "young");
india("young-18-ratio", "The HPV18 antibody concentration ratio for DoRIS versus India (younger girls) was 2.12 (95% CI 1.59 to 2.83).", "young");
india("young-18-adjusted", "The age-adjusted HPV18 antibody concentration ratio for DoRIS versus India (younger girls) was 1.75 (95% CI 1.23 to 2.49).", "young");
india("young-18-seropositive", "In the younger subgroup, the HPV18 seroconversion difference between DoRIS and India was 15.2 percentage points (95% CI 6.1 to 26.3).", "young");

// PMC7619610
incidence("late-specified", "Adding Galleri to usual care did not significantly reduce the rate of stage III or IV diagnoses across the prespecified cancers (rate ratio 1.03, 95% CI 0.92 to 1.14, p = 0.63).", "primary");
incidence("late-excluding", "For routinely staged cancers excluding prostate cancer, the stage III or IV incidence rate ratio with Galleri versus usual care was 1.07 (95% CI 0.97 to 1.17).", "sequence");
incidence("late-all", "For all routinely staged cancers, the stage III or IV incidence rate ratio with Galleri versus usual care was 1.05 (95% CI 0.97 to 1.14).", "sequence");
incidence("iv-specified", "For the twelve prespecified cancer types, the stage IV incidence rate ratio with Galleri versus usual care was 0.86 (95% CI 0.74 to 1).", "sequence");
incidence("iv-excluding", "For routinely staged cancers excluding prostate cancer, the stage IV incidence rate ratio with Galleri versus usual care was 0.88 (95% CI 0.77 to 1.01).", "sequence");
incidence("iv-all", "For all routinely staged cancers, the stage IV incidence rate ratio with Galleri versus usual care was 0.89 (95% CI 0.79 to 1.01).", "sequence");
incidence("late-first", "In the first NHS-Galleri round, the stage III or IV incidence rate ratio for the prespecified cancers was 1.19 (95% CI 0.98 to 1.43).", "round");
incidence("late-second", "In the second NHS-Galleri round, the stage III or IV incidence rate ratio for the prespecified cancers was 0.95 (95% CI 0.77 to 1.17).", "round");
incidence("late-third", "In the third NHS-Galleri round, the stage III or IV incidence rate ratio for the prespecified cancers was 0.88 (95% CI 0.73 to 1.07).", "round");
incidence("iv-first", "In the first NHS-Galleri round, the stage IV incidence rate ratio for the prespecified cancers was 0.91 (95% CI 0.71 to 1.18).", "round");
incidence("iv-second", "In the second NHS-Galleri round, the stage IV incidence rate ratio for the prespecified cancers was 0.78 (95% CI 0.57 to 1.06).", "round");
incidence("iv-third", "In the third NHS-Galleri round, the stage IV incidence rate ratio for the prespecified cancers was 0.74 (95% CI 0.57 to 0.95).", "round");
incidence("fatal", "Including fatal cancers at any stage gave an incidence rate ratio of 1.04 (95% CI 0.97 to 1.12) with Galleri versus usual care.", "sequence");
incidence("without-screening", "Excluding cancers with established screening programmes, the late-stage incidence rate ratio with Galleri versus usual care was 1.05 (95% CI 0.96 to 1.14).", "sequence");
incidence("late-rates", "For the prespecified types, stage III or IV incidence per 100,000 person-years was 300.5 with Galleri and 292.5 with usual care.", "primary");
incidence("iv-rates", "For the prespecified types, stage IV incidence per 100,000 person-years was 145.2 with Galleri and 168.5 with usual care.", "sequence");
incidence("late-counts", "The primary analysis counted 706 of 71,122 participants assigned to Galleri and 688 of 71,128 controls with stage III or IV cancer.", "primary");
attend("second", "In NHS-Galleri, 91.2% in the testing arm and 91.5% in the control arm returned for the second blood draw.", "return");
attend("third", "In NHS-Galleri, 88.4% in the testing arm and 88.7% in the control arm returned for the third blood draw.", "return");
safety("related", "In NHS-Galleri, 371 people (0.52%) in the testing arm and 321 (0.45%) in the control arm had related adverse events, with none reported as serious.", "harms");
safetyArm("study", "In the Galleri screening arm, 337 participants (0.47%) had study-related adverse events.", "harms");
safetyArm("device", "In the Galleri screening arm, 27 participants (0.04%) had device-related adverse events.", "harms");
safetyArm("both", "In the Galleri screening arm, 11 participants (0.02%) had both study-related and device-related adverse events.", "harms");
detected("route", "Of 3,637 people diagnosed with cancer in the intervention arm, 937 (25.8%) were diagnosed after a positive Galleri test.", "route");

// PMC13668664
test("signal-first", "In the first round of NHS-Galleri, 722 of 70,325 tests returned a cancer signal (1.03%).", "window");
test("detected-first", "In the first round of NHS-Galleri, 419 of 70,325 tests detected a primary cancer (0.6%).", "window");
test("ppv-first", "In the first round of NHS-Galleri, 419 of 722 positive tests were linked to a primary cancer (58%).", "window");
test("npv-first", "In the first round of NHS-Galleri, 68,895 of 69,603 negative tests had no primary cancer recorded within the follow-up window (98.98%).", "window");
test("specificity-first", "In the first round of NHS-Galleri, 68,895 of 69,198 tests without a recorded primary cancer were negative (99.56%).", "window");
test("fp-first", "In the first round of NHS-Galleri, 303 of 69,198 tests without a recorded primary cancer were positive (0.44%).", "window");
test("sensitivity-first", "In the first round of NHS-Galleri, 419 of 1,127 screening episodes with a primary cancer diagnosis had a positive test (37.2%).", "window");
test("origin-first", "In the first round of NHS-Galleri, 392 of 419 true positives had a correct first or second prediction of cancer origin (93.6%).", "origin");
test("first-first", "In the first round of NHS-Galleri, 373 of 419 true positives had a correct first prediction of cancer origin (89%).", "origin");
test("rescue-first", "In the first round of NHS-Galleri, 19 of 42 true positives with an incorrect first prediction and a second prediction had the right origin listed second (45.2%).", "origin");
test("nns-first", "In the first round of NHS-Galleri, the number needed to screen to detect one cancer was 168 (95% CI 153 to 185).", "window");
test("lr-pos-first", "In the first round of NHS-Galleri, the positive likelihood ratio was 84.9 (95% CI 74.1 to 97.2).", "window");
test("lr-neg-first", "In the first round of NHS-Galleri, the negative likelihood ratio was 0.63 (95% CI 0.6 to 0.66).", "window");
test("twelve-first", "In the first round of NHS-Galleri, sensitivity for the prespecified cancer types was 63.4% (95% CI 58.9 to 67.7%).", "sites");
test("signal-second", "In the second round of NHS-Galleri, 518 of 64,498 tests returned a cancer signal (0.8%).", "window");
test("detected-second", "In the second round of NHS-Galleri, 261 of 64,498 tests detected a primary cancer (0.4%).", "window");
test("ppv-second", "In the second round of NHS-Galleri, 261 of 518 positive tests were linked to a primary cancer (50.4%).", "window");
test("npv-second", "In the second round of NHS-Galleri, 63,278 of 63,980 negative tests had no primary cancer recorded within the follow-up window (98.9%).", "window");
test("specificity-second", "In the second round of NHS-Galleri, 63,278 of 63,535 tests without a recorded primary cancer were negative (99.6%).", "window");
test("fp-second", "In the second round of NHS-Galleri, 257 of 63,535 tests without a recorded primary cancer were positive (0.4%).", "window");
test("sensitivity-second", "In the second round of NHS-Galleri, 261 of 963 screening episodes with a primary cancer diagnosis had a positive test (27.1%).", "window");
test("origin-second", "In the second round of NHS-Galleri, 241 of 261 true positives had a correct first or second prediction of cancer origin (92.3%).", "origin");
test("first-second", "In the second round of NHS-Galleri, 224 of 261 true positives had a correct first prediction of cancer origin (85.8%).", "origin");
test("rescue-second", "In the second round of NHS-Galleri, 17 of 33 true positives with an incorrect first prediction and a second prediction had the right origin listed second (51.5%).", "origin");
test("nns-second", "In the second round of NHS-Galleri, the number needed to screen to detect one cancer was 247 (95% CI 219 to 279).", "window");
test("lr-pos-second", "In the second round of NHS-Galleri, the positive likelihood ratio was 67 (95% CI 57.1 to 78.6).", "window");
test("lr-neg-second", "In the second round of NHS-Galleri, the negative likelihood ratio was 0.73 (95% CI 0.7 to 0.76).", "window");
test("twelve-second", "In the second round of NHS-Galleri, sensitivity for the prespecified cancer types was 47.6% (95% CI 42.5 to 52.8%).", "sites");
test("signal-third", "In the third round of NHS-Galleri, 561 of 62,323 tests returned a cancer signal (0.9%).", "window");
test("detected-third", "In the third round of NHS-Galleri, 257 of 62,323 tests detected a primary cancer (0.41%).", "window");
test("ppv-third", "In the third round of NHS-Galleri, 257 of 561 positive tests were linked to a primary cancer (45.8%).", "window");
test("npv-third", "In the third round of NHS-Galleri, 61,058 of 61,762 negative tests had no primary cancer recorded within the follow-up window (98.86%).", "window");
test("specificity-third", "In the third round of NHS-Galleri, 61,058 of 61,362 tests without a recorded primary cancer were negative (99.5%).", "window");
test("fp-third", "In the third round of NHS-Galleri, 304 of 61,362 tests without a recorded primary cancer were positive (0.5%).", "window");
test("sensitivity-third", "In the third round of NHS-Galleri, 257 of 961 screening episodes with a primary cancer diagnosis had a positive test (26.7%).", "window");
test("origin-third", "In the third round of NHS-Galleri, 234 of 257 true positives had a correct first or second prediction of cancer origin (91.1%).", "origin");
test("first-third", "In the third round of NHS-Galleri, 218 of 257 true positives had a correct first prediction of cancer origin (84.8%).", "origin");
test("rescue-third", "In the third round of NHS-Galleri, 16 of 36 true positives with an incorrect first prediction and a second prediction had the right origin listed second (44.4%).", "origin");
test("nns-third", "In the third round of NHS-Galleri, the number needed to screen to detect one cancer was 243 (95% CI 215 to 274).", "window");
test("lr-pos-third", "In the third round of NHS-Galleri, the positive likelihood ratio was 54 (95% CI 46.3 to 62.9).", "window");
test("lr-neg-third", "In the third round of NHS-Galleri, the negative likelihood ratio was 0.74 (95% CI 0.71 to 0.76).", "window");
test("twelve-third", "In the third round of NHS-Galleri, sensitivity for the prespecified cancer types was 50.7% (95% CI 45.6 to 55.7%).", "sites");
test("signal-aggregate", "Across NHS-Galleri rounds, 1,801 of 197,146 tests returned a cancer signal (0.91%).", "aggregate");
test("detected-aggregate", "Across NHS-Galleri rounds, 937 of 197,146 tests detected a primary cancer (0.48%).", "aggregate");
test("ppv-aggregate", "Across NHS-Galleri rounds, 937 of 1,801 positive tests were linked to a primary cancer (52%).", "aggregate");
test("npv-aggregate", "Across NHS-Galleri rounds, 193,231 of 195,345 negative tests had no primary cancer recorded within the follow-up window (98.92%).", "aggregate");
test("specificity-aggregate", "Across NHS-Galleri rounds, 193,231 of 194,095 tests without a recorded primary cancer were negative (99.55%).", "aggregate");
test("fp-aggregate", "Across NHS-Galleri rounds, 864 of 194,095 tests without a recorded primary cancer were positive (0.45%).", "aggregate");
test("sensitivity-aggregate", "Across NHS-Galleri rounds, 937 of 3,051 screening episodes with a primary cancer diagnosis had a positive test (30.7%).", "aggregate");
test("origin-aggregate", "Across NHS-Galleri rounds, 867 of 937 true positives had a correct first or second prediction of cancer origin (92.5%).", "origin");
test("first-aggregate", "Across NHS-Galleri rounds, 815 of 937 true positives had a correct first prediction of cancer origin (87%).", "origin");
test("rescue-aggregate", "Across NHS-Galleri rounds, 52 of 111 true positives with an incorrect first prediction and a second prediction had the right origin listed second (46.8%).", "origin");
test("nns-aggregate", "Across NHS-Galleri rounds, the number needed to screen to detect one cancer was 210 (95% CI 197 to 224).", "aggregate");
test("lr-pos-aggregate", "Across NHS-Galleri rounds, the positive likelihood ratio was 69 (95% CI 63.4 to 75.1).", "aggregate");
test("lr-neg-aggregate", "Across NHS-Galleri rounds, the negative likelihood ratio was 0.7 (95% CI 0.68 to 0.71).", "aggregate");
test("liver", "Across NHS-Galleri rounds, 32 of 36 screening episodes with liver or bile duct cancer had a positive test (88.9%).", "sites");
test("stage-early-1", "Of 419 NHS-Galleri detections in the first round, 166 (39.6%) were stage I–II.", "stage");
test("stage-preiv-1", "Of 419 NHS-Galleri detections in the first round, 289 (69%) were stage I–III.", "stage");
test("stage-early-2", "Of 261 NHS-Galleri detections in the second round, 105 (40.2%) were stage I–II.", "stage");
test("stage-preiv-2", "Of 261 NHS-Galleri detections in the second round, 180 (69%) were stage I–III.", "stage");
test("stage-early-3", "Of 257 NHS-Galleri detections in the third round, 95 (37%) were stage I–II.", "stage");
test("stage-preiv-3", "Of 257 NHS-Galleri detections in the third round, 171 (66.5%) were stage I–III.", "stage");
test("stage-early-4", "Of 937 NHS-Galleri detections in all rounds, 366 (39.1%) were stage I–II.", "stage");
test("stage-preiv-4", "Of 937 NHS-Galleri detections in all rounds, 640 (68.3%) were stage I–III.", "stage");
test("site-colorectal", "Of 937 participants with cancer detected by Galleri, 186 (19.9%) had a colorectal cancer classification.", "mix");
test("site-lung", "Of 937 participants with cancer detected by Galleri, 127 (13.6%) had a lung cancer classification.", "mix");
test("site-oesophageal", "Of 937 participants with cancer detected by Galleri, 42 (4.5%) had a oesophageal cancer classification.", "mix");
test("site-pancreatic", "Of 937 participants with cancer detected by Galleri, 36 (3.8%) had a pancreatic cancer classification.", "mix");
test("site-ovarian", "Of 937 participants with cancer detected by Galleri, 34 (3.6%) had a ovarian cancer classification.", "mix");
test("site-liver", "Of 937 participants with cancer detected by Galleri, 32 (3.4%) had a liver or bile duct cancer classification.", "mix");
test("missed-first", "Among 708 false-negative results in the first NHS-Galleri round, 478 (67.5%) involved stage I–II disease.", "missed");
test("missed-second", "Among 702 false-negative results in the second NHS-Galleri round, 462 (65.8%) involved stage I–II disease.", "missed");
test("missed-third", "Among 704 false-negative results in the third NHS-Galleri round, 473 (67.2%) involved stage I–II disease.", "missed");
test("recurrence-first", "Counting recurrences, 436 of 722 positive tests (60.4%) in the first NHS-Galleri round were linked to cancer.", "recurrence");
test("recurrence-second", "Counting recurrences, 268 of 518 positive tests (51.7%) in the second NHS-Galleri round were linked to cancer.", "recurrence");
test("recurrence-third", "Counting recurrences, 269 of 561 positive tests (48%) in the third NHS-Galleri round were linked to cancer.", "recurrence");

const additions: Record<string, SliceAddition> = {
  "metastatic-colorectal": colorectal,
  "gynae-endometrial-cervical": prevention,
  "colon-adjuvant": screening,
};

export function appendPool67(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
