import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MCRPC } from "./metastatic-prostate/situations";
import { arms as ocular } from "./uveal-melanoma/bindings";
import { cm274Assay } from "./urothelial-treatment/bindings";
import { bladder, cm274, resected, tumourPositive } from "./urothelial-treatment/situations";
import results from "../paper-results-fulltext-pool47-gu-mel-2026-12.json";

// SHA-256 of the Europe PMC fullTextXML responses before parsing.
// PMC13577922 493436629190b922fa9ff256c6ad06614d990f4314c16e7a4861e1f64995b082
// PMC5703947 bf221fb55de9f1357b84541592e3722cffdd197f431e23c4fc7cd70edbddcca3
// PMC11249544 06ea183499b47b213fec8992173a5d75bb4b78342d2807911d7307fb9d27f683
// PMC11687940 1fe6758a59bc3668a4fea7b78baa082bebe3db526ce2e738f59257523f85c61c

const limits = {
  mixed: "The dose-escalation cohort included uveal and other melanomas. A change in lesion size alone does not establish a confirmed response or longer survival.",
  dose: "Patients received different doses without random assignment. The prose lists only dose groups with responses. Some patients changed dose, and the small groups cannot establish a preferred dose.",
  duration: "Only responders contributed. This timing cannot predict the chance of a response for someone starting treatment.",
  pfs: "The analysis was exploratory. The report gives no explicit starting point for the survival clock and no estimate of overall survival.",
  exposure: "Treatment duration and exposure depend on progression, tolerability and time under observation. They cannot establish efficacy.",
  emergent: "Events were counted after treatment began regardless of cause. The underlying disease or other treatments could also contribute.",
  related: "Attribution to DYP688 relied on clinical judgement. The pooled estimate combines different doses and schedules.",
  restart: "Only patients who completed two cycles could contribute. The PSA decline is a biomarker response in a selected group.",
  pilot: "This small interim cohort consisted of initial PSA responders. Follow-up was incomplete and a PSA rise need not coincide with progression on scans.",
  selection: "Patients chose whether to participate or started treatment before the trial opened. The cohorts had different follow-up and treatment was not randomly assigned.",
  focus: "The study pooled treated participants from its randomised and single-arm phases. Response assessment excluded patients who never received melphalan.",
  eligibility: "FOCUS measured time from eligibility and analysed only treated patients. Some eligible patients never received treatment.",
  hepatic: "This exploratory endpoint concerns the liver. Disease outside the liver could progress independently.",
  extent: "Disease extent was recorded at baseline and analysed post hoc. These estimates cannot establish a difference in treatment benefit.",
  responseBias: "This post hoc analysis grouped patients by a future response. Time alive before that response contributes to survival and can bias the comparison.",
  denominator: "The treated group and the safety group used different denominators. Safety follow-up included patients whose perfusion was attempted.",
  dfs: "These medians describe the extended follow-up report. Later follow-up of the same patients updated disease-free survival.",
  positive: "This prespecified population overlaps the full trial. Without a formal interaction test the estimate cannot establish a different benefit by PD-L1 status.",
  interim: "Neither overall survival analysis crossed its prespecified interim boundary. The nominal confidence interval alone cannot establish a survival benefit.",
  bladder: "This exploratory safety subgroup excludes upper tract tumours and untreated participants. The analysis cannot establish a difference in toxicity by primary site.",
  treated: "The exploratory safety analysis included only patients who received study treatment. Attribution of an event to treatment required clinical judgement.",
};

