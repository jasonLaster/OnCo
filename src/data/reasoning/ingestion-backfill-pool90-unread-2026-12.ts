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

const best = study("oesophageal-treatment", "p90-best-", { cancer: "early-detection" },
  "Offer of Cytosponge-TFF3 testing in primary care", [
    { id: "p90-best-all", description: "BEST3 (ISRCTN68382401), final analysis after withdrawals and exclusions.", n: 13222 },
    { id: "p90-best-practice", description: "Allocation by practice", n: 7839, containedIn: "p90-best-all" },
    { id: "p90-best-individual", description: "Individual allocation", n: 5383, containedIn: "p90-best-all" },
    { id: "p90-best-usual", description: "Usual care", n: 6388, containedIn: "p90-best-all" },
    { id: "p90-best-offer", description: "Offered testing", n: 6834, containedIn: "p90-best-all" },
    { id: "p90-best-interest", description: "Expressed interest", n: 2679, containedIn: "p90-best-offer" },
    { id: "p90-best-tested", description: "Underwent the procedure", n: 1750, containedIn: "p90-best-interest" },
    { id: "p90-best-untested", description: "Did not undergo the procedure", n: 5084, containedIn: "p90-best-offer" },
    { id: "p90-best-sample", description: "Successfully swallowed the device", n: 1654, containedIn: "p90-best-tested" },
    { id: "p90-best-repeat", description: "Initially equivocal or low-confidence negative sample", n: 311, containedIn: "p90-best-sample" },
    { id: "p90-best-attend", description: "Attended repeat appointment", n: 202, containedIn: "p90-best-repeat" },
    { id: "p90-best-swallow", description: "Swallowed on repeat testing", n: 190, containedIn: "p90-best-attend" },
    { id: "p90-best-scope", description: "Positive TFF3 with confirmatory endoscopy", n: 221, containedIn: "p90-best-sample" },
    { id: "p90-best-negative", description: "Endoscopy without Barrett’s, dysplasia or cancer", n: 90, containedIn: "p90-best-scope" },
    { id: "p90-best-barrett", description: "Barrett’s identified after testing", n: 127, containedIn: "p90-best-scope" },
    { id: "p90-best-early", description: "Dysplasia or stage I cancer in the invitation arm", n: 9, containedIn: "p90-best-offer" },
    { id: "p90-best-found", description: "Early diagnoses after positive testing", n: 8, containedIn: "p90-best-early" },
    { id: "p90-best-survey", description: "Returned acceptability questionnaire", n: 1464, containedIn: "p90-best-sample" },
    { id: "p90-best-events", description: "Reported an adverse event", n: 142, containedIn: "p90-best-sample" },
    { id: "p90-best-low", description: "Low severity column", n: 112, containedIn: "p90-best-events" },
    { id: "p90-best-moderate", description: "Moderate severity column", n: 23, containedIn: "p90-best-events" },
    { id: "p90-best-high", description: "High severity column", n: 7, containedIn: "p90-best-events" },
    { id: "p90-best-cancer", description: "Cancer diagnosed in usual care", n: 3, containedIn: "p90-best-usual" },
  ]);
best("adjusted", "event-free-survival", "random", "invite",
  "In BEST3, the adjusted rate ratio for Barrett’s diagnosis with an invitation versus usual care was 10.6 (95% CI 6 to 18.8).");
best("crude", "event-free-survival", "random", "invite",
  "In BEST3, the unadjusted rate ratio for Barrett’s diagnosis with an invitation versus usual care was 10.2 (95% CI 5.8 to 18.1).");
best("cluster", "event-free-survival", "random", "cluster",
  "In BEST3, the adjusted rate ratio with allocation by practice for Barrett’s diagnosis with an invitation versus usual care was 10 (95% CI 5 to 20).", ["subgroup"]);
