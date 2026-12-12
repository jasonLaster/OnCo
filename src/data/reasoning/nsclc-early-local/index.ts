import { claims } from "./claims";
import { decisions } from "./decision";

const card = (card: string, ...claims: string[]) => ({ tool: "lung-early-stage", card, claims });

/** NG122 practice guidance. The resection slice retains the trial results, numeric inputs and perioperative card. */
export const nsclcEarlyLocal = {
  claims, decisions, bindings: [], cohorts: [], defeaters: [], inputs: [],
  consumers: [
    card("lobectomy-offer", "nsclc-ng122-lung-function-thresholds", "nsclc-ng122-lobectomy"),
    card("sublobar-or-sabr", "nsclc-ng122-sublobar-or-sabr"),
    card("sabr-if-declining-surgery", "nsclc-ng122-sabr"),
    card("assessed-by-both", "nsclc-ng122-thoracic-team"),
    card("pet-ct-first", "nsclc-ng122-pet-ct"),
    card("stop-smoking", "nsclc-ng122-smoking"),
    card("team", "nsclc-ng122-nurse", "nsclc-ng122-thoracic-team"),
    // These add to the threshold and drug claims already attached in nsclc-resected.
    card("chemoradiotherapy-if-declining-surgery", "nsclc-ng122-chemoradiotherapy"),
    card("chemoradiotherapy-then-durvalumab", "nsclc-ng122-chemoradiotherapy"),
    card("radical-radiotherapy-alternative", "nsclc-ng122-radical-rt"),
    card("predicted-postop-low", "nsclc-ng122-lung-assessment"),
    card("lung-function-tests", "nsclc-ng122-lung-assessment"),
    card("thoracoscore-consent", "nsclc-ng122-operative-risk"),
  ],
};
