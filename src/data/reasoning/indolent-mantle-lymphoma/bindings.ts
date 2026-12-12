import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import { iml } from "./cohorts";
import {
  flAxi, flFirst, flLater, flMosun, indolentAugment, indolentAxi,
  mclBruinSafety, mclEcho, mclPostBtk, mclShine, mclSympatico, mclTriangle,
} from "./situations";

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
type Population = ResultBindingInput["population"];

const flChemotherapy: InterventionItem = { kind: "strategy", id: "fl-investigator-choice-chemotherapy" };
const mclInduction: InterventionItem = { kind: "strategy", id: "alternating-r-chop-and-high-dose-cytarabine" };
const transplant: InterventionItem = { kind: "procedure", id: "autologous-stem-cell-transplant" };
const flRituximabChemo = ["rituximab", flChemotherapy];
const lenRituximab = ["lenalidomide", "rituximab"];
const br = ["bendamustine", "rituximab"];
const triangleA = [mclInduction, transplant];
const triangleI = ["ibrutinib", mclInduction];
const triangleAI = [...triangleI, transplant];

function compare(intervention: InterventionItem[], comparator: InterventionItem[], comparatorKind: Arms["comparatorKind"] = "active"): Arms {
  return { intervention, comparator, comparatorKind };
}
function single(drug: string): Arms {
  return compare([drug], [], "none");
}

export const arms = {
  gallium: compare(["obinutuzumab", flChemotherapy], flRituximabChemo),
  relevance: compare(lenRituximab, flRituximabChemo),
  augment: compare(lenRituximab, ["rituximab"], "placebo"),
  axi: single("axicabtagene-ciloleucel"),
  tisa: single("tisagenlecleucel"),
  mosun: single("mosunetuzumab"),
  triangleAddition: compare(triangleAI, triangleA),
  triangleOriginal: compare(triangleA, triangleI),
  triangleTransplant: compare(triangleAI, triangleI),
  triangleSurvival: compare(triangleI, triangleA),
  echo: compare(["acalabrutinib", ...br], br, "placebo"),
  shine: compare(["ibrutinib", ...br], br, "placebo"),
  sympatico: compare(["ibrutinib", "venetoclax"], ["ibrutinib"], "placebo"),
  brexu: single("brexucabtagene-autoleucel"),
  bruin: single("pirtobrutinib"),
};

export const pfs = "progression-free-survival";
export const os = "overall-survival";
export const ffs = "event-free-survival"; // The publication's failure-free survival definition stays on each result.
export const cr = "complete-response";
export const orr = "objective-response";
export const ae = "adverse-event";

function bind(arm: keyof typeof arms, population: Population, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  return ids.map(id => ({ result: iml(id), population, endpoint, ...arms[arm] }));
}

export const bindings: ResultBindingInput[] = [
  ...bind("gallium", flFirst, pfs, "gallium-pfs-interim", "gallium-pfs-landmark-interim", "gallium-pfs", "gallium-pfs-landmark"),
  ...bind("gallium", flFirst, os, "gallium-os", "gallium-os-landmark"),
  ...bind("gallium", flFirst, ae, "gallium-high-grade", "gallium-serious"),
  ...bind("relevance", flFirst, cr, "relevance-cr"),
  ...bind("relevance", flFirst, pfs, "relevance-pfs-interim", "relevance-pfs", "relevance-pfs-landmark"),
  ...bind("relevance", flFirst, os, "relevance-os"),
  ...bind("relevance", flFirst, ae, "relevance-neutropenia", "relevance-skin"),
  ...bind("augment", indolentAugment, pfs, "augment-pfs", "augment-pfs-median", "augment-investigator-pfs-initial", "augment-investigator-pfs"),
  ...bind("augment", indolentAugment, os, "augment-os"),
  ...bind("augment", indolentAugment, ae, "augment-neutropenia"),
  ...bind("axi", indolentAxi, orr, "zuma5-orr"),
  ...bind("axi", indolentAxi, ae, "zuma5-crs", "zuma5-neuro"),
  ...bind("axi", flAxi, pfs, "zuma5-fl-lymphoma-pfs"),
  ...bind("tisa", flLater, cr, "elara-cr-interim", "elara-cr"),
  ...bind("tisa", flLater, ae, "elara-crs", "elara-icans"),
  ...bind("mosun", flMosun, cr, "mosun-cr"),
  ...bind("mosun", flMosun, pfs, "mosun-pfs"),
  ...bind("mosun", flMosun, ae, "mosun-crs"),
  ...bind("triangleAddition", mclTriangle, ffs, "triangle-ai-a-initial", "triangle-ai-a"),
  ...bind("triangleAddition", mclTriangle, os, "triangle-ai-a-os"),
  ...bind("triangleOriginal", mclTriangle, ffs, "triangle-a-i-initial", "triangle-a-i"),
  ...bind("triangleSurvival", mclTriangle, os, "triangle-i-a-os"),
  ...bind("triangleTransplant", mclTriangle, ffs, "triangle-ai-i", "triangle-ai-i-landmark"),
  ...bind("triangleTransplant", mclTriangle, ae, "triangle-ai-i-infections", "triangle-ai-i-haem"),
  ...bind("echo", mclEcho, pfs, "echo-pfs", "echo-pfs-median"),
  ...bind("echo", mclEcho, os, "echo-os"),
  ...bind("echo", mclEcho, ae, "echo-infections", "echo-high-grade"),
  ...bind("shine", mclShine, pfs, "shine-pfs", "shine-pfs-median"),
  ...bind("shine", mclShine, ae, "shine-high-grade"),
  ...bind("sympatico", mclSympatico, pfs, "sympatico-pfs-primary", "sympatico-pfs-median-primary", "sympatico-pfs", "sympatico-pfs-median"),
  ...bind("sympatico", mclSympatico, os, "sympatico-os"),
  ...bind("sympatico", mclSympatico, ae, "sympatico-neutropenia"),
  ...bind("brexu", mclPostBtk, orr, "zuma2-orr-primary", "zuma2-orr"),
  ...bind("brexu", mclPostBtk, os, "zuma2-os-initial", "zuma2-os"),
  ...bind("brexu", mclPostBtk, ae, "zuma2-crs", "zuma2-neuro"),
  ...bind("bruin", mclPostBtk, orr, "bruin-orr-primary", "bruin-orr"),
  ...bind("bruin", mclBruinSafety, ae, "bruin-discontinuation", "bruin-infections"),
];
