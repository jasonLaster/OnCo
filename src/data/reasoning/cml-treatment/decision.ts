import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { id } from "./cohorts";
import * as s from "./situations";

// Keep the active drug list explicit, including the empty list during monitoring.
// Stopped drugs must not count as new exposures in safety and sequencing checks.
function regimen(drugs: InterventionItem[], monitoring: InterventionItem[] = []): InterventionItem[] {
  return [...drugs, ...monitoring];
}

const arg = (key: string, summary: string) => ({ claim: id(key), summary });
// Keep unknown mutation status distinct from a reported T315I at diagnosis.
const firstLine = (drug: string) => `First-line ${drug} (if T315I is present, review with a CML specialist first)`;
const firstMutation = [id("no-first-line-t315i")];
const survival = [...firstMutation, id("no-second-generation-os")];
const secondLine = [id("no-second-line-after-one-tki")];
const mutation = [id("no-t315i-head-to-head")];
const arterial = arg("pace-aoe", "Arterial blockages were a concern in the wider chronic-phase PACE cohort.");

export const decisions: DecisionModelInput[] = [{
  id: "cml-treatment-decision", title: "Chronic myeloid leukaemia in chronic phase, from diagnosis to treatment-free remission", situation: s.chronic,
  options: [
    {
      id: id("imatinib"), label: firstLine("imatinib"), appliesTo: s.first, intervention: regimen(["imatinib"]),
      argumentsFor: [arg("iris-os", "IRIS provides long-term survival follow-up."),
        arg("dasision-effusion", "Fluid around the lungs was less frequent than with dasatinib."),
        arg("enestnd-cv", "Cardiovascular events were less frequent than with nilotinib."),
        arg("bfore-liver", "Liver problems were less frequent than with bosutinib.")],
      argumentsAgainst: [arg("dasision-mmr", "Fewer people reached major molecular response than on dasatinib."),
        arg("enestnd-deep-10y", "Fewer reached deep response than on nilotinib."),
        arg("bfore-mmr", "Fewer reached major molecular response than on bosutinib.")],
      uncertainties: survival,
    },
    {
      id: id("dasatinib"), label: firstLine("dasatinib"), appliesTo: s.first, intervention: regimen(["dasatinib"]),
      argumentsFor: [arg("dasision-mmr", "More people reached major molecular response than on imatinib.")],
      argumentsAgainst: [arg("dasision-effusion", "Fluid around the lungs was more common."),
        arg("dasision-os", "Survival estimates were similar.")], uncertainties: survival,
    },
    {
      id: id("nilotinib"), label: firstLine("nilotinib"), appliesTo: s.first, intervention: regimen(["nilotinib"]),
      argumentsFor: [arg("enestnd-deep-5y", "Deep molecular responses were more common than on imatinib."),
        arg("enestnd-deep-10y", "The difference persisted in longer follow-up of the same trial.")],
      argumentsAgainst: [arg("enestnd-cv", "Cardiovascular events were more common."),
        arg("enestnd-os", "Longer overall survival was not established.")], uncertainties: survival,
    },
    {
      id: id("bosutinib"), label: firstLine("bosutinib"), appliesTo: s.first, intervention: regimen(["bosutinib"]),
      argumentsFor: [arg("bfore-mmr", "More people reached major molecular response than on imatinib.")],
      argumentsAgainst: [arg("bfore-liver", "Liver problems were more frequent."),
        arg("bfore-os", "The study did not establish longer survival.")], uncertainties: survival,
    },
    {
      id: id("asciminib-first"), label: firstLine("asciminib"), appliesTo: s.first, uncertainties: firstMutation, intervention: regimen(["asciminib"]),
      argumentsFor: [arg("asc4first-mmr", "More people reached major molecular response than with the investigator-selected drugs pooled together."),
        arg("asc4first-imatinib", "The response difference also favoured asciminib in the imatinib stratum.")],
      argumentsAgainst: [arg("asc4first-second-generation", "The comparison restricted to second-generation inhibitors was inconclusive.")],
    },
    {
      id: id("asciminib-later"), label: "Asciminib after resistance or intolerance to at least two prior inhibitors",
      appliesTo: s.ascembl, uncertainties: secondLine, intervention: regimen(["asciminib"]),
      argumentsFor: [arg("ascembl-24w", "More people reached major molecular response than on bosutinib."),
        arg("ascembl-96w", "The difference persisted in follow-up of the same trial."),
        arg("ascembl-stop", "Fewer stopped because of side effects.")],
      argumentsAgainst: [arg("ascembl-os", "A survival advantage remains uncertain.")],
    },
    {
      id: id("bosutinib-later"), label: "Bosutinib as the comparator after at least two prior inhibitors",
      appliesTo: s.ascembl, uncertainties: secondLine, intervention: regimen(["bosutinib"]),
      argumentsAgainst: [arg("ascembl-96w", "Fewer reached major molecular response than on asciminib."),
        arg("ascembl-stop", "More stopped because of side effects.")],
    },
    {
      id: id("ponatinib-later"), label: "Ponatinib with response-based dose reduction after multiple inhibitors",
      appliesTo: { ...s.later, cmlMutation: ["neither", "v299l"] }, intervention: regimen(arms.optic.intervention),
      argumentsFor: [arg("optic-response", "In OPTIC the 45 mg starting dose fell to 15 mg when BCR::ABL1 reached 1% or less on the International Scale."),
        arg("pace-mmr", "Responses were also seen in PACE after resistance or intolerance to dasatinib or nilotinib, or with T315I.")],
      argumentsAgainst: [arterial, arg("pace-os", "Survival follow-up in PACE had no comparison group.")],
    },
    {
      id: id("ponatinib-t315i"), label: "Ponatinib with response-based dose reduction for T315I",
      appliesTo: s.t315i, intervention: regimen(arms.optic.intervention),
      argumentsFor: [arg("optic-t315i", "Responses were seen in the T315I subgroup."),
        arg("optic-response", "OPTIC reduced the 45 mg and 30 mg doses to 15 mg when BCR::ABL1 reached 1% or less on the International Scale.")],
      argumentsAgainst: [arterial], uncertainties: mutation,
    },
    {
      id: id("asciminib-t315i-option"), label: "Asciminib 200 mg twice daily after prior treatment for CML with T315I",
      appliesTo: s.t315i, intervention: regimen(arms.asciminib.intervention),
      argumentsFor: [arg("asciminib-t315i", "In a single-arm study, 48.9% of evaluable patients reached major molecular response."),
        arg("asciminib-t315i-dose", "The T315I dose differs from the 80 mg once daily used in ASC4FIRST for newly diagnosed disease.")],
      argumentsAgainst: [arg("asciminib-t315i-prior-ponatinib", "Major molecular response occurred in 34.6% after ponatinib and 68.4% without prior ponatinib. The study cannot tell us why the rates differed.")],
      uncertainties: mutation,
    },
    {
      id: id("tfr-imatinib"), label: "Discuss monitored imatinib withdrawal after sustained undetectable disease",
      appliesTo: s.stim, intervention: regimen([], arms.stim.intervention),
      argumentsFor: [arg("stim1-remission", "Some people remained in molecular remission for years without imatinib."),
        arg("euro-ski-36m", "A broader study also documented sustained response off treatment.")],
      argumentsAgainst: [arg("euro-ski-24m", "Molecular relapse was common in the broader study. Discuss monitoring and when to restart.")],
    },
    {
      id: id("tfr"), label: "Discuss monitored treatment-free remission after a sustained deep response",
      appliesTo: { ...s.euro, cmlTfrHistory: ["euro-ski"] }, intervention: regimen([], arms.euro.intervention),
      argumentsFor: [arg("euro-ski-36m", "Some people maintained major molecular response after stopping.")],
      argumentsAgainst: [arg("euro-ski-24m", "Molecular relapse was common. Discuss monitoring and when to restart.")],
    },
  ],
}];
