import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import { interventionKind, type InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { carrier, chemotherapy, endocrine, poems, positive, surveillance } from "./situations";

const strategy = (id: string): InterventionItem => ({ kind: "strategy", id });
const chemo = strategy("breast-chemotherapy");
const suppression = strategy("adjuvant-ovarian-suppression");
const routine = strategy("clinical-visits-and-mammography");
const intensive = strategy("intensive-systemic-surveillance");
function arms(situation: Situation, intervention: InterventionItem[], comparator: InterventionItem[] = []) {
  return { situation, intervention, comparator };
}
export const goserelin = arms(poems, ["goserelin", chemo], [chemo]);
export const triptorelin = arms(chemotherapy, ["triptorelin", chemo], [chemo]);
export const pooled = arms(chemotherapy, [strategy("gnrha-during-chemotherapy"), chemo], [chemo]);
export const pause = arms(positive, [strategy("temporary-endocrine-interruption")]);
export const pregnancy = arms(carrier, [{ kind: "observation", id: "pregnancy-after-treatment" }], [{ kind: "observation", id: "no-subsequent-pregnancy" }]);
export const tamoxifen = arms(endocrine, ["tamoxifen", suppression], ["tamoxifen"]);
export const exemestane = arms(endocrine, ["exemestane", suppression], tamoxifen.intervention);
export const scans = arms(surveillance, [intensive], [routine]);
// Cochrane designates clinical follow-up as the intervention, reversing the individual trials.
export const clinical = arms(surveillance, [routine], [intensive]);
export const mri = arms({ cancer: "breast-cancer", surveillanceContext: ["asymptomatic-curative-follow-up"] },
  [strategy("surveillance-breast-mri")], [strategy("mammography-alone")]);

export type Arms = ReturnType<typeof arms>;
function bind({ situation: population, ...treatments }: Arms, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  const observation = treatments.comparator.some(item => interventionKind(item) === "observation");
  return ids.map(id => ({
    result: "bsurv-" + id, population, endpoint, ...treatments,
    comparatorKind: !treatments.comparator.length ? "none" : observation ? "observation" : "active",
  }));
}

export const bindings: ResultBindingInput[] = [
  ...bind(goserelin, "premature-ovarian-insufficiency", "poems-failure"),
  ...bind(goserelin, "adverse-event", "poems-toxicity"),
  ...bind(goserelin, "pregnancy-rate", "poems-pregnancy-first", "poems-pregnancy"),
  ...bind(goserelin, "disease-free-survival", "poems-dfs-first", "poems-dfs", "poems-dfs-5y"),
  ...bind(goserelin, "overall-survival", "poems-os-first", "poems-os", "poems-os-5y"),
  ...bind(triptorelin, "menstrual-resumption", "promise-menses"),
  ...bind(triptorelin, "pregnancy-rate", "promise-pregnancy-first", "promise-pregnancy"),
  ...bind(triptorelin, "disease-free-survival", "promise-dfs-first", "promise-dfs"),
  ...bind(triptorelin, "overall-survival", "promise-os"),
  ...bind(pooled, "premature-ovarian-insufficiency", "ipd-poi"),
  ...bind(pooled, "overall-survival", "ipd-os"),
  ...bind(pooled, "pregnancy-rate", "ipd-pregnancy"),
  ...bind(pause, "breast-cancer-free-interval", "positive-3y", "positive-5y"),
  ...bind(pause, "live-birth", "positive-birth"),
  ...bind(pregnancy, "disease-free-survival", "brca-dfs"),
  ...bind(tamoxifen, "disease-free-survival", "soft-dfs-first", "soft-dfs"),
  ...bind(tamoxifen, "overall-survival", "soft-os"),
  ...bind(exemestane, "adverse-event", "combined-toxicity"),
  ...bind(tamoxifen, "breast-cancer-free-interval", "soft-bcfi"),
  ...bind(exemestane, "disease-free-survival", "combined-dfs-first", "combined-dfs"),
  ...bind(exemestane, "overall-survival", "combined-os-first", "combined-os"),
  ...bind(scans, "overall-survival", "givio-deaths", "del-turco-5y", "palli-10y"),
  ...bind(clinical, "overall-survival", "cochrane-os"),
  ...bind(mri, "breast-cancer-detection", "mri-detection"),
  ...bind(mri, "breast-imaging-sensitivity", "mri-sensitivity"),
  ...bind(mri, "breast-biopsy", "mri-biopsy"),
];
