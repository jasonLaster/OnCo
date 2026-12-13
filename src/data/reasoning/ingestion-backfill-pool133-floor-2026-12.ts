import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool133-floor-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { AFTER_ARPI, DE_NOVO, PSMA_BEFORE_TAXANE, SYNCHRONOUS_LOW_VOLUME } from "./metastatic-prostate/situations";

// SHA-256 of the PMC JATS responses before parsing.
// PMC9173627  f2b0aa22287b6377a89d5038c6a97efb5e2f0d754d8d01dacb0e30014dff55c8
// PMC11745944 cda627677c173100a3962ab9a0924cc191a75200e7247834e2fd5fb0002c4303
// PMC12399216 09882abf69b93770dc193548445098d589e502ecb101e911a89e55fa18798798
// PMC4648090  6cd59a48e70abb60d543d6fcbb199382e2fa33ca92fe03ff20b057dac3daa443

type Row = {
  id?: string; kind: string; endpoint?: string; estimate?: number; cohort?: string;
  subgroup?: unknown; source: { text: string; location?: string }; groups?: { group: string; median?: number; numerator?: number }[];
};

// Six medians, ratios or counts already have anonymous rows. Keep their
// position and model details. Only overlay the verified read on an exact match.
const existing: Record<string, [number, string]> = {
  "p133-st-low-hr": [3, "Low metastatic burden | 0.64"],
  "p133-st-high-hr": [6, "High metastatic burden | 1.11"],
  "p133-pf-median": [1, "Median OS was 24.48 months"],
  "p133-pf-deaths": [2, "At the time of the final OS analysis, 299 deaths"],
  "p133-ic-os": [0, "Overall survival; Median overall survival"],
  "p133-ic-pfs": [6, "Progression-free survival; Median progression-free survival"],
};

export function supplementPool133(byPmid: Record<string, unknown[]>) {
  for (const [pmid, records] of Object.entries(batch)) {
    const rows = byPmid[pmid] as Row[];
    for (const record of records) {
      const match = existing[record.id];
      if (!match) {
        rows.push(record);
        continue;
      }
      const [index, prefix] = match;
      const old = rows[index];
      const next: Row = record;
      if (old.id || old.kind !== next.kind || old.endpoint !== next.endpoint || !old.source.text.startsWith(prefix)
        || old.estimate !== next.estimate || old.groups?.length !== next.groups?.length || old.groups?.some((g, i) =>
          g.group !== next.groups?.[i]?.group || g.median !== next.groups?.[i]?.median || g.numerator !== next.groups?.[i]?.numerator)) {
        throw new Error("Changed legacy result for " + record.id);
      }
      rows[index] = { ...old, ...record };
    }
  }

  // SPLASH Methods explicitly starts both survival clocks at enrolment.
  // The ICON7 article gives a scan schedule but does not define the survival clocks.
  for (const pmid of ["35671327", "26115797", "40680993", "39839782"]) {
    const rows = byPmid[pmid] as Row[];
    byPmid[pmid] = rows.map(row => {
      if (row.id === "splash-lead-os" || row.id === "wave9h-splash-rpfs-median") return { ...row, timeOrigin: "registration" };
      if (row.id === "stampede-local-later-os") return { ...row, timeOrigin: "randomization", supersedes: "stampede-local-early-os" };
      if (row.id) return row;
      if (pmid === "40680993" && row.endpoint?.startsWith("Overall survival adjusted for protocol crossover")) {
        return { ...row, cohort: "psmafore-itt", timeOrigin: "randomization" };
      }
      if (pmid === "35671327" && row.source.location === "Table 2" && row.endpoint?.includes("survival")) {
        const cohort = row.source.text.startsWith("Low metastatic burden") ? "p133-st-low"
          : row.source.text.startsWith("High metastatic burden") ? "p133-st-high" : "stampede-local-early-os-cohort";
        return { ...row, cohort, timeOrigin: "randomization" };
      }
      if (pmid === "26115797" && row.source.location === "Table 1" && row.endpoint?.includes("survival")) {
        return { ...row, cohort: row.subgroup ? "icon7-high" : "icon7-itt" };
      }
      return row;
    });
  }
}

