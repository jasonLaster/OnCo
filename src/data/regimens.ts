import { siteContentData } from "@/lib/convex-site";

/**
 * Regimen library: named chemotherapy, immunotherapy and targeted-therapy regimens with components, doses,
 * days, cycle length, cycle count, setting, intent, emetogenicity and G-CSF need.
 *
 * Side data (not entities). `drugId` on a component and every `cancers` / `trials` / `drugs` id must resolve in
 * the graph; `validateRegimens()` in src/lib/regimens.ts throws at build time if one does not. A component with
 * no product record (radiotherapy) carries a name only; the supportive and older cytotoxic drugs that once did
 * (leucovorin, prednisone, dexamethasone, capecitabine, dacarbazine, cytarabine, daunorubicin, fludarabine) now
 * have records and are linked. A component naming two alternatives links the first and lists the second in `drugs`.
 *
 * Doses are the published protocol or label doses for a typical adult; they are reference values, not
 * prescriptions. Every regimen cites the pivotal publication (DOI) or the NCCN guideline that lists it.
 * Emetogenicity follows the NCCN Antiemesis / MASCC-ESMO classification of the most emetogenic component
 * (high = >90% risk without prophylaxis, moderate 30-90%, low 10-30%, minimal <10%). G-CSF follows the ASCO
 * 2015 / NCCN febrile-neutropenia risk bands: "recommended" when the regimen's FN risk is above 20% or the
 * protocol mandates it, "consider" for 10-20% with patient risk factors, "not routine" below 10%.
 */
export type Route = "IV" | "PO" | "SC" | "IT" | "Intravesical" | "RT";

export type RegimenComponent = {
  name: string;
  /** Product id in the corpus, when one exists. */
  drugId?: string;
  dose: string;
  route: Route;
  /** Days of the cycle on which this component is given (1-based). */
  days: number[];
  /** Continuous infusion length in hours, starting on the first listed day. */
  infusionHours?: number;
  note?: string;
};

export type Intent = "neoadjuvant" | "adjuvant" | "perioperative" | "chemoradiation" | "first line" | "later line" | "maintenance" | "induction" | "consolidation" | "conditioning" | "curative";

export type Emetogenicity = "minimal" | "low" | "moderate" | "high";

export type Gcsf = "recommended" | "consider" | "not routine" | "built in";

export type Regimen = {
  id: string;
  name: string;
  aka?: string[];
  cancers: string[];
  /** Clinical setting, in the words a protocol would use. */
  setting: string;
  intent: Intent;
  cycleDays: number;
  /** "6", "4 then surgery", "until progression", "12 (6 months)". */
  cycles: string;
  components: RegimenComponent[];
  emetogenicity: Emetogenicity;
  gcsf: Gcsf;
  /** Trial ids in the corpus that established the regimen. */
  trials?: string[];
  /** Product ids the regimen is the same thing as, or is built on, beyond the components (e.g. the FOLFOX record). */
  drugs?: string[];
  source: { label: string; url: string };
  notes?: string[];
  asOf: string;
};

const _data = siteContentData<{
  regimens: Regimen[];
}>("guideline/regimens");

export const regimens: Regimen[] = _data.regimens;