const additions: Record<string, SliceAddition> = {
  "melanoma-io": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      { id: "p47-dyp", trial: "nct05415072", n: 66, description: "Dose-escalation participants with metastatic uveal melanoma or other GNAQ/GNA11-mutant melanomas." },
      { id: "p47-dyp-dose-8-fortnightly", containedIn: "p47-dyp", n: 12, description: "DYP688 8 mg/kg every two weeks", overlapsWith: ["p47-dyp-responders"] },
      { id: "p47-dyp-dose-12-fortnightly", containedIn: "p47-dyp", n: 13, description: "DYP688 12 mg/kg every two weeks", overlapsWith: ["p47-dyp-responders"] },
      { id: "p47-dyp-dose-16-fortnightly", containedIn: "p47-dyp", n: 14, description: "DYP688 16 mg/kg every two weeks", overlapsWith: ["p47-dyp-responders"] },
      { id: "p47-dyp-dose-12-weekly", containedIn: "p47-dyp", n: 5, description: "DYP688 12 mg/kg weekly", overlapsWith: ["p47-dyp-responders"] },
      { id: "p47-dyp-dose-16-weekly", containedIn: "p47-dyp", n: 6, description: "DYP688 16 mg/kg weekly", overlapsWith: ["p47-dyp-responders"] },
      { id: "p47-dyp-responders", n: 13, containedIn: "p47-dyp", description: "Patients with a confirmed response to DYP688." },
    ],
  },
  "metastatic-prostate": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      { id: "p47-pilot-comparison", description: "Adaptive abiraterone pilot plus the contemporaneous continuous-dosing cohort." },
      { id: "p47-pilot", containedIn: "p47-pilot-comparison", n: 11, description: "Initial PSA responders on adaptive abiraterone in the interim report of NCT02415621." },
      { id: "p47-pilot-restart", containedIn: "p47-pilot", n: 4, description: "Patients completing two adaptive cycles" },
    ],
  },
  "uveal-melanoma": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      { id: "p47-focus-only", containedIn: "um-focus", description: "liver-only disease", overlapsWith: ["um-focus-responders"] },
      { id: "p47-focus-extra", containedIn: "um-focus", description: "liver and extrahepatic disease", overlapsWith: ["um-focus-responders"] },
      { id: "p47-focus-partial", containedIn: "um-focus-responders", description: "Best response of partial response" },
      { id: "p47-focus-stable", containedIn: "um-focus", description: "Best response of stable disease" },
      { id: "p47-focus-progression", containedIn: "um-focus", description: "Best response of progressive disease" },
    ],
  },
  "urothelial-treatment": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      { id: "p47-cm-bladder", containedIn: "uro-cm274-safety", description: "Treated patients with a bladder primary" },
    ],
  },
};

