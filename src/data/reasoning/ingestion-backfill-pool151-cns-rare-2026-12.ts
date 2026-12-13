import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool151-cns-rare-2026-12.json";
import { arms as glioma } from "./idh-mutant-glioma/bindings";
import { canWait, SUBTYPES } from "./idh-mutant-glioma/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as net } from "./neuroendocrine-treatment/bindings";
import { radiant3 } from "./neuroendocrine-treatment/situations";

// NCBI PMC efetch JATS author manuscripts, SHA-256 before parsing.
// PMC4208619 3fa68ce2de3c59b9eb9f2bf802ccf1345d9cedd25a4c56dba1d1a92dcb0e0c45
// PMC4201043 f327343073a756fb53a79ac8f8ad7e75802cdcaca9ad1345760462066d5ab154
// PMC11445763 a589b49d5f6dd7dae316d909e5b91d9e944c37f67eee954c42d0ac1bb0602dab

type Original = { id?: string; kind: string; endpoint?: string; cohort?: string; estimate?: number; supersedes?: string };

// Enrich the original estimates in place so that existing claims, bindings and
// later INDIGO analyses still point at a single copy of each comparison.
export function supplementPool151(byPmid: Record<string, unknown[]>) {
  for (const [pmid, records] of Object.entries(batch)) {
    const rows = byPmid[pmid] as Original[];
    for (const row of records) {
      if (row.id.startsWith("p151-")) {
        rows.push(row);
        continue;
      }
      const matches = rows.filter(r => r.id === row.id && r.kind === row.kind &&
        r.endpoint === row.endpoint && r.cohort === row.cohort && r.estimate === ("estimate" in row ? row.estimate : undefined));
      if (matches.length !== 1) throw new Error("Check original Pool 151 result " + row.id);
      rows[rows.indexOf(matches[0])] = { ...matches[0], ...row };
    }
  }
  const followUp = byPmid["27621394"] as Original[];
  const final = followUp.find(r => r.id === "net-radiant3-os");
  if (!final || final.cohort !== "net-radiant3" || final.supersedes) throw new Error("Check RADIANT-3 survival follow-up");
  followUp[followUp.indexOf(final)] = { ...final, supersedes: "p151-rad-os" };
}

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const rad = addition([]);
const ind = addition([
  { id: "p151-ind-safety", trial: "indigo", n: 330, containedIn: "idhg-indigo-itt", description: "INDIGO safety analysis after at least one dose, with 167 on vorasidenib and 163 on placebo." },
]);
const additions: Record<string, SliceAddition> = {
  "neuroendocrine-treatment": rad, "idh-mutant-glioma": ind,
};

const limits = {
  local: "Investigators assessed progression on scheduled scans. A delay in progression cannot establish longer overall survival.",
  central: "The central committee adjudicated disagreements on the same scans. Its estimate cannot count as an independent trial.",
  subset: "The authors described a consistent direction. They did not report an interaction P value here, so the size of benefit may still vary.",
  response: "All confirmed responses were partial. The test of the full response distribution cannot be applied to the response percentages alone.",
  crossover: "Median survival had not been reached. Most placebo recipients switched to everolimus, complicating the survival comparison. The final analysis replaces this early estimate.",
  exposure: "Safety required treatment and follow-up. Exposure was longer with everolimus. The table lists selected events judged related to treatment.",
  death: "Patients could start or continue bevacizumab after progression. The survival interval allows both benefit and harm.",
  threshold: "Progression-free survival missed its prespecified significance threshold. The treatment effect varied over time, so a single hazard ratio cannot describe every period.",
  adjusted: "Adjustment used the same patients as the primary analysis. The adjusted estimate cannot replace the prespecified test.",
  concurrent: "These events occurred during chemoradiotherapy. Both groups received temozolomide and radiation, so the rates cannot isolate the cause of an individual event.",
  maintenance: "Only people with safety data during maintenance contributed. Different numbers reached this phase in each arm.",
  scans: "The trial pooled two tumour types after surgery alone. No deaths had occurred at this analysis, so the scan results cannot establish longer survival.",
  review: "Investigators read the same patients’ scans as the independent reviewers. This was a supporting analysis.",
  counts: "These counts describe events by the data cutoff. They do not account for censoring or estimate a fixed-time risk.",
  codeletion: "The investigators planned no formal subgroup testing. Few events occurred in some groups. The results cannot establish equal benefit by codeletion status.",
  next: "The next treatment could include a switch from placebo to vorasidenib. This outcome cannot tell us how long people avoided radiation specifically.",
  version: "The author manuscript reports treatment-emergent events. The published abstract gives different rates for severe events. The reason remains unclear.",
  safety: "The safety population excluded anyone who never started treatment. Interruptions, dose reductions and discontinuations can affect the same person.",
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  extra: SliceAddition;
  population: Situation | Situation[];
};
const designs = {
  rad: { extra: rad, population: radiant3, ...net.everolimus },
  ind: { extra: ind, population: SUBTYPES.map(t => canWait(t.cancer)), ...glioma.indigo },
} satisfies Record<string, Design>;