best("individual", "event-free-survival", "random", "cluster",
  "In BEST3, the adjusted rate ratio with individual allocation for Barrett’s diagnosis with an invitation versus usual care was 12 (95% CI 4.3 to 33.2).", ["subgroup"]);
best("rate", "event-free-survival", "random", "invite",
  "In BEST3, Barrett’s was diagnosed at rates of 20.2 versus 2 per 1000 person-years with an invitation versus usual care.");
best("difference", "event-free-survival", "random", "invite",
  "The invitation arm had 18.3 more Barrett’s diagnoses per 1000 person-years (95% CI 14.8 to 21.8).");
best("cases", "event-free-survival", "random", "invite",
  "BEST3 found Barrett’s in 140 of 6834 offered testing and 13 of 6388 receiving usual care.");
best("interest", "treatment-received", "single", "choose",
  "Of 6834 people invited to testing, 2679 (39%) expressed interest.");
best("eligible", "treatment-received", "single", "choose",
  "Telephone assessment found 2096 of 2679 interested participants (78%) eligible.");
best("consent", "treatment-received", "single", "choose",
  "Of 2679 interested participants, 1750 (65%) consented and underwent the procedure.");
best("sample", "treatment-received", "single", "choose",
  "Of 1750 people who tried the procedure, 1654 (95%) swallowed the device.");
best("uptake", "treatment-received", "single", "choose",
  "Of 6834 people invited to testing, 1654 (24%) swallowed the device.");
best("low-initial", "event-free-survival", "single", "repeat",
  "The first test was equivocal or negative with low confidence in 311 of 1654 participants (19%).");
best("repeat", "treatment-received", "single", "repeat",
  "Of 311 people with uncertain initial results, 202 (65%) attended a repeat appointment.");
best("swallow", "treatment-received", "single", "repeat",
  "Of 202 attending for a repeat test, 190 (94%) swallowed the device.");
best("resolved", "event-free-survival", "single", "repeat",
  "Repeat testing produced a high-confidence result for 140 of 190 people who swallowed the device again.");
best("low-final", "event-free-survival", "single", "repeat",
  "After repeat testing was offered, 150 of 1654 participants (9%) still had a low-confidence negative result.");
best("endoscopy", "treatment-received", "single", "scope",
  "The abstract reports 231 referrals after positive testing. Of 1654 people who swallowed the device, 221 (13%) underwent confirmatory endoscopy after a positive result.");
best("ppv", "event-free-survival", "single", "scope",
  "Endoscopy after a positive TFF3 result identified Barrett’s oesophagus, dysplasia or cancer in 131 of 221 participants (59%).");
best("barrett", "event-free-survival", "single", "scope",
  "Endoscopy after a positive TFF3 result identified Barrett’s oesophagus in 127 of 221 participants (57%).");
best("cancer", "event-free-survival", "single", "scope",
  "Endoscopy after a positive TFF3 result identified stage I oesophago-gastric cancer in 4 of 221 participants (2%).");
best("metaplasia", "event-free-survival", "single", "metaplasia",
  "Of 90 endoscopies without Barrett’s, dysplasia or cancer, 33 (37%) identified intestinal metaplasia.");
best("meta-all", "event-free-survival", "single", "metaplasia",
  "Among all 221 confirmatory endoscopies, 33 (15%) showed intestinal metaplasia outside the primary definition.");
best("male", "event-free-survival", "single", "choose",
  "Men accounted for 87 of 127 participants (69%) with Barrett’s identified after testing.");
best("early-diagnosis", "event-free-survival", "single", "stage",
  "Dysplasia or stage I cancer was diagnosed in nine of 6834 invited participants and in none receiving usual care.");
best("early-test", "event-free-survival", "single", "stage",
  "Testing followed by endoscopy identified eight of nine early cases in the invitation arm.");
best("endoscopic", "treatment-received", "single", "stage",
  "Seven of eight participants with screen-detected early disease received endoscopic treatment.");
