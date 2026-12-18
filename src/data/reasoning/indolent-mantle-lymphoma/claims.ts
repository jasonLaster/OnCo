import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { ae, arms, cr, ffs, orr, os, pfs } from "./bindings";
import { iml } from "./cohorts";
import {
  flAugment, flAxi, flFirst, flLater, flMosun, mclBruinSafety, mclEcho, mclPostBtk, mclShine,
  mclSympatico, mclTriangle, mclBtkNaive,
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

type QuoteInference = "single-arm" | "randomized-comparison" | "rate-description" | "regulatory";
const quoted = (label: string, url: string, text: string, inference: QuoteInference): Line =>
  ({ direction: "supports", inference, quote: { label, url, text, checkedOn: "2026-12-11" } });
const pubmed = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;

/** A claim read from a published abstract: the covalent BTK inhibitor trials have no extracted result records yet. */
function abstractClaim(id: string, kind: "effect" | "rate" | "safety", intervention: string, comparator: string[],
  endpoint: Endpoint, statement: string, evidence: Line[]): ClaimInput {
  return { id: iml(id), kind, situation: mclBtkNaive, intervention: [intervention], comparator, outcome: { endpoint }, statement, evidence };
}
const aceLy004 = (text: string) => quoted("ACE-LY-004 acalabrutinib abstract", pubmed("29241979"), text, "single-arm");
const bgb206 = (text: string) => quoted("Zanubrutinib phase II relapsed mantle cell lymphoma abstract", pubmed("32461234"), text, "single-arm");
const ray = (text: string) => quoted("RAY ibrutinib versus temsirolimus abstract", pubmed("26673811"), text, "randomized-comparison");

const withdrawalNotice = "https://www.govinfo.gov/content/pkg/FR-2023-12-18/html/2023-27662.htm";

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
  effect("gallium-os", "gallium", flFirst, os, "GALLIUM did not demonstrate an overall survival advantage for obinutuzumab versus rituximab plus chemotherapy (7-year overall survival 88.5% versus 87.2%; hazard ratio 0.86, 95% CI 0.63 to 1.18, P = 0.36).",
    [randomized("gallium-os", uncertainSurvival)]),
  safety("gallium-serious", "gallium", flFirst, "In GALLIUM at final follow-up, serious adverse events were more frequent with obinutuzumab-based therapy than with rituximab-based therapy (48.9% versus 43.4%; fatal adverse events 4.4% versus 4.5%)."),
  safety("gallium-high-grade", "gallium", flFirst, "High-grade adverse events were more frequent with obinutuzumab-based therapy in the initial report."),
  effect("relevance-cr", "relevance", flFirst, cr, "Lenalidomide with rituximab did not improve the coprimary complete response endpoint over rituximab with chemotherapy."),
  effect("relevance-pfs", "relevance", flFirst, pfs,
    "RELEVANCE did not establish superiority of lenalidomide with rituximab. The hazard ratio for progression or death was 1.03 in the six-year report and 0.92 in the final registry analysis. The ten-year report gives median progression-free survival of 110.6 months with lenalidomide and 102.8 months with chemotherapy.",
    [randomized("relevance-pfs", { ...relevanceInterim, imprecise: "The interval leaves room for either regimen to be better." }),
      quoted("RELEVANCE posted final results, progression-free survival hazard ratio",
        "https://clinicaltrials.gov/api/v2/studies/NCT01476787",
        '"paramType":"Hazard Ratio (HR)","paramValue":"0.920","ciPctValue":"95","ciNumSides":"TWO_SIDED","ciLowerLimit":"0.756","ciUpperLimit":"1.120"',
        "randomized-comparison"),
      quoted("RELEVANCE ten-year report abstract", pubmed("41915772"),
        "In the final analysis, at 120 months of follow-up, median progression-free survival (PFS) was comparable between the treatment groups: 110.6 months with R2 vs 102.8 months with R-Chemo, according to the independent review committee assessment.",
        "randomized-comparison")]),
  effect("relevance-os", "relevance", flFirst, os, "In RELEVANCE, 6-year overall survival was estimated at 89% in both the lenalidomide plus rituximab and rituximab plus chemotherapy arms.",
    [randomized("relevance-os", relevanceInterim)]),
  safety("relevance-neutropenia", "relevance", flFirst, "In RELEVANCE, grade 3 or 4 neutropenia was more frequent with rituximab plus chemotherapy than with lenalidomide plus rituximab (50% versus 32%)."),
  safety("relevance-skin", "relevance", flFirst, "In RELEVANCE, grade 3 or 4 cutaneous reactions were more frequent with lenalidomide plus rituximab than with rituximab plus chemotherapy (7% versus 1%)."),
  effect("augment-pfs", "augment", flAugment, pfs,
    "In AUGMENT for relapsed or refractory follicular and marginal zone lymphoma, adding lenalidomide to rituximab prolonged independent-review progression-free survival versus placebo plus rituximab (hazard ratio 0.46, 95% CI 0.34 to 0.62, P < 0.001).",
    [randomized("augment-pfs", augmentPooled)]),
  effect("augment-os", "augment", flAugment, os,
    "In AUGMENT long-term follow-up across the pooled indolent lymphoma population, overall survival favoured lenalidomide plus rituximab over placebo plus rituximab (hazard ratio 0.59, 95% CI 0.37 to 0.95).",
    [randomized("augment-os", augmentPooled)]),
  safety("augment-neutropenia", "augment", flAugment, "In AUGMENT across the pooled indolent lymphoma population, grade 3 or 4 neutropenia occurred in 50% with lenalidomide plus rituximab versus 13% with placebo plus rituximab.", augmentPooled),
  rate("zuma5-orr", "axi", flAxi, orr,
    "In ZUMA-5 (primary efficacy cohort n = 104: 84 follicular and 20 marginal zone lymphoma), axicabtagene ciloleucel achieved an objective response in 92% (96 of 104, 95% CI 85% to 97%) and complete response in 74% (77 patients).", zuma5Pooled),
  rate("zuma5-fl-lymphoma-pfs", "axi", flAxi, pfs,
    "In ZUMA-5 long-term follow-up for follicular lymphoma, estimated 60-month lymphoma-specific progression-free survival (censoring deaths unrelated to lymphoma or study treatment) was 64.0% with axicabtagene ciloleucel."),
  safety("zuma5-crs", "axi", flAxi, "In ZUMA-5, grade 3 or worse cytokine release syndrome occurred in 7% (10 patients) treated with axicabtagene ciloleucel.", zuma5Pooled),
  safety("zuma5-neuro", "axi", flAxi, "In ZUMA-5, grade 3 or 4 neurological events occurred in 19% (28 patients) treated with axicabtagene ciloleucel.", zuma5Pooled),
  rate("elara-cr", "tisa", flLater, cr, "In the single-arm ELARA trial for relapsed or refractory follicular lymphoma, tisagenlecleucel achieved a complete response rate of 68.1% (95% CI 57.7% to 77.3%; overall response rate 86.2%)."),
  safety("elara-crs", "tisa", flLater, "In ELARA (safety set n = 97), cytokine release syndrome within 8 weeks of tisagenlecleucel infusion occurred in 48.5% (grade 3 or higher 0%)."),
  safety("elara-icans", "tisa", flLater, "In ELARA (safety set n = 97), immune effector cell-associated neurotoxicity syndrome within 8 weeks of tisagenlecleucel infusion occurred in 4.1% (grade 3 or higher 1%)."),
  rate("mosun-cr", "mosun", flMosun, cr, "In the single-arm GO29781 follicular lymphoma expansion cohort, independent review recorded a complete response to mosunetuzumab in 60.0% (54 patients, 95% CI 49.1% to 70.2%)."),
  rate("mosun-pfs", "mosun", flMosun, pfs, "Follow-up of the same expansion cohort described the time patients lived without progression."),
  safety("mosun-crs", "mosun", flMosun, "In GO29781, cytokine release syndrome was the most common adverse event with mosunetuzumab (44%, 40 of 90 patients; predominantly grade 1 in 26% and grade 2 in 17%, confined mainly to cycle 1)."),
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
    "In TRIANGLE for younger patients with mantle cell lymphoma, adding ibrutinib to immunochemotherapy and autologous transplant improved failure-free survival versus immunochemotherapy and transplant alone (82% versus 70%; hazard ratio 0.63, one-sided P = 0.0026)."),
  effect("triangle-ai-a-os", "triangleAddition", mclTriangle, os,
    "In TRIANGLE extended follow-up, adding ibrutinib to immunochemotherapy and autologous transplant improved 4-year overall survival versus transplant without ibrutinib (88% versus 81%; hazard ratio 0.59, 95% CI 0.38 to 0.92, P = 0.0036)."),
  effect("triangle-ai-i", "triangleTransplant", mclTriangle, ffs,
    "In TRIANGLE with ibrutinib-containing induction and maintenance, adding autologous transplant did not establish superior 4-year failure-free survival versus ibrutinib without transplant (82% versus 81%; hazard ratio 0.86, one-sided P = 0.21).",
    [randomized("triangle-ai-i"), randomized("triangle-ai-i-landmark", {}, landmark)]),
  effect("triangle-a-i", "triangleOriginal", mclTriangle, ffs,
    "The trial did not show superior failure-free survival with immunochemotherapy and transplant compared with the ibrutinib-containing regimen without transplant."),
  effect("triangle-i-a-os", "triangleSurvival", mclTriangle, os,
    "In TRIANGLE extended follow-up, the ibrutinib arm without transplant had longer 4-year overall survival than immunochemotherapy plus transplant without ibrutinib (90% versus 81%; hazard ratio 0.57, 95% CI 0.36 to 0.90, P = 0.0019)."),
  safety("triangle-ai-i-infections", "triangleTransplant", mclTriangle,
    "In TRIANGLE during maintenance or follow-up, grade 3 to 5 infections occurred in 34% (80 of 234) with transplant plus ibrutinib versus 26% with ibrutinib without transplant."),
  safety("triangle-ai-i-haem", "triangleTransplant", mclTriangle,
    "In TRIANGLE during maintenance or follow-up, grade 3 to 5 haematological adverse events occurred in 54% (127 of 234) with transplant plus ibrutinib versus 28% (74 of 269) with ibrutinib without transplant."),
  effect("echo-pfs", "echo", mclEcho, pfs,
    "In ECHO (Wang et al.) for older untreated mantle cell lymphoma without planned transplant, adding acalabrutinib to bendamustine and rituximab prolonged progression-free survival versus placebo (median 66.4 versus 49.6 months; hazard ratio 0.73, 95% CI 0.57 to 0.94, P = 0.0160).",
    [randomized("echo-pfs"), randomized("echo-pfs-median", {}, median)]),
  effect("echo-os", "echo", mclEcho, os, "ECHO did not establish an overall survival benefit for adding acalabrutinib to bendamustine and rituximab (hazard ratio 0.86, 95% CI 0.65 to 1.13, P = 0.27).",
    [randomized("echo-os", uncertainSurvival)]),
  safety("echo-infections", "echo", mclEcho, "In ECHO (Wang et al.), grade 3 or higher infections occurred in 41.1% with acalabrutinib plus bendamustine and rituximab versus 34.0% with placebo by crude incidence, with a smaller difference after accounting for exposure time."),
  safety("echo-high-grade", "echo", mclEcho, "High-grade adverse events were frequent in both arms."),
  effect("shine-pfs", "shine", mclShine, pfs,
    "In SHINE for older untreated mantle cell lymphoma, adding ibrutinib to bendamustine and rituximab prolonged progression-free survival versus placebo (median 80.6 versus 52.9 months; hazard ratio 0.75, 95% CI 0.59 to 0.96, P = 0.01)."),
  safety("shine-high-grade", "shine", mclShine, "In SHINE, grade 3 or 4 adverse events during treatment occurred in 81.5% with ibrutinib plus bendamustine and rituximab versus 77.3% with placebo."),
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
    statement: "Pharmacyclics voluntarily asked the FDA to withdraw the US mantle cell lymphoma indication for ibrutinib, which covered patients who had received at least one prior therapy, after required postmarketing trials did not verify clinical benefit.",
    evidence: [
      quoted("FDA withdrawal notice", withdrawalNotice, "Pharmacyclics voluntarily requested that the Agency withdraw approval of these indications and waived its opportunity for a hearing.", "regulatory"),
      quoted("FDA withdrawal notice", withdrawalNotice, "for the treatment of adult patients with MCL who have received at least one prior therapy (the MCL indication)", "regulatory"),
      quoted("FDA withdrawal notice", withdrawalNotice, "the required postmarketing trials did not verify the clinical benefit of ibrutinib for these indications", "regulatory"),
    ],
  },
  effect("sympatico-pfs", "sympatico", mclSympatico, pfs,
    "In SYMPATICO for relapsed mantle cell lymphoma without prior BTK or BCL2 inhibition, adding venetoclax to ibrutinib prolonged progression-free survival versus ibrutinib plus placebo (median 31.9 versus 22.1 months; hazard ratio 0.63, 95% CI 0.47 to 0.85, P = 0.0024).",
    [randomized("sympatico-pfs"), randomized("sympatico-pfs-median", {}, median)]),
  effect("sympatico-os", "sympatico", mclSympatico, os, "The final SYMPATICO analysis did not establish an overall survival benefit for ibrutinib plus venetoclax versus ibrutinib plus placebo (hazard ratio 0.83, 95% CI 0.60 to 1.15, P = 0.2669).",
    [randomized("sympatico-os", uncertainSurvival)]),
  safety("sympatico-neutropenia", "sympatico", mclSympatico, "In SYMPATICO, grade 3 to 4 neutropenia occurred in 31% (42 of 134) with ibrutinib plus venetoclax versus 11% (14 of 132) with ibrutinib plus placebo."),
  abstractClaim("mcl-acalabrutinib-response", "rate", "acalabrutinib", [], orr,
    "In the single-arm ACE-LY-004 trial of previously treated mantle cell lymphoma, 81% of patients responded to acalabrutinib and 40% had a complete response.",
    [aceLy004("At a median follow-up of 15·2 months, 100 (81%) patients achieved an overall response and 49 (40%) patients achieved a complete response.")]),
  abstractClaim("mcl-acalabrutinib-safety", "safety", "acalabrutinib", [], ae,
    "The most common severe adverse events with acalabrutinib were neutropenia in 10%, anaemia in 9% and pneumonia in 5%.",
    [aceLy004("The most common grade 3 or worse adverse events were neutropenia (13 [10%]), anaemia (11 [9%]), and pneumonia (six [5%]).")]),
  abstractClaim("mcl-zanubrutinib-response", "rate", "zanubrutinib", [], orr,
    "In a single-arm phase II trial of relapsed or refractory mantle cell lymphoma, 84% of patients responded to zanubrutinib and 68.6% had a complete response.",
    [bgb206("After a median follow-up of 18.4 months, 72 (84%) patients achieved an objective response, with 59 (68.6%) achieving a complete response (CR).")]),
  abstractClaim("mcl-zanubrutinib-safety", "safety", "zanubrutinib", [], ae,
    "The most common severe adverse events with zanubrutinib were neutropenia in 19.8% and lung infection or pneumonia in 9.3%.",
    [bgb206("Most common grade ≥3 adverse events (AE) were neutropenia (19.8%) and lung infection/pneumonia (9.3%).")]),
  abstractClaim("mcl-ibrutinib-pfs", "effect", "ibrutinib", ["temsirolimus"], pfs,
    "In relapsed or refractory mantle cell lymphoma, ibrutinib delayed progression or death compared with temsirolimus, with a hazard ratio of 0.43. Median progression-free survival was 14.6 months versus 6.2 months.",
    [ray("Primary efficacy analysis showed significant improvement in progression-free survival (p<0·0001) for patients treated with ibrutinib versus temsirolimus (hazard ratio 0·43 [95% CI 0·32-0·58]; median progression-free survival 14·6 months [95% CI 10·4-not estimable] vs 6·2 months [4·2-7·9], respectively).")]),
  abstractClaim("mcl-ibrutinib-safety", "safety", "ibrutinib", ["temsirolimus"], ae,
    "Severe treatment-emergent adverse events occurred in 68% of patients on ibrutinib and 87% on temsirolimus.",
    [ray("Ibrutinib was better tolerated than temsirolimus, with grade 3 or higher treatment-emergent adverse events reported for 94 (68%) versus 121 (87%) patients, and fewer discontinuations of study medication due to adverse events for ibrutinib versus temsirolimus (9 [6%] vs 36 [26%]).")]),
  rate("zuma2-orr", "brexu", mclPostBtk, orr, "In the pivotal ZUMA-2 cohort (n = 68) after prior BTK inhibition, brexucabtagene autoleucel achieved an objective response rate of 91% (95% CI 81.8% to 96.7%) and a complete response rate of 68%."),
  rate("zuma2-os", "brexu", mclPostBtk, os, "Long-term follow-up describes survival in the pivotal infused cohort."),
  safety("zuma2-crs", "brexu", mclPostBtk, "In ZUMA-2, grade 3 or higher cytokine release syndrome occurred in 15% treated with brexucabtagene autoleucel, with no fatal events."),
  safety("zuma2-neuro", "brexu", mclPostBtk, "In ZUMA-2, grade 3 or higher neurological events occurred in 31% treated with brexucabtagene autoleucel, with no fatal events."),
  rate("bruin-orr", "bruin", mclPostBtk, orr, "In the expanded single-arm BRUIN cohort after covalent BTK inhibition, pirtobrutinib achieved an objective response rate of 49.3% (95% CI 41.1% to 57.6%)."),
  safety("bruin-infections", "bruin", mclBruinSafety, "In the BRUIN mantle cell lymphoma safety population across prior inhibitor exposures, grade 3 or higher infections occurred in 21.1%."),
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
