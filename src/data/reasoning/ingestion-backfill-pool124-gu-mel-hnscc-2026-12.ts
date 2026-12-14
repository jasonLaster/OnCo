import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool124-gu-mel-hnscc-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MCRPC, PROSTATE } from "./metastatic-prostate/situations";

// Europe PMC fullTextXML, SHA-256 before parsing the JATS.
// PMC7645740  e348f17486845878eacb8cfa4f4817a4b26c6dd3d7df04d24b09ce42d520af7a
// PMC11575071 446c53442bd2bd24be4848fa76da5b8c2f03a9de9fe40d6c1a15265d103ef378
// PMC9637537  407e5ae49dd3136af7a1ce32182d046e14682c6a0b478fbae8bbe25a818e0010
// PMC13719525 e4379d7f06c3195572fd270cd8489e90bdbc443f60559993cad5ad15ce8732e5

type Row = {
  id?: string; kind: string; endpoint: string; source: { text: string };
  group?: string; referenceGroup?: string; estimate?: number; groups?: unknown[];
  confidenceInterval?: { lower: number; upper: number };
};

// The prostate file already holds these DEAR-EXT rows and the registry medians.
// Match the printed result and arms before giving an anonymous row a permanent id.
// The registry's combined pain outcome is distinct from its three separate categories.
export function supplementPool124(byPmid: Record<string, unknown[]>) {
  for (const [pmid, records] of Object.entries(batch)) {
    const rows = (byPmid[pmid] ??= []) as Row[];
    for (const record of records) {
      const next: Row = record;
      if (pmid !== "41851476" && record.kind !== "median-time-to-event") {
        rows.push(record);
        continue;
      }
      const matches = rows.filter(r => r.kind === next.kind && r.endpoint === next.endpoint &&
        r.source.text === next.source.text && r.group === next.group && r.referenceGroup === next.referenceGroup &&
        r.estimate === next.estimate && JSON.stringify(r.groups) === JSON.stringify(next.groups));
      if (matches.length !== 1 || matches[0].id) throw new Error("Original prostate result changed for " + record.id);
      rows[rows.indexOf(matches[0])] = { ...matches[0], ...record };
    }
  }
}

const advanced: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p124-chip", n: 69, description: "Patients with advanced prostate cancer who had paired plasma and whole-blood testing." },
    { id: "p124-chip-repair-carriers", containedIn: "p124-chip", n: 20, description: "Patients with pathogenic DNA repair variants used for PARP inhibitor selection." },
    { id: "p124-pcr-pain", containedIn: "registry-sequences-os-cohort", description: "Prostate Cancer Registry participants with pain scores at baseline and the start of second-line treatment." },
    { id: "p124-dear-psa", containedIn: "arpi-practice-prog-cohort", n: 951, description: "DEAR-EXT participants with baseline PSA above 1.0 ng/mL evaluated for PSA response." },
  ],
};
const presentation: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p124-kcr", n: 714, description: "Kilimanjaro registry cases with histology and charts available for clinical review." },
    { id: "p124-kcr-staged", containedIn: "p124-kcr", n: 408, description: "Cases with known distant metastasis status at presentation." },
    { id: "p124-kcr-treated", containedIn: "p124-kcr", n: 465, description: "Cases with records of management, including surveillance." },
    { id: "p124-kcr-adt", containedIn: "p124-kcr-treated", n: 440, description: "Patients offered androgen deprivation alone." },
  ],
};

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;
const strategy = (id: string): Contrast => ({ intervention: [{ kind: "strategy", id }], comparatorKind: "none" });
const studies = {
  chip: batch["33151258"], kcr: batch["39563287"], pcr: batch["36353661"], dear: batch["41851476"],
};
const additions: Record<string, SliceAddition> = { "prostate-localised": presentation, "metastatic-prostate": advanced };

