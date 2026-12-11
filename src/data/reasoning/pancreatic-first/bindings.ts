import type { ResultBindingInput as Binding } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { ADJUVANT, BORDERLINE, LOCAL, MAINTENANCE, MET, OPERABLE, RESECTABLE, goodPS } from "./situations";

// WHO eligibility from the methods of PMC9437831, PMC11949205 and PMC8265386.
// Registry outcome clocks checked in NCT00844649, NCT04083235, NCT02919787,
// NCT03377491 and NCT02184195. A missing clock in an abstract stays not-stated.
// Drug arrays cannot distinguish a dose change, radiation or the timing of surgery.
const gem = ["gemcitabine"];
const nab = ["gemcitabine-nab-paclitaxel"];
const ff = ["folfirinox"];
const comparison = (population: Situation, intervention: string[], comparator: string[], comparatorKind: Binding["comparatorKind"] = "active") =>
  (endpoint: Binding["endpoint"], ...results: string[]): Binding[] =>
    results.map(result => ({ result, population, intervention, comparator, comparatorKind, endpoint }));

const p24 = comparison(goodPS(ADJUVANT), ff, gem);
const preopanc = comparison(goodPS(OPERABLE), gem, gem);
const p4 = comparison(goodPS(MET), ff, gem);
const mpact = comparison(MET, nab, gem); // Karnofsky ≥70, no ECOG conversion.
const napoli = comparison(goodPS(MET), ["nalirifox"], nab);
const polo = comparison(MAINTENANCE, ["olaparib"], [], "placebo");
const panova = comparison({ ...LOCAL, performanceStatus: ["0-1", "2"] }, ["optune", ...nab], nab);
const os = "overall-survival";
const ae = "adverse-event";

export const bindings: Binding[] = [
  ...p24(os, "panc-p24-os-early-hr", "panc-p24-os-early-median", "panc-p24-os-3y", "panc-p24-os-final-hr", "panc-p24-os-final-median", "panc-p24-os-5y"),
  ...p24("disease-free-survival", "panc-p24-dfs-early-hr", "panc-p24-dfs-early-median", "panc-p24-dfs-3y", "panc-p24-dfs-final-hr", "panc-p24-dfs-final-median", "panc-p24-dfs-5y"),
  ...p24(ae, "panc-p24-ae"),
  ...comparison({ ...ADJUVANT, performanceStatus: ["0-1", "2"] }, [...gem, "capecitabine"], gem)(
    os, "panc-espac4-os-primary-hr", "panc-espac4-os-primary-median", "panc-espac4-os-long-hr", "panc-espac4-os-long-median"),
  ...comparison({ ...ADJUVANT, performanceStatus: ["0-1", "2"] }, [...gem, "capecitabine"], gem)(ae, "panc-espac4-ae"),
  ...preopanc(ae, "panc-preopanc-sae"),
  ...preopanc(os, "panc-preopanc-os-primary-hr", "panc-preopanc-os-primary-median", "panc-preopanc-os-long-hr", "panc-preopanc-os-long-median", "panc-preopanc-os-5y"),
  ...comparison(goodPS(RESECTABLE), ff, [], "active")(os, "panc-norpact-os-18m"),
  // ESPAC5 has four strategies. This binding selects the FOLFIRINOX and immediate surgery arms.
  ...comparison(goodPS(BORDERLINE), ff, [], "active")(os, "panc-espac5-os-1y"),
  ...comparison(BORDERLINE, ff, [], "none")(os, "panc-alliance-os-18m"),
  ...panova(os, "panc-panova-os-hr", "panc-panova-os-median"),
  ...comparison({ ...LOCAL, performanceStatus: ["0-1", "2"] }, ["optune", ...nab], [], "none")(ae, "panc-panova-skin"),
  ...p4(os, "panc-p4-os-hr", "panc-p4-os-median"),
  ...comparison(goodPS(MET), ff, [], "none")(ae, "panc-p4-fever"),
  ...mpact(os, "panc-mpact-os-primary-hr", "panc-mpact-os-primary-median", "panc-mpact-os-long-hr", "panc-mpact-os-long-median"),
  ...mpact(ae, "panc-mpact-neuropathy"),
  ...napoli(os, "panc-napoli-os-hr", "panc-napoli-os-median"),
  ...napoli(ae, "panc-napoli-ae"),
  ...polo("progression-free-survival", "panc-polo-pfs-hr", "panc-polo-pfs-median"),
  ...polo(ae, "panc-polo-ae"),
  ...polo(os, "panc-polo-os-hr", "panc-polo-os-median"),
];
