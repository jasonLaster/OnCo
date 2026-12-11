import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

export { resolveRectalCard } from "./inputs";

const tool = "colorectal-adjuvant-chemotherapy";
export const rectalNeoadjuvant = {
  bindings, claims, cohorts, decisions, defeaters, inputs,
  consumers: [
    { tool, card: "rectal-stage3-capox", claims: ["rectal-adjuvant-offer"] },
    { tool, card: "rectal-after-chemoradiotherapy", claims: ["rectal-after-crt-boundary"] },
    { tool, card: "stage1-rectal", claims: ["rectal-early-options"] },
  ],
};
