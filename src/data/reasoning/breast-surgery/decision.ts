import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { BCS, BREAST, LIMITED, MACRO, MASTECTOMY, NEEDLE, OMISSION, PLANNING } from "./situations";

const mastectomyDiscussion = { record: "nice-ng101-2025-04", branch: 0, dimension: "breastProcedure" as const, option: ["planning"], detected: ["mastectomy"] };

// Options describe discussions at successive visits. Procedure and pathology are prerequisites,
// while the radiation field is part of the proposed treatment.
export const decisions: DecisionModelInput[] = [{
  id: "breast-surgery-decision",
  title: "Local treatment for early breast cancer, from surgical planning to postoperative radiotherapy",
  situation: BREAST,
  options: [
    {
      id: "conserve-rt", label: "Plan breast conservation with radiotherapy",
      intervention: [{ kind: "radiotherapy", id: "breast-irradiation" }],
      appliesTo: [
        { ...PLANNING, conservationWithRt: ["feasible"], germlineBrca: ["pathogenic-variant"] },
        { ...PLANNING, conservationWithRt: ["feasible"] },
      ],
      conflictsWith: ["mastectomy"],
      argumentsFor: [
        { claim: "mst-brca-guideline", summary: "BRCA carriers can consider conservation and discuss the risk of a new cancer in either breast." },
        { claim: "bsurg-survival", summary: "The long-term trials found no significant survival advantage for mastectomy." },
        { claim: "bsurg-rt-recurrence", summary: "Radiotherapy reduced recurrence after conservation." },
        { claim: "bsurg-rt-death", summary: "The pooled trials also showed fewer breast cancer deaths." },
      ],
      argumentsAgainst: [
        { claim: "bsurg-margin", summary: "The margin can lead to further surgery." },
        { claim: "bsurg-local", summary: "Milan I found more local recurrences with conservation." },
      ],
    },
    {
      id: "mastectomy", label: "Plan mastectomy", appliesTo: PLANNING, conflictsWith: ["conserve-rt"],
      argumentsFor: [{ claim: "bsurg-extent", summary: "Disease extent may make conservation unsuitable." },
        { claim: "bsurg-prior-rt", summary: "Prior chest irradiation can constrain the radiation plan." }],
      argumentsAgainst: [{ claim: "bsurg-pmrt", summary: "Radiotherapy may still be indicated." }],
    },
    {
      id: "reconstruction", label: "Discuss immediate, delayed or no reconstruction before mastectomy", appliesTo: PLANNING,
      argumentsFor: [
        { claim: "bsurg-timing", scopeNote: mastectomyDiscussion,
          summary: "If mastectomy is advised, discuss both timings before surgery. Possible radiotherapy alone does not rule out immediate reconstruction, though other health conditions can." },
        { claim: "bsurg-reconstruct", scopeNote: mastectomyDiscussion,
          summary: "The NICE offer of reconstruction concerns mastectomy. You can also choose to have a mastectomy without reconstruction." },
      ],
      argumentsAgainst: [{ claim: "bsurg-trade", summary: "An immediate implant can be affected by radiotherapy." },
        { claim: "bsurg-delay", summary: "Complications can delay chemotherapy." }],
    },
    {
      id: "sentinel", label: "Stage the clinically negative axilla by sentinel biopsy",
      appliesTo: { ...PLANNING, axillaryFinding: ["clinically-negative"] },
      argumentsFor: [{ claim: "bsurg-stage", summary: "NICE uses ultrasound and needle sampling to guide staging." }],
    },
    {
      id: "clearance", label: "Discuss axillary clearance", appliesTo: [NEEDLE, MACRO],
      argumentsFor: [{ claim: "bsurg-clear", summary: "NICE offers clearance for preoperative needle-proven disease." },
        { claim: "bsurg-further", summary: "Clearance is also an option after sentinel macrometastases." }],
      argumentsAgainst: [{ claim: "bsurg-needle-context", summary: "AMAROS arm morbidity rates are indirect for needle-positive disease." },
        { claim: "bsurg-arm", summary: "More arm swelling followed clearance in AMAROS." }],
      conflictsWith: ["axillary-rt", "no-further-axilla"],
    },
    {
      id: "axillary-rt", label: "Discuss axillary irradiation instead of clearance", appliesTo: MACRO,
      intervention: [{ kind: "radiotherapy", id: "axillary-irradiation" }],
      argumentsFor: [{ claim: "bsurg-arm", summary: "Fewer people had lymphoedema with irradiation." },
        { claim: "bsurg-axillary-control", summary: "Axillary recurrence was uncommon with both treatments." }],
      conflictsWith: ["clearance", "no-further-axilla"],
    },
    {
      id: "no-further-axilla", label: "Discuss no additional axillary treatment", appliesTo: LIMITED,
      argumentsFor: [{ claim: "bsurg-discuss", summary: "NICE specifies when to discuss omission." },
        { claim: "bsurg-z0011", summary: "Z0011 met the survival criterion for omitting dissection in its selected population." }],
      conflictsWith: ["clearance", "axillary-rt"],
    },
    {
      id: "whole-breast", label: "Discuss irradiation after clear-margin breast conservation", appliesTo: BCS,
      intervention: [{ kind: "radiotherapy", id: "whole-breast-irradiation" }],
      argumentsFor: [{ claim: "bsurg-whole", summary: "NICE normally offers whole-breast irradiation after clear-margin surgery for invasive disease." }],
      uncertainties: ["bsurg-debra-pending"], conflictsWith: ["omit-breast"],
    },
    {
      id: "omit-breast", label: "Discuss omitting irradiation in the very low risk group", appliesTo: OMISSION,
      argumentsFor: [{ claim: "bsurg-omit", summary: "All NICE omission criteria must be met." }],
      argumentsAgainst: [{ claim: "bsurg-omit-rates", summary: "More local recurrences occur without irradiation." }],
      conflictsWith: ["whole-breast"],
    },
    {
      id: "pmrt", label: "Offer or consider radiotherapy after primary mastectomy according to pathology",
      intervention: [{ kind: "radiotherapy", id: "postmastectomy-radiotherapy" }],
      appliesTo: { ...MASTECTOMY, phase: ["adjuvant-after-primary-surgery"], postMastectomyRisk: ["macro-or-involved-margin", "node-negative-t3-t4-clear"] },
      argumentsFor: [{ claim: "bsurg-pmrt", summary: "Offer for involved margins or macrometastases and consider for node-negative T3 or T4 disease." }],
      uncertainties: ["bsurg-tailor-pending"],
    },
    {
      id: "omit-pmrt", label: "Avoid routine irradiation after low-risk primary mastectomy",
      appliesTo: { ...MASTECTOMY, phase: ["adjuvant-after-primary-surgery"], postMastectomyRisk: ["low"] },
      argumentsFor: [{ claim: "bsurg-pmrt-low", summary: "NICE advises against irradiation when local risk is low." }],
    },
  ],
}];
