import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { high, one, six, standard, three } from "./bindings";
import { id } from "./cohorts";
import * as s from "./situations";

const arg = (key: string, summary: string) => ({ claim: id(key), summary });

export const decisions: DecisionModelInput[] = [{
  id: "gist-treatment-decision", title: "Gastrointestinal stromal tumour treatment by mutation and prior therapy", situation: s.gist,
  options: [
    {
      id: id("adjuvant-three"), label: "Three years of adjuvant imatinib", appliesTo: s.kit(s.resected), intervention: three,
      argumentsFor: [arg("ssg-os", "More people were alive at ten years than after a one-year course."),
        arg("ssg-rfs", "Three years also reduced recurrences or deaths.")],
      argumentsAgainst: [arg("ssg-stop", "More people stopped early for reasons other than recurrence."),
        arg("adjuvant-resistance", "The evidence does not extend to resistant PDGFRA D842V or KIT/PDGFRA wild-type disease.")],
    },
    {
      id: id("adjuvant-one"), label: "One year of adjuvant imatinib", appliesTo: s.kit(s.resected), intervention: one,
      argumentsFor: [arg("z9001-rfs", "A year improved recurrence-free survival over placebo in a broader group after surgery.")],
      argumentsAgainst: [arg("ssg-os", "Survival was worse than with three years in high-risk disease."),
        arg("z9001-ae", "Severe side effects occurred more often than with placebo.")],
    },
    {
      id: id("adjuvant-six"), label: "Discuss continuing imatinib to six years after tolerating three", appliesTo: s.kit(s.extension), intervention: six,
      argumentsFor: [arg("imadgist-dfs", "Continuing reduced the risk of recurrence or death compared with stopping.")],
      argumentsAgainst: [arg("imadgist-os", "A longer life has yet to be shown.")],
    },
    {
      id: id("imatinib-standard"), label: "First-line imatinib at 400 mg daily", appliesTo: s.eleven(s.first), intervention: standard,
      argumentsFor: [arg("standard-dose", "This is the usual starting dose for KIT exon eleven disease."),
        arg("b2222-response", "The early dose trial showed tumour shrinkage with imatinib."),
        arg("meta-os", "Starting higher did not improve overall survival in the pooled trials."),
        arg("s0033-ae", "The higher dose caused more severe toxicity.")],
      argumentsAgainst: [arg("meta-interaction", "The higher dose delayed progression in the separate KIT exon nine subgroup.")],
    },
    {
      id: id("imatinib-high"), label: "First-line imatinib at 400 mg twice daily", appliesTo: s.nine, intervention: high,
      argumentsFor: [arg("high-dose", "GEIS recommends this schedule for KIT exon nine disease."),
        arg("meta-exon9", "In this subgroup, progression-free survival was longer with 800 mg daily than with 400 mg.")],
      argumentsAgainst: [arg("eortc-reduce", "More patients needed dose reductions."), arg("meta-os", "Overall survival was similar across doses.")],
    },
    {
      id: id("avapritinib"), label: "First-line avapritinib for PDGFRA D842V", appliesTo: s.d842v, intervention: ["avapritinib"],
      argumentsFor: [arg("d842v-first", "GEIS supports first-line use for this mutation."),
        arg("navigator-response", "Most people with this imatinib-resistant mutation responded in NAVIGATOR."),
        arg("navigator-pfs", "The study followed patients for progression without a comparison group.")],
      argumentsAgainst: [arg("navigator-cognitive", "Changes in memory or thinking were common."),
        arg("navigator-bleeding", "Bleeding inside the skull was reported."),
        arg("navigator-stop", "Some people stopped treatment because of side effects.")],
    },
    {
      id: id("sunitinib"), label: "Sunitinib after imatinib failure or intolerance", appliesTo: s.kit(s.second), intervention: ["sunitinib"],
      argumentsFor: [arg("sunitinib-ttp", "Sunitinib delayed progression compared with placebo."),
        arg("intrigue-pfs", "Ripretinib did not outperform sunitinib overall in INTRIGUE.")],
      argumentsAgainst: [arg("intrigue-ae", "Severe side effects were more frequent than with ripretinib."),
        arg("sunitinib-fatigue", "Severe fatigue was reported."),
        arg("sunitinib-os", "Crossover limits the survival comparison against placebo.")],
      uncertainties: [id("peak-registry")],
    },
    {
      id: id("ripretinib-second"), label: "Discuss the second-line ripretinib evidence", appliesTo: s.kit(s.second), intervention: ["ripretinib"],
      argumentsFor: [arg("intrigue-ae", "Fewer people had severe side effects than on sunitinib.")],
      argumentsAgainst: [arg("intrigue-pfs", "INTRIGUE did not show superior progression-free survival."),
        arg("intrigue-os", "Final survival results remained uncertain."),
        arg("intrigue-loop", "Only exploratory evidence favours ripretinib when blood shows KIT exon 11 plus only exon 17 or 18 mutations."),
        arg("intrigue-pocket", "In contrast, the subgroup with additional mutations confined to the binding pocket favoured sunitinib.")],
      uncertainties: [id("insight-pending")],
    },
    {
      id: id("regorafenib"), label: "Regorafenib after imatinib and sunitinib", appliesTo: s.kit(s.third), intervention: ["regorafenib"],
      argumentsFor: [arg("grid-pfs", "Regorafenib delayed progression compared with placebo."),
        arg("voyager-pfs", "Avapritinib did not outperform regorafenib in unselected later-line disease.")],
      argumentsAgainst: [arg("grid-ae", "Severe drug-related side effects were more common than on placebo."),
        arg("grid-os", "Crossover complicates the survival comparison.")],
    },
    {
      id: id("ripretinib-fourth"), label: "Ripretinib after imatinib, sunitinib and regorafenib", appliesTo: s.kit(s.fourth), intervention: ["ripretinib"],
      argumentsFor: [arg("invictus-pfs", "Ripretinib prolonged progression-free survival over placebo.")],
      argumentsAgainst: [arg("invictus-ae", "Serious treatment-related events occurred."),
        arg("invictus-os", "The trial could not formally test the overall survival difference.")],
    },
  ],
}];
