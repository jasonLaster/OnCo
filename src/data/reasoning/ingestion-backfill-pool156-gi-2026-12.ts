import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool156-gi-2026-12.json";
import { idh } from "./biliary-tract-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { comparisons } from "./metastatic-colorectal/bindings";
import { radiant4 } from "./neuroendocrine-treatment/situations";
import { LOCAL } from "./pancreatic-first/situations";

// SHA-256 of NCBI PMC efetch JATS before parsing.
// PMC13472160 24b2d275743abab69621104a141b2231457babb879aacf183d5e5256ab99dd25
// PMC7523268  440026a2cc251deb6541c86548e620caf5eca627ab3925407cda3dba5c709126
// PMC6063317  fd20d8e279d4192beee556d774f8f5e63085a67fb64533dc25918b7df6554e54
// PMC12199804 21c163371c21ba65d5741619f822e9b1e68ed67af7beb50050e04a4ed1532296

const additions: Record<string, SliceAddition> = {};
const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id?.startsWith("p156-") && "endpointType" in r ? [[r.id, r] as const] : []));

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
type Line = NonNullable<ClaimInput["evidence"]>[number];
function trial(slice: string, situation: Situation, { intervention, comparator, comparatorKind, regimen }: Contrast) {
  const extra: SliceAddition = additions[slice] = { cohorts: [], bindings: [], claims: [], defeaters: [] };
  const arms = { intervention, comparator, regimen };
  return (result: string, endpoint: Endpoint, statement: string, limit: string) => {
    const row = results.get(result);
    if (!row) throw new Error("Missing Pool 156 result " + result);
    const id = result + "-claim";
    const safety = row.endpointType === "safety";
    const descriptive = row.kind === "reported-percentage" || row.kind === "observed-proportion" || row.subgroup?.formedAt === "after-randomization";
    const applicability: Record<string, string> = {};
    if (row.analysis === "interim") applicability.immature = limit;
    if (row.analysis === "post-hoc") applicability.analysis = limit;
    if (row.subgroup) applicability.subgroup = limit;
    if (row.kind === "relative-effect" && row.confidenceInterval && row.confidenceInterval.lower < 1 && row.confidenceInterval.upper > 1) {
      applicability.imprecise = limit;
    }
    const evidence: Line[] = [{
      result, direction: "supports", applicability,
      inference: safety ? "observational-comparison" : descriptive ? "rate-description" : "randomized-comparison",
    }];
    extra.bindings.push({ result, endpoint, population: situation, comparatorKind, ...arms });
    if (row.supersedes) {
      const earlier = row.supersedes;
      const note = "The update follows the same randomised arms for longer. The earlier medians provide no independent confirmation.";
      extra.bindings.push({ result: earlier, endpoint, population: situation, comparatorKind, ...arms });
      evidence.push({ result: earlier, direction: "supports", inference: "randomized-comparison", overlapNote: note, applicability: { superseded: note } });
      extra.defeaters.push({
        id: earlier + "-limit", target: { claim: id }, basis: { result: earlier },
        kind: "undercutting", status: "residual", statement: note,
      });
    }
    extra.claims.push({
      id, statement, situation, ...arms, outcome: { endpoint, timeOrigin: row.timeOrigin }, evidence,
      kind: safety ? "safety" : descriptive ? "rate" : "effect",
    });
    extra.defeaters.push({
      id: result + "-limit", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "residual", statement: limit,
    });
  };
}

const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";
const response = "objective-response";

const pan = trial("pancreatic-first", { ...LOCAL, performanceStatus: ["0-1", "2"] }, {
  intervention: ["optune", "gemcitabine-nab-paclitaxel"], comparator: ["gemcitabine-nab-paclitaxel"], comparatorKind: "active",
});
additions["pancreatic-first"].cohorts.push(
  { id: "p156-pan-cycle", containedIn: "panc-panova", description: "PANOVA-3 participants who completed at least one treatment cycle." },
  { id: "p156-pan-response", containedIn: "panc-panova", description: "PANOVA-3 response analysis, 244 evaluable with the device and 243 with chemotherapy alone." },
  { id: "p156-pan-treated", containedIn: "panc-panova", description: "PANOVA-3 safety population, 274 with the device and 273 with chemotherapy alone." },
);
pan("p156-pan-os", os, "Adding tumour treating fields to gemcitabine and nab-paclitaxel reduced the hazard of death (hazard ratio 0.82).",
  "The confidence interval comes close to no difference. The trial included previously untreated, locally advanced disease and excluded people with implanted electronic devices in the torso.");
