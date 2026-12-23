/**
 * Real-world questions about early breast cancer. Public trial populations only.
 * These are expectations about the evidence a reader should see, not advice.
 * No stored graph keys, downloaded index or network lookups enter the benchmark.
 */
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { matchReasoningForQuestion, type ReasoningAskIndex } from "@/lib/ask-reasoning";
import { graph } from "@/lib/graph";
import type { ArgumentGraph, Claim, EvidenceLine } from "./argument";
import { buildReasoningAskIndex, type ReasoningCorpus } from "./ask-reasoning-build";
import { evaluateDecision, optionSituations, type DecisionOption, type Eligibility } from "./decision";
import { interventionDrugs, interventionKey } from "./intervention";
import { traceLineage, type LineageTrace } from "./lineage";
import { corpusLineageContext } from "./lineage-export";
import { compareOptions, GRADE_TIERS, validatePlan, type GradeTier } from "./reasoner";
import { SituationSchema, within, type Dimension, type Situation } from "./situation";

export type ClaimProbe = {
  label: string;
  kind: Claim["kind"];
  patient: Situation;
  drugs?: string[];
  cites?: string[];
  inference?: EvidenceLine["inference"][];
  tierAtMost?: GradeTier;
  tierAtLeast?: GradeTier;
  openDefeater?: boolean;
  ongoing?: string[];
  headOfChain?: true;
  topic?: RegExp;
  stratum?: Dimension;
  // With `stratum`: the claim may cover several values, all from this list and including the patient's.
  // For trials whose population spans them (B-51 ypN0 with isolated cells).
  stratumWithin?: string[];
  endpoint?: NonNullable<Claim["outcome"]>["endpoint"];
  premisesCite?: string[];
};
export type AskProbe = {
  q: string;
  expect: "card" | "silent";
  cites?: string[];
  ongoing?: string[];
  mustNot?: { phases?: string[]; drugs?: string[]; responses?: string[]; receptors?: string[] };
};

// Drug options are exact single agents. Procedures can be typed interventions
// or clinical labels (the original breast surgery model has empty interventions).
type Intervention = string | RegExp;
type Visit = {
  label: string;
  patient: Situation;
  option: Intervention;
  eligibility?: Eligibility;
  missing?: Dimension;
  incomparable?: Intervention;
  reads?: Dimension;
  uncertainty?: string[];
  open?: boolean;
  plan?: { with: Intervention; warning: "untested-combination" | "combination-safety-evidence" };
  // Exercise the neighbouring model even when the expected new slice is absent.
  scope?: Dimension;
};
export type RealWorldCase = {
  id: string;
  theme: string;
  question: string;
  decision: Visit[];
  claims: ClaimProbe[];
  lineage: { pmids: string[]; ncts: string[] };
  ask: AskProbe[];
};

const breast = (facts: Omit<Situation, "cancer">): Situation =>
  SituationSchema.parse({ cancer: "breast-cancer", ...facts });
