/**
 * BACK-TEST of anchored indirect comparison, before any of it is proposed for the engine.
 *
 * docs/proposals/10x-composition-algebra.md proposes one new numeric operator, `bucher-indirect`: two randomised
 * comparisons against one control, subtracted on the log scale. This script holds that arithmetic as pure functions and
 * tests it against what the graph already knows:
 *
 *   intervalCensus   how many cited hazard-ratio intervals a standard error can be rebuilt from, and why not the rest
 *   indirect         the formula: estimate, standard error, 95% interval, and a verdict read from the unrounded interval
 *   findTriangles    every place the graph holds a direct randomised contrast and both legs against a third arm
 *   backtest         the indirect estimate beside the direct one for each triangle, with the ratio of standard errors
 *   candidates       the comparisons the proposal names, computed
 *
 * It reads the graph and changes nothing. A triangle found here is found mechanically: same endpoint, cancer and phase, both
 * arms of every result named (including any shared background). Whether its three results really share an anchor is a judgement, and the report says
 * which rows a person has confirmed.
 *
 *   npx tsx scripts/reasoning/indirect-backtest.ts            print the report
 *   npx tsx scripts/reasoning/indirect-backtest.ts --anchor-audit   compare matching rules
 *   npx tsx scripts/reasoning/indirect-backtest.ts --write    write docs/proposals/indirect-backtest.md
 */
import { recordEval } from "../evals/capture";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { argumentGraph } from "@/data/reasoning";
import { armsOf, type ArgumentGraph, type ResultBinding } from "@/lib/reasoning/argument";
import { interventionKey } from "@/lib/reasoning/intervention";
import { decimalsOf, logStandardError, Z95, type LogStandardErrorIssue } from "@/lib/reasoning/interval-math";
import { situationBranches, situationCancers } from "@/lib/reasoning/situation";

/** One hazard ratio with its printed interval, as a leg of a comparison. */
export type Leg = { id: string; estimate: number; lower: number; upper: number; levelPercent?: number };
export type Verdict = "favours-left" | "favours-right" | "not-distinguished";
export type Indirect =
  | {
    ok: true;
    /** Left against right, through the control both were compared with. */
    estimate: number;
    /** From standard errors widened by the rounding of each printed bound: the figure to use. */
    logSE: number;
    lower: number;
    upper: number;
    /** The same from the bounds exactly as printed, for comparison with a hand calculation. */
    printed: { logSE: number; lower: number; upper: number };
    verdict: Verdict;
  }
  | { ok: false; leg: string; issue: LogStandardErrorIssue; detail: string };

const verdictOf = (lower: number, upper: number): Verdict => (upper < 1 ? "favours-left" : lower > 1 ? "favours-right" : "not-distinguished");

/**
 * Bucher's adjusted indirect comparison of two hazard ratios against one control. On the log scale the estimate is the
 * difference and, for two independent trials, the variance is the sum. Each standard error is rebuilt from its own
 * interval at its own stated level. The verdict is read from the unrounded 95% interval and is never "equivalent":
 * an interval that contains 1 says the trials do not separate the two, not that the two are the same.
 *
 * It refuses when either leg's standard error cannot be rebuilt. It does not know whether the legs share an anchor, a
 * population or a control arm: the caller has to.
 */
export function indirect(left: Leg, right: Leg): Indirect {
  const a = logStandardError(left), b = logStandardError(right);
  if (!a.ok) return { ok: false, leg: left.id, issue: a.issue, detail: a.detail };
  if (!b.ok) return { ok: false, leg: right.id, issue: b.issue, detail: b.detail };
  const theta = Math.log(left.estimate) - Math.log(right.estimate);
  const span = (se: number) => ({ logSE: se, lower: Math.exp(theta - Z95 * se), upper: Math.exp(theta + Z95 * se) });
  const wide = span(Math.hypot(a.widened, b.widened));
  return { ok: true, estimate: Math.exp(theta), ...wide, printed: span(Math.hypot(a.printed, b.printed)), verdict: verdictOf(wide.lower, wide.upper) };
}

type Ratio = { endpoint?: string; analysisSet?: string; kind?: string; measure?: string; estimate?: number; confidenceInterval?: { levelPercent?: number; lower: number; upper: number }; perUnit?: string; hazards?: string; effectTime?: unknown; subgroup?: unknown };
const ratioOf = (g: ArgumentGraph, id: string) => g.results.get(id)?.result as Ratio | undefined;

