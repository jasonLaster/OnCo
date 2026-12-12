import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { npcId } from "./cohorts";
import * as s from "./situations";

export const radiotherapy: InterventionItem = { kind: "radiotherapy", id: "definitive-radiotherapy" };
const chemoradiotherapy: InterventionItem[] = ["gemcitabine", "cisplatin", radiotherapy];
const gp: InterventionItem[] = ["gemcitabine", "cisplatin"];
const observation: InterventionItem[] = [{ kind: "observation", id: "observation" }];

function active(intervention: InterventionItem[], comparator: InterventionItem[]) {
  return { intervention, comparator, comparatorKind: "active" as const };
}

function addedToPlacebo(drug: string) {
  return { intervention: [drug, ...gp], comparator: gp, comparatorKind: "placebo" as const };
}

export const arms = {
  int0099: active(["cisplatin", "fluorouracil", radiotherapy], [radiotherapy]),
  gem2012: active(chemoradiotherapy, ["cisplatin", radiotherapy]),
  continuum: active(["sintilimab", ...chemoradiotherapy], chemoradiotherapy),
  dipper: { intervention: ["camrelizumab"], comparator: observation, comparatorKind: "observation" as const },
  gem2011: active(gp, ["fluorouracil", "cisplatin"]),
  jupiter: addedToPlacebo("toripalimab"),
  captain: addedToPlacebo("camrelizumab"),
  rationale: addedToPlacebo("tislelizumab"),
  // NCT02611960: the investigator selected a single drug for each participant.
  keynote: active(["pembrolizumab"], [{ kind: "strategy", id: "investigator-choice-capecitabine-or-gemcitabine-or-docetaxel" }]),
  polaris: { intervention: ["toripalimab"], comparator: [] as InterventionItem[], comparatorKind: "none" as const },
};

const os: Endpoint = "overall-survival";
const pfs: Endpoint = "progression-free-survival";
const efs: Endpoint = "event-free-survival";
const rfs: Endpoint = "recurrence-free-survival";
const ae: Endpoint = "adverse-event";

function bind(arm: keyof typeof arms, population: Situation, endpoint: Endpoint, ...ids: string[]) {
  return ids.map(id => ({ result: npcId(id), population, endpoint, ...arms[arm] }));
}

export const bindings = [
  ...bind("int0099", s.locallyAdvanced, pfs, "int0099-pfs-3y"),
  ...bind("int0099", s.locallyAdvanced, os, "int0099-os-3y"),
  ...bind("gem2012", s.gemInduction, rfs, "gem2012-rfs-3y", "gem2012-rfs-hr"),
  ...bind("gem2012", s.gemInduction, os, "gem2012-os-early-hr", "gem2012-os-hr", "gem2012-os-5y"),
  ...bind("gem2012", s.gemInduction, ae, "gem2012-ae", "gem2012-late"),
  ...bind("continuum", s.highRisk, efs, "cont-efs-36m", "cont-efs-hr"),
  ...bind("continuum", s.highRisk, ae, "cont-ae", "cont-irae"),
  ...bind("dipper", s.afterCurative, efs, "dipper-efs-3y", "dipper-efs-hr"),
  ...bind("dipper", s.afterCurative, ae, "dipper-ae"),
  ...bind("gem2011", s.firstLine, pfs, "gem2011-pfs-median", "gem2011-pfs-hr"),
  ...bind("gem2011", s.firstLine, "treatment-discontinuation", "gem2011-stop"),
  ...bind("gem2011", s.firstLine, os, "gem2011-os-hr", "gem2011-os-median", "gem2011-os-5y"),
  ...bind("jupiter", s.firstLineAntibody, pfs, "jup-pfs-early-median", "jup-pfs-early-hr", "jup-pfs-median", "jup-pfs-hr"),
  ...bind("jupiter", s.firstLineAntibody, os, "jup-os-early-hr", "jup-os-hr", "jup-os-median"),
  ...bind("jupiter", s.firstLineAntibody, ae, "jup-irae"),
  ...bind("captain", s.firstLineAntibody, pfs, "cap-pfs-median", "cap-pfs-hr"),
  ...bind("captain", s.firstLineAntibody, ae, "cap-sae"),
  ...bind("captain", s.firstLineAntibody, os, "cap-os-hr", "cap-os-median", "cap-os-5y"),
  ...bind("rationale", s.firstLineAntibody, pfs, "r309-pfs-early-hr", "r309-pfs-median", "r309-pfs-hr"),
  ...bind("rationale", s.firstLineAntibody, os, "r309-os-hr", "r309-os-median"),
  ...bind("rationale", s.firstLineAntibody, ae, "r309-imae"),
  ...bind("keynote", s.afterPlatinum, os, "kn122-os-median", "kn122-os-hr"),
  ...bind("keynote", s.afterPlatinum, ae, "kn122-trae"),
  ...bind("polaris", s.afterPlatinum, "objective-response", "polaris-orr"),
  ...bind("polaris", s.afterPlatinum, pfs, "polaris-pfs"),
  ...bind("polaris", s.afterPlatinum, os, "polaris-os"),
] satisfies ResultBindingInput[];
