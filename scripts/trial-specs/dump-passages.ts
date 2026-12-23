/**
 * Dump every emitted registry passage from export's dry path (no --apply) for independent audit.
 *
 * Usage:
 *   node_modules/.bin/tsx scripts/trial-specs/dump-passages.ts [--waves DIR] [--out FILE]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { passageSectionLine } from "../../packages/convex-explorer/src/evidence/passageSection";
import { collectWaves, discoverWaveDirs, type PassageTopic, type TrialSpecPayload } from "./export";

function parseArgs(argv: string[]) {
  let wavesRoot = join(homedir(), "onco-evals", "trial-specs", "waves");
  let outPath = join(homedir(), "onco-evals", "trial-specs", "passages", "all.json");
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--waves") wavesRoot = resolve(argv[++i] ?? "");
    else if (a === "--out") outPath = resolve(argv[++i] ?? "");
    else throw new Error(`Unknown argument: ${a}`);
  }
  return { wavesRoot, outPath };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * (sorted.length - 1)));
  return sorted[idx];
}

function main() {
  const { wavesRoot, outPath } = parseArgs(process.argv.slice(2));
  const waveDirs = discoverWaveDirs(wavesRoot);
  if (waveDirs.length === 0) throw new Error(`No wave directories found under ${wavesRoot}`);

  const { rows, passageTraces, report } = collectWaves(waveDirs, { auditRoots: [wavesRoot] });

  const topics: PassageTopic[] = ["schedule", "cns", "surgery", "testing"];
  const byTopic = Object.fromEntries(
    topics.map(t => [
      t,
      {
        pointers: 0,
        emitted: 0,
        deduped: 0,
        omitted: 0,
        omittedByReason: {} as Record<string, number>,
        trialsTouched: new Set<string>(),
      },
    ]),
  );

  const emittedEntries: {
    trialId: string;
    wave: string;
    topic: PassageTopic;
    heading: string;
    sectionLine: string | null;
    leadIns: string[];
    text: string;
    sourceLabel: string;
    sourceUrl: string;
    checkedOn: string;
    pointerPath: string;
    pointerQuote: string;
    pointerValue: unknown;
  }[] = [];

  const omittedEntries: {
    trialId: string;
    wave: string;
    topic: PassageTopic;
    omitReason: string;
    pointerPath: string;
    pointerQuote: string;
    pointerValue: unknown;
  }[] = [];

  const allTrialsTouched = new Set<string>();

  for (const tr of passageTraces) {
    const st = byTopic[tr.topic];
    st.pointers++;
    if (tr.status === "emitted" && tr.passage) {
      st.emitted++;
      st.trialsTouched.add(tr.trialId);
      allTrialsTouched.add(tr.trialId);
      emittedEntries.push({
        trialId: tr.trialId,
        wave: tr.wave,
        topic: tr.topic,
        heading: tr.passage.heading,
        sectionLine: passageSectionLine(tr.passage.section),
        leadIns: tr.passage.leadIns,
        text: tr.passage.text,
        sourceLabel: tr.passage.sourceLabel,
        sourceUrl: tr.passage.sourceUrl,
        checkedOn: tr.passage.checkedOn,
        pointerPath: tr.pointerPath,
        pointerQuote: tr.pointerQuote,
        pointerValue: tr.pointerValue,
      });
    } else if (tr.status === "deduped") {
      st.deduped++;
    } else {
      st.omitted++;
      const reason = tr.omitReason ?? "unknown";
      st.omittedByReason[reason] = (st.omittedByReason[reason] ?? 0) + 1;
      omittedEntries.push({
        trialId: tr.trialId,
        wave: tr.wave,
        topic: tr.topic,
        omitReason: reason,
        pointerPath: tr.pointerPath,
        pointerQuote: tr.pointerQuote,
        pointerValue: tr.pointerValue,
      });
    }
  }

  // Compute added payload bytes across all releasable rows
  let totalPayloadBytesWithPassages = 0;
  let totalPayloadBytesWithoutPassages = 0;
  for (const r of rows) {
    totalPayloadBytesWithPassages += Buffer.byteLength(r.payloadJson, "utf8");
    const parsed = JSON.parse(r.payloadJson) as Partial<TrialSpecPayload>;
    delete parsed.passages;
    totalPayloadBytesWithoutPassages += Buffer.byteLength(JSON.stringify(parsed), "utf8");
  }
  const addedPayloadBytes = totalPayloadBytesWithPassages - totalPayloadBytesWithoutPassages;

  const lengths = emittedEntries.map(e => e.text.length).sort((a, b) => a - b);
  const lengthDistribution = {
    count: lengths.length,
    min: lengths[0] ?? 0,
    p25: percentile(lengths, 25),
    median: percentile(lengths, 50),
    p75: percentile(lengths, 75),
    p90: percentile(lengths, 90),
    p95: percentile(lengths, 95),
    max: lengths[lengths.length - 1] ?? 0,
    mean: lengths.length ? Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length) : 0,
  };

  const summary = {
    wavesRoot,
    releasableSpecs: report.totals.releasableSpecs,
    trialsTouchedTotal: allTrialsTouched.size,
    byTopic: Object.fromEntries(
      topics.map(t => [
        t,
        {
          pointers: byTopic[t].pointers,
          emitted: byTopic[t].emitted,
          deduped: byTopic[t].deduped,
          omitted: byTopic[t].omitted,
          omittedByReason: byTopic[t].omittedByReason,
          trialsTouched: byTopic[t].trialsTouched.size,
        },
      ]),
    ),
    lengthDistribution,
    payloadBytes: {
      withoutPassages: totalPayloadBytesWithoutPassages,
      withPassages: totalPayloadBytesWithPassages,
      addedPayloadBytes,
    },
  };

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(
    outPath,
    JSON.stringify(
      {
        summary,
        passages: emittedEntries,
        omitted: omittedEntries,
      },
      null,
      2,
    ) + "\n",
  );

  console.log(JSON.stringify({ outPath, ...summary }, null, 2));
}

main();