/** A graph result as a leg, or undefined when it is not a hazard ratio with a two-sided interval. */
export function legOf(g: ArgumentGraph, id: string): Leg | undefined {
  const r = ratioOf(g, id);
  if (!r || r.kind !== "relative-effect" || r.measure !== "hazard-ratio" || typeof r.estimate !== "number" || !r.confidenceInterval) return undefined;
  return { id, estimate: r.estimate, ...r.confidenceInterval };
}

/** Every result some claim cites, with the inference of the first line that cites it. */
function citedResults(g: ArgumentGraph): Map<string, string> {
  const out = new Map<string, string>();
  for (const c of g.claims.values()) for (const l of c.evidence) if (l.result && !out.has(l.result)) out.set(l.result, l.inference ?? "");
  return out;
}

export type IntervalCensus = {
  cited: number;
  rebuilt: number;
  refused: Record<LogStandardErrorIssue, number>;
  /** Intervals printed at a level other than 95%, by level. */
  levels: Record<string, number>;
  /** By decimal places of the stored numbers: how many intervals, and how many refused as not log-symmetric. */
  byDecimals: Record<string, { intervals: number; asymmetric: number }>;
};

/** Every cited hazard ratio with a two-sided interval, and whether its standard error can be rebuilt. */
export function intervalCensus(g: ArgumentGraph): IntervalCensus {
  const out: IntervalCensus = { cited: 0, rebuilt: 0, refused: { "ci-level-missing": 0, "invalid-log-estimate": 0, "ci-log-asymmetry": 0 }, levels: {}, byDecimals: {} };
  for (const id of citedResults(g).keys()) {
    const leg = legOf(g, id);
    if (!leg) continue;
    out.cited++;
    if (leg.levelPercent !== undefined && leg.levelPercent !== 95) out.levels[String(leg.levelPercent)] = (out.levels[String(leg.levelPercent)] ?? 0) + 1;
    const d = String(Math.max(decimalsOf(leg.estimate), decimalsOf(leg.lower), decimalsOf(leg.upper)));
    const cell = (out.byDecimals[d] ??= { intervals: 0, asymmetric: 0 });
    cell.intervals++;
    const se = logStandardError(leg);
    if (se.ok) out.rebuilt++;
    else { out.refused[se.issue]++; if (se.issue === "ci-log-asymmetry") cell.asymmetric++; }
  }
  return out;
}

// Escape the separator inside free-text qualifiers before joining the sorted set.
const arms = (xs: readonly Parameters<typeof interventionKey>[0][]) =>
  [...new Set(xs.map(x => interventionKey(x).replaceAll("%", "%25").replaceAll("+", "%2B")))].sort().join(" + ");

/** Compare complete regimens. An empty list alone identifies no control. */
export function comparisonArms(binding: ResultBinding): [string, string] | undefined {
  const { intervention, comparator, comparatorKind: kind, background } = binding;
  if (kind === "none" || !intervention.length) return;
  if (!comparator.length && (background === undefined || !kind)) return;
  const complete = armsOf(binding);
  const a = arms(complete.intervention);
  const control = arms(complete.comparator);
  // Both arms receiving exactly the same active treatment is not a contrast.
  if (a === control) return;
  if (kind === "placebo" || kind === "observation") {
    return [a, control ? `${kind}: ${control}` : kind + ":"];
  }
  if (control) return [a, control];
}

export type ArmCensus = { randomised: number; bothArmsNamed: number; comparatorEmpty: number };

/** Cited whole-population randomised hazard ratios with an interval, by whether the graph names both arms. */
export function armCensus(g: ArgumentGraph): ArmCensus {
  const out: ArmCensus = { randomised: 0, bothArmsNamed: 0, comparatorEmpty: 0 };
  for (const [id, inference] of citedResults(g)) {
    const r = ratioOf(g, id), b = g.bindings.get(id);
    if (!b || !legOf(g, id) || inference !== "randomized-comparison" || r!.perUnit || r!.subgroup) continue;
    out.randomised++;
    if (comparisonArms(b)) out.bothArmsNamed++;
    else if (!b.comparator.length) out.comparatorEmpty++;
  }
  return out;
}