const prostate: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p133-st-low", trial: "stampede", containedIn: "stampede-local-early-os-cohort", n: 819, description: "STAMPEDE low metastatic burden on conventional imaging at entry." },
    { id: "p133-st-high", trial: "stampede", containedIn: "stampede-local-early-os-cohort", n: 1120, description: "STAMPEDE high metastatic burden on conventional imaging at entry." },
    { id: "p133-st-weekly", trial: "stampede", containedIn: "stampede-local-early-os-cohort", n: 980, description: "Weekly radiotherapy nominated before randomisation, including controls." },
    { id: "p133-st-daily", trial: "stampede", containedIn: "stampede-local-early-os-cohort", n: 1081, description: "Daily radiotherapy nominated before randomisation, including controls." },
    { id: "p133-st-safety", trial: "stampede", containedIn: "stampede-local-early-os-cohort", description: "At least one follow-up assessment, grouped by receipt of prostate radiotherapy within one year. Available assessments vary by visit." },
    { id: "p133-pf-died", trial: "psmafore", containedIn: "psmafore-itt", n: 299, description: "PSMAfore participants who died by the final survival analysis." },
    { id: "p133-pf-exposure", trial: "psmafore", containedIn: "psmafore-initial-ae-cohort", n: 165, description: "PSMAfore participants who received five or six administrations of lutetium therapy." },
    { id: "p133-pf-mouth", trial: "psmafore", containedIn: "psmafore-initial-ae-cohort", n: 138, description: "PSMAfore participants with a dry mouth event under the grouped safety definition on lutetium therapy." },
  ],
};
const ovarian: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [{ id: "p133-ic-safety", trial: "gog-0218-icon7", containedIn: "icon7-itt", description: "ICON7 safety analysis summarised in the final survival report. The safety paragraph gives counts and percentages without denominators." }],
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & { slice: SliceAddition; population: Situation };
const st: Design = {
  slice: prostate, population: DE_NOVO, intervention: [{ kind: "radiotherapy", id: "prostate-radiotherapy" }],
  comparator: [{ kind: "strategy", id: "standard-care" }], comparatorKind: "active",
};
const low = { ...st, population: SYNCHRONOUS_LOW_VOLUME };
const high: Design = { ...st, population: { ...DE_NOVO, metastaticVolume: ["high"] } };
const sp: Design = {
  slice: prostate, population: { ...AFTER_ARPI, psmaPet: ["positive"] },
  intervention: [{ kind: "strategy", id: "lutetium-177-pnt2002-radioligand-therapy" }], comparator: [], comparatorKind: "none",
};
const pf: Design = {
  slice: prostate, population: PSMA_BEFORE_TAXANE,
  intervention: ["pluvicto"], comparator: ["abiraterone", "enzalutamide"], comparatorKind: "active",
};
const lutetium: Design = { ...pf, comparator: [], comparatorKind: "none" };
const ic: Design = {
  slice: ovarian, population: { cancer: "ovarian", clinicalStage: ["I", "II", "III", "IV"] },
  intervention: ["bevacizumab"], comparator: [], comparatorKind: "observation",
};

const os = "overall-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";
const pfs = "progression-free-survival";
const counts = "These counts do not account for censoring or estimate the chance of dying by a fixed time.";
const burden = "The team classified baseline scans retrospectively. Some participants could not be classified. The result applies to this burden group on conventional imaging.";
const schedule = "The schedule was nominated before randomisation. This exploratory comparison cannot establish whether one schedule works better than the other.";
const asTreated = "Safety groups reflect radiotherapy received within a year. Treatment selection and missing assessments may affect the comparison.";
const toxicity = "The lead-in was small. Events can overlap and the investigators’ attribution cannot establish causation or rule out uncommon harms.";
const rates = "Exposure differed between arms. The denominator is time on treatment, so these rates cannot be read as percentages of patients.";
const dose = "Receiving later doses selects patients who stayed on treatment. The two periods differ in length and include the same people.";
const mouth = "The grouped dry mouth definition includes related terms. The reported categories do not account for every affected participant.";
const earlier = "The final report summarises earlier safety data. It gives no arm denominators here, and the figures exclude events first reported during extended follow-up.";
const hazards = "The hazards changed over time. A median describes one point on each curve and cannot capture the full course of follow-up.";

