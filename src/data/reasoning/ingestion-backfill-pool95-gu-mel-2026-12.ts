import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MCRPC, PROSTATE } from "./metastatic-prostate/situations";
import results from "../paper-results-fulltext-pool95-gu-mel-2026-12.json";

// Europe PMC fullTextXML, SHA-256 before parsing.
// PMC2650617 0de23d39b9fcd200afc2d87785c5a1e634781e9182c3c0c6c392ec62b1ffad9a
// PMC6494355 84260d2f275427f2b77f92390d71dd28d4d0d3996a2e848e15cca1bb43b8d95c
// PMC6561293 657db0325756076dce123335648a92ab8005066e3aaca6291f37f3c6cdc338e0
// PMC10764052 6d2f064d636c65ac93a712dc66c967d0ed378422bc8bef7aebab8bab9ad1c71f

const limits = {
  sequence: "Conditioning always came second. Infusion order and the loss of a participant before retreatment complicate the comparison. Cell persistence does not measure tumour response.",
  toxicity: "A small study cannot exclude uncommon serious toxicities. The authors also describe fever, mild nausea and fatigue after infusion.",
  minor: "Only those receiving both infusions were assessed. The study defined minor shrinkage separately from a RECIST partial response. Stable disease and minor response do not establish an objective response.",
  delayed: "These cases were selected after progression. The timing cannot establish that the infusion caused subsequent stabilisation.",
  survival: "The table gives progression times only for those receiving both infusions. Overall survival includes everyone treated. The paper does not define a common survival clock.",
  conflict: "The authors state that overall survival was complete while also recording deaths from other causes. The counts describe vital status at reporting. They cannot establish a fixed-time survival rate.",
  recurrence: "The authors give no fixed landmark or detailed recurrence definition. Deaths from other causes complicate follow-up.",
  gastro: "This small retrospective series combined definitive and postoperative settings. The methods and the comparison table describe the timing of late events differently.",
  strata: "The numbers within categories are small. The table prints percentages of the whole cohort. The counts here use the stated subgroup sizes. A nonsignificant test cannot exclude a difference.",
  dose: "Groups were defined by later symptoms. The authors tested several dose and volume measures in a small series. These associations cannot establish a safe dose threshold.",
  biopsy: "Survival starts at biopsy. Different prior treatments reflect different points in the disease course and cannot be ranked using these outcomes.",
  multiple: "The study tested many tumour features in selected patients. Tissue measurements differ from blood tests. Treatment duration can also reflect tolerability and clinical decisions.",
  cox: "The authors call the Cox model estimates relative risks and show only significant associations. These are prognostic comparisons within treated patients. They do not show which treatment works better.",
  duration: "The two time intervals share a starting point. This association alone cannot validate time on treatment as a substitute for survival.",
  pooled: "Clinicians chose treatment. The cohort included only high-risk disease and some patients received both drugs. Pooling does not establish equivalent effects.",
  marker: "The tests measure different cell features. Patients without evaluable circulating cells counted as negative for the splice variant. These associations do not establish benefit from switching therapies.",
  adjusted: "The positive groups were small and treatment was chosen clinically. Adjustment cannot remove all differences in prognosis or establish which therapy is best.",
  overlap: "The assays were used in overlapping groups of patients. Their results cannot be counted as independent replications or a randomised treatment comparison.",
  denominator: "The printed response denominator exceeds the number testing positive by this assay. The reported percentage is retained without assigning that denominator to this subgroup.",
  progression: "Only patients with samples at progression contributed. The change in who was tested prevents a direct comparison with baseline prevalence.",
};

const additions: Record<string, SliceAddition> = {};
type SourceRow = {
  id: string;
  endpoint: string;
  groupBasis: string;
  cohort: string;
  subgroup?: unknown;
  group?: string;
  referenceGroup?: string;
  groups?: (string | { group: string })[];
};