best("surgery", "treatment-received", "single", "stage",
  "One of eight participants with screen-detected early disease underwent oesophagectomy.");
best("responded", "quality-of-life", "single", "survey",
  "Of 1654 people who swallowed the device, 1464 (89%) reported acceptability about a week later.");
best("acceptable", "quality-of-life", "single", "survey",
  "Of 1464 respondents, 1427 (97%) rated acceptability at least five.");
best("any-ae", "adverse-event", "single", "device",
  "Of 1654 people who swallowed the device, 142 (9%) reported an adverse event.");
best("throat", "adverse-event", "single", "device",
  "Of 1654 people who swallowed the device, 63 (4%) reported a sore throat requiring medication or interfering with eating.");
best("deaths", "overall-survival", "single", "death",
  "Two of the three participants diagnosed with cancer in usual care died during the study.", ["subgroup"]);
best("score", "quality-of-life", "single", "survey",
  "Median acceptability was 9 (interquartile range 8 to 10), with 10 indicating complete acceptability.");
best("diagnosis-3-tested", "event-free-survival", "single", "choose",
  "Among 1750 BEST3 participants who underwent testing, 116 had Barrett’s without dysplasia.", ["subgroup"]);
best("diagnosis-3-untested", "event-free-survival", "single", "choose",
  "Among 5084 BEST3 participants who did not undergo testing, 13 had Barrett’s without dysplasia.", ["subgroup"]);
best("diagnosis-3", "event-free-survival", "random", "stage",
  "BEST3 recorded Barrett’s without dysplasia in 129 participants in the invitation arm and 13 with usual care.");
best("diagnosis-4-tested", "event-free-survival", "single", "choose",
  "Among 1750 BEST3 participants who underwent testing, 7 had Barrett’s indefinite for dysplasia.", ["subgroup"]);
best("diagnosis-4-untested", "event-free-survival", "single", "choose",
  "Among 5084 BEST3 participants who did not undergo testing, 0 had Barrett’s indefinite for dysplasia.", ["subgroup"]);
best("diagnosis-4", "event-free-survival", "random", "stage",
  "BEST3 recorded Barrett’s indefinite for dysplasia in 7 participants in the invitation arm and 0 with usual care.");
best("diagnosis-5-tested", "event-free-survival", "single", "choose",
  "Among 1750 BEST3 participants who underwent testing, 1 had Barrett’s with low-grade dysplasia.", ["subgroup"]);
best("diagnosis-5-untested", "event-free-survival", "single", "choose",
  "Among 5084 BEST3 participants who did not undergo testing, 0 had Barrett’s with low-grade dysplasia.", ["subgroup"]);
best("diagnosis-5", "event-free-survival", "random", "stage",
  "BEST3 recorded Barrett’s with low-grade dysplasia in one participant in the invitation arm and 0 with usual care.");
best("diagnosis-6-tested", "event-free-survival", "single", "choose",
  "Among 1750 BEST3 participants who underwent testing, 3 had Barrett’s with high-grade dysplasia.", ["subgroup"]);
best("diagnosis-6-untested", "event-free-survival", "single", "choose",
  "Among 5084 BEST3 participants who did not undergo testing, 0 had Barrett’s with high-grade dysplasia.", ["subgroup"]);
best("diagnosis-6", "event-free-survival", "random", "stage",
  "BEST3 recorded Barrett’s with high-grade dysplasia in 3 participants in the invitation arm and 0 with usual care.");
best("diagnosis-7-tested", "event-free-survival", "single", "choose",
  "Among 1750 BEST3 participants who underwent testing, 127 had Barrett’s of any grade.", ["subgroup"]);
best("diagnosis-7-untested", "event-free-survival", "single", "choose",
  "Among 5084 BEST3 participants who did not undergo testing, 13 had Barrett’s of any grade.", ["subgroup"]);
