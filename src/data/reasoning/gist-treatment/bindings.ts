import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { id } from "./cohorts";
import * as s from "./situations";

// Keep the drug visible to the safety checks and distinguish schedules in direct comparisons.
const imatinib = (qualifier: string): InterventionItem[] => [{ kind: "drug", id: "imatinib", qualifier }];
export const one = imatinib("one-year");
export const three = imatinib("three-years");
export const six = imatinib("six-years");
export const standard = imatinib("400-mg-daily");
export const high = imatinib("400-mg-twice-daily");

function arms(population: Situation, intervention: InterventionItem[], comparator: InterventionItem[] = [],
  comparatorKind: ResultBindingInput["comparatorKind"] = "active") {
  return { population, intervention, comparator, comparatorKind };
}

const z9001 = arms(s.resected, one, [], "placebo");
const ssg = arms(s.resected, three, one);
const extend = arms(s.extension, six, three);
const dose = arms(s.first, high, standard);
// NAVIGATOR pooled untreated and previously treated people. Selection for the first-line
// option comes from the genotype and the guideline, not a first-line-only response estimate.
const advanced: Situation = { ...s.gist, gistSetting: [...s.first.gistSetting!, ...s.second.gistSetting!, ...s.later.gistSetting!] };
const navigator = arms({ ...advanced, gistGenotype: ["pdgfra-d842v"] }, ["avapritinib"], [], "none");
const voyager = arms(s.later, ["avapritinib"], ["regorafenib"]);
const sunitinib = arms(s.second, ["sunitinib"], [], "placebo");
const intrigue = arms(s.second, ["ripretinib"], ["sunitinib"]);
const grid = arms(s.later, ["regorafenib"], [], "placebo");
const invictus = arms(s.fourth, ["ripretinib"], [], "placebo");
const pfs = "progression-free-survival";
const os = "overall-survival";
const ae = "adverse-event";
const rfs = "recurrence-free-survival";
const ttp = "clinical-progression"; // Time to progression excludes death without documented progression.

function bind(contrast: ReturnType<typeof arms>, endpoint: Endpoint, ...keys: string[]) {
  return keys.map(key => ({ ...contrast, result: id(key), endpoint }));
}

export const bindings = [
  ...bind(z9001, rfs, "z9001-rfs"),
  ...bind(z9001, os, "z9001-os"),
  ...bind(z9001, ae, "z9001-ae"),
  ...bind(ssg, rfs, "ssg-rfs-early", "ssg-rfs"),
  ...bind(ssg, os, "ssg-os-early", "ssg-os", "ssg-os-rates"),
  ...bind(ssg, "treatment-discontinuation", "ssg-stop"),
  ...bind(extend, "disease-free-survival", "imadgist-dfs"),
  ...bind(extend, os, "imadgist-os"),
  ...bind(arms(s.first, ["imatinib"], [], "none"), "objective-response", "b2222-response"),
  ...bind(dose, pfs, "eortc-pfs", "s0033-pfs", "meta-pfs", "meta-interaction"),
  ...bind(dose, os, "s0033-os", "meta-os"),
  ...bind(dose, ae, "eortc-reduce", "s0033-ae"),
  ...bind(arms(s.nine, high, standard), pfs, "meta-exon9"),
  ...bind(navigator, "objective-response", "navigator-early", "navigator-response"),
  ...bind(navigator, pfs, "navigator-pfs"),
  ...bind(navigator, os, "navigator-os"),
  ...bind(arms(advanced, ["avapritinib"], [], "none"), ae, "navigator-severe"),
  ...bind(navigator, "treatment-discontinuation", "navigator-stop"),
  ...bind(navigator, ae, "navigator-cognitive", "navigator-bleeding"),
  ...bind(voyager, pfs, "voyager-pfs"),
  ...bind(voyager, os, "voyager-os"),
  ...bind(voyager, ae, "voyager-ae"),
  ...bind(sunitinib, ttp, "sunitinib-early", "sunitinib-median-early", "sunitinib-ttp", "sunitinib-median"),
  ...bind(sunitinib, pfs, "sunitinib-pfs"),
  ...bind(sunitinib, os, "sunitinib-os-early", "sunitinib-os"),
  ...bind(arms(s.second, ["sunitinib"], [], "none"), ae, "sunitinib-fatigue"),
  ...bind(intrigue, pfs, "intrigue-pfs", "intrigue-interaction"),
  ...bind({ ...intrigue, population: s.eleven(s.second) }, pfs, "intrigue-eleven"),
  ...bind({ ...intrigue, population: s.loop }, pfs, "intrigue-loop"),
  ...bind({ ...intrigue, population: s.pocket }, pfs, "intrigue-pocket"),
  ...bind(intrigue, os, "intrigue-os-early", "intrigue-os"),
  ...bind(intrigue, ae, "intrigue-ae-early", "intrigue-ae"),
  ...bind(grid, pfs, "grid-pfs"),
  ...bind(grid, os, "grid-os"),
  ...bind(grid, ae, "grid-ae"),
  ...bind(invictus, pfs, "invictus-pfs"),
  ...bind(invictus, os, "invictus-os"),
  ...bind(invictus, ae, "invictus-ae", "invictus-fatigue"),
] satisfies ResultBindingInput[];
