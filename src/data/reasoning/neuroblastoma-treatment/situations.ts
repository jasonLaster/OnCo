import type { Situation } from "@/lib/reasoning/situation";

export const cancer = "neuroblastoma";
export const all: Situation = { cancer };
const setting = (value: NonNullable<Situation["nblSetting"]>[number]): Situation => ({ cancer, nblSetting: [value] });
const high = (phase: NonNullable<Situation["nblPhase"]>[number]): Situation => ({ ...setting("high"), nblPhase: [phase] });

export const infant = setting("infant");
export const local = setting("local");
export const intermediate = setting("intermediate");
export const induction = high("induction");
export const consolidation = high("consolidation");
export const immunotherapy = high("immunotherapy");
export const maintenance: Situation = { ...high("after-antibody"), nblPostAntibodyResponse: ["partial-or-better"] };
export const relapse = setting("relapse");
