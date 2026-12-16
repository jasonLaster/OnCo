// Every kind a changeset may carry, and the schema that decides whether a body is one.
import { PaperResultSchema } from "../../../src/lib/paper-result";
import { GRAPH_SCHEMAS } from "./graphSchema.js";

const issues = error => error.issues.slice(0, 5).map(i => (i.path.join(".") || "(row)") + ": " + i.message);
const kind = (schema, enforce = true) => ({
  enforce,
  // Null when the body is valid, or the first few things wrong with it.
  check(value) {
    const parsed = schema.safeParse(value);
    return parsed.success ? null : issues(parsed.error);
  },
  // The body as the schema returns it, or null. Staging stores what was sent; this shows whether the two differ.
  normal(value) {
    const parsed = schema.safeParse(value);
    return parsed.success ? parsed.data : null;
  },
});

// `enforce: false` records failures without refusing the row: raw rows are a copy of what git holds, and some are
// completed by code before the assembler parses them.
export const KINDS = {
  "paper-result": kind(PaperResultSchema),
  "raw-result": kind(PaperResultSchema, false),
  ...Object.fromEntries(Object.entries(GRAPH_SCHEMAS).map(([name, schema]) => [name, kind(schema)])),
};
