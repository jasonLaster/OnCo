import type { Endpoint } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool134-gu-mel-hnscc-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { primary } from "./penile-cancer/situations";
import { PROSTATE } from "./prostate-localised/situations";

// Europe PMC fullTextXML, SHA-256 of the JATS before parsing.
// PMC3200283 9e70fc08b7634234041aecc8a0e2cfcedf12d8e01831d6a65f7d6afe3fd720d3
// PMC5999193 33df11d83c7f7b313b95f5aaaed67507af8507eddb301ebbf8c65206c1b30d8a
// PMC9079254 f651b4efe2032b81541b18c381633fd34a7bb26ba4d8f97b3ebced5544452eab
// PMC9508783 d9ff192d56f2ffbbc4d433012a93aef0ea61ec9f40dd0227627ca567edacf009

export function supplementPool134(byPmid: Record<string, unknown[]>) {
  for (const [pmid, rows] of Object.entries(batch)) {
    if (byPmid[pmid]) throw new Error("Pool 134 expected an unread paper for PMID " + pmid);
    byPmid[pmid] = [...rows];
  }
}

const prostate: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p134-bb-population", description: "Male population of Barbados contributing person-time from 1995 to 2008." },
    { id: "p134-bb-certificates", containedIn: "p134-bb-population", n: 1496, description: "Deaths in Barbados with prostate cancer mentioned on the death certificate." },
    { id: "p134-tt", n: 5950, description: "Incident prostate cancer cases in the Trinidad and Tobago registry analysis, 1995 to 2009." },
    { id: "p134-lt-population", description: "Male population of Lithuania contributing person-time from 1986 to 2020." },
    { id: "p134-lt-deaths", containedIn: "p134-lt-population", n: 14963, description: "Deaths attributed to prostate cancer in Lithuania from 1986 to 2020." },
  ],
};

// The review gives different totals in the abstract and body. Keep the denominators
// from each outcome and distinguish the comparative studies from the case series.
const penile: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p134-pen-review", description: "Studies of curative treatment of primary invasive penile squamous cell carcinoma in the Sakalis review." },
    { id: "p134-pen-comparative", containedIn: "p134-pen-review", description: "Seven retrospective comparisons of penile-sparing and amputative surgery." },
    { id: "p134-pen-early", containedIn: "p134-pen-comparative", description: "Two surgical comparisons restricted to T1 and T2 tumours." },
    { id: "p134-pen-harms", containedIn: "p134-pen-review", description: "Studies reporting complications after surgery or radiotherapy. The contributing studies vary by complication." },
    ...batch["35540709"].filter(r => r.analysis === "primary" && r.groupBasis === "single-group").map(r => ({
      id: r.cohort, containedIn: "p134-pen-review", n: "denominator" in r.groups[0] ? r.groups[0].denominator : undefined,
      description: r.groups[0].group + " case series contributing five-year local recurrence data.",
    })),
  ],
};

const observation = (id: string): InterventionItem => ({ kind: "observation", id });
const procedure = (id: string): InterventionItem => ({ kind: "procedure", id });
const radiation = (id: string): InterventionItem => ({ kind: "radiotherapy", id });