const readings: Record<string, [Endpoint, string, keyof typeof limits]> = {
  "p47-dyp-orr": ["objective-response", "In the mixed melanoma cohort, 13 of 66 patients had a confirmed response to DYP688 (19.7%, 95% CI 10.9 to 31.3).", "mixed"],
  "p47-dyp-orr-8-fortnightly": ["objective-response", "In the DYP688 cohort assigned 8 mg/kg every two weeks, 2 of 12 patients had a confirmed response.", "dose"],
  "p47-dyp-orr-12-fortnightly": ["objective-response", "In the DYP688 cohort assigned 12 mg/kg every two weeks, 3 of 13 patients had a confirmed response.", "dose"],
  "p47-dyp-orr-16-fortnightly": ["objective-response", "In the DYP688 cohort assigned 16 mg/kg every two weeks, 5 of 14 patients had a confirmed response.", "dose"],
  "p47-dyp-orr-12-weekly": ["objective-response", "In the DYP688 cohort assigned 12 mg/kg weekly, 2 of 5 patients had a confirmed response.", "dose"],
  "p47-dyp-orr-16-weekly": ["objective-response", "In the DYP688 cohort assigned 16 mg/kg weekly, 1 of 6 patients had a confirmed response.", "dose"],
  "p47-dyp-pd": ["clinical-progression", "In the DYP688 study, 11 of 66 patients had progressive disease.", "mixed"],
  "p47-dyp-stable": ["objective-response", "In the DYP688 study, 41 of 66 patients had stable disease.", "mixed"],
  "p47-dyp-shrink": ["objective-response", "In the DYP688 study, 47 of 66 patients had tumour size reduction.", "mixed"],
  "p47-dyp-control": ["objective-response", "Disease control was reported in 81.8% of the DYP688 cohort.", "mixed"],
  "p47-dyp-duration": ["objective-response", "Among DYP688 responders, median response duration was 10.5 months.", "duration"],
  "p47-dyp-pfs": ["progression-free-survival", "Median progression-free survival with DYP688 was 7.2 months (95% CI 5.3 to 7.8).", "pfs"],
  "p47-dyp-one-year": ["treatment-received", "In the DYP688 study, 21.2% remained on treatment for at least 12 months.", "exposure"],
  "p47-dyp-stopped": ["treatment-discontinuation", "At cutoff, 52 patients (78.8%) had stopped DYP688 for any reason.", "exposure"],
  "p47-dyp-stop-pd": ["treatment-discontinuation", "At cutoff, 45 patients (68.2%) had stopped DYP688 because of disease progression.", "exposure"],
  "p47-dyp-dlt": ["adverse-event", "One of 66 patients had dose-limiting grade 3 hypotension after the first DYP688 infusion.", "dose"],
  "p47-dyp-any": ["adverse-event", "In the DYP688 study, 98.5% had a treatment-emergent adverse event.", "emergent"],
  "p47-dyp-related": ["adverse-event", "Investigators attributed an adverse event to DYP688 in 90.9% of patients.", "related"],
  "p47-dyp-calcium": ["adverse-event", "Investigators attributed hypercalcaemia to DYP688 in 19 patients (28.8%).", "related"],
  "p47-dyp-dry-mouth": ["adverse-event", "Investigators attributed dry mouth to DYP688 in 15 patients (22.7%).", "related"],
  "p47-dyp-fatigue": ["adverse-event", "Investigators attributed fatigue to DYP688 in 15 patients (22.7%).", "related"],
  "p47-dyp-oedema": ["adverse-event", "Investigators attributed peripheral oedema to DYP688 in 12 patients (18.2%).", "related"],
  "p47-dyp-anaemia": ["adverse-event", "Investigators attributed anaemia to DYP688 in 10 patients (15.2%).", "related"],
  "p47-dyp-ast": ["adverse-event", "Investigators attributed increased aspartate aminotransferase to DYP688 in 8 patients (12.1%).", "related"],
  "p47-dyp-constipation": ["adverse-event", "Investigators attributed constipation to DYP688 in 8 patients (12.1%).", "related"],
  "p47-dyp-alt": ["adverse-event", "Investigators attributed increased alanine aminotransferase to DYP688 in 7 patients (10.6%).", "related"],
  "p47-dyp-epistaxis": ["adverse-event", "Investigators attributed epistaxis to DYP688 in 7 patients (10.6%).", "related"],
  "p47-dyp-congestion": ["adverse-event", "Investigators attributed nasal congestion to DYP688 in 7 patients (10.6%).", "related"],
  "p47-dyp-asthenia": ["adverse-event", "Investigators attributed asthenia to DYP688 in 6 patients (9.1%).", "related"],
  "p47-dyp-phosphate": ["adverse-event", "Investigators attributed hypophosphataemia to DYP688 in 6 patients (9.1%).", "related"],
  "p47-dyp-nausea": ["adverse-event", "Investigators attributed nausea to DYP688 in 6 patients (9.1%).", "related"],
  "p47-dyp-platelets": ["adverse-event", "Investigators attributed thrombocytopenia to DYP688 in 6 patients (9.1%).", "related"],
  "p47-dyp-serious": ["adverse-event", "Serious events occurred in 39.4% of patients during the DYP688 study.", "emergent"],
  "p47-dyp-severe": ["adverse-event", "Serious events of grade 3 or higher occurred in 31.8% of the DYP688 cohort.", "emergent"],
  "p47-dyp-serious-related": ["adverse-event", "Investigators attributed serious events to DYP688 in 6.1% of patients.", "related"],
  "p47-dyp-stop-ae": ["treatment-discontinuation", "No patient stopped DYP688 because of an adverse event.", "related"],
  "p47-dyp-reduce": ["adverse-event", "Treatment-related events led to DYP688 dose reduction in 3 of 66 patients.", "related"],
  "p47-dyp-interrupt": ["adverse-event", "Treatment-related events led to DYP688 interruption in 8 patients (12.1%).", "related"],

  "p47-pilot-restart": ["psa-response", "All 4 patients who completed two adaptive cycles had a PSA decline greater than 50% when abiraterone was restarted.", "restart"],
  "p47-pilot-ongoing": ["treatment-received", "At the interim report, 10 of 11 patients remained in the adaptive abiraterone trial.", "pilot"],
  "p47-pilot-psa": ["psa-response", "PSA progression occurred in 3 of 11 patients on adaptive abiraterone.", "pilot"],
  "p47-pilot-discord": ["psa-response", "In the adaptive abiraterone pilot, 2 of 11 patients had PSA progression without radiographic progression.", "pilot"],
  "p47-pilot-toxicity": ["treatment-discontinuation", "None of the 11 patients had a grade 2 or higher event requiring discontinuation of abiraterone and prednisone.", "pilot"],
  "p47-pilot-exposure": ["treatment-received", "The adaptive cohort received an average of 47% of the cumulative abiraterone dose expected with continuous dosing.", "exposure"],
  "p47-pilot-quarter": ["treatment-received", "In the pilot, 3 of 11 patients received less than 25% of the standard cumulative abiraterone dose.", "exposure"],
  "p47-pilot-progression": ["clinical-progression", "Both PSA and radiographic progression were observed in 1 of 11 adaptive and 14 of 16 contemporaneous continuous abiraterone patients.", "selection"],
  "p47-pilot-psa-time": ["psa-response", "Median time to PSA progression was unreached on adaptive abiraterone and 9 months in the contemporaneous continuous-dosing cohort.", "selection"],
  "p47-pilot-scan-time": ["clinical-progression", "Median time to radiographic progression was unreached on adaptive abiraterone and 14 months in the contemporaneous continuous-dosing cohort.", "selection"],

  "p47-focus-cr": ["complete-response", "In FOCUS, 7.7% of patients treated with melphalan perfusion had complete response as their best response.", "focus"],
  "p47-focus-pr": ["objective-response", "In FOCUS, 28.6% of patients treated with melphalan perfusion had partial response as their best response.", "focus"],
  "p47-focus-sd": ["objective-response", "In FOCUS, 37.4% of patients treated with melphalan perfusion had stable disease as their best response.", "focus"],
  "p47-focus-control": ["objective-response", "Disease control was reported in 73.6% of treated FOCUS patients (95% CI 63.35 to 82.31).", "focus"],
  "p47-focus-os": ["overall-survival", "In FOCUS, median overall survival from eligibility was 20.5 months (95% CI 16.79 to 25.26).", "eligibility"],
  "p47-focus-os-1": ["overall-survival", "Estimated overall survival in FOCUS was 80% at 1 year after eligibility.", "eligibility"],
  "p47-focus-os-2": ["overall-survival", "Estimated overall survival in FOCUS was 43% at 2 years after eligibility.", "eligibility"],
  "p47-focus-pfs": ["progression-free-survival", "Median progression-free survival in FOCUS was 9 months (95% CI 6.34 to 11.56).", "eligibility"],
  "p47-focus-hepatic-pfs": ["progression-free-survival", "Median hepatic progression-free survival in FOCUS was 13.9 months (95% CI 9.30 to 16.66).", "hepatic"],
  "p47-focus-hepatic-orr": ["objective-response", "The hepatic objective response rate in FOCUS was 41.8% (95% CI 31.50 to 52.57).", "hepatic"],
  "p47-focus-response-time": ["objective-response", "Median time to objective response among FOCUS responders was 3.3 months.", "duration"],
  "p47-focus-only-orr": ["objective-response", "In FOCUS patients with liver-only disease, the objective response rate was 37.5%.", "extent"],
  "p47-focus-only-pfs": ["progression-free-survival", "In FOCUS patients with liver-only disease, median progression-free survival was 9.3 months.", "extent"],
  "p47-focus-extra-orr": ["objective-response", "In FOCUS patients with liver and extrahepatic disease, the objective response rate was 33.3%.", "extent"],
  "p47-focus-extra-pfs": ["progression-free-survival", "In FOCUS patients with liver and extrahepatic disease, median progression-free survival was 6.2 months.", "extent"],
  "p47-focus-os-partial": ["overall-survival", "Among FOCUS patients whose best response was partial response, median overall survival was 28.2 months.", "responseBias"],
  "p47-focus-os-stable": ["overall-survival", "Among FOCUS patients whose best response was stable disease, median overall survival was 19.3 months.", "responseBias"],
  "p47-focus-os-progression": ["overall-survival", "Among FOCUS patients whose best response was progressive disease, median overall survival was 12 months.", "responseBias"],
  "p47-focus-complete": ["treatment-received", "In FOCUS, 37.4% of treated patients completed all six cycles of melphalan perfusion.", "exposure"],
  "p47-focus-stop-pd": ["treatment-discontinuation", "Disease progression was the primary reason for stopping treatment for 28.6% of treated FOCUS patients.", "exposure"],
  "p47-focus-stop-treated": ["treatment-discontinuation", "Adverse events were the main reason for stopping treatment for 18.7% of treated FOCUS patients.", "denominator"],
  "p47-focus-severe-any": ["adverse-event", "In the FOCUS safety population, 81.1% had grade 3 or 4 adverse events.", "emergent"],
  "p47-focus-severe-platelets": ["adverse-event", "In the FOCUS safety population, 54.7% had grade 3 or 4 thrombocytopenia.", "emergent"],
  "p47-focus-severe-wbc": ["adverse-event", "In the FOCUS safety population, 33.7% had grade 3 or 4 leukopenia.", "emergent"],
  "p47-focus-severe-anaemia": ["adverse-event", "In the FOCUS safety population, 32.6% had grade 3 or 4 anaemia.", "emergent"],
  "p47-focus-severe-neutrophils": ["adverse-event", "In the FOCUS safety population, 29.5% had grade 3 or 4 neutropenia.", "emergent"],
  "p47-focus-any-platelets": ["adverse-event", "In the FOCUS safety population, 65.3% had thrombocytopenia of any grade.", "emergent"],
  "p47-focus-any-anaemia": ["adverse-event", "In the FOCUS safety population, 63.2% had anaemia of any grade.", "emergent"],
  "p47-focus-any-nausea": ["adverse-event", "In the FOCUS safety population, 56.8% had nausea of any grade.", "emergent"],
  "p47-focus-any-fatigue": ["adverse-event", "In the FOCUS safety population, 53.7% had fatigue of any grade.", "emergent"],
  "p47-focus-any-wbc": ["adverse-event", "In the FOCUS safety population, 46.3% had leukopenia of any grade.", "emergent"],
  "p47-focus-any-neutrophils": ["adverse-event", "In the FOCUS safety population, 34.7% had neutropenia of any grade.", "emergent"],
  "p47-focus-any-vomiting": ["adverse-event", "In the FOCUS safety population, 34.7% had vomiting of any grade.", "emergent"],
  "p47-focus-any-alt": ["adverse-event", "In the FOCUS safety population, 31.6% had increased alanine aminotransferase of any grade.", "emergent"],
  "p47-focus-stop-safety": ["treatment-discontinuation", "In the FOCUS safety population, 17.9% discontinued treatment because of treatment-emergent events.", "denominator"],
  "p47-focus-pfs-6-months": ["progression-free-survival", "Estimated progression-free survival in FOCUS was 65% at 6 months from eligibility (95% CI 54 to 74).", "eligibility"],
  "p47-focus-pfs-1-years": ["progression-free-survival", "Estimated progression-free survival in FOCUS was 38% at 1 year from eligibility (95% CI 27 to 48).", "eligibility"],

  "p47-cm-dfs": ["disease-free-survival", "At this update, median disease-free survival was 22 months with nivolumab and 10.9 months with placebo.", "dfs"],
  "p47-cm-positive-dfs": ["disease-free-survival", "With tumour PD-L1 expression of at least 1%, median disease-free survival was 52.6 months with nivolumab and 8.4 months with placebo.", "positive"],
  "p47-cm-os": ["overall-survival", "At interim analysis, median overall survival was 69.5 months with nivolumab and 50.1 months with placebo, without meeting the prespecified significance boundary.", "interim"],
  "p47-cm-positive-os": ["overall-survival", "With tumour PD-L1 expression of at least 1%, neither arm reached median overall survival at this interim analysis.", "interim"],
  "p47-cm-positive-hr": ["overall-survival", "With tumour PD-L1 expression of at least 1%, the interim overall survival hazard ratio was 0.56 for nivolumab versus placebo (95% CI 0.36 to 0.86), without crossing the planned significance boundary.", "interim"],
  "p47-cm-all-any": ["adverse-event", "Among all treated patients, any-grade treatment-related adverse events occurred in 78.6% with nivolumab and 56% with placebo.", "treated"],
  "p47-cm-all-severe": ["adverse-event", "Among all treated patients, grade 3 or 4 treatment-related adverse events occurred in 18.2% with nivolumab and 7.2% with placebo.", "treated"],
  "p47-cm-bladder-any": ["adverse-event", "Among treated patients with a bladder primary, any-grade treatment-related adverse events occurred in 80.1% with nivolumab and 56% with placebo.", "bladder"],
  "p47-cm-bladder-severe": ["adverse-event", "Among treated patients with a bladder primary, grade 3 or 4 treatment-related adverse events occurred in 17.3% with nivolumab and 5.8% with placebo.", "bladder"],
};