export type Triangle = {
  endpoint: string;
  cancer: string;
  /** The arms: `direct` compares a with b, `left` a with c, `right` b with c. */
  a: string; b: string; c: string;
  direct: string; left: string; right: string;
  /** within-trial: all three from one report of one trial, so the legs share a control arm. cross-trial: the direct contrast and the legs are different trials. */
  setting: "within-trial" | "within-trial-restricted" | "cross-trial";
  /** Whether the two legs are independent samples, which the formula's standard error assumes. */
  independentLegs: boolean;
};

type Edge = { id: string; a: string; b: string; endpoint: string; cancer: string; phase: string };
type ArmReader = (binding: ResultBinding) => [string, string] | undefined;

/** Hold all non-arm filters fixed across the audit and the back-test. */
function comparisonEdges(g: ArgumentGraph, read: ArmReader): Edge[] {
  const edges: Edge[] = [];
  for (const [id, inference] of citedResults(g)) {
    const r = ratioOf(g, id), b = g.bindings.get(id);
    if (!b || !legOf(g, id) || inference !== "randomized-comparison" || r!.perUnit || r!.subgroup || r!.effectTime || r!.hazards === "non-proportional") continue;
    const cancers = situationCancers(b.population);
    const pair = read(b);
    if (!pair || cancers.length !== 1) continue;
    // Union branches and phase alternatives are unordered. Keep an unspecified
    // branch distinct from every stated phase, including a broad multi-phase set.
    const phase = JSON.stringify([...new Set(situationBranches(b.population).flatMap<string>(branch => branch.phase ?? [""]))].sort());
    edges.push({ id, a: pair[0], b: pair[1], endpoint: b.endpoint, cancer: cancers[0], phase });
  }
  return edges;
}

/** A vs B, A vs C, B vs C. Match the entire arm at all three vertices. */
export function findTriangles(g: ArgumentGraph): Triangle[] {
  return triangles(g, comparisonEdges(g, comparisonArms));
}

// A quality-of-life family may contain several instruments and subscales in
// the same report. An emotional-function contrast cannot close a global-health loop.
function sameOutcome(g: ArgumentGraph, t: Triangle) {
  return t.endpoint !== "quality-of-life" ||
    new Set([t.direct, t.left, t.right].map(id => ratioOf(g, id)?.endpoint)).size === 1;
}

function triangles(g: ArgumentGraph, edges: Edge[], checkOutcome = true): Triangle[] {
  const key = (e: Edge, a: string, b: string) => JSON.stringify([e.endpoint, e.cancer, e.phase, a, b]);
  const by = new Map<string, Edge[]>();
  for (const e of edges) by.set(key(e, e.a, e.b), [...(by.get(key(e, e.a, e.b)) ?? []), e]);
  const out: Triangle[] = [];
  for (const d of edges) for (const l of edges) {
    if (l.id === d.id || l.endpoint !== d.endpoint || l.cancer !== d.cancer || l.phase !== d.phase || l.a !== d.a || l.b === d.b) continue;
    for (const r of by.get(key(d, d.b, l.b)) ?? []) {
      const pmid = (id: string) => g.results.get(id)?.pmid;
      const one = pmid(d.id) === pmid(l.id) && pmid(d.id) === pmid(r.id);
      const apart = !g.sameProvenance(d.id, l.id) && !g.sameProvenance(d.id, r.id);
      if (!one && !apart) continue;   // shares people with a leg and is not the same report: neither a clean check nor a clean fixture
      // Keep restricted analyses visible, but distinguish them from the whole-randomised-population check.
      const restricted = [d, l, r].some(e => {
        const analysis = ratioOf(g, e.id)?.analysisSet;
        return analysis && analysis !== "intention-to-treat";
      });
      const t: Triangle = {
        endpoint: d.endpoint, cancer: d.cancer, a: d.a, b: d.b, c: l.b, direct: d.id, left: l.id, right: r.id,
        setting: !one ? "cross-trial" : restricted ? "within-trial-restricted" : "within-trial",
        independentLegs: !g.sameProvenance(l.id, r.id),
      };
      if (!checkOutcome || sameOutcome(g, t)) out.push(t);
    }
  }
  return out.sort((x, y) => `${x.setting}${x.direct}${x.left}${x.right}`.localeCompare(`${y.setting}${y.direct}${y.left}${y.right}`));
}

