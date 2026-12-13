import { paperResults } from "../paper-results";
import { PaperResultSchema, type PaperResult, type PaperResultInput } from "@/lib/paper-result";
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// PMC JATS body paragraphs and table rows. Pipes separate adjacent cells, including empty ones.
const prose = (text: string, location = "Results") => ({ text, location });
const methods = (text: string) => prose(text, "Methods");
const table = (number: number, text: string, tableHeader?: string) => ({
  ...prose(text, "Table " + number), ...(tableHeader ? { tableHeader } : {}),
});
const ci = (lower: number, upper: number, levelPercent = 95) => ({ lower, upper, levelPercent });
const strategy = (id: string) => ({ kind: "strategy" as const, id });

type Clinical = Extract<PaperResultInput, { kind: "relative-effect" | "interaction-test" | "stated-comparison" | "observed-proportion" |
  "reported-percentage" | "model-estimated-proportion" | "median-time-to-event" }>;
type Reading<T> = T extends Clinical
  ? Omit<T, "id" | "endpoint" | "population" | "groupBasis" | "source" | "context"> & { population?: string }
  : never;
type Study = {
  pmid: string; pmcid: string; prefix: string; slice: string; cancer: string;
  cohort: string; population: string; cohorts: SliceAddition["cohorts"];
  contrast: Required<Pick<ResultBindingInput, "regimen" | "intervention" | "comparator" | "comparatorKind">>;
};

const additions: Record<string, SliceAddition> = {};
export const pool117Results: Record<string, PaperResult[]> = {};

function study(s: Study) {
  const data: SliceAddition = additions[s.slice] ??= { claims: [], bindings: [], cohorts: [], defeaters: [] };
  data.cohorts.push(...s.cohorts);
  const rows: PaperResult[] = [];
  pool117Results[s.pmid] = rows;
  const situation = { cancer: s.cancer };
  const single = s.contrast.comparatorKind === "none";
  const groupBasis = single ? "single-group" : s.contrast.comparatorKind === "active" ? "assigned-strategy" : "assigned-treatment";
  return (key: string, endpoint: Endpoint, label: string, row: Reading<Clinical>,
    sourceSpan: ReturnType<typeof prose>, sourceContext: ReturnType<typeof prose>, statement: string, limit: string) => {
    const result = s.prefix + "-" + key;
    const id = result + "-claim";
    rows.push(PaperResultSchema.parse({
      id: result, cohort: s.cohort, population: s.population, groupBasis, endpoint: label, endpointType: "clinical",
      ...row,
      source: { section: "full-text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${s.pmcid}/`, ...sourceSpan },
      context: { text: sourceContext.text, location: sourceContext.location },
    }));
    data.bindings.push({ result, population: situation, endpoint, ...s.contrast });
    const applicability: Record<string, string> = {};
    if (row.analysis === "post-hoc" || row.analysis === "exploratory") applicability.analysis = limit;
    if (row.subgroup) applicability.subgroup = limit;
    if (row.kind === "relative-effect" && row.confidenceInterval && row.confidenceInterval.lower < 1 && row.confidenceInterval.upper > 1) {
      applicability.imprecise = "The interval includes no difference between groups.";
    }
    data.claims.push({
      id, statement, situation, outcome: { endpoint, timeOrigin: row.timeOrigin },
      intervention: s.contrast.intervention, comparator: s.contrast.comparator, regimen: s.contrast.regimen,
      kind: row.endpointType === "safety" ? "safety" : single || row.subgroup ? "rate" : "effect",
      evidence: [{ result, direction: "supports", applicability,
        inference: single ? "single-arm" : row.subgroup || endpoint === "early-death" ? "rate-description" : "randomized-comparison" }],
    });
    data.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: (single ? "There was no control arm. " : "") + limit,
    });
  };
}

const hazard = (group: string) => (estimate: number, low: number, high: number) => ({
  kind: "relative-effect" as const, measure: "hazard-ratio" as const, group, referenceGroup: "Placebo",
  estimate, confidenceInterval: ci(low, high), timeOrigin: "randomization" as const, analysisSet: "intention-to-treat" as const,
});

