import { z } from "zod";
import type { AuthorityKind, GateStrength, ProtocolSpec } from "./protocol-spec";
import { DIMENSIONS, DIMENSION_NAMES } from "./situation";

// ProtocolSpec imports argument-schema. Keep that dependency type-only here.
// An observational conclusion cannot by itself impose a clinical decision gate.
const authorities = {
  "trial-eligibility": ["randomized-protocol", "single-arm-protocol"],
  "label-indication": ["regulatory-label"],
  "safety-contraindication": ["regulatory-label", "guideline"],
  "consensus-recommendation": ["consensus-vote", "guideline"],
} as const satisfies Record<Exclude<GateStrength, "conclusion-condition">, readonly AuthorityKind[]>;

const label = z.string().trim().min(1);
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const unique = (xs: string[]) => new Set(xs).size === xs.length;
const references = (item: z.ZodString) => z.array(item).refine(unique, "Duplicate reference").default([]);

// Refer to the whole criterion, including its exceptions, assay, timing and
// inclusive/exclusive boundary. Never copy a threshold into a second rule.
const protocolCondition = z.strictObject({
  kind: z.literal("protocol"),
  specId: label,
  path: z.union([
    z.enum([
      "diseaseGates.stageAtEntry", "diseaseGates.operability", "diseaseGates.residualDiseaseRule",
      "diseaseGates.vascularInvasion", "diseaseGates.histologyRequired", "diseaseGates.marginRule",
      "fitness.ecogMax", "fitness.kpsMin", "fitness.ageMin", "fitness.ageMax",
      "cns.policy", "cns.leptomeningeal", "renal", "cardiac", "hepatic", "pulmonary",
    ]),
    z.string().regex(/^(?:biomarkerGates|therapyRules|diseaseGates\.(?:otherCriteria|imagingSelection))\[(?:0|[1-9]\d*)\]$/),
  ]),
});

const situationCondition = z.strictObject({
  kind: z.literal("situation"),
  dimension: z.enum(DIMENSION_NAMES),
  // Explicit alternatives: a missing or unlisted answer resolves neither branch.
  met: z.array(label).min(1).refine(unique),
  unmet: z.array(label).min(1).refine(unique),
}).superRefine((c, ctx) => {
  const allowed: readonly string[] = DIMENSIONS[c.dimension];
  for (const branch of ["met", "unmet"] as const) {
    if (c[branch].some(v => !allowed.includes(v))) ctx.addIssue({ code: "custom", path: [branch], message: "Value outside the dimension" });
  }
  if (c.met.some(v => c.unmet.includes(v))) ctx.addIssue({ code: "custom", path: ["unmet"], message: "Overlapping branches" });
});

const reversalTrigger = z.strictObject({
  factKind: z.enum(["pathology-confirmation", "molecular-assay", "prior-exposure", "staging-imaging",
    "organ-fitness", "timing-schedule", "patient-preference"]),
  condition: z.discriminatedUnion("kind", [protocolCondition, situationCondition]),
  specimenOrVerification: label.optional(),
});

/** Each trigger can reverse this gate with the others held met. No inference from missing facts. */
export const DecisionGateSchema = z.strictObject({
  id,
  authorityKind: z.enum([...new Set(Object.values(authorities).flat())]),
  gateStrength: z.enum(Object.keys(authorities) as (keyof typeof authorities)[]),
  claimIds: references(id),
  resultIds: references(id),
  specIds: references(label),
  branches: z.strictObject({ met: label, unmet: label }),
  reversalTriggers: z.array(reversalTrigger).min(1),
}).superRefine((gate, ctx) => {
  const allowed: readonly AuthorityKind[] = authorities[gate.gateStrength];
  if (!allowed.includes(gate.authorityKind)) {
    ctx.addIssue({ code: "custom", path: ["gateStrength"], message: "Strength incompatible with the source authority" });
  }
  if (!gate.claimIds.length && !gate.resultIds.length && !gate.specIds.length) {
    ctx.addIssue({ code: "custom", message: "A gate needs evidence" });
  }
  if (gate.branches.met === gate.branches.unmet) {
    ctx.addIssue({ code: "custom", path: ["branches"], message: "A reversal must change the branch" });
  }
  const seen = new Set<string>();
  gate.reversalTriggers.forEach(({ condition: c }, i) => {
    const path = ["reversalTriggers", i, "condition"];
    if (c.kind === "protocol" && !gate.specIds.includes(c.specId)) {
      ctx.addIssue({ code: "custom", path, message: "Criterion must cite an anchored spec" });
    }
    const key = c.kind === "protocol" ? JSON.stringify([c.specId, c.path]) : c.dimension;
    if (seen.has(key)) ctx.addIssue({ code: "custom", path, message: "Repeated pivotal fact" });
    seen.add(key);
  });
});
export type DecisionGate = z.infer<typeof DecisionGateSchema>;

/** At admission, check references against the caller's edition without loading a graph at schema import. */
export function decisionGateFor(evidence: {
  claims: ReadonlyMap<string, unknown>;
  results: ReadonlyMap<string, unknown>;
  specs: ReadonlyMap<string, ProtocolSpec>;
}) {
  return DecisionGateSchema.superRefine((gate, ctx) => {
    for (const [field, records] of [
      ["claimIds", evidence.claims], ["resultIds", evidence.results], ["specIds", evidence.specs],
    ] as const) {
      gate[field].forEach((key, i) => {
        if (!records.has(key)) ctx.addIssue({ code: "custom", path: [field, i], message: "Unresolved evidence" });
      });
    }
    gate.specIds.forEach((id, i) => {
      const spec = evidence.specs.get(id);
      if (spec && (spec.authorityKind !== gate.authorityKind || spec.gateStrength !== gate.gateStrength)) {
        ctx.addIssue({ code: "custom", path: ["specIds", i], message: "Gate does not match the cited protocol's authority" });
      }
    });
    gate.reversalTriggers.forEach(({ condition: c }, i) => {
      if (c.kind !== "protocol") return;
      const spec = evidence.specs.get(c.specId);
      if (!spec) return; // Missing evidence reported above.
      const path = ["reversalTriggers", i, "condition"];
      let value: unknown = spec;
      for (const part of c.path.match(/[^.[\]]+/g) ?? []) {
        value = (value as Record<string, unknown> | undefined)?.[part];
      }
      if (value === undefined) ctx.addIssue({ code: "custom", path, message: "Criterion absent from the cited protocol" });
    });
  });
}