type Arm = Omit<ResultBindingInput, "result" | "endpoint"> & { situation: Situation };

function treatment(pmid: string, cohort: string): [string, Arm] {
  if (pmid === "42443515") {
    // The pooled report includes non-uveal primaries. DYP688 has a trial record but no drug record.
    const situation: Situation = { cancer: "melanoma", clinicalStage: ["IV"] };
    const dose = additions["melanoma-io"].cohorts.find(c => c.id === cohort && cohort.startsWith("p47-dyp-dose-"));
    return ["melanoma-io", {
      situation, population: situation, intervention: [{ kind: "strategy", id: "dyp688-dose-escalation" }],
      regimen: dose?.description ?? "DYP688 monotherapy in the dose-escalation study", comparatorKind: "none",
    }];
  }
  if (pmid === "29180633") {
    const compared = cohort === "p47-pilot-comparison";
    return ["metastatic-prostate", {
      situation: MCRPC, population: MCRPC, intervention: ["abiraterone", { kind: "strategy", id: "psa-guided-cycling" }],
      comparator: compared ? ["abiraterone", { kind: "strategy", id: "continuous-dosing" }] : [],
      comparatorKind: compared ? "active" : "none", regimen: "PSA-guided adaptive abiraterone with prednisone",
    }];
  }
  if (pmid === "38704501") {
    const situation: Situation = { ...ocular.focus.population,
      ...(cohort === "p47-focus-only" && { umLiverSpread: ["liver-only"] }),
      ...(cohort === "p47-focus-extra" && { umLiverSpread: ["liver-predominant"] }),
    };
    return ["uveal-melanoma", { ...ocular.focus, situation, population: situation }];
  }
  if (pmid !== "39393026") throw new Error("Unknown Pool 47 paper " + pmid);
  const positive = cohort === "uro-cm274-positive";
  const mibc = cohort === "p47-cm-bladder";
  const situation = positive ? tumourPositive : mibc ? { ...resected, ...bladder } : resected;
  return ["urothelial-treatment", {
    situation, population: cm274.map(s => ({ ...s, ...(mibc && bladder),
      ...(positive && { pdl1TumourCells: tumourPositive.pdl1TumourCells }) })),
    intervention: ["nivolumab"], comparatorKind: "placebo", ...(positive && { assay: cm274Assay }),
  }];
}

