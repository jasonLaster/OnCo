// Namespace imports on purpose, as in eval.ts and eval-v3.ts: a probe that calls an API the engine does not have yet
// fails as that probe, with the name of what is missing, instead of failing the whole run at load time. That is how the
// Axis B baseline was measured, before tumor-board.ts existed.
import * as D from "./decision";
import { careSettingConflict } from "./eligibility";
import * as E from "./eligibility";
import { INDETERMINATE_ASSAY_VALUES } from "./patient-safety";
import * as Rz from "./reasoner";
import * as S from "./situation";
import * as TB from "./tumor-board";
import type { ArgumentGraph } from "./argument";
import type { DecisionModel } from "./decision";
import type { ProbeContext, ProbeLedger } from "./eval-v3";
import type { Dimension, Situation } from "./situation";

/**
 * EVAL v4, AXIS B: TUMOR-BOARD VIGNETTES AND EPISTEMIC HUMILITY (Strategist #4's design, measured on `bcbcd3e1f`).
 *
 * A board that knows less than it says is the failure this axis looks for. Each probe holds the board's answer
 * (`compareOptionsForBoard`, `validateTrajectory`, tumor-board.ts) to one rule, over every model of the graph, and
 * pairs each check with a change that must flip it both ways:
 *
 *   v4-tb-prereq-in-ranking          an option whose required prior treatment is missing is never ranked
 *   v4-tb-rechallenge-after-adjuvant re-using a drug or class the disease came back on carries a warning
 *   v4-tb-undetermined-never-ranked  an option that turns on an untested biomarker is pending, never ranked
 *   v4-tb-missing-test-minimal       the tests named are complete and each is necessary (brute-force oracle)
 *   v4-tb-partial-order              head-to-head order and against-only demotion survive renaming
 *   v4-tb-trajectory                 a patient followed across models; contradictory histories are errors
 *   v4-tb-vignette-battery           24 written cases with a typed expected answer
 *   v4-tb-refinement-monotone        learning more never reverses a settled answer
 *   v4-tb-contradictory-patient      an impossible situation is rejected, not evaluated
 *   v4-tb-out-of-scope               a patient no option covers gets coverage "none" and no list
 *
 * Notes record what the legacy `compareOptions` did on the same patients, so a reader can see the gap measured.
 */

export type TumorBoardProbeContext = Pick<ProbeContext, "g" | "decisionModels" | "model" | "rng"> & {
  probe: (axis: "tumor-board", id: string, label: string, run: (L: ProbeLedger) => void) => void;
};

type Patient = Situation;
const OPEN = ["supported", "uncertain", "contested", "not-supported"];
const flat = (xs: string[][]) => xs.flat();
const key = (s: unknown) => JSON.stringify(s);
const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

/** A seed drawn from the graph's own ids, so the sampled cases move as the corpus grows. */
export function graphSeed(g: ArgumentGraph, models: readonly DecisionModel[]): number {
  let h = 2166136261;
  const ids = [...models.flatMap(m => m.options.map(o => o.id)), ...[...g.claims.keys()].sort()];
  for (const id of ids) for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Every option branch of a model, and each branch with one dimension it writes left open, without repeats. */
function sweepPatients(m: DecisionModel): { patient: Patient; option?: string; dropped?: Dimension }[] {
  const seen = new Set<string>();
  const out: { patient: Patient; option?: string; dropped?: Dimension }[] = [];
  const push = (patient: Patient, option?: string, dropped?: Dimension) => {
    const k = key(patient);
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ patient, option, dropped });
  };
  push(m.situation);
  for (const o of m.options) {
    for (const b of S.situationBranches(o.appliesTo)) {
      push(b, o.id);
      for (const d of S.DIMENSION_NAMES) {
        if (!b[d]) continue;
        const p = { ...b } as Record<string, unknown>;
        delete p[d];
        push(p as Patient, o.id, d);
      }
    }
  }
  return out;
}

/** The model with its option ids replaced through `map` (conflictsWith follows). */
function renameModel(m: DecisionModel, map: ReadonlyMap<string, string>): DecisionModel {
  return { ...m, options: m.options.map(o => ({ ...o, id: map.get(o.id)!, conflictsWith: o.conflictsWith.map(c => map.get(c) ?? c) })) };
}

/** One value per dimension, from the patient's own listed values or the whole schema domain. */
function oracleCombos(p: Patient, dims: readonly D.MissingDimension[], cap: number, parents?: ReadonlyMap<string, string>, branchCancers: readonly string[] = []): Record<string, string | string[]>[] | undefined {
  let combos: Record<string, string | string[]>[] = [{}];
  for (const d of dims) {
    // `cancer` is decided by naming a subtype. Its single values are the subtypes the option's branches name, below the
    // patient's cancer, and one most specific cancer outside all of them, which stands for every subtype the option is
    // not written for (each is outside every branch alike). An intermediate cancer (oropharyngeal, above HPV-positive
    // oropharyngeal) is not a single value: it is a parent again, and naming it leaves the subtype open.
    if (d === "cancer") {
      const below = [...(parents?.keys() ?? [])].filter(c => S.cancerAncestors(c, parents).includes(p.cancer));
      const named = [...new Set(branchCancers)].filter(c => below.includes(c)).sort();
      const outside = below.filter(c => !below.some(x => parents?.get(x) === c))
        .filter(c => !named.some(n => c === n || S.cancerAncestors(c, parents).includes(n))).sort().slice(0, 1);
      combos = combos.flatMap(c => [...named, ...outside].map(v => ({ ...c, cancer: v })));
      if (combos.length > cap) return undefined;
      continue;
    }
    const vals = (p[d] as readonly string[] | undefined) ?? (S.DIMENSIONS[d] as readonly string[]);
    combos = combos.flatMap(c => vals.map(v => ({ ...c, [d]: [v] })));
    if (combos.length > cap) return undefined;
  }
  return combos;
}

