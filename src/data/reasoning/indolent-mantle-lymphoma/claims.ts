import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { ae, arms, cr, ffs, orr, os, pfs } from "./bindings";
import { iml } from "./cohorts";
import {
  flAugment, flAxi, flFirst, flLater, flMosun, mclBruinSafety, mclEcho, mclPostBtk, mclShine,
  mclSympatico, mclTriangle,
} from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Arm = keyof typeof arms;

const line = (id: string, inference: Line["inference"], applicability?: Record<string, string>, overlapNote?: string): Line =>
  ({ result: iml(id), direction: "supports", inference, applicability, overlapNote });
const randomized = (id: string, applicability?: Record<string, string>, overlapNote?: string) =>
  line(id, "randomized-comparison", applicability, overlapNote);

function claim(id: string, kind: "effect" | "rate" | "safety", arm: Arm, situation: Situation, endpoint: Endpoint,
  statement: string, evidence: Line[]): ClaimInput {
  const { intervention, comparator } = arms[arm];
  return { id: iml(id), kind, situation, intervention, comparator, outcome: { endpoint }, statement, evidence };
}
function effect(id: string, arm: Arm, population: Situation, endpoint: Endpoint, statement: string, evidence = [randomized(id)]) {
  return claim(id, "effect", arm, population, endpoint, statement, evidence);
}
function rate(id: string, arm: Arm, population: Situation, endpoint: Endpoint, statement: string, applicability?: Record<string, string>) {
  return claim(id, "rate", arm, population, endpoint, statement, [line(id, "single-arm", applicability)]);
}
function safety(id: string, arm: Arm, population: Situation, statement: string, applicability?: Record<string, string>) {
  return claim(id, "safety", arm, population, ae, statement,
    [line(id, arms[arm].comparatorKind === "none" ? "single-arm" : "rate-description", applicability)]);
}

const augmentPooled = {
  cancer: "The estimate pools follicular and marginal zone lymphoma.",
  flSetting: "The pooled analysis includes patients at different relapsed lines across both histologies.",
  flRituximab: "Rituximab-refractory disease was excluded across both histologies, although the follicular-specific dimension is only used on its own branch.",
};
const zuma5Pooled = {
  cancer: "The primary report pooled follicular and marginal zone lymphoma for this estimate.",
  flSetting: "Both histologies had relapsed or refractory disease after at least two lines.",
  flPriorChemoimmunotherapy: "Prior anti-CD20 therapy with an alkylating agent was required across both histologies.",
};
const uncertainSurvival = { imprecise: "The interval includes both benefit and no survival improvement." };
const relevanceInterim = { immature: "This was the second interim report. A later registry analysis is separately reported." };
const median = "The median gives an absolute time on the same survival curves.";
const landmark = "The landmark gives an absolute probability on the same survival curves.";

