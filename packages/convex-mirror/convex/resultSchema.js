// The one definition of a valid result stays in git: this bundles src/lib/paper-result.ts into the deployment.
import { PaperResultSchema } from "../../../src/lib/paper-result";

const issues = error => error.issues.slice(0, 5).map(i => (i.path.join(".") || "(row)") + ": " + i.message);

// Kinds a changeset may carry in Phase 0. `enforce: false` records failures without refusing the row: raw rows
// are a copy of what git holds, and some are completed by code before the assembler parses them.
export const KINDS = {
  "paper-result": {enforce: true, check: value => check(value)},
  "raw-result": {enforce: false, check: value => check(value)},
};

export function check(value) {
  const parsed = PaperResultSchema.safeParse(value);
  return parsed.success ? null : issues(parsed.error);
}

// The row as the schema returns it, or null. Staging stores what was sent; this shows whether the two differ.
export function normal(value) {
  const parsed = PaperResultSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
