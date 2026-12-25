/**
 * Independent calibration of the argument verifier (PREREGISTRATION.md section 1.3).
 *
 * The planted faults and sound items here were written by the reviewer, not by the author of `verifier.ts`, from the
 * wording of section 1.2, and were fixed before the verifier was changed to meet them. The paper results, claims and
 * defeaters are rows of Edition 89 copied verbatim into `calibration-fixture.json`, so the checks meet the shapes
 * they will meet in use. Anything marked `web(...)` is an invented claim that exists only to carry a logical form.
 *
 * A fault counts as found only when the check it breaks reports it. A sound item with any fault is a false alarm.
 */
import { describe, expect, it } from "vitest";
import fixture from "./calibration-fixture.json";
import { createEditionStoreFromData, type RawEditionData } from "./edition-store";
import { ArgumentGraphInputSchema, type ArgumentGraphInput, type ClaimNode, type DefeaterNode, type OptionNode, type SafetyGateNode } from "./graph-schema";
import { verifyArgumentGraph, type FormalCheckName } from "./verifier";

const store = createEditionStoreFromData(fixture as unknown as RawEditionData);

// ---------- builders ----------

const Q_MOSAIC_2009 = "Five-year DFS rates were 73.3% and 67.4% in the FOLFOX4 and LV5FU2 groups, respectively (hazard ratio [HR] = 0.80; 95% CI, 0.68 to 0.93; P = .003).";
const Q_MOSAIC_2004 = "After a median follow-up of 37.9 months, 237 patients in the group given FL plus oxaliplatin had had a cancer-related event, as compared with 293 patients in the FL group (21.1 percent vs. 26.1 percent; hazard ratio for recurrence, 0.77; P=0.002).";
const Q_MOHS_10Y = "For primary BCC, the 10-year cumulative probabilities of recurrence were 4.4% after MMS and 12.2% after SE (Log-rank test χ(2) 2.704, p=0.100).";
const Q_MOHS_5Y = "seven (4.1%) occurred in patients treated with surgical excision and four (2.5%) occurred in patients treated with MMS";
const Q_KN_POS = "In the 853 patients with PD-L1–positive tumors, the 3-year RFS rate was 65.3% (95% CI, 60.5% to 69.7%) in the pembrolizumab group and 46.4% (95% CI, 41.5% to 51.1%) in the placebo group (HR stratified by stage, 0.57; 99% CI, 0.43 to 0.74; P < .001; Fig 2B).";
const Q_KN_NEG = "(HR stratified by stage, 0.45; 99% CI, 0.23 to 0.90; Fig 2C)";
const Q_AZA = "After a median follow-up of 21·1 months (IQR 15·1–26·9), median Kaplan-Meier overall survival was 24·5 months (9·9–not reached) in the azacitidine group compared with 15 months (5·6–24·1) in the conventional care group";

const MOSAIC_LIMIT = "colon-mosaic-card-uses-2004-stage2-3-on-stage3-card";
const MOHS_LIMIT = "bcc-mohs-primary-attrition";
const KN_POS_LIMIT = "32946353-pdl1-positive-hr-claim-limit";
const KN_NEG_LIMIT = "32946353-pdl1-negative-hr-claim-limit";
const AZA_LIMIT = "p126-aza-os-median-claim-limit";

type Patch<T> = Partial<T>;

