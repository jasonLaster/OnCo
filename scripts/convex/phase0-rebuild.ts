/**
 * Phase 0 of the move to Convex (docs/convex/PHASE-0.md): rebuild `paperResults` from a file materialised from an
 * edition and print its identity fingerprint. It loads the schema and no data, so it is quick.
 *
 *   npx tsx scripts/convex/phase0-rebuild.ts <paper-results.json or .json.gz>
 *
 * To compare with what git assembles, pass the same file to `phase0-corpus.ts --edition` on Modal.
 */
import { fingerprint } from "../../packages/convex-mirror/fingerprint.mjs";
import { rebuild } from "./phase0-lib";

const rebuilt = rebuild(process.argv[2]);
const rows = Object.values(rebuilt).reduce((n, group) => n + group.length, 0);
console.log(`${fingerprint(rebuilt)}  paperResults from the edition (${Object.keys(rebuilt).length} papers, ${rows} rows)`);