type Reading = [string, Design, Endpoint, string, string];
const readings: Reading[] = [
  ["st-deaths", st, os, "STAMPEDE recorded 574 deaths among 1,032 men assigned prostate radiotherapy and 609 among 1,029 assigned standard care alone.", counts],
  ["st-low-hr", low, os, "With low metastatic burden, adding prostate radiotherapy improved overall survival in STAMPEDE (adjusted hazard ratio 0.64).", burden],
  ["st-high-hr", high, os, "With high metastatic burden, STAMPEDE found no clear survival benefit from prostate radiotherapy (adjusted hazard ratio 1.11).", burden + " The interval includes no difference."],
  ["st-low-median", low, os, "With low metastatic burden, median survival was 85.5 months with prostate radiotherapy and 63.6 months with standard care alone.", burden],
  ["st-high-median", high, os, "With high metastatic burden, median survival was 38.8 months with prostate radiotherapy and 41.2 months with standard care alone.", burden],
  ["st-weekly", st, os, "Among men nominated for weekly treatment, median survival was 49.9 months with prostate radiotherapy and 52.2 months with standard care alone.", schedule],
  ["st-daily", st, os, "Among men nominated for daily treatment, median survival was 55.5 months with prostate radiotherapy and 47.8 months with standard care alone.", schedule],
  ["st-severe", st, ae, "Over follow-up, 45% of men who received prostate radiotherapy within a year and 44% of those who did not had an adverse event of grade 3 to 5.", asTreated],
  ["st-two", st, ae, "At two years, 54 of 395 men in the radiotherapy group and 52 of 320 in the standard care group had a grade 3 to 5 adverse event.", asTreated],
  ["st-four", st, ae, "At four years, 29 of 225 men in the radiotherapy group and 12 of 133 in the standard care group had a grade 3 to 5 adverse event.", asTreated],
  ["sp-complete", sp, "complete-response", "Central review confirmed a complete response in 2 of 10 SPLASH lead-in participants with evaluable disease.", "Only participants with evaluable disease at baseline contributed. Response does not establish longer survival."],
  ["sp-psa", sp, "psa-response", "Repeat testing confirmed a PSA fall of at least half in 9 of 26 evaluable participants in the SPLASH lead-in.", "A PSA response does not establish a survival benefit. One participant lacked a follow-up measurement."],
  ["sp-cycles", sp, "treatment-received", "In the SPLASH lead-in, 19 of 27 participants completed all four planned cycles.", "Participants stopped for several reasons including progression and withdrawal. Completion cannot isolate tolerability."],
  ["sp-marrow-all", sp, ae, "Blood cell suppression occurred in 8 of 27 SPLASH lead-in participants.", toxicity],
  ["sp-marrow-related", sp, ae, "Investigators attributed blood cell suppression to treatment in 5 of 27 SPLASH lead-in participants.", toxicity],
  ["pf-median", pf, os, "Final median survival in PSMAfore was 24.48 months with lutetium therapy and 23.13 months with a change of hormone therapy.", "Many participants changed from the control treatment to lutetium therapy. The randomised analysis did not establish longer survival."],
  ["pf-deaths", pf, os, "At the final PSMAfore analysis, 142 of 234 participants assigned lutetium therapy and 157 of 234 assigned a change of hormone therapy had died.", counts],
  ["pf-cause", pf, "prostate-cancer-mortality", "Prostate cancer accounted for 115 of 142 deaths in the lutetium group and 130 of 157 deaths in the hormone therapy group.", "This analysis includes only people who died. It cannot estimate the risk of dying from prostate cancer among everyone randomised."],
  ["pf-chemo", pf, "treatment-received", "After stopping assigned treatment, 130 of 234 participants in the lutetium group and 121 of 234 in the hormone therapy group received chemotherapy.", "Subsequent treatment was not randomly assigned. Fitness and disease progression could influence access to chemotherapy."],
  ["pf-early", lutetium, ae, "Among participants who received five or six doses, 48 of 165 had a blood-related adverse event during the first four administrations.", dose],
  ["pf-late", lutetium, ae, "Among participants who received five or six doses, 37 of 165 had a blood-related adverse event during the later administrations.", dose],
  ["pf-mouth-resolved", lutetium, ae, "Dry mouth had resolved in 67 of 138 affected participants on lutetium therapy.", mouth],
  ["pf-mouth-recovering", lutetium, ae, "Dry mouth was resolving in 11 of 138 affected participants on lutetium therapy.", mouth],
  ["pf-mouth-ongoing", lutetium, ae, "Dry mouth was ongoing in 59 of 138 affected participants on lutetium therapy.", mouth],
  ["ic-deaths", ic, os, "At final follow-up, 362 of 764 women assigned bevacizumab with chemotherapy and 352 of 764 assigned chemotherapy alone had died.", counts],
  ["ic-os", ic, os, "Median overall survival was 58 months with bevacizumab and chemotherapy and 58.6 months with chemotherapy alone.", hazards],
  ["ic-pfs", ic, pfs, "Median progression-free survival was 19.9 months with bevacizumab and chemotherapy and 17.5 months with chemotherapy alone.", hazards + " The updated comparison was not statistically significant."],
  ["ic-pfs-update", ic, pfs, "The number of progressions or deaths rose from 759 at the primary analysis to 1080 with longer follow-up.", "The two analyses follow the same participants. The standard arm percentage in the table does not agree with its count and randomised denominator."],
  ["ic-clot", ic, ae, "Grade 3 or worse blood clots occurred in 7% with added bevacizumab and 3% with chemotherapy alone.", earlier],
  ["ic-bp", ic, ae, "Grade 2 or worse high blood pressure occurred in 18% with added bevacizumab and 2% with chemotherapy alone.", earlier],
  ["ic-bleed", ic, ae, "Grade 1 to 2 bleeding from skin or mucous membranes occurred in 36% with added bevacizumab and 7% with chemotherapy alone.", earlier],
  ["ic-perforation", ic, ae, "The trial reported 10 grade 3 or worse gastrointestinal perforations with added bevacizumab and 3 with chemotherapy alone.", earlier],
];