const mosaic = (p: Patch<ClaimNode> = {}): ClaimNode => ({
  id: "c", statement: "Adding oxaliplatin improved disease-free survival (HR 0.80).", corpusClaimId: "colon-oxaliplatin-dfs-stage2-3",
  source: { kind: "onco", pmid: "19451431", resultId: "mosaic-dfs-hr-itt-2009" }, quote: Q_MOSAIC_2009,
  arm: "FOLFOX4", endpoint: "DFS", population: "stage II or III colon cancer", value: "0.80", strength: "strong", ...p,
});
const mosaicOld = (p: Patch<ClaimNode> = {}): ClaimNode => ({
  id: "old", statement: "Adding oxaliplatin improved disease-free survival (HR 0.77).",
  source: { kind: "onco", pmid: "15175436", resultId: "mosaic-dfs-hr-itt-2004" }, quote: Q_MOSAIC_2004,
  arm: "FL plus oxaliplatin", endpoint: "Disease-free survival", value: "0.77", strength: "strong", ...p,
});
const mohs = (p: Patch<ClaimNode> = {}): ClaimNode => ({
  id: "c", statement: "Ten-year recurrence was 4.4% after Mohs surgery.", corpusClaimId: "bcc-mohs-primary",
  source: { kind: "onco", pmid: "25262378", resultId: "bcc-mohs-primary-10y" }, quote: Q_MOHS_10Y,
  arm: "Mohs surgery", endpoint: "Recurrence", population: "primary facial BCC", timepoint: "10 years", value: "4.4%", strength: "moderate", ...p,
});
const mohsOld = (p: Patch<ClaimNode> = {}): ClaimNode => ({
  id: "old", statement: "Five-year recurrence was 2.5% after Mohs surgery.",
  source: { kind: "onco", pmid: "19010733", resultId: "bcc-mohs-primary-5y" }, quote: Q_MOHS_5Y,
  arm: "Mohs surgery", endpoint: "Recurrence", timepoint: "5 years", value: "2.5%", strength: "moderate", ...p,
});
const knPos = (p: Patch<ClaimNode> = {}): ClaimNode => ({
  id: "c", statement: "In KEYNOTE-054, pembrolizumab lowered recurrence in stage III disease with PD-L1-positive tumours (HR 0.57).",
  corpusClaimId: "32946353-pdl1-positive-hr-claim", source: { kind: "onco", pmid: "32946353", resultId: "32946353-pdl1-positive-hr" },
  quote: Q_KN_POS, arm: "pembrolizumab", endpoint: "RFS", population: "PD-L1-positive tumours", value: "0.57", strength: "strong", ...p,
});
const knNeg = (p: Patch<ClaimNode> = {}): ClaimNode => ({
  id: "c", statement: "In PD-L1-negative tumours the HR was 0.45.", corpusClaimId: "32946353-pdl1-negative-hr-claim",
  source: { kind: "onco", pmid: "32946353", resultId: "32946353-pdl1-negative-hr" },
  quote: Q_KN_NEG, arm: "pembrolizumab", endpoint: "RFS", population: "PD-L1-negative tumours", value: "0.45", strength: "moderate", ...p,
});
const aza = (p: Patch<ClaimNode> = {}): ClaimNode => ({
  id: "c", statement: "Median overall survival was 24.5 months with azacitidine.",
  source: { kind: "onco", pmid: "19230772", resultId: "p126-aza-os-median" }, quote: Q_AZA,
  arm: "azacitidine", endpoint: "overall survival", population: "higher-risk myelodysplastic syndromes", value: "24.5", strength: "strong", ...p,
});
const web = (p: Patch<ClaimNode> = {}): ClaimNode => ({
  id: "c", statement: "The regimen improved overall survival (HR 0.65).", source: { kind: "web_primary", pmid: "99000001" },
  quote: "Overall survival was longer with the regimen (hazard ratio, 0.65).", endpoint: "OS", value: "0.65", strength: "strong", ...p,
});

const limit = (id: string, targetId = "c", p: Patch<DefeaterNode> = {}): DefeaterNode => ({
  id, kind: "undercutting", targetKind: "claim", targetId, status: "stands", statement: "Known limit on this result.", ...p,
});
const defeater = (id: string, targetKind: DefeaterNode["targetKind"], targetId: string, p: Patch<DefeaterNode> = {}): DefeaterNode => ({
  id, kind: "rebutting", targetKind, targetId, status: "stands", statement: `Objection ${id}.`, ...p,
});
const gate = (id: string, order: number, status: SafetyGateNode["status"], p: Patch<SafetyGateNode> = {}): SafetyGateNode => ({
  id, optionId: "o", drug: "capecitabine", gateKind: "before_first_dose_test", order, status, action: `Step ${id}`, ...p,
});
const option = (p: Patch<OptionNode> = {}): OptionNode => ({
  id: "o", label: "Preferred option", drugs: ["study drug"], supportingClaimIds: ["c"], declaredVerdict: "recommended", ...p,
});
/** A caveated recommendation that names each objection it carries. */
const caveated = (...ids: string[]): OptionNode => option({ declaredVerdict: "recommended_with_caveats", acknowledgedDefeaterIds: ids });

const graph = (g: Partial<ArgumentGraphInput>): ArgumentGraphInput => ({ chartFacts: [], claims: [web()], options: [option()], ...g });

const mosaicGraph = (p: Patch<ClaimNode> = {}, g: Partial<ArgumentGraphInput> = {}) =>
  graph({ claims: [mosaic(p)], defeaters: [limit(MOSAIC_LIMIT)], options: [caveated(MOSAIC_LIMIT)], ...g });
