import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool142-floor-2026-12.json";
import { arms as gyn } from "./gynae-endometrial-cervical/evidence";
import { deficient, firstYear, proficient } from "./gynae-endometrial-cervical/situations";
import { arms as liver } from "./hcc-treatment/bindings";
import { taceEligible } from "./hcc-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { brca } from "./metastatic-tnbc/situations";

// SHA-256 of NCBI PMC author manuscripts (efetch JATS).
// PMC10649377 f1e94c8aaf0c2c825c100581768d20c48d17c8ad924e0b8ab3c8909209911eed
// PMC10045721 2912f0dae898f20207ce08f171faebce173e8c95254281f1db44bae554938b82
// PMC12282661 c49251423396fb761928aed728872649b415ef7bf6cd887d66509c534e79410d
// PMC10351614 1ccbc3802bca11bc1ccfaa6287a19de2b7efe833ae54d40f36d0a0d7a2aad3ac

const limits = {
  survival: "The final comparison did not establish longer overall survival. Later treatments differed between groups. The estimates at each time point follow the same patients.",
  receptors: "These prespecified exploratory analyses had wide intervals that included no difference. Separate estimates cannot establish whether receptor status changes the effect on survival.",
  later: "Patients received further treatment after study therapy. Their health and access to treatment could affect both the choice of drug and survival.",
  exposure: "The safety analysis excluded patients who never started treatment. Exposure was longer with talazoparib, giving more time for adverse events to occur.",
  early: "This interim analysis counted progression or death. Overall survival was still immature, and later follow-up is available.",
  immature: "Fewer deaths had occurred than planned for the final analysis. These early results cannot establish the effect on overall survival.",
  depth: "Response depth at this analysis cannot establish how long responses lasted or whether patients lived longer.",
  age: "This prespecified subgroup had fewer events than the full trial. The estimate alone cannot show that age changes the benefit of adding daratumumab.",
  maSafety: "These are events during treatment among patients who started therapy. Exposure differed between groups, and individual events may have other causes.",
  embolisation: "The trial used central imaging review. The interim overall survival comparison did not meet its significance threshold, and the authors withheld the estimates to preserve masking.",
  control: "The secondary comparison without bevacizumab did not establish a progression-free survival benefit. The two experimental comparisons share a control group.",
  events: "These counts ignore censoring and differences in follow-up. They cannot estimate risk at a fixed time. Both comparisons include the same placebo group.",
  burden: "Small subgroups had wide intervals or too few events for an estimate. The authors’ assessment of consistency cannot establish equal benefit.",
  asTreated: "Safety groups follow treatment received. Some participants assigned the combination received durvalumab without bevacizumab. Exposure varied, and both comparisons share the placebo group.",
  fatal: "These deaths occurred in the safety population grouped by treatment received. An adverse event with a fatal outcome does not establish that treatment caused the death.",
  mmr: "The trial analysed each repair cohort separately. Benefit in both cohorts cannot establish equal effects. Some subgroups were small and estimates varied by region.",
  gyEarly: "The investigators assessed progression at an interim analysis. Follow-up was short, and longer progression-free survival alone cannot establish longer overall survival.",
  gySafety: "Only patients in the safety analysis contributed. Events were recorded regardless of cause through the trial’s safety window, so later harms may be missed.",
  interest: "The trial tracked selected events of interest during limited follow-up. These counts cannot establish causation or exclude delayed toxicity.",
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};

const breast: Design = {
  slice: "metastatic-tnbc", intervention: ["talazoparib"], comparatorKind: "active",
  comparator: [{ kind: "strategy", id: "physician-choice-single-agent-chemotherapy" }],
  population: { ...brca, clinicalStage: undefined, receptorStatus: ["triple-negative", "hr-positive-her2-negative"] },
};
const hcc = { slice: "hcc-treatment", population: taceEligible, comparatorKind: "active" } as const;
const gy = { slice: "gynae-endometrial-cervical", ...gyn.gy018, comparatorKind: "active" } as const;
const designs = {
  embraca: breast,
  tn: { ...breast, population: { ...breast.population, receptorStatus: ["triple-negative"] } },
  hr: { ...breast, population: { ...breast.population, receptorStatus: ["hr-positive-her2-negative"] } },
  bev: { ...hcc, ...liver.emerald },
  durva: { ...hcc, ...liver.emeraldDurva },
  gy: { ...gy, population: firstYear },
  gyd: { ...gy, population: deficient(firstYear) },
  gyp: { ...gy, population: proficient(firstYear) },
} satisfies Record<string, Design>;

const additions: Record<string, SliceAddition> = {
  "metastatic-tnbc": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p142-em-tn", containedIn: "mtnbc-embraca", description: "EMBRACA participants with triple-negative breast cancer." },
      { id: "p142-em-hr", containedIn: "mtnbc-embraca", description: "EMBRACA participants with hormone receptor-positive, HER2-negative breast cancer." },
      { id: "p142-em-treated", containedIn: "mtnbc-embraca", description: "EMBRACA participants who started talazoparib or chemotherapy." },
    ],
  },
  "hcc-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p142-ec-bev", containedIn: "hcc-emerald", overlapsWith: ["p142-ec-durva"], description: "EMERALD-1 safety comparison of durvalumab plus bevacizumab against placebo with chemoembolisation, by treatment received." },
      { id: "p142-ec-durva", containedIn: "hcc-emerald", overlapsWith: ["p142-ec-bev"], description: "EMERALD-1 safety comparison of durvalumab without bevacizumab against placebo, including patients assigned the combination who did not receive bevacizumab." },
    ],
  },
  "gynae-endometrial-cervical": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p142-gy-d", containedIn: "gyn-gy018-d", n: 215, description: "NRG-GY018 safety population with deficient mismatch repair." },
      { id: "p142-gy-p", containedIn: "gyn-gy018-p", n: 550, description: "NRG-GY018 safety population with proficient mismatch repair." },
    ],
  },
};

