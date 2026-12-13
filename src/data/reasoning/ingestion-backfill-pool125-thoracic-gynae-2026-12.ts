import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import batch from "../paper-results-fulltext-pool125-thoracic-gynae-2026-12.json";

// SHA-256 of JATS before parsing. NCBI PMC efetch author manuscripts:
// PMC4771182 01c1a3850bb0ebdbb301f9a9244b446207df59de573dead4366f0ef6b018a996
// PMC3163504 823943a9753b2da2fa2d1a6c0b0d09ff8fd339a3b2b9153fda6f7fc6b137811f
// Europe PMC fullTextXML:
// PMC13522495 2f81b99846026597a073951e424d8865bf3906e5dc74dfd7f2cf3e20adba9ae4
// PMC10997860 f831295246b6d8a60bbc0a11f72e09df12120edb9a4431298bac6facffd57652

// CHEMOVA already has seven anonymous estimates and a cited survival median.
// Match the original read before adding the full sentences and analysis clocks.
// Keep the existing median's id, binding, claim and follow-up.
type Original = {
  id?: string; kind: string; endpoint?: string; population?: string; groups?: unknown;
  estimate?: number; source: { text: string };
};

export function supplementPool125(byPmid: Record<string, unknown[]>) {
  for (const [pmid, records] of Object.entries(batch)) {
    const rows = byPmid[pmid] ??= [];
    for (const row of records) {
      if (pmid !== "38580393" || row.id === "p125-chemova-progression") {
        rows.push(row);
        continue;
      }
      const next: Original = row;
      const matches = (rows as Original[]).filter(r =>
        r.id === (row.id === "serous-plasma-os" ? row.id : undefined) &&
        r.kind === next.kind && r.endpoint === next.endpoint && r.population === next.population &&
        r.estimate === next.estimate && JSON.stringify(r.groups) === JSON.stringify(next.groups) &&
        next.source.text.includes(r.source.text));
      if (matches.length !== 1) throw new Error("Check original CHEMOVA result for " + row.id);
      rows[rows.indexOf(matches[0])] = { ...matches[0], ...row };
    }
  }
}

const additions: Record<string, SliceAddition> = {
  "metastatic-nsclc": {
    claims: [], bindings: [], defeaters: [], cohorts: [
      { id: "p125-aura", n: 19, description: "AURA participants with acquired resistance to AZD9291, paired plasma and a detectable activating EGFR mutation at progression." },
      { id: "p125-aura-positive", n: 15, containedIn: "p125-aura", description: "Plasma T790M detected before AZD9291." },
      { id: "p125-aura-negative", n: 4, containedIn: "p125-aura", description: "Plasma T790M undetected before AZD9291." },
    ],
  },
  "nsclc-early-local": {
    claims: [], bindings: [], defeaters: [], cohorts: [
      { id: "p125-enspyre", description: "Enspyre analytical validation using diluted plasma from lung cancer donors and blank specimens. Each dilution uses material from the same donor series." },
      { id: "p125-enspyre-ten", n: 6, containedIn: "p125-enspyre", description: "Evaluable specimens at ten parts per million." },
      { id: "p125-enspyre-five", n: 5, containedIn: "p125-enspyre", description: "Evaluable specimens at five parts per million." },
      { id: "p125-enspyre-blanks", n: 6, containedIn: "p125-enspyre", description: "Evaluable blanks in the dilution series." },
      { id: "p125-enspyre-donors", n: 59, description: "Additional healthy donor plasma controls processed separately." },
    ],
  },
  "ovarian-maintenance": {
    claims: [], bindings: [], defeaters: [], cohorts: [
      { id: "p125-tcga", n: 489, description: "TCGA clinically annotated stage II to IV high-grade serous ovarian cancers." },
      { id: "p125-tcga-molecular", containedIn: "p125-tcga", description: "TCGA ovarian cases contributing to survival analyses by molecular status. Individual test denominators are unstated." },
      { id: "p125-tcga-wild", containedIn: "p125-tcga-molecular", description: "BRCA wild-type cases in the analysis of CCNE1 amplification." },
    ],
  },
  "ovarian-recurrent": {
    claims: [], bindings: [], defeaters: [], cohorts: [
      { id: "p125-chemova", n: 63, overlapsWith: ["serous-plasma-os-cohort"], description: "CHEMOVA retrospective series with available tumour and plasma, including the high-grade serous survival subset." },
      { id: "p125-chemova-followed", n: 62, containedIn: "p125-chemova", description: "Patients with standard follow-up for progression." },
      { id: "p125-chemova-baseline", n: 55, containedIn: "p125-chemova", description: "Patients with pretreatment plasma." },
      { id: "p125-chemova-before", n: 22, containedIn: "p125-chemova-followed", description: "Patients with plasma around the end of treatment or later, before progression." },
      { id: "p125-chemova-after", n: 18, containedIn: "p125-chemova-followed", description: "Patients sampled soon after progression." },
      { id: "p125-chemova-broad", n: 5, containedIn: "p125-chemova-followed", description: "Patients with progression and negative narrow-panel samples selected for retesting. The result counts specimens." },
    ],
  },
};

