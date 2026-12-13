import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { art, bv, pld } from "./bindings";
import { localTherapy, noClassicRct, noImmunotherapyRct, noTransplantRct, reduceImmunosuppression } from "./claims";
import { ksId } from "./cohorts";
import * as s from "./situations";

export const ksDecisionId = "kaposi-sarcoma-decision";
const reason = (id: string, summary: string) => ({ claim: ksId(id), summary });

const heart = reason("doxil-cardiac-infusion", "Boxed warnings cover heart damage and serious infusion reactions.");

export const decisions: DecisionModelInput[] = [{
  id: ksDecisionId,
  title: "Evidence on Kaposi sarcoma by type: AIDS-related, after a transplant, classic and endemic",
  situation: s.ks,
  options: [
    {
      id: ksId("art-alone"), label: "HIV treatment on its own for limited (T0) disease",
      appliesTo: s.hivT0Starting, intervention: [art], conflictsWith: [ksId("art-immediate-etoposide")],
      argumentsFor: [
        reason("edf-aids", "The European guideline puts HIV treatment first."),
        reason("a5264-response", "Adding tablets at once did not improve the outcome at 48 weeks."),
        reason("kaart-os", "Survival at one year was no different with or without added drugs."),
      ],
      argumentsAgainst: [
        reason("kaart-response", "Fewer responses than when other drugs were added."),
        reason("a5264-progression", "The sarcoma progressed sooner than with immediate tablets."),
      ],
    },
    {
      id: ksId("art-immediate-etoposide"), label: "HIV treatment plus etoposide tablets from the start",
      appliesTo: s.hivT0Starting, intervention: ["etoposide"], conflictsWith: [ksId("art-alone")],
      argumentsFor: [reason("a5264-progression", "Progression was delayed at first.")],
      argumentsAgainst: [reason("a5264-response", "No better than waiting, by 48 weeks.")],
    },
    {
      id: ksId("art-pld"), label: "HIV treatment with liposomal doxorubicin",
      appliesTo: s.hivChemo, intervention: [pld],
      argumentsFor: [
        reason("edf-systemic-pld", "A guideline first-line drug for extensive disease."),
        reason("northfelt-orr", "More responses than a three-drug mix."),
        reason("stewart-orr", "More responses than a two-drug mix."),
        reason("martin-response", "More responses than HIV treatment alone, in a small trial."),
        reason("cianfrocca-os", "Survival at 2 years was similar to paclitaxel."),
        reason("us-doxil-indication", "Approved in the United States after earlier chemotherapy has failed or was not tolerated."),
      ],
      argumentsAgainst: [heart],
    },
    {
      id: ksId("art-paclitaxel"), label: "HIV treatment with paclitaxel",
      appliesTo: s.hivChemo, intervention: ["paclitaxel"],
      argumentsFor: [
        reason("edf-systemic-paclitaxel", "A guideline first-line drug for extensive disease."),
        reason("a5263-bv-pfs", "Held the disease back in more people than a two-drug mix, where resources were limited."),
        reason("a5263-etop-pfs", "Held the disease back in more people than tablets, where resources were limited."),
        reason("cianfrocca-orr", "Responses were similar to the liposomal drug."),
        reason("cianfrocca-pfs", "Time without progression was not significantly different from the liposomal drug."),
        reason("cianfrocca-os", "Survival at 2 years was similar to the liposomal drug."),
      ],
      argumentsAgainst: [
        reason("cianfrocca-toxicity", "Somewhat more severe side effects in the small comparison."),
        reason("paclitaxel-neutrophil", "Not to be given when the neutrophil count is very low."),
      ],
    },
    {
      id: ksId("art-liposomal-daunorubicin"), label: "HIV treatment with liposomal daunorubicin",
      appliesTo: s.hivChemo, intervention: ["liposomal-daunorubicin"],
      argumentsFor: [
        reason("gill-orr", "Responses similar to a three-drug mix."),
        reason("gill-os", "Survival not significantly different from the three-drug mix."),
      ],
      argumentsAgainst: [
        reason("gill-neutropenia", "More very low white cell counts than with the three-drug mix."),
        reason("daunoxome-us-withdrawn", "The product tested, DaunoXome, has had no US approval since December 2021."),
      ],
    },
    {
      id: ksId("art-bleomycin-vincristine"), label: "HIV treatment with bleomycin and vincristine",
      appliesTo: s.hivT1, intervention: bv,
      argumentsFor: [],
      argumentsAgainst: [
        reason("a5263-bv-pfs", "Fewer people free of progression than on paclitaxel."),
        reason("stewart-orr", "Fewer responses than the liposomal drug."),
        reason("stewart-discontinuation", "More people stopped early because of side effects."),
        reason("bleomycin-lung", "Can scar the lungs."),
      ],
    },
    {
      id: ksId("art-oral-etoposide"), label: "HIV treatment with etoposide tablets for advanced disease",
      appliesTo: s.hivT1, intervention: ["etoposide"],
      argumentsFor: [],
      argumentsAgainst: [reason("a5263-etop-pfs", "Far fewer people free of progression than on paclitaxel.")],
    },
    {
      id: ksId("pomalidomide"), label: "Pomalidomide, an oral immune-acting drug",
      appliesTo: s.pomalidomideFor, intervention: ["pomalidomide"], uncertainties: [noImmunotherapyRct.id],
      argumentsFor: [
        // One argument for one sentence: the HIV and non-HIV counts come from the same lines of the abstract.
        reason("pom-orr", "Most people responded, with and without HIV, in a small trial with no comparison group."),
        reason("pom-pfs", "A median of months without progression."),
        reason("us-pomalidomide-indication", "On the US label, with accelerated approval for people without HIV."),
      ],
      argumentsAgainst: [
        reason("pom-neutropenia", "Low white cell counts are common."),
        reason("pomalidomide-pregnancy", "Must not be taken in pregnancy."),
      ],
    },
    {
      id: ksId("immunosuppression-reduction"), label: "Lowering anti-rejection medicines after a transplant, led by the transplant team",
      appliesTo: s.transplant, intervention: [reduceImmunosuppression], uncertainties: [noTransplantRct.id],
      argumentsFor: [reason("edf-transplant-taper", "The European guideline describes gradually reducing medicines that suppress immunity after a transplant.")],
      argumentsAgainst: [],
    },
    {
      id: ksId("sirolimus-switch"), label: "Changing to sirolimus after a kidney transplant",
      appliesTo: s.kidneyGraft, intervention: ["sirolimus"], uncertainties: [noTransplantRct.id],
      argumentsFor: [
        reason("edf-transplant-mtor", "The European guideline describes switching to an mTOR inhibitor after a transplant."),
        reason("stallone-remission", "Skin lesions cleared in a small series with no comparison group."),
      ],
      argumentsAgainst: [
        reason("sirolimus-immunosuppression", "Still suppresses immunity, with a boxed warning."),
        reason("sirolimus-graft", "Not recommended after liver or lung transplant."),
      ],
    },
    {
      id: ksId("local-therapy"), label: "Local treatment of a few lesions (classic or endemic disease)",
      appliesTo: s.localised, intervention: [localTherapy],
      argumentsFor: [reason("edf-local", "Guideline practice with high response rates, never compared in a randomised trial.")],
      argumentsAgainst: [],
    },
    {
      id: ksId("classic-pld"), label: "Liposomal doxorubicin for extensive classic or endemic disease",
      appliesTo: s.extensive, intervention: [pld], uncertainties: [noClassicRct.id],
      argumentsFor: [
        reason("edf-systemic-pld", "A guideline first-line drug for extensive disease."),
        reason("edf-classic-pld", "Recommended first in younger people with classic disease."),
      ],
      argumentsAgainst: [heart],
    },
    {
      id: ksId("classic-paclitaxel"), label: "Paclitaxel for extensive classic or endemic disease",
      appliesTo: s.extensive, intervention: ["paclitaxel"], uncertainties: [noClassicRct.id],
      argumentsFor: [reason("edf-systemic-paclitaxel", "A guideline first-line drug for extensive disease.")],
      argumentsAgainst: [],
    },
    {
      id: ksId("pembrolizumab"), label: "Pembrolizumab for extensive classic or endemic disease",
      appliesTo: s.extensive, intervention: ["pembrolizumab"], uncertainties: [noImmunotherapyRct.id],
      argumentsFor: [reason("delyon-orr", "Most people responded in a single-group trial.")],
      argumentsAgainst: [
        reason("delyon-ae", "Side effects were common."),
        reason("pembrolizumab-transplant", "Can cause rejection of a transplanted organ."),
      ],
    },
    {
      id: ksId("nivolumab-ipilimumab"), label: "Nivolumab with ipilimumab for classic disease already treated",
      appliesTo: s.classicTreated, intervention: ["nivolumab", "ipilimumab"], uncertainties: [noImmunotherapyRct.id],
      argumentsFor: [
        reason("zer-orr", "Most people responded in a single-group trial."),
        reason("zer-pfs6", "Most were free of progression at 6 months."),
      ],
      argumentsAgainst: [
        reason("zer-ae", "Some had severe side effects."),
        reason("nivolumab-transplant", "Can cause rejection of a transplanted organ."),
      ],
    },
  ],
}];
