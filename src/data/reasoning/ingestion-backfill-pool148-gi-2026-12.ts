import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool148-gi-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MET } from "./pancreatic-first/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing.
// PMC4208619  3fa68ce2de3c59b9eb9f2bf802ccf1345d9cedd25a4c56dba1d1a92dcb0e0c45
// PMC4631139  292dfe070b3eecebb15ecc31eccbcb40ff0718c817e3e9ffaf972fba22ac2703
// PMC6810605  3382ca48fc6aed0b808f1bbd1eef1466c800bc721bfd126df5150d8d558fbe13
// PMC12282661 c49251423396fb761928aed728872649b415ef7bf6cd887d66509c534e79410d

type Prior = { id?: string; kind: string; endpoint?: string; cohort?: string; estimate?: number; supersedes?: string };

// Upgrade the abstract estimates in place so existing bindings, claims and
// the later MPACT survival analysis still refer to the same observations.
export function supplementPool148(byPmid: Record<string, unknown[]>) {
  for (const [pmid, results] of Object.entries(batch)) {
    const rows = byPmid[pmid] as Prior[];
    for (const result of results) {
      if (result.id.startsWith("p148-")) {
        rows.push(result);
        continue;
      }
      const matches = rows.filter(r => r.id === result.id);
      const prior = matches[0];
      if (matches.length !== 1 || prior.kind !== result.kind || prior.endpoint !== result.endpoint
        || prior.cohort !== result.cohort || ("estimate" in result && prior.estimate !== result.estimate)) {
        throw new Error("Pool 148 cannot match original result " + result.id);
      }
      rows[rows.indexOf(prior)] = { ...prior, ...result };
    }
  }
}

const additions: Record<string, SliceAddition> = {
  "pancreatic-first": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p148-mpact-safety", trial: "mpact", containedIn: "panc-mpact", n: 823, description: "MPACT participants who received combination therapy or gemcitabine alone." },
    ],
  },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & {
  slice: string;
  population: Situation;
};
const designs = {
  mpact: { slice: "pancreatic-first", population: MET, intervention: ["gemcitabine-nab-paclitaxel"], comparator: ["gemcitabine"], comparatorKind: "active" },
} satisfies Record<string, Design>;

const limits = {
  rad: "The primary analysis used local scan readings. Delayed progression does not establish longer survival, and the trial allowed crossover after progression.",
  central: "The adjudicated central review used the same patients and scans as the local analysis. The two readings are correlated.",
  radOs: "Most placebo recipients crossed over to everolimus. This early survival interval allows benefit or harm, and the final analysis supersedes it.",
  subgroup: "The authors describe a pattern across subgroups. Separate estimates cannot establish equal benefit or identify who benefits more without a test of interaction.",
  response: "Tumour shrinkage was a secondary outcome. It does not establish how long a response lasts or whether people live longer.",
  mpact: "This initial analysis predates longer follow-up. Participants had a Karnofsky score of at least 70, which limits application to people in poorer health.",
  mpactPfs: "The study was open label, though independent readers were masked. This secondary scan outcome cannot predict an individual’s survival.",
  mpactSafety: "These observations cover treated patients. Exposure differed between groups, and a serious event need not have been caused by the drugs.",
  polo: "Only people with a germline BRCA mutation and no progression after at least 16 weeks of first-line platinum entered maintenance randomisation. The result cannot be applied at diagnosis.",
  poloLocal: "This sensitivity analysis uses the same patients as the blinded central review. The two estimates cannot be counted as independent trials.",
  poloOs: "At this interim analysis, the interval allowed benefit or harm. Some placebo recipients later received a PARP inhibitor. The final analysis replaces this estimate.",
  poloResponse: "Only patients with measurable disease contributed. Few responses occurred and the interval includes no difference in response odds.",
  poloSafety: "Safety follow-up covered those who received a trial agent. Olaparib exposure lasted longer, giving more time for events to occur.",
  emerald: "The interim overall survival test did not meet its threshold. The authors withheld the estimates to maintain masking. Delayed progression alone cannot establish longer life.",
  durva: "This secondary comparison shares the placebo group with the primary analysis. The hazard ratio interval allows benefit or harm and cannot isolate the contribution of bevacizumab.",
  modified: "Modified RECIST assessed the same participants using different imaging criteria. This secondary analysis cannot independently confirm the primary result.",
  ttp: "Deaths before documented progression were censored. This secondary comparison had no formal significance test and cannot establish longer survival.",
  emeraldSafety: "Safety groups followed treatment received. Some patients assigned to the combination never received bevacizumab and contributed to a different safety group. Exposure also differed.",
};

const pfs = "progression-free-survival";
const os = "overall-survival";
const ae = "adverse-event";

// Existing IDs already have a typed binding and claim in the owning slice.
const priorLimits: [string, keyof typeof designs, keyof typeof limits][] = [
  ["panc-mpact-os-primary-hr", "mpact", "mpact"],
  ["panc-mpact-os-primary-median", "mpact", "mpact"],
];
for (const [result, route, limit] of priorLimits) {
  additions[designs[route].slice].defeaters.push({
    id: "p148-" + result + "-limit", target: { result }, basis: { result },
    kind: "undercutting", status: "residual", statement: limits[limit],
  });
}

const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["mpact-pfs", "mpact", pfs, "mpactPfs", "Independent review found a hazard ratio for progression or death of 0.69 with nab-paclitaxel plus gemcitabine versus gemcitabine."],
  ["mpact-pfs-median", "mpact", pfs, "mpactPfs", "Median progression-free survival by independent review was 5.5 months with nab-paclitaxel plus gemcitabine and 3.7 months with gemcitabine."],
  ["mpact-response", "mpact", "objective-response", "response", "The ratio of response rates by independent review was 3.19 for nab-paclitaxel plus gemcitabine versus gemcitabine."],
  ["mpact-subgroups", "mpact", os, "subgroup", "The authors reported that survival favoured the combination in most prespecified subgroups."],
  ["mpact-serious", "mpact", ae, "mpactSafety", "Serious adverse events occurred in 50% receiving nab-paclitaxel plus gemcitabine and 43% receiving gemcitabine."],
];

const results = new Map(Object.values(batch).flat().map(r => [r.id, r] as const));
for (const [key, route, endpoint, limitation, statement] of readings) {
  const result = "p148-" + key;
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 148 result " + result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  const id = result + "-claim";
  const limit = limits[limitation];
  const safety = r.endpointType === "safety";
  const rate = r.kind === "observed-proportion";
  const applicability: Record<string, string> = {};
  if ("analysis" in r && r.analysis === "interim") {
    applicability.immature = limit;
    applicability.superseded = limit;
  }
  if ("confidenceInterval" in r && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, statement, situation: population, ...contrast,
    outcome: { endpoint, timeOrigin: "timeOrigin" in r ? "randomization" : undefined },
    kind: safety ? "safety" : rate ? "rate" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: safety ? "observational-comparison" : rate ? "rate-description"
        : r.kind === "effect-modification-claim" ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

export function appendPool148(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
