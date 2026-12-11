import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { b51, clinicalResponse, downstaged, itc, n1, negativeSample, nodePositive, primary, primaryMastectomy, primaryN0, supremo } from "./situations";

// Keep the measured population and endpoint together for each result. The paper groups
// give the specific operations and fields, including which arms still had breast irradiation.
function bind(id: string, population: Situation, endpoint: Endpoint, comparatorKind: ResultBindingInput["comparatorKind"] = "active") {
  return { result: "axrt-" + id, population, endpoint, comparatorKind };
}

const regional = "invasive-breast-cancer-recurrence-free-interval";
const conservation: Situation = { ...primary, breastProcedure: ["conservation"] };
export const results = {
  z1071: bind("z1071", n1, "false-negative-rate", "none"),
  sentina: bind("sentina", clinicalResponse, "false-negative-rate", "none"),
  clip: bind("clip", nodePositive, "false-negative-rate", "none"),
  tad: bind("tad", { ...nodePositive, axillaryStagingMethod: ["targeted-axillary-dissection"] }, "false-negative-rate", "none"),
  barrio: bind("barrio", { ...negativeSample, axillaryStagingMethod: ["slnb-3plus-dual-tracer"] }, "axillary-recurrence", "none"),
  oma: bind("oma", downstaged, "axillary-recurrence", "none"),
  icaro: bind("icaro", itc, "axillary-recurrence", "none"),
  senomac: bind("senomac", { ...primaryN0, axillaryFinding: ["sentinel-1-2-macro"] }, "recurrence-free-survival"),
  sound: bind("sound", primaryN0, "distant-disease-free-survival"),
  insema: bind("insema", { ...primaryN0, breastProcedure: ["conservation"] }, "invasive-disease-free-survival"),
  b51: bind("b51", b51, regional),
  tnbc: bind("b51-tnbc", { ...b51, receptorStatus: ["triple-negative"] }, regional),
  rapchem: bind("rapchem", n1, "locoregional-recurrence", "none"),
  supremo: bind("supremo", supremo, "overall-survival", "observation"),
  local: bind("supremo-local", supremo, "local-recurrence", "observation"),
  ma20: bind("ma20", conservation, "disease-free-survival"),
  arm: bind("ma20-arm", conservation, "adverse-event"),
  eortc: bind("eortc", primary, "overall-survival"),
  dbcg: bind("dbcg", { ...primary, axillaryNodes: ["1-3", "4-or-more"] }, "overall-survival"),
  pmrt: bind("pmrt", { ...primaryMastectomy, axillaryNodes: ["1-3"], axillaryStagingMethod: ["alnd"] }, "breast-cancer-mortality", "observation"),
  nodes: bind("nodes", primary, "breast-cancer-mortality"),
};
export const bindings: ResultBindingInput[] = Object.values(results);