best("diagnosis-9-tested", "event-free-survival", "single", "choose",
  "Among 1750 BEST3 participants who underwent testing, 4 had oesophago-gastric cancer, stage I.", ["subgroup"]);
best("diagnosis-9-untested", "event-free-survival", "single", "choose",
  "Among 5084 BEST3 participants who did not undergo testing, 1 had oesophago-gastric cancer, stage I.", ["subgroup"]);
best("diagnosis-9", "event-free-survival", "random", "stage",
  "BEST3 recorded oesophago-gastric cancer, stage I in 5 participants in the invitation arm and 0 with usual care.");
best("diagnosis-10-tested", "event-free-survival", "single", "choose",
  "Among 1750 BEST3 participants who underwent testing, 0 had oesophago-gastric cancer, stage II.", ["subgroup"]);
best("diagnosis-10-untested", "event-free-survival", "single", "choose",
  "Among 5084 BEST3 participants who did not undergo testing, 0 had oesophago-gastric cancer, stage II.", ["subgroup"]);
best("diagnosis-10", "event-free-survival", "random", "stage",
  "BEST3 recorded oesophago-gastric cancer, stage II in 0 participants in the invitation arm and 1 with usual care.");
best("diagnosis-11-tested", "event-free-survival", "single", "choose",
  "Among 1750 BEST3 participants who underwent testing, 0 had oesophago-gastric cancer, stage III.", ["subgroup"]);
best("diagnosis-11-untested", "event-free-survival", "single", "choose",
  "Among 5084 BEST3 participants who did not undergo testing, 0 had oesophago-gastric cancer, stage III.", ["subgroup"]);
best("diagnosis-11", "event-free-survival", "random", "stage",
  "BEST3 recorded oesophago-gastric cancer, stage III in 0 participants in the invitation arm and 1 with usual care.");
best("diagnosis-12-tested", "event-free-survival", "single", "choose",
  "Among 1750 BEST3 participants who underwent testing, 0 had oesophago-gastric cancer, stage IV.", ["subgroup"]);
best("diagnosis-12-untested", "event-free-survival", "single", "choose",
  "Among 5084 BEST3 participants who did not undergo testing, 2 had oesophago-gastric cancer, stage IV.", ["subgroup"]);
best("diagnosis-12", "event-free-survival", "random", "stage",
  "BEST3 recorded oesophago-gastric cancer, stage IV in 2 participants in the invitation arm and 1 with usual care.");
best("diagnosis-13-tested", "event-free-survival", "single", "choose",
  "Among 1750 BEST3 participants who underwent testing, 131 had Barrett’s or cancer.", ["subgroup"]);
best("diagnosis-13-untested", "event-free-survival", "single", "choose",
  "Among 5084 BEST3 participants who did not undergo testing, 16 had Barrett’s or cancer.", ["subgroup"]);
best("diagnosis-13", "event-free-survival", "random", "stage",
  "BEST3 recorded Barrett’s or cancer in 147 participants in the invitation arm and 16 with usual care.");
safetyRows(results["32738955"], "p90-best-", best);
best("related", "adverse-event", "single", "device",
  "BEST3 recorded 1 serious adverse event associated with the procedure.");
best("unrelated", "adverse-event", "single", "device",
  "BEST3 recorded 3 serious adverse events unrelated to the procedure.");

