import type { Situation } from "@/lib/reasoning/situation";

/**
 * Testicular germ cell tumour evidence is held on `seminoma` and `non-seminoma`, never on `testicular` alone for an
 * option: germ cell neoplasia in situ, spermatocytic tumour and the sex cord-stromal tumours are also children of
 * `testicular`, and none of these treatments applies to them.
 */
export const tgct: Situation = { cancer: "testicular" };
const seminoma: Situation = { cancer: "seminoma" };
const nonSeminoma: Situation = { cancer: "non-seminoma" };

/** Stage I, after orchidectomy. */
export const stageOne: Situation = { ...tgct, tgctSetting: ["stage-i"] };
export const stageOneSeminoma: Situation = { ...seminoma, tgctSetting: ["stage-i"] };
export const stageOneNonSeminoma: Situation = { ...nonSeminoma, tgctSetting: ["stage-i"] };
/** The 111 study enrolled vascular invasion-positive stage I tumours. */
export const highRiskStageOne: Situation = { ...stageOneNonSeminoma, tgctLvi: ["present"] };
export const highRiskStageOneBleomycin: Situation = { ...highRiskStageOne, tgctBleomycin: ["suitable"] };
export const stageTwo: Situation = { ...seminoma, tgctSetting: ["stage-iia-iib"] };
/** SEMS enrolled retroperitoneal nodes of 1 to 3 cm. */
export const stageTwoSmallNodes: Situation = { ...stageTwo, tgctNodeSize: ["1-to-3cm"] };

const first = { tgctSetting: ["metastatic-first-line"] } satisfies Partial<Situation>;
export const good: Situation = { ...tgct, ...first, tgctIgcccg: ["good"] };
export const goodSeminoma: Situation = { ...seminoma, ...first, tgctIgcccg: ["good"] };
export const goodNonSeminoma: Situation = { ...nonSeminoma, ...first, tgctIgcccg: ["good"] };
export const intermediateSeminoma: Situation = { ...seminoma, ...first, tgctIgcccg: ["intermediate"] };
export const intermediateNonSeminoma: Situation = { ...nonSeminoma, ...first, tgctIgcccg: ["intermediate"] };
export const poorNonSeminoma: Situation = { ...nonSeminoma, ...first, tgctIgcccg: ["poor"] };
/** GETUG 13 randomised people whose markers fell too slowly after one cycle of BEP. */
export const slowDecline: Situation = { ...poorNonSeminoma, tgctMarkerDecline: ["unfavourable"] };

const bleomycin = { tgctBleomycin: ["suitable"] } satisfies Partial<Situation>;
export const goodBleomycin: Situation[] = [{ ...goodSeminoma, ...bleomycin }, { ...goodNonSeminoma, ...bleomycin }];
export const goodEither: Situation[] = [goodSeminoma, goodNonSeminoma];
export const intermediateSeminomaBleomycin: Situation = { ...intermediateSeminoma, ...bleomycin };
export const higherRiskNonSeminomaBleomycin: Situation[] = [
  { ...intermediateNonSeminoma, ...bleomycin }, { ...poorNonSeminoma, ...bleomycin },
];
export const slowDeclineBleomycin: Situation = { ...slowDecline, ...bleomycin };

/** The second-line study required a testis primary and an earlier complete response. */
export const relapsed: Situation = { ...tgct, tgctSetting: ["relapsed"], tgctFirstLineResponse: ["complete-response"] };
export const relapsedEither: Situation[] = [
  { ...seminoma, tgctSetting: ["relapsed"], tgctFirstLineResponse: ["complete-response"] },
  { ...nonSeminoma, tgctSetting: ["relapsed"], tgctFirstLineResponse: ["complete-response"] },
];
