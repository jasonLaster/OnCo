import type { SafetyAlert } from "./patient-safety";
import { topicalDrugs } from "./safety-fitness";
import {
  compare, LABEL_SPECIFIC_SAFETY_RULES as templates, type LabelSpecificSafetyRule as TemplateRule, type SafetyCondition,
} from "./safety-rules-compiled";
import type { AtomicValues } from "./situation";

type LabelHold = {
  gate: string;
  drugs: readonly string[];
  severity: "hold";
  anyOf: Extract<SafetyCondition, { kind: "any-of" }>["conditions"];
  detail: string;
  basis: string;
};

const holds = [
  {
    gate: "capivasertib-hyperglycaemia", drugs: ["capivasertib"], severity: "hold",
    anyOf: [{ atom: "fastingGlucoseMgDl", comparator: ">", cutoff: 160, unit: "mg/dL" }],
    detail: "Hold capivasertib until fasting glucose falls to 160 mg/dL or below. Review severity and time to recovery before restarting.",
    basis: "Truqap, section 2.5 (DailyMed setid d698c106-2322-401e-b738-cbd83c843ecf).",
  },
  {
    gate: "ponatinib-thrombocytopenia", drugs: ["ponatinib"], severity: "hold",
    anyOf: [{ atom: "platelets", comparator: "<", cutoff: 50_000, unit: "/µL" }],
    detail: "Interrupt ponatinib for platelets below 50,000/µL. Restart requires platelets of at least 75,000/µL and an absolute neutrophil count of at least 1,500/µL.",
    basis: "Iclusig, sections 2.2 and 5.13 (DailyMed setid 16d804b6-4957-43ee-b18c-3b36ec37c5ac).",
  },
  {
    gate: "sunitinib-proteinuria", drugs: ["sunitinib"], severity: "hold",
    anyOf: [{ atom: "urineProteinG24h", comparator: ">=", cutoff: 3, unit: "g/24 h" }],
    detail: "Withhold sunitinib for urine protein of 3 g or more in 24 hours. Discontinue for nephrotic syndrome or if this recurs despite dose reductions.",
    basis: "Sutent, section 5.8 (DailyMed setid 43a4d7f8-48ae-4a63-9108-2fa8e3ea9d9c).",
  },
  {
    gate: "trametinib-dabrafenib-pyrexia", drugs: ["dabrafenib", "trametinib"], severity: "hold",
    anyOf: [{ atom: "temperatureF", comparator: ">=", cutoff: 100.4, unit: "°F" }],
    detail: "At a temperature of 100.4°F or higher, hold trametinib or dabrafenib if used alone. Hold both drugs if used together. Check for infection.",
    basis: "Mekinist, section 5.8 (DailyMed setid 0002ad27-779d-42ab-83b5-bc65453412a1). Tafinlar, section 5.6 (DailyMed setid fee1e6b1-e1a5-4254-9f2e-a70e0f8dbdea).",
  },
  {
    gate: "alectinib-cpk", drugs: ["alectinib"], severity: "hold",
    anyOf: [{ atom: "cpkTimesUln", comparator: ">", cutoff: 5, unit: "× ULN" }],
    detail: "Hold alectinib for “CPK elevation greater than 5 times ULN”.",
    basis: "ALECENSA, section 2.4, Table 3 (DailyMed setid 42c49deb-713b-427a-9670-08af08adcffb).",
  },
  {
    gate: "talazoparib-hemoglobin", drugs: ["talazoparib"], severity: "hold",
    anyOf: [{ atom: "hemoglobinGdl", comparator: "<", cutoff: 8, unit: "g/dL" }],
    detail: "Hold talazoparib for “Hemoglobin <8 g/dL” until haemoglobin reaches at least 9 g/dL.",
    basis: "TALZENNA, section 2.5, Table 3 (DailyMed setid f2423edd-6d24-495c-aec1-c2f457f08d9a).",
  },
  {
    gate: "imatinib-transaminases", drugs: ["imatinib"], severity: "hold",
    anyOf: [
      { atom: "altTimesUln", comparator: ">", cutoff: 5, unit: "× IULN" },
      { atom: "astTimesUln", comparator: ">", cutoff: 5, unit: "× IULN" },
    ],
    detail: "Hold imatinib for “liver transaminases greater than 5 times the IULN”.",
    basis: "GLEEVEC, section 2.13 (DailyMed setid 211ef2da-2868-4a77-8055-1cb2cd78e24b).",
  },
  {
    gate: "asciminib-pancreatic-enzymes", drugs: ["asciminib"], severity: "hold",
    anyOf: [
      { atom: "lipaseTimesUln", comparator: ">", cutoff: 2, unit: "× ULN" },
      { atom: "amylaseTimesUln", comparator: ">", cutoff: 2, unit: "× ULN" },
    ],
    detail: "For asymptomatic amylase or lipase above 2 x ULN on asciminib, “Withhold SCEMBLIX until resolved to less than 1.5 x ULN.” With abdominal symptoms, evaluate for pancreatitis.",
    basis: "SCEMBLIX, sections 2.4 (Table 2) and 5.2 (DailyMed setid e33001e7-3650-42b1-ae56-cddb5c43aa2b).",
  },
] as const satisfies readonly LabelHold[];

export type LabelSpecificSafetyRule = TemplateRule | typeof holds[number];
// The compiler types its input as the literal dictionary rows, but accepts any
// structurally valid label rule. Keep the dictionary stable and send new rows as deltas.
export const LABEL_SPECIFIC_SAFETY_RULES = [...templates, ...holds] as readonly LabelSpecificSafetyRule[] & readonly TemplateRule[];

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
