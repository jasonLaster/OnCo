import results from "../paper-results-fulltext-pool90-unread-2026-12.json";
import type { Endpoint, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 before parsing.
// PMC6007752 14a0f644ae784837171200d711e80f56ad31b6d0644e09d3022a83f464673fdf
// PMC7408501 d508d5d2b0d541476fedf218da59d1f2a23b5102a24f28ba626bfce020e91466
// PMC5604935 2e722d00ca9873c90ca606969a9d8f65d747fb8dff1d3417943051bd5b08a689
// PMC10667102 ba880b3c3a58b68dd8040348b283cee778f6a0ba3d385bf9388ff473673bd81b

const limits = {
  paired: "Each person served as their own control. Cooling was always on the dominant side and the trial could not separate cooling from differences between sides.",
  thermal: "The analysis excluded abnormal baseline tests separately for each site and sense. The small paired samples leave the size of the difference uncertain.",
  pnq: "Participants knew which side was cooled. Interference with daily activities may also depend on handedness.",
  exposure: "The analysis used the uncooled side only. Dose delays and illness could affect both exposure and symptoms. This was not a test of interaction with cooling.",
  visit: "Follow-up after chemotherapy was unplanned and limited to people who returned.",
  cycle: "The investigators counted events per person-cycle. A person could contribute several cycles.",
  ice: "People with conditions such as Raynaud’s symptoms were excluded. Tolerability in this selected group may differ elsewhere.",
  invite: "Randomisation tested the offer of a procedure. Uptake was incomplete and one year of diagnostic follow-up cannot establish prevention of cancer deaths.",
  cluster: "These estimates separate the two allocation methods. Agreement in direction does not establish an interaction or rule out differences between settings.",
  choose: "People accepting the invitation may have had more troublesome reflux. Their diagnostic yield does not apply to everyone invited.",
  repeat: "Local capacity affected access to repeat testing. A low-confidence negative sample may miss disease.",
  scope: "Only participants testing positive and then undergoing endoscopy contribute here. This cannot estimate sensitivity in those testing negative.",
  metaplasia: "The investigators excluded isolated intestinal metaplasia without visible columnar epithelium from the definition of Barrett’s.",
  stage: "There were few cancers. Detecting earlier stages can reflect lead time and does not demonstrate improved survival.",
  survey: "Only respondents who swallowed the device contributed. People declining testing may have had a different experience.",
  severity: "Percentages are conditional on reported events. Nurses graded severity by telephone. Seriousness used a separate regulatory definition and does not establish causation.",
  device: "The denominator is people who swallowed the device. These reports do not establish whether testing caused each event.",
  death: "This describes only the few patients with cancer in usual care. No comparative survival estimate is available.",
  pilot: "The pilot enrolled routine screening attendees and excluded active surveillance. Detection in this round cannot establish long-term protection.",
  age: "Age indicated an offer of vaccination. Individual vaccination status was unknown. Within-age comparisons do not establish an interaction.",
  triage: "The triage methods selected different subsets for colposcopy. The pilot had few lesions and no adjustment for multiple tests.",
  ppv: "These values apply only to referred women. Missing histology counted as no lesion detected. Referral pathways include later diagnoses during surveillance.",
  marker: "These are test findings from the initial screen. A positive test alone did not establish a high-grade lesion.",
  verify: "Attendance for verification was low. The investigators excluded the additional diagnoses from their primary analysis.",
  historical: "The historical programme included women under surveillance. This was an indirect comparison of initial referrals only.",
  harms: "Surveillance ended in August 2016. Investigators classified the deaths as unrelated to screening. The pilot was too short to assess mortality benefit.",
  recruit: "The eligible population was estimated and recruitment varied between practices.",
  staining: "Prescreening used a specific immunohistochemistry threshold. The selected tumour samples cannot establish prevalence in unselected patients.",
  manufacture: "Clinical eligibility and manufacturing both selected who reached infusion. Feasibility applies to the manual process only.",
  teae: "The same participant can appear at several grades. Events after infusion may reflect lymphodepletion or disease as well as the cell therapy.",
  linked: "The table grades symptoms linked to a syndrome. A symptom grade does not establish the grade of the syndrome itself.",
  related: "Investigators assigned relatedness. Conditioning, cell therapy and vaccination can have overlapping toxicities.",
  dlt: "Dose escalation stopped for a manufacturing change. The maximum tolerated dose was not reached and the recommended phase two dose was not established.",
  response: "Responses were unconfirmed at first assessment. The analysis excluded a nonconforming dose and pooled tumour types and treatment schedules.",
  small: "This small subgroup was part of a non-prespecified interim analysis. Dose and conditioning were not randomised and a treatment interaction was not tested.",
  duration: "Only responders enter this calculation. Some responses were ongoing at the interim cutoff.",
  survival: "The estimate comes from a small selected dose cohort. Follow-up was short and the investigators did not report comparative survival.",
  predict: "Expression was required for entry. Progression despite high expression and the absence of a comparison arm prevent validation of a predictive threshold.",
  kinetics: "Cell expansion and persistence were exploratory measurements. Vaccine timing varied and the contribution of CARVac could not be separated.",
  redose: "Only selected participants received repeat infusions. Their later responses cannot be pooled with the initial response rate.",
};

const additions: Record<string, SliceAddition> = {};
const designs = {
  single: ["single-arm", "none"],
  random: ["randomized-comparison", "observation"],
  triage: ["randomized-comparison", "active"],
  paired: ["rate-description", "observation"],
  risk: ["prognostic-association", "active"],
  history: ["cross-trial", "active"],
} as const;

// The screening trials count a first positive finding or diagnosis in a defined window.
// The event family is shared with incidence in Pool 67. No survival curve is inferred.
function study(name: string, prefix: string, situation: Situation, regimen: string, cohorts: SliceAddition["cohorts"]) {
  const data: SliceAddition = additions[name] ??= { cohorts: [], bindings: [], claims: [], defeaters: [] };
  data.cohorts.push(...cohorts);
  return (key: string, endpoint: Endpoint, design: keyof typeof designs, limit: keyof typeof limits,
    statement: string, notes: ("analysis" | "subgroup" | "immature")[] = []) => {
    const result = prefix + key;
    const id = result + "-claim";
    const [base, control] = designs[design];
    const item = (id: string) => ({ kind: "strategy" as const, id });
    const inference: EvidenceLine["inference"] = base === "randomized-comparison" && notes.includes("subgroup")
      ? "randomized-subgroup" : base;
    const cytology = prefix === "p90-cp-" && design === "random";
    const comparator = cytology ? [item("primary-cytology")] :
      design === "triage" ? [item("hpv-cytology-triage")] :
      design === "risk" ? [item(key.startsWith("exposure") ? "lower-paclitaxel-exposure" : "lower-dose-intensity")] :
      design === "history" ? [item("historical-victoria-screening")] : [];
    const strategy = prefix === "p90-best-" ? "cytosponge-tff3" :
      prefix === "p90-bnt-" ? "cldn6-car-t-with-or-without-carvac" :
      prefix === "p90-ice-" ? "dominant-side-cryotherapy" : "compass-screening";
    const treatment = design === "risk" ? (key.startsWith("exposure") ? "higher-paclitaxel-exposure" : "higher-dose-intensity") :
      design === "triage" ? "hpv-dual-stain-triage" : cytology ? "primary-hpv-screening" :
      design === "history" ? "compass-" + key : strategy;
    const contrast = {
      intervention: [item(treatment)], comparator,
      regimen: design === "risk" ? "Paclitaxel exposure and sensory symptoms on the uncooled side" :
        design === "triage" ? "HPV screening with dual staining versus cytology triage" : regimen,
    };
    data.bindings.push({ result, population: situation, endpoint, ...contrast, comparatorKind: cytology ? "active" : control });
    data.claims.push({
      id, statement, situation, ...contrast, outcome: { endpoint },
      kind: endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety" : "rate",
      evidence: [{ result, direction: "supports", inference, applicability: Object.fromEntries(notes.map(k => [k, limits[limit]])) }],
    });
    const single = design === "single" || design === "history";
    data.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: (single ? "This analysis has no concurrent control. " : "") + limits[limit],
    });
  };
}

