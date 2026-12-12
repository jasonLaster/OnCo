import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { meso } from "./cohorts";
import { beat, beatEpi, beatNon, confirm, epi, first, maps, mars, non, untreated } from "./situations";

const platinum: InterventionItem[] = [{ kind: "strategy", id: "cisplatin-or-carboplatin" }, "pemetrexed"];
const cisplatin = ["cisplatin", "pemetrexed"];
const bev = ["bevacizumab", "carboplatin", "pemetrexed"];
const chemo: InterventionItem[] = [{ kind: "strategy", id: "further-chemotherapy" }];
const operation: InterventionItem[] = [{ kind: "procedure", id: "pleurectomy-decortication" }];

function active(intervention: InterventionItem[], comparator: InterventionItem[]) {
  return { intervention, comparator, comparatorKind: "active" as const };
}
function single(intervention: InterventionItem[]) {
  return { intervention, comparator: [], comparatorKind: "none" as const };
}

export const arms = {
  cm: active(["nivolumab", "ipilimumab"], platinum),
  cmSafety: single(["nivolumab", "ipilimumab"]),
  kn: active(["pembrolizumab", ...platinum], platinum),
  maps: active(["bevacizumab", ...cisplatin], cisplatin),
  mars: active([...operation, ...chemo], chemo),
  operated: single(operation),
  beat: active(["atezolizumab", ...bev], bev),
  confirm: { intervention: ["nivolumab"], comparator: [], comparatorKind: "placebo" as const },
  pre: single(["durvalumab", ...platinum]),
  vog: active(cisplatin, ["cisplatin"]),
};

const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";

function bind(arm: keyof typeof arms, population: Situation, endpoint: Endpoint, ...ids: string[]) {
  return ids.map(id => ({ result: meso(id), population, endpoint, ...arms[arm] }));
}

export const bindings = [
  ...bind("cm", first, os, "cm-interim", "cm-three", "cm-three-rate", "cm-os", "cm-five-rate", "cm-histology"),
  ...bind("cm", epi, os, "cm-epi"),
  ...bind("cm", non, os, "cm-non"),
  ...bind("cm", first, pfs, "cm-pfs"),
  ...bind("cm", first, "objective-response", "cm-response"),
  ...bind("cm", first, ae, "cm-ae"),
  ...bind("cmSafety", first, stop, "cm-stop"),
  ...bind("kn", first, os, "kn-os", "kn-median"),
  ...bind("kn", epi, os, "kn-epi"),
  ...bind("kn", non, os, "kn-non"),
  ...bind("kn", first, ae, "kn-ae", "kn-admit"),
  ...bind("maps", maps, os, "maps-os", "maps-median"),
  ...bind("maps", maps, ae, "maps-ae", "maps-bp", "maps-clot"),
  ...bind("mars", mars, os, "mars-os", "mars-median", "mars-landmark", "mars-interaction"),
  ...bind("mars", mars, ae, "mars-events"),
  ...bind("mars", mars, "quality-of-life", "mars-qol"),
  ...bind("operated", mars, ae, "mars-early"),
  ...bind("beat", beat, os, "beat-os", "beat-interaction"),
  ...bind("beat", beatEpi, os, "beat-epi"),
  ...bind("beat", beatNon, os, "beat-non"),
  ...bind("beat", beat, pfs, "beat-pfs"),
  ...bind("beat", beat, ae, "beat-ae"),
  ...bind("confirm", confirm, os, "confirm-early-os", "confirm-os"),
  ...bind("confirm", confirm, pfs, "confirm-early-pfs", "confirm-pfs"),
  ...bind("confirm", confirm, ae, "confirm-ae"),
  ...bind("confirm", confirm, stop, "confirm-stop"),
  ...bind("pre", first, os, "pre-os"),
  ...bind("pre", first, ae, "pre-ae"),
  ...bind("vog", untreated, os, "vog-os", "vog-median"),
  ...bind("vog", untreated, "clinical-progression", "vog-ttp"),
  ...bind("vog", untreated, "objective-response", "vog-response"),
] satisfies ResultBindingInput[];
