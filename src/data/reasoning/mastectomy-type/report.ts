import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Unilateral Breast Cancer Surgery Type & Contralateral Risk Reduction.
 * Compares nipple-sparing mastectomy, skin-sparing mastectomy, breast conservation, and contralateral prophylactic mastectomy.
 */
export const report: DecisionReportNarrative = {
  decisionId: "mastectomy-type-decision",
  questionTitle: "Which surgical approach fits unilateral breast cancer—and when consider surgery on the other breast?",
  lede: {
    text: "When choosing among nipple-sparing mastectomy, skin-sparing mastectomy, breast conservation with radiotherapy, and preventive removal of the opposite breast, anatomical margin checks and inherited BRCA risk matter more than registry survival associations—because no randomised trial has directly compared therapeutic nipple preservation against skin-sparing mastectomy or conservation.",
    claims: ["mst-no-direct-trial", "mst-nipple-margin", "mst-brca-guideline", "mst-cpm-balance"],
  },
  optionGroups: [
    {
      id: "ipsilateral-surgery",
      label: "Operating on the affected breast",
      summary: "Comparing nipple-sparing mastectomy, skin-sparing mastectomy, and breast-conserving surgery with radiotherapy.",
      options: ["mst-nsm", "mst-ssm", "mst-bct"],
    },
    {
      id: "contralateral-risk-reduction",
      label: "Risk-reducing surgery on the unaffected breast",
      summary: "Weighing opposite-breast cancer prevention against uncertain survival impact outside hereditary BRCA risk.",
      options: ["mst-cpm"],
    },
  ],
  comparabilityHeadline: "Observational cohorts and a Cochrane review show very uncertain survival differences between nipple-sparing and skin-sparing mastectomy, with no direct randomised surgical trial.",
  comparabilityNarrative: {
    text: "A Cochrane review comparing nipple-sparing against skin-sparing mastectomy found very uncertain survival evidence (hazard ratio of 0.70, wide 95% CI 0.28 to 1.72), and searches found no randomised survival or local recurrence trial directly comparing therapeutic nipple-sparing mastectomy with skin-sparing mastectomy or breast conservation. Registry associations favouring conservation or bilateral mastectomy reflect patient selection rather than proof that a larger or smaller operation extends life.",
    claims: [
      "mst-cochrane-os",
      "mst-no-direct-trial",
      "mst-selection",
      "mst-cpm-balance",
    ],
  },
  options: {
    "mst-nsm": {
      shortName: "Nipple-sparing mastectomy",
      studyLabel: "Cochrane / Milan / Asan / Rohrich",
      comparisonLabel: "Observational vs Skin-sparing mastectomy",
      cardSummary: {
        text: "Reasonable when imaging and pathology show a clear retro-areolar margin (including eligible BRCA carriers); observational 5- to 10-year nipple recurrence was 1.1%–3.5%, with higher implant loss if radiation follows.",
        claims: [
          "mst-brca-nipple",
          "mst-close",
          "mst-review-nipple",
          "mst-asan-nipple",
          "mst-explant",
        ],
      },
      detailNarrative: {
        text: "Short tumour-to-nipple distance alone does not automatically rule out nipple preservation if examination, imaging, and the margin behind the nipple are clear. Large series reported local recurrence of 5.3% over 94 months (Milan) and 15.1% at 10 years (Rohrich review), with higher nipple recurrence in multifocal tumours (HR 3.309) and 11.0% 5-year locoregional recurrence after preoperative chemotherapy.",
        claims: [
          "mst-close",
          "mst-milan-local",
          "mst-review-local",
          "mst-focality",
          "mst-pretreated-regional",
        ],
      },
      watchFor: {
        text: "Contraindicated for clinical nipple involvement, positive nipple margin, or inflammatory breast cancer; postoperative radiotherapy was associated with higher implant removal (OR 5.634).",
        claims: ["mst-nipple-margin", "mst-skin-assessment", "mst-explant"],
      },
    },
    "mst-ssm": {
      shortName: "Skin-sparing mastectomy (nipple removed)",
      studyLabel: "Cochrane / Consensus guideline",
      comparisonLabel: "Observational vs Nipple-sparing",
      cardSummary: {
        text: "Preserves the breast skin envelope while removing the nipple-areola complex when the nipple is involved or the retro-areolar margin is positive; local recurrence did not clearly differ from conventional mastectomy (OR 1.25).",
        claims: ["mst-nipple-margin", "mst-skin-local"],
      },
      detailNarrative: {
        text: "Skin-sparing mastectomy is chosen when nipple preservation is unsafe on clinical exam or margin pathology, while preserving skin for reconstruction. Survival evidence versus nipple-sparing mastectomy in the Cochrane review remains very uncertain (hazard ratio of 0.70).",
        claims: ["mst-nipple-margin", "mst-skin-local", "mst-cochrane-os"],
      },
      watchFor: {
        text: "Expert panels advise against preserving the breast skin in inflammatory breast cancer even after a complete clinical response to preoperative chemotherapy.",
        claims: ["mst-skin-assessment"],
      },
    },
    "mst-bct": {
      shortName: "Breast conservation + radiotherapy",
      studyLabel: "ACOSOG Z11102 / POSH / Pooled reviews",
      comparisonLabel: "Observational cohorts (no RCT vs NSM)",
      cardSummary: {
        text: "Allowed even in younger patients (≤ 40, OS HR 0.99), triple-negative disease (OR 0.64), selected 2–3-site ipsilateral tumours (5-year local recurrence 3.1%), and BRCA carriers after bilateral-risk discussion.",
        claims: [
          "mst-young",
          "mst-tnbc",
          "mst-multiple",
          "mst-brca-guideline",
        ],
      },
      detailNarrative: {
        text: "Modern cohorts show low local recurrence after breast conservation with planned radiotherapy even with two or three tumour sites in one breast, and no clear survival disadvantage in young women or BRCA carriers (POSH HR 0.96). However, registry survival gains reflect selection rather than proof of causation.",
        claims: ["mst-multiple", "mst-posh", "mst-selection", "mst-direct"],
      },
      watchFor: {
        text: "In BRCA carriers, pooled observational data showed higher local recurrence after conservation (HR 3.838) without a clear survival difference, warranting discussion of new cancers in either breast.",
        claims: ["mst-brca-local", "mst-brca-guideline"],
      },
    },
    "mst-cpm": {
      shortName: "Contralateral prophylactic mastectomy",
      studyLabel: "SEER / California Registry / BRCA cohorts",
      comparisonLabel: "Observational cohorts (no RCT)",
      cardSummary: {
        text: "Markedly reduces opposite-breast cancers (97 vs 728 in SEER; 0 over 34 months in a BRCA series), yet matched SEER breast cancer mortality was similar (8.50% vs 9.07% unilateral vs 8.54% lumpectomy).",
        claims: [
          "mst-opposite",
          "mst-prevention",
          "mst-mortality",
          "mst-cpm-balance",
        ],
      },
      detailNarrative: {
        text: "While bilateral mastectomy prevents opposite-breast cancers and showed observational mortality associations in California (HR 0.75 vs unilateral, HR 1.02 vs conservation) and BRCA carrier cohorts (HR 0.601), studies do not establish that removing a healthy opposite breast reduces breast cancer death for average-risk unilateral patients.",
        claims: [
          "p298-ca-os-bilateral-vs-unilateral-claim",
          "mst-california",
          "mst-carrier-cpm",
          "mst-cpm-balance",
        ],
      },
      watchFor: {
        text: "Preventing a second cancer does not automatically translate into lower breast cancer mortality outside high inherited risk; weigh surgical complexity and recovery carefully.",
        claims: ["mst-cpm-balance", "mst-mortality"],
      },
    },
  },
  visitPrompt: "“Is my nipple margin safe for nipple-sparing surgery or conservation, could postoperative radiotherapy affect an implant, and does my genetic or family risk justify considering surgery on the other breast?”",
  reviewedOn: "2026-12-20",
};