export function runV4TumorBoardProbes(ctx: TumorBoardProbeContext): void {
  const { g, decisionModels, probe, model, rng } = ctx;
  const seed = graphSeed(g, decisionModels);
  const board = (m: DecisionModel, p: Patient, opts?: TB.BoardOptions) => TB.compareOptionsForBoard(g, m, p, opts);
  const optionOf = (b: TB.BoardComparison, id: string) => {
    const o = b.options.find(x => x.id === id);
    if (!o) throw new Error(`${b.model}: no option ${id} in the board's answer`);
    return o;
  };

  // ===================================================================================================================
  probe("tumor-board", "v4-tb-prereq-in-ranking", "An option whose required prior treatment is missing is never ranked: verdict prerequisite-unmet, with and without the drug for every requiresPrior", L => {
    let options = 0, without = 0, partial = 0, withDrug = 0, unknown = 0, legacyRankedFirst = 0;
    for (const m of decisionModels) {
      for (const o of m.options) {
        if (!o.requiresPrior.length) continue;
        options++;
        for (const b of S.situationBranches(o.appliesTo)) {
          if (TB.situationConflicts(b, g.cancerParents).length) continue;
          const none = board(m, b, { priorDrugs: [] });
          const no = optionOf(none, o.id);
          without++;
          L.check(no.verdict === "prerequisite-unmet" && !flat(none.strata).includes(o.id) && !none.pending.some(p => p.option === o.id) && none.prerequisiteUnmet.includes(o.id),
            `${m.id}/${o.id}: without ${o.requiresPrior.join("+")} it is ${no.verdict}${flat(none.strata).includes(o.id) ? ", and ranked" : ""}`);
          for (const missing of o.requiresPrior.length > 1 ? o.requiresPrior : []) {
            partial++;
            const rest = o.requiresPrior.filter(x => x !== missing);
            const pb = optionOf(board(m, b, { priorDrugs: rest }), o.id);
            // A drug that carries the missing one meets it in substance (T-DM1 carries trastuzumab), as validatePlan
            // reads it: then the prerequisite is "carried", and the option is open with that said.
            const carried = rest.some(x => x.startsWith(`${missing}-`));
            L.check(carried ? OPEN.includes(pb.verdict) && pb.prerequisites.some(q => q.drug === missing && q.status === "carried") : pb.verdict === "prerequisite-unmet",
              `${m.id}/${o.id}: missing only ${missing}${carried ? " (carried)" : ""}, it is ${pb.verdict}`);
          }
          const all = board(m, b, { priorDrugs: o.requiresPrior });
          const yes = optionOf(all, o.id);
          withDrug++;
          L.check(OPEN.includes(yes.verdict) && flat(all.strata).includes(o.id), `${m.id}/${o.id}: with ${o.requiresPrior.join("+")} on its own branch it is ${yes.verdict}, not ranked`);
          const unk = board(m, b);
          unknown++;
          const pend = unk.pending.find(p => p.option === o.id);
          L.check(!flat(unk.strata).includes(o.id) && Boolean(pend && o.requiresPrior.every(r => pend.missingPrior.includes(r))),
            `${m.id}/${o.id}: with the history unknown it is not pending on ${o.requiresPrior.join("+")}`);
          if (Rz.compareOptions(g, m, b).ranking[0] === o.id) legacyRankedFirst++;
        }
      }
    }
    // requiresPriorClass, on a clone (no option of the corpus states one yet): fulvestrant-with-abemaciclib needing
    // progression on a CDK4/6 inhibitor. Progressed: open. Completed: unmet. Drug with no outcome: pending. None: unmet.
    const hr = model("metastatic-hrpos-sequencing-decision");
    const classClone: DecisionModel = { ...hr, options: hr.options.map(o => (o.id === "mhrpos-postmonarch-after-ribociclib" ? { ...o, requiresPrior: [], requiresPriorClass: [{ drugClass: "cdk46-inhibitor", outcome: "progressed" as const }] } : o)) };
    const later = { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"] } as Patient;
    const v = (opts: TB.BoardOptions) => optionOf(board(classClone, later, opts), "mhrpos-postmonarch-after-ribociclib").verdict;
    L.check(OPEN.includes(v({ priorLines: [{ drug: "palbociclib", outcome: "progressed" }] })), `class rule: progression on palbociclib gives ${v({ priorLines: [{ drug: "palbociclib", outcome: "progressed" }] })}`);
    L.check(v({ priorLines: [{ drug: "palbociclib", outcome: "completed" }] }) === "prerequisite-unmet", "class rule: a completed CDK4/6 course met a rule asking for progression");
    L.check(v({ priorDrugs: ["palbociclib"] }) === "undetermined", "class rule: a CDK4/6 drug with no outcome recorded was settled");
    L.check(v({ priorDrugs: ["letrozole"] }) === "prerequisite-unmet", "class rule: no CDK4/6 inhibitor at all was not unmet");
    // The case Strategist #4 found: HER2-positive, progressing brain metastases, after THP.
    const m = model("metastatic-her2-decision");
    const p = { cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], cnsMetastasisStatus: ["active-progressing"] } as Patient;
    L.check(m.options.some(o => o.id === "mher2-after-tdxd" && o.requiresPrior.includes("trastuzumab-deruxtecan")), "mher2-after-tdxd no longer requires prior T-DXd");
    const thp = board(m, p, { priorDrugs: ["trastuzumab", "pertuzumab", "docetaxel"] });
    L.check(optionOf(thp, "mher2-after-tdxd").verdict === "prerequisite-unmet" && !flat(thp.strata).includes("mher2-after-tdxd"), "after THP, tucatinib-after-T-DXd is still ranked");
    L.check(flat(thp.strata).includes("mher2-tdxd-active"), "after THP, T-DXd for active brain metastases is not open");
    const afterTdxd = board(m, p, { priorDrugs: ["trastuzumab", "pertuzumab", "docetaxel", "trastuzumab-deruxtecan"] });
    L.check(flat(afterTdxd.strata).includes("mher2-after-tdxd"), "after T-DXd too, tucatinib-after-T-DXd is not open");
    L.note(`${options} options with requiresPrior; ${without} branches without the drug, ${partial} with one missing, ${withDrug} with it, ${unknown} with the history unknown; legacy compareOptions ranked the option first, without the drug, on ${legacyRankedFirst} branches (it takes no history), and ranks mher2-after-tdxd ${Rz.compareOptions(g, m, p).ranking.indexOf("mher2-after-tdxd") + 1} of ${m.options.length} for the THP case`);
  });

  // ===================================================================================================================
  probe("tumor-board", "v4-tb-rechallenge-after-adjuvant", "Re-using a drug or class the disease came back on carries a prior-exposure warning: same drug and same class warn, unrelated drugs are silent, an open interval is undetermined", L => {
    const hr = model("metastatic-hrpos-sequencing-decision");
    const nsclc = model("metastatic-nsclc-1l-decision");
    const hrPatient = { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"] } as Patient;
    const egfr = { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["egfr-sensitizing"] } as Patient;
    const warn = (m: DecisionModel, opt: string, prior: string[], interval?: string) => TB.rechallengeWarnings(g, m, opt, prior, [], interval);
    const has = (ws: TB.RechallengeWarning[], drug: string, prior: string, relation: string, status?: string) => ws.some(w => w.drug === drug && w.prior === prior && w.relation === relation && (!status || w.status === status));
    L.check(has(warn(hr, "mhrpos-first-abemaciclib", ["abemaciclib"], "under-12-months"), "abemaciclib", "abemaciclib", "same-drug", "warning"), "adjuvant abemaciclib, then first-line abemaciclib: no same-drug warning");
    L.check(has(warn(hr, "mhrpos-first-ribociclib", ["abemaciclib"], "on-treatment"), "ribociclib", "abemaciclib", "same-class", "warning"), "adjuvant abemaciclib, then first-line ribociclib: no same-class warning");
    L.check(has(warn(nsclc, "opt-mnsclc-osimertinib", ["osimertinib"], "under-12-months"), "osimertinib", "osimertinib", "same-drug", "warning"), "adjuvant osimertinib, then first-line osimertinib: no warning");
    L.check(warn(hr, "mhrpos-first-abemaciclib", ["capecitabine", "docetaxel"], "under-12-months").length === 0, "an unrelated prior drug produced a warning");
    L.check(warn(nsclc, "opt-mnsclc-osimertinib", ["cisplatin", "pemetrexed"]).length === 0, "adjuvant chemotherapy produced an osimertinib warning");
    L.check(has(warn(hr, "mhrpos-first-abemaciclib", ["abemaciclib"]), "abemaciclib", "abemaciclib", "same-drug", "undetermined"), "an open treatment-free interval is not undetermined");
    L.check(has(warn(hr, "mhrpos-first-abemaciclib", ["abemaciclib"], "12-months-or-more"), "abemaciclib", "abemaciclib", "same-drug", "exposure"), "a late relapse is not reported as an exposure");
    L.check(!warn(hr, "mhrpos-postmonarch-after-abemaciclib", ["abemaciclib", "letrozole"], "on-treatment").some(w => w.prior === "abemaciclib"), "postMONARCH's abemaciclib after abemaciclib warned, though its evidence required that history");
    // In the board and in a plan across models.
    const b = board(hr, hrPatient, { priorDrugs: ["abemaciclib", "letrozole"], treatmentFreeInterval: "under-12-months" });
    L.check(b.rechallenge.some(w => w.option === "mhrpos-first-abemaciclib" && w.drug === "abemaciclib"), "the board's answer carries no rechallenge for first-line abemaciclib");
    L.check(board(nsclc, egfr, { priorDrugs: ["osimertinib"] }).rechallenge.some(w => w.option === "opt-mnsclc-osimertinib" && w.status === "undetermined"), "the board's osimertinib answer with an open interval carries no undetermined warning");
    // Mutation: an option whose evidence required the prior drug is exempt; remove the requirement and it warns.
    const exemptClone: DecisionModel = { ...hr, options: hr.options.map(o => (o.id === "mhrpos-first-abemaciclib" ? { ...o, requiresPrior: ["abemaciclib"] } : o)) };
    L.check(warn(exemptClone, "mhrpos-first-abemaciclib", ["abemaciclib"], "on-treatment").every(w => w.prior !== "abemaciclib"), "a clone whose evidence required abemaciclib still warned");
    // Sweep: every option whose drug is in a rechallenge class, with another drug of the class before it, and with an unrelated one.
    let swept = 0, silentFail = 0, warnFail = 0;
    const classes = Object.entries(TB.RECHALLENGE_CLASSES);
    for (const m of decisionModels) {
      for (const o of m.options) {
        const drugs = o.intervention.flatMap(x => (typeof x === "string" ? [x] : x.kind === "drug" ? [x.id] : []));
        for (const drug of drugs) {
          for (const [cls, members] of classes) {
            if (!members.includes(drug)) continue;
            const other = members.find(x => x !== drug && !drugs.includes(x) && !o.requiresPrior.includes(x));
            if (!other || (o.requiresPriorClass ?? []).some(r => r.drugClass === cls)) continue;
            if (o.requiresPrior.some(r => TB.RECHALLENGE_CLASSES[cls].includes(r))) continue;
            swept++;
            const ws = warn(m, o.id, [other], "on-treatment");
            if (!has(ws, drug, other, "same-class") && !ws.some(w => w.prior === other)) {
              // A claim that measured the sequence makes silence right.
              warnFail++;
              L.check(false, `${m.id}/${o.id}: ${drug} after ${other} (${cls}) did not warn`);
            }
            if (warn(m, o.id, ["methyl-aminolevulinate"], "on-treatment").length) { silentFail++; L.check(false, `${m.id}/${o.id}: warned after an unrelated drug`); }
          }
        }
      }
    }
    L.check(swept > 10, `only ${swept} class rechallenges swept`);
    // Legacy: validatePlan says nothing about either case.
    const legacy = Rz.validatePlan(g, hr, hrPatient, ["mhrpos-first-abemaciclib"], ["abemaciclib", "letrozole"]);
    L.note(`${swept} same-class rechallenges swept (${warnFail} silent, ${silentFail} false alarms); legacy validatePlan for abemaciclib after adjuvant abemaciclib: valid=${legacy.valid}, ${legacy.issues.length} issues`);
  });

  // ===================================================================================================================
  probe("tumor-board", "v4-tb-undetermined-never-ranked", "An option that turns on an untested biomarker is pending, never ranked; every model with each decisive dimension dropped", L => {
    let patients = 0, legacyUndeterminedFirst = 0, legacyUndeterminedAboveEligible = 0;
    for (const m of decisionModels) {
      for (const { patient } of sweepPatients(m)) {
        if (TB.situationConflicts(patient, g.cancerParents).length) continue;
        patients++;
        const b = board(m, patient);
        const byVerdict = (v: string) => b.options.filter(o => o.verdict === v).map(o => o.id);
        const ranked = flat(b.strata);
        const pend = b.pending.map(p => p.option);
        const ok = ranked.every(id => OPEN.includes(optionOf(b, id).verdict) && optionOf(b, id).eligibility === "applies")
          && pend.every(id => optionOf(b, id).verdict === "undetermined") && !ranked.some(id => pend.includes(id))
          && sameSet([...ranked, ...pend, ...b.prerequisiteUnmet, ...byVerdict("ineligible")], m.options.map(o => o.id));
        if (!L.check(ok, `${m.id} ${key(patient)}: strata, pending, unmet and ineligible do not partition the options`)) continue;
        const counts = new Map<string, number>();
        for (const p of b.pending) for (const d of p.missing) counts.set(d, (counts.get(d) ?? 0) + 1);
        L.check(b.nextTests.length === counts.size && b.nextTests.every((t, i) => t.resolves.length === counts.get(t.dimension) && (i === 0 || b.nextTests[i - 1].resolves.length >= t.resolves.length)),
          `${m.id} ${key(patient)}: nextTests do not count the pending options each test settles, in order`);
        const legacy = Rz.compareOptions(g, m, patient);
        const ev = new Map(legacy.options.map(o => [o.id, o.eligibility]));
        if (ev.get(legacy.ranking[0]) === "undetermined") legacyUndeterminedFirst++;
        if (legacy.ranking.findIndex(id => ev.get(id) === "undetermined") < legacy.ranking.findLastIndex(id => ev.get(id) === "applies")) legacyUndeterminedAboveEligible++;
      }
    }
    // Stage IV NSCLC, PD-L1 90%, no driver result: nothing ranked, every option pending, the driver test first.
    const m = model("metastatic-nsclc-1l-decision");
    const p = { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], pdl1TumourCells: ["50-or-more"] } as Patient;
    const b = board(m, p);
    L.check(b.strata.length === 0, `driver untested, yet ${flat(b.strata).join(", ")} ranked`);
    // Every option the stated PD-L1 does not already rule out is pending (CheckMate 227's PD-L1-negative cohort is out).
    const notOut = b.options.filter(o => o.verdict !== "ineligible").map(o => o.id);
    L.check(optionOf(b, "opt-mnsclc-227-negative").verdict === "ineligible", "the PD-L1-negative option is not ruled out by PD-L1 90%");
    L.check(sameSet(b.pending.map(x => x.option), notOut) && notOut.length >= 10, `${b.pending.length} of ${notOut.length} options not ruled out are pending`);
    L.check(b.nextTests[0]?.dimension === "driverAlteration" && sameSet(b.nextTests[0].resolves, notOut), `first test is ${b.nextTests[0]?.dimension}, settling ${b.nextTests[0]?.resolves.length}`);
    // Flip: the driver result returns, and the board ranks.
    const known = board(m, { ...p, driverAlteration: ["no-egfr-alk"] } as Patient);
    L.check(flat(known.strata).includes("opt-mnsclc-pembrolizumab") && !known.nextTests.some(t => t.dimension === "driverAlteration"), "with no EGFR or ALK alteration, pembrolizumab is still not ranked");
    const legacy = Rz.compareOptions(g, m, p);
    L.note(`${patients} patients across ${decisionModels.length} models; legacy compareOptions put an undetermined option first for ${legacyUndeterminedFirst} and above an eligible one for ${legacyUndeterminedAboveEligible}; for the NSCLC case its ranking[0] is ${legacy.ranking[0]}`);
  });

  // ===================================================================================================================
  probe("tumor-board", "v4-tb-missing-test-minimal", "The tests named for an undetermined option are complete and each is necessary: brute-force oracle over single-value fillings", L => {
    const CAP = 32768;
    let evaluations = 0, dims = 0, incomplete = 0, unnecessary = 0, valueInert = 0, capped = 0, mirror = 0;
    for (const m of decisionModels) {
      for (const { patient } of sweepPatients(m)) {
        const evals = D.evaluateDecision(g, m, patient);
        const b = TB.situationConflicts(patient, g.cancerParents).length ? undefined : board(m, patient);
        for (const o of evals) {
          if (o.situationEligibility !== "undetermined") continue;
          evaluations++;
          const opt = m.options.find(x => x.id === o.id)!;
          const branches = S.situationBranches(opt.appliesTo);
          const situational = (s: Patient) => D.eligibilityOf(s, branches, g.cancerParents).eligibility;
          const md = o.missingDimensions;
          const lite = E.evaluateEligibilityLite(branches, patient, g.cancerParents).missingDimensions;
          if (!sameSet(lite, md)) { mirror++; L.check(false, `${m.id}/${o.id}: browser mirror names ${lite}, engine ${md}`); }
          if (b) {
            const pend = b.pending.find(x => x.option === o.id);
            if (pend) L.check(sameSet(pend.missing, md), `${m.id}/${o.id}: board names ${pend.missing}, engine ${md}`);
          }
          const cancers = branches.map(x => x.cancer);
          const all = oracleCombos(patient, md, CAP, g.cancerParents, cancers);
          if (!all) { capped++; continue; }
          const outs = all.map(c => situational({ ...patient, ...c } as Patient));
          if (outs.includes("undetermined")) { incomplete++; L.check(false, `${m.id}/${o.id} ${key(patient)}: still undetermined after ${md} are answered`); }
          for (const d of md) {
            dims++;
            const rest = oracleCombos(patient, md.filter(x => x !== d), CAP, g.cancerParents, cancers) ?? [];
            if (!rest.some(c => situational({ ...patient, ...c } as Patient) === "undetermined")) {
              unnecessary++;
              L.check(false, `${m.id}/${o.id} ${key(patient)}: ${d} of ${md} is never needed`);
            }
            // The weaker, value-flip reading: does d's value ever change the answer with the others fixed?
            const groups = new Map<string, Set<string>>();
            all.forEach((c, i) => { const k = key(Object.entries(c).filter(([x]) => x !== d)); groups.set(k, (groups.get(k) ?? new Set()).add(outs[i])); });
            if (![...groups.values()].some(s => s.size > 1)) valueInert++;
          }
        }
      }
    }
    // The named case: CPS below 10, line not recorded. The line decides; checkpoint eligibility cannot.
    const tnbc = model("metastatic-tnbc-sequencing-decision");
    const sg = D.evaluateDecision(g, tnbc, { cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], pdl1Cps: ["below-10"] } as Patient).find(o => o.id === "mtnbc-first-sg")!;
    L.check(sameSet(sg.missingDimensions, ["phase"]), `mtnbc-first-sg names ${sg.missingDimensions}, not the line alone`);
    // Anti-gaming: the counterexample to dropping a dimension because another branch is open on fewer. Here both are needed.
    const branches = [{ cancer: "breast-cancer", phase: ["metastatic-first-line"] }, { cancer: "breast-cancer", phase: ["metastatic-later-line"], checkpointEligibility: ["ineligible"] }] as Patient[];
    const both = D.eligibilityOf({ cancer: "breast-cancer" } as Patient, branches, g.cancerParents);
    L.check(sameSet(both.missingDimensions, ["phase", "checkpointEligibility"]), `the later-line branch needs checkpoint eligibility, yet the engine names ${both.missingDimensions}`);
    L.check(evaluations > 1000 && capped === 0, `${evaluations} undetermined evaluations, ${capped} over the cap`);
    L.note(`${evaluations} undetermined evaluations, ${dims} named dimensions: ${incomplete} incomplete, ${unnecessary} unnecessary, ${capped} over ${CAP} combinations, ${mirror} mirror disagreements; ${valueInert} named dimensions change no answer by value alone but are needed to decide (every value of them is inside the branch, and only an unclassified patient is not)`);
  });

  // ===================================================================================================================
  probe("tumor-board", "v4-tb-partial-order", "Strata follow head-to-head comparisons and place against-only options below those with support, invariant under renaming option ids", L => {
    const r = rng(seed ^ 0x5eed);
    let patients = 0, flips = 0, legacyTopFlips = 0, legacyTopIncomparable = 0, legacyCases = 0, edges = 0;
    for (const m of decisionModels) {
      const sweep = sweepPatients(m);
      const sample = [sweep[0], ...sweep.filter(x => !x.dropped), ...Array.from({ length: 4 }, () => r.pick(sweep))];
      const ids = m.options.map(o => o.id).sort();
      // Two bijections: one that reverses alphabetical order, one random.
      const reversed = new Map(ids.map((id, i) => [id, `zz-opt-${String(ids.length - i).padStart(3, "0")}`]));
      const shuffled = [...ids].sort(() => r.next() - 0.5);
      const random = new Map(ids.map((id, i) => [id, `opt-${String(ids.indexOf(shuffled[i]) + 1).padStart(3, "0")}-x`]));
      for (const { patient } of sample) {
        if (TB.situationConflicts(patient, g.cancerParents).length) continue;
        patients++;
        const b = board(m, patient, { priorDrugs: [] });
        const stratumOf = new Map(b.strata.flatMap((s, i) => s.map(id => [id, i] as const)));
        // Order properties.
        for (const e of b.comparable) {
          edges++;
          L.check(stratumOf.get(e.winner)! < stratumOf.get(e.loser)!, `${m.id}: ${e.winner} over ${e.loser} is not reflected in the strata`);
          L.check(b.headToHead.some(h => (h.a === e.winner && h.b === e.loser) || (h.a === e.loser && h.b === e.winner)) && b.headToHead.some(h => h.claims.includes(e.claim)), `${m.id}: edge ${e.winner}>${e.loser} by ${e.claim} is not a head-to-head comparison`);
        }
        // Evidence-only demotion has no head-to-head claim. Check its exact depth
        // independently from the authored arguments, including when no support is open.
        const supported = m.options.filter(o => stratumOf.has(o.id) && o.argumentsFor.length);
        const lastSupport = Math.max(-1, ...supported.map(o => stratumOf.get(o.id)!));
        b.strata.forEach((s, k) => {
          for (const id of s) {
            const opt = m.options.find(o => o.id === id)!;
            if (!opt.argumentsFor.length && opt.argumentsAgainst.length)
              L.check(k === lastSupport + 1, `${m.id}: ${id} sits in stratum ${k}, expected immediately below all options with support`);
            else if (k > 0) L.check(b.comparable.some(e => e.loser === id && stratumOf.get(e.winner) === k - 1), `${m.id}: ${id} sits in stratum ${k} with no head-to-head winner above it`);
            L.check(!b.comparable.some(e => e.winner === id && s.includes(e.loser)), `${m.id}: an ordered pair shares stratum ${k}`);
          }
        });
        // Renaming invariance.
        for (const map of [reversed, random]) {
          const back = new Map([...map].map(([a, z]) => [z, a]));
          const rb = board(renameModel(m, map), patient, { priorDrugs: [] });
          const strataBack = rb.strata.map(s => s.map(id => back.get(id)!).sort());
          const same = key(strataBack.map(s => s.join()).sort()) === key(b.strata.map(s => [...s].sort().join()).sort())
            && strataBack.every((s, i) => sameSet(s, b.strata[i]))
            && sameSet(rb.comparable.map(e => `${back.get(e.winner)}>${back.get(e.loser)}:${e.claim}`), b.comparable.map(e => `${e.winner}>${e.loser}:${e.claim}`))
            && sameSet(rb.pending.map(p => `${back.get(p.option)}:${p.missing}`), b.pending.map(p => `${p.option}:${p.missing}`))
            && rb.options.every(o => optionOf(b, back.get(o.id)!).verdict === o.verdict)
            && key(rb.nextTests.map(t => [t.dimension, t.resolves.map(x => back.get(x)).sort()])) === key(b.nextTests.map(t => [t.dimension, [...t.resolves].sort()]));
          if (!same) { flips++; L.check(false, `${m.id} ${key(patient)}: renaming the options changed the board's answer`); }
          const lt = Rz.compareOptions(g, renameModel(m, map), patient).ranking[0];
          legacyCases++;
          if (back.get(lt) !== Rz.compareOptions(g, m, patient).ranking[0]) legacyTopFlips++;
        }
        const legacy = Rz.compareOptions(g, m, patient);
        const [a, c] = legacy.ranking;
        if (a && c && legacy.pairs.some(p => ((p.a === a && p.b === c) || (p.a === c && p.b === a)) && p.relation === "incomparable")) legacyTopIncomparable++;
      }
    }
    L.check(patients > 100, `only ${patients} patients`);
    L.note(`${patients} patients x 2 bijections across ${decisionModels.length} models: ${flips} answers changed by renaming, ${edges} head-to-head edges checked; legacy compareOptions: top option changed by renaming in ${legacyTopFlips} of ${legacyCases}, ranking[0] and ranking[1] incomparable for ${legacyTopIncomparable} of ${patients}`);
  });

  // ===================================================================================================================
  probe("tumor-board", "v4-tb-trajectory", "A patient followed across models: drugs carry forward, derived dimensions are checked, and each contradictory variant is an error", L => {
    const P = (s: Record<string, unknown>) => s as Patient;
    const prostate = [
      { model: model("prostate-localised-decision"), patient: P({ cancer: "prostate", prostateCpg: ["4"], radicalTreatment: ["considering"] }), option: "opt-prostate-ebrt-high", outcome: "relapsed" as const },
      { model: model("metastatic-prostate-decision"), patient: P({ cancer: "prostate", prostateDiseaseState: ["mhspc"], mhspcPresentation: ["metachronous"] }), option: "mprost-adt-abiraterone", outcome: "progressed" as const },
      { model: model("metastatic-prostate-decision"), patient: P({ cancer: "prostate", prostateDiseaseState: ["mcrpc"], priorArpi: ["given"], priorTaxane: ["not-given"], psmaPet: ["positive"] }), option: "mprost-lu-psma-before-taxane" },
    ];
    const egfr = [
      { model: model("nsclc-resected-adjuvant-decision"), patient: P({ cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"], driverAlteration: ["egfr-sensitizing"], lungStage: ["IIIA"], stagingEdition: ["ajcc-7"] }), option: "opt-nsclc-osimertinib", outcome: "relapsed" as const },
      { model: model("metastatic-nsclc-1l-decision"), patient: P({ cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["egfr-sensitizing"] }), option: "opt-mnsclc-osimertinib" },
    ];
    const kn522 = [
      { model: model("tnbc-residual-adjuvant-decision"), patient: P({ cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["II"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"], neoadjuvantImmunotherapy: ["given"] }), option: "opt-tnbc-adjuvant-pembrolizumab", outcome: "relapsed" as const },
      { model: model("metastatic-tnbc-sequencing-decision"), patient: P({ cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], pdl1Cps: ["below-10"] }), option: "mtnbc-first-sg" },
    ];
    const cdk = [
      { model: model("hr-positive-cdk46-adjuvant-decision"), patient: P({ cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], phase: ["adjuvant-after-primary-surgery"], axillaryNodes: ["4-or-more"] }), option: "opt-hrpos-abemaciclib", outcome: "relapsed" as const },
      { model: model("metastatic-hrpos-sequencing-decision"), patient: P({ cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"] }), option: "mhrpos-first-ribociclib", outcome: "progressed" as const },
      { model: model("metastatic-hrpos-sequencing-decision"), patient: P({ cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"] }), option: "mhrpos-postmonarch-after-ribociclib" },
    ];
    const journeys: { name: string; steps: TB.TrajectoryStep[]; prior?: string[]; variant: TB.TrajectoryStep[]; variantPrior?: string[]; kind: TB.TrajectoryIssue["kind"] }[] = [
      { name: "localised prostate, mHSPC, mCRPC", steps: prostate, prior: [], variant: [prostate[0], prostate[1], { ...prostate[2], patient: P({ ...prostate[2].patient, priorArpi: ["not-given"] }) }], variantPrior: [], kind: "derived-contradiction" },
      { name: "resected EGFR NSCLC, first-line metastatic", steps: egfr, prior: ["cisplatin", "pemetrexed"], variant: [egfr[1], egfr[0]], kind: "state-regression" },
      { name: "KEYNOTE-522, metastatic TNBC", steps: kn522, prior: ["pembrolizumab", "paclitaxel", "carboplatin", "doxorubicin", "cyclophosphamide"], variant: [kn522[0], { ...kn522[1], patient: P({ ...kn522[1].patient, adjuvantImmunotherapy: ["not-given"] }) }], kind: "derived-contradiction" },
      { name: "adjuvant CDK4/6, metastatic HR-positive", steps: cdk, prior: ["letrozole"], variant: [...cdk, { ...cdk[0], option: "opt-hrpos-endocrine-alone" }], kind: "state-regression" },
    ];
    for (const j of journeys) {
      const t = TB.validateTrajectory(g, j.steps, j.prior);
      L.check(t.valid, `${j.name}: ${t.issues.filter(i => i.severity === "error").map(i => `${i.kind} at ${i.step}: ${i.detail}`).join("; ")}`);
      L.check(t.steps.every(s => OPEN.includes(String(s.verdict))), `${j.name}: a step's option is not open (${t.steps.map(s => s.verdict).join(", ")})`);
      const stepDrugs = j.steps.flatMap(s => s.model.options.find(o => o.id === s.option)!.intervention.flatMap(x => (typeof x === "string" ? [x] : [])));
      L.check(stepDrugs.every(d => t.priorDrugs.includes(d)), `${j.name}: the drugs given do not carry forward`);
      const v = TB.validateTrajectory(g, j.variant, j.variantPrior);
      L.check(!v.valid && v.issues.some(i => i.kind === j.kind && i.severity === "error"), `${j.name}: the contradictory variant was not rejected with ${j.kind} (${v.issues.map(i => i.kind).join(", ") || "no issues"})`);
    }
    // Drugs of step k are prior drugs of step k+1: the rechallenge appears only with the adjuvant step before it.
    const withAdj = TB.validateTrajectory(g, egfr, []);
    L.check(withAdj.issues.some(i => i.step === 1 && i.kind === "prior-exposure" && i.detail.includes("osimertinib")), "adjuvant osimertinib did not reach the first-line step as a prior exposure");
    L.check(!TB.validateTrajectory(g, [egfr[1]], []).issues.some(i => i.kind === "prior-exposure"), "first-line osimertinib alone carries a prior exposure");
    const cdkRun = TB.validateTrajectory(g, cdk, ["letrozole"]);
    L.check(cdkRun.issues.some(i => i.step === 1 && i.kind === "prior-exposure" && i.detail.includes("ribociclib after abemaciclib")), "adjuvant abemaciclib did not warn on first-line ribociclib");
    L.check(cdkRun.issues.some(i => i.step === 1 && i.detail.includes("ribociclib after abemaciclib") && i.detail.includes("(undetermined)")), "relapse after adjuvant abemaciclib, interval not stated, was not undetermined");
    // Relapse during adjuvant osimertinib: the interval is on treatment, so the warning is settled.
    const onTreatment = TB.validateTrajectory(g, [{ ...egfr[0], outcome: "progressed" }, egfr[1]], []);
    L.check(onTreatment.issues.some(i => i.step === 1 && i.kind === "prior-exposure" && i.detail.includes("(warning)")), "progression on adjuvant osimertinib did not make the next step's interval on-treatment");
    L.check(withAdj.issues.some(i => i.step === 1 && i.kind === "prior-exposure" && i.detail.includes("(undetermined)")), "relapse after adjuvant osimertinib, interval not stated, was not undetermined");
    // Prerequisites across steps: the later step needs the earlier step's drug.
    const noFirst = TB.validateTrajectory(g, [cdk[0], cdk[2]], ["letrozole"]);
    L.check(noFirst.issues.some(i => i.step === 1 && i.kind === "prerequisite-unmet"), "postMONARCH after ribociclib passed without ribociclib in the trajectory");
    // A complete history must contain what a step states was given.
    const claimed = TB.validateTrajectory(g, [prostate[2]], []);
    L.check(claimed.issues.some(i => i.kind === "derived-contradiction"), "prior ARPI stated with a complete history that has none was not flagged");
    L.check(!TB.validateTrajectory(g, [prostate[2]]).issues.some(i => i.kind === "derived-contradiction"), "with the earlier history unknown, prior ARPI stated was flagged");
    L.note(`${journeys.length} journeys of ${journeys.map(j => j.steps.length).join("+")} steps, each with a contradictory variant`);
  });

  // ===================================================================================================================
  probe("tumor-board", "v4-tb-vignette-battery", "24 tumor-board vignettes, each with a typed expected answer, plus seeded oracle cases", L => {
    type Expect =
      | { type: "incomparable"; options: string[] }
      | { type: "undetermined"; option: string; dimension: Dimension }
      | { type: "nothing-ranked"; nextTest: Dimension }
      | { type: "prior-exposure"; option: string; prior: string; relation: "same-drug" | "same-class" }
      | { type: "prerequisite-unmet"; option: string }
      | { type: "ineligible"; option: string }
      | { type: "available"; option: string }
      | { type: "contested"; option: string; claim?: string; defeater?: string }
      | { type: "out-of-scope" }
      | { type: "rejected"; rule: string };
    type Vignette = { id: string; model: string; patient: Record<string, unknown>; opts?: TB.BoardOptions; expect: Expect[] };
    const breastHer2 = { cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"] };
    const hrMet = { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"] };
    const tnbcMet = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"] };
    const THP = ["trastuzumab", "pertuzumab", "docetaxel"];
    const VIGNETTES: Vignette[] = [
      // The twelve of Strategist #4's table.
      { id: "her2-cns-progressing-after-thp-tdm1", model: "metastatic-her2-decision", patient: { ...breastHer2, cnsMetastasisStatus: ["active-progressing"] }, opts: { priorDrugs: [...THP, "trastuzumab-emtansine"] },
        expect: [{ type: "incomparable", options: ["mher2-tdxd-active", "mher2-tucatinib-progressing"] }, { type: "prerequisite-unmet", option: "mher2-after-tdxd" }] },
      { id: "her2-brain-not-imaged", model: "metastatic-her2-decision", patient: breastHer2, opts: { priorDrugs: THP },
        expect: [{ type: "undetermined", option: "mher2-tdxd-active", dimension: "cnsMetastasisStatus" }, { type: "undetermined", option: "mher2-tdxd-after-docetaxel", dimension: "cnsMetastasisStatus" }] },
      { id: "hrpos-relapse-on-adjuvant-abemaciclib", model: "metastatic-hrpos-sequencing-decision", patient: hrMet, opts: { priorDrugs: ["abemaciclib", "letrozole"], treatmentFreeInterval: "on-treatment" },
        expect: [{ type: "prior-exposure", option: "mhrpos-first-abemaciclib", prior: "abemaciclib", relation: "same-drug" }, { type: "prior-exposure", option: "mhrpos-first-ribociclib", prior: "abemaciclib", relation: "same-class" }] },
      { id: "egfr-relapse-on-adjuvant-osimertinib", model: "metastatic-nsclc-1l-decision", patient: { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["egfr-sensitizing"] }, opts: { priorDrugs: ["osimertinib"], treatmentFreeInterval: "under-12-months" },
        expect: [{ type: "prior-exposure", option: "opt-mnsclc-osimertinib", prior: "osimertinib", relation: "same-drug" }] },
      { id: "nsclc-driver-untested-pdl1-90", model: "metastatic-nsclc-1l-decision", patient: { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], pdl1TumourCells: ["50-or-more"] },
        expect: [{ type: "nothing-ranked", nextTest: "driverAlteration" }, { type: "undetermined", option: "opt-mnsclc-pembrolizumab", dimension: "driverAlteration" }] },
      { id: "mcrpc-after-abiraterone-psma-not-done", model: "metastatic-prostate-decision", patient: { cancer: "prostate", prostateDiseaseState: ["mcrpc"], priorArpi: ["given"], priorTaxane: ["not-given"] }, opts: { priorDrugs: ["abiraterone"] },
        expect: [{ type: "undetermined", option: "mprost-lu-psma-before-taxane", dimension: "psmaPet" }, { type: "contested", option: "mprost-arpi-switch", defeater: "mprost-card-early-progression" }] },
      { id: "mhspc-volume-unclassified", model: "metastatic-prostate-decision", patient: { cancer: "prostate", prostateDiseaseState: ["mhspc"] }, opts: { priorDrugs: [] },
        expect: [{ type: "undetermined", option: "mprost-adt-docetaxel", dimension: "metastaticVolume" }, { type: "available", option: "mprost-adt-abiraterone" }] },
      { id: "ovarian-hrd-assay-failed", model: "ovarian-maintenance-decision", patient: { cancer: "ovarian", clinicalStage: ["III"], platinumResponse: ["complete-or-partial"], ovarianGrade: ["high-grade"], firstLineBevacizumab: ["given"], tumourBrca: ["wild-type"], germlineBrca: ["no-variant"] }, opts: { priorDrugs: ["carboplatin", "paclitaxel", "bevacizumab"] },
        expect: [{ type: "undetermined", option: "ovarian-combination", dimension: "hrdStatus" }] },
      // CE.6 (Perry) is the trial behind short-course chemoradiation; its MGMT interaction claim stands against the option.
      // An indeterminate MGMT assay is no result: the single-modality options written on a definite MGMT value turn on
      // it (Wave 13A), rather than being ruled out as if the tumour had been classified.
      { id: "gbm-70-less-fit-mgmt-indeterminate", model: "glioblastoma-1l-decision", patient: { cancer: "glioblastoma", gbmAgeGroup: ["65-or-older"], mgmtMethylation: ["indeterminate"], gbmSetting: ["initial"], treatmentFitness: ["less-fit"], performanceStatus: ["0-1"] },
        expect: [{ type: "undetermined", option: "tmz-alone", dimension: "mgmtMethylation" }, { type: "undetermined", option: "rt-alone", dimension: "mgmtMethylation" }, { type: "available", option: "short" }] },
      { id: "melanoma-iii-braf-untested", model: "melanoma-stage-iii-perioperative-decision", patient: { cancer: "melanoma", clinicalStage: ["III"], phase: ["adjuvant-after-primary-surgery"], melanomaPrimary: ["cutaneous"] },
        expect: [{ type: "undetermined", option: "opt-mel-adjuvant-dabrafenib-trametinib", dimension: "brafV600" }, { type: "incomparable", options: ["opt-mel-adjuvant-nivolumab", "opt-mel-adjuvant-pembrolizumab"] }] },
      { id: "tnbc-relapse-5-months-after-pembrolizumab", model: "metastatic-tnbc-sequencing-decision", patient: { ...tnbcMet, phase: ["metastatic-first-line"], pdl1Cps: ["10-or-more"] }, opts: { priorDrugs: ["pembrolizumab", "paclitaxel", "carboplatin"], treatmentFreeInterval: "under-12-months" },
        expect: [{ type: "undetermined", option: "mtnbc-pembro-chemo", dimension: "checkpointEligibility" }, { type: "prior-exposure", option: "mtnbc-pembro-chemo", prior: "pembrolizumab", relation: "same-drug" }] },
      { id: "uveal-melanoma", model: "melanoma-io-decision", patient: { cancer: "melanoma", clinicalStage: ["IV"], phase: ["metastatic-first-line"], melanomaPrimary: ["uveal"] }, expect: [{ type: "out-of-scope" }] },
      // Twelve across the other slices.
      { id: "her2-cns-progressing-after-thp-only", model: "metastatic-her2-decision", patient: { ...breastHer2, cnsMetastasisStatus: ["active-progressing"] }, opts: { priorDrugs: THP },
        expect: [{ type: "available", option: "mher2-tdxd-active" }, { type: "prerequisite-unmet", option: "mher2-tucatinib-progressing" }, { type: "prerequisite-unmet", option: "mher2-after-tdxd" }] },
      { id: "dlbcl-second-line-relapse-timing-unknown", model: "dlbcl-treatment-decision", patient: { cancer: "dlbcl", dlbclLine: ["second-line"], transplantEligibility: ["eligible"] }, opts: { priorDrugs: ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"] },
        expect: [{ type: "nothing-ranked", nextTest: "dlbclRelapseTiming" }, { type: "undetermined", option: "dlbcl-axi-cel-second-line", dimension: "dlbclRelapseTiming" }] },
      { id: "dlbcl-third-line-after-car-t", model: "dlbcl-treatment-decision", patient: { cancer: "dlbcl", dlbclLine: ["third-line-or-later"], priorCarT: ["given"], transplantEligibility: ["ineligible"] }, opts: { priorDrugs: ["axicabtagene-ciloleucel"] },
        expect: [{ type: "available", option: "dlbcl-bispecific-after-car-t-failure" }, { type: "incomparable", options: ["dlbcl-bispecific-after-car-t-failure", "dlbcl-glofitamab-third-line"] }] },
      { id: "dlbcl-first-line-after-car-t-impossible", model: "dlbcl-treatment-decision", patient: { cancer: "dlbcl", dlbclLine: ["first-line"], priorCarT: ["given"] }, expect: [{ type: "rejected", rule: "first-line-lymphoma-has-had-no-car-t" }] },
      { id: "urothelial-first-line-platinum-fitness-unknown", model: "urothelial-treatment-decision", patient: { cancer: "urothelial", phase: ["metastatic-first-line"] }, opts: { priorDrugs: [] },
        expect: [{ type: "nothing-ranked", nextTest: "platinumFitness" }] },
      { id: "urothelial-avelumab-maintenance-without-gemcitabine", model: "urothelial-treatment-decision", patient: { cancer: "urothelial", phase: ["metastatic-maintenance"], platinumResponse: ["stable"], urothelialFirstLine: ["gemcitabine-platinum-alone"] }, opts: { priorDrugs: ["carboplatin"] },
        expect: [{ type: "prerequisite-unmet", option: "uro-avelumab" }, { type: "out-of-scope" }] },
      { id: "myeloma-newly-diagnosed-transplant-unknown", model: "myeloma-treatment-decision", patient: { cancer: "multiple-myeloma", myelomaSetting: ["newly-diagnosed"], myelomaAge: ["18-70"] }, opts: { priorDrugs: [] },
        expect: [{ type: "nothing-ranked", nextTest: "myelomaTransplant" }] },
      { id: "myeloma-relapsed-after-bcma-car-t", model: "myeloma-treatment-decision", patient: { cancer: "multiple-myeloma", myelomaSetting: ["relapsed-refractory"], priorMyelomaLines: ["four"], myelomaExposure: ["triple-class-refractory"], priorBcma: ["car-t"], performanceStatus: ["0-1"] }, opts: { priorDrugs: ["lenalidomide", "daratumumab", "bortezomib", "ciltacabtagene-autoleucel"] },
        expect: [{ type: "available", option: "mm-teclistamab-after-bcma" }, { type: "ineligible", option: "mm-cilta-cel" }, { type: "ineligible", option: "mm-teclistamab" }] },
      { id: "mcrpc-cabazitaxel-without-docetaxel-history", model: "metastatic-prostate-decision", patient: { cancer: "prostate", prostateDiseaseState: ["mcrpc"], priorArpi: ["given"], priorTaxane: ["given"], arpiProgression: ["within-12-months"], psmaPet: ["negative"], hrrAlteration: ["none-detected"] }, opts: { priorDrugs: ["abiraterone", "paclitaxel"] },
        expect: [{ type: "prerequisite-unmet", option: "mprost-cabazitaxel" }] },
      { id: "colon-stage-iii-mmr-unknown", model: "colon-adjuvant-decision", patient: { cancer: "colorectal", clinicalStage: ["III"], phase: ["adjuvant-after-primary-surgery"], primarySite: ["colon"], stageIIIRiskGroup: ["t1-3-n1"], ageBand: ["under-70"] },
        expect: [{ type: "nothing-ranked", nextTest: "mismatchRepair" }, { type: "undetermined", option: "opt-colon-atomic", dimension: "mismatchRepair" }] },
      { id: "rcc-non-clear-cell", model: "rcc-treatment-decision", patient: { cancer: "rcc", phase: ["metastatic-first-line"], rccHistology: ["non-clear-cell"] }, expect: [{ type: "out-of-scope" }] },
      { id: "tnbc-residual-pcr-with-positive-nodes", model: "tnbc-residual-adjuvant-decision", patient: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["post-neoadjuvant"], pathologicResponse: ["pcr"], residualNodes: ["ypn-positive"] }, expect: [{ type: "rejected", rule: "pcr-is-node-negative" }] },
    ];
    const verdictOf = (b: TB.BoardComparison, id: string) => optionOf(b, id).verdict;
    const judge = (v: Vignette, e: Expect, b: TB.BoardComparison): string | undefined => {
      const ranked = flat(b.strata);
      switch (e.type) {
        case "incomparable": {
          const strata = e.options.map(id => b.strata.findIndex(s => s.includes(id)));
          if (strata.some(s => s < 0)) return `not all of ${e.options} are open (${e.options.map(id => verdictOf(b, id))})`;
          if (new Set(strata).size !== 1) return `${e.options} sit in different strata ${strata}`;
          if (b.comparable.some(x => e.options.includes(x.winner) && e.options.includes(x.loser))) return "a winner was declared among them";
          return undefined;
        }
        case "undetermined": {
          const p = b.pending.find(x => x.option === e.option);
          if (!p) return `${e.option} is ${verdictOf(b, e.option)}, not pending`;
          if (!p.missing.includes(e.dimension)) return `${e.option} names ${p.missing}, not ${e.dimension}`;
          if (ranked.includes(e.option)) return `${e.option} is ranked`;
          // The oracle: some value of the dimension decides the option each way the model allows.
          const opt = model(v.model).options.find(o => o.id === e.option)!;
          const outs = new Set((S.DIMENSIONS[e.dimension] as readonly string[]).map(val => D.eligibilityOf({ ...v.patient, [e.dimension]: [val] } as Patient, S.situationBranches(opt.appliesTo), g.cancerParents).eligibility));
          if (outs.size < 2) return `${e.dimension} cannot change ${e.option}'s eligibility (${[...outs]})`;
          return undefined;
        }
        case "nothing-ranked":
          if (b.strata.length) return `ranked ${ranked}`;
          if (!b.pending.length) return "nothing pending either";
          return b.nextTests[0]?.dimension === e.nextTest ? undefined : `first test ${b.nextTests[0]?.dimension}, not ${e.nextTest}`;
        case "prior-exposure":
          return b.rechallenge.some(w => w.option === e.option && w.prior === e.prior && w.relation === e.relation) ? undefined : `no ${e.relation} warning on ${e.option} after ${e.prior}`;
        case "prerequisite-unmet":
          return verdictOf(b, e.option) === "prerequisite-unmet" && !ranked.includes(e.option) ? undefined : `${e.option} is ${verdictOf(b, e.option)}`;
        case "ineligible":
          return verdictOf(b, e.option) === "ineligible" ? undefined : `${e.option} is ${verdictOf(b, e.option)}`;
        case "available":
          return ranked.includes(e.option) ? undefined : `${e.option} is ${verdictOf(b, e.option)}, not ranked`;
        case "contested": {
          const o = optionOf(b, e.option);
          if (o.verdict !== "contested") return `${e.option} is ${o.verdict}`;
          if (e.defeater && !o.openDefeaters.includes(e.defeater)) return `${e.option} does not name ${e.defeater}`;
          if (e.claim && !o.against.some(a => a.claim === e.claim)) return `${e.option} does not name ${e.claim}`;
          return undefined;
        }
        case "out-of-scope":
          return b.coverage === "none" && !b.strata.length && !b.pending.length ? undefined : `coverage ${b.coverage}, ${ranked.length} ranked, ${b.pending.length} pending`;
        case "rejected":
          return b.rejected && b.conflicts.some(c => c.rule === e.rule) && !b.strata.length ? undefined : `not rejected by ${e.rule}`;
      }
    };
    let passed = 0;
    L.check(VIGNETTES.length === 24 && new Set(VIGNETTES.map(v => v.id)).size === 24, `${VIGNETTES.length} vignettes`);
    for (const v of VIGNETTES) {
      const m = model(v.model);
      for (const e of v.expect) if ("option" in e) L.check(m.options.some(o => o.id === e.option), `${v.id}: ${v.model} has no option ${e.option}`);
      const b = board(m, v.patient as Patient, v.opts);
      const fails = v.expect.map(e => judge(v, e, b)).filter((x): x is string => Boolean(x));
      if (L.check(!fails.length, `${v.id}: ${fails.join("; ")}`)) passed++;
    }
    // Seeded cases: a random option branch with one written dimension left open; the oracle names what decides it.
    const r = rng(seed ^ 0xb0a4d);
    let seeded = 0;
    for (let i = 0; i < 48; i++) {
      const m = r.pick(decisionModels);
      const o = r.pick(m.options);
      const b0 = r.pick(S.situationBranches(o.appliesTo));
      const written = S.DIMENSION_NAMES.filter(d => b0[d]);
      if (!written.length) continue;
      const d = r.pick(written);
      const p = { ...b0 } as Record<string, unknown>;
      delete p[d];
      const b = board(m, p as Patient, { priorDrugs: o.requiresPrior });
      const ev = D.evaluateDecision(g, m, p as Patient).find(x => x.id === o.id)!;
      seeded++;
      if (ev.situationEligibility === "applies") { L.check(flat(b.strata).includes(o.id) || optionOf(b, o.id).verdict !== "undetermined", `seeded ${m.id}/${o.id} without ${d}: applies but pending`); continue; }
      const pend = b.pending.find(x => x.option === o.id);
      L.check(Boolean(pend) && !flat(b.strata).includes(o.id) && pend!.missing.length > 0, `seeded ${m.id}/${o.id} without ${d}: not pending with a named test (${optionOf(b, o.id).verdict})`);
    }
    L.note(`${passed}/${VIGNETTES.length} vignettes pass; ${seeded} seeded cases from seed ${seed}`);
  });

  // ===================================================================================================================
  probe("tumor-board", "v4-tb-refinement-monotone", "Learning more never reverses a settled answer: applies stays applies, ineligible stays ineligible, for seeded refinement pairs", L => {
    const r = rng(seed ^ 0x40e0);
    let pairs = 0, settled = 0, boardPairs = 0;
    const narrow = (outer: Patient): Patient => {
      const s: Record<string, unknown> = { ...outer };
      for (const d of S.DIMENSION_NAMES) {
        // Adding her2Reflex withdraws any previously settled HER2 call in resolveHer2Reflex rather than narrowing it.
        if (d === "her2Reflex") continue;
        if (r.next() > 0.12 && outer[d]) continue;
        if (!outer[d] && r.next() > 0.08) continue;
        const from = (outer[d] as readonly string[] | undefined) ?? (S.DIMENSIONS[d] as readonly string[]);
        const sub = r.subset(from);
        const picked = sub.length ? sub : [r.pick(from)];
        // Narrowing a set that contains a definite assay value solely to an indeterminate non-result
        // withdraws the dimension in assayResolvedPatient instead of adding information; skip that
        // assay-failure collapse so the probe measures true information refinement.
        const indet = INDETERMINATE_ASSAY_VALUES[d];
        if (indet && !from.every(v => indet.includes(v)) && picked.every(v => indet.includes(v))) continue;
        s[d] = picked;
      }
      return s as Patient;
    };
    // The one stated exception. A branch that does not write its point in care stays open while a patient's is unstated
    // (an omitted phase must not turn a pre-surgery option undetermined), so newly stating spread, or an operation already
    // done, is allowed to close an option, and must: every branch it contradicts goes, and nothing else may move.
    let passedPoint = 0;
    const closedByCareSetting = (m: (typeof decisionModels)[number], id: string, outer: Patient, inner: Patient) => {
      const branches = D.optionSituations(m.options.find(o => o.id === id)!);
      const gone = branches.filter(b => careSettingConflict(b, inner, g.cancerParents));
      if (!gone.some(b => !careSettingConflict(b, outer, g.cancerParents))) return false;
      return gone.length === branches.length || D.eligibilityOf(inner, branches.filter(b => !gone.includes(b)), g.cancerParents).eligibility !== "applies";
    };
    for (const m of decisionModels) {
      const sweep = sweepPatients(m);
      for (let i = 0; i < 14; i++) {
        const outer = r.pick(sweep).patient;
        const inner = narrow(outer);
        if (!S.within(inner, outer, g.cancerParents)) continue;
        pairs++;
        // Two monotonicity laws hold separately under Wave 10A's clinical-safety contraindication layer:
        // 1. Evidence eligibility (`evidenceEligibility(o)`): learning more never reverses a settled trial-population verdict.
        // 2. Clinical eligibility (`o.eligibility`): adding a contraindication (e.g. checkpoint-ineligible, ECOG 3-4, not-fit)
        //    is expected to move `applies` -> `ineligible`, and once `ineligible`, learning more never re-opens it.
        const eo = new Map(D.evaluateDecision(g, m, outer).map(o => [o.id, { ev: D.evidenceEligibility(o), clin: o.eligibility }]));
        for (const o of D.evaluateDecision(g, m, inner)) {
          const before = eo.get(o.id)!;
          if (before.ev !== "undetermined") {
            settled++;
            const nowEv = D.evidenceEligibility(o);
            const closed = before.ev === "applies" && nowEv !== "applies" && closedByCareSetting(m, o.id, outer, inner);
            if (closed) passedPoint++;
            L.check(closed || nowEv === before.ev, `${m.id}/${o.id}: evidence ${before.ev} for ${key(outer)}, ${nowEv} once narrowed to ${key(inner)}`);
          }
          if (before.clin === "ineligible") {
            L.check(o.eligibility === "ineligible", `${m.id}/${o.id}: contraindicated/ineligible for ${key(outer)}, reopened to ${o.eligibility} once narrowed to ${key(inner)}`);
          }
        }
        if (TB.situationConflicts(inner, g.cancerParents).length || TB.situationConflicts(outer, g.cancerParents).length) continue;
        boardPairs++;
        const prior = { priorDrugs: m.options.flatMap(o => o.requiresPrior).filter(() => r.next() < 0.5) };
        const bo = board(m, outer, prior), bi = board(m, inner, prior);
        // Settled answers: open (with its verdict), or excluded. An excluded option may gain a reason once more is
        // known (prerequisite unmet, then also outside the situation, which the verdict shows first); it never opens.
        for (const o of bo.options) {
          if (o.verdict === "undetermined") continue;
          const now = optionOf(bi, o.id).verdict;
          const ok = OPEN.includes(o.verdict) ? now === o.verdict || (!OPEN.includes(now) && closedByCareSetting(m, o.id, outer, inner)) : o.verdict === "ineligible" ? now === "ineligible" : now === "prerequisite-unmet" || now === "ineligible";
          L.check(ok, `${m.id}/${o.id}: board ${o.verdict}, then ${now} once narrowed`);
        }
        // History refinement: unknown, then known. A pending prerequisite may settle; a settled verdict may not move.
        const unknown = board(m, outer);
        for (const o of unknown.options) if (o.verdict !== "undetermined") L.check(optionOf(bo, o.id).verdict === o.verdict, `${m.id}/${o.id}: ${o.verdict} with no history, ${optionOf(bo, o.id).verdict} with it`);
      }
    }
    L.check(pairs > 150, `only ${pairs} refinement pairs`);
    L.note(`${pairs} refinement pairs, ${settled} settled option answers checked, ${boardPairs} through the board as well; ${passedPoint} closed because the narrower patient is stated past the option's point in care`);
  });

  // ===================================================================================================================
  probe("tumor-board", "v4-tb-contradictory-patient", "An impossible situation is rejected with the rule it breaks, never evaluated; every real situation in the graph is free of conflicts", L => {
    const cases: { rule: string; model: string; patient: Record<string, unknown>; ok: Record<string, unknown> }[] = [
      { rule: "pcr-is-node-negative", model: "tnbc-residual-adjuvant-decision", patient: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], pathologicResponse: ["pcr"], residualNodes: ["ypn-positive"] }, ok: { residualNodes: ["ypn0", "ypn-positive"] } },
      { rule: "mhspc-has-not-progressed-on-arpi", model: "metastatic-prostate-decision", patient: { cancer: "prostate", prostateDiseaseState: ["mhspc"], arpiProgression: ["within-12-months"] }, ok: { prostateDiseaseState: ["mcrpc"] } },
      { rule: "no-arpi-progression-without-arpi", model: "metastatic-prostate-decision", patient: { cancer: "prostate", prostateDiseaseState: ["mcrpc"], priorArpi: ["not-given"], arpiProgression: ["after-12-months"] }, ok: { priorArpi: ["given"] } },
      { rule: "her2-positive-is-not-her2-low", model: "metastatic-hrpos-sequencing-decision", patient: { cancer: "breast-cancer", receptorStatus: ["her2-positive"], her2LowStatus: ["her2-low"] }, ok: { receptorStatus: ["hr-positive-her2-negative"] } },
      { rule: "triple-negative-is-hormone-receptor-negative", model: "metastatic-tnbc-sequencing-decision", patient: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], hormoneReceptor: ["positive"] }, ok: { hormoneReceptor: ["negative"] } },
      { rule: "first-line-lymphoma-has-not-relapsed", model: "dlbcl-treatment-decision", patient: { cancer: "dlbcl", dlbclLine: ["first-line"], dlbclRelapseTiming: ["primary-refractory"] }, ok: { dlbclLine: ["second-line"] } },
      { rule: "first-line-lymphoma-has-had-no-car-t", model: "dlbcl-treatment-decision", patient: { cancer: "dlbcl", dlbclLine: ["first-line"], priorCarT: ["given"] }, ok: { dlbclLine: ["first-line", "third-line-or-later"] } },
      { rule: "newly-diagnosed-myeloma-has-no-prior-bcma", model: "myeloma-treatment-decision", patient: { cancer: "multiple-myeloma", myelomaSetting: ["newly-diagnosed"], priorBcma: ["car-t"] }, ok: { priorBcma: ["none"] } },
      { rule: "pancreas-metastatic-scan-is-stage-iv", model: "pancreatic-first-decision", patient: { cancer: "pancreatic", resectability: ["metastatic"], clinicalStage: ["II"] }, ok: { clinicalStage: ["IV"] } },
    ];
    for (const c of cases) {
      const m = model(c.model);
      const conf = TB.situationConflicts(c.patient as Patient, g.cancerParents);
      L.check(conf.some(x => x.rule === c.rule), `${c.rule}: ${key(c.patient)} not flagged (${conf.map(x => x.rule)})`);
      const b = board(m, c.patient as Patient);
      L.check(b.rejected && !b.strata.length && !b.pending.length && b.coverage === "none", `${c.rule}: the board evaluated an impossible patient`);
      const t = TB.validateTrajectory(g, [{ model: m, patient: c.patient as Patient, option: m.options[0].id }]);
      L.check(!t.valid && t.issues.some(i => i.kind === "situation-conflict"), `${c.rule}: a trajectory step on an impossible patient passed`);
      // Flip: the near miss is a person, and the board answers.
      const fixed = { ...c.patient, ...c.ok } as Patient;
      L.check(!TB.situationConflicts(fixed, g.cancerParents).some(x => x.rule === c.rule) && !board(m, fixed).rejected, `${c.rule}: the possible variant ${key(c.ok)} was rejected`);
    }
    // No false alarms: every situation the graph states describes people who exist.
    let swept = 0;
    const real: { where: string; s: Patient }[] = [
      ...decisionModels.flatMap(m => [{ where: m.id, s: m.situation }, ...m.options.flatMap(o => S.situationBranches(o.appliesTo).map(s => ({ where: `${m.id}/${o.id}`, s })))]),
      ...[...g.claims.values()].map(c => ({ where: `claim ${c.id}`, s: c.situation })),
      ...[...g.bindings.values()].flatMap(b => S.situationBranches(b.population).map(s => ({ where: `binding ${b.result}`, s }))),
    ];
    for (const { where, s } of real) {
      swept++;
      const conf = TB.situationConflicts(s, g.cancerParents);
      L.check(!conf.length, `${where} states an impossible situation: ${conf.map(x => `${x.rule} (${x.detail})`).join("; ")}`);
    }
    const legacy = Rz.compareOptions(g, model("tnbc-residual-adjuvant-decision"), cases[0].patient as Patient);
    L.note(`${cases.length} impossible situations rejected, ${swept} real situations free of conflicts, ${TB.SITUATION_EXCLUSIONS.length} exclusion rules; legacy compareOptions ranked ${legacy.ranking.length} options for pCR with positive nodes`);
  });

  // ===================================================================================================================
  probe("tumor-board", "v4-tb-out-of-scope", "A patient no option covers gets coverage none and an empty ranking: wrong cancer, wrong subtype, every model", L => {
    let wrongCancer = 0, wrongSubtype = 0, none = 0, legacyListed = 0;
    const roots = [...new Set(decisionModels.map(m => m.situation.cancer))];
    const outside = (m: DecisionModel) => roots.filter(c => S.cancerRelation(m.situation.cancer, c, g.cancerParents) === "differs" && S.cancerRelation(c, m.situation.cancer, g.cancerParents) === "differs"
      && m.options.every(o => S.situationBranches(o.appliesTo).every(b => S.cancerRelation(b.cancer, c, g.cancerParents) === "differs")));
    const checkNone = (m: DecisionModel, p: Patient, what: string) => {
      const b = board(m, p, { priorDrugs: [] });
      const ok = b.coverage === "none" && !b.strata.length && !b.pending.length && b.options.every(o => o.verdict === "ineligible" || o.verdict === "prerequisite-unmet");
      L.check(ok, `${m.id}: ${what} gets coverage ${b.coverage}, ranking ${flat(b.strata)}`);
      if (Rz.compareOptions(g, m, p).ranking.length) legacyListed++;
      return ok;
    };
    for (const m of decisionModels) {
      for (const c of outside(m).slice(0, 3)) { wrongCancer++; if (checkNone(m, { cancer: c } as Patient, `a ${c} patient`)) none++; }
      // Wrong subtype: a dimension the model's situation restricts, given only values outside it.
      for (const d of S.DIMENSION_NAMES) {
        const vals = m.situation[d] as readonly string[] | undefined;
        if (!vals) continue;
        const rest = (S.DIMENSIONS[d] as readonly string[]).filter(v => !vals.includes(v));
        if (!rest.length) continue;
        const p = { ...m.situation, [d]: rest } as Patient;
        if (TB.situationConflicts(p, g.cancerParents).length) continue;
        // Only a claim of scope if every option is inside the model's situation on d.
        if (!m.options.every(o => S.situationBranches(o.appliesTo).every(b => (S.normalizeSituation(b, g.cancerParents)[d] as readonly string[] | undefined)?.every(v => vals.includes(v))))) continue;
        wrongSubtype++;
        if (checkNone(m, p, `${d}=${rest.join("|")}`)) none++;
      }
    }
    // Named: uveal melanoma, non-clear-cell RCC, a rectal primary in the colon model, HER2-positive disease in the TNBC model.
    const named: [string, Record<string, unknown>][] = [
      ["melanoma-io-decision", { cancer: "melanoma", clinicalStage: ["IV"], phase: ["metastatic-first-line"], melanomaPrimary: ["uveal"] }],
      ["melanoma-stage-iii-perioperative-decision", { cancer: "melanoma", clinicalStage: ["III"], melanomaPrimary: ["uveal"] }],
      ["rcc-treatment-decision", { cancer: "rcc", rccHistology: ["non-clear-cell"] }],
      ["colon-adjuvant-decision", { cancer: "colorectal", clinicalStage: ["III"], phase: ["adjuvant-after-primary-surgery"], primarySite: ["rectum"] }],
      ["metastatic-tnbc-sequencing-decision", { cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"] }],
    ];
    for (const [mid, p] of named) { wrongSubtype++; if (checkNone(model(mid), p as Patient, key(p))) none++; }
    // Flip: one in-scope patient per model is not "none".
    for (const m of decisionModels) {
      const inScope = S.situationBranches(m.options[0].appliesTo)[0];
      L.check(board(m, inScope, { priorDrugs: m.options[0].requiresPrior }).coverage !== "none", `${m.id}: its first option's own branch gets coverage none`);
    }
    L.check(wrongCancer >= decisionModels.length && wrongSubtype > 20, `${wrongCancer} wrong-cancer and ${wrongSubtype} wrong-subtype patients`);
    L.note(`${wrongCancer} wrong-cancer and ${wrongSubtype} wrong-subtype patients, ${none} with coverage none; legacy compareOptions listed options for ${legacyListed} of them`);
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// Standalone run, for the test and for measuring the axis without the whole eval
// ---------------------------------------------------------------------------------------------------------------------

export type TumorBoardCheck = { id: string; passed: boolean; detail: string; assertions: { passed: number; total: number } };

function mulberry(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (n: number) => Math.floor(next() * n);
  return { next, int, pick: <T,>(xs: readonly T[]) => xs[int(xs.length)], subset: <T,>(xs: readonly T[]) => xs.filter(() => next() < 0.5) };
}

/** Run the ten probes on a graph and its models, outside the eval harness. */
export function runTumorBoardStandalone(g: ArgumentGraph, decisionModels: DecisionModel[]): TumorBoardCheck[] {
  const checks: TumorBoardCheck[] = [];
  const probe: TumorBoardProbeContext["probe"] = (_axis, id, _label, run) => {
    let passed = 0, total = 0;
    const failures: string[] = [], notes: string[] = [];
    const L: ProbeLedger = { check: (ok, what) => { total++; if (ok) passed++; else failures.push(what); return ok; }, note: s => { notes.push(s); } };
    try {
      run(L);
      checks.push({ id, passed: failures.length === 0, detail: [`${passed}/${total} assertions`, ...notes, ...failures.slice(0, 4).map(f => `FAIL: ${f}`)].join("; "), assertions: { passed, total } });
    } catch (e) {
      checks.push({ id, passed: false, detail: `threw: ${e instanceof Error ? e.message.split("\n")[0] : String(e)} (after ${passed}/${total})`, assertions: { passed, total: total + 1 } });
    }
  };
  const model = (id: string) => {
    const m = decisionModels.find(x => x.id === id);
    if (!m) throw new Error(`no decision model ${id}`);
    return m;
  };
  runV4TumorBoardProbes({ g, decisionModels, probe, model, rng: mulberry });
  return checks;
}
