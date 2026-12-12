import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

const card = (card: string, ...ids: string[]) => ({
  tool: "gallbladder-polyp", card, claims: ids.map(id => `gbpolyp-${id}`),
});

export const gallbladderPolyp = {
  bindings, claims, cohorts, decisions, defeaters, inputs,
  consumers: [
    card("gone", "gone"),
    card("surgery-10mm", "operate", "pathology", "by-size", "bhatt"),
    card("reached-10", "reached", "after-growth"),
    card("surgery-6-9-risk", "operate-risk", "age", "ethnicity", "psc", "elmasry", "babu", "bhatt", "bridge", "no-trial"),
    card("follow-up", "watch-mid", "watch-small", "fit", "review", "by-size", "psc", "bridge", "no-trial"),
    card("no-follow-up", "discharge", "operate-risk", "crude", "yield", "by-size", "babu"),
    card("grew-2mm", "review", "growth"),
    card("symptoms", "symptoms", "pain"),
    card("clarify-shape", "operate-risk"),
    card("ultrasound", "ultrasound", "largest", "scope", "revision", "other-guidance"),
  ],
};