pan("p156-pan-os-year", os, "Estimated survival at one year was 68.1% with the device plus chemotherapy and 60.2% with chemotherapy alone.",
  "The investigators used a one-sided test after analysing overall survival. This estimate comes from the same participants.");
pan("p156-pan-os-cycle", os, "Among those who completed a treatment cycle, median survival was 18.3 months with the device plus chemotherapy and 15.1 months with chemotherapy alone.",
  "Completing a cycle required surviving long enough and remaining on treatment. Selecting participants after randomisation can bias the comparison from enrolment.");
const progression = "The confidence interval for the hazard ratio includes no difference. The survival benefit does not establish a delay in progression.";
pan("p156-pan-pfs", pfs, "Adding the device to chemotherapy did not clearly delay progression or death (hazard ratio 0.85).", progression);
pan("p156-pan-pfs-median", pfs, "Median progression-free survival was 10.6 months with the device plus chemotherapy and 9.3 months with chemotherapy alone.", progression);
pan("p156-pan-pfs-year", pfs, "At one year, 43.9% with the device plus chemotherapy and 34.1% with chemotherapy alone were alive without progression.",
  "This comparison at a single time point cannot establish a difference across the full follow-up period.");
pan("p156-pan-distant", pfs, "In a post hoc analysis, the hazard ratio for distant progression or death was 0.74 with the device plus chemotherapy versus chemotherapy alone.",
  "The investigators chose this analysis after the fact. It excludes local progression and requires confirmation.");
pan("p156-pan-orr", response, "Among evaluable patients, 36.1% responded with the device plus chemotherapy and 30.0% with chemotherapy alone.",
  "Some randomised patients could not be evaluated. The one-sided test did not establish a response advantage.");
pan("p156-pan-severe", ae, "The safety narrative reports severe adverse events in 88.7% with the device plus chemotherapy and 84.3% with chemotherapy alone.",
  "The control percentage differs slightly in the table. These events include all causes, so the difference cannot be attributed to the device alone.");
pan("p156-pan-serious", ae, "Serious adverse events occurred in 53.6% with the device plus chemotherapy and 48.0% with chemotherapy alone.",
  "The authors attributed most serious events to chemotherapy or the underlying disease. Seriousness and severity measure different things.");
pan("p156-pan-stop", stop, "Chemotherapy-related adverse events led to stopping chemotherapy in 17.2% with the device and 15.8% without it.",
  "This comparison counts stopping chemotherapy. Stopping the device was recorded separately and attribution was open-label.");

const clar = trial("biliary-tract-treatment", idh, { intervention: ["ivosidenib"], comparator: [], comparatorKind: "placebo" });
const central = "The independent review measured progression or death. Placebo recipients could switch treatment after progression, complicating interpretation of survival.";
clar("p156-idh-pfs", pfs, "Central review found a lower hazard of progression or death with ivosidenib than placebo (hazard ratio 0.37).", central);
clar("p156-idh-pfs-median", pfs, "Median progression-free survival by central review was 2.7 months with ivosidenib and 1.4 months with placebo.", central);
clar("p156-idh-pfs-local", pfs, "The investigator assessment gave a hazard ratio of 0.47 for progression or death with ivosidenib versus placebo.",
  "This secondary assessment used the same participants as central review. Readers sometimes disagreed on progression.");
clar("p156-idh-prior", pfs, "The authors described a progression-free survival benefit with ivosidenib across prior treatment lines.",
  "The text provides no interaction probability. Consistent direction alone cannot establish equal benefit after different numbers of treatments.");
// The initial cutoff covered 185 people. The final survival analysis in the slice covers 187.
clar("p156-idh-deaths", os, "At the progression cutoff, 49 of 124 assigned ivosidenib and 29 of 61 assigned placebo had died.",
  "These interim counts ignore censoring. Crossover was allowed and the later survival report includes additional patients.");
clar("p156-idh-orr", response, "Central review recorded objective responses in 3 of 124 assigned ivosidenib and 0 of 61 assigned placebo.",
  "Few tumours shrank enough to count as responses. Stable disease can also contribute to progression-free survival.");
clar("p156-idh-ascites", ae, "Severe ascites occurred before crossover in 9 of 121 people receiving ivosidenib and 4 of 59 receiving placebo.",
  "Ascites can arise from the cancer itself. Treatment exposure differed and the comparison excludes events after crossover.");
clar("p156-idh-stop", stop, "Adverse events led to discontinuation in 6% receiving ivosidenib and 8% receiving placebo.",
  "These events arose during treatment and need not have been caused by it. The analysis covers exposure before crossover.");

