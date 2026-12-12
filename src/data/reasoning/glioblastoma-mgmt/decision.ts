import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { CM548, INITIAL, M, MAINTENANCE, OLDER, OLDER_M, OLDER_U, U } from "./situations";

const reason = (claim: string, summary: string) => ({ claim: `gbm-${claim}`, summary });
const singleAgentSurvival = [
  reason("noa-os", "Overall, dose-dense temozolomide met the NOA-08 survival criterion for noninferiority to radiation."),
  reason("nordic-os", "The Nordic trial found no clear survival difference between temozolomide and short-course radiation alone."),
];
const combinedTreatment = [
  reason("stupp", "Adding temozolomide to conventional radiation prolonged survival compared with radiation alone."),
  reason("hegi-interaction", "The tissue analysis could not establish a difference in that benefit by MGMT status."),
  reason("perry-os", "Adding temozolomide to short-course radiation prolonged survival in older patients overall."),
  reason("perry-interaction", "CE.6 also left the difference in benefit by MGMT status uncertain."),
];
const tmz = ["temozolomide"];
const radiation = { kind: "radiotherapy", id: "brain-radiotherapy" } as const;
// Fitness is judged separately from age. The discussion labels preserve trial criteria that
// the shared fitness categories cannot express, including Karnofsky thresholds.
export const decisions: DecisionModelInput[] = [{
  id: "glioblastoma-1l-decision", title: "Newly diagnosed IDH-wildtype glioblastoma, initial treatment and maintenance",
  situation: { cancer: "glioblastoma" },
  options: [
    {
      id: "standard", label: "Discuss conventional radiation with concurrent and adjuvant temozolomide",
      appliesTo: { ...INITIAL, treatmentFitness: ["fit"] }, intervention: [...tmz, radiation], conflictsWith: ["short", "lomustine"],
      argumentsFor: [
        reason("standard", "The guideline supports this approach in IDH-wildtype disease."),
        reason("stupp", "The survival advantage persisted through five years."),
        reason("mgmt", "An unmethylated result alone cannot establish absence of benefit."),
      ],
    },
    {
      id: "short", label: "Discuss short-course radiation with temozolomide if conventional chemoradiation is unsuitable and ECOG is 0 to 2",
      appliesTo: { ...OLDER, treatmentFitness: ["less-fit"], performanceStatus: ["0-1", "2"] }, intervention: [...tmz, radiation],
      argumentsFor: [reason("short-course", "CE.6 found longer survival when temozolomide was added to short-course radiation.")],
      argumentsAgainst: [reason("perry-interaction", "The size of the benefit by MGMT group is uncertain.")],
      conflictsWith: ["standard", "tmz-alone", "rt-alone", "supportive"],
    },
    {
      id: "tmz-alone", label: "Discuss temozolomide alone if combined treatment is too burdensome",
      appliesTo: { ...OLDER_M, treatmentFitness: ["less-fit"] }, intervention: tmz,
      argumentsFor: [
        reason("single", "The guideline includes this option for methylated tumours."),
        reason("noa-m", "Event-free survival favoured temozolomide over radiation alone."),
        ...singleAgentSurvival,
      ],
      argumentsAgainst: [
        ...combinedTreatment,
        reason("hegi-m", "Survival favoured adding temozolomide to radiation in methylated tumours. This does not compare against temozolomide alone."),
        reason("perry-m", "Combined treatment helped compared with short-course radiation alone. CE.6 did not compare it with temozolomide alone."),
      ],
      conflictsWith: ["short", "rt-alone", "supportive"],
    },
    {
      id: "rt-alone", label: "Discuss radiation alone if combined treatment is too burdensome",
      intervention: [radiation],
      appliesTo: { ...OLDER_U, treatmentFitness: ["less-fit"] },
      argumentsFor: [
        reason("single", "The guideline includes radiation alone for unmethylated tumours."),
        reason("noa-u", "Event-free survival favoured radiation over temozolomide alone."),
        ...singleAgentSurvival,
      ],
      argumentsAgainst: [
        ...combinedTreatment,
        reason("hegi-u", "The conventional radiation subgroup leaves a survival benefit from adding temozolomide uncertain."),
        reason("perry-u", "The CE.6 subgroup leaves room for benefit from adding temozolomide."),
      ],
      conflictsWith: ["short", "tmz-alone", "supportive"],
    },
    {
      id: "supportive", label: "Discuss supportive care alone when treatment burden or prognosis is a concern",
      appliesTo: { ...OLDER, treatmentFitness: ["less-fit", "not-fit"] },
      argumentsFor: [reason("single", "The guideline includes supportive care alone in this setting.")],
      conflictsWith: ["short", "tmz-alone", "rt-alone"],
    },
    {
      id: "fields", label: "Consider tumour treating fields during maintenance after chemoradiation if Karnofsky score is at least 70",
      appliesTo: { ...MAINTENANCE, treatmentFitness: ["fit", "less-fit"] }, intervention: tmz, requiresPrior: tmz,
      argumentsFor: [reason("ef-os", "EF-14 found longer survival from maintenance randomisation."), reason("ef-pfs", "Time without progression also increased."),
        reason("ef-eligibility", "The trial enrolled only people whose Karnofsky score was at least 70, the group this option is written for.")],
      argumentsAgainst: [reason("ef-skin", "The device requires prolonged daily wear and can irritate the scalp.")],
    },
    {
      id: "lomustine", label: "Discuss the investigational CeTeG schedule for ages 18 to 70 with Karnofsky score at least 70",
      appliesTo: { ...M, treatmentFitness: ["fit"] }, intervention: ["lomustine", ...tmz, radiation], conflictsWith: ["standard"],
      argumentsFor: [reason("ceteg-os", "The small trial suggested a survival advantage."),
        reason("ceteg-eligibility", "The trial enrolled adults aged 18 to 70 whose Karnofsky score was at least 70, the group this option is written for.")],
      argumentsAgainst: [reason("ceteg-tox", "Severe adverse events were common on both schedules.")],
      uncertainties: ["gbm-lomustine-pending"],
    },
    {
      id: "bevacizumab", label: "Review evidence against routine first-line bevacizumab with chemoradiation",
      intervention: [...tmz, radiation],
      appliesTo: { ...INITIAL, treatmentFitness: ["fit"] },
      argumentsFor: [reason("bev-os", "Neither survival comparison showed an advantage."), reason("rtog-pfs", "RTOG missed its progression-free survival threshold.")],
      argumentsAgainst: [reason("ava-pfs", "AVAglio showed longer progression-free survival.")],
    },
    {
      id: "retain-tmz", label: "Keep temozolomide instead of substituting nivolumab during radiation",
      intervention: [...tmz, radiation],
      appliesTo: { ...U, treatmentFitness: ["fit"] },
      argumentsFor: [reason("cm498-os", "Survival was shorter after substitution."), reason("cm498-pfs", "The hazard of progression or death was also higher."),
        reason("cm498-resection", "The authors reported similar survival findings after complete and partial tumour removal."),
        reason("cm498-fatal", "The investigators attributed deaths to treatment only in the nivolumab group.")],
      uncertainties: ["gbm-niraparib-pending"],
    },
    {
      id: "omit-nivolumab", label: "Avoid routine addition of nivolumab to chemoradiation",
      intervention: [...tmz, radiation],
      appliesTo: { ...CM548, treatmentFitness: ["fit"] },
      argumentsFor: [reason("cm548-os", "Overall survival did not improve."), reason("cm548-pfs", "Blinded review found no progression-free survival gain."),
        reason("cm548-pdl1", "The subgroup results did not establish a survival advantage by PD-L1 expression."),
        reason("cm548-severe", "Severe treatment-related side effects were more common with nivolumab.")],
    },
  ],
}];