export function appendPool90(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

// Keep the grade and denominator attached to the XML row. BEST3 stratifies
// participants reporting events by severity. BNT211 counts everyone treated.
function safetyRows(rows: readonly { id: string; endpoint: string; groups?: unknown[] }[],
  prefix: string, register: ReturnType<typeof study>) {
  for (const row of rows) {
    if (!row.id.startsWith(prefix + "ae-")) continue;
    const cell = row.groups?.[0];
    if (!cell || typeof cell !== "object" || !("numerator" in cell) || !("denominator" in cell) || !("group" in cell)) {
      throw new Error("Missing adverse event count for " + row.id);
    }
    const key = row.id.slice(prefix.length);
    const count = String(cell.numerator) + " of " + String(cell.denominator);
    if (prefix === "p90-best-") {
      const scope = cell.group === "all reported events" ? "reporting any event" : "in the " + String(cell.group) + " category";
      register(key, "adverse-event", "single", "severity",
        row.endpoint.split(" (")[0] + " was reported for " + count + " BEST3 participants " + scope + ".");
    } else {
      const linked = row.endpoint.includes("-linked events");
      register(key, "adverse-event", "single", linked ? "linked" : "teae",
        "After CLDN6 cell therapy, " + count + " participants had " + row.endpoint.toLowerCase() + ".");
    }
  }
}

const ice = study("breast-survivorship", "p90-ice-", { cancer: "breast-cancer" },
  "Cooling the dominant hand and foot during paclitaxel", [
    { id: "p90-ice-all", description: "UMIN000013398 participants who started the intervention.", n: 40 },
    { id: "p90-ice-eval", description: "Participants reaching the planned cumulative dose.", n: 36, containedIn: "p90-ice-all" },
    { id: "p90-ice-return", description: "Participants who returned after treatment.", n: 30, containedIn: "p90-ice-all" },
    { id: "p90-ice-warm-hand", description: "Normal baseline testing for reduced warmth perception in the hand. Size excludes the reported abnormal baseline tests from the evaluable population.", n: 34, containedIn: "p90-ice-eval" },
    { id: "p90-ice-warm-foot", description: "Normal baseline testing for reduced warmth perception in the foot. Size excludes the reported abnormal baseline tests from the evaluable population.", n: 33, containedIn: "p90-ice-eval" },
    { id: "p90-ice-cold-foot", description: "Normal baseline testing for reduced cold perception in the foot. Size excludes the reported abnormal baseline tests from the evaluable population.", n: 32, containedIn: "p90-ice-eval" },
    { id: "p90-ice-vibration-hand", description: "Normal baseline testing for reduced vibration perception in the hand. Size excludes the reported abnormal baseline tests from the evaluable population.", n: 31, containedIn: "p90-ice-eval" },
    { id: "p90-ice-vibration-foot", description: "Normal baseline testing for reduced vibration perception in the foot. Size excludes the reported abnormal baseline tests from the evaluable population.", n: 29, containedIn: "p90-ice-eval" },
    { id: "p90-ice-velocity", description: "Normal baseline testing for abnormal median nerve conduction velocity in the hand.", n: 18, containedIn: "p90-ice-eval" },
    { id: "p90-ice-amplitude", description: "Normal baseline testing for abnormal median nerve action potential amplitude in the hand.", n: 14, containedIn: "p90-ice-eval" },
    { id: "p90-ice-threshold-hand", description: "Normal baseline testing for abnormal current perception threshold in the hand.", n: 11, containedIn: "p90-ice-eval" },
    { id: "p90-ice-threshold-foot", description: "Normal baseline testing for abnormal current perception threshold in the foot.", n: 8, containedIn: "p90-ice-eval" },
  ]);
ice("touch-hand", "adverse-event", "paired", "paired",
  "With paclitaxel, reduced touch sensation affected 27.8% on the cooled side and 80.6% on the uncooled side (hand).");
ice("touch-hand-or", "adverse-event", "paired", "paired",
  "For reduced touch sensation in the hand, the paired odds ratio for the uncooled versus cooled side was 20 (95% CI 3.2 to 828.96).");
ice("touch-foot", "adverse-event", "paired", "paired",
  "With paclitaxel, reduced touch sensation affected 25% on the cooled side and 63.9% on the uncooled side (foot). The paper reports an infinite odds ratio with a lower confidence limit of 3.32.");
ice("warm-hand", "adverse-event", "paired", "thermal",
  "With paclitaxel, reduced warmth perception affected 8.8% on the cooled side and 32.4% on the uncooled side (hand).", ["subgroup"]);
ice("warm-hand-or", "adverse-event", "paired", "thermal",
  "For reduced warmth perception in the hand, the paired odds ratio for the uncooled versus cooled side was 9 (95% CI 1.25 to 394.48).", ["subgroup"]);
ice("warm-foot", "adverse-event", "paired", "thermal",
  "With paclitaxel, reduced warmth perception affected 33.4% on the cooled side and 57.6% on the uncooled side (foot).", ["subgroup"]);
ice("warm-foot-or", "adverse-event", "paired", "thermal",
  "For reduced warmth perception in the foot, the paired odds ratio for the uncooled versus cooled side was 5 (95% CI 1.07 to 46.93).", ["subgroup"]);
ice("cold-hand", "adverse-event", "paired", "paired",
  "With paclitaxel, reduced cold perception affected 2.8% on the cooled side and 13.9% on the uncooled side (hand). The paper reports an infinite odds ratio with a lower confidence limit of 0.66.");
ice("cold-foot", "adverse-event", "paired", "thermal",
  "With paclitaxel, reduced cold perception affected 12.6% on the cooled side and 18.8% on the uncooled side (foot).", ["subgroup"]);
ice("cold-foot-or", "adverse-event", "paired", "thermal",
  "For reduced cold perception in the foot, the paired odds ratio for the uncooled versus cooled side was 2 (95% CI 0.29 to 22.11).", ["subgroup"]);
ice("vibration-hand", "adverse-event", "paired", "thermal",
  "With paclitaxel, reduced vibration perception affected 9.7% on the cooled side and 12.9% on the uncooled side (hand). The paper reports an infinite odds ratio with a lower confidence limit of 0.03.", ["subgroup"]);
ice("vibration-foot", "adverse-event", "paired", "thermal",
  "With paclitaxel, reduced vibration perception affected 13.8% on the cooled side and 24.1% on the uncooled side (foot). The paper reports an infinite odds ratio with a lower confidence limit of 0.41.", ["subgroup"]);
ice("pnq-hand", "adverse-event", "paired", "pnq",
  "With paclitaxel, sensory neuropathy interfering with daily life affected 2.8% on the cooled side and 41.7% on the uncooled side (hand). The paper reports an infinite odds ratio with a lower confidence limit of 3.32.");
ice("pnq-foot", "adverse-event", "paired", "pnq",
  "With paclitaxel, sensory neuropathy interfering with daily life affected 2.8% on the cooled side and 36.1% on the uncooled side (foot). The paper reports an infinite odds ratio with a lower confidence limit of 2.78.");
ice("velocity", "adverse-event", "paired", "thermal",
  "With paclitaxel, abnormal median nerve conduction velocity affected 5.5% on the cooled side and 5.5% on the uncooled side (hand).", ["subgroup"]);
ice("velocity-or", "adverse-event", "paired", "thermal",
  "For abnormal median nerve conduction velocity in the hand, the paired odds ratio for the uncooled versus cooled side was 1 (95% CI 0.01 to 78.5).", ["subgroup"]);
ice("amplitude", "adverse-event", "paired", "thermal",
  "With paclitaxel, abnormal median nerve action potential amplitude affected 28.5% on the cooled side and 28.5% on the uncooled side (hand).", ["subgroup"]);
ice("amplitude-or", "adverse-event", "paired", "thermal",
  "For abnormal median nerve action potential amplitude in the hand, the paired odds ratio for the uncooled versus cooled side was 1 (95% CI 0.01 to 78.5).", ["subgroup"]);
ice("threshold-hand", "adverse-event", "paired", "thermal",
  "With paclitaxel, abnormal current perception threshold affected 18.1% on the cooled side and 27.2% on the uncooled side (hand). The paper reports an infinite odds ratio with a lower confidence limit of 0.03.", ["subgroup"]);
ice("threshold-foot", "adverse-event", "paired", "thermal",
  "With paclitaxel, abnormal current perception threshold affected 25% on the cooled side and 25% on the uncooled side (foot).", ["subgroup"]);
ice("threshold-foot-or", "adverse-event", "paired", "thermal",
  "For abnormal current perception threshold in the foot, the paired odds ratio for the uncooled versus cooled side was 1 (95% CI 0.01 to 78.5).", ["subgroup"]);
ice("onset-hand", "adverse-event", "paired", "pnq",
  "For the hand, the hazard ratio for onset of disabling sensory symptoms with cooling versus the uncooled side was 0.13 (95% CI 0.05 to 0.34).");
ice("exposure-hand", "adverse-event", "risk", "exposure",
  "For the uncooled hand, the comparison of time to symptoms by first-dose paclitaxel exposure gave p = 0.54.", ["analysis"]);
ice("intensity-hand", "adverse-event", "risk", "exposure",
  "Symptoms in the uncooled hand occurred earlier with higher weekly dose intensity (p = 0.001).", ["analysis"]);
ice("onset-foot", "adverse-event", "paired", "pnq",
  "For the foot, the hazard ratio for onset of disabling sensory symptoms with cooling versus the uncooled side was 0.13 (95% CI 0.04 to 0.38).");
ice("exposure-foot", "adverse-event", "risk", "exposure",
  "For the uncooled foot, the comparison of time to symptoms by first-dose paclitaxel exposure gave p = 0.56.", ["analysis"]);
ice("intensity-foot", "adverse-event", "risk", "exposure",
  "Symptoms in the uncooled foot occurred earlier with higher weekly dose intensity (p = 0.003).", ["analysis"]);
ice("dexterity", "persistent-symptoms", "paired", "paired",
  "Mean pegboard time changed by −2.5 seconds for the cooled hand and +8.6 seconds for the other hand.");
ice("pain", "adverse-event", "single", "cycle",
  "Pain during cooling occurred at a reported rate of 8.2% per person-cycle.");
ice("sensory", "adverse-event", "single", "cycle",
  "Abnormal sensations during cooling occurred at a reported rate of 0.4% per person-cycle.");
ice("cold", "adverse-event", "single", "cycle",
  "Feeling cold during cooling occurred at a reported rate of 4.2% per person-cycle.");
ice("stop", "treatment-discontinuation", "single", "ice",
  "No participants dropped out because of cold intolerance.");
ice("motor", "adverse-event", "single", "ice",
  "Two participants reported motor dysfunction lasting less than a week.");
ice("follow", "persistent-symptoms", "single", "visit",
  "The 30 people returning after paclitaxel reported no worsening of neuropathy at a median of 6.1 weeks.");
ice("exposure", "adverse-event", "risk", "exposure",
  "First-dose paclitaxel exposure averaged 6.6 in the lower group and 8.3 µg·h/mL in the higher group.", ["analysis"]);
ice("intensity", "adverse-event", "risk", "exposure",
  "Paclitaxel dose intensity averaged 56.6 in the lower group and 75 mg/m²/week in the higher group.", ["analysis"]);

// BNT211-01 enrolled multiple histologies. Keep the basket context on pooled claims.
// Response duration uses a descriptive median and range since the clock starts at
// first response, which the timeOrigin enum cannot represent.
const bnt = study("testicular-gct", "p90-bnt-", { cancer: "basket-trial" },
  "CLDN6-directed CAR T cells with or without CARVac", [
    { id: "p90-bnt-screen", description: "BNT211-01 (NCT04503278), prescreened for tumour CLDN6 expression.", n: 180 },
    { id: "p90-bnt-sg", description: "Germ cell tumours prescreened", containedIn: "p90-bnt-screen" },
    { id: "p90-bnt-so", description: "Epithelial ovarian cancers prescreened", containedIn: "p90-bnt-screen" },
    { id: "p90-bnt-pos", description: "Met the staining threshold", n: 54, containedIn: "p90-bnt-screen" },
    { id: "p90-bnt-check", description: "Entered clinical screening", n: 29, containedIn: "p90-bnt-pos" },
    { id: "p90-bnt-made", description: "Cell products manufactured", n: 25, containedIn: "p90-bnt-check" },
    { id: "p90-bnt-all", description: "All treated participants in the manual manufacturing cohorts", n: 22, containedIn: "p90-bnt-made" },
    { id: "p90-bnt-eval", description: "Conformant dose and evaluable for response", n: 21, containedIn: "p90-bnt-all" },
    { id: "p90-bnt-resp", description: "Responders", n: 7, containedIn: "p90-bnt-eval" },
    { id: "p90-bnt-pr", description: "Partial responses", n: 6, containedIn: "p90-bnt-resp" },
    { id: "p90-bnt-sd", description: "Stable disease", n: 7, containedIn: "p90-bnt-eval" },
    { id: "p90-bnt-pd", description: "Progressive disease", n: 7, containedIn: "p90-bnt-eval" },
    { id: "p90-bnt-again", description: "Redosed for progression", n: 5, containedIn: "p90-bnt-eval" },
    { id: "p90-bnt-gct", description: "Testicular germ cell tumours", n: 13, containedIn: "p90-bnt-eval" },
    { id: "p90-bnt-g1", description: "Germ cell tumours at the lower dose after lymphodepletion", n: 4, containedIn: ["p90-bnt-gct", "p90-bnt-low"] },
    { id: "p90-bnt-g2", description: "Germ cell tumours at the higher dose after lymphodepletion", n: 7, containedIn: ["p90-bnt-gct", "p90-bnt-high"] },
    { id: "p90-bnt-gn", description: "Germ cell tumours at the higher dose without lymphodepletion", n: 2, containedIn: ["p90-bnt-gct", "p90-bnt-second"] },
    { id: "p90-bnt-eoc", description: "Epithelial ovarian cancers", n: 4, containedIn: "p90-bnt-eval" },
    { id: "p90-bnt-e2", description: "Ovarian cancers at the higher dose", n: 3, containedIn: ["p90-bnt-eoc", "p90-bnt-second"] },
    { id: "p90-bnt-other", description: "Other tumour types including one nonconforming dose", n: 5, containedIn: "p90-bnt-all" },
    { id: "p90-bnt-ld", description: "Received lymphodepletion", n: 20, containedIn: "p90-bnt-all" },
    { id: "p90-bnt-low", description: "Lower dose after lymphodepletion, including a nonconforming product", n: 7, containedIn: "p90-bnt-ld" },
    { id: "p90-bnt-high", description: "Higher dose after lymphodepletion", n: 13, containedIn: ["p90-bnt-ld", "p90-bnt-second"] },
    { id: "p90-bnt-second", description: "Higher dose with or without lymphodepletion", containedIn: "p90-bnt-all" },
    { id: "p90-bnt-vaccine", description: "Participants exposed to CARVac, including crossovers", containedIn: "p90-bnt-all" },
    { id: "p90-bnt-repeat", description: "Repeat lymphodepletion and redosing with CARVac", n: 4, containedIn: "p90-bnt-again" },
    { id: "p90-bnt-crs", description: "Participants with cytokine release syndrome", n: 10, containedIn: "p90-bnt-all" },
    { id: "p90-bnt-dlt", description: "Participants with dose-limiting toxicity", n: 2, containedIn: "p90-bnt-second" },
    { id: "p90-bnt-high-pd", description: "Progression despite high CLDN6 expression", n: 4, containedIn: "p90-bnt-pd" },
    { id: "p90-bnt-engrafted", description: "Robust engraftment after repeat conditioning", n: 3, containedIn: "p90-bnt-repeat" },
    { id: "p90-bnt-cr", description: "Ongoing complete response", n: 1, containedIn: "p90-bnt-resp" },
    { id: "p90-bnt-ongoing", description: "Ongoing stable disease", n: 1, containedIn: "p90-bnt-sd" },
  ]);
bnt("stain", "objective-response", "single", "staining",
  "Of 180 people prescreened, 54 (30%) met the CLDN6 staining threshold.");
bnt("screening", "treatment-received", "single", "manufacture",
  "In the CLDN6 study, 29 of 54 entered further screening.");
bnt("manufactured", "treatment-received", "single", "manufacture",
  "In the CLDN6 study, 25 of 29 had cells manufactured.");
bnt("infused", "treatment-received", "single", "manufacture",
  "In the CLDN6 study, 22 of 25 received cell therapy.");
bnt("efficacy", "treatment-received", "single", "manufacture",
  "In the CLDN6 study, 21 of 22 qualified for efficacy assessment.");
bnt("positive-sg", "objective-response", "single", "staining",
  "Germ cell tumours prescreened — 90% met the CLDN6 staining threshold.", ["subgroup"]);
bnt("positive-so", "objective-response", "single", "staining",
  "Epithelial ovarian cancers prescreened — 29% met the CLDN6 staining threshold.", ["subgroup"]);
safetyRows(results["37872225"], "p90-bnt-", bnt);
bnt("severe", "adverse-event", "single", "teae",
  "Nineteen of 22 treated participants had a grade 3 or higher event.");
bnt("neut", "adverse-event", "single", "related",
  "The reported rate of grade 4 neutropenia attributed to the CAR T cells was 23%.");
bnt("leuk", "adverse-event", "single", "related",
  "The reported rate of grade 3 leukopenia attributed to the CAR T cells was 5%.");
bnt("leuk-high", "adverse-event", "single", "related",
  "The reported rate of grade 4 leukopenia attributed to the CAR T cells was 14%.");
bnt("fever", "adverse-event", "single", "related",
  "The reported rate of grade 3 pyrexia attributed to CARVac was 18%.");
bnt("v-neut", "adverse-event", "single", "related",
  "The reported rate of grade 4 neutropenia attributed to CARVac was 12%.");
bnt("crs", "adverse-event", "single", "related",
  "Ten of 22 treated participants developed cytokine release syndrome (46%).");
bnt("crs-high", "adverse-event", "single", "related",
  "Eight of the ten participants with cytokine release syndrome had received the higher dose.", ["subgroup"]);
bnt("icans", "adverse-event", "single", "related",
  "One participant experienced grade 1 neurotoxicity alongside grade 2 cytokine release syndrome.");
bnt("dlt", "adverse-event", "single", "dlt",
  "Two of 22 treated participants had dose-limiting toxicities, both at the higher dose.");
bnt("hlh", "adverse-event", "single", "dlt",
  "One of the two dose-limiting toxicities was grade 4 haemophagocytic lymphohistiocytosis.");
bnt("pancytopenia", "adverse-event", "single", "dlt",
  "One of the two dose-limiting toxicities was grade 4 prolonged pancytopenia.");
bnt("death", "overall-survival", "single", "survival",
  "All eight deaths were attributed to progression. Median follow-up was five months.", ["immature"]);
bnt("pr", "objective-response", "single", "response",
  "Six of 21 evaluable participants had a partial response.");
bnt("cr", "complete-response", "single", "response",
  "One of 21 evaluable participants had a complete response.");
bnt("stable", "objective-response", "single", "response",
  "In the CLDN6 study, 7 of 21 evaluable participants had stable disease.");
bnt("progression", "clinical-progression", "single", "response",
  "In the CLDN6 study, 7 of 21 evaluable participants had progressive disease.");
bnt("orr", "objective-response", "single", "response",
  "Unconfirmed objective response was reported in 33% of 21 evaluable participants in the CLDN6 study.");
bnt("dcr", "objective-response", "single", "response",
  "Disease control was reported in 67% of 21 evaluable participants in the CLDN6 study.");
bnt("dor", "objective-response", "single", "duration",
  "Median response duration was 2.8 months (range 1.1 to 10.5) among seven responders.");
bnt("maintained", "objective-response", "single", "duration",
  "Partial response maintained at a later scan was reported in 4 of 6 participants.");
bnt("next", "objective-response", "single", "duration",
  "Progression on the next scan was reported in 2 of 6 participants.");
bnt("shrink", "objective-response", "single", "response",
  "Measurable shrinkage with stable disease was reported in 5 of 7 participants.");
bnt("redose", "objective-response", "single", "redose",
  "Additional partial response after redosing was reported in 1 of 5 participants.");
bnt("eoc", "objective-response", "single", "small",
  "Partial response in epithelial ovarian cancer was reported in 2 of 4 participants.", ["subgroup"]);
bnt("eoc-high", "objective-response", "single", "small",
  "Response in ovarian cancer at the higher dose was reported in 2 of 3 participants.", ["subgroup"]);
bnt("gct-pr", "objective-response", "single", "small",
  "Partial response in germ cell tumours was reported in 4 of 13 participants.", ["subgroup"]);
bnt("gct-cr", "complete-response", "single", "small",
  "Complete response in germ cell tumours was reported in 1 of 13 participants.", ["subgroup"]);
bnt("other", "objective-response", "single", "small",
  "All five participants with other tumour types had stable disease, including the participant who received a nonconforming dose.", ["subgroup"]);
bnt("ld", "treatment-received", "single", "manufacture",
  "Lymphodepletion before infusion was reported in 20 of 22 participants.");
bnt("poor", "objective-response", "single", "kinetics",
  "Poor engraftment without lymphodepletion was reported in 2 of 2 participants.");
bnt("repeat", "objective-response", "single", "redose",
  "Robust engraftment after repeat conditioning and infusion was reported in 3 of 4 participants.");
bnt("orr-gct", "objective-response", "single", "small",
  "Testicular germ cell tumours — the response rate was 38%.", ["subgroup"]);
bnt("orr-g1", "objective-response", "single", "small",
  "Germ cell tumours at the lower dose after lymphodepletion — the response rate was 25%.", ["subgroup"]);
bnt("orr-g2", "objective-response", "single", "small",
  "Germ cell tumours at the higher dose after lymphodepletion — the response rate was 57%.", ["subgroup"]);
bnt("orr-gn", "objective-response", "single", "small",
  "Germ cell tumours at the higher dose without lymphodepletion — the response rate was 0%.", ["subgroup"]);
bnt("control", "objective-response", "single", "small",
  "The authors report 85% disease control in the higher-dose germ cell subgroup after lymphodepletion, with one complete response, three partial responses and two stable cases.", ["subgroup"]);
bnt("pfs", "progression-free-survival", "single", "survival",
  "Six-month progression-free survival in the higher-dose germ cell subgroup after lymphodepletion was 42%.", ["subgroup", "analysis"]);
bnt("os", "overall-survival", "single", "survival",
  "Median overall survival at the higher dose had not been reached at the interim cutoff.", ["subgroup", "analysis", "immature"]);
bnt("expression", "objective-response", "single", "predict",
  "Every responder had intermediate or strong CLDN6 staining in more than 80% of tumour cells.", ["analysis"]);
bnt("escape", "objective-response", "single", "predict",
  "Four patients progressed despite high CLDN6 expression. Three had progressing disease at entry.", ["analysis"]);
bnt("peak-low", "objective-response", "single", "kinetics",
  "Lower dose after lymphodepletion, including a nonconforming product — mean time to peak was 18 days (range 17 to 24).", ["subgroup", "analysis"]);
bnt("persist-low", "objective-response", "single", "kinetics",
  "Lower dose after lymphodepletion, including a nonconforming product — 2 participants (29%) had detectable cells for at least 100 days.", ["subgroup", "analysis"]);
bnt("peak-high", "objective-response", "single", "kinetics",
  "Higher dose after lymphodepletion — mean time to peak was 15.6 days (range 8 to 24).", ["subgroup", "analysis"]);
bnt("persist-high", "objective-response", "single", "kinetics",
  "Higher dose after lymphodepletion — 6 participants (46%) had detectable cells for at least 100 days.", ["subgroup", "analysis"]);
bnt("dcr-high", "objective-response", "single", "small",
  "The authors reported disease control in 85% of patients treated at the higher dose.", ["subgroup"]);
bnt("ongoing-cr", "complete-response", "single", "duration",
  "The complete response was ongoing after 10.5 months at the data cutoff.", ["immature"]);
bnt("ongoing-sd", "objective-response", "single", "duration",
  "One participant still had stable disease 8.7 months after infusion at the data cutoff.", ["immature"]);
bnt("cytokine", "objective-response", "single", "kinetics",
  "Serum interferon gamma and its inducible protein peaked 3 to 6 hours after intravenous CARVac.", ["analysis"]);
bnt("high-pd", "clinical-progression", "single", "predict",
  "Three of four people with progression despite high CLDN6 expression had progressing disease on entry.", ["analysis"]);
bnt("response-kinetics", "objective-response", "single", "predict",
  "All seven responders had high CLDN6 expression. Peak cell expansion and exposure through first imaging correlated positively with response.", ["analysis"]);
bnt("gct-pd", "clinical-progression", "single", "small",
  "Of seven participants with progression, five received the lower dose or had no prior lymphodepletion.", ["subgroup"]);
bnt("crs-onset", "adverse-event", "single", "related",
  "Cytokine release syndrome typically appeared 4 to 10 days after infusion.");
bnt("grade-crs", "adverse-event", "single", "linked",
  "The abstract specifies one grade 3 case of cytokine release syndrome among 22 participants.");
bnt("dlt-mono", "adverse-event", "single", "dlt",
  "One dose-limiting toxicity occurred with cell therapy alone and one with CARVac.");
bnt("persistence", "objective-response", "single", "redose",
  "All three participants with robust repeat engraftment still had detectable cells at their last follow-up.", ["analysis"]);
