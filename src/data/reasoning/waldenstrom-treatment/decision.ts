import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms, monitoring } from "./bindings";
import { bruin, first, mutated, observation, venetoclax, wild, wm } from "./situations";

const reason = (claim: string, summary: string) => ({ claim, summary });
export const modelId = "waldenstrom-treatment-decision";

export const decisions: DecisionModelInput[] = [{
  id: modelId, title: "Observation and treatment for Waldenström macroglobulinaemia", situation: wm,
  options: [
    {
      id: "wm-watchful-waiting", label: "Watchful waiting without symptoms", appliesTo: observation, intervention: monitoring,
      argumentsFor: [reason("wm-observation", "The panel favours monitoring when blood cell production is preserved and IgM is not critically high.")],
    },
    {
      id: "wm-zanubrutinib", label: "Zanubrutinib for MYD88 L265P disease", appliesTo: mutated, intervention: arms.aspen.intervention,
      argumentsFor: [
        reason("wm-aspen-af", "Atrial fibrillation or flutter was less frequent than with ibrutinib."),
        reason("wm-aspen-bleeding", "Bleeding was less frequent in the original comparison. ASPEN excluded people who needed warfarin."),
      ],
      argumentsAgainst: [
        reason("wm-aspen-primary", "ASPEN did not show a statistically significant increase in complete or very good partial responses."),
        reason("wm-aspen-neutropenia", "Low neutrophil counts were more frequent than with ibrutinib."),
      ],
    },
    {
      id: "wm-ibrutinib", label: "Ibrutinib for MYD88 L265P disease", appliesTo: mutated, intervention: arms.aspen.comparator,
      argumentsFor: [reason("wm-aspen-neutropenia", "Low neutrophil counts were less frequent than with zanubrutinib.")],
      argumentsAgainst: [
        reason("wm-aspen-primary", "The difference in response did not establish equivalence. Untreated participants were unsuitable for standard chemoimmunotherapy."),
        reason("wm-aspen-af", "Atrial fibrillation or flutter was more frequent with ibrutinib."),
        reason("wm-aspen-bleeding", "The original comparison recorded more bleeding with ibrutinib."),
      ],
    },
    {
      id: "wm-ibrutinib-rituximab", label: "Ibrutinib with rituximab as first treatment", appliesTo: first, intervention: arms.innovate.intervention,
      argumentsFor: [reason("wm-innovate-pfs", "Adding ibrutinib delayed progression compared with placebo and rituximab. Overall survival benefit remains unproven.")],
      argumentsAgainst: [
        reason("wm-innovate-os", "The final iNNOVATE analysis did not establish an overall survival difference."),
        reason("wm-innovate-af", "Severe atrial fibrillation was more frequent with the combination."),
        reason("wm-innovate-flare", "IgM levels can rise suddenly with rituximab. This flare was less common when ibrutinib was added."),
        reason("wm-innovate-bleeding", "Major bleeding occurred in both groups at the same reported rate."),
      ],
    },
    {
      id: "wm-bendamustine-rituximab", label: "Fixed-duration bendamustine and rituximab", appliesTo: first, intervention: arms.stil.intervention,
      argumentsFor: [
        reason("wm-br-practice", "The consensus panel lists this as a first treatment with a planned end date."),
        reason("wm-stil-pfs", "StiL favoured this regimen over R-CHOP across several lymphomas. Its abstract gives no Waldenström-specific estimate."),
      ],
    },
    {
      id: "wm-zanubrutinib-wild", label: "Zanubrutinib for MYD88 wild-type disease", appliesTo: wild, intervention: arms.wild.intervention,
      argumentsFor: [reason("wm-aspen-wild-deep", "The separate single-arm ASPEN cohort recorded responses without a comparison group.")],
      argumentsAgainst: [reason("wm-aspen-wild-bleeding", "Major bleeding occurred in this small cohort.")],
    },
    {
      id: "wm-drc", label: "Fixed-duration dexamethasone, rituximab and cyclophosphamide (DRC)", appliesTo: first, intervention: arms.drc.intervention,
      argumentsFor: [reason("wm-drc-response", "The single-arm study recorded responses, including minor responses.")],
      argumentsAgainst: [reason("wm-drc-neutropenia", "Some people developed severe neutropenia.")],
    },
    {
      id: "wm-pirtobrutinib", label: "Pirtobrutinib after a covalent BTK inhibitor", appliesTo: bruin, intervention: arms.bruin.intervention,
      argumentsFor: [reason("wm-bruin-response", "The single-arm BRUIN study recorded responses after prior covalent BTK inhibition.")],
      argumentsAgainst: [reason("wm-bruin-toxicity", "Severe adverse events were common. One death from necrotising pneumonia was attributed to treatment.")],
    },
    {
      id: "wm-venetoclax", label: "Venetoclax after a covalent BTK inhibitor in MYD88 L265P disease", appliesTo: venetoclax, intervention: arms.venetoclax.intervention,
      argumentsFor: [reason("wm-venetoclax-response", "The single-arm study recorded responses in a group with mixed prior BTK inhibitor exposure.")],
      argumentsAgainst: [
        reason("wm-venetoclax-neutropenia", "Severe neutropenia was a recurring side effect."),
        reason("wm-venetoclax-os", "Everyone was alive at the cutoff, but the study had no comparison group to establish a survival benefit."),
      ],
    },
  ],
}];