const cp = study("gynae-endometrial-cervical", "p90-cp-", { cancer: "early-detection" },
  "Primary HPV testing with cytology or dual-stain triage", [
    { id: "p90-cp-eligible", description: "Estimated eligible attendees at participating practices (ACTRN12613001207707).", n: 8595 },
    { id: "p90-cp-all", description: "Compass pilot participants analysed after withdrawals.", n: 4995, containedIn: "p90-cp-eligible" },
    { id: "p90-cp-young", description: "Age-eligible for HPV vaccination.", n: 1078, containedIn: "p90-cp-all" },
    { id: "p90-cp-older", description: "Above the vaccination eligibility age.", n: 3917, containedIn: "p90-cp-all" },
    { id: "p90-cp-hpv", description: "Combined HPV screening arms.", containedIn: "p90-cp-all" },
    { id: "p90-cp-l", description: "Cytology", n: 995, containedIn: "p90-cp-all" },
    { id: "p90-cp-h", description: "HPV with cytology triage", n: 1992, containedIn: "p90-cp-hpv" },
    { id: "p90-cp-d", description: "HPV with dual-stain triage", n: 2008, containedIn: "p90-cp-hpv" },
    { id: "p90-cp-low", description: "Low-grade primary cytology.", containedIn: "p90-cp-l" },
    { id: "p90-cp-other-h", description: "Other oncogenic HPV with cytology triage.", n: 109, containedIn: "p90-cp-h" },
    { id: "p90-cp-other-d", description: "Other oncogenic HPV with dual-stain triage.", n: 120, containedIn: "p90-cp-d" },
    { id: "p90-cp-referred", description: "Referred for colposcopy.", n: 181, containedIn: "p90-cp-all" },
    { id: "p90-cp-verify", description: "Invited for verification colposcopy.", containedIn: "p90-cp-unreferred" },
    { id: "p90-cp-l-ppv-1", description: "Cytology, colposcopy referrals via primary test.", n: 2, containedIn: "p90-cp-l-ppv-4" },
    { id: "p90-cp-l-ppv-2", description: "Cytology, colposcopy referrals via positive reflex triage.", n: 3, containedIn: "p90-cp-l-ppv-4" },
    { id: "p90-cp-l-ppv-3", description: "Cytology, colposcopy referrals via first referral at surveillance.", n: 22, containedIn: "p90-cp-l-ppv-4" },
    { id: "p90-cp-l-ppv-4", description: "Cytology, colposcopy referrals via all pathways.", n: 27, containedIn: ["p90-cp-l", "p90-cp-referred"] },
    { id: "p90-cp-h-ppv-1", description: "HPV with cytology triage, colposcopy referrals via primary test.", n: 25, containedIn: "p90-cp-h-ppv-4" },
    { id: "p90-cp-h-ppv-2", description: "HPV with cytology triage, colposcopy referrals via positive reflex triage.", n: 15, containedIn: "p90-cp-h-ppv-4" },
    { id: "p90-cp-h-ppv-3", description: "HPV with cytology triage, colposcopy referrals via first referral at surveillance.", n: 35, containedIn: "p90-cp-h-ppv-4" },
    { id: "p90-cp-h-ppv-4", description: "HPV with cytology triage, colposcopy referrals via all pathways.", n: 75, containedIn: ["p90-cp-h", "p90-cp-referred"] },
    { id: "p90-cp-d-ppv-1", description: "HPV with dual-stain triage, colposcopy referrals via primary test.", n: 23, containedIn: "p90-cp-d-ppv-4" },
    { id: "p90-cp-d-ppv-2", description: "HPV with dual-stain triage, colposcopy referrals via positive reflex triage.", n: 34, containedIn: "p90-cp-d-ppv-4" },
    { id: "p90-cp-d-ppv-3", description: "HPV with dual-stain triage, colposcopy referrals via first referral at surveillance.", n: 22, containedIn: "p90-cp-d-ppv-4" },
    { id: "p90-cp-d-ppv-4", description: "HPV with dual-stain triage, colposcopy referrals via all pathways.", n: 79, containedIn: ["p90-cp-d", "p90-cp-referred"] },
    { id: "p90-cp-unreferred", description: "Participants without a colposcopy referral.", containedIn: "p90-cp-all" },
  ]);
cp("recruit", "treatment-received", "single", "recruit",
  "Compass estimated recruitment at 58%, ranging from 25% to 95% across centres.");
