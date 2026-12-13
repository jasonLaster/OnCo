import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { sg } from "./cohorts";
import * as s from "./situations";

export const arms = {
  surgery: [{ kind: "procedure", id: "salivary-gland-resection" }],
  port: [{ kind: "radiotherapy", id: "postoperative-radiotherapy" }],
  testing: [{ kind: "strategy", id: "molecular-testing" }],
  surveillance: [{ kind: "observation", id: "active-surveillance" }],
  cab: ["leuprolide", "bicalutamide"], enza: ["enzalutamide"],
  doc: ["trastuzumab", "docetaxel"], tdm: ["trastuzumab-emtansine"], dxd: ["trastuzumab-deruxtecan"],
  laro: ["larotrectinib"], entre: ["entrectinib"], len: ["lenvatinib"], axi: ["axitinib"],
} satisfies Record<string, InterventionItem[]>;

function bind(id: string, population: Situation, intervention: InterventionItem[], endpoint: Endpoint = "objective-response",
  comparator: InterventionItem[] = []) {
  return { result: sg(id), population, intervention, endpoint, comparator,
    comparatorKind: comparator.length ? "observation" : "none" } satisfies ResultBindingInput;
}

// Keep published populations separate from the narrower settings in which we offer a discussion.
const salivary = { cancer: s.cancer };
export const bindings = [
  bind("local", s.high, arms.port, "local-treatment-success", [{ kind: "observation", id: "no-postoperative-radiotherapy" }]),
  bind("cab", s.ar, arms.cab),
  bind("enza", s.ar, arms.enza),
  bind("doc", s.her2, arms.doc),
  bind("tdm", { ...salivary, salivaryHer2: s.amplified.salivaryHer2 }, arms.tdm),
  bind("dxd", salivary, arms.dxd),
  bind("lung", salivary, arms.dxd, "adverse-event"),
  bind("laro", s.fusion, arms.laro),
  bind("entre", s.secretory, arms.entre),
  bind("len", s.active, arms.len),
  bind("axi", s.active, arms.axi),
  bind("kang", s.progressive, arms.axi, "progression-free-survival", arms.surveillance),
];