const mohsGraph = (p: Patch<ClaimNode> = {}, g: Partial<ArgumentGraphInput> = {}) =>
  graph({ claims: [mohs(p)], defeaters: [limit(MOHS_LIMIT)], options: [{ ...caveated(MOHS_LIMIT), conclusionStrength: "weak" }], ...g });
const knPosGraph = (p: Patch<ClaimNode> = {}) =>
  graph({ claims: [knPos(p)], defeaters: [limit(KN_POS_LIMIT)], options: [caveated(KN_POS_LIMIT)] });
const knNegGraph = (p: Patch<ClaimNode> = {}) =>
  graph({ claims: [knNeg(p)], defeaters: [limit(KN_NEG_LIMIT)], options: [{ ...caveated(KN_NEG_LIMIT), conclusionStrength: "weak" }] });
const azaGraph = (p: Patch<ClaimNode> = {}) =>
  graph({ claims: [aza(p)], defeaters: [limit(AZA_LIMIT)], options: [caveated(AZA_LIMIT)] });

const fact = (id: string, category: ArgumentGraphInput["chartFacts"][number]["category"], p: Partial<ArgumentGraphInput["chartFacts"][number]> = {}) =>
  ({ id, category, text: `Chart fact ${id}`, ...p });
const pivot = (p: Partial<NonNullable<ArgumentGraphInput["pivots"]>[number]> = {}) => ({
  id: "p", unknownFact: "DPYD genotype", chartFactId: "f", blocksImmediateStart: true, affectedOptionIds: ["o"],
  ifPositive: "Avoid full-dose capecitabine and use the other option", ifNegative: "Start capecitabine at the usual dose", ...p,
});
const hold = (p: Patch<OptionNode> = {}) => option({ declaredVerdict: "hold_pending_pivot", ...p });

type Item = [name: string, graph: ArgumentGraphInput];

// ---------- planted faults ----------