function registry(condition: string, filter: Record<string, string>) {
  const params = new URLSearchParams({ countTotal: "true", pageSize: "100", "query.cond": condition, ...filter });
  return {
    registry: "clinicaltrials.gov" as const, on: "2026-12-11",
    query: decodeURIComponent(params.toString().replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + params,
  };
}

export const claims: ClaimInput[] = [
  effect("gallium-pfs", "gallium", flFirst, pfs,
    "At final follow-up, obinutuzumab-based immunochemotherapy and maintenance delayed progression or death compared with rituximab-based treatment. Seven-year progression-free survival was 63.4% versus 55.7%.",
    [randomized("gallium-pfs"), randomized("gallium-pfs-landmark", {}, landmark)]),
  effect("gallium-os", "gallium", flFirst, os, "GALLIUM did not demonstrate a survival advantage for obinutuzumab.",
    [randomized("gallium-os", uncertainSurvival)]),
  safety("gallium-serious", "gallium", flFirst, "Serious adverse events were more frequent with obinutuzumab-based therapy at final follow-up."),
  safety("gallium-high-grade", "gallium", flFirst, "High-grade adverse events were more frequent with obinutuzumab-based therapy in the initial report."),
  effect("relevance-cr", "relevance", flFirst, cr, "Lenalidomide with rituximab did not improve the coprimary complete response endpoint over rituximab with chemotherapy."),
  effect("relevance-pfs", "relevance", flFirst, pfs,
    "RELEVANCE did not establish superiority of lenalidomide with rituximab. Progression-free survival estimates were similar at six years.",
    [randomized("relevance-pfs", { ...relevanceInterim, imprecise: "The interval leaves room for either regimen to be better." })]),
  effect("relevance-os", "relevance", flFirst, os, "Six-year overall survival was estimated at 89% in each arm.",
    [randomized("relevance-os", relevanceInterim)]),
  safety("relevance-neutropenia", "relevance", flFirst, "Severe neutropenia was more frequent in the chemotherapy arm."),
  safety("relevance-skin", "relevance", flFirst, "Severe skin reactions were more frequent in the lenalidomide arm."),
  effect("augment-pfs", "augment", flAugment, pfs,
    "Compared with rituximab and placebo, adding lenalidomide prolonged independently assessed progression-free survival in the pooled follicular and marginal zone lymphoma trial population.",
    [randomized("augment-pfs", augmentPooled)]),
  effect("augment-os", "augment", flAugment, os,
    "Long-term overall survival favoured lenalidomide and rituximab in the pooled indolent lymphoma population. The hazard ratio describes the pooled population.",
    [randomized("augment-os", augmentPooled)]),
  safety("augment-neutropenia", "augment", flAugment, "Severe neutropenia was more frequent when lenalidomide was added in the pooled trial population.", augmentPooled),
  rate("zuma5-orr", "axi", flAxi, orr,
    "Axicabtagene ciloleucel produced responses in the primary mixed follicular and marginal zone lymphoma efficacy cohort.", zuma5Pooled),
  rate("zuma5-fl-lymphoma-pfs", "axi", flAxi, pfs,
    "Long-term follow-up reports lymphoma-specific progression-free survival in follicular lymphoma, with deaths unrelated to lymphoma or study treatment censored."),
  safety("zuma5-crs", "axi", flAxi, "Severe cytokine release syndrome occurred in the mixed lymphoma cohort treated with axicabtagene ciloleucel.", zuma5Pooled),
  safety("zuma5-neuro", "axi", flAxi, "Severe neurologic events occurred in the mixed lymphoma cohort treated with axicabtagene ciloleucel.", zuma5Pooled),
  rate("elara-cr", "tisa", flLater, cr, "Tisagenlecleucel produced complete responses in the single-arm ELARA trial."),
  safety("elara-crs", "tisa", flLater, "Cytokine release syndrome occurred after tisagenlecleucel."),
  safety("elara-icans", "tisa", flLater, "Immune effector cell-associated neurotoxicity syndrome occurred after tisagenlecleucel."),
  rate("mosun-cr", "mosun", flMosun, cr, "Mosunetuzumab produced complete responses in the single-arm follicular lymphoma expansion cohort."),
  rate("mosun-pfs", "mosun", flMosun, pfs, "Follow-up of the same expansion cohort described the time patients lived without progression."),
  safety("mosun-crs", "mosun", flMosun, "Cytokine release syndrome was the most common adverse event and usually occurred early in treatment."),
  {
    id: iml("fl-no-car-t-bispecific-comparison"), kind: "absence", situation: flLater,
    intervention: arms.axi.intervention, comparator: arms.mosun.intervention,
    statement: "The registry searches found no randomised comparison of a CAR T-cell product against a CD20-directed bispecific antibody in relapsed follicular lymphoma after at least two prior lines.",
    searches: [
      { ...registry("Follicular Lymphoma", {
        "query.intr": '(axicabtagene OR tisagenlecleucel OR lisocabtagene OR "CAR T") AND (mosunetuzumab OR epcoritamab OR odronextamab OR glofitamab OR bispecific)',
        "filter.advanced": "AREA[DesignAllocation]RANDOMIZED",
      }), found: 1, reading: "The returned study, NCT05633615, tests treatment after CAR-T in large B-cell lymphoma." },
      { ...registry("Follicular Lymphoma", { "query.id": "NCT05371093" }), found: 1,
        reading: "ZUMA-22 compares axicabtagene ciloleucel with investigator-choice rituximab-based regimens. The control options do not include a bispecific antibody." },
    ],
  },
  effect("triangle-ai-a", "triangleAddition", mclTriangle, ffs,
    "Adding ibrutinib to immunochemotherapy and autologous transplant improved failure-free survival versus immunochemotherapy and transplant alone."),
  effect("triangle-ai-a-os", "triangleAddition", mclTriangle, os,
    "At extended follow-up, the ibrutinib arm with transplant had longer survival than the arm with transplant and no ibrutinib."),
  effect("triangle-ai-i", "triangleTransplant", mclTriangle, ffs,
    "With ibrutinib-containing induction and maintenance, adding autologous transplant did not establish superior failure-free survival.",
    [randomized("triangle-ai-i"), randomized("triangle-ai-i-landmark", {}, landmark)]),
  effect("triangle-a-i", "triangleOriginal", mclTriangle, ffs,
    "The trial did not show superior failure-free survival with immunochemotherapy and transplant compared with the ibrutinib-containing regimen without transplant."),
  effect("triangle-i-a-os", "triangleSurvival", mclTriangle, os,
    "At extended follow-up, the ibrutinib arm without transplant had longer survival than the arm with transplant and no ibrutinib."),
  safety("triangle-ai-i-infections", "triangleTransplant", mclTriangle,
    "Severe infections during maintenance or follow-up were more frequent after transplant plus ibrutinib than after the ibrutinib-containing regimen without transplant."),
  safety("triangle-ai-i-haem", "triangleTransplant", mclTriangle,
    "Severe blood-related adverse events during maintenance or follow-up were more frequent with transplant added."),
  effect("echo-pfs", "echo", mclEcho, pfs,
    "Adding acalabrutinib to bendamustine and rituximab delayed progression or death in older patients without a planned transplant.",
    [randomized("echo-pfs"), randomized("echo-pfs-median", {}, median)]),
  effect("echo-os", "echo", mclEcho, os, "ECHO did not establish an overall survival benefit.",
    [randomized("echo-os", uncertainSurvival)]),
  safety("echo-infections", "echo", mclEcho, "Severe infections were more frequent with acalabrutinib by crude incidence. The difference was smaller after accounting for exposure time."),
  safety("echo-high-grade", "echo", mclEcho, "High-grade adverse events were frequent in both arms."),
  effect("shine-pfs", "shine", mclShine, pfs,
    "SHINE showed longer progression-free survival when ibrutinib was added to bendamustine and rituximab."),
  safety("shine-high-grade", "shine", mclShine, "High-grade adverse events were more frequent when ibrutinib was added."),
  {
    id: iml("shine-survival-limit"), kind: "effect", situation: mclShine,
    intervention: arms.shine.intervention, comparator: arms.shine.comparator, outcome: { endpoint: os },
    statement: "SHINE did not show an overall survival advantage with the addition of ibrutinib.",
    evidence: [{ direction: "supports", inference: "randomized-comparison", quote: {
      text: "Overall survival was similar in the two groups.", label: "SHINE randomised trial abstract",
      checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/35657079/",
    } }],
  },
  {
    id: iml("ibrutinib-us-withdrawal"), kind: "practice", situation: { cancer: "mantle-cell-lymphoma" },
    intervention: ["ibrutinib"],
    statement: "The FDA withdrew the US mantle cell lymphoma indication for ibrutinib after required postmarketing trials failed to verify clinical benefit.",
    evidence: [{ direction: "supports", inference: "regulatory", quote: {
      text: "the required postmarketing trials did not verify the clinical benefit of ibrutinib for these indications",
      label: "FDA withdrawal notice", checkedOn: "2026-12-11",
      url: "https://www.govinfo.gov/content/pkg/FR-2023-12-18/html/2023-27662.htm",
    } }],
  },
  effect("sympatico-pfs", "sympatico", mclSympatico, pfs,
    "For relapsed mantle cell lymphoma without prior BTK or BCL2 inhibition, adding venetoclax to ibrutinib delayed progression or death.",
    [randomized("sympatico-pfs"), randomized("sympatico-pfs-median", {}, median)]),
  effect("sympatico-os", "sympatico", mclSympatico, os, "The final SYMPATICO analysis did not establish an overall survival benefit.",
    [randomized("sympatico-os", uncertainSurvival)]),
  safety("sympatico-neutropenia", "sympatico", mclSympatico, "Severe neutropenia was more frequent when venetoclax was added."),
  rate("zuma2-orr", "brexu", mclPostBtk, orr, "Most patients who received brexucabtagene autoleucel in the pivotal cohort responded after prior BTK inhibition."),
  rate("zuma2-os", "brexu", mclPostBtk, os, "Long-term follow-up describes survival in the pivotal infused cohort."),
  safety("zuma2-crs", "brexu", mclPostBtk, "Severe cytokine release syndrome occurred after brexucabtagene autoleucel."),
  safety("zuma2-neuro", "brexu", mclPostBtk, "Severe neurologic events occurred after brexucabtagene autoleucel."),
  rate("bruin-orr", "bruin", mclPostBtk, orr, "Pirtobrutinib produced responses after covalent BTK inhibition in the expanded, single-arm BRUIN cohort."),
  safety("bruin-infections", "bruin", mclBruinSafety, "Severe infections occurred in the BRUIN mantle cell lymphoma safety population across prior inhibitor exposures."),
  {
    id: iml("mcl-no-post-btk-sequence"), kind: "absence", situation: mclPostBtk,
    intervention: arms.brexu.intervention, comparator: arms.bruin.intervention,
    statement: "The registry searches did not identify a randomised trial assigning patients to CAR-T first versus pirtobrutinib first after covalent BTK inhibition, including after frontline TRIANGLE-style treatment.",
    searches: [
      { ...registry("Mantle Cell Lymphoma", { "query.intr": 'pirtobrutinib AND (brexucabtagene OR lisocabtagene OR "CAR T")' }),
        found: 2, ongoingTrials: ["NCT06553872", "NCT05990465"],
        reading: "NCT06553872 tests continuing pirtobrutinib around CAR-T after pirtobrutinib bridging in both arms. NCT05990465 is a single-arm combination study across B-cell malignancies." },
      { ...registry("Mantle Cell Lymphoma", { "query.term": "TRIANGLE AND (relapsed OR sequencing)" }),
        found: 0, reading: "This complementary search did not find a trial explicitly indexed as treating relapse after TRIANGLE." },
    ],
  },
];
