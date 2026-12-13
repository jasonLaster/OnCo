import fullText from "../paper-results-fulltext-pool102-gi-2026-12.json";
import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 of the JATS bytes before parsing.
// PMC2768450 82ca17976be62ce52d2fc8fdd6f8c00fc4363b55afa81102f38cfc7d61296a9e
// PMC11487998 a4fde3502b601ece5ebbd7424ed582c5d35399cd95afffd6e99ec91a8d65a4b9
// PMC3436069 68ef5eb044f65c720c68ab7f10125643158431b645bf1db28c5ca7d5976c3d6f
// PMC9202660 3191cd4c96ad2673cc5bef941b328000f7eae606fa71624edbf0123537dc57f0

const limits = {
  clock: "Only people who reached combined treatment were included. The table gives interquartile ranges and describes survival after therapy without specifying the exact starting date or censoring rules.",
  historical: "The trial compared surgery alone with an older fluorouracil and levamisole regimen. It cannot establish the effect of current combinations.",
  prognosis: "The trial randomised treatment. It did not randomise clinical or tumour characteristics. The groups may differ in stage and other prognostic factors.",
  unsized: "The authors give no effect size for this comparison. A non-significant finding leaves a clinically important difference possible.",
  cutoff: "The methods and table disagree about which group includes the boundary value. These are the table groups. Tissue was unavailable or unscorable for some participants.",
  subset: "Small subsets and multiple comparisons limit precision. Separate tests within groups cannot establish that the treatment effect differs between them. The historical regimen limits applicability.",
  cox: "Only participants with sufficient model data contributed. Adjustment cannot exclude residual confounding or validate a marker for treatment selection.",
  rectal: "The paragraph gives a single P value beside two outcomes. The figure panel concerns relapse-free survival. No separate numeric test is assigned to cancer-specific survival.",
  marker: "Tissue availability and multiple subgroup tests limit this association. A difference by tumour staining within one arm cannot show which treatment works better.",
  css: "The report gives conflicting survival estimates for high staining after surgery alone. The subgroup is small and no interaction test is reported.",
  site: "The Chilean cohort was much smaller. Referral, stage and access to treatment may differ between centres.",
  direction: "The reference centre is unclear and the interval includes no difference. Centre and treatment access were not randomly assigned.",
  erbb: "The profiled groups may differ in treatment access. Some patients received targeted therapy, so these medians cannot isolate the effect of tumour biology or treatment.",
  conflict: "The text and multivariable table disagree about the adjusted estimate and test. They use the same cohort. Treatment access may also explain part of the association.",
  model: "The model adjusts for selected clinical factors in a referred population. Treatment choice and access may still affect survival.",
  age: "The table does not state the increment for age. The interval includes no association and treatment access may differ.",
  access: "Treatment availability and case selection may differ by centre. The report gives no outcome comparison by receipt of targeted therapy.",
  selected: "The authors selected patients for serial serum analysis, including some who remained on study despite progression. These frequencies cannot estimate response in all treated patients.",
  controls: "The researchers deliberately selected controls without disease control. Their course cannot estimate progression risk for all tumours with the mutation.",
  timing: "The clinical and modelling sections report different mean times to progression. The second denominator is unclear. These summaries cannot be pooled.",
  lead: "Only patients whose blood test turned positive before progression contributed. Scan frequency affects the interval and earlier detection does not show a survival gain.",
  sampling: "Serum availability, sampling intervals and the restricted mutation panel affect detection. A negative assay cannot rule out resistant tumour cells.",
  malformed: "The printed hazard ratio contains a space inside the decimal. Only the log-rank test is encoded. Group membership depended on serial testing after treatment began.",
  emergence: "Mutation detection during treatment depends on follow-up. The authors do not specify the reference category, and the interval includes no difference.",
  ctc: "The retrospective series selected patients who received both treatments. Responses before the current criteria were introduced were reclassified. Neither the assay nor either treatment can be credited separately.",
  threshold: "The authors chose cutoffs on the same small sample used to assess them. The narrative reverses two cell labels relative to the table. The estimates lack independent validation.",
  tox: "The procedures treated different sites of disease. The small groups overlap with the pooled total. Event types can overlap in one person, and a zero count cannot exclude harm.",
};

type Row = {
  id: string;
  cohort: string;
  population: string;
  endpoint: string;
  groupBasis: string;
  subgroup?: { definition: string };
  groups?: (string | { group: string })[];
  group?: string;
  perUnit?: string;
  referenceGroup?: string;
  confidenceInterval?: { lower: number; upper: number };
};
type Reading = [endpoint: Endpoint, limit: keyof typeof limits, statement: string];
const additions: Record<string, SliceAddition> = {};

