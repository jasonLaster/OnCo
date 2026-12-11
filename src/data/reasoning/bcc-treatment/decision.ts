import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { ALTERNATIVE, BCC, HIGH, LOW } from "./situations";

const alternative = { ...ALTERNATIVE, bccSubtype: ["superficial" as const] };
const arg = (id: string, summary: string) => ({ claim: "bcc-" + id, summary });

// Options are discussions for a clinically assessed lesion. The superficial branch follows the
// three-arm comparison. It does not imply all other low-risk histologies are contraindications.
export const decisions: DecisionModelInput[] = [{
  id: "bcc-treatment-decision", title: "Local treatment of basal cell carcinoma", situation: BCC,
  options: [
    {
      id: "bcc-excision", label: "Standard excision with margin assessment",
      appliesTo: [LOW, HIGH].map(s => ({ ...s, bccExcision: ["suitable-and-accepted" as const] })),
      argumentsFor: [arg("excision", "First-line option for low-risk disease."), arg("margin", "Plan margins and reconstruction according to risk."),
        arg("sins-control", "Better local control than imiquimod in low-risk primary disease.")],
      argumentsAgainst: [arg("mohs-recurrent", "Mohs reduced recurrences for recurrent facial disease."), arg("pdt-appearance", "Low-risk studies favoured PDT for appearance.")],
    },
    {
      id: "bcc-mohs", label: "Mohs micrographic surgery", appliesTo: HIGH,
      argumentsFor: [arg("mohs-selection", "Consider tissue preservation and border definition."), arg("mohs-recurrent", "Direct evidence for recurrent facial tumours.")],
      argumentsAgainst: [arg("mohs-primary", "Benefit uncertain for primary facial tumours."), arg("mohs-time", "Staged surgery can take much of the day.")],
    },
    {
      id: "bcc-imiquimod", label: "Topical imiquimod", appliesTo: alternative, intervention: ["imiquimod"],
      argumentsFor: [arg("alternatives", "An option when excision is unsuitable or declined."), arg("imi-fu", "Better control than fluorouracil."), arg("imi-pdt", "Better control than MAL-PDT.")],
      argumentsAgainst: [arg("sins-control", "Less effective than excision in a mixed superficial and nodular population."), arg("sins-harms", "More local symptoms than surgery.")],
    },
    {
      id: "bcc-fluorouracil", label: "Topical fluorouracil", appliesTo: alternative, intervention: ["fluorouracil"],
      argumentsFor: [arg("alternatives", "A nonsurgical option."), arg("dutch-schedule", "Shorter course than imiquimod in the Dutch trial.")],
      argumentsAgainst: [arg("imi-fu", "More failures than with imiquimod."), arg("fu-pdt", "Advantage over MAL-PDT uncertain.")],
      uncertainties: ["bcc-short-course-clearance"],
    },
    {
      id: "bcc-pdt", label: "Methyl aminolevulinate photodynamic therapy", appliesTo: alternative, intervention: ["methyl-aminolevulinate"],
      argumentsFor: [arg("alternatives", "A nonsurgical option."), arg("pdt-appearance", "Appearance favoured PDT over surgery in mixed low-risk disease.")],
      argumentsAgainst: [arg("imi-pdt", "More failures than with imiquimod for superficial disease.")],
    },
    {
      id: "bcc-nodular-imiquimod", label: "Discuss imiquimod for selected low-risk primary nodular BCC",
      appliesTo: { ...ALTERNATIVE, bccSubtype: ["nodular"], bccPresentation: ["primary"] }, intervention: ["imiquimod"],
      argumentsFor: [arg("alternatives", "The guideline considers low-risk disease when excision is unsuitable or declined.")],
      argumentsAgainst: [arg("sins-control", "SINS used a longer course for nodular disease and found lower success overall than excision. The pooled result cannot give a nodular-only rate."),
        arg("sins-harms", "More local symptoms than surgery.")],
    },
    {
      id: "bcc-watch", label: "Discuss observation for slow growth at a non-critical site or poor treatment tolerance", appliesTo: ALTERNATIVE,
      argumentsFor: [arg("observation", "Discuss the burden of treatment and a monitoring plan.")],
      uncertainties: ["bcc-watch-satisfaction"],
    },
  ],
}];
