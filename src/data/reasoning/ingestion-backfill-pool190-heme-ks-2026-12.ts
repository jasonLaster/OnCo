import batch from "../paper-results-fulltext-pool190-heme-ks-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { definePool, type PoolDesign, type PoolReading, type PoolRow } from "./ingestion-pool";
import { hivStarting } from "./kaposi-sarcoma-treatment/situations";
import { response } from "./mpn-treatment/situations";
import { mutated, wild } from "./waldenstrom-treatment/situations";

// SHA-256 of what was read before parsing.
// PMC4358820 (NCBI PMC efetch JATS)  139dc6dc06c8eeb47b29deb26a5ecc424ddde49404bde2600d38c70c1a0555ef
// The publisher of PMC6030807, PMC7724905 and PMC7596850 does not allow the full text in XML, so the span verifier
// cannot read their bodies. Their results quote the PubMed abstract (efetch, rettype=abstract, retmode=text):
// 29365083  36cb4fc0aefaeeb4ea42103f9db28a26ccc7168f467cc248fc50d075a6c19af0
// 33284944  08664fdd7d343fecd91b6c9989b66b0a168171b5c3c4e72a184a3f37574fb3e0
// 32731259  84bf99cffd4f39a448264de4a2a7674e82d2f7ad6b2e50bc473f6d375f64df01

const bestAvailable = { kind: "strategy", id: "best-available-therapy" } as const;
const art = { kind: "strategy", id: "antiretroviral-therapy" } as const;

const designs = {
  rux: { slice: "mpn-treatment", population: response, intervention: ["ruxolitinib"], comparator: [bestAvailable], comparatorKind: "active" },
  ruxAlone: { slice: "mpn-treatment", population: response, intervention: ["ruxolitinib"], comparator: [], comparatorKind: "none" },
  a5264: { slice: "kaposi-sarcoma-treatment", population: hivStarting, intervention: ["etoposide"], comparator: [art], comparatorKind: "active" },
  a5264Pooled: { slice: "kaposi-sarcoma-treatment", population: hivStarting, intervention: [art], comparator: [], comparatorKind: "none" },
  aspen: { slice: "waldenstrom-treatment", population: mutated, intervention: ["zanubrutinib"], comparator: ["ibrutinib"], comparatorKind: "active" },
  wild: { slice: "waldenstrom-treatment", population: wild, intervention: ["zanubrutinib"], comparator: [], comparatorKind: "none" },
} satisfies Record<string, PoolDesign>;

const limits = {
  durable: "A response that lasts is still a measure of blood counts and spleen size. It does not show fewer clots or longer life.",
  byReason: "These rates compare patients within the ruxolitinib group only. They cannot show that the benefit over standard therapy differs by the reason hydroxyurea was stopped.",
  phlebotomy: "The need for phlebotomy was counted over the first months only. Most patients on standard therapy switched to ruxolitinib afterwards.",
  stopping: "Patients stayed on ruxolitinib much longer than on standard therapy, and most on standard therapy stopped because it was not working, so stopping for side effects is not compared over equal time.",
  early: "Harms were compared only up to the point when most patients on standard therapy switched to ruxolitinib. The trial was open label.",
  exposure: "This rate is adjusted for time on treatment, which was much longer with ruxolitinib. Patients on standard therapy who switched contributed little time to their own group.",
  laboratory: "These are new or worse blood test abnormalities, not symptoms, counted up to the point when most patients on standard therapy switched to ruxolitinib.",
  ksAbstract: "Only the abstract could be read. It gives a test of the difference over time but not the size of the effect, and by the end of the first year the arms no longer differed.",
  ksPooled: "This count combines both arms. The abstract says only that deaths were similar between the arms and gives no figure for each.",
  aspenAbstract: "Only the abstract could be read. It gives no confidence interval, and later reports of the same trial have longer follow-up.",
  wildSmall: "This comes from a small single-arm group that was exploratory, with no planned primary endpoint, and only the abstract could be read. Longer follow-up of the same group was reported later.",
  wildHarms: "Some of these patients had an unknown mutation status. Without a control group these counts cannot show a difference in risk from other treatments.",
};

type Design = keyof typeof designs;
type Limit = keyof typeof limits;