cp("referral", "treatment-received", "random", "pilot",
  "Compass referral rates were 2.7% with cytology, 3.8% with HPV and cytology triage and 3.9% with HPV and dual staining. The pooled HPV comparison with cytology gave p = 0.09.");
cp("reread", "treatment-received", "random", "pilot",
  "Using independent slide readings, the comparison of referral rates for HPV screening versus cytology gave p = 0.17.");
cp("history-l", "treatment-received", "history", "historical",
  "Cytology compared with the historical referral rate of 1.5% gave p = 0.02.");
cp("history-h", "treatment-received", "history", "historical",
  "HPV with cytology triage compared with the historical referral rate of 1.5% gave p = 0.06.");
cp("history-d", "treatment-received", "history", "historical",
  "HPV with dual-stain triage compared with the historical referral rate of 1.5% gave p < 0.001.");
cp("triage-referral", "treatment-received", "triage", "triage",
  "Comparing the two HPV triage methods for colposcopy referral gave p = 0.89.");
cp("triage-cin", "event-free-survival", "triage", "triage",
  "Comparing the two HPV triage methods for CIN2+ detection gave p = 0.62.");
cp("all-cin2", "event-free-survival", "random", "pilot",
  "Compass detected CIN2+ overall in 1 of 995 with cytology, 20 of 1992 with hpv with cytology triage, 24 of 2008 with hpv with dual-stain triage. The pooled HPV comparison with cytology gave p = 0.003.");
cp("all-cin3", "event-free-survival", "random", "pilot",
  "Compass detected CIN3+ overall in 1 of 995 with cytology, 13 of 1992 with hpv with cytology triage, 17 of 2008 with hpv with dual-stain triage.");
cp("young-referral", "treatment-received", "random", "age",
  "Compass referrals in the age group offered vaccination were 4.7% with cytology, 8.1% with hpv with cytology triage, 8.9% with hpv with dual-stain triage.", ["subgroup"]);
cp("young-triage", "event-free-survival", "triage", "age",
  "For CIN2+ detection in the age group offered vaccination, the comparison of HPV triage methods gave p = 0.81.", ["subgroup"]);
cp("young-cin2", "event-free-survival", "random", "age",
  "Compass detected CIN2+ in the age group offered vaccination in 1 of 211 with cytology, 11 of 418 with hpv with cytology triage, 13 of 449 with hpv with dual-stain triage. The pooled HPV comparison with cytology gave p = 0.05.", ["subgroup"]);
cp("young-cin3", "event-free-survival", "random", "age",
  "Compass detected CIN3+ in the age group offered vaccination in 1 of 211 with cytology, 9 of 418 with hpv with cytology triage, 9 of 449 with hpv with dual-stain triage.", ["subgroup"]);
cp("older-referral", "treatment-received", "random", "age",
  "Compass referrals above the vaccination eligibility age were 2.2% with cytology, 2.6% with hpv with cytology triage, 2.5% with hpv with dual-stain triage.", ["subgroup"]);
cp("older-triage", "event-free-survival", "triage", "age",
  "For CIN2+ detection above the vaccination eligibility age, the comparison of HPV triage methods gave p = 0.64.", ["subgroup"]);
cp("older-cin2", "event-free-survival", "random", "age",
  "Compass detected CIN2+ above the vaccination eligibility age in 0 of 784 with cytology, 9 of 1574 with hpv with cytology triage, 11 of 1559 with hpv with dual-stain triage. The pooled HPV comparison with cytology gave p = 0.02.", ["subgroup"]);
cp("older-cin3", "event-free-survival", "random", "age",
  "Compass detected CIN3+ above the vaccination eligibility age in 0 of 784 with cytology, 4 of 1574 with hpv with cytology triage, 8 of 1559 with hpv with dual-stain triage.", ["subgroup"]);
cp("l-ppv-1-2", "event-free-survival", "single", "ppv",
  "Cytology, primary test — CIN2+ was found in 0 of 2 referrals (0%).", ["subgroup"]);
