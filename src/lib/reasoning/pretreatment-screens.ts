import { agents } from "@/data/interactions";
import type { DecisionOption } from "./decision";
import {
  ANTHRACYCLINES, ANTI_CD20, ANTI_CD38, BTK_INHIBITORS, CAR_T, CD20_BISPECIFICS, FLUOROPYRIMIDINES, HER2_DIRECTED, QT_START_THRESHOLD, optionDrugs,
  optionReads,
} from "./patient-safety";
import type { Dimension, Situation } from "./situation";

/**
 * PRE-TREATMENT SCREENS: A SAFETY TEST NOBODY HAS STATED.
 *
 * The safety gates (patient-safety.ts) act on a fact the patient states: a DPYD poor metaboliser, a positive hepatitis
 * B surface antigen, a reduced ejection fraction, a QTc above 480 ms. When the fact is not stated, the gate is silent,
 * and silence reads as safe. This module names, for each option, the screens its drugs' labels or guidelines ask for
 * before the first dose that the patient's description leaves open, so that the board can say "test this first".
 *
 * A screen is a side channel. It never changes an option's verdict, eligibility or place in the ranking, and it is not
 * a missing dimension of the evidence (`nextTests` stays the evidence's). It disappears once the patient states any
 * value on the dimension: a cleared value (normal metaboliser, not infected, preserved ejection fraction, QTc at most
 * 480 ms) ends it, and an abnormal one hands it to the gate. An option whose own evidence is written on the dimension
 * is decided there, so it asks no screen.
 *
 * Each rule's text names only its own test, so one screen never answers for another.
 */

export type ScreenRule = {
  dimension: Dimension;
  /** The test in words. */
  test: string;
  /** The drugs that call for it. */
  drugs: readonly string[];
  basis: string;
  sources: readonly string[];
};

export type RequiredScreen = {
  option: string;
  dimension: Dimension;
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

export const PRETREATMENT_SCREENS: readonly ScreenRule[] = [
  {
    dimension: "dpydStatus", test: "DPYD genotype (dpydStatus)", drugs: FLUOROPYRIMIDINES,
    basis: "The US labels of capecitabine and fluorouracil carry a boxed warning of serious adverse reactions or death with complete DPD deficiency, and say: \"Test patients for genetic variants of DPYD prior to initiating\" treatment \"unless immediate treatment is necessary\" (Xeloda; fluorouracil injection; DailyMed, read 2026-12-12).",
    sources: [dailymed("e702d84d-7162-4751-bf37-d724cc7e45a5"), dailymed("1daf714b-704c-4bcc-b6e0-6f0eb2bfe66b")],
  },
  {
    dimension: "hbvStatus", test: "hepatitis B serology: surface antigen (HBsAg) and core antibody (anti-HBc) (hbvStatus)", drugs: HBV_SCREENED,
    basis: "The rituximab labels say: \"Screen all patients for HBV infection by measuring HBsAg and anti-HBc before initiating treatment\"; the CAR T-cell labels ask for HBV screening before cells are collected (Rituxan Hycela, Yescarta; DailyMed, read 2026-12-12). The ASCO provisional clinical opinion (Hwang and colleagues, J Clin Oncol 2020) tests everyone anticipating systemic anticancer therapy for HBsAg, anti-HBc and anti-HBs, without delaying treatment; B-cell and plasma-cell directed drugs and BTK inhibitors are where a missed infection matters most.",
    sources: [dailymed("3e5b7e82-f018-4eaf-ae78-d6145a906b20"), dailymed("9b70606e-b99c-4272-a0f1-b5523cce0c59"), "https://doi.org/10.1200/JCO.20.01757"],
  },
  {
    dimension: "cardiacFunction", test: "left ventricular ejection fraction, LVEF, by echocardiogram or MUGA scan (cardiacFunction)", drugs: [...ANTHRACYCLINES, ...HER2_DIRECTED],
    basis: "The labels ask for the left ventricular ejection fraction before the first dose: doxorubicin, \"Assess left ventricular ejection fraction (LVEF) before and regularly during and after treatment\"; trastuzumab, \"Assess left ventricular ejection fraction (LVEF) prior to initiation\"; trastuzumab emtansine, \"Assess LVEF prior to initiation\" (DailyMed, read 2026-12-12).",
    sources: [dailymed("00634b2b-4e48-4178-8877-28582af894ad"), dailymed("492dbdb2-077e-4064-bff3-372d6af0a7a2"), dailymed("23f3c1f4-0fc8-4804-a9e3-04cf25dd302e")],
  },
  {
    dimension: "baselineQtc", test: "baseline ECG with QTc, and electrolytes (baselineQtc)", drugs: QT_SCREENED,
    basis: "These drugs prolong the QT interval (the interaction table: a US label warning or a CredibleMeds known risk). Ribociclib's label says \"Electrocardiograms (ECGs) should be assessed prior to initiation of treatment in all patients\", and both it and vandetanib's start treatment only below a QTcF of 450 ms (Kisqali, Caprelsa; DailyMed, read 2026-12-12); for the others the board's QT gate can check nothing until a baseline QTc is known.",
    sources: [dailymed("aaeaef94-f3f5-4367-8ea2-b181d7be2da8"), dailymed("e5721cb8-4185-47b9-bbb3-1c587e558a03")],
  },
];

/**
 * The screens one option still asks for: a rule whose drugs the option gives, on a dimension the patient states nothing
 * on and the option's own evidence is not written on.
 */
export function requiredScreensFor(o: DecisionOption, patient: Situation, cancerParents?: ReadonlyMap<string, string>): RequiredScreen[] {
  const drugs = optionDrugs(o);
  if (!drugs.length) return [];
  const out: RequiredScreen[] = [];
  let reads: Set<Dimension> | undefined;
  for (const rule of PRETREATMENT_SCREENS) {
    if ((patient[rule.dimension] as readonly string[] | undefined)?.length) continue;
    const found = drugs.filter(d => rule.drugs.includes(d));
    if (!found.length) continue;
    reads ??= optionReads(o, cancerParents);
    if (reads.has(rule.dimension)) continue;
    out.push({
      option: o.id, dimension: rule.dimension, test: rule.test, drugs: found, basis: rule.basis, sources: rule.sources,
      detail: `${o.id} gives ${found.join(", ")}; ${rule.test} is not stated. Test before the first dose.`,
    });
  }
  return out;
}
