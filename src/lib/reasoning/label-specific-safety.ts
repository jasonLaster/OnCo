import type { SafetyAlert } from "./patient-safety";
import { topicalDrugs } from "./safety-fitness";
import { compare, LABEL_SPECIFIC_SAFETY_RULES, type LabelSpecificSafetyRule } from "./safety-rules-compiled";
import type { AtomicValues } from "./situation";

export { LABEL_SPECIFIC_SAFETY_RULES, type LabelSpecificSafetyRule };

type Condition = LabelSpecificSafetyRule["anyOf"][number];
export type LabelSpecificGateId = LabelSpecificSafetyRule["gate"];
export type LabelSpecificDimension = Condition["atom"];
export type LabelSpecificSafetyAlert = Omit<SafetyAlert, "gate" | "dimension"> & {
  gate: LabelSpecificGateId;
  dimension: LabelSpecificDimension;
};

type Facts = Readonly<Record<string, string | readonly string[] | undefined>>;

function matchingValues(condition: Condition, atoms: AtomicValues, situation: Facts): readonly string[] | undefined {
  const value = atoms[condition.atom];
  if ("values" in condition) {
    const stated = value ?? situation[condition.atom];
    if (stated === undefined || typeof stated === "number") return;
    const values = typeof stated === "string" ? [stated] : stated;
    if (values.length && values.every(v => condition.values.some(x => x === v))) return values;
    return;
  }
  // Zero days is a real observation. Never turn a blank field into day zero.
  const n = typeof value === "string" && value.trim() ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0) return;
  if (compare(n, condition.comparator, condition.cutoff)) return [String(n)];
}

type Drugs = readonly string[] | readonly (readonly string[])[];
function singleRegimen(drugs: Drugs): drugs is readonly string[] {
  return typeof drugs[0] === "string";
}

/** Pass expanded drug ids for a single regimen, or safetyRegimens(o)
 * (safetyRegimensLite in the browser) to preserve alternatives. A drug that
 * can be omitted prompts a warning about that regimen only. */
export function labelSpecificSafetyAlerts(
  optionId: string, drugs: Drugs, atoms: AtomicValues = {}, situation: Facts = {},
  rules: readonly LabelSpecificSafetyRule[] = LABEL_SPECIFIC_SAFETY_RULES,
): LabelSpecificSafetyAlert[] {
  const regimens = singleRegimen(drugs) ? [drugs] : drugs;
  const topical = topicalDrugs({ id: optionId });
  const alerts: LabelSpecificSafetyAlert[] = [];
  for (const rule of rules) {
    for (const condition of rule.anyOf) {
      const values = matchingValues(condition, atoms, situation);
      if (!values) continue;
      const found = rule.drugs.filter(d => !topical.includes(d) && regimens.some(r => r.includes(d)));
      if (!found.length) break;
      const mandatory = regimens.every(r => found.some(d => r.includes(d)));
      const check = rule.gate === "qtc-conflict" ? `Hold ${found.join(", ")}. ${rule.detail}` : rule.detail;
      const detail = mandatory ? check : `Only some regimens include this drug. ${check}`;
      alerts.push({
        option: optionId, gate: rule.gate, kind: "contraindication", severity: mandatory ? rule.severity : "warning",
        dimension: condition.atom, values, drugs: found, deferredToModel: false, detail, basis: `${detail} ${rule.basis}`,
      });
      break;
    }
  }
  return alerts;
}