// As in the screening series in Pool 67, the event is the first qualifying diagnosis.
const vital = study({
  pmid: "30415629", pmcid: "PMC6425757", prefix: "p117-vital", slice: "colon-adjuvant", cancer: "prevention",
  cohort: "p117-vital", population: "VITAL participants in the United States, men aged at least 50 and women aged at least 55",
  cohorts: [{ id: "p117-vital", trial: "vital", n: 25871, description: "VITAL participants randomised to vitamin D or placebo across both omega-3 assignments." }],
  contrast: { intervention: [strategy("vitamin-d-supplementation")], comparator: [], comparatorKind: "placebo",
    regimen: "Daily vitamin D versus placebo in the factorial prevention trial" },
});
const vitamin = hazard("Vitamin D");
const vitalMethods = methods("Primary analyses compared main effects of vitamin D on cancer and cardiovascular disease using Cox proportional hazards models controlling for age, sex, and omega-3 randomization group. Person-time was counted from randomization to the endpoint, to death, or to end of the trial on December 31, 2017.");
const vitalHeader = table(2, "Vitamin D (N = 12,927) | Placebo (N = 12,944) | HR | 95% CI");
const sites = "These secondary outcomes involve fewer diagnoses than the main analysis. Multiple comparisons increase the chance of a misleading result.";
vital("invasive", "event-free-survival", "First diagnosis of invasive cancer",
  { ...vitamin(0.96, 0.88, 1.06), analysis: "primary", nEvents: 1617, hypothesisTest: { pValue: 0.47 } },
  prose("A total of 1,617 participants developed the primary endpoint of total invasive cancer, with event rates similar in the vitamin D and placebo group (793 vs. 824 cancers; HR=0.96 [95% confidence interval, 0.88–1.06]; p-value=0.47) (Table 2)."), vitalMethods,
  "In VITAL, the hazard ratio for invasive cancer with vitamin D versus placebo was 0.96 (95% CI 0.88 to 1.06).",
  "The trial did not establish a reduction in cancer incidence. Effects beyond the intervention period remain uncertain.");
vital("cardiovascular", "cardiac-event", "Major cardiovascular event",
  { ...vitamin(0.97, 0.85, 1.12), analysis: "primary", nEvents: 805, hypothesisTest: { pValue: 0.69 } },
  prose("For major cardiovascular events (myocardial infarction, stroke, and cardiovascular death), 805 cases occurred during follow-up; event rates were similar in the vitamin D and placebo groups (396 vs. 409 events; HR=0.97 [0.85–1.12]; p-value=0.69) (Table 2)."), vitalMethods,
  "The hazard ratio for a major cardiovascular event with vitamin D versus placebo was 0.97 (95% CI 0.85 to 1.12).",
  "The combined outcome covers heart attack, stroke and cardiovascular death. It cannot establish an effect on each component.");
vital("deaths", "overall-survival", "All-cause mortality",
  { ...vitamin(0.99, 0.87, 1.12), maturity: { note: "Mortality follow-up was over 98% complete during the intervention." } },
  table(2, "All-cause mortality | 485 | 493 | 0.99 | 0.87–1.12"),
  prose("The mean response rate to questionnaires was 93.1%, and mortality follow-up was >98% over the 5.3-year follow-up."),
  "The hazard ratio for death from any cause with vitamin D versus placebo was 0.99 (95% CI 0.87 to 1.12).",
  "This estimate covers follow-up during the trial. Later effects cannot be inferred.");
vital("cancer-deaths", "disease-specific-survival", "Death from cancer",
  { ...vitamin(0.83, 0.67, 1.02), analysis: "secondary", hazards: "non-proportional" },
  table(2, "Cancer death | 154 | 187 | 0.83 | 0.67–1.02"), prose("However, the test for proportionality over time was statistically significant for cancer mortality."),
  "For cancer death, the hazard ratio with vitamin D versus placebo was 0.83 (95% CI 0.67 to 1.02).",
  "The hazard ratio varied over time. Analyses removing early cancer deaths were outside the protocol.");
vital("late-deaths", "disease-specific-survival", "Cancer death excluding the first two years",
  { ...vitamin(0.75, 0.59, 0.96), analysis: "post-hoc" },
  table(2, "Cancer death | 112 | 149 | 0.75 | 0.59–0.96"),
  prose("In an analysis excluding 1 and 2 years of follow-up, and that was not specified in the protocol, cancer mortality was significantly reduced in both (HR=0.79 [0.63–0.99] and HR=0.75 [0.59–0.96], respectively)."),
  "After excluding the first two years, the hazard ratio for cancer death with vitamin D versus placebo was 0.75 (95% CI 0.59 to 0.96).",
  "The investigators chose this mortality analysis outside the protocol. It cannot replace the full follow-up estimate.");
