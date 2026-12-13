import type { DecisionModelInput } from "@/lib/reasoning/decision";
import {
  STAGE_II, STAGE_II_III, STAGE_III_DMMR, STAGE_III_HIGH_RISK, STAGE_III_LOW_RISK, STAGE_III_OLDER,
} from "./situations";

/** The pMMR branches separate the duration decision from ATOMIC. IDEA did not select patients by MMR status. */
export const decisions: DecisionModelInput[] = [
  {
    id: "colon-adjuvant-decision",
    title: "Adjuvant treatment after surgery for stage II or III colon cancer",
    situation: STAGE_II_III,
    options: [
      {
        id: "opt-colon-capox-3m",
        label: "3 months of CAPOX",
        appliesTo: { ...STAGE_III_LOW_RISK, mismatchRepair: ["proficient"] },
        intervention: ["oxaliplatin", "capecitabine"],
        argumentsFor: [
          { claim: "colon-duration-low-risk-capox", summary: "In IDEA’s exploratory T1–3 N1 CAPOX subgroup, disease-free survival was similar with 3 and 6 months." },
          { claim: "pool82-claim-p82-scot-low-capox", summary: "In SCOT, 3 months of CAPOX met the non-inferiority criterion for overall survival in low-risk stage III colon cancer." },
          { claim: "pool82-claim-p82-scot-capox-os", summary: "Across CAPOX in SCOT, 5-year overall survival was 82.5% with 3 months and 81.4% with 6 months." },
          { claim: "pool82-claim-p82-scot-capox-hr", summary: "For CAPOX in SCOT, the overall survival hazard ratio for 3 versus 6 months was 0.90 (95% CI 0.78 to 1.03)." },
          { claim: "colon-duration-neurotoxicity", summary: "Fewer people had grade 2 or worse nerve damage with 3 months of oxaliplatin." },
        ],
        argumentsAgainst: [
          { claim: "colon-capox-diarrhoea-older", summary: "Severe diarrhoea on CAPOX was more common in people aged 70 or older." },
        ],
        conflictsWith: ["opt-colon-doublet-6m", "opt-colon-fluoropyrimidine"],
      },
      {
        id: "opt-colon-doublet-6m",
        label: "6 months of CAPOX or FOLFOX",
        appliesTo: { ...STAGE_III_HIGH_RISK, mismatchRepair: ["proficient"] },
        // The pooled duration claim names the shared drug. Screen each alternative separately.
        intervention: ["oxaliplatin"],
        coAdministered: [["capecitabine"], ["fluorouracil"]],
        argumentsFor: [
          { claim: "colon-duration-high-risk", summary: "For T4 or N2 disease, 6 months improved disease-free survival over 3 months across both regimens in IDEA." },
          { claim: "colon-duration-depends-on-regimen", summary: "Among people who chose FOLFOX, disease-free survival favoured 6 months. IDEA randomized duration after the regimen was chosen." },
        ],
        argumentsAgainst: [
          { claim: "colon-duration-stage3-os", summary: "Across stage III disease, longer treatment showed no clear overall survival advantage." },
          { claim: "colon-duration-high-risk-capox", summary: "The exploratory T4 or N2 CAPOX subgroup showed no clear advantage for 6 months." },
          { claim: "colon-duration-neurotoxicity", summary: "Grade 2 or worse nerve damage was more common with 6 months of oxaliplatin." },
        ],
        conflictsWith: ["opt-colon-capox-3m", "opt-colon-fluoropyrimidine"],
      },
      {
        id: "opt-colon-atomic",
        label: "Atezolizumab with mFOLFOX6 followed by atezolizumab alone (ATOMIC)",
        appliesTo: STAGE_III_DMMR,
        intervention: ["atezolizumab", "oxaliplatin", "fluorouracil"],
        argumentsFor: [
          { claim: "colon-dmmr-stage3-atomic-dfs", summary: "Adding atezolizumab improved disease-free survival compared with mFOLFOX6 alone." },
        ],
        argumentsAgainst: [
          { claim: "colon-dmmr-stage3-atomic-safety", summary: "Grade 3 or 4 side effects were more common with atezolizumab." },
          { claim: "colon-dmmr-stage3-atomic-os-immature", summary: "Longer follow-up is needed to assess overall survival." },
        ],
        uncertainties: ["colon-no-reported-rct-adjuvant-immunotherapy-alone-stage3-dmmr"],
        conflictsWith: ["opt-colon-fluoropyrimidine"],
      },
      {
        id: "opt-colon-fluoropyrimidine",
        label: "Single-agent fluoropyrimidine without oxaliplatin",
        appliesTo: [{ ...STAGE_II, mismatchRepair: ["proficient"] }, STAGE_III_OLDER],
        intervention: ["fluorouracil"],
        argumentsFor: [
          { claim: "colon-stage2-quasar-fluorouracil", summary: "Fluorouracil with folinic acid reduced deaths and recurrences in QUASAR, which included mostly stage II disease and both colon and rectal cancers." },
          { claim: "colon-oxaliplatin-no-os-stage2", summary: "Adding oxaliplatin showed no clear overall survival benefit in stage II." },
          { claim: "colon-oxaliplatin-older", summary: "ACCENT found little evidence of benefit from adding oxaliplatin at age 70 or older, but the interaction with age was inconclusive." },
        ],
        argumentsAgainst: [
          { claim: "colon-oxaliplatin-os-stage3", summary: "Across ages, adding oxaliplatin improved overall survival in stage III." },
          { claim: "colon-dmmr-stage3-oxaliplatin-benefit", summary: "The stage III dMMR subgroup in ACCENT also showed a survival benefit from adding oxaliplatin." },
        ],
        uncertainties: ["colon-no-reported-rct-oxaliplatin-dedicated-older-stage3"],
        conflictsWith: ["opt-colon-capox-3m", "opt-colon-doublet-6m", "opt-colon-atomic"],
      },
      {
        id: "opt-colon-dynamic",
        uncertainties: ["colon-no-reported-circulate-us-result"],
        label: "Use postoperative ctDNA to guide whether to give chemotherapy (DYNAMIC)",
        appliesTo: STAGE_II,
        intervention: [],
        // DYNAMIC (PMID 40055522, Methods): cytotoxic drugs if ctDNA was detected.
        // A fluoropyrimidine alone or with oxaliplatin (FOLFOX or CAPOX). Negative tests led to observation.
        coAdministered: [["fluorouracil"], ["capecitabine"], ["fluorouracil", "oxaliplatin"], ["capecitabine", "oxaliplatin"]],
        argumentsFor: [
          { claim: "colon-stage2-dynamic-chemo-reduction", summary: "Fewer people received chemotherapy with ctDNA guidance than with standard management." },
          { claim: "colon-stage2-dynamic-rfs-os", summary: "DYNAMIC met its 2-year recurrence-free survival target. At 5 years, recurrence-free and overall survival were similar." },
        ],
        argumentsAgainst: [
          { claim: "colon-stage2-dmmr-dynamic-rfs", summary: "The evidence specific to stage II dMMR disease comes from a small exploratory subgroup." },
        ],
      },
    ],
  },
];
