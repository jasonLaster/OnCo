import { DecisionGateSchema } from "./argument-schema";
import { ProtocolSpecSchema, specPathOfLegacyField, specPathValue, type ProtocolSpec } from "./protocol-spec";

export { DecisionGateSchema, type DecisionGate } from "./argument-schema";

/** A quote may identify a whole criterion or a specific field of it, never a sibling index. */
function hasSupportingQuote(spec: ProtocolSpec, criterion: string) {
  return spec.sources.some(source => source.text.trim() && source.supports?.some(field => {
    const path = spec.origin === "authored" ? field : specPathOfLegacyField(field) ?? field;
    return (path === criterion || path.startsWith(criterion + ".") || path.startsWith(criterion + "[")) &&
      specPathValue(spec, path) !== undefined;
  }));
}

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
        if (!records.has(key)) ctx.addIssue({ code: "custom", path: [field, i], message: `Unresolved evidence: ${key}` });
      });
    }
    gate.specIds.forEach((id, i) => {
      const spec = evidence.specs.get(id);
      if (!spec) return;
      // Adapted envelopes state trial eligibility but do not distinguish trial designs.
      // The spec schema enforces its origin and authority rules, including authored authority.
      if (spec.specId !== id || !ProtocolSpecSchema.safeParse(spec).success ||
          spec.gateStrength !== gate.gateStrength || (spec.authorityKind && spec.authorityKind !== gate.authorityKind)) {
        ctx.addIssue({ code: "custom", path: ["specIds", i], message: "Gate does not match the cited protocol's authority" });
      }
    });
    gate.reversalTriggers.forEach(({ condition: c }, i) => {
      if (c.kind !== "protocol") return;
      const spec = evidence.specs.get(c.specId);
      if (!spec) return; // Missing evidence reported above.
      const path = ["reversalTriggers", i, "condition"];
      if (specPathValue(spec, c.path) === undefined) {
        ctx.addIssue({ code: "custom", path, message: `Criterion absent from ${c.specId}: ${c.path}` });
      } else if (!hasSupportingQuote(spec, c.path)) {
        ctx.addIssue({ code: "custom", path, message: `No supporting quote in ${c.specId} for ${c.path}` });
      }
    });
  });
}
