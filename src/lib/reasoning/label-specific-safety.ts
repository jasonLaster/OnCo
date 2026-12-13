import type { SafetyAlert } from "./patient-safety";
import { topicalDrugs } from "./safety-fitness";
import type { AtomicValues } from "./situation";

// DailyMed prescribing information checked against the SPLs on 2026-12-12.
// Avastin §4 lists no contraindications. Its instructions to withhold treatment
// are blocking holds, distinct from the two formal contraindications below.
const avastin = "DailyMed setid 939b5d1f-9fb2-4499-80ef-0607aa6b114e";
const bevacizumab = ["bevacizumab", "bevacizumab-glioma"] as const;
const surgeryDays = 28;
const haemoptysis = { comparator: ">=", cutoff: 2.5, unit: "mL" } as const;

/** One alert per gate. Any matching condition suffices. Keep the thresholds,
 * drug ids and cited actions together for the board, browser and pack compiler. */
export const LABEL_SPECIFIC_SAFETY_RULES = [
  {
    gate: "vincristine-cmt", drugs: ["vincristine"], severity: "contraindicated",
    anyOf: [{ atom: "charcotMarieTooth", values: ["demyelinating"] }],
    detail: "Vincristine is contraindicated in the demyelinating form of Charcot–Marie–Tooth syndrome.",
    basis: "Vincristine Sulfate Injection, Contraindications (DailyMed setid 49596de6-ab18-49d1-9e5b-30968fc21c36).",
  },
  {
    gate: "ifosfamide-obstruction", drugs: ["ifosfamide"], severity: "contraindicated",
    anyOf: [{ atom: "urinaryOutflowObstruction", values: ["present"] }],
    detail: "Ifosfamide is contraindicated with urinary outflow obstruction. Correct the obstruction before treatment.",
    basis: "Ifosfamide for Injection, sections 4 and 5.3 (DailyMed setid 91e433a9-6800-43a6-ac13-a49a04a5aecd).",
  },
  {
    gate: "bevacizumab-surgery", drugs: bevacizumab, severity: "hold",
    anyOf: [
      { atom: "daysSinceMajorSurgery", comparator: "<", cutoff: surgeryDays, unit: "days" },
      { atom: "woundHealing", values: ["unhealed", "not-healed", "incomplete", "unresolved"] },
    ],
    detail: `Withhold bevacizumab until at least ${surgeryDays} days after major surgery and until the surgical wound has healed adequately.`,
    basis: `Avastin, sections 2.1 and 5.2 (${avastin}).`,
  },
  {
    gate: "bevacizumab-haemoptysis", drugs: bevacizumab, severity: "hold",
    // The v14 measurement uses the US spelling. Either spelling can establish the hold.
    anyOf: [{ atom: "recentHemoptysisMl", ...haemoptysis }, { atom: "recentHaemoptysisMl", ...haemoptysis }],
    detail: `Withhold bevacizumab after recent haemoptysis (coughing up at least ${haemoptysis.cutoff} mL of red blood).`,
    basis: `Avastin, sections 2.9 (Table 1) and 5.3 (${avastin}).`,
  },
  {
    gate: "methotrexate-third-space", drugs: ["methotrexate"], severity: "hold",
    anyOf: [{ atom: "thirdSpaceFluid", values: ["significant-pleural-effusion", "significant-ascites"] }],
    detail: "Hold methotrexate until the team drains significant third-space fluid (pleural effusion or ascites). Slow release of methotrexate from this fluid can prolong exposure and cause toxicity.",
    basis: "Methotrexate for Injection, section 5.17 and Medication Guide (DailyMed setid b080eb92-fc72-4ce6-a7ab-3f9ce2415526).",
  },
] as const;

export type LabelSpecificSafetyRule = typeof LABEL_SPECIFIC_SAFETY_RULES[number];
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
  if (condition.comparator === "<" ? n < condition.cutoff : n >= condition.cutoff) return [String(n)];
}

type Drugs = readonly string[] | readonly (readonly string[])[];
function singleRegimen(drugs: Drugs): drugs is readonly string[] {
  return typeof drugs[0] === "string";
}

/** Pass expanded systemic drug ids for a single regimen, or safetyRegimens(o)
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
      const detail = mandatory ? rule.detail : `Only some regimens include this drug. ${rule.detail}`;
      alerts.push({
        option: optionId, gate: rule.gate, kind: "contraindication", severity: mandatory ? rule.severity : "warning",
        dimension: condition.atom, values, drugs: found, deferredToModel: false, detail, basis: `${detail} ${rule.basis}`,
      });
      break;
    }
  }
  return alerts;
}
