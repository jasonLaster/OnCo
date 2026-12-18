import type { ClaimInput } from "@/lib/reasoning/argument";
import { BCS, BREAST, LIMITED, NEEDLE, SENTINEL } from "./situations";

const randomized = { direction: "supports", inference: "randomized-comparison" } as const;
const rate = { direction: "supports", inference: "rate-description" } as const;
// A sentence of a trial's abstract that no result holds, quoted whole as the surgery choice aid quotes it (read on PubMed
// on 12 December 2026). It carries no estimate of its own, so it does not change how the claim is graded.
const abstract = (label: string, pmid: string, text: string, inference: "randomized-comparison" | "rate-description" = "randomized-comparison") => ({
  quote: { label: `${label}, abstract`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, checkedOn: "2026-12-12", text },
  direction: "supports" as const, inference,
});

const limitedNodes = {
  axillaryFinding: "Z0011 included one or two positive sentinel nodes including micrometastases. The NICE discussion here concerns macrometastases only.",
};

export const trialClaims: ClaimInput[] = [
  {
    id: "bsurg-milan", kind: "effect", situation: BREAST, outcome: { endpoint: "overall-survival" },
    statement: "Milan I randomised 701 women with cancers no larger than 2 cm and found no significant difference in all-cause mortality after a median 20 years (41.7% after quadrantectomy with radiotherapy versus 41.2% after radical mastectomy, P=1.0).",
    evidence: [{ ...randomized, result: "bsurg-milan-all" }],
  },
  {
    id: "bsurg-cause", kind: "effect", situation: BREAST, outcome: { endpoint: "breast-cancer-mortality" },
    statement: "After a median 20 years, breast cancer mortality in Milan I was 26.1% after conservation with irradiation and 24.3% after radical mastectomy (P=0.8).",
    evidence: [{ ...randomized, result: "bsurg-milan-breast" }],
  },
  {
    id: "bsurg-local", kind: "effect", situation: BREAST, outcome: { endpoint: "local-recurrence" },
    statement: "Milan I reported more local recurrences after conservation with radiotherapy than after radical mastectomy (8.8% versus 2.3% at 20 years).",
    evidence: [{ ...randomized, result: "bsurg-milan-local" }],
  },
  {
    id: "bsurg-b06", kind: "effect", situation: BREAST, outcome: { endpoint: "overall-survival" },
    statement: "Among 1,851 women analysed in the B-06 20-year report, neither lumpectomy with radiotherapy nor lumpectomy alone showed a significant survival difference from total mastectomy (death hazard ratios 0.97 and 1.05 respectively).",
    evidence: [
      { ...randomized, result: "bsurg-b06-death-rt", applicability: { imprecise: "The confidence interval from 0.83 to 1.14 allows benefit or harm." } },
      { ...randomized, result: "bsurg-b06-death-alone", applicability: { imprecise: "The interval from 0.90 to 1.23 includes no effect." },
        overlapNote: "Both comparisons use the same total mastectomy arm." },
      abstract("Fisher et al., NSABP B-06 twenty-year report", "12393820",
        "No significant differences were observed among the three groups of women with respect to disease-free survival, distant-disease-free survival, or overall survival."),
    ],
  },
  {
    id: "bsurg-survival", kind: "effect", situation: BREAST, outcome: { endpoint: "overall-survival" },
    statement: "Neither of the two long-term trials detected a survival advantage for mastectomy over breast conservation with irradiation among women eligible for those comparisons.",
    premises: ["bsurg-milan", "bsurg-b06"],
  },
  {
    id: "bsurg-rt-recurrence", kind: "effect", situation: BCS, outcome: { endpoint: "time-to-recurrence" },
    statement: "In the EBCTCG meta-analysis of 10,801 women from 17 randomised trials after breast conservation, irradiation reduced the 10-year risk of any first recurrence from 35.0% to 19.3% (absolute reduction 15.7%, 95% CI 13.7 to 17.7); in NSABP B-06, ipsilateral breast tumour recurrence was 14.3% with irradiation versus 39.2% without (P < 0.001).",
    evidence: [
      { ...randomized, result: "bsurg-ebct-first" },
      { ...randomized, result: "bsurg-b06-ipsilateral", applicability: { endpoint: "B-06 counted recurrence in the treated breast here. EBCTCG included regional and distant recurrence and specified a ten-year horizon." },
        overlapNote: "Webtable 1 of the EBCTCG appendix includes the B-06 lumpectomy comparison, so this adds detail about the site of recurrence only." },
    ],
  },
  {
    id: "bsurg-rt-death", kind: "effect", situation: BCS, outcome: { endpoint: "breast-cancer-mortality" },
    statement: "EBCTCG found that irradiation after conservation reduced 15-year breast cancer mortality from 25.2% to 21.4%, about one death avoided per four recurrences prevented by year 10 across the trials.",
    evidence: [
      { ...randomized, result: "bsurg-ebct-death" },
      abstract("EBCTCG, radiotherapy after breast-conserving surgery", "22019144",
        "Overall, about one breast cancer death was avoided by year 15 for every four recurrences avoided by year 10, and the mortality reduction did not differ significantly from this overall relationship in any of the three prediction categories for pN0 disease or for pN+ disease."),
    ],
  },
  {
    id: "bsurg-z0011", kind: "effect", situation: LIMITED, outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
    statement: "For women with cT1 or cT2 disease and no palpable axillary nodes planning lumpectomy, whole-breast irradiation and systemic therapy, Z0011 met its noninferiority criterion for sentinel surgery alone versus dissection (10-year overall survival 86.3% versus 83.6%, hazard ratio 0.85 with a one-sided 95% upper bound of 1.16 below the 1.3 margin, P=0.02 for noninferiority).",
    evidence: [
      { ...randomized, result: "bsurg-z0011-os", applicability: limitedNodes },
      { ...randomized, result: "bsurg-z0011-hr", applicability: limitedNodes, overlapNote: "The noninferiority test and survival rates use the same women." },
    ],
  },
  {
    id: "bsurg-axillary-control", kind: "effect", situation: SENTINEL, outcome: { endpoint: "time-to-recurrence" },
    statement: "After a positive sentinel node in clinically node-negative cT1 or cT2 disease, AMAROS found low 10-year axillary recurrence with radiation and dissection (1.82% and 0.93% respectively, hazard ratio 1.71, 95% CI 0.67 to 4.39).",
    evidence: [
      { ...randomized, result: "bsurg-amaros-recurrence" },
      { ...randomized, result: "bsurg-amaros-hr", overlapNote: "Relative effect for the same axillary events.",
        applicability: { imprecise: "Few recurrences occurred and the interval allows a substantial difference in either direction." } },
    ],
  },
  {
    id: "bsurg-arm", kind: "safety", situation: SENTINEL, outcome: { endpoint: "adverse-event" },
    statement: "In AMAROS after a positive sentinel node, 5-year lymphoedema was more frequent with dissection than axillary irradiation (24.5% versus 11.9%, P < 0.001).",
    evidence: [{ ...randomized, result: "bsurg-amaros-arm" }],
  },
  {
    id: "bsurg-needle-context", kind: "translation", situation: NEEDLE, premises: ["bsurg-arm"],
    statement: "For a node already positive on preoperative needle biopsy, AMAROS (5-year lymphoedema 24.5% after axillary dissection versus 11.9% after axillary radiotherapy in sentinel-node-positive disease, P < 0.001) gives context for discussing arm morbidity but cannot supply the absolute risk in this group.",
    assumptions: [{
      id: "direction-carries-across-detection-routes", kind: "effect-homogeneity",
      statement: "The direction of the difference in arm morbidity may carry across detection routes. The size of the difference may change with disease burden and other treatment.",
      from: ["bsurg-arm"],
      bridges: ["breastProcedure", "axillaryFinding"], carries: "direction-only", failsTo: "unknown-direction",
    }],
    evidence: [{ ...randomized, result: "bsurg-amaros-arm", applicability: {
      breastProcedure: "This is a later morbidity assessment in the trial, not an estimate made at surgical planning.",
      axillaryFinding: "AMAROS concerned clinically node-negative disease found positive at sentinel biopsy. The card is triggered by a positive needle biopsy before surgery.",
    } }],
  },
  {
    id: "bsurg-arm-incidence", kind: "rate", situation: BREAST, outcome: { endpoint: "adverse-event" },
    statement: "DiSipio estimated arm lymphoedema in 16.6% across all 72 studies and 21.4% in the 30 prospective cohorts, the basis for the description of more than one in five.",
    evidence: [
      { ...rate, result: "bsurg-disipio-all" },
      { ...rate, result: "bsurg-disipio-prospective", overlapNote: "The prospective studies form a subset of the full review." },
      abstract("DiSipio et al., lymphoedema incidence review", "23540561",
        "Our findings suggest that more than one in five women who survive breast cancer will develop arm lymphoedema.", "rate-description"),
    ],
  },
];
