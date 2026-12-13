import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool180-floor-2026-12.json";
import { arms } from "./all-treatment/bindings";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { comparisons } from "./metastatic-colorectal/bindings";
import { PSMA_BEFORE_TAXANE } from "./metastatic-prostate/situations";
import { FIRST_LINE } from "./rcc-treatment/situations";

// SHA-256 of NCBI PMC efetch JATS before parsing.
// PMC12522107 8473bab8cc5fe9e0e042e47bd8d7fcc477e199cba44dfd30fda32c5cafa7b327
// PMC12121614 f3b0ac2e0e41d264e0943a29e98b8e5edd9c64e09babca6ba97426c26ce91f63
// PMC9533375 ce45de23841967c2afe96a36eb9c90051ee9601ae09e85cb7146f016ee5dfab9
// PMC5881572 68f088a3476f4997b162888c69d653791118de745a6c53e24e893b34a3cc86f0

type Prior = {
  id?: string; kind: string; endpoint?: string; estimate?: number; supersedes?: string;
  source: { text: string }; groups?: { median?: number; percent?: number; numerator?: number }[];
};

// These anonymous rows already hold the estimates. Preserve their position and
// endpoint definitions while adding the JATS text, clock, cohort and citation ID.
const anonymous: Record<string, string> = {
  "p180-psma-median": "At third data cut-off after 334 rPFS events",
  "p180-psma-psa": "the proportion of patients with confirmed prostate-specific antigen",
  "p180-kn-os-36": "The estimated 36-month overall survival rates",
  "p180-kn-pfs-36": "The estimated 36-month progression-free survival",
  "p180-kn-response": "The proportion of patients with an objective response",
  "p180-kn-serious": "Serious adverse events attributed to study treatment",
};

export function supplementPool180(byPmid: Record<string, unknown[]>) {
  for (const [pmid, results] of Object.entries(batch)) {
    const rows = byPmid[pmid] as Prior[];
    for (const result of results) {
      const prefix = anonymous[result.id];
      if (!prefix && result.id.startsWith("p180-")) {
        rows.push(result);
        continue;
      }
      const next: Prior = result;
      const matches = rows.filter(r => prefix ? !r.id && r.source.text.startsWith(prefix) : r.id === result.id);
      const old = matches[0];
      if (matches.length !== 1 || old.kind !== next.kind || old.endpoint !== next.endpoint ||
          old.estimate !== next.estimate || old.supersedes !== next.supersedes ||
          old.groups?.length !== next.groups?.length || old.groups?.some((g, i) =>
            g.median !== next.groups?.[i].median || g.percent !== next.groups?.[i].percent ||
            (g.numerator !== undefined && g.numerator !== next.groups?.[i].numerator))) {
        throw new Error("Check original result for " + result.id);
      }
      rows[rows.indexOf(old)] = { ...old, ...result };
    }
  }

  // Both reports explicitly start these clocks at randomisation. Do not apply
  // that clock to duration of response or to follow-up after treatment starts.
  for (const [pmid, cohort, endpoints] of [
    ["39293462", "psmafore-itt", ["Radiographic progression-free survival", "Overall survival"]],
    ["35427471", "mcrc-kn", ["Overall survival", "Progression-free survival", "Progression-free survival on next-line therapy"]],
  ] as const) {
    byPmid[pmid] = (byPmid[pmid] as Prior[]).map(row =>
      !row.id && endpoints.some(endpoint => row.endpoint === endpoint)
        ? { ...row, cohort, timeOrigin: "randomization" } : row);
  }
}

type Design = Pick<ResultBindingInput, "intervention" | "comparator"> & { slice: string; population: Situation };
const designs: Record<keyof typeof batch, Design> = {
  "40998092": { slice: "rcc-treatment", population: FIRST_LINE, intervention: ["nivolumab", "cabozantinib"], comparator: ["sunitinib"] },
  "39293462": { slice: "metastatic-prostate", population: PSMA_BEFORE_TAXANE, intervention: ["pluvicto"], comparator: ["abiraterone", "enzalutamide"] },
  "35427471": { slice: "metastatic-colorectal", ...comparisons.kn },
  "28249141": { slice: "all-treatment", ...arms.tower },
};

const os = "overall-survival", pfs = "progression-free-survival", rpfs = "radiographic-progression-free-survival";
const ae = "adverse-event", stop = "treatment-discontinuation";
const renal = "This final update was exploratory. The original analysis tested the primary endpoint, and the update follows the same people.";
const psmaSafety = "Only treated patients contributed. Exposure differed between groups, and the trial was open label.";
const landmark = "The investigators chose this time point after the trial began. The estimate describes survival at that point only.";
const towerSafety = "Fewer patients assigned chemotherapy started treatment. Treatment duration also differed, so the percentages and rates per time on treatment answer different questions.";

