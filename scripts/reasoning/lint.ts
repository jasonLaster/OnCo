/**
 * What a claim still owes before the gates pass, claim by claim: numbers with no source, gaps and doubts without a
 * note, notes for gaps that are not there. The gates say that something fails; this says what to write.
 *
 *   npx tsx scripts/reasoning/lint.ts [claim-id-prefix]
 */
import { argumentGraph } from "@/data/reasoning";
import { allowedNumbers, statementNumbers } from "@/lib/reasoning/argument";

const DOUBT_NOTE_KEYS = new Set(["imprecise", "subgroup", "post-randomization", "analysis", "immature", "confounded", "superseded"]);
const prefix = process.argv[2] ?? "";
const g = argumentGraph();
let owed = 0;
for (const c of g.claims.values()) {
  if (!c.id.startsWith(prefix)) continue;
  const out: string[] = [];
  const ok = allowedNumbers(g, c);
  for (const n of statementNumbers(c.statement)) if (![String(n), n.toFixed(1), n.toFixed(2)].some(f => ok.has(f))) out.push(`number ${n} has no source`);
  for (const l of c.evidence) {
    const gaps = g.lineGaps(c, l);
    for (const gap of gaps) if (l.applicability[gap.key] === undefined) out.push(`${l.result}: note ${gap.key} (${gap.detail})`);
    const live = new Set(gaps.map(x => x.key));
    for (const k of Object.keys(l.applicability)) if (!live.has(k) && !DOUBT_NOTE_KEYS.has(k)) out.push(`${l.result}: stale note ${k}`);
  }
  for (const d of g.doubts(c)) {
    if (d.status !== "open" || d.key.split("/").at(-1)!.startsWith("gap-")) continue;
    const line = c.evidence.find(l => l.result === d.on.result);
    out.push(`${line?.inference.startsWith("randomized") ? "MUST" : "may"} note ${d.key.split("/").slice(1).join("/")}: ${d.statement}`);
  }
  if (out.length) {
    owed += out.filter(x => !x.startsWith("may")).length;
    console.log(`\n${c.id}`);
    for (const x of out) console.log(`  ${x}`);
  }
}
console.log(`\n${owed} owed`);
