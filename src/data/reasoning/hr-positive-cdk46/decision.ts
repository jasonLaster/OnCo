import type { DecisionModelInput } from "@/lib/reasoning/decision";
import {
  AFTER_SURGERY, COHORT_2_READER, HR_POS, NODE_NEGATIVE, NODE_POSITIVE, RESIDUAL_AFTER_NAC, STAGE_II_III,
} from "./situations";

const afterSurgery = { ...HR_POS, phase: AFTER_SURGERY };
const uncertainties = ["hrpos-no-cdk46-head-to-head", "hrpos-no-cdk46-after-olaparib-gbrca"];

// Trial populations, not prescribing criteria. Endocrine therapy is common to every option, as in bindings.ts.
export const decisions: DecisionModelInput[] = [
  {
    id: "hr-positive-cdk46-adjuvant-decision",
    title: "Adding a CDK4/6 inhibitor to endocrine therapy after surgery for HR-positive, HER2-negative early breast cancer",
    situation: afterSurgery,
    options: [
      {
        id: "opt-hrpos-abemaciclib",
        label: "Abemaciclib plus endocrine therapy (monarchE)",
        // Tumour size is unavailable. The one-to-three-node route based on size alone (at least 5 cm)
        // cannot be matched, and cohort 2 cannot be distinguished from large tumours with high Ki-67.
        appliesTo: [
          { ...NODE_POSITIVE, axillaryNodes: ["4-or-more"] },
          { ...NODE_POSITIVE, axillaryNodes: ["1-3"], histologicGrade: ["3"] },
          COHORT_2_READER,
        ],
        intervention: ["abemaciclib"],
        argumentsFor: [
          { claim: "hrpos-abemaciclib-idfs-node-positive", summary: "Adding abemaciclib for two years improved invasive disease-free survival in high-risk node-positive disease." },
          { claim: "hrpos-abemaciclib-os-node-positive", summary: "Overall survival improved in the full monarchE population." },
        ],
        argumentsAgainst: [
          { claim: "hrpos-abemaciclib-cohort-2", summary: "With one to three positive nodes and high Ki-67 as the only additional risk factor, the benefit remains uncertain." },
          { claim: "hrpos-abemaciclib-toxicity", summary: "Severe diarrhoea and blood clots were more frequent with abemaciclib." },
        ],
        uncertainties,
        conflictsWith: ["opt-hrpos-ribociclib", "opt-hrpos-palbociclib", "opt-hrpos-endocrine-alone"],
      },
      {
        id: "opt-hrpos-ribociclib",
        label: "Ribociclib plus a nonsteroidal aromatase inhibitor (NATALEE)",
        // NATALEE (PMID 41320342) allowed all IIB and III disease. Stage II cannot be split into
        // IIA/IIB here, so use the IIA criteria for N0. High genomic risk is also unavailable.
        appliesTo: [
          { ...STAGE_II_III, clinicalStage: ["III"] },
          { ...NODE_POSITIVE, clinicalStage: ["II"] },
          { ...NODE_NEGATIVE, clinicalStage: ["II"], histologicGrade: ["3"] },
          { ...NODE_NEGATIVE, clinicalStage: ["II"], histologicGrade: ["2"], ki67: ["20-percent-or-more"] },
        ],
        intervention: ["ribociclib"],
        argumentsFor: [
          { claim: "hrpos-ribociclib-idfs-stage-ii-iii", summary: "Adding ribociclib for three years improved invasive disease-free survival in stage II or III disease." },
          { claim: "hrpos-ribociclib-idfs-node-negative", summary: "The subgroup with high-risk node-negative disease also favoured ribociclib." },
          { claim: "hrpos-ribociclib-os-stage-ii-iii", summary: "Overall survival favoured ribociclib in a descriptive analysis." },
        ],
        argumentsAgainst: [
          { claim: "hrpos-ribociclib-liver-toxicity", summary: "Severe liver problems and neutropenia were more frequent with ribociclib." },
        ],
        uncertainties,
        conflictsWith: ["opt-hrpos-abemaciclib", "opt-hrpos-palbociclib", "opt-hrpos-endocrine-alone"],
      },
      {
        id: "opt-hrpos-palbociclib",
        label: "Palbociclib plus endocrine therapy (no demonstrated benefit)",
        // The residual-disease branch cannot encode PENELOPE-B's CPS-EG score.
        appliesTo: [STAGE_II_III, RESIDUAL_AFTER_NAC],
        intervention: ["palbociclib"],
        argumentsAgainst: [
          { claim: "hrpos-palbociclib-no-idfs-benefit-pallas", summary: "PALLAS found no significant improvement in invasive disease-free survival in stage II or III disease." },
          { claim: "hrpos-palbociclib-no-benefit-residual-penelope-b", summary: "PENELOPE-B found no significant improvement in invasive disease-free or overall survival in high-risk residual disease after chemotherapy." },
          { claim: "hrpos-palbociclib-discontinuation-does-not-explain-null", summary: "Many patients stopped early in PALLAS. An exploratory analysis accounting for exposure still found no clear benefit." },
        ],
        uncertainties,
        conflictsWith: ["opt-hrpos-abemaciclib", "opt-hrpos-ribociclib", "opt-hrpos-endocrine-alone"],
      },
      {
        id: "opt-hrpos-endocrine-alone",
        label: "Endocrine therapy alone",
        appliesTo: afterSurgery,
        intervention: [],
        argumentsFor: [
          { claim: "hrpos-abemaciclib-toxicity", summary: "Severe adverse effects were less frequent with endocrine therapy alone in monarchE." },
          { claim: "hrpos-ribociclib-liver-toxicity", summary: "Liver problems and neutropenia were less frequent with the aromatase inhibitor alone in NATALEE." },
        ],
        argumentsAgainst: [
          { claim: "hrpos-abemaciclib-idfs-node-positive", summary: "In high-risk node-positive disease, invasive disease-free survival was lower with endocrine therapy alone in monarchE." },
          { claim: "hrpos-ribociclib-idfs-stage-ii-iii", summary: "In NATALEE's stage II and III population, invasive disease-free survival was lower with the aromatase inhibitor alone." },
        ],
        conflictsWith: ["opt-hrpos-abemaciclib", "opt-hrpos-ribociclib", "opt-hrpos-palbociclib"],
      },
    ],
  },
];