function study(pmid: keyof typeof batch, slice: SliceAddition, population: Situation) {
  const rows: { id: string }[] = batch[pmid];
  return (key: string, endpoint: Endpoint, exposure: InterventionItem, statement: string, limit: string, reference?: InterventionItem) => {
    const result = "p134-" + key;
    if (!rows.some(r => r.id === result)) throw new Error("Missing Pool 134 result " + result);
    const id = result + "-claim";
    const arms = { intervention: [exposure], comparator: reference ? [reference] : [] };
    slice.bindings.push({ result, population, endpoint, ...arms, comparatorKind: reference ? "active" : "none" });
    slice.claims.push({
      id, statement, situation: population, ...arms, outcome: { endpoint },
      kind: endpoint === "adverse-event" ? "safety" : key === "tt-tobago" ? "prognosis" : "rate",
      evidence: [{
        result, direction: "supports",
        inference: slice === penile ? "systematic-review" : reference ? "prognostic-association" : "observational-rate",
      }],
    });
    slice.defeaters.push({
      id: id + (reference ? "-limit" : "-no-control"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: reference ? "residual" : "open",
      statement: (reference ? "" : "There was no independent control group for this estimate. ") + limit,
    });
  };
}

const bb = study("22110989", prostate, PROSTATE);
const certificate = observation("barbados-death-certificate-review");
const mortality = "prostate-cancer-mortality";
const attribution = "Death registration did not require the underlying cause. These proportions apply only to certificates mentioning prostate cancer and depend on clinical review of competing causes.";
bb("bb-only", mortality, certificate, "In Barbados, 943 of 1,496 death certificates mentioning prostate cancer listed it as the only cause.", attribution);
bb("bb-probable", mortality, certificate, "Reviewers judged prostate cancer the probable cause in 294 of 1,496 deaths with prostate cancer on the certificate in Barbados.", attribution);
bb("bb-unlikely", mortality, certificate, "Reviewers judged prostate cancer an unlikely cause in 259 of 1,496 deaths with prostate cancer on the certificate in Barbados.", attribution);

const barbados = observation("barbados-population-mortality");
const crude = "The crude rate depends on the age distribution in Barbados and how deaths with multiple possible causes were classified.";
const standard = "The researchers used the US 2000 standard population. Adding probable deaths changes the estimate. These population rates cannot predict survival after diagnosis.";
bb("bb-crude-definite", mortality, barbados, "Counting definite deaths alone, crude prostate cancer mortality in Barbados was 48.6 per 100,000 person-years.", crude);
bb("bb-crude-combined", mortality, barbados, "Including probable deaths, crude prostate cancer mortality in Barbados was 63.7 per 100,000 person-years.", crude);
bb("bb-standard-definite", mortality, barbados, "Counting definite deaths alone, age-standardised prostate cancer mortality in Barbados was 62.7 per 100,000 person-years.", standard);
bb("bb-standard-combined", mortality, barbados, "Including probable deaths, age-standardised prostate cancer mortality in Barbados was 82.7 per 100,000 person-years.", standard);

const tt = study("29774450", prostate, PROSTATE);
const registry = observation("trinidad-and-tobago-cancer-registry");
tt("tt-distant", "distant-metastasis", registry, "The Trinidad and Tobago registry recorded distant disease at diagnosis in 778 of 5,950 prostate cancer cases in the analysis.",
  "Many cases lacked stage information. The denominator includes unstaged cases, so the true proportion with distant disease could be higher.");
tt("tt-treatment", "treatment-received", registry, "The Trinidad and Tobago registry recorded treatment for 2,911 of 5,950 prostate cancer cases.",
  "The registry grouped unknown treatment status with no treatment. Missing records prevent an estimate of how many people went untreated.");
const incomplete = "Treatment records were incomplete and the same person could receive several therapies. Adding these counts could count some patients twice.";
for (const [key, treatment, count] of [
  ["surgery", "surgery", 1287], ["chemo", "chemotherapy", 332], ["rt", "radiotherapy", 582],
  ["hormones", "hormone therapy", 1986], ["immunotherapy", "immunotherapy", 8],
] as const) {
  tt("tt-" + key, "treatment-received", registry, `The Trinidad and Tobago registry recorded ${treatment} for ${count.toLocaleString("en-US")} of 5,950 prostate cancer cases.`, incomplete);
}
tt("tt-tobago", mortality, observation("tobago-residence"),
  "The adjusted hazard ratio for prostate cancer death was 0.47 for Tobago compared with the North West region of Trinidad, with a 95% confidence interval of 0.40 to 0.55.",
  "Stage and treatment records were incomplete. The analysis does not specify the survival starting point, and differences in detection or reporting could contribute to the association.",
  observation("north-west-trinidad-residence"));

const lt = study("36151551", prostate, PROSTATE);
const lithuania = observation("lithuanian-prostate-cancer-mortality");
const deaths = "The denominator counts recorded prostate cancer deaths across all ages. A share of deaths cannot measure the chance of dying from prostate cancer at a given age.";
lt("lt-older", mortality, lithuania, "In Lithuania, 11,092 of 14,963 prostate cancer deaths occurred at age 70 or older.", deaths);
lt("lt-younger", mortality, lithuania, "In Lithuania, 70 of 14,963 prostate cancer deaths occurred in the age group 25–49 years.", deaths);
const periods = "The study compared calendar periods across the population. Changes in testing, treatment and cause-of-death reporting could all contribute to the trend.";
lt("lt-standard", mortality, lithuania,
  "Across the five-year periods from 1986 through 2020 in Lithuania, age-standardised prostate cancer mortality rose from 11.1 to a peak of 20.5 and then fell to 17.6 per 100,000 person-years.", periods);
for (const row of batch["36151551"]) {
  if (row.kind !== "incidence-rate" || !row.id.startsWith("p134-lt-age-")) continue;
  const age = row.endpoint.replace("Prostate cancer mortality at ages ", "");
  const recent = row.groups.at(-1)!;
  if (!("rate" in recent)) throw new Error("Missing age-specific rate for " + row.id);
  lt(row.id.slice("p134-".length), mortality, lithuania,
    `In Lithuania in the five years ending in 2020, prostate cancer mortality at ages ${age} was ${recent.rate} per 100,000 person-years.`, periods);
}

const pen = study("35540709", penile, primary);
const preserve = procedure("penile-preservation");
const remove = procedure("partial-or-total-penectomy");
const local = "local-treatment-success";
const series = "Treatment selection depended on the tumour. The retrospective series did not report censoring at five years, so the proportions cannot establish which procedure offers better local control.";
pen("pen-sparing", local, preserve, "After penile-sparing surgery, the case series reported 2,820 of 3,438 men free of local recurrence at five years.", series);
pen("pen-amputation", local, remove, "After partial or total penectomy, the case series reported 204 of 243 men free of local recurrence at five years.", series);
pen("pen-bt", local, radiation("penile-brachytherapy"), "After brachytherapy, the review reported 861 of 1,096 men free of local recurrence at five years.",
  "Only part of the brachytherapy population contributed to this estimate. Stage and radiation schedules varied, and the studies did not report censoring at five years.");
pen("pen-ebrt", local, radiation("penile-external-beam"), "After external beam radiotherapy, the review reported 37 of 67 men free of local recurrence at five years.",
  "Only two studies contributed, with widely differing results. Differences in stage and selection prevent a direct comparison with brachytherapy.");
const selected = "Most participants had T1 disease. These small retrospective series cannot establish local control for larger tumours or support comparisons with other procedures.";
pen("pen-laser", local, procedure("penile-laser-treatment"), "After laser treatment, the review reported 270 of 389 men free of local recurrence at five years.", selected);
pen("pen-mohs", local, procedure("mohs-micrographic-surgery"), "After Moh’s surgery, the review reported 45 of 51 men free of local recurrence at five years.", selected);
pen("pen-comparative", local, preserve,
  "In retrospective comparisons, 602 of 785 men after penile-sparing surgery and 652 of 699 after amputative surgery were free of local recurrence at five years.",
  "Stage influenced the operation. All comparative studies had a high risk of bias and lacked information on censoring at five years. The difference cannot establish a causal effect.", remove);
pen("pen-early", local, preserve,
  "In studies restricted to T1 and T2 tumours, 133 of 192 men after penile-sparing surgery and 94 of 106 after amputative surgery were free of local recurrence at five years.",
  "The two retrospective studies also contribute to the wider comparison. Restricting stage cannot account for differences in tumour grade, margins or selection for surgery.", remove);

const surgery = procedure("penile-surgery");
const rt = radiation("penile-radiotherapy");
const harms = "Different studies reported each complication. Procedures, follow-up and ascertainment varied, so these percentages cannot predict risk for an individual or be added together.";
pen("pen-graft", "adverse-event", surgery, "The review reported graft loss, contraction or overgrowth in 10.5% of patients in the surgical studies reporting graft problems.", harms);
pen("pen-infection", "adverse-event", surgery, "The review reported wound infection in 5.2% of cases in the surgical studies reporting infection.", harms);
pen("pen-ulcer", "adverse-event", rt, "The review reported glans or penile ulceration in 24.2% of cases in the radiotherapy studies reporting ulceration.", harms);
pen("pen-stenosis", "adverse-event", rt, "The review reported narrowing of the urinary opening in 20.0% of cases in the radiotherapy studies reporting this complication.", harms);

export function appendPool134(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = name === "prostate-localised" ? prostate : name === "penile-cancer" ? penile : undefined;
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