vital("breast", "event-free-survival", "Incident breast cancer",
  { ...vitamin(1.02, 0.79, 1.31), analysis: "secondary" }, table(2, "Breast | 124 | 122 | 1.02 | 0.79–1.31"), vitalHeader,
  "The hazard ratio for breast cancer with vitamin D versus placebo was 1.02 (95% CI 0.79 to 1.31).", sites);
vital("prostate", "event-free-survival", "Incident prostate cancer",
  { ...vitamin(0.88, 0.72, 1.07), analysis: "secondary" }, table(2, "Prostate | 192 | 219 | 0.88 | 0.72–1.07"), vitalHeader,
  "The hazard ratio for prostate cancer with vitamin D versus placebo was 0.88 (95% CI 0.72 to 1.07).", sites);
vital("colorectal", "event-free-survival", "Incident colorectal cancer",
  { ...vitamin(1.09, 0.73, 1.62), analysis: "secondary" }, table(2, "Colorectal | 51 | 47 | 1.09 | 0.73–1.62"), vitalHeader,
  "The hazard ratio for colorectal cancer with vitamin D versus placebo was 1.09 (95% CI 0.73 to 1.62).", sites);
vital("bmi", "event-free-survival", "Invasive cancer by baseline body mass index",
  { kind: "interaction-test", contrast: "Vitamin D versus placebo", modifier: "Body mass index in three categories",
    hypothesisTest: { pValue: 0.002 }, multiplicity: { adjusted: false } },
  table(3, "Body Mass Index (kg/m2) | 25254 |  |  |  | 0.002 |  |  |  | 0.66"),
  table(3, "Subgroup | Total | Vit D | Placebo | HR (95%CI) |  | Vit D | Placebo | HR (95%CI) | P-value"),
  "The interaction test for vitamin D and body mass index on invasive cancer incidence gave P = 0.002.",
  "The trial examined multiple subgroups. The interaction does not establish which patients would benefit from supplements.");
vital("harms", "adverse-event", "Hypercalcaemia, kidney stones or gastrointestinal symptoms",
  { kind: "stated-comparison", endpointType: "safety", groups: [{ group: "Vitamin D" }, { group: "Placebo" }],
    direction: "No significant increases reported", numbersIn: "Supplementary Table S4" },
  prose("There were no significant increases in diagnoses of hypercalcemia, kidney stones, or gastrointestinal symptoms between treatment groups (Table S4, Supplementary Appendix)."),
  methods("The incidence of potential side effects by randomized group was also compared."),
  "VITAL reported no significant increases in hypercalcaemia, kidney stones or gastrointestinal symptoms with vitamin D.",
  "The main text gives no event counts here. A nonsignificant comparison cannot establish equal risk.");

// Same randomised participants as the subsequent cancer analysis in Pool 49.
const aspree = study({
  pmid: "30221595", pmcid: "PMC6433466", prefix: "p117-aspree", slice: "colon-adjuvant", cancer: "prevention",
  cohort: "p49-asp", population: "Community-dwelling older adults in Australia and the United States in ASPREE", cohorts: [],
  contrast: { intervention: ["aspirin"], comparator: [], comparatorKind: "placebo", regimen: "Daily low-dose aspirin versus placebo for primary prevention" },
});
const aspirin = hazard("Aspirin");
const deathHeader = table(1, "Cause of Death | Overall (N = 19,114) | Aspirin (N = 9525) | Placebo (N = 9589) | Hazard Ratio (95% CI)");
const siteHeader = table(2, "Type of Cancer | Aspirin (N = 9525) | Placebo (N = 9589) | Hazard Ratio (95% CI)");
const postHoc = "The cause-specific comparisons were exploratory and unadjusted for multiple testing. Individual cancer sites had few deaths.";
aspree("mortality", "overall-survival", "Death from any cause",
  { ...aspirin(1.14, 1.01, 1.29), analysis: "secondary", maturity: { eventsObserved: 1052 }, multiplicity: { adjusted: false } },
  table(1, "Any | 1052 | 558 (5.9) | 494 (5.2) | 1.14 (1.01–1.29)"), deathHeader,
  "In ASPREE, the hazard ratio for death from any cause with aspirin versus placebo was 1.14 (95% CI 1.01 to 1.29).",
  "Mortality was a secondary endpoint. The difference did not reach significance after accounting for multiple comparisons.");
