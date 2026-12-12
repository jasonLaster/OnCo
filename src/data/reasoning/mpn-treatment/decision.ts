import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms, haematocritBelow45, haematocrit45to50, bestAvailable } from "./bindings";
import { afterHydroxyurea, fedratinibLabel, jakarta, manifest, momelotinibLabel, momentum, mpn, pacritinibLabel, proud, pv, ruxLabel, verify } from "./situations";

const reason = (claim: string, summary: string) => ({ claim: "mpn-" + claim, summary });

const rux = "mpn-ruxolitinib-myelofibrosis";
const pelabresib = "mpn-pelabresib-ruxolitinib";
const fedratinib = "mpn-fedratinib";
const fedratinibFirst = "mpn-fedratinib-first-line";
const momelotinib = "mpn-momelotinib";
const danazol = "mpn-danazol";
const pacritinib = "mpn-pacritinib";
const tightTarget = "mpn-haematocrit-below-45";
const looseTarget = "mpn-haematocrit-45-to-50";
const ropeg = "mpn-ropeginterferon";
const hydroxyurea = "mpn-hydroxyurea";
const ruxPv = "mpn-ruxolitinib-polycythaemia";
const bat = "mpn-best-available-after-hydroxyurea";
const rusfertide = "mpn-rusfertide";

