import type { Situation } from "@/lib/reasoning/situation";

// Hormone therapy (ADT) is background in every comparison here. A dimension left open includes both values.
export const PROSTATE: Situation = { cancer: "prostate" };
export const MHSPC: Situation = { ...PROSTATE, prostateDiseaseState: ["mhspc"] };
export const HIGH_VOLUME: Situation = { ...MHSPC, metastaticVolume: ["high"] };
export const LOW_VOLUME: Situation = { ...MHSPC, metastaticVolume: ["low"] };
export const DE_NOVO: Situation = { ...MHSPC, mhspcPresentation: ["de-novo"] };
export const LATITUDE: Situation = { ...DE_NOVO, latitudeRisk: ["high"] };
// CHAARTED's synchronous disease was metastatic at diagnosis; metachronous followed earlier local treatment.
export const SYNCHRONOUS_LOW_VOLUME: Situation = { ...LOW_VOLUME, mhspcPresentation: ["de-novo"] };
export const METACHRONOUS_LOW_VOLUME: Situation = { ...LOW_VOLUME, mhspcPresentation: ["metachronous"] };

// Castration-resistant disease after a hormone-pathway drug. Trials differ on taxane exposure and timing.
export const MCRPC: Situation = { ...PROSTATE, prostateDiseaseState: ["mcrpc"] };
export const AFTER_ARPI: Situation = { ...MCRPC, priorArpi: ["given"] };
export const CARD: Situation = { ...AFTER_ARPI, priorTaxane: ["given"], arpiProgression: ["within-12-months"] };
export const BRCA_ATM: Situation = { ...AFTER_ARPI, hrrAlteration: ["brca1-brca2-atm"] };
export const PSMA_AFTER_TAXANE: Situation = { ...AFTER_ARPI, priorTaxane: ["given"], psmaPet: ["positive"] };
export const PSMA_BEFORE_TAXANE: Situation = { ...AFTER_ARPI, priorTaxane: ["not-given"], psmaPet: ["positive"] };
// TheraP's abstract states PSMA-positive castration-resistant disease with cabazitaxel next; prior hormone-pathway drugs were allowed.
export const THERAP: Situation = { ...MCRPC, psmaPet: ["positive"] };
