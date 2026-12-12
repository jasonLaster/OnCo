import type { Situation } from "@/lib/reasoning/situation";

export const leukaemia: Situation = { cancer: "all-leukemia" };
const adultAges: NonNullable<Situation["allAge"]> = ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"];
const bCell: Situation = { ...leukaemia, allLineage: ["b-cell"] };

/** E1910: remission with no measurable residual disease, BCR::ABL1-negative, aged thirty to seventy. */
export const e1910: Situation = {
  ...bCell, allSetting: ["consolidation"], allPhStatus: ["ph-negative"], allMrd: ["negative"],
  allAge: ["30-to-31", "32-to-65", "66-to-70"],
};

/** PhALLCON and the imatinib comparisons: adults, not yet treated, Philadelphia positive. */
export const phFirst: Situation = { ...leukaemia, allSetting: ["newly-diagnosed"], allPhStatus: ["ph-positive"], allAge: adultAges };
/** The blinatumomab regimens target a B-cell marker. */
export const phFirstB: Situation = { ...phFirst, allLineage: ["b-cell"] };

export const relapsed: Situation = { ...bCell, allSetting: ["relapsed-refractory"], allAge: adultAges };
/** TOWER excluded Philadelphia-positive disease. */
export const relapsedPhNegative: Situation = { ...relapsed, allPhStatus: ["ph-negative"] };
/** ELIANA: aged three up to and including twenty-five. */
export const eliana: Situation = { ...bCell, allSetting: ["relapsed-refractory"], allAge: ["3-to-17", "18-to-24", "25"] };

const tCellFirst: Situation = { ...leukaemia, allLineage: ["t-cell"], allSetting: ["newly-diagnosed"] };
/** AALL0434: aged one to thirty-one. */
export const tYoung: Situation = { ...tCellFirst, allAge: ["1-to-2", "3-to-17", "18-to-24", "25", "26-to-29", "30-to-31"] };
/** UKALL14: aged twenty-five to sixty-five. */
export const tAdult: Situation = { ...tCellFirst, allAge: ["25", "26-to-29", "30-to-31", "32-to-65"] };
