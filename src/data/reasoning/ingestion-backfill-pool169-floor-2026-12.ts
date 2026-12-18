import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool169-floor-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import type { IngestionPool } from "./ingestion-pool";
import { arms as ocular } from "./uveal-melanoma/bindings";

// NCBI PMC efetch JATS, SHA-256 before parsing.
// PMC10305087 5766ceb24907cfd11f7f56743d661cbcdfdbcbe39d1c4282b40c550c9af0cc24
// PMC8215888  1dbc943c26707d2a5237e886d73a6a94c8db40d3b280ccf2135e45a41cc0f42f
// PMC11200328 2e908547f7a36cd337dd6837420326a96118ca120c06eb35a5c6bc31aa015630
// PMC11188986 d2a1b662467474d3b5680c26fa0071b13ccb0969d68bdf544a22664a6de0212a
// NCT03070392 defines both survival clocks from randomisation in its outcome measures.

type Trial = Pick<ResultBindingInput, "population" | "intervention" | "comparator" | "comparatorKind"> & {
  slice: string;
  situation: Situation;
};
const trials: Record<keyof typeof batch, Trial> = {
  "37870955": { slice: "uveal-melanoma", ...ocular.teb, situation: ocular.teb.population },
};

const ocularSurvival = "This was a descriptive update after the primary analysis. Some control patients switched to tebentafusp. The comparison follows original assignment.";
const ocularProgression = "This exploratory update did not adjust intervals for multiple comparisons. Some patients continued treatment after progression on imaging.";

const readings: Record<string, [Endpoint, string, string]> = {
  "p169-teb-os-3y": ["overall-survival",
    "Estimated survival at 3 years was 27% with tebentafusp and 18% with investigator’s choice of therapy.", ocularSurvival],
  "p169-teb-os-crossover": ["overall-survival",
    "When follow-up for control patients ended at crossover to tebentafusp, the hazard ratio for death was 0.70 (95% CI 0.54 to 0.90) with tebentafusp versus control.",
    "Crossover occurred after randomisation. Patients able to switch may differ in prognosis from those who remained on control treatment."],
  "p169-teb-os-tmb": ["overall-survival",
    "Among patients with available biopsies, survival favoured tebentafusp over control with both high and low tumour mutational burden.",
    "This exploratory analysis required a biopsy. The report gives no interaction test here to establish whether tumour mutational burden changes the treatment effect."],
  "p169-teb-pfs-median": ["progression-free-survival",
    "At extended follow-up, median progression-free survival was 3.4 months with tebentafusp and 2.9 months with investigator’s choice of therapy.", ocularProgression],
  "p169-teb-pfs-hr": ["progression-free-survival",
    "The hazard ratio for progression or death with tebentafusp versus investigator’s choice was 0.76 (95% CI 0.60 to 0.97) at extended follow-up.", ocularProgression],
  "p169-teb-orr": ["objective-response",
    "At extended follow-up, 11% of patients assigned tebentafusp and 5% assigned investigator’s choice had an objective response.",
    "The planned response comparison did not meet its significance criterion. These updated proportions are exploratory."],
};

export function appendPool169(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const pmid = (Object.keys(trials) as (keyof typeof batch)[]).find(key => trials[key].slice === name);
  if (!pmid) return;
  const { population, situation, intervention, comparator, comparatorKind } = trials[pmid];
  const extra: SliceAddition = { cohorts: [], bindings: [], claims: [], defeaters: [] };
  if (pmid === "37870955") extra.cohorts.push({
    id: "p169-teb-biopsy", trial: "imcgp100-202", containedIn: "um-202",
    description: "Participants with available biopsies in the exploratory tumour mutational burden analysis.",
  });
  if (pmid === "37870955") extra.cohorts.push({
    id: "p173-um-progressed", trial: "imcgp100-202", containedIn: "um-202",
    description: "Participants with progressive disease as their best response by day 100 after randomisation.",
  });
  for (const row of batch[pmid]) {
    // The day-100 landmark selects progressors after randomisation. It cannot
    // answer the first-line question or use the trial's randomisation clock.
    if (row.id === "p169-um-landmark") continue;
    const result = row.id;
    const [endpoint, statement, limit] = readings[result];
    const id = result + "-claim";
    const safety = row.endpointType === "safety";
    const rate = row.kind === "observed-proportion" || row.kind === "reported-percentage";
    const applicability: Record<string, string> = {};
    if ("analysis" in row && (row.analysis === "exploratory" || row.analysis === "post-hoc")) applicability.analysis = limit;
    if ("maturity" in row && (row.maturity as { final?: boolean } | undefined)?.final === false) applicability.immature = limit;
    extra.bindings.push({ result, population, intervention, comparator, comparatorKind, endpoint });
    extra.claims.push({
      id, statement, situation, intervention, comparator, kind: safety ? "safety" : rate ? "rate" : "effect",
      outcome: { endpoint, timeOrigin: "timeOrigin" in row ? "randomization" : undefined },
      evidence: [{
        result, direction: "supports", applicability,
        inference: rate ? "rate-description" : "randomized-comparison",
      }],
    });
    extra.defeaters.push({
      id: id + "-limit", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "residual", statement: limit,
    });
  }
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

export const pool169: IngestionPool = { results: batch, append: appendPool169 };