function register(name: string, rows: readonly Row[], cohorts: SliceAddition["cohorts"],
  population: (cohort: string) => Situation, readings: Record<string, Reading>) {
  const data: SliceAddition = additions[name] ??= { claims: [], bindings: [], cohorts: [], defeaters: [] };
  data.cohorts.push(...cohorts);
  for (const row of rows) {
    const result = row.id;
    const [endpoint, key, statement] = readings[result];
    const situation = population(row.cohort);
    const assigned = row.groupBasis === "assigned-treatment";
    const single = row.groupBasis === "single-group";
    const groups = row.groups?.map(g => typeof g === "string" ? g : g.group);
    const observation = (label: string) => ({
      kind: "observation" as const,
      id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      qualifier: label,
    });
    const first = groups?.[0] ?? row.group ?? row.perUnit ?? (assigned ? "Adjuvant therapy" : undefined);
    const other = groups?.[1] ?? row.referenceGroup;
    if (!first) throw new Error("Missing exposure for " + result);
    const intervention = assigned ? [{ kind: "strategy" as const, id: "adjuvant-fluorouracil-levamisole" }]
      : single && result.startsWith("p102-diaz-") ? ["panitumumab"]
      : single && result.startsWith("p102-ctc-") ? [{ kind: "strategy" as const, id: "ctc-guided-intraarterial-and-targeted-therapy" }]
      : [observation(first)];
    const comparator = assigned ? [{ kind: "procedure" as const, id: "surgery-alone" }]
      : other && other !== "not-stated" ? [observation(other)] : [];
    const regimen = row.population + " (" + row.endpoint + ")";
    const contrast = { intervention, comparator, regimen };
    data.bindings.push({ result, population: situation, endpoint, ...contrast,
      comparatorKind: single ? "none" : "observation" });
    const applicability: Record<string, string> = {};
    if (row.subgroup) applicability.subgroup = limits[key];
    if (assigned && row.confidenceInterval && row.confidenceInterval.lower < 1 && row.confidenceInterval.upper > 1) {
      applicability.imprecise = "The confidence interval includes no difference in hazards.";
    }
    const id = result + "-claim";
    data.claims.push({
      id, situation, ...contrast, statement, outcome: { endpoint },
      kind: assigned ? "effect" : endpoint === "adverse-event" ? "safety" : single ? "rate" : "prognosis",
      evidence: [{
        result, direction: "supports", applicability,
        inference: assigned ? (row.subgroup ? "randomized-subgroup" : "randomized-comparison")
          : single ? "single-arm" : "prognostic-association",
      }],
    });
    const target = { claim: id };
    const basis = { result };
    data.defeaters.push({ id: result + "-limit", target, basis, kind: "undercutting",
      status: key === "conflict" || key === "css" || key === "direction" ? "open" : "residual",
      statement: limits[key] });
    // The two panitumumab survival tests compare acquired marker status within one treatment.
    if (single || result.startsWith("p102-diaz-")) data.defeaters.push({
      id: result + "-no-control", target, basis, kind: "undercutting", status: "open",
      statement: "There was no concurrent treatment control. This observation cannot establish a treatment effect.",
    });
  }
}

