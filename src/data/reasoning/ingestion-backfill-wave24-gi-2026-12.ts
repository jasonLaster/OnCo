import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import { arms } from "./anal-scc/bindings";
import { IGBC } from "./incidental-gallbladder/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { ADJUVANT } from "./pancreatic-first/situations";
import { blockade } from "./rectal-neoadjuvant/bindings";
import { DMMR } from "./rectal-neoadjuvant/situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Comparison = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & { population: ClaimInput["situation"] };
const addition = (): SliceAddition => ({ claims: [], bindings: [], cohorts: [], defeaters: [] });

function report(slice: SliceAddition, comparison: Comparison) {
  const { population, intervention, comparator, regimen } = comparison;
  return (results: string[], endpoint: Endpoint, kind: ClaimInput["kind"], inference: Line["inference"],
    statement: string, limit: string, notes: Line["applicability"] | Line["applicability"][] = {}) => {
    const id = results[0] + "-claim";
    for (const result of results) slice.bindings.push({ ...comparison, result, endpoint });
    slice.claims.push({
      id, kind, statement, situation: population, intervention, comparator, regimen, outcome: { endpoint },
      evidence: results.map((result, index) => ({
        result, direction: "supports", inference, applicability: Array.isArray(notes) ? notes[index] : notes,
        ...(index > 0 && { overlapNote: "These estimates describe the same study population." }),
      })),
    });
    slice.defeaters.push({
      id: results[0] + (inference === "single-arm" ? "-no-control" : "-limit"),
      target: { claim: id }, kind: "undercutting", status: inference === "single-arm" ? "open" : "residual",
      basis: { result: results[0] }, statement: limit,
    });
  };
}

const rectal = addition();
// The severe adverse events in Table 2 pool both cohorts. Only the rectal discontinuation is site-specific.
const dostarlimab = report(rectal, {
  population: { ...DMMR, clinicalStage: ["I", "II", "III"] }, ...blockade, comparatorKind: "none",
});
dostarlimab(["cercek-rectal-rfs-2y"], "recurrence-free-survival", "rate", "single-arm",
  "Among 50 patients with rectal cancer and deficient mismatch repair, an estimated 96% were free of recurrence two years from starting dostarlimab.",
  "The trial had no control group. Follow-up for recurrence varied, and the authors censored patients still receiving treatment at their last dose.");
dostarlimab(["cercek-rectal-deaths"], "overall-survival", "rate", "single-arm",
  "No deaths had been reported among the 50 patients in the rectal cohort by the analysis date.",
  "There was no control group. The median follow-up for survival combined rectal and other cancers.",
  { immature: "No deaths had occurred, so longer-term survival remains uncertain." });
dostarlimab(["cercek-rectal-stop"], "treatment-discontinuation", "safety", "single-arm",
  "One patient in the rectal cohort stopped dostarlimab after eight cycles because of an asthma flare the authors considered unrelated to treatment.",
  "There was no control group. The published table of severe side effects combines rectal and other cancers.");

const anal = addition();
const act = report(anal, arms.act);
act(["anal-scc-act-os-hr", "anal-scc-act-os-median"], "overall-survival", "effect", "randomized-comparison",
  "After a median follow-up of 13.1 years, ACT I found no clear overall survival difference. Median survival was 7.6 years with chemoradiotherapy and 5.4 years with radiotherapy alone.",
  "The difference between the medians cannot establish how much longer an individual will live.",
  [{ imprecise: "The confidence interval for the death hazard ratio includes no difference." }, {}]);
act(["anal-scc-act-cancer-death"], "disease-specific-survival", "effect", "randomized-comparison",
  "In ACT I, patients assigned chemoradiotherapy had a lower hazard of death from anal cancer than those assigned radiotherapy alone (hazard ratio 0.67).",
  "The authors counted deaths of unknown cause as deaths from other causes. Overall survival includes every death.");
act(["anal-scc-act-fatal-5y"], "adverse-event", "safety", "rate-description",
  "In the first five years of ACT I, investigators attributed 6 deaths to treatment with chemoradiotherapy and 3 to treatment with radiotherapy alone.",
  "These counts cover deaths attributed to treatment. Other causes also contributed to deaths in the first five years.");

const gallbladder = addition();
gallbladder.cohorts.push({
  id: "igbc-dutch-90d", n: 423, containedIn: "igbc-dutch",
  description: "Dutch registry comparison after excluding patients with less than 90 days of follow-up. The adjusted model used complete records.",
});
const surgery = report(gallbladder, { population: IGBC, comparatorKind: "observation", regimen: "re-resection-vs-none" });
surgery(["igbc-dutch-adjusted-os", "igbc-dutch-90d-os"], "overall-survival", "effect", "observational-comparison",
  "In the Dutch registry, among patients followed for at least 90 days, median survival from diagnosis was 56.3 months with a second operation and 16.1 months without one. The adjusted hazard ratio for death was 0.464.",
  "The comparison excludes patients with short follow-up. People who reached a second operation may have been fitter or had less extensive disease.",
  { confounded: "Patients were selected for surgery. Adjustment for recorded differences cannot establish a causal benefit." });

