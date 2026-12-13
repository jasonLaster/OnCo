import type { Situation } from "@/lib/reasoning/situation";

const setting = (...penileSetting: NonNullable<Situation["penileSetting"]>): Situation =>
  ({ cancer: "penile", penileHistology: ["squamous"], penileSetting });

export const superficial = setting("superficial");
export const glans = setting("invasive-glans");
export const extensive = setting("extensive");
export const primary = setting("superficial", "invasive-glans", "extensive");
export const low = setting("cn0-low");
export const intermediate = setting("cn0-intermediate");
export const staging = setting("cn0-intermediate", "cn0-high");
export const mobile = setting("mobile", "bulky-mobile");
export const bulky = setting("bulky-mobile", "fixed-or-pelvic");
export const advanced = setting("unresectable", "metastatic");
export const first: Situation = { ...advanced, penilePrior: ["none"] };
export const distantFirst: Situation = { ...first, penileSetting: ["metastatic"] };
export const afterPlatinum: Situation = { ...advanced, penilePrior: ["platinum", "platinum-and-checkpoint"] };
export const checkpointNaive: Situation = { ...advanced, penilePrior: ["none", "platinum"] };
export const msi: Situation = { ...advanced, penilePrior: ["platinum"], penileMarker: ["msi-high-or-dmmr"] };
export const tmb: Situation = { ...advanced, penilePrior: ["platinum"], penileMarker: ["tmb-high"] };