// Table 4 separates all treatment-emergent events from the subset attributed
// to treatment. Both columns refer to the same participants.
const splashEvents: [string, Endpoint, string, string][] = [
  ["any", ae, "had an adverse event", "had an event attributed to treatment"],
  ["severe", ae, "had a grade 3 or higher event", "had a grade 3 or higher event attributed to treatment"],
  ["serious", ae, "had a serious adverse event", "had a serious event attributed to treatment"],
  ["stop", stop, "stopped treatment after an adverse event", "stopped because of an event attributed to treatment"],
  ["delay", ae, "had an event that prompted a planned delay", "had a planned delay for an event attributed to treatment"],
  ["fatal", ae, "had a fatal adverse event", "had a fatal event attributed to treatment"],
];
for (const [key, endpoint, all, related] of splashEvents) {
  for (const [suffix, text] of [["", all], ["-related", related]]) {
    const id = "sp-" + key + suffix;
    const row = batch["39839782"].find(r => r.id === "p133-" + id)!;
    const g = row.groups[0];
    readings.push([id, sp, endpoint, "In the SPLASH lead-in, " + g.numerator + " of " + g.denominator + " participants " + text + ".", toxicity]);
  }
}

const exposure: [string, string][] = [
  ["any", "adverse events of any grade"], ["severe", "grade 3 or higher adverse events"],
  ["serious", "serious adverse events"], ["stop", "discontinuation due to adverse events"],
  ["adjust", "dose adjustment due to adverse events"], ["interrupt", "dose interruption due to adverse events"],
];
for (const [key, term] of exposure) {
  const id = "pf-" + key;
  const row = batch["40680993"].find(r => r.id === "p133-" + id)!;
  const [drug, control] = row.groups;
  if (!("rate" in drug && "rate" in control)) throw new Error("Missing PSMAfore rates " + id);
  readings.push([id, pf, key === "stop" ? stop : ae,
    "PSMAfore rates for " + term + " were " + drug.rate + " with lutetium therapy and " + control.rate + " with a change of hormone therapy per 100 patient-treatment years.", rates]);
}

