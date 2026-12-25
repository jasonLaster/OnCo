/**
 * Build prebuilt V8 binary snapshots for parsed entities (`graph()`) and the parsed reasoning layer (Plan B3.2).
 * Always parses from raw JSON and runs full Zod validation (`ONCO_CORPUS_SNAPSHOT=0`) before writing.
 * Refuses to run while ONCO_POOL_OVERLAY or ONCO_CONTENT_SOURCE=git is set, even when the snapshots already exist.
 *
 * Run: npm run convex:snapshot [-- --force]
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { assertSnapshotSourceIsPinned } from "../src/lib/corpus-snapshot";

export async function buildCorpusSnapshots(options: { force?: boolean; quiet?: boolean } = {}): Promise<{
  skipped: boolean;
  entitiesBytes?: number;
  reasoningBytes?: number;
  elapsedMs: number;
}> {
  const t0 = performance.now();
  assertSnapshotSourceIsPinned();
  process.env.ONCO_CORPUS_SNAPSHOT = "0";

  const [{ convexRoot }, { readLock, convexEditionBase }, {
    parsedEntitiesSnapshotPath,
    reasoningSnapshotPath,
    writeParsedEntitiesSnapshot,
    writeReasoningSnapshot,
  }] = await Promise.all([
    import("../src/lib/convex-root"),
    import("../src/lib/convex-edition"),
    import("../src/lib/corpus-snapshot"),
  ]);

  const root = convexRoot();
  const lock = readLock(root);
  const dir = join(root, ".convex-edition", lock.manifestSha256);
  const entitiesPath = parsedEntitiesSnapshotPath(root, dir, lock);
  const reasoningPath = reasoningSnapshotPath(root, dir, lock);

  if (!options.force && existsSync(entitiesPath) && existsSync(reasoningPath)) {
    const elapsedMs = Math.round(performance.now() - t0);
    if (!options.quiet) console.log(`Snapshots up to date (${elapsedMs} ms)`);
    return { skipped: true, elapsedMs };
  }

  const edition = convexEditionBase();
  if (!edition) throw new Error("Convex edition is unavailable. Run: npm run convex:materialize");

  const [{ graph }, reasoning, { paperResultIdsV2 }] = await Promise.all([
    import("../src/lib/graph"),
    import("../src/data/reasoning/index"),
    import("../src/data/paper-result-ids-v2"),
  ]);

  const g = graph();
  const eRes = writeParsedEntitiesSnapshot(root, dir, lock, {
    parsedEntities: g.entities,
  });

  const idsV2 = paperResultIdsV2();
  const citableEntries = [...reasoning.citableResults().entries()];
  const rRes = writeReasoningSnapshot(root, dir, lock, {
    cohortProtocols: reasoning.cohortProtocols,
    selectedSlices: reasoning.namedSlices,
    argumentData: reasoning.argumentData,
    decisionModels: reasoning.decisionModels,
    paperResultIdsV2: idsV2,
    citableResults: citableEntries,
  });

  const elapsedMs = Math.round(performance.now() - t0);
  if (!options.quiet) {
    console.log(
      `Built V8 snapshots in ${elapsedMs} ms: entities=${(eRes.bytes / (1024 * 1024)).toFixed(1)} MB (${eRes.path}), ` +
        `reasoning=${(rRes.bytes / (1024 * 1024)).toFixed(1)} MB (${rRes.path})`,
    );
  }
  return { skipped: false, entitiesBytes: eRes.bytes, reasoningBytes: rRes.bytes, elapsedMs };
}

const isDirect = process.argv[1]?.endsWith("build-corpus-snapshot.ts");
if (isDirect) {
  const force = process.argv.includes("--force");
  buildCorpusSnapshots({ force }).catch((e) => {
    console.error(String(e instanceof Error ? e.message : e));
    process.exit(1);
  });
}