aspree("cancer", "disease-specific-survival", "Death attributed to cancer",
  { ...aspirin(1.31, 1.10, 1.56), analysis: "post-hoc", nEvents: 522, multiplicity: { adjusted: false } },
  table(1, "Cancer† | 522 | 295 (3.1) | 227 (2.3) | 1.31 (1.10–1.56)"), deathHeader,
  "Cancer was the underlying cause of death in 295 aspirin recipients and 227 placebo recipients (hazard ratio 1.31, 95% CI 1.10 to 1.56).",
  "The unexpected difference came from an exploratory cause-of-death analysis. It does not establish an increase in cancer incidence.");
aspree("bleeding", "adverse-event", "Fatal major haemorrhage including haemorrhagic stroke",
  { ...aspirin(1.13, 0.66, 1.94), endpointType: "safety", analysis: "post-hoc", nEvents: 53 },
  table(1, "Major hemorrhage, including hemorrhagic stroke§ | 53 | 28 (0.3) | 25 (0.3) | 1.13 (0.66–1.94)"), deathHeader,
  "Major bleeding accounted for 28 deaths with aspirin and 25 with placebo (hazard ratio 1.13, 95% CI 0.66 to 1.94).",
  "Only fatal bleeding is counted. The wide interval leaves substantial uncertainty about the size and direction of the difference.");
aspree("country", "overall-survival", "All-cause mortality by country",
  { kind: "interaction-test", contrast: "Aspirin versus placebo", modifier: "Country of origin", strata: ["Australia", "United States"],
    hypothesisTest: { pValue: 0.02 }, multiplicity: { adjusted: false } },
  prose("The effect of aspirin on all-cause mortality appeared to be consistent across a series of prespecified and nonprespecified subgroups (Fig. 2, and Fig. S1 and Table S6 in the Supplementary Appendix). The only significant interaction term was country of origin (P = 0.02); the effect of aspirin on mortality appeared to be limited to Australian participants."),
  prose("Interpretation of this interaction is limited because P values were not adjusted for multiple comparisons and is complicated by differences between participants from the two countries in age and race (and possibly other factors)."),
  "The interaction between country and aspirin assignment for all-cause mortality gave P = 0.02.",
  "The countries differed in age and racial composition. The investigators tested multiple interactions without adjustment.");
aspree("lung", "disease-specific-survival", "Death from lung cancer",
  { ...aspirin(1.09, 0.74, 1.59), analysis: "post-hoc", multiplicity: { adjusted: false } },
  table(2, "Lung | 55 | 1.3 | 51 | 1.2 | 1.09 (0.74–1.59)"), siteHeader,
  "For death from lung cancer, the hazard ratio with aspirin versus placebo was 1.09 (95% CI 0.74 to 1.59).", postHoc);
aspree("colorectal", "disease-specific-survival", "Death from colorectal cancer",
  { ...aspirin(1.77, 1.02, 3.06), analysis: "post-hoc", multiplicity: { adjusted: false } },
  table(2, "Colorectal | 35 | 0.8 | 20 | 0.5 | 1.77 (1.02–3.06)"), siteHeader,
  "For death from colorectal cancer, the hazard ratio with aspirin versus placebo was 1.77 (95% CI 1.02 to 3.06).", postHoc);
aspree("pancreatic", "disease-specific-survival", "Death from pancreatic cancer",
  { ...aspirin(1.4, 0.8, 2.45), analysis: "post-hoc", multiplicity: { adjusted: false } },
  table(2, "Pancreatic | 29 | 0.7 | 21 | 0.5 | 1.40 (0.80–2.45)"), siteHeader,
  "For death from pancreatic cancer, the hazard ratio with aspirin versus placebo was 1.4 (95% CI 0.8 to 2.45).", postHoc);
aspree("haematological", "disease-specific-survival", "Death from haematological cancer",
  { ...aspirin(1.27, 0.7, 2.33), analysis: "post-hoc", multiplicity: { adjusted: false } },
  table(2, "Hematologic | 24 | 0.6 | 19 | 0.4 | 1.27 (0.70–2.33)"), siteHeader,
  "For death from haematological cancer, the hazard ratio with aspirin versus placebo was 1.27 (95% CI 0.7 to 2.33).", postHoc);