type Readout = {
  id: string; kind: string; groupBasis: string; endpointType: string; analysis?: string;
  subgroup?: unknown; timeOrigin?: string;
};
const results = new Map<string, Readout>();
for (const rows of Object.values(batch)) for (const row of rows) results.set(row.id, row);
const firstCut = "p133-ic-pfs-first";
ovarian.bindings.push({ result: firstCut, population: ic.population, intervention: ic.intervention, comparator: [], comparatorKind: "observation", endpoint: pfs });
for (const [key, design, endpoint, statement, limit] of readings) {
  const result = "p133-" + key;
  const row = results.get(result);
  if (!row) throw new Error("Missing or repeated Pool 133 reading " + result);
  results.delete(result);
  const { slice, population, comparatorKind, ...contrast } = design;
  const single = row.groupBasis === "single-group";
  const safety = row.endpointType === "safety";
  const relative = row.kind === "relative-effect";
  const id = result + "-claim";
  const applicability: Record<string, string> = {};
  if (row.subgroup) applicability.subgroup = limit;
  if (row.analysis === "exploratory") applicability.analysis = limit;
  if (key === "st-high-hr") applicability.imprecise = limit;
  slice.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  const evidence: NonNullable<ClaimInput["evidence"]> = [{
    result, direction: "supports", applicability,
    inference: single ? "single-arm" : relative ? "randomized-subgroup"
      : row.groupBasis === "received-treatment" ? "observational-comparison" : "rate-description",
  }];
  if (key === "ic-pfs-update") {
    evidence.push({
      result: firstCut, direction: "supports", inference: "rate-description",
      overlapNote: "The later total includes the events at the primary analysis.",
      applicability: { superseded: "The extended analysis replaces this earlier count from the same trial." },
    });
  }
  slice.claims.push({
    id, situation: population, statement, ...contrast, kind: safety ? "safety" : relative ? "effect" : "rate",
    outcome: { endpoint, ...(row.timeOrigin === "randomization" && { timeOrigin: "randomization" as const }) }, evidence,
  });
  slice.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: single ? "This analysis has no control group. " + limit : limit,
  });
}
if (results.size !== 1 || !results.has(firstCut)) throw new Error("Unmapped Pool 133 results");

// Retain the historical readings and their identifiers. Cite the follow-up
// alongside each earlier estimate so the old cut never stands on its own.
function withFollowUp(claim: ClaimInput): ClaimInput {
  const stampede = claim.id === "report-stampede-local-early-os";
  if (!stampede && claim.id !== "report-psmafore-initial-os") return claim;
  const earlierLine = claim.evidence![0];
  const note = "The final analysis updated this estimate in the same participants.";
  const applicability: Record<string, string> = {};
  if (stampede) applicability.imprecise = "The final confidence interval includes no difference.";
  return {
    ...claim,
    statement: claim.statement + (stampede
      ? " The longer follow-up also found no clear benefit across all burdens."
      : " The final medians were 24.48 and 23.13 months, respectively."),
    evidence: [{
      result: stampede ? "stampede-local-later-os" : "p133-pf-median",
      direction: "supports", inference: earlierLine.inference,
      applicability,
    }, {
      ...earlierLine, overlapNote: note, applicability: { ...earlierLine.applicability, superseded: note },
    }],
  };
}

export function appendPool133(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = name === "metastatic-prostate" ? prostate : name === "ovarian-maintenance" ? ovarian : undefined;
  if (!extra) return;
  const claims = extra === prostate ? (slice.claims as readonly ClaimInput[]).map(withFollowUp) : slice.claims;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
