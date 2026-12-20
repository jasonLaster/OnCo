import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { cartitude, cepheus, cohortC, eligible, imroz, ineligible, karmma, magnetismm, magnetismm32, majestec, majestec3, majestec9, perseus } from "./situations";

const rd = ["lenalidomide", "dexamethasone"];
const vrd = ["bortezomib", ...rd];
const vtd = ["bortezomib", "thalidomide", "dexamethasone"];
const dara = ["daratumumab"];
export const cilta = ["ciltacabtagene-autoleucel"];
export const ide = ["idecabtagene-vicleucel"];
export const tec = ["teclistamab"];
export const tecDara = ["teclistamab", "daratumumab"];
export const elra = ["elranatamab"];

function comparison(situation: Situation, intervention: string[], comparator: string[], regimen: string) {
  return { situation, intervention, comparator, regimen };
}
export const per = comparison(perseus, [...dara, ...vrd], vrd, "D-VRd then D-R vs VRd then R around transplant");
export const cas = comparison(eligible, [...dara, ...vtd], vtd, "D-VTd vs VTd around transplant");
export const isa = comparison(imroz, ["isatuximab", ...vrd], vrd, "Isa-VRd then Isa-Rd vs VRd then Rd");
export const cep = comparison(cepheus, [...dara, ...vrd], vrd, "D-VRd then D-Rd vs VRd then Rd");
export const maia = comparison(ineligible, [...dara, ...rd], rd, "D-Rd vs Rd");
// Physician's choice is a set of alternative regimens, not a single combination of all their drugs.
export const car = comparison(cartitude, cilta, [], "Cilta-cel strategy vs PVd or DPd");
export const kar = comparison(karmma, ide, [], "Ide-cel strategy vs one of five standard regimens");
export const maj3 = comparison(majestec3, tecDara, [], "Teclistamab plus daratumumab vs DPd or DVd");
export const maj9 = comparison(majestec9, tec, [], "Teclistamab vs PVd or Kd");
export const mag32 = comparison(magnetismm32, elra, [], "Elranatamab vs EPd, PVd or Kd");
export const infusedCar = { situation: cartitude, intervention: cilta };
export const infusedKar = { situation: karmma, intervention: ide };
export const maj9Single = { situation: majestec9, intervention: tec };
export const mag32Single = { situation: magnetismm32, intervention: elra };
export const maj = { situation: majestec, intervention: tec };
export const prior = { situation: cohortC, intervention: tec };
export const mag = { situation: magnetismm, intervention: elra };

function bind({ situation: population, ...arms }: typeof per | typeof maj, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  const comparatorKind = "comparator" in arms ? "active" : "none";
  return ids.map(result => ({ result, population, endpoint, comparatorKind, ...arms }));
}

const pfs = "progression-free-survival";
const os = "overall-survival";
const ae = "adverse-event";
export const bindings: ResultBindingInput[] = [
  ...bind(per, pfs, "mm-perseus-pfs-hr", "mm-perseus-pfs-48m"),
  ...bind(per, "complete-response-or-better", "mm-perseus-cr"),
  ...bind(per, "mrd-negativity", "mm-perseus-mrd"),
  ...bind(per, ae, "mm-perseus-sae"),
  ...bind(cas, "stringent-complete-response", "mm-cassiopeia-scr"),
  ...bind(isa, pfs, "mm-imroz-pfs-hr", "mm-imroz-pfs-60m"),
  ...bind(isa, "mrd-negative-complete-response", "mm-imroz-mrd-cr"),
  ...bind(isa, ae, "mm-imroz-sae"),
  ...bind(maia, pfs, "mm-maia-pfs-first", "mm-maia-pfs-updated", "mm-maia-pfs-median", "p174-maia-pfs-60m", "p174-maia-age"),
  ...bind(maia, os, "mm-maia-os-hr", "mm-maia-os-60m", "mm-maia-os-final", "mm-maia-os-median", "mm-maia-os-7y"),
  ...bind(maia, ae, "mm-maia-infection"),
  ...bind(cep, pfs, "mm-cepheus-pfs-hr"),
  ...bind(cep, "mrd-negative-complete-response", "mm-cepheus-mrd-cr"),
  ...bind(cep, ae, "mm-cepheus-neutropenia"),
  ...bind(car, pfs, "mm-cartitude-pfs-first", "mm-cartitude-pfs-updated"),
  ...bind(car, os, "mm-cartitude-os-first", "mm-cartitude-os-updated"),
  ...bind(infusedCar, ae, "mm-cartitude-crs", "mm-cartitude-icans", "mm-cartitude-palsy", "mm-cartitude-movement"),
  ...bind(kar, pfs, "mm-karmma-pfs-first", "mm-karmma-pfs-final", "mm-karmma-pfs-median"),
  ...bind(kar, os, "mm-karmma-os-interim"),
  ...bind(infusedKar, ae, "mm-karmma-crs"),
  ...bind(maj, "objective-response", "mm-majestec-orr"),
  ...bind(maj, pfs, "mm-majestec-pfs"),
  ...bind(maj, ae, "mm-majestec-infection", "mm-majestec-crs"),
  ...bind(prior, "objective-response", "mm-majestec-c-orr"),
  ...bind(prior, pfs, "mm-majestec-c-pfs"),
  ...bind(prior, ae, "mm-majestec-c-infection"),
  ...bind(mag, "objective-response", "mm-magnetismm-orr", "mm-magnetismm-orr-updated"),
  ...bind(mag, pfs, "mm-magnetismm-pfs"),
  ...bind(mag, os, "mm-magnetismm-os"),
  ...bind(mag, ae, "mm-magnetismm-infection", "mm-magnetismm-crs", "mm-magnetismm-infection-updated", "mm-magnetismm-crs-updated"),
  ...bind(maj3, pfs, "mm-majestec-3-pfs-hr", "mm-majestec-3-pfs-36m"),
  ...bind(maj3, os, "mm-majestec-3-os-36m"),
  ...bind(maj3, ae, "mm-majestec-3-sae", "mm-majestec-3-fatal-ae"),
  ...bind(maj9, pfs, "mm-majestec-9-pfs-hr", "mm-majestec-9-pfs-18m"),
  ...bind(maj9, os, "mm-majestec-9-os-hr"),
  ...bind(maj9, ae, "mm-majestec-9-infection"),
  ...bind(maj9Single, ae, "mm-majestec-9-crs"),
  ...bind(mag32, pfs, "mm-magnetismm-32-pfs-12m"),
  ...bind(mag32, ae, "mm-magnetismm-32-infection"),
  ...bind(mag32Single, ae, "mm-magnetismm-32-crs"),
];