function study(name: string, prefix: string, rows: readonly SourceRow[], population: Situation,
  treatment: string, cohorts: SliceAddition["cohorts"]) {
  const slice: SliceAddition = additions[name] ??= { cohorts: [], bindings: [], claims: [], defeaters: [] };
  slice.cohorts.push(...cohorts);
  const byId = new Map(rows.map(row => [row.id, row]));
  const strategy = (label: string) => ({
    kind: "strategy" as const,
    id: prefix + label.toLowerCase().replace(/≤/g, "at-most").replace(/>/g, "above")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
  });

  return (key: string, endpoint: Endpoint, limit: keyof typeof limits, statement: string) => {
    const result = prefix + key;
    const row = byId.get(result);
    if (!row) throw new Error("Missing Pool 95 result " + result);
    const id = result + "-claim";
    const groups = row.groups?.map(g => typeof g === "string" ? g : g.group) ??
      [row.group, row.referenceGroup].filter((g): g is string => !!g);
    const paired = row.groupBasis === "repeated-measurement";
    const single = row.groupBasis === "single-group" || paired;
    const safety = endpoint === "adverse-event";
    const comparison = groups.length === 2;
    const situation: Situation = prefix === "p95-su-" && row.cohort !== "p95-su"
      ? { ...population, priorTaxane: ["not-given"] } : population;
    // Labels reflect measured groups, never a randomised assignment. An omnibus
    // test covers all its categories and has no pairwise reference treatment.
    const contrast = {
      intervention: [strategy(comparison ? groups[0] : treatment)],
      comparator: comparison ? [strategy(groups[1])] : [],
      regimen: treatment + ". " + row.endpoint + " (" + groups.join(", ") + ")",
    };
    const note = limits[limit];
    const uncontrolled = single || prefix === "p95-ak-";
    slice.bindings.push({ result, population: situation, endpoint, ...contrast, comparatorKind: comparison ? "active" : "none" });
    slice.claims.push({
      id, statement, situation, ...contrast, outcome: { endpoint },
      kind: safety ? "safety" : single ? "rate" : "prognosis",
      evidence: [{
        result, direction: "supports",
        inference: single ? "single-arm" : safety || row.groupBasis === "received-treatment" ? "observational-comparison" : "prognostic-association",
        applicability: row.subgroup ? { subgroup: note } : {},
      }],
    });
    slice.defeaters.push({
      id: id + (uncontrolled ? "-no-control" : "-limit"), kind: "undercutting",
      target: { claim: id }, basis: { result }, status: uncontrolled ? "open" : "residual",
      statement: (uncontrolled ? "There was no concurrent control arm. " : "") + note,
    });
  };
}