const rad = trial("neuroendocrine-treatment", radiant4, { intervention: ["everolimus"], comparator: [], comparatorKind: "placebo" });
rad("p156-rad-pfs", pfs, "In the pooled trial, central review found a lower hazard of progression or death with everolimus than placebo (hazard ratio 0.48).",
  "This estimate pools several tumour sites. It cannot quantify the benefit for gastrointestinal tumours alone.");
rad("p156-rad-pfs-year", pfs, "At 12 months, 44% receiving everolimus and 28% receiving placebo were alive without progression by central review.",
  "This estimate describes one time point in the pooled population. The authors give no interval here for the difference.");
const local = "Investigators and central reviewers assessed the same participants. Different assessment methods can change the apparent time to progression.";
rad("p156-rad-pfs-local", pfs, "Investigators estimated a hazard ratio of 0.39 for progression or death with everolimus versus placebo.", local);
rad("p156-rad-pfs-local-median", pfs, "By investigator assessment, median progression-free survival was 14.0 months with everolimus and 5.5 months with placebo.", local);
rad("p156-rad-origin", pfs, "The authors reported a consistent direction of benefit from everolimus across gastrointestinal, lung and unknown primary sites.",
  "This grouping by primary site was retrospective. The text gives no interaction test or separate estimate for gastrointestinal tumours.");
rad("p156-rad-os", os, "The interim hazard ratio for death with everolimus versus placebo was 0.64 and did not meet the interim significance threshold.",
  "The interval includes no difference. The interim analysis had few deaths and a more stringent significance boundary than a single final test.");
rad("p156-rad-orr", response, "Central review confirmed partial responses in 2% with everolimus and 1% with placebo.",
  "Responses were uncommon. The response rate alone misses people whose disease remained stable.");
const exposure = "Exposure lasted longer with everolimus. These rates in treated patients do not adjust for time on treatment.";
rad("p156-rad-stop", stop, "Grade 3 or 4 drug-related events led to treatment discontinuation in 12% with everolimus and 3% with placebo.", exposure);
rad("p156-rad-infection", ae, "Grade 3 drug-related infections occurred in 5% with everolimus and 0% with placebo.", exposure);
rad("p156-rad-diarrhoea", ae, "Grade 3 drug-related diarrhoea occurred in 6% with everolimus and 2% with placebo.", exposure);

// The update quotes the original comparison differently from the original
// abstract (mcrc-code-pfs). Keep that quotation separate from the Table 2 update.
const { population, ...combination } = comparisons.code;
const cb = trial("metastatic-colorectal", population, { ...combination, comparatorKind: "active" });
cb("p156-cb-pfs-original", pfs, "The follow-up paper quotes a primary hazard ratio of 0.48 for progression or death with higher-dose sotorasib plus panitumumab versus usual care.",
  "The original publication’s abstract gives a slightly different estimate. This quotation describes the earlier analysis. The updated comparison appears separately in the results table.");
cb("p156-cb-pfs-update", pfs, "Updated median progression-free survival was 5.7 months with higher-dose sotorasib plus panitumumab and 2.04 months with usual care.",
  "The comparison covers the higher dose and control only. Updated medians cannot establish longer overall survival.");
cb("p156-cb-os", os, "The hazard ratio for death with higher-dose sotorasib plus panitumumab versus usual care was 0.70 and did not meet the significance threshold.",
  "Power for survival was limited, the interval includes no difference and some control participants received later targeted treatment.");
cb("p156-cb-subgroups", os, "The authors described a similar survival trend in the prespecified subgroups and the whole higher-dose comparison.",
  "Small subgroups had wide intervals. The report does not establish a survival advantage in any particular subgroup.");
cb("p156-cb-response", response, "At the survival analysis, the reported response rate difference favoured higher-dose sotorasib plus panitumumab over usual care by 28.9 percentage points.",
  "The reported difference is an estimate from the trial analysis. The testing plan precluded formal response testing after the survival result missed its threshold.");
const harms = "These figures compare the treated higher-dose and control arms. Exposure differed, and the control arm combined two treatment options.";
cb("p156-cb-rash", ae, "Grade 3 or worse treatment-related rash occurred in 5.7% with higher-dose sotorasib plus panitumumab and 0% with usual care.", harms);
cb("p156-cb-acne", ae, "Grade 3 or worse treatment-related acneiform dermatitis occurred in 17% with higher-dose sotorasib plus panitumumab and 0% with usual care.", harms);
cb("p156-cb-magnesium", ae, "Grade 3 or worse treatment-related low magnesium occurred in 7.5% with higher-dose sotorasib plus panitumumab and 0% with usual care.", harms);
cb("p156-cb-neutropenia", ae, "Grade 3 or worse treatment-related neutropenia occurred in 0% with higher-dose sotorasib plus panitumumab and 23.5% with usual care.", harms);

export function appendPool156(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