export const decisions: DecisionModelInput[] = [{
  id: "mpn-treatment-decision", title: "Trial evidence for myelofibrosis and polycythaemia vera", situation: mpn,
  options: [
    {
      id: rux, label: "Ruxolitinib for myelofibrosis not yet treated with a JAK inhibitor, with platelets of at least 50",
      appliesTo: { ...ruxLabel, mfPriorJak: ["naive"] }, intervention: arms.comfort1.intervention, conflictsWith: [fedratinibFirst],
      uncertainties: ["mpn-no-momelotinib-vs-ruxolitinib-cytopenic"],
      argumentsFor: [reason("comfort-spleen", "Shrinks the spleen far more often than placebo."),
        reason("comfort-symptoms", "Eases symptoms far more often than placebo."),
        reason("comfort2-spleen", "Also beat the best available therapy on spleen size."),
        reason("comfort-survival", "Longer survival than placebo, despite later switching."),
        reason("comfort-discontinuation", "No more stopping for side effects than on placebo."),
        reason("rux-label-dose", "The dose can be lowered for platelets between 50 and 100."),
        reason("simplify1-symptoms", "Eased symptoms more often than momelotinib.")],
      argumentsAgainst: [reason("rux-cytopenias", "Can lower platelets, red cells and white cells."),
        reason("comfort2-survival", "The survival difference was uncertain. Crossover from best available therapy to ruxolitinib made the long-term comparison harder to interpret."),
        reason("comfort2-rpsft-5y", "The crossover-adjusted survival estimate still allowed no difference."),
        reason("comfort1-zoster", "More shingles than on placebo."),
        reason("rux-skin-cancer", "Risk of skin cancer; regular skin checks are advised."),
        reason("simplify1-transfusion", "Fewer people were free of transfusions than on momelotinib.")],
    },
    {
      id: pelabresib, label: "Pelabresib added to ruxolitinib for myelofibrosis not yet treated with a JAK inhibitor, as tested in trials",
      appliesTo: manifest, intervention: arms.manifest.intervention, conflictsWith: [rux],
      argumentsFor: [reason("manifest-spleen", "Shrinks the spleen more often than ruxolitinib alone."),
        reason("manifest-anaemia", "Severe anaemia was less frequent.")],
      argumentsAgainst: [reason("manifest-symptoms", "The extra symptom gain was not statistically clear."),
        reason("manifest-thrombocytopenia", "Severe low platelets were more frequent.")],
    },
    {
      id: fedratinibFirst, label: "Fedratinib for higher-risk myelofibrosis not yet treated with a JAK inhibitor, with platelets of at least 50",
      appliesTo: jakarta, intervention: arms.jakarta.intervention, conflictsWith: [rux],
      argumentsFor: [reason("jakarta-spleen", "Shrinks the spleen far more often than placebo."),
        reason("jakarta-symptoms", "Eases symptoms more often than placebo.")],
      argumentsAgainst: [reason("fedratinib-encephalopathy", "Boxed warning for serious brain disease; thiamine must be checked."),
        reason("jakarta-encephalopathy", "Serious brain disease, including Wernicke encephalopathy, was seen in the trial.")],
    },
    {
      id: fedratinib, label: "Fedratinib for higher-risk myelofibrosis after a JAK inhibitor, with platelets of at least 50",
      appliesTo: { ...fedratinibLabel, mfPriorJak: ["exposed"], mfPlatelets: ["50-to-99", "100-or-more"] }, intervention: arms.jakarta2.intervention, conflictsWith: [momelotinib],
      argumentsFor: [reason("jakarta2-spleen", "Some people still respond after ruxolitinib."),
        reason("jakarta2-symptoms", "Some also have fewer symptoms after ruxolitinib.")],
      argumentsAgainst: [reason("fedratinib-encephalopathy", "Boxed warning for serious brain disease; thiamine must be checked."),
        reason("jakarta2-cytopenias", "Severe anaemia and low platelets are common after earlier treatment.")],
    },
    {
      id: momelotinib, label: "Momelotinib for myelofibrosis with anaemia",
      appliesTo: momelotinibLabel, intervention: arms.momentum.intervention, conflictsWith: [danazol, pacritinib, fedratinib],
      uncertainties: ["mpn-no-momelotinib-vs-pacritinib", "mpn-no-momelotinib-vs-ruxolitinib-cytopenic"],
      argumentsFor: [reason("momentum-symptoms", "Eases symptoms more often than danazol after a JAK inhibitor."),
        reason("momentum-transfusion", "More people free of transfusions than on danazol."),
        reason("momentum-anaemia", "Less severe anaemia than on danazol."),
        reason("simplify1-spleen", "As a first JAK inhibitor, passed the test of being no worse than ruxolitinib on spleen size."),
        reason("simplify1-transfusion", "As a first JAK inhibitor, more people were free of transfusions than on ruxolitinib."),
        reason("simplify1-cytopenias", "As a first JAK inhibitor, less severe anaemia than on ruxolitinib.")],
      argumentsAgainst: [reason("momentum-platelets", "Does not spare platelets compared with danazol."),
        reason("momentum-fatal-events", "Serious and fatal events were common in this frail group."),
        reason("simplify1-symptoms", "As a first JAK inhibitor, eased symptoms less often than ruxolitinib."),
        reason("simplify1-neuropathy", "As a first JAK inhibitor, more nerve damage than with ruxolitinib."),
        reason("simplify1-discontinuation", "As a first JAK inhibitor, more people stopped for side effects.")],
    },
    {
      id: danazol, label: "Danazol for anaemia in myelofibrosis after a JAK inhibitor",
      appliesTo: momentum, intervention: ["danazol"], conflictsWith: [momelotinib],
      argumentsAgainst: [reason("momentum-symptoms", "Fewer people had symptoms halved than on momelotinib."),
        reason("momentum-anaemia", "More severe anaemia than on momelotinib.")],
    },
    {
      id: pacritinib, label: "Pacritinib for myelofibrosis with platelets below 100",
      appliesTo: { ...pacritinibLabel, mfPlatelets: ["below-50", "50-to-99"] }, intervention: arms.persist2.intervention, conflictsWith: [momelotinib],
      uncertainties: ["mpn-no-momelotinib-vs-pacritinib"],
      argumentsFor: [reason("persist2-spleen", "Shrinks the spleen more often than other available treatment."),
        { claim: "mpn-pacritinib-label", summary: "The US indication requires a platelet count below 50 billion per litre. The trial included higher counts outside that indication.",
          scopeNote: { record: "fda-vonjo-label-2026-07-30", branch: 0, dimension: "mfPlatelets", option: ["below-50", "50-to-99"], detected: ["below-50"] } }],
      argumentsAgainst: [reason("persist2-symptoms", "The symptom gain across both doses was not clear."),
        reason("persist2-thrombocytopenia", "Severe low platelets were more frequent."),
        reason("persist2-discontinuation", "More people stopped for side effects."),
        reason("pacritinib-bleeding", "Serious and fatal bleeding have occurred.")],
    },
    {
      id: tightTarget, label: "Keep the haematocrit below 45%",
      appliesTo: pv, intervention: [haematocritBelow45], conflictsWith: [looseTarget],
      argumentsFor: [reason("cytopv-target", "Fewer cardiovascular deaths and major clots.")],
    },
    {
      id: looseTarget, label: "Allow a haematocrit of 45% to 50%",
      appliesTo: pv, intervention: [haematocrit45to50], conflictsWith: [tightTarget],
      argumentsAgainst: [reason("cytopv-looser", "More cardiovascular deaths and major clots.")],
    },
    {
      id: ropeg, label: "Ropeginterferon alfa-2b for polycythaemia vera that has not failed hydroxyurea",
      appliesTo: proud, intervention: arms.proud.intervention, conflictsWith: [hydroxyurea],
      uncertainties: ["mpn-no-ropeginterferon-vs-ruxolitinib"],
      argumentsFor: [reason("proud-36m", "More complete responses than hydroxyurea by three years."),
        reason("proud-60m-molecular", "Lowers the JAK2 mutation level far more often."),
        reason("eln-interferon", "Recommended by European experts for younger people without an earlier clot.")],
      argumentsAgainst: [reason("proud-12m", "Not shown to be as good as hydroxyurea at one year."),
        reason("proud-60m-counts", "The five-year blood count difference was not clear."),
        reason("ropeginterferon-boxed", "Boxed warning for serious interferon harms."),
        reason("eln-low-risk", "Under 60 with no earlier clot, experts advise a blood-lowering medicine only for particular problems.")],
    },
    {
      id: hydroxyurea, label: "Hydroxyurea for polycythaemia vera that has not failed it",
      appliesTo: proud, intervention: ["hydroxyurea"], conflictsWith: [ropeg],
      argumentsFor: [reason("proud-12m", "At one year, responses were no lower than with ropeginterferon.")],
      argumentsAgainst: [reason("proud-36m", "Fewer complete responses by three years."),
        reason("proud-60m-molecular", "Rarely lowers the JAK2 mutation level."),
        reason("eln-low-risk", "Under 60 with no earlier clot, experts advise a blood-lowering medicine only for particular problems.")],
    },
    {
      id: ruxPv, label: "Ruxolitinib for polycythaemia vera when hydroxyurea has failed or is not tolerated",
      appliesTo: afterHydroxyurea, intervention: arms.response.intervention, conflictsWith: [bat],
      uncertainties: ["mpn-no-ropeginterferon-vs-ruxolitinib"],
      argumentsFor: [reason("response-composite", "Controls haematocrit and spleen far more often."),
        reason("response-haematocrit", "Controls the haematocrit more often."),
        reason("response2-haematocrit", "Also works when the spleen is not enlarged."),
        reason("response-symptoms", "Eases symptoms far more often."),
        reason("response-remission", "More complete blood count remissions."),
        reason("majic-complete-response", "More complete responses."),
        reason("majic-event-free", "Longer time free of clots, bleeding, transformation or death.")],
      argumentsAgainst: [reason("response-zoster", "More shingles."),
        reason("rux-skin-cancer", "Risk of skin cancer."),
        reason("response-survival", "No clear survival difference, with or without an enlarged spleen.")],
    },
    {
      id: bat, label: "Another best available therapy when hydroxyurea has failed or is not tolerated",
      appliesTo: afterHydroxyurea, intervention: [bestAvailable], conflictsWith: [ruxPv],
      argumentsAgainst: [reason("response-haematocrit", "Haematocrit control was much less often reached than with ruxolitinib."),
        reason("majic-complete-response", "Fewer complete responses than with ruxolitinib.")],
    },
    {
      id: rusfertide, label: "Rusfertide added to usual care when polycythaemia vera still needs frequent phlebotomy",
      appliesTo: verify, intervention: arms.verify.intervention,
      argumentsFor: [reason("verify-response", "Far fewer people still needed phlebotomy."),
        reason("verify-phlebotomies", "Fewer phlebotomies.")],
      argumentsAgainst: [reason("rusfertide-platelets", "Can raise the platelet count.")],
    },
  ],
}];
