import { agents } from "@/data/interactions";
import type { DecisionOption } from "./decision";
import {
  ANTHRACYCLINES, ANTI_CD20, ANTI_CD38, BTK_INHIBITORS, CAR_T, CD20_BISPECIFICS, FLUOROPYRIMIDINES, HER2_DIRECTED, LVEF_LABELLED, QT_START_LIMIT_MS, QT_START_THRESHOLD,
  SAFETY_GATES, implausibleQtcMs, measuredQtcMs, optionDrugs, optionReads, safetyFactValue, safetyRegimens, topicalDrugs,
} from "./patient-safety";
import { cancerRelation, type AtomicValues, type Dimension, type Situation } from "./situation";

/**
 * PRE-TREATMENT SCREENS: A SAFETY TEST NOBODY HAS STATED.
 *
 * The safety gates (patient-safety.ts) act on a fact the patient states: a DPYD poor metaboliser, a positive hepatitis
 * B surface antigen, a reduced ejection fraction, a QTc above 480 ms. When the fact is not stated, the gate is silent,
 * and silence reads as safe. This module names, for each option, the screens its drugs' labels or guidelines ask for
 * before the first dose that the patient's description leaves open, so that the board can say "test this first".
 *
 * A screen is a side channel. It never changes an option's verdict, eligibility or place in the ranking, and it is not
 * a missing dimension of the evidence (`nextTests` stays the evidence's). It disappears once the patient's statement
 * on the dimension settles it: cleared values only (normal metaboliser, not infected, preserved ejection fraction, QTc
 * at most 480 ms — except for drugs whose label sets a start limit below 480 ms, which need a measured QTc) end it, and
 * values a safety gate acts on together (`SAFETY_GATES[].when`) hand it to that gate. A
 * statement that mixes the two, up to every value the dimension has, is not a test result: the screen stays and says
 * so. An option whose own evidence is written on the dimension is decided there, so it asks no screen.
 *
 * A screen on a test no Situation dimension records (a thiamine level) is asked every time: nothing the patient can
 * state clears it. A screen read from a systemic label (`systemicOnly`) is not asked for a drug the option applies to
 * the skin (patient-safety.ts `TOPICAL_OPTIONS`): fluorouracil cream has its own label, which asks for no DPYD test.
 *
 * Standing precautions are reminders, not missing test results. They remain visible when unrelated tests clear.
 * Each rule's text names only its own test, so one screen never answers for another.
 */

/** A test the label asks for before the first dose that no Situation dimension records, so no statement clears it. */
export type UnstatedTest = "thiamineLevel";
type Precaution = "pemetrexedSupplementation" | "tumourLysisRisk" | "crsMonitoring" | "bispecificStepUp" | "carTMonitoring" | "liveVaccines";
export type ScreenDimension = Dimension | UnstatedTest | Precaution;

export type ScreenRule = {
  /** The test or precaution in words. */
  test: string;
  /** The drugs that call for it. */
  drugs: readonly string[];
  basis: string;
  sources: readonly string[];
  /** Read from a systemic label: not asked for a drug the option applies to the skin. */
  systemicOnly?: boolean;
} & (
  | { dimension: Dimension | UnstatedTest }
  | { dimension: Precaution; precaution: (patient: Situation, parents: ReadonlyMap<string, string> | undefined, drugs: readonly string[]) => string }
);

export type RequiredScreen = {
  option: string;
  dimension: ScreenDimension;
  test: string;
  /** The option's drugs that call for it. */
  drugs: string[];
  detail: string;
  basis: string;
  sources: readonly string[];
};

const dailymed = (setid: string) => `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setid}`;

/**
 * Anticancer drugs the interaction table (src/data/interactions.ts) rates a known QT risk: a QT warning on the US label,
 * or CredibleMeds' known risk. A possible risk alone (oxaliplatin, tamoxifen) does not call for a baseline ECG here.
 */
export const QT_SCREENED: readonly string[] = [...new Set([
  ...agents.filter(a => a.props.qt === "known" && !a.external).map(a => a.id), ...QT_START_THRESHOLD,
])].sort();

export const HBV_SCREENED: readonly string[] = [...ANTI_CD20, ...CAR_T, ...CD20_BISPECIFICS, ...BTK_INHIBITORS, ...ANTI_CD38];

