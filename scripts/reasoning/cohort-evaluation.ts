/** Compare independent inventories, then score a sealed submission against adjudicated rows.
 * npx tsx scripts/reasoning/cohort-evaluation.ts --preflight reports.json
 * npx tsx scripts/reasoning/cohort-evaluation.ts --bounds reference.json submission.json
 * npx tsx scripts/reasoning/cohort-evaluation.ts reader-a.json reader-b.json [adjudication.json submission.json]
 */
import { recordEval } from "../evals/capture";
import { readFileSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import protocol from "../../docs/ingestion/cohort-pilot.json";
import holdout from "../../docs/ingestion/cohort-holdout.json";

const text = z.string().trim().min(1);
const row = z.strictObject({
  kind: z.enum(["estimate", "test"]), location: text, analysis: text, endpoint: text, measure: text,
  contrast: text.nullable(), level: text.nullable(), time: text.nullable(), model: text.nullable(),
  value: text, interval: text.nullable(), denominator: text.nullable(),
});
const reports = z.array(z.strictObject({ pmid: text, inspected: z.array(text), gaps: z.array(text), rows: z.array(row) }));
const reference = z.strictObject({
  reviewer: text, decisions: z.array(z.strictObject({ pmid: text, reason: text, rows: z.array(row) })),
});
const count = z.number().int().nonnegative();
const adjudication = reference.extend({
  safety: z.strictObject({
    reviewedRows: count, unresolvedRows: count,
    intersections: count, reversals: count, falseReplications: count,
  }),
});
const cost = z.number().nonnegative();
const submission = z.strictObject({ reports, tokens: cost.int().nullable(), seconds: cost.nullable(), reviewMinutes: cost.nullable(), baseline: reports });
type Row = z.infer<typeof row>;
// Canonicalize only spelling of a complete table coordinate. Narrative, model and
// population differences remain visible even when the printed numbers agree.
const coordinate = (s: string) => /^t\d+\s*r\d+(?:\s*c\d+)?$/i.test(s) ? s.toUpperCase().replace(/\s/g, "") : s;
const key = (r: Row) => JSON.stringify({ ...r, location: coordinate(r.location) });
function differences(a: Row[], b: Row[]) {
  const byKey = new Map<string, number[]>();
  b.forEach((r, i) => {
    const k = key(r);
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k)!.push(i);
  });
  const used = new Set<number>();
  const onlyA = a.filter(r => {
    const i = byKey.get(key(r))?.pop();
    if (i === undefined) return true;
    used.add(i);
    return false;
  });
  return { onlyA, onlyB: b.filter((_, i) => !used.has(i)), matched: used.size };
}

// A locator helps a reviewer find the corresponding cell. It never earns score credit.
function reviewPairs(delta: ReturnType<typeof differences>) {
  const anchor = (r: Row) => JSON.stringify([r.kind, coordinate(r.location), r.value]);
  const positions = new Map<string, number[]>();
  delta.onlyB.forEach((r,i) => {
    const k = anchor(r);
    if (!positions.has(k)) positions.set(k, []);
    positions.get(k)!.push(i);
  });
  return delta.onlyA.flatMap((r, i) => {
    const candidates = positions.get(anchor(r));
    return candidates ? [{ a: i, candidates }] : [];
  });
}

function frozenGroups() {
  const ids = new Set(holdout.map(r => r.pmid));
  if (ids.size !== protocol.holdoutSize || new Set(holdout.map(r => r.study)).size !== ids.size ||
      protocol.development.some(id => ids.has(id))) throw Error("Invalid frozen selection");
  function group<T extends { pmid: string }>(rs: T[]) {
    const byId = new Map(rs.map(r => [r.pmid, r]));
    if (byId.size !== rs.length || rs.some(r => !ids.has(r.pmid))) throw Error("Duplicate or out-of-sample report");
    return byId;
  }
  return group;
}