const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string?][] = [
  ["p142-em-os-12", "embraca", "overall-survival", "survival", "At 12 months, estimated survival was 71% with talazoparib and 74% with chemotherapy."],
  ["p142-em-os-24", "embraca", "overall-survival", "survival", "At 24 months, estimated survival was 42% with talazoparib and 38% with chemotherapy."],
  ["p142-em-os-36", "embraca", "overall-survival", "survival", "At 36 months, estimated survival was 27% with talazoparib and 21% with chemotherapy."],
  ["p142-em-status", "embraca", "overall-survival", "receptors", "The authors described similar survival effects in triple-negative and hormone receptor-positive disease."],
  ["p142-em-os-tn", "tn", "overall-survival", "receptors", "In the triple-negative subgroup, the hazard ratio for death with talazoparib versus chemotherapy was 0.899."],
  ["p142-em-os-hr", "hr", "overall-survival", "receptors", "In the hormone receptor-positive subgroup, the hazard ratio for death with talazoparib versus chemotherapy was 0.827."],
  ["p142-em-parp", "embraca", "treatment-received", "later"],
  ["p142-em-grade", "embraca", "adverse-event", "exposure"],
  ["p142-em-blood", "embraca", "adverse-event", "exposure"],
  ["p142-em-anaemia", "embraca", "adverse-event", "exposure"],
  ["p142-em-serious", "embraca", "adverse-event", "exposure"],
  ["p142-em-serious-high", "embraca", "adverse-event", "exposure"],
  ["p142-ec-bev-median", "bev", "progression-free-survival", "embolisation", "Median progression-free survival was 15 months with durvalumab plus bevacizumab and 8.2 months with placebo, both with chemoembolisation."],
  ["p142-ec-bev-events", "bev", "progression-free-survival", "events"],
  ["p142-ec-burden", "bev", "progression-free-survival", "burden", "The authors reported a broadly consistent progression-free survival benefit across tumour burden groups."],
  ["p142-ec-bev-serious", "bev", "adverse-event", "asTreated"],
  ["p142-ec-bev-high", "bev", "adverse-event", "asTreated"],
  ["p142-ec-bev-fatal", "bev", "adverse-event", "fatal"],
  ["p142-ec-bev-stopped", "bev", "treatment-discontinuation", "asTreated"],
  ["p142-ec-durva-median", "durva", "progression-free-survival", "control", "Median progression-free survival was 10 months with durvalumab plus placebo and 8.2 months with placebo, both with chemoembolisation."],
  ["p142-ec-durva-events", "durva", "progression-free-survival", "events"],
  ["p142-ec-durva-serious", "durva", "adverse-event", "asTreated"],
  ["p142-ec-durva-high", "durva", "adverse-event", "asTreated"],
  ["p142-ec-durva-fatal", "durva", "adverse-event", "fatal"],
  ["p142-ec-durva-stopped", "durva", "treatment-discontinuation", "asTreated"],
  ["p142-gy-repair", "gy", "progression-free-survival", "mmr", "The authors reported a progression-free survival benefit in both mismatch repair cohorts."],
  ["p142-gy-d-12", "gyd", "progression-free-survival", "gyEarly", "With deficient mismatch repair, estimated progression-free survival at 12 months was 74% with pembrolizumab and 38% with placebo alongside chemotherapy."],
  ["p142-gy-d-high", "gyd", "adverse-event", "gySafety"],
  ["p142-gy-d-anaemia", "gyd", "adverse-event", "gySafety"],
  ["p142-gy-d-neutropenia", "gyd", "adverse-event", "gySafety"],
  ["p142-gy-d-thyroid", "gyd", "adverse-event", "interest"],
  ["p142-gy-d-pneumonitis", "gyd", "adverse-event", "interest"],
  ["p142-gy-p-median", "gyp", "progression-free-survival", "gyEarly", "With proficient mismatch repair, median progression-free survival was 13.1 months with pembrolizumab and 8.7 months with placebo alongside chemotherapy."],
  ["p142-gy-p-high", "gyp", "adverse-event", "gySafety"],
  ["p142-gy-p-anaemia", "gyp", "adverse-event", "gySafety"],
  ["p142-gy-p-neutropenia", "gyp", "adverse-event", "gySafety"],
  ["p142-gy-p-thyroid", "gyp", "adverse-event", "interest"],
  ["p142-gy-p-pneumonitis", "gyp", "adverse-event", "interest"],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, reading] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 142 result " + result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  const limit = limits[limitation];
  const applicability: Record<string, string> = {};
  if (r.maturity?.final === false) applicability.immature = limit;
  if (r.analysis === "exploratory") applicability.analysis = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }

  let statement = reading;
  if (!statement) {
    const values = r.kind === "observed-proportion" ? r.groups.map(g => g.group + " (" + g.numerator + " of " + g.denominator + ")")
      : r.kind === "reported-percentage" ? r.groups.map(g => g.group + " (" + g.percent + "%)") : [];
    if (!values.length) throw new Error("Missing Pool 142 reading " + result);
    const band = route === "gyd" ? " in patients with deficient mismatch repair" : route === "gyp" ? " in patients with proficient mismatch repair" : "";
    statement = r.endpoint + band + " — " + values.join(" and ") + ".";
  }

  const id = result + "-claim";
  const safety = r.endpointType === "safety";
  const rate = safety || r.kind === "observed-proportion" || r.kind === "reported-percentage";
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, situation: population, statement, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : rate ? "rate" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: r.groupBasis === "received-treatment" ? "observational-comparison" : rate ? "rate-description"
        : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

export function appendPool142(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