/**
 * The proposal's unsafe key scan and the pre-v3 back-test are different baselines.
 * Count result pairs once, and count a loop only when a direct contrast closes it.
 * "Unsupported" means a shared control cannot be established from the bindings.
 */
export function anchorAudit(g: ArgumentGraph) {
  const naive = comparisonEdges(g, b => {
    const a = arms(b.intervention), c = arms(b.comparator);
    return a && a !== c ? [a, c] : undefined;
  });
  const before = triangles(g, naive.filter(e => e.b), false);
  // Independent of comparisonArms: detect any join through an undocumented empty
  // control even if a future matcher accidentally starts accepting them again.
  function unspecified(id: string) {
    const b = g.bindings.get(id)!;
    return !b.comparator.length && b.background === undefined;
  }
  function count(edges: Edge[]) {
    let pairs = 0, unsupportedPairs = 0;
    const groups = new Map<string, Edge[]>();
    for (const e of edges) {
      const key = JSON.stringify([e.endpoint, e.cancer, e.phase, e.b]);
      const group = groups.get(key) ?? [];
      for (const other of group) {
        if (e.a === other.a) continue;
        pairs++;
        if (unspecified(e.id) || unspecified(other.id)) unsupportedPairs++;
      }
      group.push(e);
      groups.set(key, group);
    }
    const loops = triangles(g, edges, false);
    const unsupportedLoops = loops.filter(t => unspecified(t.left) || unspecified(t.right)).length;
    return { legs: edges.length, pairs, unsupportedPairs, loops: loops.length, unsupportedLoops };
  }
  const current = findTriangles(g);
  const eligible = before.filter(t => sameOutcome(g, t));
  const lost = eligible.filter(t => !current.some(u => u.direct === t.direct && u.left === t.left && u.right === t.right));
  return {
    naive: count(naive), previousBacktest: before.length, current: count(comparisonEdges(g, comparisonArms)),
    outcomeMismatches: before.length - eligible.length, retained: current.length, lost,
  };
}

export type BacktestRow = Triangle & {
  indirect: Indirect;
  directEstimate: number;
  directLogSE?: number;
  /** Does the indirect 95% interval contain the direct estimate? */
  covers?: boolean;
  /** The formula's standard error over the direct contrast's own: above 1 where the legs share a control arm. */
  seRatio?: number;
};

/** The indirect estimate for each triangle, beside the direct one. */
export function backtest(g: ArgumentGraph, triangles: Triangle[] = findTriangles(g)): BacktestRow[] {
  return triangles.map(t => {
    const ind = indirect(legOf(g, t.left)!, legOf(g, t.right)!);
    const d = legOf(g, t.direct)!;
    const se = logStandardError(d);
    return {
      ...t, indirect: ind, directEstimate: d.estimate, ...(se.ok ? { directLogSE: se.printed } : {}),
      ...(ind.ok ? { covers: ind.lower <= d.estimate && d.estimate <= ind.upper } : {}),
      ...(ind.ok && se.ok ? { seRatio: ind.printed.logSE / se.printed } : {}),
    };
  });
}

/**
 * Triangles whose anchor a person has checked against the reports: the three results are one trial's three arms on one
 * endpoint at one data cut. Everything else in the report is a mechanical match.
 */
export const CONFIRMED_TRIANGLES: readonly { direct: string; left: string; right: string; note: string }[] = [
  {
    direct: "checkmate-067-pfs-hr-nivo-ipi-vs-nivo-2015", left: "checkmate-067-pfs-hr-nivo-ipi-vs-ipi-2015", right: "checkmate-067-pfs-hr-nivo-vs-ipi-2015",
    note: "CheckMate 067, progression-free survival, 2015 report: nivolumab plus ipilimumab, nivolumab, and ipilimumab. Both legs share the ipilimumab arm.",
  },
];

/**
 * The comparisons docs/proposals/10x-composition-algebra.md names. The anchors were named by hand there; nothing here
 * checks them. `caveat` is what the proposal says stands between the number and a conversion.
 */