aspree("prostate", "prostate-cancer-mortality", "Death from prostate cancer",
  { ...aspirin(1.07, 0.55, 2.08), analysis: "post-hoc", multiplicity: { adjusted: false } },
  table(2, "Prostate | 18 | 0.4 | 17 | 0.4 | 1.07 (0.55–2.08)"), siteHeader,
  "For death from prostate cancer, the hazard ratio with aspirin versus placebo was 1.07 (95% CI 0.55 to 2.08).", postHoc);
aspree("ovarian-or-endometrial", "disease-specific-survival", "Death from ovarian or endometrial cancer",
  { ...aspirin(1.16, 0.55, 2.45), analysis: "post-hoc", multiplicity: { adjusted: false } },
  table(2, "Ovarian or endometrial | 15 | 0.3 | 13 | 0.3 | 1.16 (0.55–2.45)"), siteHeader,
  "For death from ovarian or endometrial cancer, the hazard ratio with aspirin versus placebo was 1.16 (95% CI 0.55 to 2.45).", postHoc);
aspree("breast", "breast-cancer-mortality", "Death from breast cancer",
  { ...aspirin(2.16, 0.88, 5.31), analysis: "post-hoc", multiplicity: { adjusted: false } },
  table(2, "Breast | 15 | 0.3 | 7 | 0.2 | 2.16 (0.88–5.31)"), siteHeader,
  "For death from breast cancer, the hazard ratio with aspirin versus placebo was 2.16 (95% CI 0.88 to 5.31).", postHoc);
aspree("brain", "disease-specific-survival", "Death from brain cancer",
  { ...aspirin(1.46, 0.62, 3.41), analysis: "post-hoc", multiplicity: { adjusted: false } },
  table(2, "Brain | 13 | 0.3 | 9 | 0.2 | 1.46 (0.62–3.41)"), siteHeader,
  "For death from brain cancer, the hazard ratio with aspirin versus placebo was 1.46 (95% CI 0.62 to 3.41).", postHoc);
aspree("melanoma", "disease-specific-survival", "Death from melanoma",
  { ...aspirin(1.51, 0.62, 3.7), analysis: "post-hoc", multiplicity: { adjusted: false } },
  table(2, "Melanoma | 12 | 0.3 | 8 | 0.2 | 1.51 (0.62–3.70)"), siteHeader,
  "For death from melanoma, the hazard ratio with aspirin versus placebo was 1.51 (95% CI 0.62 to 3.7).", postHoc);

const screen = study({
  pmid: "36477032", pmcid: "PMC9870590", prefix: "p117-gbg", slice: "prostate-localised", cancer: "early-detection",
  cohort: "p117-gbg", population: "Men participating in the first round of GÖTEBORG-2 screening in Sweden",
  cohorts: [
    { id: "p117-gbg", trial: "goteborg-2", n: 17980, description: "Participants who underwent PSA testing in the first round." },
    { id: "p117-gbg-mri", containedIn: "p117-gbg", description: "Participants with elevated PSA and a PI-RADS score of 1 or 2." },
    { id: "p117-gbg-biopsy", containedIn: "p117-gbg", description: "Participants who underwent biopsy and were monitored for complications." },
  ],
  contrast: { intervention: [strategy("mri-targeted-biopsy-pathway")], comparator: [strategy("systematic-plus-targeted-biopsy")],
    comparatorKind: "active", regimen: "MRI-directed biopsy with a systematic biopsy exception for high PSA versus routine systematic biopsy with targeting of suspicious lesions" },
});
const definition = methods("The primary outcome was clinically insignificant prostate cancer, defined as a Gleason score of 3+3. The secondary outcome was clinically significant prostate cancer, defined as a Gleason score of 3+4 or higher.");
const firstRound = "The first screening round measures detection. Fewer low-grade diagnoses do not establish how many cancers would have caused symptoms or death.";
const risk = (estimate: number, low: number, high: number) => ({
  kind: "relative-effect" as const, measure: "risk-ratio" as const, group: "MRI-directed pathway", referenceGroup: "Systematic plus targeted biopsy",
  estimate, confidenceInterval: ci(low, high), analysisSet: "intention-to-treat" as const,
  missingData: "The main analysis counted participants with a biopsy indication but no biopsy as having no cancer.",
});
screen("low-grade", "event-free-survival", "Detection of clinically insignificant prostate cancer in the first round",
  { ...risk(0.46, 0.33, 0.64), analysis: "primary", hypothesisTest: { pValue: 0.001, relation: "less-than", test: "Score method" } },
  prose("A total of 66 of the 11,986 participants in the experimental group (0.6%) received a diagnosis of clinically insignificant prostate cancer, as compared with 72 of 5994 participants (1.2%) in the reference group, a difference of −0.7 percentage points (95% confidence interval [CI], −1.0 to −0.4; relative risk, 0.46; 95% CI, 0.33 to 0.64; P<0.001)."), definition,
  "The MRI-directed pathway detected fewer clinically insignificant cancers than systematic plus targeted biopsy (relative risk 0.46, 95% CI 0.33 to 0.64).", firstRound);