const limits = {
  paired: "The study required paired samples and a detectable activating mutation at progression. Patients shedding little tumour DNA could be missed.",
  acquired: "These proportions describe selected patients who developed resistance. They cannot estimate risk across everyone starting treatment.",
  loss: "An undetectable plasma mutation can reflect shedding or a change in the mix of tumour cells. It cannot establish that every tumour site lost the mutation.",
  genotype: "The groups were small and selected after progression. The difference cannot establish that the activating mutation determines resistance.",
  dilution: "These were single measurements of diluted specimens. The analysis excluded panels without matched normal DNA. It cannot estimate sensitivity for recurrence in patients.",
  blank: "Panels without matched normal DNA produced false positives and were excluded from the main analysis. The blank controls cannot establish specificity in clinical follow-up.",
  donors: "Healthy donor controls do not reproduce the background DNA of patients after cancer treatment. A small control series can miss rare false positives.",
  treatment: "The tumour bank selected surgical specimens by tumour content and necrosis. Treatment exposure alone cannot establish benefit.",
  follow: "Follow-up varied widely. The share alive at last contact cannot be read as a survival probability at a common time.",
  platinum: "The window starts after platinum completion. A crude percentage in this selected surgical series cannot predict an individual response.",
  silencing: "The unadjusted comparison cannot establish equivalent survival or the same response to treatment. The main text does not specify the survival time origin.",
  amplification: "BRCA status and amplification were associated. This unadjusted analysis cannot isolate the prognostic contribution of amplification.",
  wild: "Restricting to BRCA wild-type cases reduces the available sample. Separate survival tests do not test whether the association differs by BRCA status.",
  surveillance: "The cohort required tissue and plasma availability. This count reflects standard surveillance over varying follow-up times.",
  baseline: "Some tumours shed too little DNA to detect even before treatment. A negative sample cannot exclude disease.",
  retest: "The authors selected patients who progressed despite negative narrow-panel samples. Repeated specimens from one patient are correlated.",
  before: "Sampling times varied and only patients who progressed contributed. The study cannot show whether acting on an earlier signal improves survival.",
  after: "Testing after known progression cannot establish sensitivity before recurrence. Only patients with an available sample contributed.",
  marker: "The groups were defined during treatment, after the survival clock started. Sample availability and treatment response can influence both detection and prognosis.",
  survival: "The study defined survival from first-line treatment to last follow-up. A marker measured later cannot establish whether changing therapy improves survival.",
};

type Route = { slice: string; population: Situation; intervention?: ResultBindingInput["intervention"] };
const aura: Route = { slice: "metastatic-nsclc", population: { cancer: "nsclc", driverAlteration: ["egfr-sensitizing"] }, intervention: ["osimertinib"] };
const assay: Route = { slice: "nsclc-early-local", population: { cancer: "nsclc" } };
const tcga: Route = { slice: "ovarian-maintenance", population: { cancer: "ovarian", clinicalStage: ["II", "III", "IV"], ovarianGrade: ["high-grade"] } };
const chemova: Route = { slice: "ovarian-recurrent", population: { cancer: "ovarian" } };
const serous: Route = { ...chemova, population: { cancer: "ovarian", ovarianGrade: ["high-grade"] } };