export function appendPool95(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const melanoma = study("melanoma-io", "p95-fh-", results["19270751"], { cancer: "melanoma", clinicalStage: ["IV"], phase: ["metastatic-later-line"] },
  "Tumour-specific T cell infusions with fludarabine before the second infusion", [
    { id: "p95-fh", description: "FHCRC 1796 participants receiving at least one infusion", n: 10, trial: "nct00317759" },
    { id: "p95-fh-both", description: "Received both infusions", n: 9, containedIn: "p95-fh" },
    { id: "p95-fh-delayed", description: "Delayed stabilisation after initial progression", n: 2, containedIn: "p95-fh-both" },
  ]);
melanoma("incomplete", "treatment-discontinuation", "sequence",
  "One patient missed the second infusion after progression in the central nervous system.");
melanoma("rash", "adverse-event", "toxicity",
  "The report describes a rash and a separate case of pneumonia. The authors observed no grade III or IV toxicity.");
melanoma("stable", "objective-response", "minor",
  "Two participants had stable disease for 5.8 and 7 months.");
melanoma("minor", "objective-response", "minor",
  "One participant had a minor pulmonary response and progressed at 11 months.");
melanoma("delayed", "objective-response", "delayed",
  "Two participants had delayed stabilisation after progression at first restaging.");
melanoma("pfs", "progression-free-survival", "survival",
  "Median progression-free survival was 2.1 months.");
melanoma("os", "overall-survival", "survival",
  "Median overall survival was 9.7 months.");
melanoma("late-survival", "overall-survival", "delayed",
  "Survival after initial therapy was 10.1 and 13.7 months in the two cases with delayed stabilisation.");
melanoma("persistence", "treatment-received", "sequence",
  "Median T cell persistence was 4.5 days after the first infusion and 13 days after the second.");
melanoma("peak", "treatment-received", "sequence",
  "The text reports a median peak T cell frequency of 0.41% after the first infusion and 2.32% after the second. The table differs on the first peak.");

const akanda = study("prostate-localised", "p95-ak-", results["38179290"], PROSTATE,
  "Curative three-dimensional conformal radiotherapy at Akanda", [
    { id: "p95-ak", description: "Patients with prostate cancer treated at Akanda", n: 46 },
    { id: "p95-ak-late", description: "Patients who developed late bowel toxicity", n: 5, containedIn: "p95-ak" },
  ]);
akanda("alive", "overall-survival", "conflict",
  "The authors counted 42 of 46 people alive. Their overall survival statement conflicts with the deaths from other causes.");
akanda("other", "overall-survival", "conflict",
  "Four of 46 patients died from other causes. The authors reported no prostate cancer deaths.");
akanda("recurrence", "recurrence-free-survival", "recurrence",
  "The series reports no local recurrence during follow-up.");
akanda("acute-any", "adverse-event", "gastro",
  "Acute gastrointestinal toxicity occurred in 8 of 46 patients.");
akanda("acute-1", "adverse-event", "gastro",
  "Acute grade 1 gastrointestinal toxicity occurred in 6 of 46 patients.");
akanda("acute-3", "adverse-event", "gastro",
  "Acute grade 3 gastrointestinal toxicity occurred in 2 of 46 patients.");
akanda("late-any", "adverse-event", "gastro",
  "Late gastrointestinal toxicity occurred in 5 of 46 patients. The investigators reported no severe late toxicity.");
akanda("late-1", "adverse-event", "gastro",
  "Late grade 1 gastrointestinal toxicity occurred in 3 of 46 patients.");
akanda("late-2", "adverse-event", "gastro",
  "Late grade 2 gastrointestinal toxicity occurred in 2 of 46 patients.");
akanda("onset", "adverse-event", "gastro",
  "Median time to late bowel toxicity was 12 months among patients who developed it.");
akanda("symptom-3", "adverse-event", "gastro",
  "The series recorded grade 1 diarrhoea in 3 patients during acute follow-up and 0 during late follow-up.");
akanda("symptom-4", "adverse-event", "gastro",
  "The series recorded grade 3 diarrhoea in 2 patients during acute follow-up and 0 during late follow-up.");
akanda("symptom-6", "adverse-event", "gastro",
  "The series recorded grade 1 proctitis in 1 patient during acute follow-up and 0 during late follow-up.");
akanda("symptom-8", "adverse-event", "gastro",
  "The series recorded grade 1 bleeding in 3 patients during acute follow-up and 3 during late follow-up.");
akanda("symptom-9", "adverse-event", "gastro",
  "The series recorded grade 2 bleeding in 0 patients during acute follow-up and 2 during late follow-up.");
akanda("clinical-5-acute", "adverse-event", "strata",
  "Among patients in the age ≤ 70 category, 6 of 29 had acute bowel toxicity.");
akanda("clinical-6-acute", "adverse-event", "strata",
  "Among patients in the age > 70 category, 2 of 17 had acute bowel toxicity.");
akanda("test-4-acute", "adverse-event", "strata",
  "The study found no significant association between age and acute bowel toxicity.");
akanda("clinical-5-late", "adverse-event", "strata",
  "Among patients in the age ≤ 70 category, 3 of 29 had late bowel toxicity.");
akanda("clinical-6-late", "adverse-event", "strata",
  "Among patients in the age > 70 category, 2 of 17 had late bowel toxicity.");
akanda("test-4-late", "adverse-event", "strata",
  "The study found no significant association between age and late bowel toxicity.");
akanda("clinical-8-acute", "adverse-event", "strata",
  "Among patients in the group with hypertension, 3 of 27 had acute bowel toxicity.");
akanda("clinical-8-late", "adverse-event", "strata",
  "Among patients in the group with hypertension, 1 of 27 had late bowel toxicity.");
akanda("clinical-9-acute", "adverse-event", "strata",
  "Among patients in the group with diabetes, 2 of 8 had acute bowel toxicity.");
akanda("clinical-9-late", "adverse-event", "strata",
  "Among patients in the group with diabetes, 1 of 8 had late bowel toxicity.");
akanda("clinical-11-acute", "adverse-event", "strata",
  "Among patients in the clinical stage T1c category, 0 of 1 had acute bowel toxicity.");
akanda("clinical-12-acute", "adverse-event", "strata",
  "Among patients in the clinical stage T2a category, 1 of 3 had acute bowel toxicity.");
akanda("clinical-13-acute", "adverse-event", "strata",
  "Among patients in the clinical stage T2b category, 0 of 6 had acute bowel toxicity.");
akanda("clinical-14-acute", "adverse-event", "strata",
  "Among patients in the clinical stage T2c category, 4 of 16 had acute bowel toxicity.");
akanda("clinical-15-acute", "adverse-event", "strata",
  "Among patients in the clinical stage T3a category, 0 of 2 had acute bowel toxicity.");
akanda("clinical-16-acute", "adverse-event", "strata",
  "Among patients in the clinical stage T3aN1 category, 0 of 1 had acute bowel toxicity.");
akanda("clinical-17-acute", "adverse-event", "strata",
  "Among patients in the clinical stage T3b category, 2 of 11 had acute bowel toxicity.");
akanda("clinical-18-acute", "adverse-event", "strata",
  "Among patients in the clinical stage T3bN1 category, 1 of 5 had acute bowel toxicity.");
akanda("clinical-19-acute", "adverse-event", "strata",
  "Among patients in the clinical stage T4 category, 0 of 1 had acute bowel toxicity.");
akanda("test-10-acute", "adverse-event", "strata",
  "The study found no significant association between clinical stage and acute bowel toxicity.");
akanda("clinical-11-late", "adverse-event", "strata",
  "Among patients in the clinical stage T1c category, 0 of 1 had late bowel toxicity.");
akanda("clinical-12-late", "adverse-event", "strata",
  "Among patients in the clinical stage T2a category, 0 of 3 had late bowel toxicity.");
akanda("clinical-13-late", "adverse-event", "strata",
  "Among patients in the clinical stage T2b category, 0 of 6 had late bowel toxicity.");
akanda("clinical-14-late", "adverse-event", "strata",
  "Among patients in the clinical stage T2c category, 2 of 16 had late bowel toxicity.");
akanda("clinical-15-late", "adverse-event", "strata",
  "Among patients in the clinical stage T3a category, 1 of 2 had late bowel toxicity.");
akanda("clinical-16-late", "adverse-event", "strata",
  "Among patients in the clinical stage T3aN1 category, 0 of 1 had late bowel toxicity.");
akanda("clinical-17-late", "adverse-event", "strata",
  "Among patients in the clinical stage T3b category, 2 of 11 had late bowel toxicity.");
akanda("clinical-18-late", "adverse-event", "strata",
  "Among patients in the clinical stage T3bN1 category, 0 of 5 had late bowel toxicity.");
akanda("clinical-19-late", "adverse-event", "strata",
  "Among patients in the clinical stage T4 category, 0 of 1 had late bowel toxicity.");
akanda("test-10-late", "adverse-event", "strata",
  "The study found no significant association between clinical stage and late bowel toxicity.");
akanda("clinical-21-acute", "adverse-event", "strata",
  "Among patients in the Gleason score GS ≤ 6 category, 0 of 8 had acute bowel toxicity.");
akanda("clinical-22-acute", "adverse-event", "strata",
  "Among patients in the Gleason score GS 7a (3 + 4) category, 2 of 4 had acute bowel toxicity.");
akanda("clinical-23-acute", "adverse-event", "strata",
  "Among patients in the Gleason score GS 7b (4 + 3) category, 5 of 26 had acute bowel toxicity.");
akanda("clinical-24-acute", "adverse-event", "strata",
  "Among patients in the Gleason score GS 8 (4 + 4; 3 + 5; 5 + 3) category, 0 of 6 had acute bowel toxicity.");
akanda("clinical-25-acute", "adverse-event", "strata",
  "Among patients in the Gleason score GS 9 (4 + 5; 5 + 4; 5 + 5) category, 1 of 2 had acute bowel toxicity.");
akanda("test-20-acute", "adverse-event", "strata",
  "The study found no significant association between gleason score and acute bowel toxicity.");
akanda("clinical-21-late", "adverse-event", "strata",
  "Among patients in the Gleason score GS ≤ 6 category, 0 of 8 had late bowel toxicity.");
akanda("clinical-22-late", "adverse-event", "strata",
  "Among patients in the Gleason score GS 7a (3 + 4) category, 2 of 4 had late bowel toxicity.");
akanda("clinical-23-late", "adverse-event", "strata",
  "Among patients in the Gleason score GS 7b (4 + 3) category, 2 of 26 had late bowel toxicity.");
akanda("clinical-24-late", "adverse-event", "strata",
  "Among patients in the Gleason score GS 8 (4 + 4; 3 + 5; 5 + 3) category, 1 of 6 had late bowel toxicity.");
akanda("clinical-25-late", "adverse-event", "strata",
  "Among patients in the Gleason score GS 9 (4 + 5; 5 + 4; 5 + 5) category, 0 of 2 had late bowel toxicity.");
akanda("test-20-late", "adverse-event", "strata",
  "The study found no significant association between gleason score and late bowel toxicity.");
akanda("clinical-27-acute", "adverse-event", "strata",
  "Among patients in the D’Amico risk High risk category, 7 of 41 had acute bowel toxicity.");
akanda("clinical-28-acute", "adverse-event", "strata",
  "Among patients in the D’Amico risk Intermediate risk category, 1 of 5 had acute bowel toxicity.");
akanda("test-26-acute", "adverse-event", "strata",
  "The study found no significant association between d’amico risk and acute bowel toxicity.");
akanda("clinical-27-late", "adverse-event", "strata",
  "Among patients in the D’Amico risk High risk category, 5 of 41 had late bowel toxicity.");
akanda("clinical-28-late", "adverse-event", "strata",
  "Among patients in the D’Amico risk Intermediate risk category, 0 of 5 had late bowel toxicity.");
akanda("test-26-late", "adverse-event", "strata",
  "The study found no significant association between d’amico risk and late bowel toxicity.");
akanda("clinical-31-acute", "adverse-event", "strata",
  "Among patients in the prescribed dose ≤ 72 category, 1 of 5 had acute bowel toxicity.");
akanda("clinical-32-acute", "adverse-event", "strata",
  "Among patients in the prescribed dose > 72 category, 7 of 41 had acute bowel toxicity.");
akanda("test-30-acute", "adverse-event", "strata",
  "The study found no significant association between prescribed dose and acute bowel toxicity.");
akanda("clinical-31-late", "adverse-event", "strata",
  "Among patients in the prescribed dose ≤ 72 category, 1 of 5 had late bowel toxicity.");
akanda("clinical-32-late", "adverse-event", "strata",
  "Among patients in the prescribed dose > 72 category, 4 of 41 had late bowel toxicity.");
akanda("test-30-late", "adverse-event", "strata",
  "The study found no significant association between prescribed dose and late bowel toxicity.");
akanda("dose-4-acute", "adverse-event", "dose",
  "The study found no significant difference in mean rectal dose by acute bowel toxicity status.");
akanda("dose-4-late", "adverse-event", "dose",
  "The study found no significant difference in mean rectal dose by late bowel toxicity status.");
akanda("dose-5-acute", "adverse-event", "dose",
  "The study found no significant difference in maximum rectal dose by acute bowel toxicity status.");
akanda("dose-5-late", "adverse-event", "dose",
  "The study found no significant difference in maximum rectal dose by late bowel toxicity status.");
akanda("dose-6-acute", "adverse-event", "dose",
  "The study found no significant difference in V50 by acute bowel toxicity status.");
akanda("dose-6-late", "adverse-event", "dose",
  "The study found no significant difference in V50 by late bowel toxicity status.");
akanda("dose-7-acute", "adverse-event", "dose",
  "The study found no significant difference in V60 by acute bowel toxicity status.");
akanda("dose-7-late", "adverse-event", "dose",
  "The study found no significant difference in V60 by late bowel toxicity status.");
akanda("dose-8-acute", "adverse-event", "dose",
  "The study found no significant difference in V65 by acute bowel toxicity status.");
akanda("dose-8-late", "adverse-event", "dose",
  "The study found no significant difference in V65 by late bowel toxicity status.");
akanda("dose-9-acute", "adverse-event", "dose",
  "The study found no significant difference in V70 by acute bowel toxicity status.");
akanda("dose-9-late", "adverse-event", "dose",
  "The study found no significant difference in V70 by late bowel toxicity status.");
akanda("dose-10-acute", "adverse-event", "dose",
  "The study found no significant difference in V75 by acute bowel toxicity status.");
akanda("dose-10-late", "adverse-event", "dose",
  "The study found no significant difference in V75 by late bowel toxicity status.");
akanda("dose-11-acute", "adverse-event", "dose",
  "The study found no significant difference in total rectal volume by acute bowel toxicity status.");
akanda("dose-11-late", "adverse-event", "dose",
  "The study found no significant difference in total rectal volume by late bowel toxicity status.");
akanda("dose-12-acute", "adverse-event", "dose",
  "The study found no significant difference in the D46,V rectal volume by acute bowel toxicity status.");
akanda("dose-12-late", "adverse-event", "dose",
  "The study found no significant difference in the D46,V rectal volume by late bowel toxicity status.");
akanda("dose-13-acute", "adverse-event", "dose",
  "The study found no significant difference in the D70,V rectal volume by acute bowel toxicity status.");
akanda("dose-13-late", "adverse-event", "dose",
  "The study found no significant difference in the D70,V rectal volume by late bowel toxicity status.");
akanda("dose-14-acute", "adverse-event", "dose",
  "The study found no significant difference in rectal volume receiving the prescribed dose by acute bowel toxicity status.");
akanda("dose-14-late", "adverse-event", "dose",
  "The volume receiving the prescribed dose was larger in patients with late bowel toxicity.");
akanda("dose-2-bleeding", "adverse-event", "dose",
  "Patients with rectal bleeding had a larger irradiated rectal volume at V50.");
akanda("dose-3-bleeding", "adverse-event", "dose",
  "Patients with rectal bleeding had a larger irradiated rectal volume at V60.");
akanda("dose-4-bleeding", "adverse-event", "dose",
  "Patients with rectal bleeding had a larger irradiated rectal volume at V65.");
akanda("dose-5-bleeding", "adverse-event", "dose",
  "Patients with rectal bleeding had a larger irradiated rectal volume at V70.");
akanda("dose-6-bleeding", "adverse-event", "dose",
  "Patients with rectal bleeding had a larger irradiated rectal volume at V75.");

const genomics = study("metastatic-prostate", "p95-su-", results["31061129"], MCRPC,
  "Metastatic prostate cancer biopsy cohort", [
    { id: "p95-su", description: "Patients with metastatic castration-resistant disease undergoing biopsy", n: 429 },
    { id: "p95-su-os", description: "Taxane-naive at first-line androgen receptor inhibition", n: 128, containedIn: "p95-su" },
    { id: "p95-su-duration", description: "First-line androgen receptor inhibitor alone", n: 108, containedIn: "p95-su-os" },
    { id: "p95-su-os-rna", description: "Expression analysis for survival", n: 99, containedIn: "p95-su-os" },
    { id: "p95-su-os-splice", description: "Splice variant analysis for survival", n: 75, containedIn: "p95-su-os" },
    { id: "p95-su-duration-rna", description: "Expression analysis for duration of monotherapy", n: 80, containedIn: "p95-su-duration" },
    { id: "p95-su-duration-splice", description: "Splice variant analysis for duration of monotherapy", n: 56, containedIn: "p95-su-duration" },
  ]);
genomics("biopsy", "overall-survival", "biopsy",
  "Median survival from biopsy was 16 months.");
genomics("prior", "overall-survival", "biopsy",
  "Survival from biopsy was longest before exposure to either a taxane or an androgen receptor signalling inhibitor and shortest after both.");
genomics("concordance", "overall-survival", "duration",
  "Time on the first androgen receptor inhibitor correlated with survival from treatment initiation.");
genomics("os-1", "overall-survival", "multiple",
  "In the unadjusted analysis, RB1 was associated with shorter survival from the start of first-line androgen receptor inhibition.");
genomics("os-2", "overall-survival", "multiple",
  "In the unadjusted analysis, TP53 showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-3", "overall-survival", "multiple",
  "In the unadjusted analysis, WNT pathway showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-4", "overall-survival", "multiple",
  "In the unadjusted analysis, ETS fusion showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-5", "overall-survival", "multiple",
  "In the unadjusted analysis, APC showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-6", "overall-survival", "multiple",
  "In the unadjusted analysis, CTNNB1 showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-7", "overall-survival", "multiple",
  "In the unadjusted analysis, ATM showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-8", "overall-survival", "multiple",
  "In the unadjusted analysis, BRCA2 showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-9", "overall-survival", "multiple",
  "In the unadjusted analysis, BRCA2/BRCA1/ATM showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-10", "overall-survival", "multiple",
  "In the unadjusted analysis, AKT1 showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-11", "overall-survival", "multiple",
  "In the unadjusted analysis, RNF43 showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-12", "overall-survival", "multiple",
  "In the unadjusted analysis, androgen receptor alterations showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-13", "overall-survival", "multiple",
  "In the unadjusted analysis, PTEN showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-14", "overall-survival", "multiple",
  "In the unadjusted analysis, PI3K pathway showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-15", "overall-survival", "multiple",
  "In the unadjusted analysis, PIK3CA showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-16", "overall-survival", "multiple",
  "In the unadjusted analysis, PIK3R1 showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-17", "overall-survival", "multiple",
  "In the unadjusted analysis, PIK3CB showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-18", "overall-survival", "multiple",
  "In the unadjusted analysis, BRCA1 showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-19", "overall-survival", "multiple",
  "In the unadjusted analysis, NEPC score showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-20", "overall-survival", "multiple",
  "In the unadjusted analysis, AR signaling score showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-21", "overall-survival", "multiple",
  "In the unadjusted analysis, RB1 loss score was associated with shorter survival from the start of first-line androgen receptor inhibition.");
genomics("os-22", "overall-survival", "multiple",
  "In the unadjusted analysis, CCP score was associated with shorter survival from the start of first-line androgen receptor inhibition.");
genomics("os-23", "overall-survival", "multiple",
  "In the unadjusted analysis, AR-V7 SRPM showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-24", "overall-survival", "multiple",
  "In the unadjusted analysis, the tumour splice variant to promoter ratio showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-25", "overall-survival", "multiple",
  "In the unadjusted analysis, AR-V3 SRPM showed no significant association with survival from the start of first-line androgen receptor inhibition.");
genomics("os-adjusted-2", "overall-survival", "cox",
  "Alteration of the retinoblastoma gene was associated with shorter survival in the multivariable model.");
genomics("os-spop", "overall-survival", "multiple",
  "No survival advantage reported for SPOP mutation in this cohort.");
genomics("os-ploidy", "overall-survival", "multiple",
  "Worse survival with aneuploidy in this cohort.");
genomics("duration-1", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, RB1 was associated with shorter duration of first-line androgen receptor inhibition.");
genomics("duration-2", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, TP53 was associated with shorter duration of first-line androgen receptor inhibition.");
genomics("duration-3", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, WNT pathway showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-4", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, ETS fusion showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-5", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, APC showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-6", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, CTNNB1 showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-7", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, ATM showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-8", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, BRCA2 showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-9", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, BRCA2/BRCA1/ATM showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-10", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, AKT1 showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-11", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, RNF43 showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-12", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, an androgen receptor alteration was associated with shorter duration of first-line androgen receptor inhibition.");
genomics("duration-13", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, PTEN showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-14", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, PI3K pathway showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-15", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, PIK3CA showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-16", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, PIK3R1 showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-17", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, PIK3CB showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-18", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, BRCA1 showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-19", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, NEPC score showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-20", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, AR signaling score showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-21", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, RB1 loss score was associated with shorter duration of first-line androgen receptor inhibition.");
genomics("duration-22", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, CCP score was associated with shorter duration of first-line androgen receptor inhibition.");
genomics("duration-23", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, AR-V7 SRPM showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-24", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, the tumour splice variant to promoter ratio showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-25", "treatment-discontinuation", "multiple",
  "In the unadjusted analysis, AR-V3 SRPM showed no significant association with duration of first-line androgen receptor inhibition.");
genomics("duration-adjusted-4", "treatment-discontinuation", "cox",
  "Among patients without a retinoblastoma gene alteration, an androgen receptor alteration was associated with shorter treatment duration.");
genomics("duration-adjusted-5", "treatment-discontinuation", "cox",
  "Treatment duration was shorter with an altered retinoblastoma gene than in the group with neither alteration.");
genomics("duration-spop", "treatment-discontinuation", "multiple",
  "Longer time on treatment with SPOP mutation in this cohort.");
genomics("duration-ploidy", "treatment-discontinuation", "multiple",
  "Shorter time on treatment with aneuploidy in this cohort.");
genomics("cutpoint", "overall-survival", "multiple",
  "Tumour splice variant expression showed no significant survival association even after selecting the cutpoint.");

const prophecy = study("metastatic-prostate", "p95-pr-", results["30865549"], MCRPC,
  "PROPHECY participants starting abiraterone or enzalutamide", [
    { id: "p95-pr", description: "PROPHECY participants with high-risk disease", n: 118 },
    { id: "p95-pr-jhu", description: "Baseline JHU assay evaluable", containedIn: "p95-pr" },
    { id: "p95-pr-epic", description: "Baseline Epic assay evaluable", containedIn: "p95-pr" },
    { id: "p95-pr-jhu-pos", description: "Baseline JHU positive", n: 28, containedIn: "p95-pr-jhu" },
    { id: "p95-pr-jhu-neg", description: "Baseline JHU negative", n: 88, containedIn: "p95-pr-jhu" },
    { id: "p95-pr-epic-pos", description: "Baseline Epic positive", n: 11, containedIn: "p95-pr-epic" },
    { id: "p95-pr-discordant", description: "Positive by JHU and negative by Epic", n: 17, containedIn: ["p95-pr-jhu-pos","p95-pr-epic"] },
    { id: "p95-pr-negative", description: "Test-negative group for the one-year mortality analysis", n: 77, containedIn: "p95-pr" },
    { id: "p95-pr-jhu-progression", description: "JHU result at progression", n: 77, containedIn: "p95-pr" },
    { id: "p95-pr-epic-progression", description: "Epic result at progression", n: 69, containedIn: "p95-pr" },
  ]);
prophecy("pfs", "progression-free-survival", "pooled",
  "Median progression-free survival was 5.8 months across the cohort.");
prophecy("pfs-jhu-median", "progression-free-survival", "marker",
  "Median progression-free survival was 3.1 months with a positive JHU blood test and 6.9 months in the reference group.");
prophecy("pfs-jhu-hr", "progression-free-survival", "marker",
  "In the unadjusted analysis, a positive JHU blood test was associated with shorter progression-free survival.");
prophecy("pfs-jhu-risk", "progression-free-survival", "adjusted",
  "After adjustment for clinical risk and circulating tumour cell count, a positive JHU blood test remained associated with shorter progression-free survival.");
prophecy("pfs-jhu-diversity", "progression-free-survival", "adjusted",
  "After adjustment for circulating tumour cell diversity and count, a positive JHU blood test remained associated with shorter progression-free survival.");
prophecy("pfs-epic-median", "progression-free-survival", "marker",
  "Median progression-free survival was 3.1 months with a positive Epic blood test and 6.1 months in the reference group.");
prophecy("pfs-epic-hr", "progression-free-survival", "marker",
  "In the unadjusted analysis, a positive Epic blood test was associated with shorter progression-free survival.");
prophecy("pfs-epic-risk", "progression-free-survival", "adjusted",
  "After adjustment for clinical risk and circulating tumour cell count, a positive Epic blood test remained associated with shorter progression-free survival.");
prophecy("pfs-epic-diversity", "progression-free-survival", "adjusted",
  "After adjustment for circulating tumour cell diversity and count, a positive Epic blood test remained associated with shorter progression-free survival.");
prophecy("pfs-shannon-median", "progression-free-survival", "marker",
  "Median progression-free survival was 4 months with high circulating cell heterogeneity and 6.5 months in the reference group.");
prophecy("pfs-shannon-hr", "progression-free-survival", "marker",
  "In the unadjusted analysis, high circulating cell heterogeneity was associated with shorter progression-free survival.");
prophecy("pfs-treatment", "progression-free-survival", "pooled",
  "The investigators pooled treatments after observing no difference in progression-free survival.");
prophecy("pfs-decline", "progression-free-survival", "adjusted",
  "Among men testing negative for the splice variant, a PSA decline was associated with longer progression-free survival.");
prophecy("pfs-risk-negative", "progression-free-survival", "adjusted",
  "Among men testing negative on the JHU assay, clinical risk was associated with progression-free survival.");
prophecy("pfs-clinical-0", "progression-free-survival", "adjusted",
  "Clinical risk score showed no association with progression-free survival after adjustment for splice variant status.");
prophecy("pfs-clinical-1", "progression-free-survival", "adjusted",
  "Circulating tumour cell count showed no association with progression-free survival after adjustment for splice variant status.");
prophecy("pfs-heterogeneity-0", "progression-free-survival", "adjusted",
  "Shannon index showed no significant association with progression-free survival in the multivariable diversity analysis.");
prophecy("pfs-heterogeneity-1", "progression-free-survival", "adjusted",
  "Circulating tumour cell count showed no significant association with progression-free survival in the multivariable diversity analysis.");
prophecy("os", "overall-survival", "pooled",
  "Median overall survival was 20.3 months across the cohort.");
prophecy("os-jhu-median", "overall-survival", "marker",
  "Median overall survival was 10.8 months with a positive JHU blood test and 27.2 months in the reference group.");
prophecy("os-jhu-hr", "overall-survival", "marker",
  "In the unadjusted analysis, a positive JHU blood test was associated with shorter overall survival.");
prophecy("os-jhu-risk", "overall-survival", "adjusted",
  "After adjustment for clinical risk and circulating tumour cell count, a positive JHU blood test remained associated with shorter overall survival.");
prophecy("os-jhu-diversity", "overall-survival", "adjusted",
  "After adjustment for circulating tumour cell diversity and count, a positive JHU blood test remained associated with shorter overall survival.");
prophecy("os-epic-median", "overall-survival", "marker",
  "Median overall survival was 8.4 months with a positive Epic blood test and 25.5 months in the reference group.");
prophecy("os-epic-hr", "overall-survival", "marker",
  "In the unadjusted analysis, a positive Epic blood test was associated with shorter overall survival.");
prophecy("os-epic-risk", "overall-survival", "adjusted",
  "After adjustment for clinical risk and circulating tumour cell count, a positive Epic blood test remained associated with shorter overall survival.");
prophecy("os-epic-diversity", "overall-survival", "adjusted",
  "After adjustment for circulating tumour cell diversity and count, a positive Epic blood test remained associated with shorter overall survival.");
prophecy("os-shannon-median", "overall-survival", "marker",
  "Median overall survival was 11.5 months with high circulating cell heterogeneity and 25.5 months in the reference group.");
prophecy("os-shannon-hr", "overall-survival", "marker",
  "In the unadjusted analysis, high circulating cell heterogeneity was associated with shorter overall survival.");
prophecy("os-treatment", "overall-survival", "pooled",
  "The investigators pooled treatments after observing no difference in overall survival.");
prophecy("os-decline", "overall-survival", "adjusted",
  "Among men testing negative for the splice variant, a PSA decline was associated with longer overall survival.");
prophecy("os-risk-negative", "overall-survival", "adjusted",
  "Among men testing negative on the JHU assay, clinical risk was associated with overall survival.");
prophecy("os-clinical-0", "overall-survival", "adjusted",
  "Clinical risk score showed no association with overall survival after adjustment for splice variant status.");
prophecy("os-clinical-1", "overall-survival", "adjusted",
  "Circulating tumour cell count showed no association with overall survival after adjustment for splice variant status.");
prophecy("os-heterogeneity-0", "overall-survival", "adjusted",
  "Shannon index showed no significant association with overall survival in the multivariable diversity analysis.");
prophecy("os-heterogeneity-1", "overall-survival", "adjusted",
  "Circulating tumour cell count showed no significant association with overall survival in the multivariable diversity analysis.");
prophecy("year-epic-pos", "overall-survival", "overlap",
  "Among men classified as Epic positive, 7 of 11 survived a year or less.");
prophecy("year-jhu-pos", "overall-survival", "overlap",
  "Among men classified as JHU positive, 15 of 28 survived a year or less.");
prophecy("year-discordant", "overall-survival", "overlap",
  "Among men classified as JHU positive and Epic negative, 8 of 17 survived a year or less.");
prophecy("year-negative", "overall-survival", "overlap",
  "In the group the authors classified as negative by either test, 11 of 77 survived a year or less.");
prophecy("long-jhu", "progression-free-survival", "overlap",
  "Among men with a positive JHU assay, 2 of 28 remained progression free for more than 12 months.");
prophecy("long-epic", "progression-free-survival", "overlap",
  "Among men with a positive Epic assay, 1 of 11 remained progression free for more than 6 months.");
prophecy("progression-jhu", "clinical-progression", "progression",
  "At progression, the JHU assay detected the splice variant in 26 of 77 evaluable men.");
prophecy("progression-epic", "clinical-progression", "progression",
  "At progression, the Epic assay detected the splice variant in 14 of 69 evaluable men.");
prophecy("psa-positive", "psa-response", "overlap",
  "The study reports 11% for confirmed PSA response among JHU-positive men and no responses among Epic-positive men.");
prophecy("psa-negative", "psa-response", "overlap",
  "Across assays, confirmed PSA response ranged from 26% to 28% in test-negative men.");
prophecy("recist-positive", "objective-response", "denominator",
  "The study reports no soft tissue responses among Epic-positive men. Its response counts for the JHU-positive group conflict with the group size.");
prophecy("recist-negative", "objective-response", "overlap",
  "Across assays, soft tissue response ranged from 21% to 25% in test-negative men.");
prophecy("shannon-psa", "psa-response", "marker",
  "PSA responses occurred in 11% of men with high cell diversity and 26% in the reference group.");
