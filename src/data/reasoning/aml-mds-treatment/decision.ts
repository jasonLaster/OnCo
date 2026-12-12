import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { aml, fitFlt3, fitFlt3Itd, fitFlt3WildType, fitHighRisk, relapsedFlt3, relapsedKmt2a, relapsedNpm1, remissionNoTransplant, unfit, unfitIdh1 } from "./situations";

const reason = (claim: string, summary: string) => ({ claim: "aml-" + claim, summary });
const alternatives = (self: string, ...group: string[]) => group.filter(id => id !== self);
const unfitGroup = ["aml-venetoclax-azacitidine-unfit", "aml-ivosidenib-azacitidine", "aml-venetoclax-low-dose-cytarabine"];
const fitGroup = ["aml-midostaurin-chemotherapy", "aml-quizartinib-chemotherapy", "aml-liposomal-chemotherapy", "aml-intensive-induction", "aml-venetoclax-azacitidine-fit"];
const relapsedGroup = ["aml-gilteritinib", "aml-revumenib-kmt2a", "aml-revumenib-npm1"];

// A trial match here shows which evidence applies to a person's situation. It does not determine approval or suitability.
// See mds.ts for separate higher-risk survival and lower-risk transfusion outcomes.
export const decisions: DecisionModelInput[] = [{
  id: "aml-mds-treatment-decision",
  title: "Targeted therapy and chemotherapy in acute myeloid leukaemia",
  situation: aml,
  options: [
    // ---- Newly diagnosed, not fit for intensive chemotherapy
    {
      id: "aml-venetoclax-azacitidine-unfit", label: "Venetoclax with azacitidine when intensive chemotherapy is not suitable",
      appliesTo: unfit, intervention: arms.vialeA.intervention,
      argumentsFor: [
        reason("viale-a-os", "Longer overall survival than azacitidine with placebo, still seen at the final analysis."),
        reason("viale-a-remission", "More people reached complete remission than with azacitidine alone."),
      ],
      argumentsAgainst: [reason("viale-a-safety", "Febrile neutropenia was more frequent than with azacitidine alone.")],
      uncertainties: ["aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine"],
      conflictsWith: alternatives("aml-venetoclax-azacitidine-unfit", ...unfitGroup),
    },
    {
      id: "aml-ivosidenib-azacitidine", label: "Ivosidenib with azacitidine for IDH1-mutated disease when intensive chemotherapy is not suitable",
      appliesTo: unfitIdh1, intervention: arms.agile.intervention,
      argumentsFor: [
        reason("agile-efs", "Longer event-free survival than azacitidine with placebo."),
        reason("agile-os", "Longer overall survival than azacitidine with placebo, in a small trial with a post hoc long-term analysis."),
      ],
      argumentsAgainst: [reason("agile-safety", "Neutropenia was more frequent than with azacitidine alone, and differentiation syndrome occurred.")],
      uncertainties: ["aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine"],
      conflictsWith: alternatives("aml-ivosidenib-azacitidine", ...unfitGroup),
    },
    {
      id: "aml-venetoclax-low-dose-cytarabine", label: "Venetoclax with low-dose cytarabine when intensive chemotherapy is not suitable",
      appliesTo: unfit, intervention: arms.vialeC.intervention,
      argumentsFor: [
        reason("viale-c-remission", "More people reached remission than with low-dose cytarabine alone."),
        reason("viale-c-efs", "Longer event-free survival at the additional follow-up analysis."),
      ],
      argumentsAgainst: [
        reason("viale-c-os", "The planned primary survival analysis was not statistically significant."),
        reason("viale-c-os-risk-2021", "Subgroup survival direction across cytogenetic risk groups was reported without an interaction test."),
        reason("viale-c-safety", "Neutropenia was more frequent than with low-dose cytarabine alone."),
      ],
      conflictsWith: alternatives("aml-venetoclax-low-dose-cytarabine", ...unfitGroup),
    },

    // ---- Newly diagnosed, fit for intensive chemotherapy
    {
      id: "aml-midostaurin-chemotherapy", label: "Midostaurin added to standard chemotherapy for FLT3-mutated disease",
      appliesTo: fitFlt3, intervention: arms.ratify.intervention,
      argumentsFor: [
        reason("ratify-os", "Longer overall survival than placebo with standard chemotherapy."),
        reason("ratify-efs", "Longer event-free survival than placebo with standard chemotherapy."),
        reason("ratify-subtypes", "The benefit was consistent across the FLT3 subtypes."),
        reason("ratify-safety", "Severe adverse events were similar to placebo."),
      ],
      uncertainties: ["aml-no-midostaurin-vs-quizartinib"],
      conflictsWith: alternatives("aml-midostaurin-chemotherapy", ...fitGroup),
    },
    {
      id: "aml-quizartinib-chemotherapy", label: "Quizartinib added to standard chemotherapy for FLT3-ITD-positive disease",
      appliesTo: fitFlt3Itd, intervention: arms.quantum.intervention,
      argumentsFor: [reason("quantum-first-os", "Longer overall survival than placebo with standard chemotherapy.")],
      argumentsAgainst: [reason("quantum-first-safety", "Severe adverse events were common in both groups, and the abstract read here does not report QTc prolongation.")],
      uncertainties: ["aml-no-midostaurin-vs-quizartinib"],
      conflictsWith: alternatives("aml-quizartinib-chemotherapy", ...fitGroup),
    },
    {
      id: "aml-liposomal-chemotherapy", label: "Liposomal daunorubicin and cytarabine for high-risk or secondary disease",
      appliesTo: fitHighRisk, intervention: arms.cpx.intervention,
      argumentsFor: [
        reason("cpx-351-os", "Longer overall survival than standard cytarabine and daunorubicin, still seen after five years."),
        reason("cpx-351-remission", "A higher remission rate than standard cytarabine and daunorubicin."),
        reason("cpx-351-safety", "Early mortality was lower, although the differences were not statistically significant."),
      ],
      uncertainties: ["aml-no-phase-iii-venetoclax-azacitidine-vs-induction"],
      conflictsWith: alternatives("aml-liposomal-chemotherapy", ...fitGroup),
    },
    {
      id: "aml-intensive-induction", label: "Standard intensive induction with cytarabine and an anthracycline (7+3)",
      appliesTo: { ...fitFlt3WildType, amlOrigin: ["de-novo"] }, intervention: ["cytarabine-7-3"],
      argumentsFor: [reason("standard-induction", "This was the conventional induction option for newly diagnosed de novo disease in PARADIGM.")],
      argumentsAgainst: [reason("paradigm-efs", "In the selected trial population, event-free survival favoured venetoclax with azacitidine."),
        reason("paradigm-safety", "Severe infection and bleeding were more common in the induction arm.")],
      uncertainties: ["aml-no-phase-iii-venetoclax-azacitidine-vs-induction"],
      conflictsWith: alternatives("aml-intensive-induction", ...fitGroup),
    },
    {
      id: "aml-venetoclax-azacitidine-fit", label: "Venetoclax with azacitidine instead of induction chemotherapy in fit adults without FLT3 mutation",
      appliesTo: fitFlt3WildType, intervention: arms.paradigm.intervention,
      argumentsFor: [
        reason("paradigm-efs", "Longer event-free survival than induction chemotherapy in a randomised phase II trial."),
        reason("paradigm-safety", "Less severe infection and haemorrhage than induction chemotherapy."),
      ],
      uncertainties: ["aml-no-phase-iii-venetoclax-azacitidine-vs-induction"],
      argumentsAgainst: [reason("paradigm-limits", "This phase II trial excluded core binding factor fusions and younger people with NPM1 mutations. Its main outcome was event-free survival.")],
      conflictsWith: alternatives("aml-venetoclax-azacitidine-fit", ...fitGroup),
    },

    // ---- First remission
    {
      id: "aml-oral-azacitidine-maintenance", label: "Oral azacitidine maintenance in first remission when transplantation is not planned",
      appliesTo: remissionNoTransplant, intervention: arms.quazar.intervention,
      argumentsFor: [
        reason("quazar-os", "Longer overall survival than placebo."),
        reason("quazar-rfs", "Longer relapse-free survival than placebo."),
      ],
      argumentsAgainst: [reason("quazar-safety", "Neutropenia was more frequent than with placebo.")],
      conflictsWith: [],
    },

    // ---- Relapsed or refractory
    {
      id: "aml-gilteritinib", label: "Gilteritinib for relapsed or refractory FLT3-mutated disease",
      appliesTo: relapsedFlt3, intervention: arms.admiral.intervention,
      argumentsFor: [
        reason("admiral-os", "Longer overall survival than salvage chemotherapy."),
        reason("admiral-remission", "More people reached complete remission with full or partial haematologic recovery."),
      ],
      argumentsAgainst: [
        reason("admiral-efs", "Event-free survival did not clearly differ from salvage chemotherapy."),
        reason("admiral-safety", "Febrile neutropenia was the most common severe adverse event."),
      ],
      uncertainties: ["aml-no-gilteritinib-vs-revumenib"],
      conflictsWith: alternatives("aml-gilteritinib", ...relapsedGroup),
    },
    {
      id: "aml-revumenib-kmt2a", label: "Revumenib for relapsed or refractory KMT2A-rearranged acute leukaemia",
      appliesTo: relapsedKmt2a, intervention: arms.revumenib.intervention,
      argumentsFor: [reason("augment-kmt2ar", "A remission rate above the prespecified null in a single group, with no comparator.")],
      argumentsAgainst: [reason("augment-kmt2ar-safety", "Severe differentiation syndrome and QTc prolongation occurred.")],
      conflictsWith: alternatives("aml-revumenib-kmt2a", ...relapsedGroup),
    },
    {
      id: "aml-revumenib-npm1", label: "Revumenib for relapsed or refractory NPM1-mutated disease",
      appliesTo: relapsedNpm1, intervention: arms.revumenib.intervention,
      argumentsFor: [reason("augment-npm1", "A remission rate with a median duration that was short, in a single group with no comparator.")],
      argumentsAgainst: [reason("augment-npm1-safety", "Treatment-related adverse events led some patients to stop.")],
      uncertainties: ["aml-no-gilteritinib-vs-revumenib"],
      conflictsWith: alternatives("aml-revumenib-npm1", ...relapsedGroup),
    },
  ],
}];
