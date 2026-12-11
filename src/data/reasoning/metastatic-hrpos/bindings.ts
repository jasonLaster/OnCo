import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { advanced, expressing, low, ultralow } from "./situations";

const pfs = "progression-free-survival";
const os = "overall-survival";
const initial: Situation = { ...advanced, phase: ["metastatic-first-line"] };
const subsequent: Situation = { ...advanced, phase: ["metastatic-later-line"] };

// The first-line trials isolate the CDK4/6 inhibitor on a common endocrine backbone.
// Active physician-choice arms vary by participant, so they have no single drug id.
function bind(population: Situation, intervention: string[], comparatorKind: "active" | "placebo",
  comparator: string[], results: Record<string, ResultBindingInput["endpoint"]>): ResultBindingInput[] {
  return Object.entries(results).map(([id, endpoint]) => ({
    result: "mhrpos-" + id, endpoint, population, intervention, comparatorKind, comparator,
  }));
}

export const bindings: ResultBindingInput[] = [
  ...bind(initial, ["ribociclib"], "placebo", [], { "ml2-os": os }),
  ...bind(initial, ["abemaciclib"], "placebo", [], { "m3-pfs": pfs, "m3-os": os }),
  ...bind(initial, ["palbociclib"], "placebo", [], { "pal2-pfs": pfs, "pal2-os": os, "pal2-recovered-os": os }),
  ...bind({ ...subsequent, esr1Mutation: ["mutated"] }, ["elacestrant"], "active", [], { "emerald-pfs": pfs }),
  // Relapse after adjuvant treatment could also qualify. These comparisons do not isolate the second metastatic line.
  ...bind({ ...advanced, pi3kAktPten: ["pik3ca-mutated", "akt1-or-pten-without-pik3ca"] },
    ["capivasertib", "fulvestrant"], "placebo", ["fulvestrant"], { "capi-pfs": pfs }),
  ...bind({ ...advanced, pi3kAktPten: ["pik3ca-mutated"] },
    ["alpelisib", "fulvestrant"], "placebo", ["fulvestrant"], { "solar-pfs": pfs, "solar-os": os }),
  ...bind(advanced, ["abemaciclib", "fulvestrant"], "placebo", ["fulvestrant"],
    { "post-pfs-primary": pfs, "post-pfs": pfs, "post-os": os }),
  ...bind(low, ["trastuzumab-deruxtecan"], "active", [], { "db04-pfs": pfs, "db04-os-primary": os, "db04-os": os, "db06-low-pfs": pfs }),
  ...bind(ultralow, ["trastuzumab-deruxtecan"], "active", [], { "db06-ultralow-pfs": pfs }),
  ...bind(expressing, ["trastuzumab-deruxtecan"], "active", [], { "db06-ild": "adverse-event" }),
  ...bind(subsequent, ["sacituzumab-govitecan"], "active", [],
    { "tropics-pfs": pfs, "tropics-os": os, "tropics-neutropenia": "adverse-event" }),
];
