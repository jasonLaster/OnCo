/** Compare independent inventories, then score a sealed submission against adjudicated rows.
 * npx tsx scripts/reasoning/cohort-evaluation.ts reader-a.json reader-b.json [adjudication.json submission.json]
 */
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
const adjudication = z.strictObject({
  reviewer: text, decisions: z.array(z.strictObject({ pmid: text, reason: text, rows: z.array(row) })),
  safety: z.strictObject({ intersections: z.number().int().nonnegative(), reversals: z.number().int().nonnegative(), falseReplications: z.number().int().nonnegative() }),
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

export function evaluate(first: unknown, second: unknown, review?: unknown, extraction?: unknown) {
  const ids = new Set(holdout.map(r => r.pmid));
  if (ids.size !== protocol.holdoutSize || new Set(holdout.map(r => r.study)).size !== ids.size ||
      protocol.development.some(id => ids.has(id))) throw Error("Invalid frozen selection");
  function group<T extends { pmid: string }>(rs: T[]) {
    const byId = new Map(rs.map(r => [r.pmid, r]));
    if (byId.size !== rs.length || rs.some(r => !ids.has(r.pmid))) throw Error("Duplicate or out-of-sample report");
    return byId;
  }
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
  const complete = !unresolved.length && !!judged && !!submitted;
  return { complete, unresolved, papers, accepted: complete && recall !== null && precision !== null &&
    recall >= protocol.minimumRecall && precision >= protocol.minimumPrecision &&
    Object.values(judged.safety).every(n => n <= protocol.maximumSafetyErrors),
    metrics: complete ? { eligible, proposed, correct, recall, precision, testRecall: tests ? testsFound / tests : null,
      safety: judged.safety, added, perAdditionalRow: added > 0 ? {
        tokens: submitted.tokens == null ? null : submitted.tokens / added, seconds: submitted.seconds == null ? null : submitted.seconds / added, reviewMinutes: submitted.reviewMinutes == null ? null : submitted.reviewMinutes / added,
      } : null } : null };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = process.argv.slice(2);
  if (![2, 4].includes(files.length) || new Set(files.map(file => realpathSync(file))).size !== files.length)
    throw Error("Provide two separate reviewer files and optionally the adjudication and submission");
  const [a,b,review,submission] = files.map(file => JSON.parse(readFileSync(file, "utf8")));
  const report = evaluate(a, b, review, submission);
  console.log(JSON.stringify(report, null, 2));
  if (submission && !report.accepted) process.exitCode = 1;
}