// Board summaries group by dimension. Keep CAR T-cell preparation, bispecific step-up
// dosing and tebentafusp monitoring separate so one product's instructions cannot replace another's.
const carTLabels = [
  "9b70606e-b99c-4272-a0f1-b5523cce0c59", // Yescarta
  "594bb413-af3b-4b97-afb3-bfe2b174f2ed", // Breyanzi
  "a16108c2-7ca7-45af-965e-54bda4713022", // Tecartus
  "aad3ba54-dfd3-4cb3-9e2b-c5ef89559189", // Kymriah
  "7d040b91-3fb8-41db-ba7f-60a36f06e2c2", // Carvykti
  "b90c1fe7-f5cc-464e-958a-af36e9c26d7c", // Abecma
].map(dailymed);

/**
 * Baseline QTc start limit in milliseconds for drugs whose US label bars starting below the 480 ms band:
 * `QT_START_LIMIT_MS` from patient-safety.ts, plus revumenib (Revuforj, DailyMed 6eb3cdbc-0e74-477d-82d6-3bb172d3f63f:
 * "Do not initiate REVUFORJ in patients with QTcF > 450 msec.").
 */
const qtcStartLimitMs = (drug: string): number | undefined =>
  QT_START_LIMIT_MS[drug] ?? (drug === "revumenib" ? 450 : undefined);