const pfs = "progression-free-survival";
const os = "overall-survival";
const ae = "adverse-event";
const next = "treatment-received";
const readings: Record<string, [Endpoint, keyof typeof limits, string]> = {
  "p151-rad-pfs-18m": [pfs, "local", "At 18 months, 34% on everolimus and 9% on placebo were estimated to be alive without progression."],
  "p151-rad-central": [pfs, "central", "Central review found a hazard ratio for progression or death of 0.34 with everolimus versus placebo."],
  "p151-rad-central-median": [pfs, "central", "Central review estimated median progression-free survival at 11.4 months with everolimus and 5.4 months with placebo."],
  "p151-rad-sub": [pfs, "subset", "The authors reported a progression-free survival benefit with everolimus both with and without previous chemotherapy."],
  "p151-rad-response": ["objective-response", "response", "Investigators confirmed partial responses in 5% on everolimus and 2% on placebo."],
  "p151-rad-os": [os, "crossover", "Neither the early nor the final analysis established longer overall survival with everolimus."],
  "p151-rad-anaemia": [ae, "exposure", "Grade 3 or 4 anaemia attributed to treatment occurred in 12 of 204 on everolimus and 0 of 203 on placebo."],
  "p151-rad-glucose": [ae, "exposure", "Grade 3 or 4 high blood sugar attributed to treatment occurred in 11 of 204 on everolimus and 4 of 203 on placebo."],
  "p151-rad-platelets": [ae, "exposure", "Grade 3 or 4 low platelet counts attributed to treatment occurred in 8 of 204 on everolimus and 0 of 203 on placebo."],
  "p151-rt-os-median": [os, "death", "Median overall survival was 15.7 months with bevacizumab and 16.1 months with placebo alongside chemoradiation."],
  "p151-rt-pfs-median": [pfs, "threshold", "Median progression-free survival was 10.7 months with bevacizumab and 7.3 months with placebo alongside chemoradiation."],
  "p151-rt-os-adjusted": [os, "death", "After adjustment for tumour markers and prognostic class, the hazard ratio for death with bevacizumab versus placebo was 1.12."],
  "p151-rt-pfs-adjusted": [pfs, "adjusted", "After adjustment for tumour markers and prognostic class, the hazard ratio for progression or death with bevacizumab versus placebo was 0.80."],
  "p151-rt-sub": [os, "subset", "The authors described similar survival effects of bevacizumab across clinical prognostic classes."],
  "p151-rt-neut": [ae, "concurrent", "During chemoradiation, serious neutropenia occurred in 7.3% with bevacizumab and 3.7% with placebo."],
  "p151-rt-thromb": [ae, "concurrent", "During chemoradiation, serious thrombocytopenia occurred in 10.2% with bevacizumab and 7.7% with placebo."],
  "p151-rt-htn": [ae, "maintenance", "During maintenance, serious high blood pressure occurred in 4.2% with bevacizumab and 0.9% with placebo."],
  "p151-rt-clots": [ae, "maintenance", "During maintenance, serious thromboembolic disease occurred in 7.7% with bevacizumab and 4.7% with placebo."],
  "p151-rt-fatigue": [ae, "maintenance", "During maintenance, serious fatigue occurred in 13.1% with bevacizumab and 9.0% with placebo."],
  "p151-ind-investigator": [pfs, "review", "On investigator review in INDIGO, the hazard ratio for progression or death was 0.35 with vorasidenib versus placebo."],
  "p151-ind-events": ["clinical-progression", "counts", "Independent reviewers found progression in 47 of 168 assigned vorasidenib and 88 of 163 assigned placebo."],
  "p151-ind-sub": [pfs, "codeletion", "The authors reported that progression-free survival favoured vorasidenib both with and without codeletion."],
  "p151-ind-ttni-median": [next, "next", "Median time to the next intervention was 17.8 months with placebo and had not been reached with vorasidenib."],
  "p151-ind-ttni-18": [next, "next", "At 18 months, the estimated chance of remaining free of a next intervention was 85.6% with vorasidenib and 47.4% with placebo."],
  "p151-ind-ttni-24": [next, "next", "At 24 months, the estimated chance of remaining free of a next intervention was 83.4% with vorasidenib and 27.0% with placebo."],
  "p151-ind-grade": [ae, "version", "The INDIGO author manuscript reports grade 3 or higher treatment-emergent adverse events in 16.2% with vorasidenib and 5.5% with placebo. The published abstract gives different rates."],
  "p151-ind-stop": ["treatment-discontinuation", "safety", "Adverse events led to stopping treatment in 3.6% on vorasidenib and 1.2% on placebo."],
  "p151-ind-reduce": [ae, "safety", "Adverse events led to dose reductions in 10.8% on vorasidenib and 3.1% on placebo."],
  "p151-ind-interrupt": [ae, "safety", "Adverse events led to treatment interruptions in 29.9% on vorasidenib and 22.7% on placebo."],
};

