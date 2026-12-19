import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { chl } from "./cohorts";
import * as s from "./situations";

const reason = (id: string, summary: string) => ({ claim: chl(id), summary });
const indirect = [chl("no-direct")];

export const decisions: DecisionModelInput[] = [{
  id: "hodgkin-lymphoma-decision", title: "Treatment evidence for classical Hodgkin lymphoma", situation: s.hodgkin,
  options: [
    {
      id: "chl-short-combined", label: "Two cycles of ABVD and twenty gray of involved-field radiotherapy",
      appliesTo: s.hd10, intervention: arms.hd10.intervention,
      argumentsFor: [
        reason("hd10-regimens", "The shorter course with lower-dose radiation was as effective as four cycles and thirty gray."),
        reason("hd10-toxicity", "The shorter course caused fewer acute side effects."),
        reason("hd10-cycles", "Across radiation doses, the two chemotherapy durations gave similar freedom from treatment failure."),
        reason("hd10-os", "Overall survival did not differ significantly between the shorter and longer chemotherapy courses."),
        reason("hd10-dose", "Across chemotherapy durations, higher-dose radiation showed no significant advantage."),
      ],
    },
    {
      id: "chl-omit-field", label: "Omit involved-field radiotherapy after a negative interim PET",
      appliesTo: s.hd16, intervention: arms.hd16.intervention,
      argumentsAgainst: [reason("hd16-pfs", "Avoiding radiation came at the cost of worse disease control despite a negative scan.")],
    },
    {
      id: "chl-omit-node-f", label: "ABVD alone after a negative PET in favourable EORTC disease",
      appliesTo: s.h10F, intervention: arms.h10F.intervention,
      argumentsAgainst: [reason("h10-f", "Omitting involved-node radiotherapy reduced disease control.")],
    },
    {
      id: "chl-inrt-f", label: "ABVD and involved-node radiotherapy after a negative PET in favourable EORTC disease",
      appliesTo: s.h10F, intervention: arms.h10F.comparator,
      argumentsFor: [reason("h10-f", "Disease control was better with combined treatment than with ABVD alone.")],
    },
    {
      id: "chl-omit-node-u", label: "ABVD alone after a negative PET in unfavourable EORTC disease",
      appliesTo: s.h10U, intervention: arms.h10U.intervention,
      argumentsAgainst: [reason("h10-u", "The trial could not rule out a clinically important loss of disease control.")],
    },
    {
      id: "chl-inrt", label: "ABVD and involved-node radiotherapy after a negative PET in unfavourable EORTC disease",
      appliesTo: s.h10U, intervention: arms.h10U.comparator,
      argumentsFor: [reason("h10-u", "Disease control numerically favoured combined treatment. The size of the difference is uncertain.")],
    },
    {
      id: "chl-escalate", label: "Switch to escalated BEACOPP and involved-node radiotherapy after a positive PET",
      appliesTo: s.h10Positive, intervention: arms.h10Positive.intervention,
      argumentsFor: [reason("h10-pos", "Across both early risk groups, disease control improved at five years. The difference was no longer significant at ten years.")],
    },
    {
      id: "chl-pet-positive-abvd", label: "Continue ABVD and give involved-node radiotherapy after a positive PET",
      appliesTo: s.h10Positive, intervention: arms.h10Positive.comparator,
      argumentsAgainst: [reason("h10-pos", "The initial analysis favoured escalation. The longer follow-up did not establish a lasting difference.")],
    },
    {
      id: "chl-nivo-avd", label: "Nivolumab plus AVD", appliesTo: s.swog, intervention: arms.swog.intervention,
      uncertainties: indirect,
      argumentsFor: [
        reason("swog-pfs", "Longer progression-free survival than with brentuximab vedotin plus AVD."),
        reason("swog-neuropathy", "Fewer people developed sensory nerve problems."),
        reason("swog-stop", "Fewer people stopped all treatment early."),
      ],
      argumentsAgainst: [reason("swog-os", "Two-year overall survival was high in both groups, with little difference between them."),
        reason("swog-neutropenia", "Severe falls in neutrophil counts were more common.")],
    },
    {
      id: "chl-brecadd", label: "PET-guided BrECADD", appliesTo: s.hd21, intervention: arms.hd21.intervention,
      uncertainties: indirect,
      argumentsFor: [
        reason("hd21-pfs", "Better progression-free survival than with escalated BEACOPP."),
        reason("hd21-morbidity", "Fewer people experienced treatment-related complications."),
      ],
      argumentsAgainst: [reason("hd21-os", "Four-year overall survival was similar with BrECADD and escalated BEACOPP.")],
    },
    {
      id: "chl-beacopp", label: "PET-guided escalated BEACOPP", appliesTo: s.hd21, intervention: arms.hd21.comparator,
      argumentsAgainst: [reason("hd21-pfs", "Progression-free survival favoured BrECADD."), reason("hd21-morbidity", "More treatment-related complications than with BrECADD.")],
    },
    {
      id: "chl-bv-avd", label: "Brentuximab vedotin plus AVD", appliesTo: s.echelon, intervention: arms.echelon.intervention,
      argumentsFor: [reason("echelon-os", "Longer overall survival than with ABVD."), reason("echelon-pfs", "Disease control also improved compared with ABVD.")],
      argumentsAgainst: [
        reason("swog-pfs", "Shorter progression-free survival than with nivolumab plus AVD."),
        reason("echelon-neuropathy", "More nerve problems than with ABVD."),
        reason("echelon-fever", "More fever with low neutrophil counts than with ABVD."),
      ],
    },
    {
      id: "chl-abvd", label: "Start ABVD for advanced disease", appliesTo: s.echelon, intervention: arms.echelon.comparator,
      argumentsFor: [reason("echelon-severe", "Fewer severe side effects than with brentuximab vedotin plus AVD.")],
      argumentsAgainst: [reason("echelon-os", "Survival favoured brentuximab vedotin plus AVD.")],
    },
    {
      id: "chl-drop-bleomycin", label: "Continue with AVD after a negative PET following two cycles of ABVD",
      appliesTo: s.rathl, intervention: arms.rathl.comparator,
      argumentsFor: [
        reason("rathl-os", "Seven-year overall survival was similar whether bleomycin was stopped or continued."),
        reason("rathl-lung", "Dropping bleomycin reduced severe breathing and lung complications."),
        reason("rathl-pfs", "The original analysis narrowly missed its non-inferiority margin. Longer follow-up met it."),
      ],
    },
    {
      id: "chl-continue-bleomycin", label: "Continue ABVD after a negative interim PET in advanced disease",
      appliesTo: s.rathl, intervention: arms.rathl.intervention,
      argumentsAgainst: [reason("rathl-lung", "Severe lung and breathing problems occurred more often with continued bleomycin.")],
    },
    {
      id: "chl-consolidation", label: "Brentuximab vedotin consolidation after autologous transplant at high risk of relapse",
      appliesTo: s.aethera, intervention: arms.aethera.intervention,
      argumentsFor: [reason("aethera-pfs", "More people remained alive without progression at five years compared with placebo.")],
      argumentsAgainst: [reason("aethera-neuropathy", "More sensory nerve problems."), reason("aethera-neutropenia", "More low neutrophil counts.")],
    },
    {
      id: "chl-pembro", label: "Pembrolizumab for relapsed or refractory disease", appliesTo: s.keynote, intervention: arms.keynote.intervention,
      argumentsFor: [reason("keynote-pfs", "Longer progression-free survival than with brentuximab vedotin."), reason("keynote-neuropathy", "Fewer severe nerve problems.")],
      argumentsAgainst: [reason("keynote-lung", "More severe lung inflammation."), reason("keynote-serious", "Serious treatment-related side effects occurred more often.")],
    },
    {
      id: "chl-bv-relapse", label: "Brentuximab vedotin for relapsed or refractory disease", appliesTo: s.keynote, intervention: arms.keynote.comparator,
      argumentsFor: [reason("keynote-lung", "Severe lung inflammation occurred less often than with pembrolizumab.")],
      argumentsAgainst: [reason("keynote-pfs", "Shorter progression-free survival than with pembrolizumab."), reason("keynote-neutropenia", "Severe neutropenia occurred more often.")],
    },
  ],
}];
