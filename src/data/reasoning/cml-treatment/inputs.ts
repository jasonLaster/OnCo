import type { ModelInputInput } from "@/lib/reasoning/argument";
import { id } from "./cohorts";

function rates(key: string, label: string, ...values: number[]): ModelInputInput {
  return { id: id("input-" + key), use: "cml-treatment-decision", label, values, basis: "claim", claim: id(key) };
}

export const inputs = [
  rates("iris-os", "Estimated ten-year survival on first-line imatinib (%)", 83.3),
  rates("dasision-effusion", "Pleural effusion on dasatinib and imatinib (%)", 28, 0.8),
  rates("enestnd-cv", "Cardiovascular events on nilotinib at the lower and higher dose and on imatinib (%)", 16.5, 23.5, 3.6),
  rates("bfore-mmr", "Cumulative major molecular response by five years on bosutinib and imatinib (%)", 73.9, 64.6),
  rates("asc4first-mmr", "Major molecular response at week 48 on asciminib and investigator-selected therapy (%)", 67.7, 49),
  rates("ascembl-96w", "Major molecular response at week 96 on later-line asciminib and bosutinib (%)", 37.6, 15.8),
  rates("pace-aoe", "Cumulative arterial occlusive events in chronic-phase PACE participants (%)", 31),
  rates("optic-response", "Response at twelve months in descending order of ponatinib starting dose (%)", 44.1, 29, 23.1),
  rates("asciminib-t315i", "Major molecular response among evaluable patients with T315I on asciminib (%)", 48.9),
  rates("asciminib-t315i-prior-ponatinib", "Major molecular response on asciminib for T315I with and without prior ponatinib (%)", 34.6, 68.4),
  rates("stim1-remission", "Molecular recurrence-free survival five years after stopping imatinib (%)", 38),
  rates("euro-ski-36m", "Maintaining major molecular response three years after stopping a kinase inhibitor (%)", 46),
];