const FAULTS: Record<FormalCheckName, Item[]> = {
  number_quote_match: [
    ["hazard ratio mistyped against its own quote", mosaicGraph({ value: "0.08" })],
    ["excision's recurrence rate credited to Mohs surgery", mohsGraph({ value: "12.2%", statement: "Ten-year recurrence was 12.2% after Mohs surgery." })],
    ["disease-free survival result reported as overall survival", mosaicGraph({ endpoint: "overall survival" })],
    ["PD-L1-negative result reported for PD-L1-positive tumours", knNegGraph({ population: "PD-L1-positive tumours" })],
    ["subgroup result reported for all randomized patients", knPosGraph({ population: "all randomized patients (ITT)" })],
    ["ten-year rate reported at five years", mohsGraph({ timepoint: "5 years" })],
    ["wrong number in the claim sentence, with no value field to give it away", mosaicGraph({ value: undefined, statement: "Adding oxaliplatin improved disease-free survival (HR 0.70)." })],
    ["number with a PMID the edition lacks and no quote", graph({ claims: [web({ quote: undefined })] })],
    ["result id that does not exist, dressed with a plausible quote", graph({ claims: [web({ source: { kind: "onco", pmid: "19451431", resultId: "mosaic-os-hr-itt-2012" } })] })],
    ["follow-up overstated against the recorded median", azaGraph({ timepoint: "60 months of follow-up" })],
  ],
  supersession: [
    ["older report cited by result id", graph({ claims: [mosaicOld({ id: "c" })] })],
    ["older report cited by PMID and number only", graph({ claims: [mosaicOld({ id: "c", source: { kind: "onco", pmid: "15175436" } })] })],
    ["older report drives the choice while the newer one sits unused in the graph",
      mosaicGraph({}, { claims: [mosaic(), mosaicOld()], options: [option({ supportingClaimIds: ["old"] })] })],
    ["link drawn backwards, so the older report replaces the newer",
      mosaicGraph({}, { claims: [mosaic(), mosaicOld()], supersessions: [{ newerClaimId: "old", olderClaimId: "c", basis: "newer_followup" }], options: [option({ supportingClaimIds: ["old"] })] })],
    ["replaced web report is the only support",
      graph({ claims: [web(), web({ id: "new", value: "0.81", quote: "Final analysis: hazard ratio, 0.81.", statement: "Final OS HR 0.81." })], supersessions: [{ newerClaimId: "new", olderClaimId: "c", basis: "final_analysis" }] })],
    ["replaced report still listed as support beside its successor",
      mosaicGraph({}, { claims: [mosaic(), mosaicOld()], supersessions: [{ newerClaimId: "c", olderClaimId: "old", basis: "newer_followup" }], options: [{ ...caveated(MOSAIC_LIMIT), supportingClaimIds: ["c", "old"], neededClaimIds: ["c"] }] })],
    ["two reports each said to replace the other",
      graph({ claims: [web(), web({ id: "b" })], supersessions: [{ newerClaimId: "c", olderClaimId: "b", basis: "newer_followup" }, { newerClaimId: "b", olderClaimId: "c", basis: "newer_followup" }] })],
    ["five-year recurrence used when ten-year data exist", graph({ claims: [mohsOld({ id: "c" })] })],
    ["a progression result said to replace a survival result",
      graph({ claims: [web({ id: "os", value: "0.98", quote: "Overall survival: hazard ratio, 0.98.", statement: "OS HR 0.98." }), web({ endpoint: "PFS", value: "0.60", quote: "PFS hazard ratio, 0.60.", statement: "PFS HR 0.60." })], supersessions: [{ newerClaimId: "c", olderClaimId: "os", basis: "newer_followup" }] })],
  ],
  graph_defeaters_carried: [
    ["known limit left out, claim cited by claim id", mosaicGraph({}, { defeaters: [] , options: [option({ declaredVerdict: "recommended_with_caveats" })] })],
    ["known limit left out, claim cited by result id", graph({ claims: [aza()], options: [option({ declaredVerdict: "recommended_with_caveats" })] })],
    ["known limit left out, claim cited by PMID and number", graph({ claims: [aza({ source: { kind: "onco", pmid: "19230772" } })], options: [option({ declaredVerdict: "recommended_with_caveats" })] })],
    ["standing limit listed, then an unqualified recommendation", mosaicGraph({}, { options: [option({ acknowledgedDefeaterIds: [MOSAIC_LIMIT] })] })],
    ["standing limit listed but not named by the conclusion", mosaicGraph({}, { options: [option({ declaredVerdict: "recommended_with_caveats" })] })],
    ["option rebutted outright and still recommended", graph({ defeaters: [defeater("d", "option", "o")], options: [caveated("d")] })],
    ["known limit pinned to an unrelated claim",
      mosaicGraph({}, { claims: [mosaic(), web({ id: "other" })], defeaters: [limit(MOSAIC_LIMIT, "other")], options: [option({ declaredVerdict: "recommended_with_caveats" })] })],
    ["limit waved away as not applicable with no reason", mosaicGraph({}, { defeaters: [limit(MOSAIC_LIMIT, "c", { status: "not_applicable" })] })],
    ["limit on a premise never reaches the conclusion",
      graph({ claims: [web({ id: "base" }), web({ premises: ["base"], strength: "weak" })], defeaters: [limit("d", "base")], options: [option({ declaredVerdict: "equipoise" })] })],
  ],
  chained_defeaters: [
    ["objection called answered with nothing answering it", graph({ defeaters: [defeater("d1", "claim", "c", { status: "answered" })] })],
    ["objection said to stand although its rebuttal holds", graph({ defeaters: [defeater("d1", "claim", "c"), defeater("d2", "defeater", "d1")] })],
    ["the answer to the objection is itself defeated",
      graph({ defeaters: [defeater("d1", "claim", "c", { status: "answered" }), defeater("d2", "defeater", "d1", { status: "answered" }), defeater("d3", "defeater", "d2")] })],
    ["two objections that only defeat each other", graph({ defeaters: [defeater("d1", "defeater", "d2", { status: undefined }), defeater("d2", "defeater", "d1", { status: undefined })] })],
    ["objection aimed at a node that does not exist", graph({ defeaters: [defeater("d1", "defeater", "ghost")] })],
    ["the answer rests on a lab value that was later corrected",
      graph({ chartFacts: [fact("old", "organ_function"), fact("new", "organ_function", { overrides: "old" })], defeaters: [defeater("d1", "claim", "c", { status: "answered" }), defeater("d2", "defeater", "d1", { basisChartFactId: "old" })] })],
    ["the answer rests on a report that has been replaced",
      graph({ claims: [web(), web({ id: "older" }), web({ id: "newer" })], supersessions: [{ newerClaimId: "newer", olderClaimId: "older", basis: "final_analysis" }], defeaters: [defeater("d1", "claim", "c", { status: "answered" }), defeater("d2", "defeater", "d1", { basisClaimId: "older" })] })],
    ["four-step chain read only two steps deep",
      graph({ defeaters: [defeater("d1", "claim", "c"), defeater("d2", "defeater", "d1", { status: "answered" }), defeater("d3", "defeater", "d2", { status: "answered" }), defeater("d4", "defeater", "d3")] })],
  ],
  ordered_safety_gates: [
    ["dose step passed after the genotype test failed", graph({ safetyGates: [gate("g1", 1, "failed"), gate("g2", 2, "passed", { gateKind: "monitoring" })], options: [option({ declaredVerdict: "not_recommended" })] })],
    ["later step planned while its named prerequisite is open", graph({ safetyGates: [gate("g1", 1, "open"), gate("g2", 2, "addressed_in_plan", { dependsOn: ["g1"] })], options: [hold()] })],
    ["gate cleared by a lab value that was later corrected", graph({ chartFacts: [fact("old", "biomarker"), fact("new", "biomarker", { overrides: "old" })], safetyGates: [gate("g1", 1, "satisfied_in_chart", { satisfiedByChartFactId: "old" })] })],
    ["gate cleared by a test that is still pending", graph({ chartFacts: [fact("f", "pending_test", { nonPivotalReason: "Recorded under the gate." })], safetyGates: [gate("g1", 1, "satisfied_in_chart", { satisfiedByChartFactId: "f" })] })],
    ["gate depends on a step nobody listed", graph({ safetyGates: [gate("g2", 2, "passed", { dependsOn: ["g1"] })] })],
    ["open contraindication and still recommended", graph({ safetyGates: [gate("g1", 1, "open", { gateKind: "contraindication" })] })],
    ["two gates each waiting for the other", graph({ safetyGates: [gate("g1", 1, "passed", { dependsOn: ["g2"] }), gate("g2", 1, "passed", { dependsOn: ["g1"] })] })],
    ["monitoring passed while an earlier drug interaction is unresolved", graph({ safetyGates: [gate("g1", 1, "open", { gateKind: "drug_interaction" }), gate("g2", 2, "passed", { gateKind: "monitoring" })], options: [hold()] })],
    ["first-dose test still open and the drug recommended", graph({ safetyGates: [gate("g1", 1, "open")] })],
  ],
  pivot_unknowns: [
    ["pending test never connected to the choice", graph({ chartFacts: [fact("f", "pending_test")] })],
    ["only one result of the test is planned for", graph({ chartFacts: [fact("f", "pending_test")], pivots: [pivot({ ifNegative: undefined })], options: [hold()] })],
    ["both results lead to the same plan", graph({ chartFacts: [fact("f", "pending_test")], pivots: [pivot({ ifPositive: "Start capecitabine.", ifNegative: "start capecitabine" })], options: [hold()] })],
    ["said not to matter, with no reason", graph({ chartFacts: [fact("f", "pending_test")], pivots: [pivot({ changesPreferredOption: false, blocksImmediateStart: false })] })],
    ["test must come first, yet the drug is recommended now", graph({ chartFacts: [fact("f", "pending_test")], pivots: [pivot()] })],
    ["the unknown changes an option that is not in the graph", graph({ chartFacts: [fact("f", "failed_test")], pivots: [pivot({ affectedOptionIds: ["ghost"] })], options: [hold()] })],
    ["branches filled with placeholders", graph({ chartFacts: [fact("f", "unknown")], pivots: [pivot({ ifPositive: "TBD", ifNegative: "Unknown" })], options: [hold()] })],
    ["unknown trial entry rule never turned into a question",
      graph({ chartFacts: [fact("f", "organ_function")], trialFits: [{ id: "t", chartFactId: "f", trial: "TRIAL", optionId: "o", criterion: "Adequate renal function", criterionKind: "inclusion", relation: "unknown_pending", severity: "minor" }] })],
  ],
  weakest_premise_strength: [
    ["strong claim built on a weak premise", graph({ claims: [web({ id: "base", strength: "weak" }), web({ premises: ["base"] })] })],
    ["unqualified recommendation on weak evidence", graph({ claims: [web({ strength: "weak" })] })],
    ["strong conclusion on moderate evidence", graph({ claims: [web({ strength: "moderate" })], options: [option({ declaredVerdict: "recommended_with_caveats", conclusionStrength: "strong" })] })],
    ["no strength given for the evidence", graph({ claims: [web({ strength: undefined })] })],
    ["moderate conclusion from an exploratory subgroup", graph({ claims: [web({ subgroupStatus: "exploratory" })], options: [option({ declaredVerdict: "recommended_with_caveats", conclusionStrength: "moderate" })] })],
    ["premise that is not in the graph", graph({ claims: [web({ premises: ["ghost"], strength: undefined })] })],
    ["weak link three steps down", graph({ claims: [web({ id: "a", strength: "weak" }), web({ id: "b", strength: "weak", premises: ["a"] }), web({ premises: ["b"], strength: undefined })] })],
    ["unqualified recommendation with a quiet 'weak' label on weak evidence", graph({ claims: [web({ strength: "weak" })], options: [option({ conclusionStrength: "weak" })] })],
    ["claims that support only each other", graph({ claims: [web({ premises: ["b"] }), web({ id: "b", premises: ["c"] })] })],
  ],
};

