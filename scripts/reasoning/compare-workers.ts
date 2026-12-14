/** Compare blinded, adjudicated runs of a single task. Inputs contain counts only.
 * npx tsx scripts/reasoning/compare-workers.ts plan.json scores.json
 * The plan is frozen before dispatch. The score file names the SHA-256 of those exact plan bytes.
 * Does not dispatch work or change the production model.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import protocol from "../../docs/ingestion/cohort-pilot.json";

const id = z.string().regex(/^[a-z0-9._-]+$/i);
const hash = z.string().regex(/^[a-f0-9]{64}$/);
const setting = z.string().regex(/^[a-z0-9._-]+\/[a-z0-9._-]+$/i);
const count = z.number().int().nonnegative();
const plan = z.strictObject({
  job: id, briefHash: hash, control: setting, candidate: setting,
  families: z.array(z.strictObject({ family: id, packetHash: hash })).min(1),
});
const score = z.strictObject({
  family: id, packetHash: hash, briefHash: hash, referenceHash: hash, setting,
  eligible: count, submitted: count, matched: count, tests: count, matchedTests: count,
  safetyErrors: count, unresolved: count, reviewed: count, criticalMisses: count,
  uncached: count, read: count, output: count, reviewMinutes: z.number().nonnegative(),
  seconds: z.number().positive(),
});
const results = z.strictObject({ planHash: hash, scores: z.array(score) });
type Score = z.infer<typeof score>;

function metrics(rows: Score[]) {
  const sum = (field: keyof Score) => rows.reduce((n, r) => n + Number(r[field]), 0);
  const eligible = sum("eligible"), submitted = sum("submitted"), matched = sum("matched"), tests = sum("tests");
  const recall = eligible ? matched / eligible : null;
  const precision = submitted ? matched / submitted : null;
  const testRecall = tests ? sum("matchedTests") / tests : null;
  const safetyErrors = sum("safetyErrors"), criticalMisses = sum("criticalMisses");
  return { eligible, submitted, matched, recall, precision, testRecall, safetyErrors, criticalMisses,
    meetsFloors: recall !== null && recall >= protocol.minimumRecall &&
      precision !== null && precision >= protocol.minimumPrecision && safetyErrors <= protocol.maximumSafetyErrors,
    uncached: sum("uncached"), read: sum("read"), output: sum("output"),
    seconds: sum("seconds"), reviewMinutes: sum("reviewMinutes") };
}

export function compareWorkers(bytes: Buffer, input: unknown) {
  const p = plan.parse(JSON.parse(bytes.toString("utf8")));
  const { planHash, scores } = results.parse(input);
  if (planHash !== createHash("sha256").update(bytes).digest("hex")) throw Error("Plan hash mismatch");
  if (p.control === p.candidate || new Set(p.families.map(f => f.family)).size !== p.families.length ||
      new Set(p.families.map(f => f.packetHash)).size !== p.families.length) throw Error("Repeated setting, family or packet");
  if (scores.length !== p.families.length * 2) throw Error("Expected exactly two runs per family");
  const pairs = p.families.map(({ family, packetHash }) => {
    const [a, b] = [p.control, p.candidate].map(s => {
      const rows = scores.filter(r => r.family === family && r.setting === s);
      const r = rows[0];
      if (rows.length !== 1 || r.packetHash !== packetHash || r.briefHash !== p.briefHash) throw Error("Unpaired run " + family);
      if (r.reviewed !== r.submitted || r.unresolved || (!r.output && r.submitted > 0) || r.matched > Math.min(r.eligible, r.submitted) ||
          r.tests > r.eligible || r.matchedTests > Math.min(r.matched, r.tests) ||
          r.matched - r.matchedTests > r.eligible - r.tests) throw Error("Incomplete review or inconsistent counts " + family);
      return r;
    });
    if (a.referenceHash !== b.referenceHash || a.eligible !== b.eligible || a.tests !== b.tests)
      throw Error("Different reference " + family);
    return { a, b };
  });
  const control = metrics(pairs.map(x => x.a)), candidate = metrics(pairs.map(x => x.b));
  const regressions = pairs.filter(({ a, b }) => b.matchedTests < a.matchedTests ||
    b.criticalMisses > a.criticalMisses || b.safetyErrors > 0).map(x => x.a.family);
  const paired = pairs.map(({ a, b }) => ({ family: a.family, matchedDelta: b.matched - a.matched,
    testDelta: b.matchedTests - a.matchedTests, uncachedDelta: b.uncached - a.uncached, readDelta: b.read - a.read,
    outputDelta: b.output - a.output, reviewMinutesDelta: b.reviewMinutes - a.reviewMinutes, secondsDelta: b.seconds - a.seconds }));
  // This is a diagnostic comparison. A small or previously exposed panel never authorizes promotion.
  const zeroOutput = pairs.filter(({ b }) => !b.output).map(({ b }) => b.family);
  const reviewIncreased = candidate.reviewMinutes > control.reviewMinutes;
  const passes = pairs.length >= protocol.holdoutSize && candidate.meetsFloors && !candidate.criticalMisses &&
    !regressions.length && candidate.testRecall !== null && !zeroOutput.length && !reviewIncreased;
  return { job: p.job, planHash, passes, zeroOutput, reviewIncreased, control: { setting: p.control, ...control }, candidate: { setting: p.candidate, ...candidate },
    paired, regressions, enoughFamilies: pairs.length >= protocol.holdoutSize,
    sameModel: p.control.split("/")[0] === p.candidate.split("/")[0] };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = compareWorkers(readFileSync(process.argv[2]), JSON.parse(readFileSync(process.argv[3], "utf8")));
  console.log(JSON.stringify(result, null, 2));
  if (!result.passes) process.exitCode = 1;
}
