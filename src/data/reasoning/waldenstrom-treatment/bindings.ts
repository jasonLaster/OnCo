import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import { bruin, first, mutated, relapsed, symptomatic, wild } from "./situations";

export const monitoring: InterventionItem[] = [{ kind: "observation", id: "watchful-waiting" }];
export const arms = {
  aspen: { intervention: ["zanubrutinib"], comparator: ["ibrutinib"], comparatorKind: "active" },
  wild: { intervention: ["zanubrutinib"], comparator: [], comparatorKind: "none" },
  innovate: { intervention: ["ibrutinib", "rituximab"], comparator: ["rituximab"], comparatorKind: "placebo" },
  stil: { intervention: ["bendamustine", "rituximab"], comparator: ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"], comparatorKind: "active" },
  drc: { intervention: ["dexamethasone", "rituximab", "cyclophosphamide"], comparator: [], comparatorKind: "none" },
  bruin: { intervention: ["pirtobrutinib"], comparator: [], comparatorKind: "none" },
  venetoclax: { intervention: ["venetoclax"], comparator: [], comparatorKind: "none" },
} satisfies Record<string, Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">>;

type Population = ResultBindingInput["population"];
function bind(arm: keyof typeof arms, population: Population, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  return ids.map(result => ({ result, population, endpoint, ...arms[arm] }));
}

const pooledVenetoclax: Population = { ...relapsed, wmMyd88: ["l265p"] };
export const bindings: ResultBindingInput[] = [
  ...bind("aspen", mutated, "objective-response", "wm-aspen-primary", "wm-aspen-updated"),
  ...bind("aspen", mutated, "adverse-event", "wm-aspen-af", "wm-aspen-neutropenia"),
  ...bind("wild", wild, "objective-response", "wm-aspen-wild-major", "wm-aspen-wild-deep"),
  ...bind("innovate", symptomatic, "progression-free-survival", "wm-innovate-pfs", "wm-innovate-landmark"),
  ...bind("innovate", symptomatic, "adverse-event", "wm-innovate-af", "wm-innovate-bleeding", "wm-innovate-flare"),
  ...bind("stil", { cancer: "non-hodgkin-lymphoma", clinicalStage: ["III", "IV"] }, "progression-free-survival", "wm-stil-pfs"),
  ...bind("drc", first, "objective-response", "wm-drc-response"),
  ...bind("drc", first, "adverse-event", "wm-drc-neutropenia"),
  ...bind("bruin", bruin, "objective-response", "wm-bruin-response"),
  ...bind("bruin", { ...relapsed, performanceStatus: ["0-1", "2"] }, "adverse-event", "wm-bruin-toxicity"),
  ...bind("venetoclax", pooledVenetoclax, "objective-response", "wm-venetoclax-response"),
  ...bind("venetoclax", pooledVenetoclax, "adverse-event", "wm-venetoclax-neutropenia"),
];
