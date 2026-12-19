import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { id } from "./cohorts";
import * as s from "./situations";

function contrast(population: Situation, intervention: InterventionItem[], comparator: InterventionItem[] = []) {
  return { population, intervention, comparator, comparatorKind: comparator.length ? "active" as const : "none" as const };
}

const optic = [{ kind: "drug", id: "ponatinib", qualifier: "45-mg-then-15-mg-on-response" }] satisfies InterventionItem[];
const lower = [{ kind: "strategy", id: "ponatinib-lower-starting-doses" }] satisfies InterventionItem[];
// Each comparison arm is a choice of one TKI, never a combination of all the listed drugs.
export const arms = {
  iris: contrast(s.first, ["imatinib"]),
  dasision: contrast(s.first, ["dasatinib"], ["imatinib"]),
  enestnd: contrast(s.first, ["nilotinib"], ["imatinib"]),
  bfore: contrast(s.first, ["bosutinib"], ["imatinib"]),
  asc4first: contrast(s.first, ["asciminib"], [{ kind: "strategy", id: "investigator-selected-first-line-tki" }]),
  imatinibStratum: contrast(s.first, ["asciminib"], ["imatinib"]),
  secondGeneration: contrast(s.first, ["asciminib"], [{ kind: "strategy", id: "first-line-second-generation-tki" }]),
  ascembl: contrast(s.ascembl, ["asciminib"], ["bosutinib"]),
  pace: contrast(s.previouslyTreated, ["ponatinib"]),
  optic: contrast(s.previouslyTreated, optic, lower),
  opticMutation: contrast(s.t315i, optic, lower),
  asciminib: contrast(s.t315i, [{ kind: "drug", id: "asciminib", qualifier: "t315i-monotherapy" }]),
  stim: contrast(s.stim, [{ kind: "observation", id: "monitor-after-stopping-imatinib" }]),
  euro: contrast(s.euro, [{ kind: "observation", id: "monitor-after-stopping-tki" }]),
};

function bind(arm: keyof typeof arms, endpoint: Endpoint, ...keys: string[]) {
  return keys.map(key => ({ result: id(key), ...arms[arm], endpoint }));
}

export const bindings = [
  ...bind("iris", "overall-survival", "iris-os"),
  ...bind("dasision", "objective-response", "dasision-mmr"),
  ...bind("dasision", "overall-survival", "dasision-os"),
  ...bind("dasision", "adverse-event", "dasision-effusion"),
  ...bind("enestnd", "objective-response", "enestnd-deep-5y", "enestnd-deep-10y"),
  ...bind("enestnd", "overall-survival", "enestnd-os"),
  ...bind("enestnd", "adverse-event", "enestnd-cv"),
  ...bind("bfore", "objective-response", "bfore-mmr"),
  ...bind("bfore", "overall-survival", "bfore-os"),
  ...bind("bfore", "adverse-event", "bfore-liver"),
  ...bind("asc4first", "objective-response", "asc4first-mmr"),
  ...bind("imatinibStratum", "objective-response", "asc4first-imatinib"),
  ...bind("secondGeneration", "objective-response", "asc4first-second-generation"),
  ...bind("ascembl", "objective-response", "ascembl-24w", "ascembl-96w"),
  ...bind("ascembl", "overall-survival", "ascembl-os"),
  ...bind("ascembl", "treatment-discontinuation", "ascembl-stop"),
  ...bind("ascembl", "adverse-event", "ascembl-severe"),
  { result: "40334072-ae-stop", ...arms.ascembl, endpoint: "treatment-discontinuation" },
  { result: "40334072-severe", ...arms.ascembl, endpoint: "adverse-event" },
  ...bind("pace", "objective-response", "pace-mmr"),
  ...bind("pace", "overall-survival", "pace-os"),
  ...bind("pace", "adverse-event", "pace-aoe"),
  ...bind("optic", "objective-response", "optic-response"),
  ...bind("opticMutation", "objective-response", "optic-t315i"),
  ...bind("asciminib", "objective-response", "asciminib-t315i", "asciminib-t315i-prior-ponatinib"),
  ...bind("stim", "recurrence-free-survival", "stim1-remission"),
  ...bind("euro", "recurrence-free-survival", "euro-ski-24m"),
  ...bind("euro", "objective-response", "euro-ski-36m"),
] satisfies ResultBindingInput[];
