// A slice's collections and the kind each member is stored as. One table for the deployment (graphSchema.js),
// the dump (scripts/convex/phase3-dump.ts) and the driver (evidence.py, which a test holds to this file).
export const COLLECTIONS = {
  claims: "claim", defeaters: "defeater", bindings: "binding", cohorts: "cohort", consumers: "consumer",
  inputs: "model-input", decisions: "decision-model",
};