function study(key: keyof typeof studies, population: Situation, design: Contrast) {
  const slice = key === "kcr" ? presentation : advanced;
  const rows: (Row & { id: string; groupBasis: string; timeOrigin?: string })[] = studies[key];
  return (suffix: string, endpoint: Endpoint, statement: string, limit: string) => {
    const result = "p124-" + key + "-" + suffix;
    const row = rows.find(r => r.id === result);
    if (!row) throw new Error("Missing Pool 124 result " + result);
    const paired = row.group !== undefined && row.referenceGroup !== undefined;
    const contrast: Contrast = row.group && row.referenceGroup ? {
      intervention: [row.group.toLowerCase()], comparator: [row.referenceGroup.toLowerCase()], comparatorKind: "active",
    } : design;
    const { intervention, comparator, comparatorKind, regimen, assay } = contrast;
    const id = result + "-claim";
    const uncontrolled = key !== "dear";
    const clock = row.timeOrigin === "start-of-treatment" ? row.timeOrigin : undefined;
    const applicability: Record<string, string> = {};
    if (paired) {
      applicability.confounded = limit;
      if (row.confidenceInterval && row.confidenceInterval.lower < 1 && row.confidenceInterval.upper > 1) applicability.imprecise = "The confidence interval includes equal hazards and differences in either direction.";
    }
    slice.bindings.push({ result, population, endpoint, intervention, comparator, comparatorKind, regimen, assay });
    slice.claims.push({
      id, statement, situation: population, intervention, comparator, regimen, assay, outcome: { endpoint, timeOrigin: clock },
      kind: paired ? "effect" : "rate",
      evidence: [{
        result, direction: "supports", applicability,
        inference: paired ? "observational-comparison" : row.groupBasis === "single-group" ? "single-arm" : "observational-rate",
      }],
    });
    slice.defeaters.push({
      id: id + (uncontrolled ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: uncontrolled ? "open" : "residual",
      statement: (uncontrolled ? "There was no independent control group. " : "") + limit,
    });
  };
}

// These are assay interference rates. A variant from a blood cell can be mistaken for tumour DNA.
const chip = study("chip", PROSTATE, { ...strategy("paired-plasma-whole-blood-testing"), assay: "UW-OncoPlexCT" });
chip("all", "ctdna-detection", "Paired testing found interference from clonal hematopoiesis in 13 of 69 patients with advanced prostate cancer.",
  "The study required a variant fraction of at least 2% in both plasma and whole blood. The frequency may differ with another assay or threshold.");
chip("repair", "ctdna-detection", "In 7 of 69 patients, blood cell clones carried variants in DNA repair genes used for PARP inhibitor selection.",
  "A variant in a blood cell can be mistaken for a tumour variant. This case series cannot establish treatment eligibility or benefit.");
chip("age", "ctdna-detection", "Interference was detected in 5 of 7 patients aged 81 to 90 years and 5 of 24 aged 71 to 80 years.",
  "The age groups were small and prior therapy varied. These observations cannot separate age from other contributors to clonal hematopoiesis.");
chip("variants", "ctdna-detection", "The authors classified 15 of 23 plasma DNA repair variants as true positives and retained 15 of 15 after the whole-blood check.",
  "These counts describe variants. The same samples contributed twice, and the authors included germline variants among true positives. This comparison cannot establish assay sensitivity.");

const kcr = study("kcr", PROSTATE, strategy("kilimanjaro-registry-management"));
kcr("metastasis", "distant-metastasis", "Distant metastases were present at diagnosis in 178 of 408 patients with recorded status in the Kilimanjaro series.",
  "Staging was incomplete. This proportion applies to patients with documented status at presentation and cannot measure progression after treatment.");
const missing = "Treatment records were missing for part of this hospital series. The table describes care offered and cannot establish uptake, effectiveness or the population distribution of treatment.";
const modality = "This group excludes patients offered hormone therapy alongside radical prostatectomy or radiotherapy. Availability and disease stage could influence which treatment was offered.";
kcr("surveillance", "treatment-received", "The Kilimanjaro team recorded surveillance in 17 of 465 management records.", missing);
kcr("watchful", "treatment-received", "The Kilimanjaro team recorded watchful waiting in 2 of 465 management records.", missing);
kcr("surgery", "treatment-received", "The Kilimanjaro team offered radical prostatectomy alone to 3 of 465 patients with treatment records.", missing);
kcr("surgery-adt", "treatment-received", "The Kilimanjaro team offered radical prostatectomy with androgen deprivation to 1 of 465 patients with treatment records.", missing);
kcr("rt-adt", "treatment-received", "The Kilimanjaro team offered radical radiotherapy with androgen deprivation to 2 of 465 patients with treatment records.", missing);
kcr("adt", "treatment-received", "The Kilimanjaro team offered androgen deprivation alone to 440 of 465 patients with treatment records.", missing);
kcr("surgical", "treatment-received", "Of 440 patients offered androgen deprivation alone in Kilimanjaro, 293 were offered surgical androgen deprivation.", modality);
kcr("medical", "treatment-received", "Of 440 patients offered androgen deprivation alone in Kilimanjaro, 97 were offered medical androgen deprivation.", modality);
kcr("combined", "treatment-received", "Of 440 patients offered androgen deprivation alone in Kilimanjaro, 50 were offered both surgical and medical androgen deprivation.", modality);

const registry = study("pcr", MCRPC, strategy("registry-treatment-sequences"));
registry("ttp", "clinical-progression", "The registry reported median times to progression ranging from 5.8 to 8.7 months across treatment sequences.",
  "The registry measured time from starting the first treatment to starting the second. Treatment changes can reflect toxicity or access as well as progression.");
registry("pfs2", "progression-free-survival", "Median time from starting first-line treatment to progression or death after the next treatment began ranged from 11.0 to 20.1 months.",
  "Patients had to reach a second treatment to enter a sequence. Physicians chose treatment and baseline risks differed. The registry made no formal efficacy comparison.");
const pain = "Only patients with paired questionnaires contributed. Stable scores and improvements were combined. Selection for a second treatment and missing questionnaires limit comparisons.";
registry("pain-abi", "quality-of-life", "Pain or discomfort was stable or improved in 62.3% of patients moving from abiraterone to docetaxel and 50.0% moving from abiraterone to radium-223.", pain);
registry("pain-doce", "quality-of-life", "After docetaxel, pain or discomfort was stable or improved in 78.9% starting enzalutamide, 73.7% starting abiraterone and 57.6% starting cabazitaxel.", pain);
registry("pain-enza", "quality-of-life", "Pain or discomfort was stable or improved in 55.5% of respondents moving from enzalutamide to docetaxel.", pain);

// DEAR-EXT compared drugs chosen in routine care for nonmetastatic castration-resistant disease.
// Keep the three-group descriptions separate from the adjusted pairwise Cox comparisons.
const dear = study("dear", PROSTATE, {
  ...strategy("dear-ext-first-androgen-receptor-inhibitor"),
  regimen: "Initial darolutamide, enzalutamide or apalutamide for nonmetastatic castration-resistant prostate cancer",
});
const crude = "Treatment choice and follow-up varied across practices. These counts describe events during observation without adjusting for censoring or differences at baseline.";
const stop = "Stopping included a switch or death as well as a prolonged interruption. Prescribing differences could remain after adjustment. The endpoint cannot isolate toxicity.";
const progress = "Progression could be identified by codes, clinical records or starting therapy for metastatic disease. Testing and treatment selection may differ even after adjustment.";
const mfs = "Metastasis-free survival counts both metastasis and death. Adjustment cannot remove unmeasured differences in prescribing or how often patients were assessed.";
const survival = "These Kaplan–Meier estimates are unadjusted. Patients started treatment in different calendar years and may have differed in health at baseline.";
const psa = "This analysis included only patients whose baseline PSA exceeded a minimum level. Testing schedules varied and a PSA response alone cannot establish longer survival.";

dear("stop", "treatment-discontinuation", "In DEAR-EXT, 211 of 565 patients starting darolutamide, 301 of 609 starting enzalutamide and 99 of 201 starting apalutamide discontinued treatment.", crude);
dear("progression", "clinical-progression", "Metastatic progression was recorded in 128 of 565 patients starting darolutamide, 196 of 609 starting enzalutamide and 63 of 201 starting apalutamide.", crude);
dear("mfs-events", "distant-disease-free-survival", "Metastasis or death was recorded in 175 of 565 patients starting darolutamide, 270 of 609 starting enzalutamide and 85 of 201 starting apalutamide.", crude);
dear("death", "overall-survival", "During follow-up, 104 of 565 patients starting darolutamide, 156 of 609 starting enzalutamide and 47 of 201 starting apalutamide died.", crude);
dear("stop-dar-enz", "treatment-discontinuation", "The adjusted hazard ratio for discontinuation was 0.73 for darolutamide versus enzalutamide.", stop);
dear("stop-dar-apa", "treatment-discontinuation", "The adjusted hazard ratio for discontinuation was 0.69 for darolutamide versus apalutamide.", stop);
dear("stop-enz-apa", "treatment-discontinuation", "The adjusted hazard ratio for discontinuation was 0.95 for enzalutamide versus apalutamide, with a confidence interval from 0.75 to 1.19.", stop);
dear("progression-dar-enz", "clinical-progression", "The adjusted hazard ratio for metastatic progression was 0.63 for darolutamide versus enzalutamide.", progress);
dear("progression-dar-apa", "clinical-progression", "The adjusted hazard ratio for metastatic progression was 0.72 for darolutamide versus apalutamide.", progress);
dear("progression-enz-apa", "clinical-progression", "The adjusted hazard ratio for metastatic progression was 1.14 for enzalutamide versus apalutamide, with a confidence interval from 0.85 to 1.52.", progress);
dear("mfs-dar-enz", "distant-disease-free-survival", "The adjusted hazard ratio for metastasis or death was 0.65 for darolutamide versus enzalutamide.", mfs);
dear("mfs-dar-apa", "distant-disease-free-survival", "The adjusted hazard ratio for metastasis or death was 0.72 for darolutamide versus apalutamide.", mfs);
dear("mfs-enz-apa", "distant-disease-free-survival", "The adjusted hazard ratio for metastasis or death was 1.11 for enzalutamide versus apalutamide, with a confidence interval from 0.86 to 1.42.", mfs);
dear("stop-median", "treatment-discontinuation", "Median time to discontinuation was not reached for darolutamide and was 27.6 months for enzalutamide and 26.8 months for apalutamide.", "These unadjusted medians include switches and deaths. Follow-up may end before half the patients have stopped treatment.");
dear("mfs-24m", "distant-disease-free-survival", "Estimated metastasis-free survival at 24 months was 72.3% for darolutamide, 59.2% for enzalutamide and 63.9% for apalutamide.", survival);
dear("mfs-36m", "distant-disease-free-survival", "Estimated metastasis-free survival at 36 months was 60.2% for darolutamide, 48.3% for enzalutamide and 47.6% for apalutamide.", survival);
dear("os-12m", "overall-survival", "Estimated overall survival at 12 months was 95.9% for darolutamide, 92.0% for enzalutamide and 94.9% for apalutamide.", survival);
dear("os-24m", "overall-survival", "Estimated overall survival at 24 months was 87.9% for darolutamide, 78.4% for enzalutamide and 86.0% for apalutamide.", survival);
dear("os-36m", "overall-survival", "Estimated overall survival at 36 months was 77.6% for darolutamide, 70.5% for enzalutamide and 74.0% for apalutamide.", survival);
dear("psa50", "psa-response", "A PSA50 response was recorded in 352 of 402 patients on darolutamide, 338 of 409 on enzalutamide and 112 of 140 on apalutamide.", psa);
dear("psa90", "psa-response", "A PSA90 response was recorded in 262 of 402 patients on darolutamide, 263 of 409 on enzalutamide and 85 of 140 on apalutamide.", psa);
dear("psa-low", "psa-response", "PSA fell below 0.2 ng/mL in 214 of 402 patients on darolutamide, 207 of 409 on enzalutamide and 68 of 140 on apalutamide.", psa);

export function appendPool124(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