const neo = breast({ clinicalStage: ["II"], receptorStatus: ["triple-negative"], phase: ["neoadjuvant"] });
const rd = breast({ ...neo, phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"], neoadjuvantImmunotherapy: ["given"] });
const carrier = breast({ ...rd, germlineBrca: ["pathogenic-variant"] });
const chemo = breast({ ...rd, neoadjuvantImmunotherapy: ["not-given"] });
const chemoCarrier = breast({ ...chemo, germlineBrca: ["pathogenic-variant"] });
const complete = breast({ ...rd, pathologicResponse: ["pcr"], residualNodes: ["ypn0"] });
const basal = breast({ ...chemo, intrinsicSubtype: ["basal"] });
const nonBasal = breast({ ...chemo, intrinsicSubtype: ["non-basal"] });
const highBurden = breast({ ...rd, pathologicResponse: ["rcb-iii"], residualNodes: ["ypn-positive"] });
const detected = breast({ ...rd, ctdna: ["detected"] });
const primary = breast({ ...neo, phase: ["adjuvant-after-primary-surgery"] });
const hr = breast({ ...primary, receptorStatus: ["hr-positive-her2-negative"] });
const planning = breast({ clinicalStage: ["II"], receptorStatus: ["triple-negative"], germlineBrca: ["pathogenic-variant"],
  ageBand: ["under-70"], breastProcedure: ["planning"], conservationWithRt: ["feasible"] });
const local = breast({ clinicalStage: ["II"], breastProcedure: ["planning"], conservationWithRt: ["feasible"] });
const nsmLocal = breast({ ...local, phase: ["adjuvant-after-primary-surgery"], mastectomyType: ["nipple-sparing"], nippleMargin: ["negative"], tumourToNippleDistance: ["1-to-2cm"] });
const nsmPostNeo = breast({ ...rd, mastectomyType: ["nipple-sparing"], nippleMargin: ["negative"], tumourToNippleDistance: ["1-to-2cm"] });
const multiLocal = breast({ ...local, mastectomyType: ["breast-conserving"], breastFocality: ["multifocal-multicentric"] });
const axilla = breast({ ...rd, breastProcedure: ["planning"], axillaryFinding: ["clinically-negative"],
  baselineNodalStatus: ["cN1"], postNeoadjuvantClinicalNodes: ["ycN0"], axillaryStagingMethod: ["targeted-axillary-dissection"] });
const axillaItc = breast({ ...axilla, postNeoadjuvantPathNodes: ["ypN-itc"] });
const cleared = breast({ ...rd, breastProcedure: ["mastectomy"], axillaryFinding: ["clinically-negative"], residualNodes: ["ypn0"],
  baselineNodalStatus: ["cN1"], postNeoadjuvantClinicalNodes: ["ycN0"], postNeoadjuvantPathNodes: ["ypN0"],
  axillaryStagingMethod: ["slnb-3plus-dual-tracer"], breastB51Criteria: ["meets"] });
const involved = breast({ ...rd, breastProcedure: ["mastectomy"], residualNodes: ["ypn-positive"],
  baselineNodalStatus: ["cN1"], postNeoadjuvantClinicalNodes: ["ycN0"], postNeoadjuvantPathNodes: ["ypN-macro"],
  axillaryStagingMethod: ["targeted-axillary-dissection"] });
const upfrontN0 = breast({ ...primary, breastProcedure: ["conservation"], baselineNodalStatus: ["cN0"], axillaryFinding: ["sentinel-1-2-macro"] });
const upfrontMastectomy = breast({ ...primary, breastProcedure: ["mastectomy"], axillaryNodes: ["1-3"], axillaryStagingMethod: ["alnd"], breastSupremoRisk: ["intermediate"] });
const upfrontConserved = breast({ ...primary, breastProcedure: ["conservation"], axillaryNodes: ["1-3"] });
const conserved = breast({ ...primary, breastProcedure: ["conservation"], breastRtOmission: ["outside-ng101"], breastRtField: ["whole-breast"] });
const conservedConv = breast({ ...conserved, breastRtSchedule: ["conventional-25f"] });
const conservedMod = breast({ ...conserved, breastRtSchedule: ["moderate-hypofractionated-15f"] });
const conserved5f = breast({ ...conserved, breastRtSchedule: ["ultra-hypofractionated-5f"] });
const conservedNodal = breast({ ...conserved, breastRtField: ["regional-nodal"] });
const reconMastectomy = breast({ ...primary, breastProcedure: ["mastectomy"], breastRtField: ["chest-wall-pmrt"], breastReconstruction: ["implant"] });
const luminal = breast({ ...hr, clinicalStage: ["I"], breastProcedure: ["conservation"], breastRtOmission: ["meets-ng101"],
  breastRtField: ["whole-breast"], hormoneReceptor: ["positive"], ageBand: ["70-or-older"], axillaryNodes: ["none"], histologicGrade: ["1"] });
const premenoTnbc = breast({ ...primary, menopausalStatus: ["premenopausal"], hormoneReceptor: ["negative"], fertilityGoal: ["ovarian-protection"] });
const premenoHr = breast({ ...hr, menopausalStatus: ["premenopausal"], hormoneReceptor: ["positive"], fertilityGoal: ["future-pregnancy"] });
const followUp = breast({ ...conserved, surveillanceContext: ["asymptomatic-curative-follow-up"] });

const cape = "capecitabine", pembro = "pembrolizumab", ola = "olaparib";
const rt = /\b(?:radiotherapy|irradiation|radiation)\b/i;
const conserve = /\b(?:conservation|conserving|lumpectomy)\b.*\b(?:radiotherapy|irradiation|radiation)\b/i;
const mastectomy = /^(?:plan )?mastectomy\b/i;
const visit = (label: string, patient: Situation, option: Intervention, checks: Partial<Visit> = {}): Visit =>
  ({ label, patient, option, ...checks });
const probe = (label: string, kind: Claim["kind"], patient: Situation, checks: Partial<ClaimProbe>): ClaimProbe =>
  ({ label, kind, patient, headOfChain: true, ...checks });
const paper = (label: string, kind: Claim["kind"], patient: Situation, pmids: string, checks: Partial<ClaimProbe> = {}) =>
  probe(label, kind, patient, { cites: pmids.split(" "), ...checks });
const absence = (label: string, patient: Situation, checks: Partial<ClaimProbe>) => probe(label, "absence", patient, checks);
const randomized = { inference: ["randomized-comparison"] } satisfies Partial<ClaimProbe>;
const subgroup = { inference: ["randomized-subgroup"], tierAtMost: "low" } satisfies Partial<ClaimProbe>;
const cohort = { inference: ["observational-comparison"], tierAtMost: "low" } satisfies Partial<ClaimProbe>;
const prognostic = { inference: ["prognostic-association"], tierAtMost: "low" } satisfies Partial<ClaimProbe>;
const synthesis = { inference: ["observational-comparison", "systematic-review"], tierAtMost: "low" } satisfies Partial<ClaimProbe>;
const review = { inference: ["systematic-review"], tierAtMost: "low" } satisfies Partial<ClaimProbe>;
const createX = paper("CREATE-X TNBC subgroup", "effect", chemo, "28564564", { drugs: [cape], ...subgroup });
const olympia = paper("OlympiA residual subgroup", "effect", chemoCarrier, "42636977 34081848",
  { drugs: [ola], ...subgroup, endpoint: "invasive-disease-free-survival" });
const extrapolate = probe("Olaparib after immunotherapy is indirect", "translation", carrier,
  { drugs: [ola], premisesCite: ["42636977"], tierAtMost: "low" });
const olaRt = paper("Olaparib with radiation", "safety", carrier, "42520859 36301572", { drugs: [ola], topic: rt, tierAtMost: "moderate" });
const continuation = absence("Isolated postoperative pembrolizumab effect", rd, { drugs: [pembro], ongoing: ["NCT07486687"] });
const noResidual = ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"];
const card = (q: string, pmids: string, mustNot?: AskProbe["mustNot"]): AskProbe =>
  ({ q, expect: "card", cites: pmids.split(" "), mustNot });
const pending = (q: string, nct: string, mustNot?: AskProbe["mustNot"]): AskProbe =>
  ({ q, expect: "card", ongoing: [nct], mustNot });
const silent = (q: string): AskProbe => ({ q, expect: "silent" });
const unique = (values: string[]) => [...new Set(values)];

// Each publication is a separate lineage check, including when a synthesis
// must cite multiple papers. Registry links are checked independently of grade.
// An NCT in this inventory is a search-link requirement, not a trial status.
function question(id: string, theme: string, text: string, decision: Visit[], claims: ClaimProbe[], ask: AskProbe[],
  registry: string[] = []): RealWorldCase {
  const pmids = unique(claims.flatMap(c => c.cites ?? []));
  const ncts = unique([...claims.flatMap(c => c.ongoing ?? []), ...registry]);
  return { id, theme, question: text, decision, claims, lineage: { pmids, ncts }, ask };
}

export const realWorldCases: RealWorldCase[] = [
  question("Q1", "Residual TNBC", "After neoadjuvant chemo-immunotherapy, what supports capecitabine, continued pembrolizumab or olaparib for residual TNBC?", [
    visit("Continue pembrolizumab", rd, pembro),
    visit("Add capecitabine", rd, cape),
    visit("BRCA result pending", rd, ola, { eligibility: "undetermined", missing: "germlineBrca" }),
    visit("No germline variant", breast({ ...rd, germlineBrca: ["no-variant"] }), ola, { eligibility: "ineligible" }),
    visit("No direct comparison with capecitabine", carrier, ola, { incomparable: cape }),
    visit("No direct comparison with pembrolizumab", carrier, ola, { incomparable: pembro }),
    visit("No direct comparison between continuation and capecitabine", carrier, pembro, { incomparable: cape }),
    visit("Concurrent treatment safety warning", rd, cape, { plan: { with: pembro, warning: "combination-safety-evidence" } }),
  ], [
    createX, olympia, extrapolate,
    probe("Capecitabine extrapolation after immunotherapy", "translation", rd, { drugs: [cape], premisesCite: ["28564564"], tierAtMost: "low" }),
    paper("KEYNOTE-522 whole regimen", "effect", neo, "39282906", { drugs: [pembro], ...randomized, tierAtLeast: "moderate" }),
    paper("Exploratory RCB-II", "effect", rd, "38369015", { drugs: [pembro], stratum: "pathologicResponse", ...subgroup }),
    paper("Exploratory RCB-III", "effect", highBurden, "38369015", { drugs: [pembro], stratum: "pathologicResponse", ...subgroup }),
    paper("Combination toxicity", "safety", rd, "41848921 40296723", { drugs: [cape, pembro], ...cohort }),
    paper("Surgery-first IMpassion030", "effect", primary, "39883436", { drugs: ["atezolizumab"], ...randomized }),
    continuation, absence("Capecitabine after immunotherapy", rd, { drugs: [cape], ongoing: ["NCT07869628"] }),
    absence("CAPPA combination", rd, { drugs: [cape], ongoing: ["NCT05973864"] }),
    absence("Residual disease conjugate trials", rd, { ongoing: ["NCT05633654", "NCT05629585", "NCT04595565"] }),
  ], [
    pending("Is there a trial of capecitabine after pembrolizumab in TNBC?", "NCT07869628"),
    card("Capecitabine or pembrolizumab or olaparib after surgery for residual TNBC: what is the evidence?", "28564564 42636977"),
    silent("How is residual cancer burden scored on a TNBC pathology report?"),
  ]),
  question("Q2", "Capecitabine subgroups", "Do basal subtype, RCB class, nodes or lymphovascular invasion predict adjuvant capecitabine benefit?", [
    visit("Capecitabine exposes open uncertainty", rd, cape, { open: true }),
    visit("Basal eligibility branch", breast({ ...rd, intrinsicSubtype: ["basal"] }), cape, { reads: "intrinsicSubtype" }),
    visit("Non-basal eligibility branch", breast({ ...rd, intrinsicSubtype: ["non-basal"] }), cape, { reads: "intrinsicSubtype" }),
    visit("Distinguish RCB classes", highBurden, cape, { reads: "pathologicResponse" }),
    visit("Distinguish residual nodal disease", highBurden, cape, { reads: "residualNodes" }),
  ], [
    createX,
    paper("CIBOMA non-basal signal and contrary evidence", "effect", nonBasal, "31804894 36346687",
      { drugs: [cape], ...subgroup, stratum: "intrinsicSubtype", openDefeater: true }),
    paper("EA1131 basal comparison", "effect", basal, "34092112", { drugs: [cape, "carboplatin"], ...randomized, stratum: "intrinsicSubtype" }),
    paper("LVI and RCB by treatment received", "effect", chemo, "41642482", { drugs: [cape], ...cohort }),
    paper("SYSUCC-001 maintenance", "effect", primary, "33300950", { drugs: [cape], ...randomized }),
    paper("SYSUCC-001 extended follow-up", "effect", primary, "41308674", { drugs: [cape], ...randomized }),
    paper("CBCSG010", "effect", primary, "32275467", { drugs: [cape], ...randomized }),
    // Wave 13C: the meta-analysis pools trials from before neoadjuvant immunotherapy, so the surgery-first patient states it.
    paper("Individual patient meta-analysis", "effect", breast({ ...primary, neoadjuvantImmunotherapy: ["not-given"] }), "35305453",
      { drugs: [cape], ...randomized }),
  ], [
    card("Does capecitabine improve disease-free survival in residual TNBC without immunotherapy?", "28564564"),
    card("Does capecitabine benefit non-basal triple-negative breast cancer in CIBOMA?", "31804894 36346687"),
    silent("How is lymphovascular invasion identified on breast biopsy?"),
  ]),
  question("Q3", "BRCA sequencing", "For germline BRCA carriers, what supports olaparib with, after or instead of pembrolizumab or capecitabine, and during radiotherapy?", [
    visit("Germline carrier", carrier, ola),
    visit("No randomized preference over capecitabine", carrier, ola, { incomparable: cape }),
    visit("Olaparib-specific uncertainty", carrier, ola, { uncertainty: [ola] }),
    visit("Untested combination or sequence", carrier, ola, { plan: { with: pembro, warning: "untested-combination" } }),
    visit("Concurrent radiation warning", carrier, ola, { plan: { with: rt, warning: "combination-safety-evidence" } }),
  ], [
    olympia, extrapolate, olaRt,
    paper("OlympiA updated survival subgroup", "effect", chemoCarrier, "42636977", { drugs: [ola], ...subgroup, endpoint: "overall-survival" }),
    absence("Olaparib versus capecitabine", carrier, { drugs: [ola, cape] }),
    absence("Concurrent olaparib and pembrolizumab", carrier, { drugs: [ola, pembro], topic: /\b(?:concurrent\w*|together|combin\w*|with)\b/i }),
    absence("Olaparib after neoadjuvant immunotherapy", carrier, { drugs: [ola], topic: /\b(?:after|following)\b.*\bneoadjuvant\b/i }),
  ], [
    card("Olaparib versus capecitabine for BRCA-mutated residual breast cancer", "42636977"),
    card("What evidence supports olaparib after pembrolizumab in early BRCA-associated TNBC?", "42636977"),
    silent("How is germline BRCA testing different from tumour testing?"),
    // Wave 13C: OlympiA (NCT02032823) has reported and posted results, so no absence search should call it
    // ongoing. Its publications (42636977, 34081848) stay under test above.
  ]),
  question("Q4", "Complete response", "After pathologic complete response to chemo-immunotherapy, has continued pembrolizumab been compared with observation?", [
    visit("Explicit answer for complete response", complete, pembro, { scope: "pathologicResponse" }),
    visit("Continuation after pCR", complete, pembro),
    visit("Observation without a head-to-head verdict", complete, /\b(?:observ\w*|omit\w*|stop\w*)\b/i, { incomparable: pembro }),
  ], [
    paper("KEYNOTE-522 exploratory pCR subgroup", "effect", complete, "38369015", { drugs: [pembro], ...subgroup, stratum: "pathologicResponse" }),
    absence("OptimICE-pCR", complete, { drugs: [pembro], ongoing: ["NCT05812807"], stratum: "pathologicResponse" }),
  ], [
    pending("Can adjuvant pembrolizumab be dropped after pCR in early TNBC?", "NCT05812807", { responses: noResidual }),
    card("KEYNOTE-522 event-free survival after pathologic complete response in TNBC", "38369015", { responses: noResidual }),
    silent("How does a pathologist define complete response in TNBC?"),
  ]),
  question("Q5", "Neoadjuvant backbone", "What does carboplatin add, and can anthracyclines be omitted with neoadjuvant pembrolizumab in TNBC?", [
    visit("Platinum backbone", neo, /\bcarboplatin\b/i),
    visit("Anthracycline-sparing regimen", neo, /\b(?:anthracycline[- ](?:free|sparing)|docetaxel)\b/i),
  ], [
    ...["29501363", "35093516", "25092775", "35044810", "30335131", "33208340"].map(id =>
      paper("Randomized neoadjuvant platinum regimen " + id, "effect", neo, id, { ...randomized, drugs: ["carboplatin"] })),
    paper("NeoPACT single arm", "rate", neo, "37991778", { drugs: [pembro, "carboplatin"], inference: ["single-arm", "rate-description"], tierAtMost: "low" }),
    paper("KEYNOTE-522 pembrolizumab comparison", "effect", neo, "32101663", { drugs: [pembro], ...randomized }),
    paper("PATTERN adjuvant context", "effect", primary, "32789480", { drugs: ["carboplatin"], ...randomized }),
    paper("GeparNuevo context", "effect", neo, "42008768", { drugs: ["durvalumab"], ...randomized }),
    absence("SCARLET", neo, { ongoing: ["NCT05929768"] }),
  ], [
    card("Does neoadjuvant carboplatin improve response in BrighTNess for TNBC?", "29501363", { phases: ["post-neoadjuvant"] }),
    card("Can carboplatin and docetaxel plus pembrolizumab replace KEYNOTE-522 for TNBC?", "37991778", { phases: ["post-neoadjuvant"] }),
    silent("How is a carboplatin infusion scheduled?"),
  ]),
  question("Q6", "ctDNA", "Is ctDNA after curative treatment prognostic, and does intervening on detection improve outcomes?", [
    visit("Detection changes the monitoring discussion", detected, /\b(?:ctDNA|molecular relapse)\b/i, { reads: "ctdna" }),
    visit("Evidence gap for intervention", detected, /\b(?:ctDNA|molecular relapse)\b/i, { uncertainty: [] }),
  ], [
    paper("Residual TNBC prognosis", "prognosis", detected, "36878909 41365872", prognostic),
    paper("BRE12-158 prognosis", "prognosis", chemo, "32644110", prognostic),
    paper("Molecular relapse detection", "prognosis", primary, "31369045", prognostic),
    paper("c-TRAK TN intervention feasibility", "rate", detected, "36423745", { tierAtMost: "low" }),
    paper("ESMO assay guidance", "practice", detected, "35809752", { inference: ["guideline"] }),
    absence("ctDNA-triggered treatment in TNBC", detected, { ongoing: ["NCT04915755", "NCT04434040"] }),
    absence("HR-positive molecular relapse trials", breast({ ...hr, ctdna: ["detected"] }), { ongoing: ["NCT04567420", "NCT04985266"] }),
  ], [
    card("Does positive ctDNA after treatment predict recurrence in residual TNBC?", "36878909"),
    card("Did acting on ctDNA in c-TRAK TN improve outcomes in TNBC?", "36423745", { receptors: ["hr-positive-her2-negative"] }),
    silent("How is plasma separated for a ctDNA assay?"),
  ]),
  question("Q7", "Nipple preservation", "How do tumour-to-nipple distance, margin status and radiotherapy affect nipple-sparing versus skin-sparing surgery or conservation?", [
    visit("Nipple preservation", nsmLocal, /\bnipple[- ]sparing\b/i),
    visit("Skin preservation", nsmLocal, /\bskin[- ]sparing\b/i),
    visit("Conservation alternative to nipple preservation", nsmLocal, conserve, { incomparable: /\bnipple[- ]sparing\b/i }),
  ], [
    absence("Randomized oncologic comparison", nsmLocal, { topic: /\bnipple[- ]sparing\b/i }),
    // Wave 13C typing: a review of nonrandomised studies is recorded as a systematic review (27898991, 20224371),
    // and 42252358 pools rates after one operation, with no comparison arm, so the corpus records rates.
    // Wave 15F: each probe asks for the one type the corpus records. 26242363 is a meta-analysis too, but the corpus
    // records its pooled risk differences as an observational comparison.
    ...(["27898991", "26242363", "20224371"] as const).map(id =>
      paper("Observational surgical synthesis " + id, "effect", nsmLocal, id, id === "26242363" ? cohort : review)),
    paper("Observational surgical synthesis 42252358", "rate", nsmLocal, "42252358", review),
    paper("Therapeutic nipple preservation", "rate", nsmLocal, "30225833", { tierAtMost: "low" }),
    paper("Nipple-areola recurrence", "rate", nsmLocal, "31461141", { tierAtMost: "low" }),
    paper("Matched distance comparison", "effect", nsmLocal, "33423119", cohort),
    paper("Tumour-to-nipple distance 34110325", "prognosis", nsmLocal, "34110325", prognostic),
    // Wave 13C typing: 30907805 compares recurrence by distance group, the same shape as the matched series above.
    paper("Tumour-to-nipple distance 30907805", "effect", nsmLocal, "30907805", cohort),
    paper("After neoadjuvant treatment", "rate", nsmPostNeo, "32209903", { tierAtMost: "low" }),
    paper("Prophylactic BRCA series is indirect", "translation", planning, "28903167", { tierAtMost: "low" }),
    paper("Consensus on margins and nipple involvement", "practice", nsmLocal, "30182349", { topic: /\b(?:margin\w*|involvement)\b/i }),
    paper("Radiation and reconstruction", "safety", nsmLocal, "25811561", { tierAtMost: "low" }),
  ], [
    card("Has nipple-sparing been randomized against skin-sparing mastectomy for breast cancer?", "27898991"),
    card("How close to the nipple can a tumour be for nipple-sparing mastectomy?", "33423119"),
    silent("How is a surgical bra fitted after mastectomy?"),
  ]),
  question("Q8", "Conservation and BRCA", "For young patients, TNBC or BRCA carriers, how does conservation with radiation compare with mastectomy, and does contralateral surgery improve survival?", [
    visit("Conservation feasible", planning, conserve),
    visit("Mastectomy feasible", planning, mastectomy),
    visit("Genotype-specific discussion", planning, conserve, { reads: "germlineBrca" }),
    visit("Contralateral prevention", planning, /\b(?:contralateral|bilateral)\b/i),
  ], [
    paper("Milan I", "effect", local, "12393819", { ...randomized, endpoint: "overall-survival" }),
    paper("B-06", "effect", local, "12393820", { ...randomized, endpoint: "overall-survival" }),
    probe("Survival synthesis applied to carriers", "effect", planning, { premisesCite: ["12393819", "12393820"], tierAtMost: "very-low", endpoint: "overall-survival" }),
    probe("Open multifocality challenge", "practice", planning, { openDefeater: true, topic: /\b(?:different parts|multifocal|multiple sites)\b/i }),
    // Wave 13C typing: 34766244 is a systematic review of cohorts.
    ...["33950173", "27344114", "34766244", "39052262", "25182099"].map(id =>
      paper("Observational surgery comparison " + id, "effect", planning, id, id === "34766244" ? synthesis : cohort)),
    paper("Hereditary breast cancer guidance", "practice", planning, "32243226", { inference: ["guideline"] }),
    // Wave 13C typing: POSH compares survival by carrier status, recorded as an observational comparison.
    paper("POSH young carriers", "effect", planning, "29337092", cohort),
    paper("Z11102 multiple sites", "rate", multiLocal, "36977292", { inference: ["single-arm", "rate-description"] }),
  ], [
    card("Does breast conservation with radiotherapy affect survival in young BRCA carriers?", "34766244"),
    card("Does contralateral prophylactic mastectomy reduce breast cancer mortality?", "39052262"),
    silent("How is breast asymmetry measured after lumpectomy?"),
  ]),
  question("Q9", "Axilla after therapy", "After cN-positive disease becomes ycN0, when are sentinel biopsy or targeted dissection sufficient, and how does residual ypN-positive disease change management?", [
    visit("Explicit post-neoadjuvant axillary answer", axilla, /\b(?:axillary clearance|sentinel biopsy|targeted axillary dissection)\b/i, { scope: "phase" }),
    visit("Sentinel staging after downstaging", axilla, /\bsentinel\b/i),
    visit("Targeted dissection", axilla, /\b(?:targeted axillary|TAD)\b/i),
    visit("Dissection for residual nodes", involved, /\b(?:axillary (?:clearance|lymph node dissection)|ALND)\b/i, { reads: "residualNodes" }),
  ], [
    ...["24101169", "26811528", "23683750"].map(id =>
      paper("Diagnostic accuracy " + id, "rate", axilla, id, { topic: /\bfalse[- ]negative\b/i })),
    paper("Barrio nodal recurrence", "rate", cleared, "34617979", { tierAtMost: "low" }),
    // Wave 13C typing: both cohorts report recurrence rates without a controlled comparison, so they are rates.
    paper("OPBC-04 outcomes", "rate", cleared, "38662396", { inference: ["single-arm"], tierAtMost: "low" }),
    paper("OPBC-05 isolated cells", "rate", axillaItc, "39509672",
      { inference: ["rate-description"], tierAtMost: "low", topic: /\b(?:isolated|ypN0i)\b/i }),
    ...["38598571", "37733364", "39665649"].map(id => paper("Upfront surgery context " + id, "effect", upfrontN0, id, randomized)),
    absence("Residual nodal disease", involved, { ongoing: ["NCT01901094", "NCT03513614"] }),
    absence("Axillary de-escalation", cleared, { ongoing: ["NCT04109079", "NCT04373655"] }),
  ], [
    card("How often does sentinel biopsy miss disease after neoadjuvant therapy in Z1071?", "24101169", { phases: ["adjuvant-after-primary-surgery"] }),
    pending("Can axillary dissection be omitted with positive nodes after neoadjuvant chemotherapy?", "NCT01901094"),
    silent("How is a compression sleeve fitted after axillary dissection?"),
  ]),
  question("Q10", "Nodal irradiation", "Can regional nodal irradiation or postmastectomy radiation be omitted after biopsy-proven nodal disease becomes ypN0?", [
    visit("Response-specific answer after mastectomy", cleared, /\b(?:mastectomy|PMRT|nodal irradiation)\b/i, { scope: "residualNodes" }),
    visit("Omission after nodal response", cleared, /\b(?:omit\w*|avoid|no)\b.*\b(?:radiation|irradiation|radiotherapy|PMRT)\b/i, { reads: "residualNodes" }),
    visit("Residual disease considered separately", involved, /\b(?:regional nodal|postmastectomy|PMRT)\b/i, { reads: "residualNodes" }),
  ], [
    // Wave 13C: the post-treatment pathology dimension, and B-51 entered isolated tumour cells as node-negative.
    paper("B-51 ypN0 population", "effect", cleared, "40466065",
      { ...randomized, stratum: "postNeoadjuvantPathNodes", stratumWithin: ["ypN0", "ypN-itc"], tierAtLeast: "moderate" }),
    paper("RAPCHEM registry", "rate", cleared, "35952707", { tierAtMost: "low" }),
    ...(["41191939", "26200977", "26200978", "24656685", "37931633"] as const).map(id =>
      paper("Upfront radiation evidence " + id, "effect", id === "26200977" ? upfrontConserved : upfrontMastectomy, id, randomized)),
    paper("DBCG-IMN cohort", "effect", upfrontMastectomy, "26598752", cohort),
  ], [
    card("NSABP B-51 regional nodal irradiation after ypN0 response", "40466065", { phases: ["adjuvant-after-primary-surgery"] }),
    card("Can radiation after mastectomy be omitted after nodes clear with chemotherapy?", "40466065"),
    silent("How is a radiotherapy planning scan performed?"),
    // Wave 13C: NSABP B-51 (NCT01872975) has reported (40466065, under test above), so it is not an ongoing search.
  ]),
  question("Q11", "Boost and omission", "Who benefits from a tumour-bed boost, when are five fractions supported, and do radiation omission trials apply to TNBC?", [
    visit("Whole breast irradiation", conserved, /\b(?:irradiation after .*conservation|whole[- ]breast)\b/i),
    visit("Do not extrapolate omission to TNBC", conserved, /\bomit\w* (?:irradiation|radiotherapy)\b/i, { eligibility: "ineligible" }),
    visit("Low-risk HR-positive omission discussion", luminal, /\bomit\w* (?:irradiation|radiotherapy)\b/i),
    visit("Tumour-bed boost", conservedConv, /\bboost\b/i),
    visit("Five fractions", conserved5f, /\b(?:five|5)[- ]fractions?\b/i),
  ], [
    probe("Guideline schedule", "practice", conserved, { topic: /\b(?:5|five) fractions\b/i, inference: ["guideline"] }),
    probe("Omission restricted to hormone-positive disease", "practice", luminal, { stratum: "receptorStatus", topic: /\bomission\b/i, inference: ["guideline"] }),
    paper("Randomized radiation after conservation", "effect", conserved, "22019144", { ...randomized, tierAtLeast: "moderate" }),
    // Wave 13C: FAST-Forward's 5-year report (32580883) is superseded by the 10-year report (42134381), so only the
    // head is probed. HypoG-01 (41794436) has arm lymphoedema as its endpoint, so it is a safety claim.
    ...(["25500422", "37302395", "42114027", "42134381", "41794436"] as const).map(id =>
      paper("Randomized boost or schedule " + id, id === "41794436" ? "safety" : "effect",
        id === "25500422" ? conservedConv : id === "37302395" || id === "42114027" ? conservedMod : id === "41794436" ? conservedNodal : conserved5f,
        id, randomized)),
    paper("RT CHARM reconstruction", "safety", reconMastectomy, "42863096", randomized),
    // Wave 15F: CALGB-9343 (23690420) selected on ER status, not HER2, so its stratum is the hormone receptor,
    // as for SOFT and TEXT, and a claim that does not name it fails.
    ...["36791159", "23690420", "39675376"].map(id =>
      paper("Hormone-positive radiation comparison " + id, "effect", luminal, id,
        { ...randomized, stratum: id === "23690420" ? "hormoneReceptor" : "receptorStatus" })),
    paper("LUMINA single cohort", "rate", luminal, "37585627", { stratum: "receptorStatus", tierAtMost: "low" }),
  ], [
    card("Does a tumour-bed boost reduce local recurrence after breast conservation?", "25500422"),
    // Wave 13C: the card shows the current 10-year report, not the superseded 5-year one (32580883).
    card("What evidence supports five fractions in FAST-Forward for TNBC?", "42134381", { receptors: ["hr-positive-her2-negative"] }),
    silent("How long is a breast radiotherapy planning visit?"),
  ], ["NCT04134598"]),
  question("Q12", "Concurrent radiation", "What safety evidence supports capecitabine, olaparib or pembrolizumab during adjuvant radiotherapy?", [
    ...[cape, ola, pembro].map(drug => visit(drug + " with radiotherapy", carrier, drug, { plan: { with: rt, warning: "combination-safety-evidence" } })),
  ], [
    paper("Capecitabine cohorts", "safety", rd, "42323768 39672514", { drugs: [cape], topic: rt, tierAtMost: "low" }),
    olaRt,
    paper("Pembrolizumab observational safety", "safety", breast({ ...rd, concurrentSystemicRt: ["pembrolizumab"] }), "40778461", { drugs: [pembro], topic: rt, tierAtMost: "low" }),
    absence("Concurrent pembrolizumab randomized safety gap", rd, { drugs: [pembro], topic: rt }),
  ], [
    card("Is olaparib safe with radiotherapy?", "42520859"),
    card("Is concurrent capecitabine safe during radiotherapy for residual TNBC?", "39672514", { drugs: ["sacituzumab-govitecan"] }),
    silent("How is skin marked before radiation treatment?"),
  ]),
  question("Q13", "Fertility and pregnancy", "Does ovarian suppression during chemotherapy protect ovarian function in hormone-negative disease, and what evidence covers pregnancy after treatment?", [
    visit("Ovarian protection during chemotherapy", premenoTnbc, /\b(?:goserelin|ovarian protection|ovarian suppression)\b/i),
    visit("Fertility preservation", premenoTnbc, /\b(?:fertility preservation|cryopreservation)\b/i),
    visit("Endocrine interruption in hormone-positive disease", premenoHr, /\b(?:interrupt\w*|paus\w*)\b.*\bendocrine\b/i),
  ], [
    ...["25738668", "30371800", "26720025", "29718793"].map(id =>
      paper("Ovarian protection " + id, "effect", premenoTnbc, id, { ...randomized, topic: /\b(?:ovarian|pregnanc\w*)\b/i })),
    paper("POSITIVE single group", "safety", premenoHr, "37133584", { inference: ["single-arm", "observational-comparison"], stratum: "receptorStatus", tierAtMost: "low" }),
    paper("BRCA pregnancy cohort", "safety", planning, "38059899", cohort),
    // Wave 13C: SOFT and TEXT 8-year efficacy (29863451) is superseded by the 12-year report (36521078). The trials
    // selected on hormone receptor status, with either HER2 status, so that is the stratum.
    paper("Endocrine therapy in HR-positive disease 36521078", "effect", premenoHr, "36521078", { ...randomized, stratum: "hormoneReceptor" }),
    paper("ASCO fertility guidance", "practice", premenoTnbc, "40106739", { inference: ["guideline"] }),
  ], [
    card("Does goserelin protect ovarian function during chemotherapy for TNBC in POEMS?", "25738668", { receptors: ["hr-positive-her2-negative"] }),
    card("Is it safe to interrupt endocrine therapy to become pregnant after breast cancer?", "37133584", { receptors: ["triple-negative"] }),
    silent("How are frozen oocytes stored during breast cancer treatment?"),
  ], ["NCT02308085"]),
  question("Q14", "Surveillance imaging", "Does intensive imaging improve survival over mammography and clinical follow-up after curative breast cancer treatment?", [
    visit("Routine surveillance", followUp, /\b(?:mammography|clinical follow[- ]up)\b/i),
    visit("Intensive surveillance", followUp, /\bintensive (?:imaging|surveillance|follow[- ]up)\b/i),
  ], [
    ...["8182811", "7848404", "10235147", "27230946"].map(id =>
      paper("Surveillance survival evidence " + id, "effect", followUp, id, { ...randomized, endpoint: "overall-survival" })),
    paper("ASCO follow-up guidance", "practice", followUp, "23129741", { inference: ["guideline"] }),
    paper("MRI detection", "rate", followUp, "31161975", { tierAtMost: "low" }),
    absence("SURVIVE surveillance", followUp, { ongoing: ["NCT05658172"] }),
  ], [
    card("Does intensive imaging after breast cancer treatment improve survival in GIVIO?", "8182811"),
    pending("Is ctDNA-guided intensive surveillance being tested after early breast cancer?", "NCT05658172"),
    silent("How is a mammogram performed after lumpectomy?"),
  ]),
  question("Q15", "Persistent immune toxicity", "Which immune toxicities persist after pembrolizumab for early TNBC, and what benefit can be attributed to continuing after surgery?", [
    visit("Continuation carries uncertainty", rd, pembro, { uncertainty: [pembro] }),
    visit("Discuss cessation for toxicity", rd, /\b(?:stop\w*|discontinu\w*|withhold\w*)\b.*\bpembrolizumab\b/i),
  ], [
    paper("KEYNOTE-522 quality of life", "effect", neo, "38913881", { drugs: [pembro], ...randomized }),
    ...["39388649", "40240201"].map(id =>
      paper("Early TNBC immune harms " + id, "safety", neo, id, { drugs: [pembro], tierAtMost: "low" })),
    ...["33764387", "37535354"].map(id =>
      paper("Chronic toxicity extrapolated from melanoma " + id, "translation", rd, id, { topic: /\bmelanoma\b/i, tierAtMost: "low" })),
    paper("Association with response", "prognosis", neo, "38025838", { ...prognostic, openDefeater: true }),
    absence("Persistence beyond treatment", rd, { drugs: [pembro], topic: /\b(?:chronic|persist\w*|lasting|long[- ]term)\b/i }),
    continuation,
  ], [
    card("What is the risk of long-term immune toxicity from pembrolizumab in early TNBC?", "39388649", { drugs: [cape, "sacituzumab-govitecan"] }),
    card("How did pembrolizumab affect quality of life in KEYNOTE-522?", "38913881", { drugs: [cape, "sacituzumab-govitecan"] }),
    silent("How is thyroid function measured during immunotherapy?"),
  ]),
];

export const axes = ["decision", "claims", "lineage", "ask"] as const;
type Axis = typeof axes[number];
type Check = { label: string; passed: boolean; gap?: string; defect?: string };
const check = (label: string, passed: boolean, gap: string): Check => passed ? { label, passed } : { label, passed, gap };
const defect = (label: string, reason: string): Check => ({ label, passed: false, defect: reason });

const drugsOf = (c: Claim) => interventionDrugs([...c.intervention, ...c.comparator]);
const ongoingOf = (c: Claim) => c.searches.flatMap(s => s.ongoingTrials ?? []);
const tiers: readonly GradeTier[] = GRADE_TIERS;
function supports(g: ArgumentGraph, c: Claim, pmid: string, probe: ClaimProbe) {
  return c.evidence.some(line => line.direction === "supports" && line.result &&
    g.results.get(line.result)?.pmid === pmid && (!probe.inference || probe.inference.includes(line.inference)) &&
    (!probe.headOfChain || !g.supersededBy(line.result)));
}

function newestCut(g: ArgumentGraph, id: string): string {
  let head = id;
  for (let next = g.supersededBy(head); next; next = g.supersededBy(head)) head = next;
  return head;
}

export function matchesClaim(g: ArgumentGraph, c: Claim, p: ClaimProbe): boolean {
  if (c.kind !== p.kind || c.situation.cancer !== p.patient.cancer ||
    (p.endpoint && c.outcome?.endpoint !== p.endpoint) ||
    (p.ongoing && (c.kind !== "absence" || !p.ongoing.every(n => ongoingOf(c).includes(n)))) ||
    p.drugs?.some(d => !drugsOf(c).includes(d)) ||
    (p.topic && !p.topic.test(c.statement)) ||
    !within(p.patient, c.situation, g.cancerParents)) return false;
  if (p.stratum) {
    const claimed: readonly string[] | undefined = c.situation[p.stratum], asked: readonly string[] | undefined = p.patient[p.stratum];
    if (p.stratumWithin
      ? !claimed?.every(v => p.stratumWithin!.includes(v)) || !asked?.every(v => claimed.includes(v))
      : claimed?.join() !== asked?.join()) return false;
  }
  if (p.cites?.some(id => !supports(g, c, id, p))) return false;
  if (p.inference && !c.evidence.some(l => l.direction === "supports" && p.inference?.includes(l.inference))) return false;
  const tier = g.gradeClaim(c.id).tier;
  if (c.kind === "absence" && (!c.searches.length || tier !== "untested" || c.evidence.length)) return false;
  if ((p.tierAtMost || p.tierAtLeast) && tier === "untested") return false;
  if (p.tierAtMost && tiers.indexOf(tier) < tiers.indexOf(p.tierAtMost)) return false;
  if (p.tierAtLeast && tiers.indexOf(tier) > tiers.indexOf(p.tierAtLeast)) return false;
  if (p.openDefeater !== undefined && g.defeatersOn(c.id).some(d => d.status === "open") !== p.openDefeater) return false;
  if (p.premisesCite?.some(id => !g.premisesOf(c.id).some(key => supports(g, g.claims.get(key)!, id, p)))) return false;
  // Wave 13C: a claim may keep its earlier readouts as history, but only beside the current one. A superseded
  // line whose newest cut the claim does not also carry, in the same direction, still fails.
  // Wave 15F: and the kept line has to say what it is, in an overlap note or a `superseded` applicability note.
  if (p.headOfChain && c.evidence.some(l => l.result && g.supersededBy(l.result) &&
    (!(l.overlapNote || l.applicability.superseded) ||
      !c.evidence.some(h => h.direction === l.direction && h.result === newestCut(g, l.result!))))) return false;
  return c.kind === "absence" || c.premises.length > 0 || c.evidence.some(l => l.direction === "supports" && (l.result || l.quote?.text.trim()));
}

function matchesOption(o: DecisionOption, target: Intervention) {
  if (typeof target === "string") return o.intervention.length === 1 && interventionDrugs(o.intervention)[0] === target;
  return [o.label, ...o.intervention.map(i => interventionKey(i).replaceAll("-", " "))].some(s => target.test(s));
}

function checkVisit(g: ArgumentGraph, v: Visit): Check {
  const patient = SituationSchema.parse(v.patient);
  const expected = v.eligibility ?? "applies";
  const answers: string[] = [];
  for (const model of decisionModels) {
    if (model.situation.cancer !== patient.cancer || !model.options.some(o => matchesOption(o, v.option))) continue;
    // Scope probes intentionally include the adjacent residual / upfront model.
    if (!v.scope && !within(patient, model.situation, g.cancerParents)) continue;
    if (v.scope && model.situation.phase?.every(p => p.startsWith("metastatic"))) continue;
    const rows = evaluateDecision(g, model, patient);
    const comparison = compareOptions(g, model, patient);
    if (v.scope) {
      const answered = rows.some((row, i) => matchesOption(model.options[i], v.option) && (row.applies ||
        row.uncertainties.some(u => {
          const c = g.claims.get(u.claim);
          return c?.kind === "absence" && !!u.statement.trim() && !!c.situation[v.scope!] && within(patient, c.situation, g.cancerParents);
        })));
      if (answered) return { label: v.label, passed: true };
      answers.push(rows.every(r => r.eligibility === "ineligible") ? "silent all-ineligible" : "no applicable answer or stated absence");
      continue;
    }
    for (const [i, o] of model.options.entries()) {
      if (!matchesOption(o, v.option)) continue;
      const row = rows[i];
      answers.push([row.eligibility, ...row.missingDimensions].join(" "));
      if (row.eligibility !== expected || comparison.options[i].eligibility !== expected) continue;
      if (v.missing && (row.missingDimensions.length !== 1 || row.missingDimensions[0] !== v.missing ||
        !validatePlan(g, model, patient, [o.id]).issues.some(x => x.kind === "eligibility-undetermined" && x.detail.includes(v.missing!)))) continue;
      if (v.open && !row.openDefeaters.length) continue;
      if (v.reads && !optionSituations(o).some(s => s[v.reads!]?.length === 1 && within(patient, s, g.cancerParents))) continue;
      if (v.uncertainty && !row.uncertainties.some(u => {
        const c = g.claims.get(u.claim);
        return c?.kind === "absence" && !!u.statement.trim() && within(patient, c.situation, g.cancerParents) &&
          v.uncertainty!.every(d => drugsOf(c).includes(d));
      })) continue;
      const other = v.incomparable ?? v.plan?.with;
      if (other && !model.options.some((b, j) => {
        if (i === j || !rows[j].applies || !matchesOption(b, other)) return false;
        if (v.plan) {
          const plan = validatePlan(g, model, patient, [o.id, b.id]);
          return plan.valid && plan.combinationWarnings.some(w => w.kind === v.plan?.warning &&
            w.options.includes(o.id) && w.options.includes(b.id) && w.claims.some(key => {
              const c = g.claims.get(key);
              return c && within(patient, c.situation, g.cancerParents) &&
                interventionDrugs([...o.intervention, ...b.intervention]).every(d => drugsOf(c).includes(d)) &&
                (typeof other === "string" || other.test(c.statement));
            }));
        }
        return comparison.pairs.some(p => p.relation === "incomparable" && !p.claims.length &&
          ((p.a === o.id && p.b === b.id) || (p.b === o.id && p.a === b.id)));
      })) continue;
      return { label: v.label, passed: true };
    }
  }
  return check(v.label, false, answers.length ? unique(answers).join(", ") + " — unmet visit requirements" : "no matching model and intervention");
}

// Only a direct supporting line can earn credit. A result in a defeater,
// an unbound extraction or a later cut mentioned in passing cannot do so.
export function tracedPaper(g: ArgumentGraph, trace: LineageTrace, pmid: string): boolean {
  if (trace.summary.broken.length || trace.root.data.kind !== "claim") return false;
  return trace.root.children.some(({ data: line, children }) => {
    if (line.kind !== "evidence-line" || line.direction !== "supports" || !line.result || line.superseded ||
      !g.bindings.has(line.result) || g.supersededBy(line.result)) return false;
    const source = g.results.get(line.result);
    if (source?.pmid !== pmid || !("id" in source.result) || source.result.id !== line.result) return false;
    return children.some(({ data, children: primary }) =>
      data.kind === "paper-result" && data.resultId === line.result && data.pmid === pmid &&
      data.sourceSpan.text.trim() && data.sourceSpan.text === source.result.source.text &&
      primary.some(n => n.data.kind === "paper" && n.data.pmid === pmid && n.data.paperId));
  });
}

function checkAsk(g: ArgumentGraph, index: ReasoningAskIndex, p: AskProbe): Check {
  const result = matchReasoningForQuestion(p.q, [], index);
  if (!result) return check(p.q, p.expect === "silent", "no reasoning card");
  if (p.expect === "silent") return defect(p.q, "unexpected card on negative control");
  const shownClaims = [...result.claims, ...(result.optionClaims ?? [])];
  if (!shownClaims.length) return defect(p.q, "empty card");
  const forbidden = p.mustNot;
  const phases = [...forbidden?.phases ?? [], "metastatic-first-line", "metastatic-later-line", "metastatic-maintenance"];
  const settings = [...shownClaims, ...result.questions, ...result.comparison ? [result.comparison] : [], ...result.otherComparisons ?? []];
  for (const c of settings) {
    if (c.cancer !== "breast-cancer") return defect(p.q, "wrong cancer");
    if (c.phase?.some(x => phases.includes(x))) return defect(p.q, "wrong phase");
    if (c.receptor?.some(x => forbidden?.receptors?.includes(x))) return defect(p.q, "wrong receptor group");
    if ("id" in c) {
      if (g.claims.get(c.id)?.situation.pathologicResponse?.some(r => forbidden?.responses?.includes(r))) return defect(p.q, "wrong response stratum");
      if ((c.core ?? c.drugs).some(d => forbidden?.drugs?.includes(d))) return defect(p.q, "wrong drug");
    } else if ([...c.drugsA, ...c.drugsB].some(d => forbidden?.drugs?.includes(d))) return defect(p.q, "wrong comparison");
  }
  if (p.cites?.some(id => !shownClaims.some(c => c.headPmids.includes(id)))) return defect(p.q, "card missing expected evidence");
  if (p.ongoing?.some(id => !result.ongoingTrials.includes(id))) return defect(p.q, "card missing expected trial");
  return { label: p.q, passed: true };
}

const mean = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0) / numbers.length;
const byAxis = <T>(f: (axis: Axis) => T) => Object.fromEntries(axes.map(a => [a, f(a)])) as Record<Axis, T>;

// The second component is the one-based phrasing number. These remain
// failures in every score. Only a known symptom on the same probe is allowed.
const knownDefects = new Set([
  "Q5.2 card missing expected evidence", "Q15.1 wrong drug",
]);

export function runRealWorldEval() {
  const g = argumentGraph();
  const index = buildReasoningAskIndex(g, decisionModels, graph() as unknown as ReasoningCorpus);
  const context = corpusLineageContext(g);
  const candidates = [...g.claims.values()].filter(c => c.situation.cancer === "breast-cancer");
  const candidatesByKind = new Map<Claim["kind"], Claim[]>();
  const candidatesByPmid = new Map<string, Claim[]>();
  for (const c of candidates) {
    const list = candidatesByKind.get(c.kind);
    if (list) list.push(c);
    else candidatesByKind.set(c.kind, [c]);
    const seenPmids = new Set<string>();
    for (const l of c.evidence) {
      if (l.direction !== "supports" || !l.result) continue;
      const pmid = g.results.get(l.result)?.pmid;
      if (pmid && !seenPmids.has(pmid)) {
        seenPmids.add(pmid);
        const plist = candidatesByPmid.get(pmid);
        if (plist) plist.push(c);
        else candidatesByPmid.set(pmid, [c]);
      }
    }
  }
  const absenceCandidates = candidatesByKind.get("absence") ?? [];
  const gaps = new Set(g.citeClosure().map(x => x.claim));
  const cache = new Map<string, LineageTrace>();
  function trace(c: Claim) {
    if (!cache.has(c.id)) cache.set(c.id, traceLineage(g, { kind: "claim", claimId: c.id }, { context }));
    return cache.get(c.id)!;
  }

  const results = realWorldCases.map(({ id, theme, question, decision, claims, lineage, ask }) => {
    const matches = claims.map(p => {
      const pool = p.cites?.length ? (candidatesByPmid.get(p.cites[0]) ?? []) : (candidatesByKind.get(p.kind) ?? []);
      return pool.filter(c => matchesClaim(g, c, p));
    });

    const publications = lineage.pmids.map(pmid => {
      const passed = claims.some((p, i) => p.cites?.includes(pmid) && matches[i].some(c =>
        ![c.id, ...g.premisesOf(c.id)].some(key => gaps.has(key)) && tracedPaper(g, trace(c), pmid)));
      return check("PMID " + pmid, passed, "no matched claim with complete, current supporting lineage");
    });
    const trials = lineage.ncts.map(nct => {
      const scoped = claims.filter(p => p.ongoing?.includes(nct));
      const passed = absenceCandidates.some(c => ongoingOf(c).includes(nct) &&
        (scoped.length ? scoped.some(p => matchesClaim(g, c, { ...p, ongoing: [nct] })) :
          claims.some(p => within(p.patient, c.situation, g.cancerParents))) &&
        !trace(c).summary.broken.length && trace(c).summary.registryTrials.includes(nct));
      return check(nct, passed, "missing absence search link in this population");
    });
    const checks = {
      decision: decision.map(v => checkVisit(g, v)),
      claims: claims.map((p, i) => check(p.label, matches[i].length > 0, "no matching " + p.kind + " claim")),
      lineage: [...publications, ...trials],
      ask: ask.map(p => checkAsk(g, index, p)),
    };
    const scores = byAxis(a => checks[a].filter(c => c.passed).length / checks[a].length);
    return { id, theme, question, checks, scores, score: mean(Object.values(scores)), passed: axes.every(a => scores[a] === 1) };
  });
  const scores = byAxis(a => mean(results.map(r => r.scores[a])));
  const passed = results.filter(r => r.passed).length;
  const defects = results.flatMap(r => r.checks.ask.flatMap((c, i) => c.defect ? [r.id + "." + (i + 1) + " " + c.defect] : []));
  return { scores, score: mean(results.map(r => r.score)), passed, total: results.length, strictPassRate: passed / results.length, defects, newDefects: defects.filter(d => !knownDefects.has(d)), results };
}