export function appendPool102(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

function resected(cohort: string): Situation {
  const stageIII = cohort.endsWith("-iii") || cohort.endsWith("-high") || cohort.endsWith("-low");
  return {
    cancer: "colorectal", clinicalStage: stageIII ? ["III"] : ["II", "III"],
    phase: ["adjuvant-after-primary-surgery"],
    primarySite: cohort.endsWith("-all") ? ["colon", "rectum"] : cohort.endsWith("-rect") ? ["rectum"] : ["colon"],
  };
}

register("colon-adjuvant", fullText["19773751"], [
  { id: "p102-fluge-all", description: "Eligible participants with resected stage II or III colorectal cancer in the Norwegian adjuvant trial", n: 412 },
  { id: "p102-fluge-colon", description: "Resected stage II or III colon cancer in the Norwegian adjuvant trial", n: 290, containedIn: "p102-fluge-all" },
  { id: "p102-fluge-rect", description: "Resected stage II or III rectal cancer in the Norwegian adjuvant trial", n: 122, containedIn: "p102-fluge-all" },
  { id: "p102-fluge-iii", description: "Resected stage III colon cancer in the Norwegian adjuvant trial", n: 105, containedIn: "p102-fluge-colon" },
  { id: "p102-fluge-model", description: "Colon cancer participants in the multivariable relapse analysis", n: 256, containedIn: "p102-fluge-colon" },
  { id: "p102-fluge-chemo", description: "Colon cancer participants assigned adjuvant fluorouracil and levamisole", n: 149, containedIn: "p102-fluge-colon" },
  { id: "p102-fluge-surgery", description: "Colon cancer participants assigned surgery alone", n: 141, containedIn: "p102-fluge-colon" },
  { id: "p102-fluge-adjuvant-iii", description: "Stage III colon cancer assigned adjuvant fluorouracil and levamisole", n: 54, containedIn: "p102-fluge-iii" },
  { id: "p102-fluge-surgery-iii", description: "Stage III colon cancer assigned surgery alone", n: 51, containedIn: "p102-fluge-iii" },
  { id: "p102-fluge-high", description: "Stage III colon cancer with high Ki-67 staining", n: 41, containedIn: "p102-fluge-iii" },
  { id: "p102-fluge-low", description: "Stage III colon cancer with low Ki-67 staining", n: 57, containedIn: "p102-fluge-iii" },
], resected, {
  "p102-fluge-all-site": ["recurrence-free-survival", "prognosis", "In the Norwegian colorectal trial, five-year relapse-free survival was 71% (Colon) and 55% (Rectum)."],
  "p102-fluge-all-grade": ["recurrence-free-survival", "prognosis", "In the Norwegian colorectal trial, five-year relapse-free survival was 67% (High or moderate differentiation) and 55% (Poor differentiation)."],
  "p102-fluge-all-stage": ["recurrence-free-survival", "prognosis", "In the Norwegian colorectal trial, five-year relapse-free survival was 82% (Stage II) and 42% (Stage III)."],
  "p102-fluge-all-ez": ["recurrence-free-survival", "prognosis", "In the Norwegian colorectal trial, five-year relapse-free survival was 79% (EZH2 index 4–9) and 63% (EZH2 index 0–3)."],
  "p102-fluge-all-ki": ["recurrence-free-survival", "prognosis", "In the Norwegian colorectal trial, five-year relapse-free survival was 73% (Ki-67 at least 40%) and 59% (Ki-67 below 40%)."],
  "p102-fluge-all-treatment": ["recurrence-free-survival", "historical", "In the Norwegian colorectal trial, five-year relapse-free survival was 69% (Adjuvant fluorouracil and levamisole) and 63% (Surgery alone)."],
  "p102-fluge-all-age": ["recurrence-free-survival", "unsized", "The Norwegian colorectal study found no significant association between age and relapse-free survival."],
  "p102-fluge-all-sex": ["recurrence-free-survival", "unsized", "The Norwegian colorectal study found no significant association between sex and relapse-free survival."],
  "p102-fluge-colon-age": ["recurrence-free-survival", "prognosis", "In the Norwegian colon cancer cohort, five-year relapse-free survival was 71% (Age 60 or younger) and 71% (Age over 60)."],
  "p102-fluge-relapses-age": ["clinical-progression", "prognosis", "In the Norwegian colon cancer cohort, the authors counted 33 relapses (Age 60 or younger) and 52 (Age over 60)."],
  "p102-fluge-colon-sex": ["recurrence-free-survival", "prognosis", "In the Norwegian colon cancer cohort, five-year relapse-free survival was 69% (Women) and 73% (Men)."],
  "p102-fluge-relapses-sex": ["clinical-progression", "prognosis", "In the Norwegian colon cancer cohort, the authors counted 48 relapses (Women) and 37 (Men)."],
  "p102-fluge-colon-stage": ["recurrence-free-survival", "prognosis", "In the Norwegian colon cancer cohort, five-year relapse-free survival was 83% (Stage II) and 48% (Stage III)."],
  "p102-fluge-relapses-stage": ["clinical-progression", "prognosis", "In the Norwegian colon cancer cohort, the authors counted 31 relapses (Stage II) and 54 (Stage III)."],
  "p102-fluge-colon-treatment": ["recurrence-free-survival", "subset", "In the Norwegian colon cancer cohort, five-year relapse-free survival was 73% (Adjuvant fluorouracil and levamisole) and 68% (Surgery alone)."],
  "p102-fluge-relapses-treatment": ["clinical-progression", "subset", "In the Norwegian colon cancer cohort, the authors counted 41 relapses (Adjuvant fluorouracil and levamisole) and 44 (Surgery alone)."],
  "p102-fluge-colon-stage-iii": ["recurrence-free-survival", "subset", "In stage III colon cancer, five-year relapse-free survival was 58% (Adjuvant fluorouracil and levamisole) and 37% (Surgery alone)."],
  "p102-fluge-relapses-stage-iii": ["clinical-progression", "subset", "In stage III colon cancer, the authors counted 23 relapses (Adjuvant fluorouracil and levamisole) and 31 (Surgery alone)."],
  "p102-fluge-colon-ki": ["recurrence-free-survival", "cutoff", "In the Norwegian colon cancer cohort, five-year relapse-free survival was 60% (Ki-67 at most 40%) and 80% (Ki-67 above 40%)."],
  "p102-fluge-relapses-ki": ["clinical-progression", "cutoff", "In the Norwegian colon cancer cohort, the authors counted 54 relapses (Ki-67 at most 40%) and 26 (Ki-67 above 40%)."],
  "p102-fluge-colon-ez": ["recurrence-free-survival", "prognosis", "In the Norwegian colon cancer cohort, five-year relapse-free survival was 66% (EZH2 index 0–3) and 82% (EZH2 index 4–9)."],
  "p102-fluge-relapses-ez": ["clinical-progression", "prognosis", "In the Norwegian colon cancer cohort, the authors counted 68 relapses (EZH2 index 0–3) and 7 (EZH2 index 4–9)."],
  "p102-fluge-colon-type": ["recurrence-free-survival", "prognosis", "In the Norwegian colon cancer cohort, five-year relapse-free survival was 70% (Adenocarcinoma) and 80% (Variant histology)."],
  "p102-fluge-relapses-type": ["clinical-progression", "prognosis", "In the Norwegian colon cancer cohort, the authors counted 74 relapses (Adenocarcinoma) and 6 (Variant histology)."],
  "p102-fluge-colon-grade": ["recurrence-free-survival", "prognosis", "In the Norwegian colon cancer cohort, five-year relapse-free survival was 73% (High or moderate differentiation) and 59% (Poor differentiation)."],
  "p102-fluge-relapses-grade": ["clinical-progression", "prognosis", "In the Norwegian colon cancer cohort, the authors counted 62 relapses (High or moderate differentiation) and 22 (Poor differentiation)."],
  "p102-fluge-colon-site": ["recurrence-free-survival", "prognosis", "In the Norwegian colon cancer cohort, five-year relapse-free survival was 74% (Proximal colon) and 67% (Distal colon)."],
  "p102-fluge-relapses-site": ["clinical-progression", "prognosis", "In the Norwegian colon cancer cohort, the authors counted 41 relapses (Proximal colon) and 44 (Distal colon)."],
  "p102-fluge-cox-stage": ["recurrence-free-survival", "cox", "In the colon cancer model, the adjusted hazard ratio for relapse-free survival was 4 (Stage III versus Stage II)."],
  "p102-fluge-cox-ki": ["recurrence-free-survival", "cox", "In the colon cancer model, the adjusted hazard ratio for relapse-free survival was 0.55 (High Ki-67 versus Low Ki-67)."],
  "p102-fluge-cox-grade": ["recurrence-free-survival", "cox", "In the colon cancer model, the adjusted hazard ratio for relapse-free survival was 1.8 (Poor differentiation versus High or moderate differentiation)."],
  "p102-fluge-cox-treatment": ["recurrence-free-survival", "subset", "In the colon cancer model, the adjusted hazard ratio for relapse-free survival was 0.8 (Adjuvant fluorouracil and levamisole versus Surgery alone)."],
  "p102-fluge-cox-site": ["recurrence-free-survival", "cox", "In the colon cancer model, the adjusted hazard ratio for relapse-free survival was 1.28 (Distal colon versus Proximal colon)."],
  "p102-fluge-ez-colon-css": ["disease-specific-survival", "marker", "For stage II or III colon cancer, the authors reported a trend towards longer cancer-specific survival with a high EZH2 index (P = 0.069)."],
  "p102-fluge-ez-rect-rfs": ["recurrence-free-survival", "rectal", "For stage II or III rectal cancer, the test of EZH2 staining and relapse-free survival gave P = 0.46."],
  "p102-fluge-ez-rect-css": ["disease-specific-survival", "rectal", "For stage II or III rectal cancer, the authors reported no clear association between EZH2 staining and cancer-specific survival."],
  "p102-fluge-ez-iii-rfs": ["recurrence-free-survival", "marker", "For stage III colon cancer, the authors reported a trend towards longer relapse-free survival with a high EZH2 index (P = 0.097)."],
  "p102-fluge-ez-iii-css": ["disease-specific-survival", "marker", "For stage III colon cancer, the test of EZH2 staining and cancer-specific survival gave P = 0.14."],
  "p102-fluge-ez-adj-rfs": ["recurrence-free-survival", "marker", "For colon cancer assigned chemotherapy, the authors reported a trend towards longer relapse-free survival with a high EZH2 index (P = 0.077)."],
  "p102-fluge-ez-adj-css": ["disease-specific-survival", "marker", "For colon cancer assigned chemotherapy, the authors reported a trend towards longer cancer-specific survival with a high EZH2 index (P = 0.085)."],
  "p102-fluge-ez-alone-rfs": ["recurrence-free-survival", "unsized", "For colon cancer assigned surgery alone, the authors reported no clear association between EZH2 staining and relapse-free survival."],
  "p102-fluge-ez-alone-css": ["disease-specific-survival", "unsized", "For colon cancer assigned surgery alone, the authors reported no clear association between EZH2 staining and cancer-specific survival."],
  "p102-fluge-ki-colon-css": ["disease-specific-survival", "marker", "For stage II or III colon cancer, higher Ki-67 staining was associated with longer cancer-specific survival (P = 0.001)."],
  "p102-fluge-ki-rect-rfs": ["recurrence-free-survival", "marker", "For stage II or III rectal cancer, the test of Ki-67 staining and relapse-free survival gave P = 0.98."],
  "p102-fluge-ki-rect-css": ["disease-specific-survival", "marker", "For stage II or III rectal cancer, the test of Ki-67 staining and cancer-specific survival gave P = 0.96."],
  "p102-fluge-ki-adj-rfs": ["recurrence-free-survival", "marker", "For colon cancer assigned chemotherapy, higher Ki-67 staining was associated with longer relapse-free survival (P = 0.001)."],
  "p102-fluge-ki-adj-css": ["disease-specific-survival", "marker", "For colon cancer assigned chemotherapy, higher Ki-67 staining was associated with longer cancer-specific survival (P = 0.003)."],
  "p102-fluge-ki-alone-rfs": ["recurrence-free-survival", "marker", "For colon cancer assigned surgery alone, the test of Ki-67 staining and relapse-free survival gave P = 0.087."],
  "p102-fluge-ki-alone-css": ["disease-specific-survival", "marker", "For colon cancer assigned surgery alone, the test of Ki-67 staining and cancer-specific survival gave P = 0.11."],
  "p102-fluge-low-rfs": ["recurrence-free-survival", "subset", "For stage III colon cancer with low Ki-67, the test of treatment assignment and relapse-free survival gave P = 0.26."],
  "p102-fluge-adjuvant-rfs": ["recurrence-free-survival", "marker", "For stage III colon cancer assigned chemotherapy, five-year relapse-free survival was 77% (High Ki-67) and 36% (Low Ki-67)."],
  "p102-fluge-adjuvant-css": ["disease-specific-survival", "marker", "For stage III colon cancer assigned chemotherapy, five-year cancer-specific survival was 81% (High Ki-67) and 51% (Low Ki-67)."],
  "p102-fluge-alone-rfs": ["recurrence-free-survival", "marker", "For stage III colon cancer assigned surgery alone, five-year relapse-free survival was 50% (High Ki-67) and 29% (Low Ki-67)."],
  "p102-fluge-alone-css": ["disease-specific-survival", "css", "For stage III colon cancer assigned surgery alone, five-year cancer-specific survival was 55% (High Ki-67) and 44% (Low Ki-67)."],
  "p102-fluge-high-rfs": ["recurrence-free-survival", "subset", "For stage III colon cancer with high Ki-67, five-year relapse-free survival was 77% (Adjuvant fluorouracil and levamisole) and 50% (Surgery alone)."],
  "p102-fluge-high-css": ["disease-specific-survival", "css", "For stage III colon cancer with high Ki-67, five-year cancer-specific survival was 81% (Adjuvant fluorouracil and levamisole) and 56% (Surgery alone)."],
  "p102-fluge-interaction": ["recurrence-free-survival", "subset", "The Norwegian authors proposed that Ki-67 might predict the effect of adjuvant therapy. They reported separate subgroup tests."],
});

register("biliary-tract-treatment", fullText["39388662"], [
  { id: "p102-gb-all", description: "Gallbladder cancer profiled at Memorial Sloan Kettering or Pontificia Universidad Católica de Chile", n: 260 },
  { id: "p102-gb-altered", description: "Gallbladder cancer with ERBB2 alterations in the combined profiling cohort", n: 37, containedIn: "p102-gb-all" },
  { id: "p102-gb-treated", description: "Recipients of HER2-targeted therapy in the ERBB2-altered gallbladder group", containedIn: "p102-gb-altered" },
], () => ({ cancer: "gallbladder" }), {
  "p102-gb-site-median": ["overall-survival", "site", "Median survival after gallbladder cancer diagnosis was 12 months (MSK) and 17 months (PUC)."],
  "p102-gb-site-hr": ["overall-survival", "direction", "The gallbladder study reported a hazard ratio of 0.81 for death across centres without naming the reference centre."],
  "p102-gb-erbb-median": ["overall-survival", "erbb", "Median survival after gallbladder cancer diagnosis was 22.3 months (ERBB2 altered) and 11.8 months (ERBB2 wild type)."],
  "p102-gb-erbb-hr": ["overall-survival", "conflict", "The gallbladder study text gives an adjusted hazard ratio of 0.53 for death with altered versus wild-type ERBB2. The table differs."],
  "p102-gb-model-age": ["overall-survival", "age", "The gallbladder cancer model gives an adjusted hazard ratio for death of 1.01 for age as modelled."],
  "p102-gb-model-sex": ["overall-survival", "model", "The gallbladder cancer model gives an adjusted hazard ratio for death of 1.027 for women versus men."],
  "p102-gb-model-erbb": ["overall-survival", "conflict", "The gallbladder cancer model gives an adjusted hazard ratio for death of 0.49 for altered versus wild-type ERBB2. The text differs."],
  "p102-gb-model-stage": ["overall-survival", "model", "The gallbladder cancer model gives an adjusted hazard ratio for death of 2.6 for stage IV versus earlier stages."],
  "p102-gb-her": ["treatment-received", "access", "In the gallbladder cohort, 27% of people with altered ERBB2 received HER2-targeted treatment."],
  "p102-gb-adc": ["treatment-received", "access", "Antibody–drug conjugates accounted for 60% of the reported HER2-targeted treatment in this gallbladder cohort."],
});

register("metastatic-colorectal", fullText["22722843"], [
  { id: "p102-diaz-all", description: "Selected participants with refractory metastatic colorectal cancer receiving panitumumab monotherapy", n: 28 },
  { id: "p102-diaz-wt", description: "Panitumumab recipients with KRAS wild-type archival tumours", n: 24, containedIn: "p102-diaz-all" },
  { id: "p102-diaz-mut", description: "Selected controls with KRAS-mutant archival tumours", n: 4, containedIn: "p102-diaz-all" },
  { id: "p102-diaz-serial", description: "Panitumumab recipients with newly detectable circulating KRAS mutations", n: 9, containedIn: "p102-diaz-wt" },
  { id: "p102-diaz-early", description: "Cases with circulating KRAS detection before radiographic progression", n: 3, containedIn: "p102-diaz-serial" },
], () => ({ cancer: "colorectal", phase: ["metastatic-later-line"] }), {
  "p102-diaz-pr": ["objective-response", "selected", "Among 24 selected patients with KRAS wild-type tumours on panitumumab, 8 had partial response."],
  "p102-diaz-sd": ["clinical-progression", "selected", "Among 24 selected patients with KRAS wild-type tumours on panitumumab, 14 had prolonged stable disease."],
  "p102-diaz-pd": ["clinical-progression", "selected", "Among 24 selected patients with KRAS wild-type tumours on panitumumab, 2 had progressive disease on retrospective review."],
  "p102-diaz-control-pd": ["clinical-progression", "controls", "All four selected patients with KRAS-mutant tumours had progression at the first scan."],
  "p102-diaz-wt-time": ["clinical-progression", "timing", "Among the selected wild-type cases, mean time to clinical progression was 23 weeks in the clinical summary."],
  "p102-diaz-mut-time": ["clinical-progression", "controls", "The selected mutant controls had their first scan showing progression after a mean of 7 weeks."],
  "p102-diaz-lead": ["ctdna-detection", "lead", "When circulating KRAS preceded imaging progression, the mean lead time was 21 weeks."],
  "p102-diaz-detection": ["ctdna-detection", "sampling", "The observed mean time to detect circulating mutant KRAS was 23 weeks."],
  "p102-diaz-clinical": ["clinical-progression", "timing", "The modelling section reports a mean of 25 weeks to clinical progression without specifying the denominator."],
  "p102-diaz-baseline": ["ctdna-detection", "sampling", "Before treatment, serum testing found mutant KRAS in three of four selected patients with a tumour mutation."],
  "p102-diaz-emerging": ["ctdna-detection", "sampling", "New circulating KRAS mutations appeared in 38% of the selected wild-type group on panitumumab."],
  "p102-diaz-multiple": ["ctdna-detection", "sampling", "Three of the nine patients with emerging KRAS mutations had multiple mutations."],
  "p102-diaz-early": ["ctdna-detection", "sampling", "Circulating KRAS preceded imaging progression in three of nine cases with emerging mutations."],
  "p102-diaz-braf": ["ctdna-detection", "sampling", "The authors reported no emerging BRAF mutations. Serum was available for only part of the cohort."],
  "p102-diaz-pfs": ["progression-free-survival", "malformed", "The log-rank comparison of progression-free survival by emergence of KRAS mutations gave P = 0.85."],
  "p102-diaz-os": ["overall-survival", "emergence", "The reported hazard ratio for death by emergence of KRAS mutations was 0.42. The reference group was unspecified."],
});

register("metastatic-colorectal", fullText["35710393"], [
  { id: "p102-ctc-all", description: "Refractory recurrent rectal cancer or colorectal liver metastases treated with intra-arterial chemotherapy and targeted therapy", n: 36 },
  { id: "p102-ctc-hpp", description: "Recurrent rectal cancer treated with hypoxic pelvic perfusion and targeted therapy", n: 27, containedIn: "p102-ctc-all" },
  { id: "p102-ctc-hai", description: "Colorectal liver metastases treated with hepatic arterial infusion and targeted therapy", n: 9, containedIn: "p102-ctc-all" },
  { id: "p102-ctc-positive", description: "Positive combined test in the retrospective colorectal treatment study", n: 34, containedIn: "p102-ctc-all" },
  { id: "p102-ctc-negative", description: "Negative combined test in the retrospective colorectal treatment study", n: 2, containedIn: "p102-ctc-all" },
], cohort => cohort.endsWith("-hpp") ? { cancer: "colorectal", primarySite: ["rectum"] }
  : cohort.endsWith("-hai") ? { cancer: "colorectal", phase: ["metastatic-later-line"] } : { cancer: "colorectal" }, {
  "p102-ctc-pr": ["objective-response", "ctc", "After combined treatment, 17 of 36 people had partial response at three months."],
  "p102-ctc-sd": ["clinical-progression", "ctc", "After combined treatment, 18 of 36 people had stable disease at three months."],
  "p102-ctc-pd": ["clinical-progression", "ctc", "After combined treatment, 1 of 36 people had progressive disease at three months."],
  "p102-ctc-negative": ["objective-response", "threshold", "Among people with a negative combined test, 1 of 2 had a complete or partial response."],
  "p102-ctc-sens": ["objective-response", "threshold", "The authors reported 94.12% sensitivity for predicting response with the combined test."],
  "p102-ctc-spec": ["objective-response", "threshold", "The authors reported 5.26% specificity for predicting response with the combined test."],
  "p102-ctc-ppv": ["objective-response", "threshold", "Of 34 people with a positive combined test, 16 responded. The reported positive predictive value was 47.06%."],
  "p102-ctc-npv": ["objective-response", "threshold", "The authors reported 50% negative predictive value for predicting response with the combined test."],
  "p102-ctc-accuracy": ["objective-response", "threshold", "The authors reported 47.22% accuracy for predicting response with the combined test."],
  "p102-ctc-marrow-hpp": ["adverse-event", "tox", "With pelvic perfusion and targeted therapy, grade 3 or 4 bone marrow hypocellularity occurred in 1 of 27 people."],
  "p102-ctc-marrow-hai": ["adverse-event", "tox", "With hepatic arterial infusion and targeted therapy, grade 3 or 4 bone marrow hypocellularity occurred in 0 of 9 people."],
  "p102-ctc-marrow-all": ["adverse-event", "tox", "Across both intra-arterial treatment groups, grade 3 or 4 bone marrow hypocellularity occurred in 1 of 36 people."],
  "p102-ctc-nausea-hpp": ["adverse-event", "tox", "With pelvic perfusion and targeted therapy, grade 3 or 4 nausea or vomiting occurred in 0 of 27 people."],
  "p102-ctc-nausea-hai": ["adverse-event", "tox", "With hepatic arterial infusion and targeted therapy, grade 3 or 4 nausea or vomiting occurred in 1 of 9 people."],
  "p102-ctc-nausea-all": ["adverse-event", "tox", "Across both intra-arterial treatment groups, grade 3 or 4 nausea or vomiting occurred in 1 of 36 people."],
  "p102-ctc-diarrhoea-hpp": ["adverse-event", "tox", "With pelvic perfusion and targeted therapy, grade 3 or 4 diarrhoea occurred in 0 of 27 people."],
  "p102-ctc-diarrhoea-hai": ["adverse-event", "tox", "With hepatic arterial infusion and targeted therapy, grade 3 or 4 diarrhoea occurred in 0 of 9 people."],
  "p102-ctc-diarrhoea-all": ["adverse-event", "tox", "Across both intra-arterial treatment groups, grade 3 or 4 diarrhoea occurred in 0 of 36 people."],
  "p102-ctc-alopecia-hpp": ["adverse-event", "tox", "With pelvic perfusion and targeted therapy, grade 3 or 4 alopecia occurred in 0 of 27 people."],
  "p102-ctc-alopecia-hai": ["adverse-event", "tox", "With hepatic arterial infusion and targeted therapy, grade 3 or 4 alopecia occurred in 0 of 9 people."],
  "p102-ctc-alopecia-all": ["adverse-event", "tox", "Across both intra-arterial treatment groups, grade 3 or 4 alopecia occurred in 0 of 36 people."],
  "p102-ctc-fatigue-hpp": ["adverse-event", "tox", "With pelvic perfusion and targeted therapy, grade 3 or 4 fatigue occurred in 0 of 27 people."],
  "p102-ctc-fatigue-hai": ["adverse-event", "tox", "With hepatic arterial infusion and targeted therapy, grade 3 or 4 fatigue occurred in 0 of 9 people."],
  "p102-ctc-fatigue-all": ["adverse-event", "tox", "Across both intra-arterial treatment groups, grade 3 or 4 fatigue occurred in 0 of 36 people."],
  "p102-ctc-neuropathy-hpp": ["adverse-event", "tox", "With pelvic perfusion and targeted therapy, grade 3 or 4 neuropathy occurred in 0 of 27 people."],
  "p102-ctc-neuropathy-hai": ["adverse-event", "tox", "With hepatic arterial infusion and targeted therapy, grade 3 or 4 neuropathy occurred in 0 of 9 people."],
  "p102-ctc-neuropathy-all": ["adverse-event", "tox", "Across both intra-arterial treatment groups, grade 3 or 4 neuropathy occurred in 0 of 36 people."],
  "p102-ctc-hand-foot-hpp": ["adverse-event", "tox", "With pelvic perfusion and targeted therapy, grade 3 or 4 hand-foot syndrome occurred in 0 of 27 people."],
  "p102-ctc-hand-foot-hai": ["adverse-event", "tox", "With hepatic arterial infusion and targeted therapy, grade 3 or 4 hand-foot syndrome occurred in 0 of 9 people."],
  "p102-ctc-hand-foot-all": ["adverse-event", "tox", "Across both intra-arterial treatment groups, grade 3 or 4 hand-foot syndrome occurred in 0 of 36 people."],
  "p102-ctc-rash-hpp": ["adverse-event", "tox", "With pelvic perfusion and targeted therapy, grade 3 or 4 rash occurred in 0 of 27 people."],
  "p102-ctc-rash-hai": ["adverse-event", "tox", "With hepatic arterial infusion and targeted therapy, grade 3 or 4 rash occurred in 0 of 9 people."],
  "p102-ctc-rash-all": ["adverse-event", "tox", "Across both intra-arterial treatment groups, grade 3 or 4 rash occurred in 0 of 36 people."],
  "p102-ctc-fever-hpp": ["adverse-event", "tox", "With pelvic perfusion and targeted therapy, grade 3 or 4 non-infectious fever occurred in 0 of 27 people."],
  "p102-ctc-fever-hai": ["adverse-event", "tox", "With hepatic arterial infusion and targeted therapy, grade 3 or 4 non-infectious fever occurred in 0 of 9 people."],
  "p102-ctc-fever-all": ["adverse-event", "tox", "Across both intra-arterial treatment groups, grade 3 or 4 non-infectious fever occurred in 0 of 36 people."],
  "p102-ctc-skin-hpp": ["adverse-event", "tox", "With pelvic perfusion and targeted therapy, grade 3 or 4 perineal skin toxicity occurred in 5 of 27 people."],
  "p102-ctc-skin-hai": ["adverse-event", "tox", "With hepatic arterial infusion and targeted therapy, grade 3 or 4 perineal skin toxicity occurred in 0 of 9 people."],
  "p102-ctc-skin-all": ["adverse-event", "tox", "Across both intra-arterial treatment groups, grade 3 or 4 perineal skin toxicity occurred in 5 of 36 people."],
  "p102-ctc-liver-hpp": ["adverse-event", "tox", "With pelvic perfusion and targeted therapy, grade 3 or 4 increased AST and ALT occurred in 0 of 27 people."],
  "p102-ctc-liver-hai": ["adverse-event", "tox", "With hepatic arterial infusion and targeted therapy, grade 3 or 4 increased AST and ALT occurred in 0 of 9 people."],
  "p102-ctc-liver-all": ["adverse-event", "tox", "Across both intra-arterial treatment groups, grade 3 or 4 increased AST and ALT occurred in 0 of 36 people."],
  "p102-ctc-leak-hpp": ["adverse-event", "tox", "With pelvic perfusion and targeted therapy, grade 3 or 4 persistent fluid leakage from the groin incision occurred in 1 of 27 people."],
  "p102-ctc-leak-hai": ["adverse-event", "tox", "With hepatic arterial infusion and targeted therapy, grade 3 or 4 persistent fluid leakage from the groin incision occurred in 0 of 9 people."],
  "p102-ctc-leak-all": ["adverse-event", "tox", "Across both intra-arterial treatment groups, grade 3 or 4 persistent fluid leakage from the groin incision occurred in 1 of 36 people."],
  "p102-ctc-haematoma-hpp": ["adverse-event", "tox", "With pelvic perfusion and targeted therapy, grade 3 or 4 inguinal haematoma occurred in 0 of 27 people."],
  "p102-ctc-haematoma-hai": ["adverse-event", "tox", "With hepatic arterial infusion and targeted therapy, grade 3 or 4 inguinal haematoma occurred in 0 of 9 people."],
  "p102-ctc-haematoma-all": ["adverse-event", "tox", "Across both intra-arterial treatment groups, grade 3 or 4 inguinal haematoma occurred in 0 of 36 people."],
  "p102-ctc-wait": ["time-to-treatment", "clock", "The median interval from recurrence or metastasis to the first tailored treatment was 16 months."],
  "p102-ctc-pfs": ["progression-free-survival", "clock", "The colorectal series reported median progression-free survival of 7.5 months after tailored therapy."],
  "p102-ctc-os": ["overall-survival", "clock", "The colorectal series reported median overall survival of 34 months after tailored therapy."],
});