for (const [pmid, rows] of Object.entries(results)) {
  for (const row of rows) {
    const { id: result, cohort } = row;
    const [endpoint, statement, caveat] = readings[result];
    const [name, { situation, ...arm }] = treatment(pmid, cohort);
    const slice = additions[name];
    const limit = limits[caveat];
    const single = arm.comparatorKind === "none";
    const safety = row.endpointType === "safety";
    const observational = row.groupBasis === "received-treatment";
    const subgroup = "subgroup" in row && row.subgroup;
    const inference = single ? "single-arm" : observational ? "observational-comparison"
      : safety ? "rate-description" : subgroup ? "randomized-subgroup" : "randomized-comparison";
    const applicability: Record<string, string> = {};
    if (subgroup && !("prespecified" in subgroup && subgroup.prespecified)) applicability.subgroup = limit;
    if ("analysis" in row && (row.analysis === "post-hoc" || row.analysis === "exploratory")) applicability.analysis = limit;
    if ("maturity" in row && row.maturity && "final" in row.maturity && row.maturity.final === false) applicability.immature = limit;

    slice.bindings.push({ result, endpoint, ...arm });
    const id = result + "-claim";
    slice.claims.push({
      id, situation, statement, intervention: arm.intervention, comparator: arm.comparator, regimen: arm.regimen,
      assay: arm.assay, outcome: { endpoint }, kind: safety ? "safety" : single || observational ? "rate" : "effect",
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    slice.defeaters.push({
      id: result + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single || observational ? "open" : "residual",
      statement: (single ? "There was no control group for this estimate. " : "") + limit,
    });
  }
}

export function appendPool47(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    cohorts: [...slice.cohorts, ...extra.cohorts],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