export const CANDIDATES: readonly { label: string; anchor: string; left: string; right: string; caveat: string }[] = [
  { label: "Nivolumab plus relatlimab against nivolumab plus ipilimumab, overall survival", anchor: "nivolumab", left: "relativity-047-os-hr-5y", right: "checkmate-067-os-hr-nivo-ipi-vs-nivo-10y", caveat: "Five years of follow-up against ten. Both overall-survival analyses are descriptive." },
  { label: "Nivolumab plus cabozantinib against nivolumab plus ipilimumab, overall survival, IMDC intermediate or poor risk", anchor: "sunitinib", left: "cm9er-os-hr-ip-2024", right: "cm214-os-hr-ip-2026", caveat: "44 months of follow-up against 9.3 years. CheckMate 214 excluded brain metastases. IMDC risk score was a stratification factor in both trials; in CheckMate 9ER the combined group is a prespecified subgroup analysed with an unstratified Cox model." },
  { label: "Lenvatinib plus pembrolizumab against nivolumab plus ipilimumab, overall survival, IMDC intermediate or poor risk", anchor: "sunitinib", left: "clear-os-hr-ip-2024", right: "cm214-os-hr-ip-2026", caveat: "IMDC risk was a subgroup in CLEAR and not a stratification factor. Crossover differed between the trials." },
  { label: "Abemaciclib against ribociclib, invasive disease-free survival, node-positive", anchor: "endocrine therapy alone", left: "monarche-idfs-hr-itt-2026", right: "p46-nat-nodes", caveat: "Neither result names its comparator in the graph. The endocrine backbones differ. NATALEE's node-positive result is a subgroup." },
  { label: "Dabrafenib plus trametinib against pembrolizumab, recurrence-free survival", anchor: "placebo", left: "combi-ad-rfs-hr-final", right: "keynote-054-rfs-hr-7y-2024", caveat: "COMBI-AD enrolled BRAF V600-mutant disease only; KEYNOTE-054 enrolled any, so this whole-trial leg mixes BRAF types. The next row uses the matching subgroup." },
  { label: "Dabrafenib plus trametinib against pembrolizumab, recurrence-free survival, BRAF V600E/K-mutant leg for KEYNOTE-054", anchor: "placebo", left: "combi-ad-rfs-hr-final", right: "32946353-braf-mutant-hr", caveat: "KEYNOTE-054's leg is a subgroup at three years of follow-up, printed with a 99% interval, against COMBI-AD's final analysis. BRAF status was not a stratification factor in KEYNOTE-054 and its report does not say the subgroup analysis was prespecified." },
];

const f2 = (n: number) => n.toFixed(2);
const span = (x: { lower: number; upper: number }) => `${f2(x.lower)} to ${f2(x.upper)}`;
const VERDICT: Record<Verdict, string> = { "favours-left": "favours the first", "favours-right": "favours the second", "not-distinguished": "not distinguished" };

/** The report, as Markdown. The same graph gives the same bytes. */
export function report(g: ArgumentGraph): string {
  return measureBacktest(g).text;
}