cp("l-ppv-1-3", "event-free-survival", "single", "ppv",
  "Cytology, primary test — CIN3+ was found in 0 of 2 referrals (0%).", ["subgroup"]);
cp("l-ppv-2-2", "event-free-survival", "single", "ppv",
  "Cytology, positive reflex triage — CIN2+ was found in 0 of 3 referrals (0%).", ["subgroup"]);
cp("l-ppv-2-3", "event-free-survival", "single", "ppv",
  "Cytology, positive reflex triage — CIN3+ was found in 0 of 3 referrals (0%).", ["subgroup"]);
cp("l-ppv-3-2", "event-free-survival", "single", "ppv",
  "Cytology, first referral at surveillance — CIN2+ was found in 1 of 22 referrals (4.5%).", ["subgroup"]);
cp("l-ppv-3-3", "event-free-survival", "single", "ppv",
  "Cytology, first referral at surveillance — CIN3+ was found in 1 of 22 referrals (4.5%).", ["subgroup"]);
cp("l-ppv-4-2", "event-free-survival", "single", "ppv",
  "Cytology, all pathways — CIN2+ was found in 1 of 27 referrals (3.7%).", ["subgroup"]);
cp("l-ppv-4-3", "event-free-survival", "single", "ppv",
  "Cytology, all pathways — CIN3+ was found in 1 of 27 referrals (3.7%).", ["subgroup"]);
cp("h-ppv-1-2", "event-free-survival", "single", "ppv",
  "HPV with cytology triage, primary test — CIN2+ was found in 10 of 25 referrals (40%).", ["subgroup"]);
cp("h-ppv-1-3", "event-free-survival", "single", "ppv",
  "HPV with cytology triage, primary test — CIN3+ was found in 8 of 25 referrals (32%).", ["subgroup"]);
cp("h-ppv-2-2", "event-free-survival", "single", "ppv",
  "HPV with cytology triage, positive reflex triage — CIN2+ was found in 8 of 15 referrals (53.3%).", ["subgroup"]);
cp("h-ppv-2-3", "event-free-survival", "single", "ppv",
  "HPV with cytology triage, positive reflex triage — CIN3+ was found in 4 of 15 referrals (26.7%).", ["subgroup"]);
cp("h-ppv-3-2", "event-free-survival", "single", "ppv",
  "HPV with cytology triage, first referral at surveillance — CIN2+ was found in 2 of 35 referrals (5.7%).", ["subgroup"]);
cp("h-ppv-3-3", "event-free-survival", "single", "ppv",
  "HPV with cytology triage, first referral at surveillance — CIN3+ was found in 1 of 35 referrals (2.9%).", ["subgroup"]);
cp("h-ppv-4-2", "event-free-survival", "single", "ppv",
  "HPV with cytology triage, all pathways — CIN2+ was found in 20 of 75 referrals (26.7%).", ["subgroup"]);
cp("h-ppv-4-3", "event-free-survival", "single", "ppv",
  "HPV with cytology triage, all pathways — CIN3+ was found in 13 of 75 referrals (17.3%).", ["subgroup"]);
cp("d-ppv-1-2", "event-free-survival", "single", "ppv",
  "HPV with dual-stain triage, primary test — CIN2+ was found in 9 of 23 referrals (39.1%).", ["subgroup"]);
cp("d-ppv-1-3", "event-free-survival", "single", "ppv",
  "HPV with dual-stain triage, primary test — CIN3+ was found in 7 of 23 referrals (30.4%).", ["subgroup"]);
cp("d-ppv-2-2", "event-free-survival", "single", "ppv",
  "HPV with dual-stain triage, positive reflex triage — CIN2+ was found in 13 of 34 referrals (38.2%).", ["subgroup"]);
