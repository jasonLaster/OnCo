import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { vul } from "./cohorts";
import * as s from "./situations";

const reason = (id: string, summary: string) => ({ claim: vul(id), summary });
const recurrenceOnVulva = reason("v1-local", "Cancer can still come back on the vulva, so long follow-up is needed whatever the groin result.");
const groinSwelling = reason("v2-lymphoedema", "Removing the groin nodes caused more lasting leg swelling than radiotherapy.");
const macroComparison = reason("v2-macro", "For a deposit over 2 mm, groin recurrence was more frequent with radiotherapy alone than after node removal.");

export const decisions: DecisionModelInput[] = [{
  id: "vulvar-cancer-decision", title: "Evidence for squamous cell cancer of the vulva by stage and previous treatment",
  situation: { cancer: "vulvar" },
  options: [
    {
      id: vul("sentinel"), label: "Sentinel node biopsy, with no more groin surgery if the node is clear",
      appliesTo: s.beforeSentinelAnswer, intervention: arms.sentinel,
      argumentsFor: [
        reason("groinss-v-groin", "Few people with a single small tumour and a clear node had cancer come back in the groin."),
        reason("groinss-v-lymphoedema", "Far fewer people had lasting leg swelling than after removal of the groin nodes."),
        reason("v1-dss", "The result of the sentinel node also helps to describe the later outlook."),
        reason("v1-groin-long", "Longer follow-up counted groin recurrences separately for clear and positive nodes."),
      ],
      argumentsAgainst: [recurrenceOnVulva],
    },
    {
      id: vul("groin-radiotherapy"), label: "Radiotherapy to the groin for a sentinel node deposit of 2 mm or less",
      appliesTo: s.sentinelMicro, intervention: arms.groinRadiotherapy,
      argumentsFor: [
        reason("v2-micro", "Groin recurrence was uncommon after radiotherapy for these small deposits. There was no randomised comparison."),
        groinSwelling,
      ],
    },
    {
      id: vul("groin-dissection"), label: "Removal of the groin lymph nodes for a sentinel node deposit over 2 mm",
      appliesTo: s.sentinelMacro, intervention: arms.groinDissection,
      argumentsFor: [macroComparison],
      argumentsAgainst: [
        groinSwelling,
        { claim: "p20-fl-groin-macro-death-claim", summary: "Two-year vulvar cancer mortality did not clearly differ between groin dissection and radiotherapy alone in GROINSS-V II." },
      ],
    },
    {
      id: vul("macro-radiotherapy-warning"), label: "Why radiotherapy alone may not be enough for a groin deposit over 2 mm",
      appliesTo: s.sentinelMacro, intervention: arms.groinRadiotherapy,
      argumentsAgainst: [macroComparison],
    },
    {
      id: vul("adjuvant-radiotherapy"), label: "Radiotherapy to the groins and pelvis after surgery when groin nodes are positive",
      appliesTo: s.nodePositive, intervention: arms.adjuvant,
      argumentsFor: [
        reason("gog37-two-year", "A randomised trial favoured radiotherapy over removing the pelvic nodes at 2 years."),
        reason("gog37-cancer-death", "Fewer deaths from cancer were seen after radiotherapy at longer follow-up."),
        reason("ago-pfs", "A look back at records linked radiotherapy with fewer recurrences. This cannot show cause."),
        reason("ago-os", "Adjusted records also linked radiotherapy with longer survival. This cannot show cause."),
      ],
      argumentsAgainst: [reason("gog37-six-year", "The difference in overall survival was smaller and uncertain by 6 years.")],
    },
    {
      id: vul("cisplatin-chemoradiation"), label: "Chemoradiation with weekly cisplatin for a tumour too advanced to remove",
      appliesTo: s.advanced, intervention: arms.cisplatinChemoradiation,
      argumentsFor: [
        reason("gog205-ccr", "Many tumours could no longer be seen after treatment. There was no comparison group."),
        reason("gog205-pcr", "Most of those biopsied had no cancer in the sample."),
      ],
      argumentsAgainst: [reason("gog205-stopped", "Some people could not finish because of side effects.")],
    },
    {
      id: vul("split-course"), label: "Split-course radiotherapy with cisplatin and fluorouracil before surgery",
      appliesTo: s.advanced, intervention: arms.splitCourse,
      argumentsFor: [reason("gog101-clear", "Nearly half had no visible tumour at the time of surgery. There was no comparison group.")],
    },
    {
      id: vul("gemcitabine-chemoradiation"), label: "Chemoradiation with weekly cisplatin and gemcitabine",
      appliesTo: s.advanced, intervention: arms.gemcitabineChemoradiation,
      argumentsFor: [reason("gog279-pcr", "A newer single-arm trial found no cancer under the microscope in many people.")],
    },
    {
      id: vul("pembrolizumab"), label: "Pembrolizumab after earlier drug treatment",
      appliesTo: s.spreadTreated, intervention: arms.pembrolizumab,
      argumentsFor: [
        reason("kn158-orr", "A small share of tumours shrank. There was no comparison group."),
        reason("kn158-pdl1", "Responses occurred with and without PD-L1. The negative group was very small."),
      ],
      argumentsAgainst: [
        reason("kn158-survival", "Median survival in the study was about half a year."),
        reason("kn158-toxicity", "Severe immune side effects can occur, including fatal ones."),
      ],
    },
    {
      id: vul("nivolumab"), label: "Nivolumab for cancer that has come back or spread",
      appliesTo: s.spread, intervention: arms.nivolumab,
      argumentsFor: [reason("cm358-orr", "Only five people were studied, with vaginal and vulvar cancers pooled.")],
    },
    {
      id: vul("paclitaxel"), label: "Paclitaxel on its own for advanced or returning cancer",
      appliesTo: s.advancedOrSpread, intervention: arms.paclitaxel,
      argumentsFor: [reason("paclitaxel-response", "A few tumours shrank, usually for a short time.")],
      argumentsAgainst: [reason("paclitaxel-neutropenia", "Very low white cell counts were common and one person died.")],
    },
    {
      id: vul("cisplatin-vinorelbine"), label: "Cisplatin and vinorelbine as the first drug treatment for returning cancer",
      appliesTo: s.spreadUntreated, intervention: arms.cisplatinVinorelbine,
      argumentsFor: [reason("cormio-response", "A small series reported responses. It cannot be compared with other drugs.")],
    },
    {
      id: vul("weekly-carboplatin"), label: "Limited activity of weekly carboplatin and paclitaxel",
      appliesTo: s.advancedOrSpread, intervention: arms.weeklyCarboplatin,
      argumentsAgainst: [reason("han-response", "A very small pilot study saw no responses. It tested only a weekly schedule.")],
    },
    {
      id: vul("cisplatin-alone"), label: "Limited activity of cisplatin on its own",
      appliesTo: s.advancedOrSpread, intervention: arms.cisplatin,
      argumentsAgainst: [reason("gog-cisplatin", "An older study saw no tumours shrink at the dose tested.")],
    },
  ],
}];
