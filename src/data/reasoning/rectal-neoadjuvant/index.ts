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
    // The NG151 lines these cards quote: information before and after rectal surgery (1.2.2, 1.2.4, 1.6.2, 1.6.4), the
    // 1.3.15 off-label note, and 1.2.1 on information about every treatment option.
    { tool, card: "rectal-lars", claims: ["rectal-preoperative-offer"] },
    { tool, card: "stoma-information", claims: ["rectal-preoperative-offer"] },
    { tool, card: "team", claims: ["rectal-after-crt-boundary"] },
    { tool, card: "rectal-off-label", claims: ["rectal-adjuvant-offer"] },
  ],
};