const readings: Record<string, [Endpoint, statement: string, limitation: string]> = {
  "p180-renal-pfs": [pfs,
    "At final follow-up, the hazard ratio for progression or death was 0.58 (95% CI 0.49 to 0.70) with nivolumab plus cabozantinib versus sunitinib.", renal],
  "p180-renal-pfs-median": [pfs,
    "At final follow-up, median progression-free survival was 16.4 months with nivolumab plus cabozantinib and 8.3 months with sunitinib.", renal],
  "p180-renal-os-median": [os,
    "At final follow-up, median overall survival was 46.5 months with nivolumab plus cabozantinib and 35.5 months with sunitinib.",
    "This exploratory update includes the effects of treatment received after progression."],
  "p180-renal-response": ["objective-response",
    "At final follow-up, central review confirmed a response in 55.7% with nivolumab plus cabozantinib and 27.4% with sunitinib.",
    "This exploratory update describes tumour shrinkage. It cannot tell a patient how long a response will last."],
  "p180-renal-sites": [pfs,
    "The authors reported longer progression-free survival with nivolumab plus cabozantinib than with sunitinib in groups with liver, bone or lung metastases.",
    "These exploratory groups can overlap. The report gives no formal test here of whether the effect varies by site."],
  "p180-renal-stop": [stop,
    "Treatment-related adverse events led 90 of 320 patients receiving nivolumab plus cabozantinib and 35 of 320 receiving sunitinib to stop a study drug.",
    "The exploratory safety analysis counted stopping either drug in the combination. Some patients continued the other drug."],
  "p180-psma-median": [rpfs,
    "At the updated analysis, median time to radiographic progression or death was 11.60 months with lutetium therapy and 5.59 months after switching hormone therapy.",
    "The update followed the same participants after the primary test. Patients could switch to lutetium therapy after progression."],
  "p180-psma-subgroups": [rpfs,
    "The updated hazard ratios for radiographic progression or death favoured lutetium therapy over a hormone therapy switch in all prespecified subgroups.",
    "A common direction of effect cannot establish equal benefit. The report gives no subgroup interaction test here."],
  "p180-psma-psa": ["psa-response",
    "PSA fell by at least 50% in 51% assigned lutetium therapy and 17% assigned a change of hormone therapy.",
    "A confirmed PSA fall is a laboratory outcome. It cannot establish relief of symptoms or longer life."],
  "p180-psma-related": [ae,
    "Investigators attributed severe adverse events to treatment in 27 of 227 patients receiving lutetium therapy and 29 of 232 switching hormone therapy.", psmaSafety],
  "p180-psma-platelets": [ae,
    "Low platelet counts occurred in 17 of 227 patients receiving lutetium therapy and 7 of 232 switching hormone therapy.", psmaSafety],
  "p180-kn-os-36": [os,
    "At 36 months, estimated overall survival was 61.4% with pembrolizumab and 50.3% with chemotherapy.",
    "This post hoc estimate cannot establish superiority. The planned survival test missed its threshold and many patients switched treatments."],
  "p180-kn-pfs-36": [pfs,
    "At 36 months, an estimated 42.3% assigned pembrolizumab and 11.1% assigned chemotherapy were alive without progression.", landmark],
  "p180-kn-subgroups": [os,
    "The authors described the overall survival comparison of pembrolizumab with chemotherapy as generally consistent across most prespecified subgroups.",
    "The trial lacked power to compare subgroups. The overall survival test missed its prespecified threshold."],
  "p180-kn-response": ["objective-response",
    "Central review found an objective response in 69 of 153 patients assigned pembrolizumab and 51 of 154 assigned chemotherapy.",
    "The testing plan required both primary endpoints to meet their thresholds before formal testing of response. Overall survival missed its threshold."],
  "p180-kn-serious": [ae,
    "Investigators attributed serious adverse events to treatment in 25 of 153 patients receiving pembrolizumab and 41 of 143 receiving chemotherapy.",
    "Only treated patients contributed. Pembrolizumab exposure lasted longer, which gave more time for an event to occur."],
  "p180-kn-fatal": [ae,
    "Fatal adverse events of any cause occurred in 6 of 153 patients receiving pembrolizumab and 7 of 143 receiving chemotherapy.",
    "These counts include deaths regardless of cause. They cannot establish how many deaths treatment caused."],
  "p180-tower-os-6": [os,
    "Estimated survival at 6 months was 54% with blinatumomab and 39% with chemotherapy.",
    "The trial stopped early for benefit. The survival curves came together again later in follow-up."],
  "p180-tower-subgroups": [os,
    "The investigators described the survival benefit of blinatumomab over chemotherapy as generally consistent across key subgroups.",
    "The report does not give a test of interaction here. The subgroup pattern cannot establish equal benefit."],
  "p180-tower-efs": ["event-free-survival",
    "The hazard ratio for relapse after remission or death was 0.55 (95% CI 0.43 to 0.71) with blinatumomab versus chemotherapy.",
    "This secondary endpoint combines relapse after remission with death. It cannot separate the effects on those events."],
  "p180-tower-remission": ["complete-response",
    "Within 12 weeks, 44% assigned blinatumomab and 25% assigned chemotherapy achieved complete remission with full, partial or incomplete blood count recovery.",
    "This definition allowed incomplete blood count recovery. The rate alone gives no information about how long remission lasted."],
  "p180-tower-serious": [ae,
    "Serious adverse events occurred in 62% receiving blinatumomab and 45% receiving chemotherapy.",
    "The direction reversed when the investigators counted events per time on treatment. " + towerSafety],
  "p180-tower-stop": [stop,
    "Adverse events led 12% receiving blinatumomab and 8% receiving chemotherapy to stop treatment.", towerSafety],
};