export const PRETREATMENT_SCREENS: readonly ScreenRule[] = [
  {
    dimension: "dpydStatus", test: "DPYD genotype", drugs: FLUOROPYRIMIDINES, systemicOnly: true,
    basis: "The US labels of capecitabine and fluorouracil carry a boxed warning of serious adverse reactions or death with complete DPD deficiency, and say: \"Test patients for genetic variants of DPYD prior to initiating\" treatment \"unless immediate treatment is necessary\" (Xeloda; fluorouracil injection; DailyMed, read 2026-12-12).",
    sources: [dailymed("e702d84d-7162-4751-bf37-d724cc7e45a5"), dailymed("1daf714b-704c-4bcc-b6e0-6f0eb2bfe66b")],
  },
  {
    dimension: "hbvStatus", test: "hepatitis B serology: surface antigen (HBsAg) and core antibody (anti-HBc)", drugs: HBV_SCREENED,
    basis: "The rituximab labels say: \"Screen all patients for HBV infection by measuring HBsAg and anti-HBc before initiating treatment\"; the CAR T-cell labels ask for HBV screening before cells are collected (Rituxan Hycela, Yescarta; DailyMed, read 2026-12-12). The ASCO provisional clinical opinion (Hwang and colleagues, J Clin Oncol 2020) tests everyone anticipating systemic anticancer therapy for HBsAg, anti-HBc and anti-HBs, without delaying treatment; B-cell and plasma-cell directed drugs and BTK inhibitors are where a missed infection matters most.",
    sources: [dailymed("3e5b7e82-f018-4eaf-ae78-d6145a906b20"), dailymed("9b70606e-b99c-4272-a0f1-b5523cce0c59"), "https://doi.org/10.1200/JCO.20.01757"],
  },
  {
    dimension: "cardiacFunction", test: "left ventricular ejection fraction, LVEF, by echocardiogram or MUGA scan", drugs: [...ANTHRACYCLINES, ...HER2_DIRECTED, ...LVEF_LABELLED],
    basis: "The labels ask for the left ventricular ejection fraction before the first dose: doxorubicin, \"Assess left ventricular ejection fraction (LVEF) before and regularly during and after treatment\"; trastuzumab, \"Assess left ventricular ejection fraction (LVEF) prior to initiation\"; trastuzumab emtansine, \"Assess LVEF prior to initiation\"; trametinib, \"Assess LVEF by echocardiogram or multigated acquisition (MUGA) scan before initiation of MEKINIST as a single agent or with dabrafenib\"; ripretinib, \"Assess ejection fraction by echocardiogram or MUGA scan prior to initiating QINLOCK\" (DailyMed, read 2026-12-12). The liposomal anthracyclines and mitoxantrone ask for it too (DailyMed, read 2026-12-12). Doxorubicin hydrochloride liposome injection: \"Assess left ventricular cardiac function prior to initiation of doxorubicin hydrochloride liposome injection and during and after treatment\". Mitoxantrone: \"All patients should have baseline quantitative evaluation of left ventricular ejection fraction (LVEF) using appropriate methodology (ex. Echocardiogram, multi-gated radionuclide angiography (MUGA), MRI, etc.)\". Vyxeos, the liposomal daunorubicin with cytarabine: \"VYXEOS treatment is not recommended in patients with LVEF that is less than normal\". No current US label of DaunoXome, the liposomal daunorubicin given on its own for Kaposi sarcoma, was found on DailyMed.",
    sources: [
      dailymed("00634b2b-4e48-4178-8877-28582af894ad"), dailymed("492dbdb2-077e-4064-bff3-372d6af0a7a2"), dailymed("23f3c1f4-0fc8-4804-a9e3-04cf25dd302e"),
      dailymed("0002ad27-779d-42ab-83b5-bc65453412a1"), dailymed("9f18e462-03dd-4296-a02a-a0577e3ee78d"),
      dailymed("cf25a018-e795-49e4-8533-a581f8366dd9"), dailymed("1634528a-30c5-4309-acc8-4c0293ae14ae"), dailymed("7ea701ce-e7d3-4349-a9c2-642a501d45c8"),
    ],
  },
  {
    dimension: "baselineQtc", test: "baseline ECG with QTc, and electrolytes", drugs: QT_SCREENED,
    basis: "These drugs prolong the QT interval (the interaction table: a US label warning or a CredibleMeds known risk). Ribociclib's label says \"Electrocardiograms (ECGs) should be assessed prior to initiation of treatment in all patients\", and pacritinib's asks for \"a baseline electrocardiogram (ECG), prior to starting VONJO\". Ribociclib requires QTcF below 450 ms. Vandetanib, quizartinib and revumenib are not started above 450 ms (\"Do not initiate REVUFORJ in patients with QTcF > 450 msec.\"), and pacritinib is avoided above 480 ms (Kisqali, Caprelsa, Vanflyta, Revuforj, Vonjo; DailyMed, read 2026-12-12 and 2026-12-24); for the others the board's QT gate can check nothing until a baseline QTc is known.",
    sources: [
      dailymed("aaeaef94-f3f5-4367-8ea2-b181d7be2da8"), dailymed("e5721cb8-4185-47b9-bbb3-1c587e558a03"),
      dailymed("29cdbcfe-497d-4e78-bb7b-2d4acafe8e86"), dailymed("6eb3cdbc-0e74-477d-82d6-3bb172d3f63f"),
      dailymed("4b5ab444-0e1a-4984-99db-76ad11a298ee"),
    ],
  },
  {
    // Methotrexate's renal function before the first dose (December 2026); a measured clearance settles it.
    dimension: "renalFunction", test: "creatinine clearance (Cockcroft-Gault) and serum creatinine", drugs: ["methotrexate"],
    basis: "The methotrexate injection label calls for monitoring renal function (5.6). For high-dose regimens it specifies \"Monitor serum creatinine, electrolytes, at baseline and at least daily during therapy\" (2.2). It says \"Methotrexate elimination is reduced in patients with renal impairment [creatinine clearance (CLcr) less than 90 mL/min, calculated using Cockcroft-Gault]\" (8.6) and \"Methotrexate can cause renal toxicity including irreversible acute renal failure.\" (5.6) (DailyMed, read 2026-12-12).",
    sources: [dailymed("a63364d5-4dfa-49d7-8a5e-c8959ae1d37a")],
  },
  {
    dimension: "pemetrexedSupplementation", test: "oral folic acid and vitamin B12 injections", drugs: ["pemetrexed"],
    precaution: () => "Before pemetrexed, confirm that oral folic acid and intramuscular vitamin B12 supplementation have started.",
    basis: "The Alimta label calls for both supplements starting a week before the first dose to reduce blood and digestive side effects (DailyMed, sections 2.4 and 5.1).",
    sources: [dailymed("f5a860f3-37ec-429c-ae04-9c88d7c55c08")],
  },
  {
    dimension: "tumourLysisRisk", test: "tumour lysis syndrome (TLS) risk assessment and prevention", drugs: ["venetoclax"],
    precaution: (patient, parents) => {
      const cll = ["match", "broader"].includes(cancerRelation(patient.cancer, "cll", parents));
      const schedule = cll ? "the 5-week dose ramp-up for CLL/SLL" : "the dose ramp-up for this regimen";
      return `Before venetoclax, assess tumour lysis syndrome (TLS) risk and plan hydration, uric acid control and blood tests during ${schedule}.`;
    },
    basis: "The Venclexta label calls for TLS risk assessment and prevention before the first dose. The dose increases gradually on a schedule that depends on the disease and treatment combination (DailyMed, sections 2.1 to 2.4).",
    sources: [dailymed("b118a40d-6b56-cee3-10f6-ded821a97018")],
  },
  {
    // Wave 22D: the Kimmtrak boxed warning, a standing precaution rather than a test result.
    dimension: "crsMonitoring", test: "monitoring for cytokine release syndrome (CRS) after the first three infusions", drugs: ["tebentafusp"],
    precaution: () => "Before tebentafusp, plan the first three infusions in an appropriate healthcare setting, with monitoring for at least 16 hours after each and immediate access to medications and resuscitative equipment to manage cytokine release syndrome (CRS).",
    basis: "The Kimmtrak label carries a boxed warning: \"Cytokine Release Syndrome (CRS), which may be serious or life-threatening, occurred in patients receiving KIMMTRAK. Monitor for at least 16 hours following first three infusions and then as clinically indicated\". It says (2.2): \"Administer the first three infusions of KIMMTRAK in an appropriate healthcare setting by intravenous infusion over 15-20 minutes. Monitor patients during the infusion and for at least 16 hours after the infusion is complete.\" and (5.1): \"Ensure that healthcare providers administering KIMMTRAK have immediate access to medications and resuscitative equipment to manage CRS.\" (DailyMed, read 2026-12-12).",
    sources: [dailymed("24a49f57-d2fc-4ffe-9eb1-fe0460c6b067")],
  },
  {
    dimension: "bispecificStepUp", test: "bispecific antibody step-up dosing and CRS and ICANS monitoring", drugs: CD20_BISPECIFICS,
    precaution: (_patient, _parents, drugs) => [
      "Confirm the step-up dosing schedule and where the team will monitor and treat cytokine release syndrome (CRS) and neurological toxicity, including ICANS.",
      drugs.includes("epcoritamab") && "For epcoritamab, assess whether monitoring at the first full dose should be in hospital or as an outpatient.",
      drugs.includes("glofitamab") && "For glofitamab, confirm obinutuzumab pretreatment and hospital monitoring during and for 24 hours after the first step-up infusion.",
    ].filter(Boolean).join(" "),
    basis: "The Epkinly, Columvi and Lunsumio labels specify step-up dosing to reduce the risk of CRS and monitoring for neurological toxicity, including ICANS. The schedule and observation requirements depend on the product and indication.",
    sources: [dailymed("d7836711-b677-412d-bf2d-0f7c8444103a"), dailymed("3516e753-f064-4d30-9bd5-e3f2e143f75d"), dailymed("2ef0cf38-101c-4681-98fe-c05dc9ead443")],
  },
  {
    dimension: "carTMonitoring", test: "CAR T-cell monitoring and readiness to treat CRS and ICANS", drugs: CAR_T,
    precaution: () => "Before infusion, confirm that the team can monitor and promptly treat cytokine release syndrome (CRS) and neurological toxicity, including ICANS.",
    basis: "The US CAR T-cell labels warn of serious cytokine release syndrome and neurological toxicity. Confirm the observation plan for the chosen product.",
    sources: carTLabels,
  },
  {
    dimension: "liveVaccines", test: "live vaccine timing before lymphodepleting chemotherapy", drugs: CAR_T,
    precaution: (_patient, _parents, drugs) => "Review vaccination dates. Avoid live virus vaccines for at least 6 weeks before lymphodepleting chemotherapy starts, during CAR T-cell treatment and until immune recovery."
      + (drugs.includes("tisagenlecleucel") ? " For tisagenlecleucel, this precaution applies to all live vaccines." : ""),
    basis: "The US labels advise against live virus vaccines from at least 6 weeks before lymphodepletion through immune recovery. Kymriah specifies live vaccines.",
    sources: carTLabels,
  },
  {
    dimension: "thiamineLevel", test: "thiamine (vitamin B1) level", drugs: ["fedratinib"],
    basis: "The fedratinib label carries a boxed warning of encephalopathy, including Wernicke's, and says: \"Assess thiamine levels in all patients prior to starting INREBIC. Do not start INREBIC in patients with thiamine deficiency; replete thiamine prior to treatment initiation.\" (Inrebic; DailyMed, read 2026-12-12). No patient fact the board reads records a thiamine level, so this screen is always asked.",
    sources: [dailymed("f0f55a2a-4e0c-4cba-8571-03e1424486d7")],
  },
];

