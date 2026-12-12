import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { id } from "./cohorts";
import * as s from "./situations";

function comparison(population: Situation, intervention: InterventionItem[], comparator: InterventionItem[] = [],
  comparatorKind: ResultBindingInput["comparatorKind"] = "active") {
  return { population, intervention, comparator, comparatorKind };
}

const surgery: InterventionItem = { kind: "procedure", id: "retroperitoneal-resection" };
const radiation: InterventionItem = { kind: "radiotherapy", id: "retroperitoneal-radiotherapy" };
export const arms = {
  // The experimental arm was a policy assigning different regimens by histology.
  isg: comparison(s.local, [{ kind: "strategy", id: "histology-tailored-chemotherapy" }], ["epirubicin", "ifosfamide"]),
  strass: comparison(s.retro, [radiation, surgery], [surgery]),
  eortc: comparison(s.first, ["doxorubicin", "ifosfamide"], ["doxorubicin"]),
  lms: comparison(s.lms, ["doxorubicin", { kind: "drug", id: "trabectedin", qualifier: "combination-then-maintenance" }], ["doxorubicin"]),
  geddis: comparison(s.first, ["gemcitabine", "docetaxel"], ["doxorubicin"]),
  announce: comparison(s.first, ["doxorubicin", "olaratumab"], ["doxorubicin"]),
  palette: comparison(s.palette, ["pazopanib"], [], "placebo"),
  trab: comparison(s.previouslyTreated, ["trabectedin"], ["dacarbazine"]),
  eri: comparison(s.previouslyTreated, ["eribulin"], ["dacarbazine"]),
  spear: comparison(s.spear, ["afamitresgene-autoleucel"], [], "none"),
};
const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const response = "objective-response";
function bind(contrast: ReturnType<typeof comparison>, endpoint: Endpoint, ...keys: string[]) {
  return keys.map(key => ({ ...contrast, endpoint, result: id(key) }));
}

export const bindings = [
  ...bind(arms.isg, "disease-free-survival", "isg-early-dfs", "isg-dfs"),
  ...bind(arms.isg, os, "isg-os"),
  ...bind(arms.isg, ae, "isg-neutropenia"),
  ...bind(arms.strass, "recurrence-free-survival", "strass-rfs"),
  ...bind(arms.strass, ae, "strass-lymphopenia", "strass-serious"),
  ...bind({ ...arms.strass, population: s.retroLipo }, "recurrence-free-survival", "strexit-rfs"),
  ...bind(arms.eortc, os, "eortc-os"),
  ...bind(arms.eortc, pfs, "eortc-pfs"),
  ...bind(arms.eortc, response, "eortc-response"),
  ...bind(arms.eortc, ae, "eortc-fever"),
  ...bind(arms.lms, pfs, "lms-early-pfs", "lms-pfs"),
  ...bind(arms.lms, os, "lms-os", "lms-os-months"),
  ...bind(arms.lms, ae, "lms-fever"),
  ...bind(arms.geddis, pfs, "geddis-landmark", "geddis-pfs"),
  ...bind(arms.geddis, os, "geddis-os"),
  ...bind(arms.geddis, ae, "geddis-fatigue", "geddis-delay"),
  ...bind(arms.geddis, "treatment-discontinuation", "geddis-stop"),
  ...bind(arms.announce, os, "announce-os"),
  ...bind({ ...arms.announce, population: s.lms }, os, "announce-lms"),
  ...bind(arms.announce, ae, "announce-fever"),
  ...bind(arms.palette, pfs, "palette-pfs"),
  ...bind(arms.palette, os, "palette-os"),
  ...bind(arms.palette, ae, "palette-hypertension"),
  ...bind(arms.trab, pfs, "trab-pfs"),
  ...bind(arms.trab, os, "trab-interim-os", "trab-os"),
  ...bind(arms.trab, "treatment-discontinuation", "trab-stop"),
  ...bind(arms.trab, ae, "trab-ck"),
  ...bind(arms.eri, os, "eri-os"),
  ...bind(arms.eri, ae, "eri-severe"),
  ...bind({ ...arms.eri, population: s.laterLipo }, os, "eri-lipo-os"),
  ...bind({ ...arms.eri, population: s.laterLipo }, pfs, "eri-lipo-pfs"),
  ...bind({ ...arms.eri, population: s.laterLms }, os, "eri-lms-os"),
  ...bind({ ...arms.eri, population: s.laterLms }, pfs, "eri-lms-pfs"),
  ...bind({ ...arms.eri, population: s.laterLms }, ae, "eri-lms-severe"),
  ...bind(arms.spear, response, "spear-all"),
  ...bind({ ...arms.spear, population: s.synovial }, response, "spear-response"),
  ...bind(arms.spear, ae, "spear-crs", "spear-icans", "spear-neutropenia"),
  ...bind(arms.spear, os, "spear-os"),
] satisfies ResultBindingInput[];