// These warnings locate candidates for source review. A coefficient and its
// interaction p-value can share context but cannot both occupy the value field.
export function embeddedMeasures(model: string | null) {
  if (!model) return [];
  const measures: string[] = [];
  const terms: [string,RegExp][] = [
    ["coefficient", /(?:^|[^\p{L}])(?:β|beta|coefficient)\s*[:=]?\s*[+−-]?(?:\d|\.\d)/iu],
    ["effect-size", /\b(?:ES|effect size|Cohen(?:'s|’s)? f(?:²|2))\s*[:=]?\s*[+−-]?(?:\d|\.\d)/iu],
    ["interaction-test", /\binteraction\s+p(?:[ -]?value)?\s*(?:[=:<>≤≥]\s*)?(?:\d|\.\d)/iu],
  ];
  for (const [name, pattern] of terms) if (pattern.test(model)) measures.push(name);
  return measures;
}

function embeddedRows(rows: Row[]) {
  return rows.flatMap((r, index) => {
    const embedded = embeddedMeasures(r.model);
    return embedded.length ? [{ index, location: r.location, embedded }] : [];
  });
}

// Inspect the candidate alone. A pair of group counts can be useful context
// without establishing who entered the fitted interaction model.
export function interactionWarnings(r: Pick<Row, "kind" | "measure" | "denominator" | "level" | "value">) {
  const warnings: string[] = [];
  if (r.kind !== "test") return warnings;
  if (/(?:^|[^\p{L}])(?:β|beta|coefficient)(?!\p{L})/iu.test(r.measure))
    warnings.push("coefficient-as-test");
  if (/^\d[\d,]*\s+(?:and|vs\.?)\s+\d[\d,]*$/i.test(r.denominator ?? ""))
    warnings.push("unlabelled-group-counts");
  if (/\b(?:collective bound|in all cases|all p[- ]?values?)\b/i.test([r.level, r.value].join(" ")))
    warnings.push("shared-bound");
  return warnings;
}

/** Blinded workers can check their own candidate rows without a reference file. */
export function preflightReports(input: unknown) {
  return reports.parse(input).flatMap(({ pmid, rows }) => {
    const flags = rows.flatMap((r, index) => {
      const embedded = embeddedMeasures(r.model), warnings = interactionWarnings(r);
      return embedded.length || warnings.length
        ? [{ index, location: r.location, embedded, ...(warnings.length ? { warnings } : {}) }] : [];
    });
    return flags.length ? [{ pmid, flags }] : [];
  });
}

/** An upper bound can disprove feasibility before safety review. It can never establish acceptance. */
export function pilotBounds(gold: unknown, extraction: unknown) {
  const group = frozenGroups();
  const decisions = group(reference.parse(gold).decisions);
  const submitted = group(submission.parse(extraction).reports);
  const papers = holdout.map(({ pmid }) => {
    const expected = decisions.get(pmid)?.rows, actual = submitted.get(pmid)?.rows;
    if (!expected || !actual) throw Error("Incomplete report " + pmid);
    if (new Set(expected.map(key)).size !== expected.length) throw Error("Repeated adjudicated row " + pmid);
    const counts = (kind: Row["kind"]) => {
      const eligible = expected.filter(r => r.kind === kind).length;
      const proposed = actual.filter(r => r.kind === kind).length;
      return { eligible, proposed, maximumMatches: Math.min(eligible, proposed) };
    };
    const estimates = counts("estimate"), tests = counts("test");
    return { pmid, estimates, tests, flags: embeddedRows(actual) };
  });
  const totals = papers.flatMap(p => [p.estimates,p.tests]);
  const eligible = totals.reduce((n,p) => n + p.eligible, 0);
  const proposed = totals.reduce((n,p) => n + p.proposed, 0);
  const maximumMatches = totals.reduce((n,p) => n + p.maximumMatches, 0);
  const required = Math.ceil(eligible * protocol.minimumRecall);
  return { eligible, proposed, maximumMatches, required, minimumShortfall: Math.max(0, required - maximumMatches),
    recallCeiling: eligible ? maximumMatches / eligible : null, papers };
}

export function evaluate(first: unknown, second: unknown, review?: unknown, extraction?: unknown) {
  const group = frozenGroups();
  const a = group(reports.parse(first)), b = group(reports.parse(second));
  const judged = review ? adjudication.parse(review) : undefined;
  const decisions = group(judged?.decisions ?? []);
  const submitted = extraction ? submission.parse(extraction) : undefined;
  const current = group(submitted?.reports ?? []), baseline = group(submitted?.baseline ?? []);
  const unresolved: string[] = [];
  let eligible = 0, proposed = 0, correct = 0, original = 0, tests = 0, testsFound = 0;
  const papers = holdout.map(({ pmid }) => {
    const x = a.get(pmid), y = b.get(pmid), decision = decisions.get(pmid);
    const delta = differences(x?.rows ?? [], y?.rows ?? []);
    const gaps = [...new Set([...(x?.gaps ?? []), ...(y?.gaps ?? [])])];
    if (!x?.inspected.length || !y?.inspected.length || !decision || !current.has(pmid) || !baseline.has(pmid)) unresolved.push(pmid);
    if (!decision) return { pmid, gaps, delta, reviewPairs: reviewPairs(delta) };
    if (new Set(decision.rows.map(key)).size !== decision.rows.length) throw Error("Repeated adjudicated row " + pmid);
    const predictions = current.get(pmid)?.rows ?? [];
    const score = differences(decision.rows, predictions);
    eligible += decision.rows.length;
    proposed += predictions.length;
    correct += score.matched;
    original += differences(decision.rows, baseline.get(pmid)?.rows ?? []).matched;
    tests += decision.rows.filter(r => r.kind === "test").length;
    testsFound += decision.rows.filter(r => r.kind === "test").length - score.onlyA.filter(r => r.kind === "test").length;
    return { pmid, gaps, delta, score };
  });
  const recall = eligible ? correct / eligible : null;
  const precision = proposed ? correct / proposed : null;
  const added = correct - original;
  // A source conflict can leave the direction unknown even when the transcription
  // is accurate. Keep that distinct from a confirmed reversal and fail closed.
  const safetyComplete = !!judged && !!submitted && judged.safety.reviewedRows === proposed &&
    judged.safety.unresolvedRows === 0;
  const complete = !unresolved.length && !!judged && !!submitted && safetyComplete;
  return { complete, unresolved, safetyComplete, papers, accepted: complete && recall !== null && precision !== null &&
    recall >= protocol.minimumRecall && precision >= protocol.minimumPrecision &&
    [judged.safety.intersections, judged.safety.reversals, judged.safety.falseReplications]
      .every(n => n <= protocol.maximumSafetyErrors),
    metrics: complete ? { eligible, proposed, correct, recall, precision, testRecall: tests ? testsFound / tests : null,
      safety: judged.safety, added, perAdditionalRow: added > 0 ? {
        tokens: submitted.tokens == null ? null : submitted.tokens / added, seconds: submitted.seconds == null ? null : submitted.seconds / added, reviewMinutes: submitted.reviewMinutes == null ? null : submitted.reviewMinutes / added,
      } : null } : null };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "--preflight") {
    if (process.argv.length !== 4) throw Error("--preflight requires a single array of reports");
    const flags = preflightReports(JSON.parse(readFileSync(process.argv[3], "utf8")));
    recordEval(flags);
    console.log(JSON.stringify(flags, null, 2));
    process.exitCode = flags.length ? 1 : 0;
  } else {
    const bounds = process.argv[2] === "--bounds";
    const files = process.argv.slice(bounds ? 3 : 2);
    if (![2, 4].includes(files.length) || new Set(files.map(file => realpathSync(file))).size !== files.length)
      throw Error("Provide two separate reviewer files and optionally the adjudication and submission");
    const [a,b,review,submission] = files.map(file => JSON.parse(readFileSync(file, "utf8")));
    if (bounds && files.length !== 2) throw Error("--bounds requires reference.json and submission.json");
    const report = bounds ? pilotBounds(a, b) : evaluate(a, b, review, submission);
    recordEval(report);
    console.log(JSON.stringify(report, null, 2));
    if (submission && "accepted" in report && !report.accepted) process.exitCode = 1;
  }
}