/** Missing, blank or out-of-range measurements cannot settle a screen. */
function measured(v: number | string | undefined, max = Infinity): boolean {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 && n <= max;
}

/**
 * Whether the patient's statement on a dimension settles a screen for these drugs: every stated value cleared (no
 * safety gate acts on it), or every stated value one that a single gate acts on, and that gate acts on one of the drugs,
 * so it speaks. Mixed values, up to every value the dimension has, settle nothing.
 */
function settled(dimension: Dimension, values: readonly string[], drugs: readonly string[], patient: Situation, topical: readonly string[]): boolean {
  // "480 ms or below" spans 451–480 ms, so it cannot clear a drug whose label bars starting above 450 ms.
  if (dimension === "baselineQtc" && values.includes("qtc-480-or-below") && drugs.some(d => (qtcStartLimitMs(d) ?? Infinity) < 480)) return false;
  const gates = SAFETY_GATES.filter(g => g.dimension === dimension);
  if (values.every(v => !gates.some(g => g.when.includes(v)))) return true;
  return gates.some(g => values.every(v => g.when.includes(v)) && g.match(drugs, { cancer: patient.cancer ?? "", values, topical }) !== undefined);
}

/**
 * The option's standing precautions and any screens the patient's results and the option's evidence leave open.
 */