const readings: [string, Route, Endpoint, keyof typeof limits, string][] = [
  ["aura-baseline", aura, "ctdna-detection", "paired", "Before AZD9291, plasma testing detected T790M in 15 of 19 patients later studied at resistance."],
  ["aura-c797s", aura, "ctdna-detection", "acquired", "At progression, 6 of 15 patients initially positive for T790M had both C797S and T790M in plasma."],
  ["aura-retained", aura, "ctdna-detection", "acquired", "At progression, 5 of 15 patients initially positive for T790M retained detectable T790M without detectable C797S."],
  ["aura-loss", aura, "ctdna-detection", "loss", "Plasma T790M became undetectable at progression in 4 of 15 initially positive patients."],
  ["aura-negative", aura, "ctdna-detection", "loss", "Among patients initially negative for plasma T790M, 0 of 4 had detectable C797S or T790M at progression."],
  ["aura-genotype", aura, "ctdna-detection", "genotype", "Plasma C797S emerged in 6 of 9 patients with an exon 19 deletion and 0 of 6 with L858R."],
  ["enspyre-ten", assay, "ctdna-detection", "dilution", "Without molecular barcodes, Enspyre detected tumour DNA in 6 of 6 diluted specimens at 10 parts per million."],
  ["enspyre-five", assay, "ctdna-detection", "dilution", "Without molecular barcodes, Enspyre detected tumour DNA in 1 of 5 diluted specimens at 5 parts per million."],
  ["enspyre-blanks", assay, "ctdna-detection", "blank", "With and without molecular barcodes, Enspyre correctly classified 6 of 6 blank specimens as negative."],
  ["enspyre-donors", assay, "ctdna-detection", "donors", "Enspyre gave false positive results in 0 of 59 additional healthy donor samples."],
  ["tcga-taxane", tcga, "treatment-received", "treatment", "In the TCGA ovarian cohort, 94% received a taxane."],
  ["tcga-alive", tcga, "overall-survival", "follow", "At last follow-up, 45% of the TCGA ovarian cohort were alive."],
  ["tcga-progression", tcga, "clinical-progression", "platinum", "In the TCGA ovarian cohort, 31% progressed within 6 months after completing platinum therapy."],
  ["tcga-silenced", tcga, "overall-survival", "silencing", "Median overall survival was 41.5 months with BRCA1 silencing and 41.9 months with BRCA wild-type disease (log-rank P = 0.69)."],
  ["tcga-ccne", tcga, "overall-survival", "amplification", "The trend towards shorter survival with CCNE1 amplification was uncertain (log-rank P = 0.072)."],
  ["tcga-wild", tcga, "overall-survival", "wild", "Among BRCA wild-type cases, the log-rank test found no clear survival disadvantage with CCNE1 amplification (P = 0.24)."],
  ["chemova-progression", chemova, "clinical-progression", "surveillance", "Standard follow-up detected progression in 41 of 62 patients during or after first-line treatment."],
  ["chemova-baseline", chemova, "ctdna-detection", "baseline", "Before treatment, plasma testing detected tumour DNA in 51 of 55 patients."],
  ["chemova-broad", chemova, "ctdna-detection", "retest", "Larger panels detected tumour DNA in 11 of 14 selected postoperative specimens."],
  ["chemova-before", chemova, "ctdna-detection", "before", "Plasma testing detected tumour DNA before clinical progression in 12 of 22 patients sampled in that interval."],
  ["chemova-after", chemova, "ctdna-detection", "after", "Plasma testing detected tumour DNA in 18 of 18 patients sampled soon after progression."],
  ["chemova-ttp", serous, "clinical-progression", "marker", "Median time to progression was 1.02 years with detectable tumour DNA in the last on-treatment sample and 3.38 years without it."],
  ["chemova-ttp-hr", serous, "clinical-progression", "marker", "Detectable tumour DNA in the last on-treatment sample was associated with earlier progression (hazard ratio 5.63)."],
  ["chemova-os-hr", serous, "overall-survival", "survival", "Detectable tumour DNA in the last on-treatment sample was associated with shorter overall survival (hazard ratio 8.22)."],
];

const observed = (id: string) => ({ kind: "observation" as const, id });
const comparisons: Record<string, [string, string]> = {
  genotype: ["egfr-exon-19-deletion", "egfr-l858r"],
  marker: ["ctdna-detected", "ctdna-undetected"],
  survival: ["ctdna-detected", "ctdna-undetected"],
  silencing: ["brca1-silenced", "brca-wild-type"],
  amplification: ["ccne1-amplified", "no-ccne1-amplification"],
  wild: ["ccne1-amplified", "no-ccne1-amplification"],
};

const results = new Map<string, { groupBasis: string; population: string; subgroup?: { definition: string } }>();
for (const rows of Object.values(batch)) for (const row of rows) results.set(row.id, row);

for (const [key, route, endpoint, limitation, statement] of readings) {
  const result = "p125-" + key;
  const row = results.get(result);
  if (!row) throw new Error("Missing Pool 125 result " + result);
  const id = result + "-claim";
  const extra = additions[route.slice];
  const association = row.groupBasis === "measured-characteristic";
  const marker = route === serous;
  const pair = comparisons[limitation];
  if (association !== Boolean(pair)) throw new Error("Check measured groups for " + result);
  const contrast = {
    intervention: pair ? [observed(pair[0])] : route.intervention ?? [],
    comparator: pair ? [observed(pair[1])] : [],
    regimen: row.population,
  };
  const limit = limits[limitation];
  extra.bindings.push({ result, population: route.population, endpoint, comparatorKind: association ? "active" : "none", ...contrast });
  extra.claims.push({
    id, statement, situation: route.population, ...contrast,
    kind: association && endpoint !== "ctdna-detection" ? "prognosis" : "rate",
    outcome: { endpoint, ...(marker && { timeOrigin: "start-of-treatment" }) },
    evidence: [{
      result, direction: "supports",
      inference: association ? (marker || route === tcga ? "prognostic-association" : "observational-comparison")
        : row.groupBasis === "single-group" ? "single-arm" : "rate-description",
      applicability: row.subgroup ? { subgroup: row.subgroup.definition + ". " + limit } : {},
    }],
  });
  extra.defeaters.push({
    id: id + "-no-control", target: { claim: id }, basis: { result }, kind: "undercutting", status: "open",
    statement: "There was no control group for treatment effects. " + limit,
  });
}

// The original median already has a claim in the ovarian-recurrent slice.
additions["ovarian-recurrent"].defeaters.push({
  id: "p125-chemova-os-no-control", target: { claim: "report-serous-plasma-os" }, basis: { result: "serous-plasma-os" },
  kind: "undercutting", status: "open", statement: "There was no control group for treatment effects. " + limits.survival,
});

export function appendPool125(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
