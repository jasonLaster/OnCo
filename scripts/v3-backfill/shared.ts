/** The documents the backfill scripts read, converted without any sidecar. */
import { z } from "zod";
import { convexEdition } from "../../src/lib/convex-edition";
import { PaperResultSchema } from "../../src/lib/paper-result";
import { migratePaperV3 } from "../../src/lib/paper-result-v3-migrate";
import { paperContextsV3, reviewedInventories } from "../../src/lib/paper-results-v3";

export const SIDECARS = "src/data/v3-backfill";
export const arg = (name: string, fallback?: string) => {
  const i = process.argv.indexOf("--" + name);
  const value = i > 0 ? process.argv[i + 1] : fallback;
  if (value === undefined) throw Error("Missing --" + name);
  return value;
};
export const paperRows = () => convexEdition()!.paperResults;
/** As the reader converts it: a review that no longer applies is set aside. */
export function documentFor(pmid: string, backfill?: Parameters<typeof migratePaperV3>[7]) {
  const results = z.array(PaperResultSchema).parse(paperRows()[pmid]);
  const context = paperContextsV3()[pmid], inventory = reviewedInventories().get(pmid);
  const run = (c: typeof context) => migratePaperV3(pmid, results, c, inventory, undefined, undefined, undefined, backfill);
  try {
    return run(context);
  } catch (e) {
    if (!context?.review) throw e;
    return run({ ...context, review: undefined });
  }
}