cp("d-ppv-2-3", "event-free-survival", "single", "ppv",
  "HPV with dual-stain triage, positive reflex triage — CIN3+ was found in 9 of 34 referrals (26.5%).", ["subgroup"]);
cp("d-ppv-3-2", "event-free-survival", "single", "ppv",
  "HPV with dual-stain triage, first referral at surveillance — CIN2+ was found in 2 of 22 referrals (9.1%).", ["subgroup"]);
cp("d-ppv-3-3", "event-free-survival", "single", "ppv",
  "HPV with dual-stain triage, first referral at surveillance — CIN3+ was found in 1 of 22 referrals (4.5%).", ["subgroup"]);
cp("d-ppv-4-2", "event-free-survival", "single", "ppv",
  "HPV with dual-stain triage, all pathways — CIN2+ was found in 24 of 79 referrals (30.4%).", ["subgroup"]);
cp("d-ppv-4-3", "event-free-survival", "single", "ppv",
  "HPV with dual-stain triage, all pathways — CIN3+ was found in 17 of 79 referrals (21.5%).", ["subgroup"]);
cp("high", "event-free-survival", "single", "marker",
  "In Compass, high-grade cytology was 0.1% (Cytology).");
cp("low", "event-free-survival", "single", "marker",
  "In Compass, low-grade cytology was 6.6% (Cytology).");
cp("negative", "event-free-survival", "single", "marker",
  "In Compass, negative HPV triage was 66.7% (Low-grade primary cytology).");
cp("agreement", "event-free-survival", "single", "marker",
  "In Compass, weighted agreement on cytology re-reading was 96% (Cytology).");
cp("hpv", "event-free-survival", "single", "marker",
  "In Compass, HPV16/18 positivity was 1.2% (Combined HPV screening arms).");
cp("h16", "event-free-survival", "single", "marker",
  "In Compass, HPV16/18 positivity was 1.3% (HPV with cytology triage).");
cp("hother", "event-free-survival", "single", "marker",
  "In Compass, other oncogenic HPV positivity was 5.5% (HPV with cytology triage).");
cp("d16", "event-free-survival", "single", "marker",
  "In Compass, HPV16/18 positivity was 1.1% (HPV with dual-stain triage).");
cp("dother", "event-free-survival", "single", "marker",
  "In Compass, other oncogenic HPV positivity was 6% (HPV with dual-stain triage).");
cp("href", "treatment-received", "single", "marker",
  "In Compass, high-grade reflex cytology and referral was 13.8% (Other oncogenic HPV with cytology triage).");
cp("dref", "treatment-received", "single", "marker",
  "The paper reports 32 of 120 referred for positive dual staining and prints 26.9%. The fraction and percentage do not agree exactly.");
cp("kappa", "event-free-survival", "single", "marker",
  "Weighted kappa for the independent cytology reading was 0.56.");
cp("ascertain", "treatment-received", "single", "verify",
  "Compass reported 98% for attendance verified with histology.");
cp("invited", "treatment-received", "single", "verify",
  "Compass reported 16% for verification invitation among those without referral.");
cp("uptake", "treatment-received", "single", "verify",
  "Compass reported 25% for verification attendance among invitees.");
cp("additional", "event-free-survival", "random", "verify",
  "Verification found one additional CIN2+ case with cytology and two with HPV plus cytology triage.");
cp("deaths", "overall-survival", "single", "harms",
  "Compass recorded four deaths through August 2016. All were classified as unrelated to screening. No other serious adverse events were reported.");
cp("fatal", "overall-survival", "triage", "harms",
  "Mortality during follow-up was 0.1% in each HPV arm.");
cp("communication", "adverse-event", "random", "harms",
  "Communication problems were reported for one participant in the cytology arm and one in the HPV arm with cytology triage.");
cp("invasive", "event-free-survival", "single", "harms",
  "One stage Ia1 cancer was detected in the HPV arm with cytology triage. No invasive cancers at stage Ia2 or above were reported in follow-up.");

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
