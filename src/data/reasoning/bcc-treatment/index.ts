import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

const cards: Record<string, string[]> = {
  "surgery-highest": ["sins-control", "retreatment", "excision"],
  "superficial-choice": ["alternatives", "dutch-control", "dutch-ranking", "imi-pdt", "imi-fu", "fu-pdt", "dutch-schedule", "cream-schedule", "short-course-clearance"],
  "nodular-not-superficial": ["pdt-nodular", "sins-control", "alternatives"],
  "high-risk-surgery": ["risk", "margin", "avoid-topicals", "review-scope"],
  "mohs-site": ["mohs-selection", "mohs-primary", "mohs-recurrent"],
  "mohs-day": ["mohs-time"],
  curettage: ["curettage", "risk", "community", "avoid-topicals"],
  "cure-priority": ["sins-control", "mohs-primary", "mohs-recurrent"],
  "cream-what-it-costs": ["sins-harms", "sins-control", "dutch-schedule", "cream-schedule"],
  cosmetic: ["imi-appearance", "pdt-appearance", "surgical-appearance"],
  "time-cost": ["sins-control", "mohs-time", "stitches", "dutch-schedule", "cream-schedule", "curettage"],
  radiotherapy: ["rt-recurrence", "rt-appearance", "rt-exclusions"],
  "no-treatment": ["observation", "watch-satisfaction"],
  immunosuppressed: ["immune", "transplant", "avoid-topicals"],
  "follow-up": ["new-primary", "follow"],
};

export const bccTreatment = {
  bindings, claims, cohorts, decisions, defeaters, inputs,
  consumers: Object.entries(cards).map(([card, ids]) => ({
    tool: "bcc-low-risk-treatment", card, claims: ids.map(id => "bcc-" + id),
  })),
};