const readings: PoolReading<Design, Limit>[] = [
  ["pv-lymph", "rux", "adverse-event", "laboratory",
    "In RESPONSE for polycythaemia vera after hydroxyurea, grade 3 lymphopenia occurred in 15.5% with ruxolitinib and 16.2% with standard therapy."],
  ["rux-durable-48w", "rux", "objective-response", "durable",
    "A primary response at week 32 that was still present at week 48 was seen in 21 of 110 patients given ruxolitinib and 1 of 112 given standard therapy."],
  ["rux-by-hydroxyurea", "ruxAlone", "objective-response", "byReason",
    "With ruxolitinib, the primary response was reached by 22.0% of patients who stopped hydroxyurea because of side effects and 19.6% of those for whom it had not worked well enough."],
  ["rux-phlebotomy", "rux", "treatment-received", "phlebotomy",
    "Between weeks 8 and 32, 19.8% of patients given ruxolitinib and 62.4% given standard therapy needed at least one phlebotomy."],
  ["rux-stop-ae", "rux", "treatment-discontinuation", "stopping",
    "By the data cutoff, side effects had led 3.6% of patients given ruxolitinib and 1.8% given standard therapy to stop their assigned treatment."],
  ["rux-infection-severe", "rux", "adverse-event", "early",
    "During the randomised comparison, a grade 3 or 4 infection occurred in 3.6% of patients given ruxolitinib and 2.7% given standard therapy."],
  ["rux-severe-rate", "rux", "adverse-event", "exposure",
    "Allowing for time on treatment, grade 3 or 4 adverse events occurred at 28.8 per 100 patient-years with ruxolitinib and 44.0 with standard therapy."],
  ["rux-thrombosis", "rux", "adverse-event", "early",
    "Through week 32, a blood clot was reported in 1 patient given ruxolitinib and 6 given standard therapy."],
  ["rux-anaemia", "rux", "adverse-event", "laboratory",
    "During the randomised comparison, new or worse anaemia of any grade was found in 48 of 110 patients given ruxolitinib and 34 of 111 given standard therapy."],
  ["rux-platelets-g3", "rux", "adverse-event", "laboratory",
    "During the randomised comparison, grade 3 low platelets were found in 5 of 110 patients given ruxolitinib and 3 of 111 given standard therapy."],
  ["rux-pruritus-severe", "rux", "adverse-event", "early",
    "During the randomised comparison, grade 3 or 4 itching occurred in 1 of 110 patients given ruxolitinib and 4 of 111 given standard therapy."],
  ["ks-iris", "a5264", "adverse-event", "ksAbstract",
    "Starting etoposide tablets straight away lowered the chance over time of a suspected inflammatory flare of Kaposi sarcoma after starting HIV treatment, compared with waiting to need them."],
  ["ks-response", "a5264", "objective-response", "ksAbstract",
    "Starting etoposide tablets straight away made a first response of the sarcoma more likely over time than waiting to need them, though the benefit did not last."],
  ["ks-deaths", "a5264Pooled", "overall-survival", "ksPooled",
    "Across both arms of the trial, 25 of 190 participants died, and the authors reported that deaths were similar with immediate and with as-needed etoposide."],
  ["aspen-major", "aspen", "objective-response", "aspenAbstract",
    "A major response was reached by 77% of patients given zanubrutinib and 78% given ibrutinib."],
  ["aspen-pfs-18m", "aspen", "progression-free-survival", "aspenAbstract",
    "At 18 months, 85% of patients given zanubrutinib and 84% given ibrutinib were alive without progression; the median had not been reached in either group."],
  ["wild-pfs-18m", "wild", "progression-free-survival", "wildSmall",
    "In wild-type disease, an estimated 68% of patients given zanubrutinib were alive without progression at 18 months."],
  ["wild-os-18m", "wild", "overall-survival", "wildSmall",
    "In wild-type disease, an estimated 88% of patients given zanubrutinib were alive at 18 months."],
  ["wild-stop", "wild", "treatment-discontinuation", "wildHarms",
    "Side effects led 2 of 28 patients in this group to stop zanubrutinib."],
  ["wild-hypertension", "wild", "adverse-event", "wildHarms",
    "High blood pressure was reported in 3 of 28 patients given zanubrutinib in this group."],
  ["wild-af", "wild", "adverse-event", "wildHarms",
    "An irregular heart rhythm called atrial fibrillation was reported in 1 of 28 patients given zanubrutinib in this group."],
  ["wild-bleeding", "wild", "adverse-event", "wildHarms",
    "Major bleeding was reported in 2 of 28 patients given zanubrutinib in this group, one of them while also taking a blood thinner."],
];

const additions: Record<string, SliceAddition> = {
  "mpn-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p171-pv-cross", n: 96, containedIn: "mpn-response-itt", description: "RESPONSE participants who switched from standard treatment to ruxolitinib by the initial cutoff." },
    { id: "p190-response-treated", trial: "response", n: 221, containedIn: "mpn-response-itt",
      description: "RESPONSE participants who received study treatment; one assigned to standard therapy withdrew consent first." },
  ] },
  "kaposi-sarcoma-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [] },
  "waldenstrom-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [] },
};

const rate = (r: PoolRow) => ["observed-proportion", "reported-percentage", "event-count", "incidence-rate"].includes(r.kind);
const single = (r: PoolRow) => r.groupBasis === "single-group";
const prognosis = (r: PoolRow) => r.groupBasis === "measured-characteristic";

export const pool190 = definePool({
  pool: 190, prefix: "p190-", results: batch, additions, designs, limits, readings, complete: true,
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if ("subgroup" in r) notes.subgroup = limit;
      if ("analysis" in r) {
        if (r.analysis === "interim") notes.immature = limit;
        if (r.analysis === "exploratory" || r.analysis === "post-hoc") notes.analysis = limit;
      }
      return notes;
    },
    kind: r => prognosis(r) ? "prognosis" : r.endpointType === "safety" ? "safety" : rate(r) || single(r) ? "rate" : "effect",
    inference: r => prognosis(r) ? "prognostic-association" : single(r) ? "single-arm" : rate(r) ? "rate-description" : "randomized-comparison",
    uncontrolled: { when: r => single(r) || prognosis(r), note: "No concurrent control group stands behind this figure." },
    timeOrigin: r => r.timeOrigin === "not-stated" ? undefined : r.timeOrigin,
  },
});
