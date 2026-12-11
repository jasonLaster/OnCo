import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { ADJUVANT, CANDIDATE, CLEAR, DEEP, IGBC, INDEX, INVASIVE, T1B } from "./situations";

const arg = (claim: string, summary: string) => ({ claim: `igbc-${claim}`, summary });
const t1b = { ...CANDIDATE, ...T1B };
const deep = { ...CANDIDATE, ...DEEP };

export const decisions: DecisionModelInput[] = [{
  id: "incidental-gallbladder-decision", situation: IGBC,
  title: "After unexpected gallbladder cancer at cholecystectomy",
  options: [
    {
      id: "review", label: "Review the pathology and operation notes with the specialist team", appliesTo: INDEX,
      argumentsFor: [arg("sample", "Confirm depth and the duct margin."), arg("spill-history", "Check for spillage and use of a bag."),
        arg("pni", "Nerve invasion may inform prognosis.")],
    },
    {
      id: "observe", label: "Observe after confirmed complete removal of mucosal disease", appliesTo: CLEAR,
      argumentsFor: [arg("observe", "The first operation can be sufficient."), arg("mucosa", "Survival was high in reported series.")],
    },
    {
      id: "duct", label: "Assess clearance of an involved duct margin", appliesTo: { ...INDEX, cysticDuctMargin: ["involved"] },
      argumentsFor: [arg("duct", "Consider what is needed to obtain a clear margin.")],
    },
    {
      id: "stage", label: "Stage before planning a second operation", appliesTo: { ...INDEX, ...INVASIVE },
      argumentsFor: [arg("stage", "Look for spread that would change the plan."), arg("nodes", "Assess suspicious nodes.")],
    },
    {
      id: "t1b-resection", label: "Discuss completion surgery for T1b", appliesTo: t1b, conflictsWith: ["t1b-surveillance"],
      argumentsFor: [arg("completion", "The consensus includes muscle invasion."), arg("extent", "Discuss liver and node surgery.")],
      argumentsAgainst: [arg("t1b-dss", "The series found no clear cancer-specific advantage."), arg("t1b-os", "The incidental comparison is uncertain.")],
      uncertainties: ["igbc-t1b-trial"],
    },
    {
      id: "t1b-surveillance", label: "Discuss surveillance as a contested alternative after clear-margin T1b surgery",
      appliesTo: { ...t1b, cysticDuctMargin: ["clear"] }, conflictsWith: ["t1b-resection"],
      argumentsFor: [arg("t1b-choice", "The added benefit of surgery is uncertain after clear-margin T1b disease."),
        arg("t1b-dss", "Disease-specific survival was similar in the international series.")],
      argumentsAgainst: [arg("completion", "Consensus favours another operation."), arg("t1b-os", "Pooled observational data favour extended surgery for overall survival.")],
      uncertainties: ["igbc-t1b-trial"],
    },
    {
      id: "completion", label: "Discuss liver bed resection with portal lymphadenectomy for T2 or T3", appliesTo: deep,
      argumentsFor: [arg("completion", "Consensus recommends re-resection when feasible."), arg("extent", "Aim for clear margins."),
        arg("deep-os", "Survival was longer in selected patients who had a second operation."), arg("nodes", "Assess regional spread.")],
      uncertainties: ["igbc-opt-in"],
    },
    {
      id: "timing", label: "Discuss timing if proceeding to completion surgery", appliesTo: CANDIDATE,
      argumentsFor: [arg("window", "The US series suggests a window for planning.")],
      argumentsAgainst: [arg("timing", "An inflexible deadline lacks evidence.")], uncertainties: ["igbc-timing-trial"],
    },
    {
      id: "t1b-capecitabine", label: "Discuss uncertainty about capecitabine after complete T1b resection",
      appliesTo: { ...ADJUVANT, ...T1B, performanceStatus: ["0-1"] }, intervention: ["capecitabine"],
      argumentsFor: [arg("adjuvant", "ASCO offers capecitabine across resected biliary cancers.")],
      argumentsAgainst: [arg("t1b-adjuvant", "The Brazilian consensus advises against chemotherapy for completely removed T1b disease."),
        arg("toxicity", "Consider treatment harms alongside uncertain benefit.")],
    },
    {
      id: "capecitabine", label: "Discuss capecitabine after recovery from definitive surgery",
      appliesTo: { ...ADJUVANT, ...DEEP, performanceStatus: ["0-1"] }, intervention: ["capecitabine"],
      argumentsFor: [arg("adjuvant", "Guidance and planned analyses support discussion."), arg("schedule", "Review the trial regimen and individual dose.")],
      argumentsAgainst: [arg("bilcap", "The primary survival test missed significance."), arg("toxicity", "Severe side effects occurred.")],
    },
  ],
}];
