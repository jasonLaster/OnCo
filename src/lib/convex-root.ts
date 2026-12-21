import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The ablation MCP server starts in an empty sandbox. Both locks and their
// materialized artifacts belong to the checkout containing these readers.
export function convexRoot() {
  return resolve(dirname(fileURLToPath(import.meta.url)), "../..");
}
