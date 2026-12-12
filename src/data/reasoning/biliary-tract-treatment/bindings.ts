import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { SituationOrUnion } from "@/lib/reasoning/situation";
import { amplified, ductOrGallbladder, fgfr, fightAll, first, gemcis, high, idh, second } from "./situations";

const gc = ["gemcitabine", "cisplatin"];
export const arms = {
  abc02: { intervention: gc, comparator: ["gemcitabine"] },
  topaz: { intervention: ["durvalumab", ...gc], comparator: gc, regimen: "gemcis-then-durvalumab-or-placebo-alone" },
  keynote: { intervention: ["pembrolizumab", ...gc], comparator: gc, regimen: "pembrolizumab-or-placebo-with-gemcis-gemcitabine-can-continue" },
  abc06: { intervention: ["folfox"], comparator: [], regimen: "active-symptom-control-in-both-arms" },
  claridhy: { intervention: ["ivosidenib"], comparator: [] },
  fight: { intervention: ["pemigatinib"], comparator: [] },
  herizon: { intervention: ["zanidatamab"], comparator: [] },
};

const bind = (trial: keyof typeof arms, population: SituationOrUnion, comparatorKind: ResultBindingInput["comparatorKind"]) =>
  (endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] =>
    ids.map(id => ({ result: "btc-" + id, population, endpoint, comparatorKind, ...arms[trial] }));
const topaz = bind("topaz", ductOrGallbladder(first), "active");
const keynote = bind("keynote", ductOrGallbladder(first), "active");
const abc06 = bind("abc06", second, "observation");
const claridhy = bind("claridhy", idh, "placebo");
const os = "overall-survival";

export const bindings: ResultBindingInput[] = [
  ...bind("abc02", gemcis, "active")(os, "abc02-os"),
  ...topaz(os, "topaz-os-primary", "topaz-os-update", "topaz-os"),
  ...topaz("adverse-event", "topaz-safety"),
  ...keynote(os, "keynote-os-primary", "keynote-os"),
  ...keynote("adverse-event", "keynote-safety"),
  ...abc06(os, "abc06-os"),
  ...abc06("adverse-event", "abc06-safety"),
  ...claridhy("progression-free-survival", "claridhy-pfs"),
  ...claridhy("adverse-event", "claridhy-safety"),
  ...claridhy(os, "claridhy-os", "claridhy-rpsft"),
  ...bind("fight", fightAll, "none")("treatment-discontinuation", "fight-stop"),
  ...bind("fight", fgfr, "none")(os, "fight-os"),
  ...bind("herizon", ductOrGallbladder(amplified), "none")("adverse-event", "herizon-safety"),
  ...bind("herizon", ductOrGallbladder(high), "none")(os, "herizon-high-os"),
  ...bind("fight", fgfr, "none")("objective-response", "fight-orr"),
  ...bind("herizon", ductOrGallbladder(amplified), "none")("objective-response", "herizon-orr"),
  ...bind("herizon", ductOrGallbladder(high), "none")("objective-response", "herizon-high-orr"),
];