screen("significant", "event-free-survival", "Detection of clinically significant prostate cancer in the first round",
  { ...risk(0.81, 0.60, 1.10), analysis: "secondary" },
  prose("Clinically significant cancer was detected in 110 participants (0.9%) in the experimental group, as compared with 68 (1.1%) in the reference group (relative risk, 0.81; 95% CI, 0.60 to 1.10)."), definition,
  "For clinically significant cancer detection, the relative risk with the MRI-directed pathway was 0.81 (95% CI 0.60 to 1.10).",
  "The interval allows for missed clinically significant disease. The trial did not test equivalence.");
screen("any", "event-free-survival", "Any prostate cancer detected in the first round",
  risk(0.63, 0.50, 0.78), table(2, "Any prostate cancer— no. (%) | 140 (2.3) | 131 (2.2) | 176 (1.5) | 0.63 (0.50 to 0.78) | −0.9 (−1.3 to−0.4) | 0.67 (0.54 to 0.84) | −0.7 (−1.2 to−0.3)"),
  table(2, " | MRI-Targeted and Systematic Biopsy | Systematic Biopsy | MRI-Targeted Biopsy | Relative Risk (95% CI) | Between-Group Difference (95% CI) | Relative Risk (95% CI) | Between-Group Difference (95% CI)"),
  "The relative risk for any prostate cancer diagnosis with the MRI-directed pathway versus combined biopsy was 0.63 (95% CI 0.50 to 0.78).", firstRound);
screen("negative-mri", "treatment-received", "No biopsy after a low-suspicion MRI",
  { kind: "observed-proportion", cohort: "p117-gbg-mri", assessment: "First screening round",
    subgroup: { definition: "PI-RADS 1 or 2", basis: "measured-characteristic", formedAt: "after-randomization" },
    groups: [{ group: "MRI-directed pathway", numerator: 467, denominator: 488 }, { group: "Reference", numerator: 37, denominator: 240 }] },
  table(3, "PI-RADS 1–2 | 467/488 (96) | 19/488 (4) | 0 | 1/488 (<1) | 1/488 (<1) | 0",
    "Group and Result | No Biopsy | Benign Biopsy | Gleason Score 3+3 | Gleason Score 3+4 | Gleason Score 4+3 | Gleason Score >4+3"),
  table(3, "PI-RADS 1–2 | 37/240 (15) | 154/240 (64) | 40/240 (17) | 9/240 (4) | 0 | 0"),
  "With low-suspicion MRI findings, 467 of 488 men in the MRI-directed pathway and 37 of 240 in the reference group had no biopsy.",
  "MRI findings defined this subset after allocation. A biopsy avoided does not rule out an undetected cancer.");
const biopsy = methods("Adverse events in participants who had undergone prostate biopsy were recorded.");
screen("infections", "adverse-event", "Antibiotic prescriptions for urinary tract infection within 30 days of biopsy",
  { kind: "reported-percentage", endpointType: "safety", assessment: "Within 30 days of biopsy",
    groups: [{ group: "Reference", percent: 0.1, numerator: 7 }, { group: "MRI-directed pathway", percent: 0.03, numerator: 3 }] },
  prose("Seven participants (0.1%) in the reference group received prescriptions for antibiotic agents for outpatient treatment of urinary tract infections within 30 days after biopsy, as compared with three participants (0.03%) in the experimental group."), biopsy,
  "Outpatient antibiotics for urinary infection after biopsy were prescribed to seven participants in the reference group and three in the MRI-directed group.",
  "The reported percentages use screening groups. They do not measure infection risk per biopsy.");
