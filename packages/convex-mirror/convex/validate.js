import { internalMutationGeneric as mutation } from "convex/server";
import { v } from "convex/values";
import { canonical, sha256 } from "./lib/canonical.js";
import { check, normal } from "./resultSchema.js";

// Measures what staging spends on a batch, with no writes. A mutation, because the clock stands still in a
// query and the limit this is measured against is the mutation's one second of user code.
export const batch = mutation({
  args: {rows: v.array(v.string())},
  handler: async (_ctx, {rows}) => {
    const clock = () => performance.now();
    let at = clock();
    const values = rows.map(row => JSON.parse(row));
    const parseMs = clock() - at;
    at = clock();
    const failed = values.filter(value => check(value)).length;
    const checkMs = clock() - at;
    at = clock();
    const texts = values.map(canonical);
    const canonicalMs = clock() - at;
    at = clock();
    for (const text of texts) await sha256(text);
    const hashMs = clock() - at;
    // Rows the schema would return differently: `reshaped` in any way, `changed` in more than key order.
    const reshaped = [], changed = [];
    values.forEach((value, i) => {
      const parsed = normal(value);
      if (!parsed || JSON.stringify(parsed) === rows[i]) return;
      reshaped.push(i);
      if (canonical(parsed) !== texts[i]) changed.push(i);
    });
    return {rows: rows.length, failed, parseMs, checkMs, canonicalMs, hashMs, reshaped, changed};
  },
});