const colon = addition();
colon.cohorts.push({
  id: "scot-started-2018", trial: "scot", containedIn: "scot-itt",
  description: "SCOT patients who started chemotherapy. Investigators collected serious reactions beyond the subset with detailed toxicity grading.",
});
const scot = report(colon, {
  population: { cancer: "colorectal", primarySite: ["colon", "rectum"], phase: ["adjuvant-after-primary-surgery"], clinicalStage: ["II", "III"] },
  intervention: ["oxaliplatin"], comparator: ["oxaliplatin"], comparatorKind: "active", regimen: "3-months-vs-6-months",
});
scot(["scot-grade35-2018"], "adverse-event", "safety", "rate-description",
  "In the SCOT safety subset, 150 of 420 patients assigned three months of chemotherapy and 243 of 409 assigned six months had a grade 3 to 5 side effect.",
  "These figures cover patients with detailed safety data. SCOT enrolled people with high-risk stage II or stage III colon or rectal cancer.");
scot(["scot-serious-reactions-2018"], "adverse-event", "safety", "rate-description",
  "Among patients who started treatment in SCOT, 421 in the three-month group and 511 in the six-month group had serious adverse reactions.",
  "Patients could have several reactions. These counts are people, and the report collected serious reactions in a larger group than the detailed safety subset.");
scot(["scot-duration-regimen-interaction"], "disease-free-survival", "effect", "randomized-subgroup",
  "SCOT tested whether the effect of treatment duration on disease-free survival differed between CAPOX and FOLFOX. The test was inconclusive (P = 0.069).",
  "Patients and clinicians chose the regimen before randomisation. Follow-up began at registration for those randomised after treatment began.");

const pancreatic = addition();
pancreatic.cohorts.push({
  id: "panc-espac4-toxicity-update", trial: "espac-4", containedIn: "panc-espac4",
  description: "ESPAC4 participants contributing toxicity data in the long-term publication. Table 3 gives counts and percentages without arm denominators.",
});
const espac = report(pancreatic, {
  population: { ...ADJUVANT, performanceStatus: ["0-1", "2"] },
  intervention: ["gemcitabine", "capecitabine"], comparator: ["gemcitabine"], comparatorKind: "active",
});
espac(["panc-espac4-adjusted-os"], "overall-survival", "effect", "randomized-comparison",
  "After a median follow-up of 104 months in ESPAC4, the adjusted hazard ratio for death was 0.80 for gemcitabine plus capecitabine compared with gemcitabine alone.",
  "This model accounts for other prognostic factors in the same trial. It does not provide independent confirmation of the unadjusted result.");
espac(["panc-espac4-os-interaction-margin", "panc-espac4-os-interaction-node-ratio", "panc-espac4-os-interaction-eligibility"],
  "overall-survival", "effect", "randomized-subgroup",
  "Exploratory ESPAC4 analyses suggested the survival effect of adding capecitabine varied by surgical margin status and by the ratio of involved lymph nodes (interaction P = 0.015 for each). There was no clear interaction with estimated eligibility for PRODIGE24 (P = 0.681).",
  "The investigators could only reconstruct some eligibility criteria. These tests cannot establish which individual patients benefit.",
  { analysis: "The investigators explored multiple potential differences in treatment effect." });
espac(["panc-espac4-neutropenia-g3", "panc-espac4-neutropenia-g4"], "adverse-event", "safety", "rate-description",
  "In ESPAC4, 40.8% on gemcitabine plus capecitabine and 24.6% on gemcitabine alone had grade 3 or worse neutropenia. The figures for grade 4 or worse were 10.1% and 4.4%.",
  "The more severe cases are included in the broader group. These percentages cannot be added.");
espac(["panc-espac4-diarrhoea-g3"], "adverse-event", "safety", "rate-description",
  "In ESPAC4, 4.1% on gemcitabine plus capecitabine and 1.8% on gemcitabine alone had grade 3 or worse diarrhoea.",
  "The table also shows a separate trial. Only the two ESPAC4 arms provide this comparison.");

export const wave24GiBackfill: Record<string, SliceAddition> = {
  "rectal-neoadjuvant": rectal,
  "anal-scc": anal,
  "incidental-gallbladder": gallbladder,
  "colon-adjuvant": colon,
  "pancreatic-first": pancreatic,
};
