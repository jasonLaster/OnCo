import { agents } from "@/data/interactions";
import { graph } from "@/lib/graph";
import { ddiWarnings, type DdiIndex } from "@/components/ReasoningWorkbenchSafetyDdi";
import type { ArgumentGraph } from "./argument";
import type { AtomicValues, Situation } from "./situation";

const byGraph = new WeakMap<ArgumentGraph, DdiIndex>();
const inrMention = /\b(?:warfarin|INR)\b/i;

/** Project only sourced interaction properties and dosing records. A label that warns about other inhibitors
 * does not classify the drug itself. Keep the graph-specific regulatory assertions out of the global table. */
export function ddiIndex(g: ArgumentGraph, substrates: readonly string[]): DdiIndex {
  const cached = byGraph.get(g);
  if (cached) return cached;
  const index: DdiIndex = { acid: {}, pgp: [], cyp2c8: [], cyp1a2: [], substrates: [...substrates], inducer: {}, inhibitor: {}, inr: [] };
  const inr = new Set<string>();
  for (const { id, source, props, management, pairs } of agents) {
    if (!source) continue;
    if (management?.acidReducer) index.acid[id] = management.acidReducer;
    if (props.pgpSubstrate) index.pgp.push(id);
    if (props.cyp2c8Substrate) index.cyp2c8.push(id);
    if (props.cyp1a2Substrate) index.cyp1a2.push(id);
    if (props.cyp3a4Inducer && props.cyp3a4Inducer !== "weak") index.inducer[id] = props.cyp3a4Inducer;
    if (props.cyp3a4Inhibitor && props.cyp3a4Inhibitor !== "weak") index.inhibitor[id] = props.cyp3a4Inhibitor;
    if (props.warfarin || inrMention.test(management?.anticoagulant ?? "") ||
      pairs?.some(p => inrMention.test([p.with, p.mechanism, p.management].join(" ")))) inr.add(id);
    // Fluorouracil shares a warning with capecitabine. Only accept a named product on the same row.
    for (const [, product] of props.warfarin?.matchAll(/\(([a-z-]+)\)/gi) ?? []) {
      const named = product.toLowerCase();
      if (graph().get(named)?.kind === "drug") inr.add(named);
    }
  }
  for (const { id, dosing } of graph().kind("drug")) {
    if (dosing?.source && inrMention.test([dosing.schedule, dosing.modifications, dosing.monitoring].join(" "))) inr.add(id);
  }
  for (const claim of g.claims.values()) {
    const [drug] = claim.intervention;
    if (claim.intervention.length !== 1 || typeof drug !== "string") continue;
    for (const link of claim.evidence) {
      if (link.inference !== "regulatory" || link.direction !== "supports" || !link.quote) continue;
      const match = /\bis a (strong|moderate) CYP3A4? (inducer|inhibitor)\b/i.exec(link.quote.text);
      if (!match) continue;
      const direction = match[2].toLowerCase() === "inducer" ? "inducer" : "inhibitor";
      index[direction][drug] ??= match[1].toLowerCase() === "strong" ? "strong" : "moderate";
    }
  }
  index.inr = [...inr].sort();
  // RAPAMUNE §7, DailyMed 3275b824-3f82-4151-2ab2-0036a9ba0acc, supplements the interaction table.
  if (!index.pgp.includes("sirolimus")) index.pgp.push("sirolimus");
  index.pgp.sort();
  index.cyp2c8.sort();
  index.cyp1a2.sort();
  byGraph.set(g, index);
  return index;
}

export function ddiAlertsFor(g: ArgumentGraph | undefined, option: string, regimens: string[][], patient: Situation, substrates: readonly string[], atoms?: AtomicValues) {
  // Standalone plan screens without a graph use the same projected index as the workbench.
  return ddiWarnings(option, regimens, patient, g ? ddiIndex(g, substrates) : undefined, atoms);
}