screen("admissions", "adverse-event", "Serious complications requiring admission within 30 days of biopsy",
  { kind: "reported-percentage", endpointType: "safety", assessment: "Within 30 days of biopsy",
    groups: [{ group: "Reference", percent: 0.07, numerator: 4 }, { group: "MRI-directed pathway", percent: 0.008, numerator: 1 }] },
  prose("A total of five participants were hospitalized within 30 days after biopsy — four (0.07%) in the reference [66, and one for acute hypertension) and one (0.008%) in the experimental group (for urosepsis)."), biopsy,
  "Within 30 days of biopsy, four participants in the reference group and one in the MRI-directed group were hospitalised.",
  "Admissions were rare. The source text is incomplete about the reasons for admission in the reference group.");
screen("deaths", "early-death", "All-cause mortality within 30 days after biopsy",
  { kind: "stated-comparison", endpointType: "safety", cohort: "p117-gbg-biopsy",
    groups: [{ group: "Reference" }, { group: "MRI-directed pathway" }], direction: "No deaths reported in either group",
    maturity: { note: "Reporting was limited to the 30 days after biopsy." } },
  prose("No deaths were reported within 30 days after biopsy (Table S6)."), biopsy,
  "There were no reported deaths within 30 days after biopsy.",
  "Only men undergoing biopsy entered this safety assessment. It cannot establish a long-term mortality benefit from screening.");

// This phase II basket is indexed as translational. Its cohort estimates are posterior means,
// distinct from the observed response counts and their exact binomial confidence intervals.
const molecular = [
  ["somatic", "Somatic BRCA1/2", 18, 32.5, 16.7, 50.3],
  ["repair", "Other homologous recombination repair alterations", 31, 19.7, 9.6, 31.9],
  ["pten", "PTEN mutation or loss", 14, 9.4, 1.2, 23.3],
  ["germline", "Germline BRCA1/2 outside breast and ovarian cancer", 16, 30.6, 14.5, 49.2],
] as const;
const tala = study({
  pmid: "39085400", pmcid: "PMC11291882", prefix: "p117-tala", slice: "metastatic-tnbc", cancer: "basket-trial",
  cohort: "p117-tala", population: "Advanced solid tumours selected for molecular alterations across four cohorts",
  cohorts: [
    { id: "p117-tala", trial: "nct02286687", n: 79, description: "Participants treated with talazoparib across tumour types at MD Anderson." },
    ...molecular.map(([key, description, n]) => ({ id: "p117-tala-" + key, description, n, containedIn: "p117-tala" })),
  ],
  contrast: { intervention: ["talazoparib"], comparator: [], comparatorKind: "none", regimen: "Single-agent talazoparib across molecularly selected solid tumours" },
});
const responseHeader = "Response category | Somatic BRCA1/2 Mutation (N = 18) | Other HR repair pathway gene aberrationsb (N = 31) | PTEN Mutation or Loss by IHC (N = 14) | Germline BRCA1/2 Mutation (N = 16) | All (N = 79)";
const benefit = table(2, "Mean CBRa - n (%) | 6 (32.5) (90% credible interval: 16.7, 50.3) | 6 (19.7) (90% credible interval: 9.6, 31.9) | 1 (9.4) (90% credible interval: 1.2, 23.3) | 5 (30.6) (90% credible interval: 14.5, 49.2) | 18 (22.8)", responseHeader);
const benefitDefinition = methods("The primary endpoint of this study was clinical benefit rate (CBR) in each cohort. Clinical benefit (CB) is defined as any of the following, CR, PR, or SD for ≥ 24 weeks.");
for (const [key, group, n, estimatedPercent, low, high] of molecular) {
  tala("benefit-" + key, "objective-response", "Clinical benefit including prolonged stable disease in the " + group + " cohort",
    { kind: "model-estimated-proportion", method: "Bayesian posterior mean", analysis: "primary",
      cohort: "p117-tala-" + key, population: "Advanced solid tumours, " + group, endpointType: "surrogate",
      endpointDefinition: "Complete or partial response or stable disease for at least 24 weeks",
      assessment: "Best response with a 24-week minimum for stable disease",
      groups: [{ group, estimatedPercent, credibleInterval: ci(low, high, 90) }] },
    benefit, benefitDefinition,
    `In the ${group} cohort, the estimated clinical benefit rate with talazoparib was ${estimatedPercent}% (90% credible interval ${low} to ${high}%).`,
    `The cohort included ${n} people. Clinical benefit includes prolonged stable disease and cannot be interpreted as tumour shrinkage alone.`);
}
tala("response", "objective-response", "Objective response across all molecular cohorts",
  { kind: "observed-proportion", assessment: "Best response by RECIST", endpointType: "surrogate",
    groups: [{ group: "All treated", numerator: 8, denominator: 79, confidenceInterval: ci(4.5, 19.0) }] },
  table(2, "ORR - n (%) (95% CI) | 4 (22.2) (6.4, 47.6) | 3 (9.7) (2.0, 25.8) | 0 | 1 (6.3) (0.2, 30.2) | 8 (10.1) (4.5, 19.0)"),
  table(2, responseHeader),
  "Eight of 79 people treated with talazoparib had an objective response (10.1%).",
  "The denominator includes people without repeat imaging. The pooled response rate cannot predict benefit for any individual tumour type.");
