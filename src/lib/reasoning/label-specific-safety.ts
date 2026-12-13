import type { SafetyAlert } from "./patient-safety";
import { topicalDrugs } from "./safety-fitness";
import { compare } from "./safety-rules-compiled";
import type { AtomicValues } from "./situation";

// DailyMed prescribing information checked against the SPLs on 2026-12-12.
// Avastin §4 lists no contraindications. Its instructions to withhold treatment
// are blocking holds, distinct from formal contraindications.
const avastin = "DailyMed setid 939b5d1f-9fb2-4499-80ef-0607aa6b114e";
const bevacizumab = ["bevacizumab", "bevacizumab-glioma"] as const;
const surgeryDays = 28;
const haemoptysis = { comparator: ">=", cutoff: 2.5, unit: "mL" } as const;
const tice = "DailyMed setid c9b74876-e665-442b-87ad-b7333bc9a67a";
const bcg = ["bcg-intravesical"] as const;
// Use the longer end of each label's interval for screening. Keep the range visible to the team.
const catheterDays = 14;
const recentInfarctionWeeks = 6;
// The labels specify the action. Merck Manual Professional, Hypokalemia, defines the serum threshold.
const lowPotassium = { atom: "potassiumMmolL", comparator: "<", cutoff: 3.5, unit: "mmol/L" } as const;
const potassiumBasis = `The threshold of ${lowPotassium.cutoff} ${lowPotassium.unit} comes from Merck Manual Professional, Hypokalemia (https://www.merckmanuals.com/professional/nephrology/electrolyte-disorders/hypokalemia).`;
const tasigna = "Tasigna, sections 4 and 5.2 (DailyMed setid 6093952a-5248-45cb-ad17-33716a411146).";
const lowMagnesium = { atom: "magnesiumMmolL", comparator: "<", cutoff: 0.7, unit: "mmol/L" } as const;
const highGlucose = { atom: "glucoseMgDl", comparator: ">", cutoff: 250, unit: "mg/dL" } as const;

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
  {
    gate: "bcg-uti", drugs: bcg, severity: "hold",
    anyOf: [{ atom: "activeUTI", values: ["present"] }],
    detail: "Postpone BCG intravesical treatment until the urinary tract infection has resolved.",
    basis: `TICE BCG, Contraindications, Patients with Increased Risk of BCG Infection (${tice}).`,
  },
  {
    gate: "bcg-immunosuppression", drugs: bcg, severity: "contraindicated",
    anyOf: [{ atom: "immunosuppression", values: ["high-dose-corticosteroids", "severe"] }],
    detail: "BCG intravesical treatment is contraindicated in people with immunosuppression, including from high-dose corticosteroids.",
    basis: `TICE BCG, Contraindications, Immunosuppressed Patients (${tice}).`,
  },
  {
    gate: "bcg-traumatic-catheterization", drugs: bcg, severity: "hold",
    anyOf: [{ atom: "daysSinceTraumaticCatheterization", comparator: "<", cutoff: catheterDays, unit: "days" }],
    detail: `Hold BCG intravesical treatment after traumatic catheterisation. The label advises waiting 7 to ${catheterDays} days.`,
    basis: `TICE BCG, Contraindications, Patients with Increased Risk of BCG Infection, and Warnings, BCG Infection (${tice}).`,
  },
  {
    gate: "cyclophosphamide-obstruction", drugs: ["cyclophosphamide"], severity: "contraindicated",
    anyOf: [{ atom: "urinaryOutflowObstruction", values: ["present"] }],
    detail: "Cyclophosphamide is contraindicated with urinary outflow obstruction. Correct the obstruction before treatment.",
    basis: "Cyclophosphamide for Injection, sections 4 and 5.2 (DailyMed setid 1de02105-9c5b-4d11-bddf-bf8450d88b78).",
  },
  {
    gate: "doxorubicin-recent-mi", drugs: ["doxorubicin"], severity: "contraindicated",
    anyOf: [{ atom: "daysSinceMyocardialInfarction", comparator: "<", cutoff: recentInfarctionWeeks * 7, unit: "days" }],
    detail: `Doxorubicin is contraindicated after a recent myocardial infarction (heart attack) within the past 4 to ${recentInfarctionWeeks} weeks.`,
    basis: "Doxorubicin Hydrochloride for Injection, section 4 (DailyMed setid d928625e-c1ef-4f25-8d25-764c8c6aab67).",
  },
  {
    gate: "nilotinib-hypokalaemia", drugs: ["nilotinib"], severity: "contraindicated",
    anyOf: [lowPotassium],
    detail: "Nilotinib is contraindicated with low blood potassium (hypokalaemia). Correct the low potassium before starting treatment.",
    basis: `${tasigna} ${potassiumBasis}`,
  },
  {
    gate: "nilotinib-hypomagnesaemia", drugs: ["nilotinib"], severity: "contraindicated",
    anyOf: [lowMagnesium],
    detail: "Nilotinib is contraindicated with low blood magnesium (hypomagnesaemia). Correct the low magnesium before starting treatment.",
    basis: `${tasigna} NHS Specialist Pharmacy Service defines hypomagnesaemia in adults as serum magnesium below ${lowMagnesium.cutoff} ${lowMagnesium.unit} (https://sps.nhs.uk/articles/treating-acute-hypomagnesaemia-in-adults/).`,
  },
  {
    gate: "ribociclib-hypokalaemia", drugs: ["ribociclib"], severity: "hold",
    anyOf: [lowPotassium],
    detail: "Hold off on starting ribociclib until the team corrects the low blood potassium (hypokalaemia).",
    basis: `Kisqali, section 5.3 (DailyMed setid aaeaef94-f3f5-4367-8ea2-b181d7be2da8). ${potassiumBasis}`,
  },
  {
    gate: "enfortumab-vedotin-hyperglycaemia", drugs: ["enfortumab-vedotin"], severity: "hold",
    anyOf: [highGlucose],
    detail: `Hold enfortumab vedotin until blood glucose falls to ${highGlucose.cutoff} ${highGlucose.unit} or below.`,
    basis: "Padcev, sections 2.2 and 5.2 (DailyMed setid b5631d3e-4604-4363-8f20-11dfc5a4a8ed).",
  },
  {
    gate: "cabozantinib-melena", drugs: ["cabozantinib"], severity: "hold",
    anyOf: [{ atom: "recentMelena", values: ["present"] }],
    detail: "Hold cabozantinib for recent melena (black, tarry stools).",
    basis: "Cabozantinib can cause severe bleeding. Cabometyx, section 5.1 (DailyMed setid 3850cce2-6137-42e5-a792-d318c4a4b3b5).",
  },
  {
    gate: "lenvatinib-uncontrolled-hypertension", drugs: ["lenvatinib"], severity: "hold",
    anyOf: [{ atom: "hypertension", values: ["uncontrolled"] }],
    detail: "Defer starting lenvatinib until high blood pressure (hypertension) is controlled.",
    basis: "Lenvima, section 5.1 (DailyMed setid f4bedd21-efde-44c6-9d9c-b48b78d7ed1e).",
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
