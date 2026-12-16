// Every kind a changeset may carry, and the schema that decides whether a body is one.
import { z } from "zod";
import { EntitySchema } from "../../../src/lib/schema";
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

// The registry covers both the catalogue and the argument graph. Edition slices also
// carry the order of object fields that canonical JSON would otherwise discard.
const { slice, ...members } = GRAPH_SCHEMAS;
const editionSchemas = {
  entity: EntitySchema,
  slice: slice.extend({ _editionOrder: z.string().optional() }),
};
Object.assign(GRAPH_SCHEMAS, editionSchemas);

// `enforce: false` records failures without refusing the row: raw rows are a copy of what git holds, and some are
// completed by code before the assembler parses them.
export const KINDS = {
  "paper-result": kind(PaperResultSchema),
  "raw-result": kind(PaperResultSchema, false),
  entity: kind(EntitySchema),
  slice: kind(editionSchemas.slice),
  ...Object.fromEntries(Object.entries(members).map(([name, schema]) => [name, kind(schema)])),
};