const existing: Partial<Record<string, keyof typeof limits>> = {
  "net-radiant3-pfs": "local", "net-radiant3-median": "local",
  "gbm-rtog-os": "death", "gbm-rtog-pfs": "threshold",
  "idhg-indigo-pfs-hr": "scans", "idhg-indigo-pfs-median": "scans", "idhg-indigo-ttni-hr": "next",
};

function wire(design: Design, rows: readonly { id: string; kind: string; endpointType: string; timeOrigin?: string }[]) {
  const { extra, population, comparatorKind, ...contrast } = design;
  for (const { id: result, kind, endpointType, timeOrigin } of rows) {
    const prior = existing[result];
    if (!prior && !readings[result]) throw new Error("Missing Pool 151 reading " + result);
    const limit = limits[prior ?? readings[result][1]];
    extra.defeaters.push({
      id: "p151-limit-" + result, target: { result }, basis: { result },
      kind: "undercutting", status: "residual", statement: limit,
    });
    if (prior) continue;
    const [endpoint, , statement] = readings[result];
    extra.bindings.push({ result, endpoint, population, comparatorKind, ...contrast });
    const safety = endpointType === "safety";
    const rate = kind === "observed-proportion" || kind === "reported-percentage";
    const early = result === "p151-rad-os";
    // INDIGO pooled both histologies. Follow the existing slice's two claims
    // per estimate and keep the pooled population on the single binding.
    for (const situation of Array.isArray(population) ? population : [population]) {
      const applicability: Record<string, string> = {};
      if (Array.isArray(population)) applicability.cancer = "INDIGO pooled astrocytoma and oligodendroglioma. This estimate includes both.";
      if (result === "p151-rt-os-adjusted") applicability.imprecise = limits.death;
      if (early) {
        applicability.imprecise = "The early interval includes both benefit and harm.";
        applicability.immature = limit;
        applicability.superseded = limit;
      }
      const evidence: NonNullable<ClaimInput["evidence"]> = [{
        result, direction: "supports", inference: rate ? "rate-description" : "randomized-comparison", applicability,
      }];
      if (early) evidence.push({
        result: "net-radiant3-os", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The final survival interval still includes no effect." },
        overlapNote: "These are successive survival analyses of the same randomised participants.",
      });
      extra.claims.push({
        id: result + (Array.isArray(population) ? "-" + situation.cancer : "") + "-claim",
        kind: safety ? "safety" : rate ? "rate" : "effect", situation, ...contrast,
        outcome: { endpoint, timeOrigin: timeOrigin === "randomization" ? timeOrigin : undefined },
        statement, evidence,
      });
    }
  }
}

wire(designs.rad, batch["21306238"]);
wire(designs.ind, batch["37272516"]);

export function appendPool151(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