export function requiredScreensFor(o: DecisionOption, patient: Situation, cancerParents?: ReadonlyMap<string, string>, atoms?: AtomicValues): RequiredScreen[] {
  const drugs = optionDrugs(o);
  if (!drugs.length && !o.coAdministered?.length) return [];
  const topical = topicalDrugs(o);
  const regimens = o.coAdministered?.length ? safetyRegimens(o) : undefined;
  const possible = regimens ? [...new Set(regimens.flat())] : drugs;
  const out: RequiredScreen[] = [];
  let reads: Set<Dimension> | undefined;
  for (const rule of PRETREATMENT_SCREENS) {
    const found = possible.filter(d => rule.drugs.includes(d) && !(rule.systemicOnly && topical.includes(d)));
    if (!found.length) continue;
    const screen = { option: o.id, dimension: rule.dimension, test: rule.test, drugs: found, basis: rule.basis, sources: rule.sources };
    if ("precaution" in rule) {
      out.push({ ...screen, detail: rule.precaution(patient, cancerParents, found) });
      continue;
    }
    const dimension = rule.dimension;
    if (dimension === "baselineQtc" && measuredQtcMs(atoms) !== undefined) continue;
    if (dimension === "renalFunction" && measured(atoms?.creatinineClearanceMlMin)) continue;
    if (dimension === "cardiacFunction" && measured(atoms?.lvefPercent, 100)) continue;
    const unstated = dimension === "thiamineLevel";
    const stated = unstated ? undefined : patient[dimension] as readonly string[] | undefined;
    if (!unstated && stated?.length && settled(dimension, stated, found, patient, topical)) continue;
    reads ??= optionReads(o, cancerParents);
    if (!unstated && reads.has(dimension)) continue;
    const exposure = found.every(d => drugs.includes(d))
      ? `${o.label} gives ${found.join(", ")}; `
      : dimension === "dpydStatus" && regimens?.every(r => r.some(d => found.includes(d)))
        ? `Every permitted chemotherapy regimen includes ${found.join(" or ")}. `
        : `If the chosen regimen includes ${found.join(" or ")}, `;
    const below480 = dimension === "baselineQtc" ? found.filter(d => (qtcStartLimitMs(d) ?? Infinity) < 480) : [];
    out.push({
      ...screen,
      detail: stated?.length
        ? below480.length && stated.every(v => v === "qtc-480-or-below")
          ? `${exposure}baseline QTc is stated only as 480 ms or below, which does not confirm it is within the ${Math.min(...below480.map(d => qtcStartLimitMs(d)!))} ms start limit for ${below480.join(", ")}. Confirm the measured QTc in milliseconds before the first dose.`
          : `${exposure}${rule.test} is stated only as ${stated.map(v => safetyFactValue(dimension as Dimension, v)).join(" or ")}, which is not a result. Test before the first dose.`
        : dimension === "baselineQtc" && implausibleQtcMs(atoms) !== undefined
          ? `${exposure}the QTc given (${implausibleQtcMs(atoms)}) is outside the range a QTc in milliseconds can take, so ${rule.test} is not known. Check the ECG before the first dose.`
          : `${exposure}${rule.test} is not ${unstated ? "recorded" : "stated"}. Test before the first dose.`,
    });
  }
  return out;
}