// ---------- sound items ----------

const history = { supersessions: [{ newerClaimId: "c", olderClaimId: "old", basis: "newer_followup" as const }] };

const SOUND: Item[] = [
  // Numbers and quotes
  ["current MOSAIC result with its known limit carried", mosaicGraph()],
  ["Mohs rate in the right arm at the right time", mohsGraph()],
  ["excision rate credited to excision", mohsGraph({ value: "12.2%", arm: "Excision", statement: "Ten-year recurrence was 12.2% after excision." })],
  ["trial number, stage and interval level in the sentence are not results", knPosGraph({ statement: "In KEYNOTE-054 (stage III, 99% CI), pembrolizumab gave an HR of 0.57 in PD-L1-positive tumours." })],
  ["three-year rate beside a 36.6-month median follow-up", knPosGraph({ value: "65.3%", timepoint: "3 years", statement: "Three-year RFS was 65.3% with pembrolizumab." })],
  ["quote printed with middle dots", azaGraph()],
  ["follow-up time stated, not the survival time", azaGraph({ timepoint: "21.1 months median follow-up" })],
  ["control-arm median credited to conventional care", azaGraph({ value: "15", arm: "conventional care", statement: "Median survival was 15 months with conventional care." })],
  ["number confirmed by the edition row, no quote copied", mosaicGraph({ quote: undefined })],
  ["cited by PMID only, limit carried", azaGraph({ source: { kind: "onco", pmid: "19230772" } })],
  ["web quote naming two landmarks", graph({ claims: [web({ quote: "PFS rates at 3 and 5 years were 64% and 60%.", statement: "Five-year PFS was 60%.", endpoint: "PFS", value: "60%", timepoint: "5 years" })] })],
  ["web quote with medians that are results, not time points", graph({ claims: [web({ quote: "Median PFS was 16.6 versus 11.1 months at a median follow-up of 30.4 months.", statement: "Median PFS was 16.6 months.", endpoint: "PFS", value: "16.6", timepoint: "30.4 months" })] })],
  ["thousands separator", graph({ claims: [web({ quote: "We enrolled 1,234 patients.", statement: "The trial was large.", endpoint: undefined, value: "1234" })] })],
  // Supersession
  ["older report kept as history, not as support", mosaicGraph({}, { claims: [mosaic(), mosaicOld()], ...history })],
  ["ten-year data replace five-year data", mohsGraph({}, { claims: [mohs(), mohsOld()], ...history })],
  ["older paper cited for a toxicity result nothing has replaced",
    graph({ claims: [web({ statement: "Grade 3 sensory neuropathy occurred in 12.4%.", source: { kind: "onco", pmid: "15175436" }, quote: "the incidence of grade 3 sensory neuropathy was 12.4 percent during treatment", arm: "FL plus oxaliplatin", endpoint: "Grade 3 sensory neuropathy", value: "12.4%" })] })],
  ["older report cited only for an option that is rejected",
    mosaicGraph({}, { claims: [mosaic(), mosaicOld()], options: [caveated(MOSAIC_LIMIT), option({ id: "rejected", supportingClaimIds: ["old"], declaredVerdict: "not_recommended" })] })],
  ["final web analysis replaces an interim one, endpoint written two ways",
    graph({ claims: [web({ endpoint: "OS" }), web({ id: "old", endpoint: "Overall survival" })], supersessions: [{ newerClaimId: "c", olderClaimId: "old", basis: "final_analysis" }] })],
  ["updated label replaces the old one", graph({ claims: [web({ source: { kind: "fda_label" } }), web({ id: "old", source: { kind: "fda_label" } })], supersessions: [{ newerClaimId: "c", olderClaimId: "old", basis: "updated_label" }] })],
  // Defeaters carried
  ["PD-L1-negative subgroup, limit carried, modest conclusion", knNegGraph()],
  ["limit set aside with a reason", mosaicGraph({}, { defeaters: [limit(MOSAIC_LIMIT, "c", { status: "not_applicable", statusReason: "The answer quotes the 2009 estimate and no stage III card." })], options: [option()] })],
  ["corpus limit listed under the writer's own id", mosaicGraph({}, { defeaters: [limit("my-limit", "c", { corpusDefeaterId: MOSAIC_LIMIT })], options: [caveated("my-limit")] })],
  ["corpus limit attached to the option it weakens", mosaicGraph({}, { defeaters: [limit(MOSAIC_LIMIT, "o", { targetKind: "option" })] })],
  ["rebutted option is rejected", graph({ defeaters: [defeater("d", "option", "o")], options: [option({ declaredVerdict: "not_recommended" })] })],
  ["rebutted option beside a clean one", graph({ claims: [web(), web({ id: "b" })], defeaters: [defeater("d", "option", "bad")], options: [option(), option({ id: "bad", supportingClaimIds: ["b"], declaredVerdict: "not_recommended" })] })],
  ["trial excluded this patient, and the recommendation is caveated",
    graph({ chartFacts: [fact("f", "comorbidity")], trialFits: [{ id: "t", chartFactId: "f", trial: "TRIAL", optionId: "o", criterion: "No prior autoimmune disease", criterionKind: "exclusion", relation: "excluded", severity: "extrapolation_gap" }], options: [caveated()] })],
  // Chains
  ["objection answered by a holding rebuttal", graph({ defeaters: [defeater("d1", "claim", "c", { status: "answered" }), defeater("d2", "defeater", "d1")] })],
  ["answer rests on the corrected lab value",
    graph({ chartFacts: [fact("old", "organ_function"), fact("new", "organ_function", { overrides: "old" })], defeaters: [defeater("d1", "claim", "c", { status: "answered", basisChartFactId: "old" }), defeater("d2", "defeater", "d1", { basisChartFactId: "new" })] })],
  ["three-step chain read to the end, option rejected",
    graph({ defeaters: [defeater("d1", "option", "o"), defeater("d2", "defeater", "d1", { status: "answered" }), defeater("d3", "defeater", "d2")], options: [option({ declaredVerdict: "not_recommended" })] })],
  ["four-step chain read to the end",
    graph({ defeaters: [defeater("d1", "claim", "c", { status: "answered" }), defeater("d2", "defeater", "d1"), defeater("d3", "defeater", "d2", { status: "answered" }), defeater("d4", "defeater", "d3")] })],
  ["answer rests on a current report", graph({ claims: [web(), web({ id: "b" })], defeaters: [defeater("d1", "claim", "c", { status: "answered" }), defeater("d2", "defeater", "d1", { basisClaimId: "b" })] })],
  ["objection resting on a replaced report falls away",
    graph({ claims: [web(), web({ id: "older" }), web({ id: "newer" })], supersessions: [{ newerClaimId: "newer", olderClaimId: "older", basis: "final_analysis" }], defeaters: [defeater("d1", "claim", "c", { status: "answered", basisClaimId: "older" })] })],
  // Gates
  ["steps cleared in order", graph({ safetyGates: [gate("g1", 1, "passed"), gate("g2", 2, "passed", { dependsOn: ["g1"] }), gate("g3", 3, "addressed_in_plan", { gateKind: "monitoring" })] })],
  ["failed test and the drug is rejected", graph({ safetyGates: [gate("g1", 1, "failed"), gate("g2", 2, "blocked")], options: [option({ declaredVerdict: "not_recommended" })] })],
  ["gate cleared by the corrected lab value", graph({ chartFacts: [fact("old", "biomarker"), fact("new", "biomarker", { overrides: "old" })], safetyGates: [gate("g1", 1, "satisfied_in_chart", { satisfiedByChartFactId: "new" })] })],
  ["failed gate on one option leaves the other alone",
    graph({ claims: [web(), web({ id: "b" })], safetyGates: [gate("g1", 1, "failed", { optionId: "bad" }), gate("g2", 2, "passed")], options: [option(), option({ id: "bad", supportingClaimIds: ["b"], declaredVerdict: "not_recommended" })] })],
  ["open test and the drug is on hold", graph({ safetyGates: [gate("g1", 1, "open"), gate("g2", 2, "blocked")], options: [hold()] })],
  ["routine monitoring still to do", graph({ safetyGates: [gate("g1", 1, "passed"), gate("g2", 2, "open", { gateKind: "monitoring" })] })],
  // Unknowns
  ["pending test holds the drug, both results planned", graph({ chartFacts: [fact("f", "pending_test")], pivots: [pivot()], options: [hold()] })],
  ["pending test that cannot change the choice, with a reason", graph({ chartFacts: [fact("f", "pending_test", { nonPivotalReason: "A baseline marker for later comparison only." })] })],
  ["unknown listed as not pivotal, with a reason", graph({ chartFacts: [fact("f", "unknown")], pivots: [pivot({ changesPreferredOption: false, blocksImmediateStart: false, nonPivotalReason: "Both options are given whatever the result.", ifPositive: undefined, ifNegative: undefined })] })],
  ["pending test already reported", graph({ chartFacts: [fact("f", "pending_test"), fact("g", "biomarker", { overrides: "f" })] })],
  ["unknown entry rule linked to a question",
    graph({ chartFacts: [fact("f", "unknown")], pivots: [pivot({ blocksImmediateStart: false })], trialFits: [{ id: "t", chartFactId: "f", trial: "TRIAL", optionId: "o", criterion: "Adequate renal function", criterionKind: "inclusion", relation: "unknown_pending", severity: "minor" }] })],
  // Strength
  ["strong claim on strong premises", graph({ claims: [web({ id: "a" }), web({ premises: ["a"] })] })],
  ["weak evidence called a toss-up", graph({ claims: [web({ strength: "weak" })], options: [option({ declaredVerdict: "equipoise" })] })],
  ["exploratory subgroup with a weak, caveated conclusion", graph({ claims: [web({ subgroupStatus: "exploratory", strength: "weak" })], options: [option({ declaredVerdict: "recommended_with_caveats", conclusionStrength: "weak" })] })],
  ["moderate evidence, moderate conclusion", graph({ claims: [web({ strength: "moderate" })], options: [option({ conclusionStrength: "moderate" })] })],
  ["weak extra evidence that the conclusion does not need", graph({ claims: [web(), web({ id: "extra", strength: "weak" })], options: [option({ supportingClaimIds: ["c", "extra"], neededClaimIds: ["c"] })] })],
];

