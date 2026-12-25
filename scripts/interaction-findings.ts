/**
 * Checks the drug interaction table (src/data/interactions.ts) against the corpus. The table drives patient-safety
 * flags, so scripts/validate.ts holds these findings at zero: a mistyped product id or pair target would silently
 * drop a warning.
 */
import type { Agent } from "../src/data/interactions";

export function interactionFindings(agents: readonly Agent[], kindOf: (id: string) => string | undefined): string[] {
  const errors: string[] = [];
  const ids = new Set(agents.map((a) => a.id));
  const seen = new Set<string>();
  for (const a of agents) {
    if (seen.has(a.id)) errors.push(`${a.id}: duplicate agent id`);
    seen.add(a.id);
    const kind = kindOf(a.id);
    if (a.external) { if (kind) errors.push(`${a.id}: marked external but exists in the corpus as a ${kind}`); }
    else if (kind !== "drug") errors.push(`${a.id}: not a product in the corpus (mark external or fix the id)`);
    if (!/^https?:\/\//.test(a.source)) errors.push(`${a.id}: source is not a URL`);
    for (const p of a.pairs ?? []) if (!ids.has(p.with)) errors.push(`${a.id}: pair target "${p.with}" is not an agent`);
  }
  return errors;
}