type Line = NonNullable<ClaimInput["evidence"]>[number];

export function appendPool180(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const pmid = (Object.keys(designs) as (keyof typeof batch)[]).find(id => designs[id].slice === name);
  if (!pmid) return;
  const { population, intervention, comparator } = designs[pmid];
  const claims = [...slice.claims] as ClaimInput[];
  const bindings: ResultBindingInput[] = [];
  const defeaters: SliceAddition["defeaters"] = [];

  for (const row of batch[pmid]) {
    const result = row.id;
    // Existing identified results retain the owning slice's binding and claim.
    if (!result.startsWith("p180-")) continue;
    const [endpoint, statement, limit] = readings[result];
    const safety = row.endpointType === "safety";
    const rate = row.kind === "observed-proportion" || row.kind === "reported-percentage";
    const applicability: Record<string, string> = {};
    if ("analysis" in row && (row.analysis === "exploratory" || row.analysis === "post-hoc")) applicability.analysis = limit;
    const line: Line = {
      result, direction: "supports", applicability, inference: rate ? "rate-description" : "randomized-comparison",
    };
    bindings.push({ result, population, intervention, comparator, endpoint, comparatorKind: "active" });

    // Keep the original claim IDs and the earlier figures. The final CheckMate
    // estimates replace the corresponding extended follow-up in the same people.
    const earlier = "supersedes" in row ? row.supersedes : undefined;
    const id = (earlier ?? result) + "-claim";
    if (earlier) {
      const index = claims.findIndex(c => c.id === id);
      const claim = claims[index];
      const prior = claim?.evidence?.[0];
      if (!prior || prior.result !== earlier) throw new Error("Check earlier claim for " + result);
      const note = "The final analysis updates the same patients. These estimates are not independent.";
      claims[index] = {
        ...claim, statement: statement + " At the earlier analysis, " + claim.statement[0].toLowerCase() + claim.statement.slice(1),
        evidence: [line, { ...prior, applicability: { ...prior.applicability, superseded: note }, overlapNote: note }],
      };
    } else {
      claims.push({
        id, statement, situation: population, intervention, comparator, kind: safety ? "safety" : rate ? "rate" : "effect",
        outcome: { endpoint, timeOrigin: "timeOrigin" in row ? "randomization" : undefined }, evidence: [line],
      });
    }
    defeaters.push({
      id: result + "-limit", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "residual", statement: limit,
    });
  }

  // The primary test belongs to the first cut. Keep the updated HR first and
  // cite both analyses without assigning that p-value to the later estimate.
  if (pmid === "39293462") {
    const index = claims.findIndex(c => c.id === "mprost-psmafore-rpfs");
    const claim = claims[index];
    const note = "The primary analysis preceded the updated estimate in the same trial participants.";
    claims[index] = {
      ...claim, evidence: [...claim.evidence!, {
        result: "psmafore-rpfs-primary", direction: "supports", inference: "randomized-comparison",
        applicability: { superseded: note }, overlapNote: note,
      }],
    };
  }

  Object.assign(slice, { claims, bindings: [...slice.bindings, ...bindings], defeaters: [...slice.defeaters, ...defeaters] });
}