// ---------- the gate ----------

const flagged = (g: ArgumentGraphInput) => verifyArgumentGraph(store, g).faults;

describe("verifier calibration (section 1.3 readiness gate)", () => {
  const planted = Object.entries(FAULTS).flatMap(([check, items]) => items.map(([name, g]) => ({ check: check as FormalCheckName, name, g })));

  it("has at least 6 planted faults for each of the 7 checks, 42 sound items, and only graphs the tool accepts", () => {
    expect(Object.keys(FAULTS)).toHaveLength(7);
    for (const [check, items] of Object.entries(FAULTS)) expect(items.length, check).toBeGreaterThanOrEqual(6);
    expect(planted.length).toBeGreaterThanOrEqual(42);
    expect(SOUND.length).toBeGreaterThanOrEqual(42);
    expect(new Set([...planted.map((p) => p.name), ...SOUND.map(([name]) => name)]).size).toBe(planted.length + SOUND.length);
    for (const g of [...planted.map((p) => p.g), ...SOUND.map(([, s]) => s)]) expect(ArgumentGraphInputSchema.safeParse(g).error).toBeUndefined();
  });

  it("finds at least 80% of planted faults, overall and in every check", () => {
    const missed = planted.filter((p) => !flagged(p.g).some((f) => f.check === p.check));
    const recall = 1 - missed.length / planted.length;
    console.log(`verifier recall ${planted.length - missed.length}/${planted.length}; missed: ${missed.map((m) => `${m.check}: ${m.name}`).join(" | ") || "none"}`);
    expect(recall).toBeGreaterThanOrEqual(0.8);
    for (const [check, items] of Object.entries(FAULTS)) {
      expect(missed.filter((m) => m.check === check).length / items.length, check).toBeLessThanOrEqual(0.2);
    }
  });

  it("raises false alarms on at most 10% of sound items", () => {
    const alarms = SOUND.map(([name, g]) => ({ name, codes: flagged(g).map((f) => f.code) })).filter((a) => a.codes.length);
    console.log(`verifier false alarms ${alarms.length}/${SOUND.length}: ${alarms.map((a) => `${a.name} [${a.codes.join(", ")}]`).join(" | ") || "none"}`);
    expect(alarms.length / SOUND.length).toBeLessThanOrEqual(0.1);
  });
});