const survival = prose("The study had a median follow-up duration of 9.9 months, with data cut-off occurring on August 1, 2022. The median PFS on this trial was 9.6 weeks (95% CI: 7.7, 15.9 weeks). The median OS across all cohorts was 10.3 months (95% CI: 8.5, 12.9 months).");
const clocks = methods("PFS was defined as from treatment start to progression or death, whichever occurred first, or last follow up. OS was defined as from treatment start to death or last follow up.");
const pooled = "The estimate pools tumour types and molecular cohorts with different prognoses and prior treatments.";
tala("pfs", "progression-free-survival", "Progression-free survival",
  { kind: "median-time-to-event", analysis: "secondary", timeOrigin: "start-of-treatment", unit: "weeks", estimator: "kaplan-meier",
    groups: [{ group: "All treated", median: 9.6, confidenceInterval: ci(7.7, 15.9) }] },
  survival, clocks, "Median progression-free survival from starting talazoparib was 9.6 weeks (95% CI 7.7 to 15.9).", pooled);
tala("os", "overall-survival", "Overall survival",
  { kind: "median-time-to-event", analysis: "secondary", timeOrigin: "start-of-treatment", unit: "months", estimator: "kaplan-meier",
    followUp: { statistic: "median", value: 9.9, unit: "months" },
    groups: [{ group: "All treated", median: 10.3, confidenceInterval: ci(8.5, 12.9) }] },
  survival, clocks, "Median overall survival from starting talazoparib was 10.3 months (95% CI 8.5 to 12.9).", pooled);
const grading = methods("Adverse events (AEs) were graded according to the National Cancer Institute (NCI) Common Terminology Criteria for Adverse Events (CTCAE) Version 4.03.");
const safety = "Attribution was clinical. Prior treatment and the underlying disease could also contribute to toxicity.";
const treated = (numerator: number) => ({
  kind: "observed-proportion" as const, endpointType: "safety" as const, assessment: "During talazoparib therapy",
  analysis: "secondary" as const, groups: [{ group: "All treated", numerator, denominator: 79 }],
});
tala("toxicity", "adverse-event", "Treatment-related adverse events of any grade",
  treated(57), prose("In total, treatment-related AEs occurred in 57/79 (72.2%) patients with the most common being thrombocytopenia (37.9%), anemia (32.9%) fatigue (24.1%) and leukopenia (24.1%) (Supplementary Table 1)."), grading,
  "Treatment-related adverse events occurred in 57 of 79 people receiving talazoparib.", safety);
tala("severe", "adverse-event", "Grade 3–4 treatment-related adverse events",
  { ...treated(31), adverseEventGrade: { minimum: 3, maximum: 4 } },
  prose("Treatment-related AEs that were grade 3–4 occurred in 31/79 (39.2%) patients."), grading,
  "Grade 3 or 4 treatment-related adverse events occurred in 31 of 79 people receiving talazoparib.", safety);
tala("platelets", "adverse-event", "Grade 3–4 thrombocytopenia",
  { ...treated(17), adverseEventGrade: { minimum: 3, maximum: 4 } },
  prose("Grade 3–4 thrombocytopenia was observed in 17/79 (21.5%) of patients."), grading,
  "Grade 3 or 4 thrombocytopenia occurred in 17 of 79 people receiving talazoparib.", safety);

// Register before the reasoning graph reads the publication results. Never replace another extraction.
for (const [pmid, rows] of Object.entries(pool117Results)) {
  if (paperResults[pmid]) throw new Error("Pool 117 overlaps an existing extraction for PMID " + pmid);
  paperResults[pmid] = rows;
}

export function appendPool117([name, slice]: readonly [string, { [K in keyof SliceAddition]: readonly unknown[] }]) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