export function measureBacktest(g: ArgumentGraph) {
  const census = intervalCensus(g);
  const rows = backtest(g);
  const confirmed = (r: BacktestRow) => CONFIRMED_TRIANGLES.some(c => c.direct === r.direct && c.left === r.left && r.right === c.right);
  const usable = rows.filter(r => r.indirect.ok);
  const within = usable.filter(r => r.setting === "within-trial"), cross = usable.filter(r => r.setting === "cross-trial");
  const restricted = usable.filter(r => r.setting === "within-trial-restricted");
  const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN; };
  const lines: string[] = [];
  const p = (...xs: string[]) => lines.push(...xs);
  const refused = census.cited - census.rebuilt;
  const levels = Object.entries(census.levels).sort((a, b) => Number(a[0]) - Number(b[0]));
  const other = levels.reduce((n, [, k]) => n + k, 0), below = levels.reduce((n, [l, k]) => n + (Number(l) < 95 ? k : 0), 0);
  const named = armCensus(g);
  p("# Indirect comparison back-test", "",
    "Written by `scripts/reasoning/indirect-backtest.ts --write`. Do not edit by hand. It is the evidence for Phase 2 of",
    "`docs/proposals/10x-composition-algebra.md`: the arithmetic of an anchored indirect comparison, run against what",
    "the graph already holds. Nothing here is on a page and nothing here ranks one treatment over another.", "",
    "## 1. Can a standard error be rebuilt from a printed interval?", "",
    `The graph cites ${census.cited.toLocaleString("en-GB")} hazard ratios with a two-sided confidence interval. A standard error on the log scale is`,
    `rebuilt from ${census.rebuilt.toLocaleString("en-GB")} of them and refused for ${refused}.`, "",
    "| Refused because | Intervals |", "| --- | --- |",
    `| The interval states no confidence level (\`ci-level-missing\`). 95% is never assumed | ${census.refused["ci-level-missing"]} |`,
    `| The estimate is not the geometric centre of its bounds at the printed precision (\`ci-log-asymmetry\`) | ${census.refused["ci-log-asymmetry"]} |`,
    `| The three numbers are not an estimate inside a positive interval (\`invalid-log-estimate\`) | ${census.refused["invalid-log-estimate"]} |`, "",
    `${other} intervals are printed at a level other than 95%, from ${levels[0][0]}% to ${levels[levels.length - 1][0]}%: ${below} below it and ${other - below} above.`,
    `The commonest are ${[...levels].sort((a, b) => b[1] - a[1] || Number(a[0]) - Number(b[0])).slice(0, 4).map(([l, n]) => `${l}% (${n})`).join(", ")}. Each is converted at its own level. Read as 95%, a 99.9%`,
    "interval gives a standard error 1.68 times too large.", "",
    "The log-symmetry refusals rise with the precision of the print, which is what a real effect looks like: the finer",
    "the print, the less rounding can hide an interval that was not built as estimate times or divided by one factor.", "",
    "| Decimal places stored | Intervals | Refused as not log-symmetric |", "| --- | --- | --- |",
    ...Object.entries(census.byDecimals).sort((a, b) => Number(a[0]) - Number(b[0])).map(([d, c]) => `| ${d} | ${c.intervals} | ${c.asymmetric} |`), "",
    "More than four stored decimal places is a number that was computed and not transcribed, and belongs in an extraction review.", "");

  p("## 2. Triangles: a direct contrast beside the indirect one", "",
    "A triangle requires three cited randomised hazard ratios with the same endpoint, cancer and recorded treatment phases.",
    "Each contrast names both arms (A against B, A against C and B against C). The indirect estimate of A against B is the second divided by",
    `the third. The graph holds ${rows.length} by this mechanical match, ${usable.length} with a standard error for both legs.`, "",
    `- **Within one trial** (${within.length}). The legs share the control arm, so the formula's standard error is too wide. The point`,
    "  estimate should agree with the direct one, which tests the algebra and the orientation of each ratio.",
    `- **Within one trial, restricted analysis set** (${restricted.length}). Shown separately from whole-population checks.`,
    `- **Across trials** (${cross.length}). The direct contrast comes from a different trial than the legs. This is the test of`,
    "  whether trials can be compared through a shared control at all.", "");
  const table = (set: BacktestRow[]) => {
    p("| Direct contrast | Direct | Indirect (95% interval) | Direct inside? | Standard error, indirect over direct | Anchor checked |", "| --- | --- | --- | --- | --- | --- |");
    for (const r of set) {
      if (!r.indirect.ok) continue;
      p(`| \`${r.direct}\` (${r.a} against ${r.b}, through ${r.c}; legs \`${r.left}\`, \`${r.right}\`) | ${f2(r.directEstimate)} | ${f2(r.indirect.estimate)} (${span(r.indirect)}) | ${r.covers ? "yes" : "**no**"} | ${r.seRatio !== undefined ? f2(r.seRatio) : "not rebuilt"} | ${confirmed(r) ? "by hand" : "no"} |`);
    }
    p("");
  };
  if (within.length) {
    p("### Within one trial", "");
    table(within);
    const ratios = within.flatMap(r => (r.seRatio !== undefined ? [r.seRatio] : []));
    p(`The direct estimate lies inside the indirect interval in ${within.filter(r => r.covers).length} of ${within.length}, and the two point estimates differ by at most`,
      `${f2(Math.max(...within.map(r => (r.indirect.ok ? Math.abs(r.indirect.estimate - r.directEstimate) : 0))))}. The ratio of standard errors runs from ${f2(Math.min(...ratios))} to ${f2(Math.max(...ratios))} (median ${f2(median(ratios))}): treating two legs that`,
      "share a control arm as independent overstates the uncertainty by that factor. This is why the proposal refuses",
      "a shared control (`shared-control-double-count`) and cites the within-trial contrast.", "");
  }
  if (restricted.length) {
    p("### Within one trial, restricted analysis set", "",
      "At least one contrast specifies an analysis set other than intention to treat. The legs share a control arm.", "");
    table(restricted);
  }
  if (cross.length) {
    p("### Across trials", "");
    table(cross);
    p(`The direct estimate lies inside the indirect interval in ${cross.filter(r => r.covers).length} of ${cross.length}. None of these anchors has been checked by hand: same`,
      "drug names on one endpoint in one cancer is not the same line of therapy, dose or population. A miss here is a",
      "finding about the trials or about the match, and each needs reading before it counts for or against the method.", "");
  } else {
    p("### Across trials", "",
      "None. The graph holds no direct randomised contrast whose two arms were each also compared, in other trials, with a",
      "common third arm with every arm named and matching treatment phases. The cross-trial case cannot yet be",
      "back-tested on this graph.", "",
      `Part of the reason is how results are bound. Of ${named.randomised.toLocaleString("en-GB")} cited whole-population randomised hazard ratios with an interval,`,
      `${named.comparatorEmpty.toLocaleString("en-GB")} name no comparator and ${named.bothArmsNamed.toLocaleString("en-GB")} name both arms. An empty comparator can be a placebo, an observation arm or a`,
      "backbone both arms received, and nothing here may treat two of them as the same control.", "");
  }
  const lost = rows.filter(r => !r.indirect.ok);
  if (lost.length) {
    p("### Triangles with a leg whose standard error is refused", "", "| Direct contrast | Leg | Refused because |", "| --- | --- | --- |",
      ...lost.map(r => (r.indirect.ok ? "" : `| \`${r.direct}\` | \`${r.indirect.leg}\` | \`${r.indirect.issue}\` |`)), "");
  }

  p("## 3. The comparisons the proposal names", "",
    "Computed from the two results named, with each standard error at its own stated level. The anchor of each was named",
    "by hand in the proposal and is not checked here. None of these is a conversion: each caveat is a reason it may be",
    "refused or capped in Phase 2.", "",
    "| Comparison (anchor) | Legs | Indirect hazard ratio (95% interval) | From the bounds as printed | Reads as | What stands in the way |", "| --- | --- | --- | --- | --- | --- |");
  for (const c of CANDIDATES) {
    const l = legOf(g, c.left), r = legOf(g, c.right);
    const ind = l && r ? indirect(l, r) : undefined;
    const cell = !l || !r ? `not a hazard ratio with an interval: \`${!l ? c.left : c.right}\`` : ind!.ok ? `${f2(ind!.estimate)} (${span(ind!)})` : `refused: \`${ind!.issue}\` on \`${ind!.leg}\``;
    p(`| ${c.label} (${c.anchor}) | \`${c.left}\`, \`${c.right}\` | ${cell} | ${ind?.ok ? `${ind.printed.lower.toFixed(3)} to ${ind.printed.upper.toFixed(3)}` : ""} | ${ind?.ok ? VERDICT[ind.verdict] : ""} | ${c.caveat} |`);
  }
  p("", "\"Not distinguished\" means the interval contains 1. It does not mean the two treatments are equivalent.", "");
  return { text: lines.join("\n"), census, rows, within: within.length, restricted: restricted.length, cross: cross.length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--anchor-audit")) {
    const audit = anchorAudit(argumentGraph());
    console.log(JSON.stringify(audit));
    if (audit.lost.length || audit.current.unsupportedLoops || audit.current.unsupportedPairs) process.exitCode = 1;
  } else {
    const result = measureBacktest(argumentGraph());
    recordEval(result);
    const { text } = result;
    if (process.argv.includes("--write")) {
      const out = resolve(fileURLToPath(import.meta.url), "../../../docs/proposals/indirect-backtest.md");
      writeFileSync(out, text);
      console.log(`wrote ${out}`);
    } else console.log(text);
  }
}
