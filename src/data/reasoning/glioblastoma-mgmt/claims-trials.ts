import type { ClaimInput, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { add, bev, ceteg, fields, mgmtAssays, noa, nordic, perry, replace, stupp } from "./bindings";
import { CM548, INITIAL, M, MAINTENANCE, OLDER, OLDER_M, OLDER_U, U } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const line = (id: string, applicability: Record<string, string> = {}, inference: Line["inference"] = "randomized-comparison"): Line =>
  ({ result: `gbm-${id}`, direction: "supports", inference, applicability });
const os = "overall-survival";
const pfs = "progression-free-survival";
const efs = "event-free-survival";
const trial = (id: string, situation: Situation, { intervention, comparator, regimen }: Pick<ResultBindingInput, "intervention" | "comparator" | "regimen">,
  endpoint: ResultBindingInput["endpoint"], statement: string, ...evidence: Line[]): ClaimInput => ({
  id: `gbm-${id}`, situation, assay: mgmtAssays[id], intervention, comparator, regimen, outcome: { endpoint }, statement,
  kind: endpoint === "adverse-event" ? "safety" : "effect", evidence: evidence.length ? evidence : [line(id)],
});

const tissue = "The retrospective tissue analysis included only assessable tumours. The report does not establish prespecification of this subgroup.";
const perrySubset = "Only patients with a result in this MGMT group contribute. The abstract does not establish prespecification.";
const mixed = "NOA-08 included anaplastic astrocytoma alongside glioblastoma and required age over 65, excluding age 65 itself.";
const noaSubset = "MGMT testing was available in a subset. The abstract does not establish prespecification of this comparison.";
const cm548 = "The interval from 0.9 to 1.3 allows benefit or harm.";

export const trialClaims: ClaimInput[] = [
  trial("stupp", INITIAL, stupp, os,
    "In the Stupp trial, median survival was 14.6 months with temozolomide during and after radiation versus 12.1 months with radiation alone, and five-year survival was 9.8% versus 1.9% (updated death hazard ratio 0.60).",
    line("stupp-final"),
    { ...line("stupp-median"), overlapNote: "The original median and updated hazard ratio describe the same randomised groups." },
    { ...line("stupp-five"), overlapNote: "The five-year landmark comes from the same follow-up as the updated hazard ratio." },
    { ...line("hegi-u", { subgroup: tissue }, "randomized-subgroup"), direction: "disputes",
      overlapNote: "The unmethylated subset of the same trial leaves a survival gain uncertain. It limits extrapolation of the overall result." }),
  {
    id: "gbm-hegi-prognosis", assay: mgmtAssays["hegi-prognosis"], kind: "prognosis", situation: INITIAL, outcome: { endpoint: os },
    statement: "Across treatments in the 206 assessable tumours, MGMT promoter methylation was associated with longer survival (death hazard ratio 0.45).",
    evidence: [line("hegi-prognosis", {}, "prognostic-association")],
  },
  trial("hegi-m", M, stupp, os,
    "In the methylated subgroup, adding temozolomide to radiation reduced the hazard of death (hazard ratio 0.51, 95% CI 0.31 to 0.84).",
    line("hegi-m", { subgroup: tissue }, "randomized-subgroup")),
  trial("hegi-u", U, stupp, os,
    "In the unmethylated subgroup, the estimate favoured adding temozolomide but remained compatible with no survival benefit (hazard ratio 0.69, 95% CI 0.47 to 1.02).",
    line("hegi-u", { subgroup: tissue, imprecise: "The interval includes both meaningful benefit and no effect." }, "randomized-subgroup")),
  {
    ...trial("hegi-interaction", INITIAL, stupp, os,
      "Hegi and colleagues found a larger estimated benefit with methylation, but the test for a difference in treatment effect by MGMT was underpowered and inconclusive (P=0.29).",
      line("hegi-interaction", {}, "randomized-subgroup")),
    premises: ["gbm-hegi-m", "gbm-hegi-u"],
  },
  trial("perry-os", OLDER, perry, os,
    "For people aged 65 or older in CE.6, adding temozolomide to 40 Gy in 15 fractions increased median survival from 7.6 to 9.3 months (hazard ratio 0.67).",
    line("perry-os"),
    { ...line("perry-u", { subgroup: perrySubset }, "randomized-subgroup"), direction: "disputes",
      overlapNote: "In the unmethylated subgroup of CE.6, the survival interval includes no difference. This limits extrapolation of the overall result." }),
  trial("perry-m", OLDER_M, perry, os,
    "With methylated MGMT, median survival on short-course radiation was 13.5 months with temozolomide versus 7.7 months without it (hazard ratio 0.53).",
    line("perry-m", { subgroup: perrySubset }, "randomized-subgroup")),
  trial("perry-u", OLDER_U, perry, os,
    "With unmethylated MGMT, median survival on short-course radiation was 10.0 months with temozolomide versus 7.9 months without it (hazard ratio 0.75, 95% CI 0.56 to 1.01).",
    line("perry-u", { subgroup: perrySubset, imprecise: "The interval includes no effect. A survival gain remains possible." }, "randomized-subgroup")),
  {
    ...trial("perry-interaction", OLDER, perry, os,
      "The CE.6 test for a difference in survival benefit by MGMT status was inconclusive (interaction P=0.08).",
      line("perry-interaction", {}, "randomized-subgroup")),
    premises: ["gbm-perry-m", "gbm-perry-u"],
  },
  trial("noa-os", OLDER, noa, os,
    "Among 373 treated patients with malignant astrocytoma in NOA-08, dose-dense temozolomide alone met the trial’s noninferiority criterion against radiation alone (median survival 8.6 versus 9.6 months, hazard ratio 1.09).",
    line("noa-os", { cancer: mixed, imprecise: "The interval from 0.84 to 1.42 includes no effect. The noninferiority test does not establish equality." })),
  trial("noa-m", OLDER_M, noa, efs,
    "In the methylated NOA-08 subgroup, median event-free survival from surgery was 8.4 months with temozolomide alone versus 4.6 months with radiation alone.",
    line("noa-m", { cancer: mixed, subgroup: noaSubset }, "randomized-subgroup")),
  trial("noa-u", OLDER_U, noa, efs,
    "In the unmethylated NOA-08 subgroup, median event-free survival from surgery was 3.3 months with temozolomide alone versus 4.6 months with radiation alone.",
    line("noa-u", { cancer: mixed, subgroup: noaSubset }, "randomized-subgroup")),
  trial("nordic-os", OLDER, nordic, os,
    "The Nordic trial found no clear survival difference between temozolomide alone and short-course radiation alone (median 8.4 versus 7.4 months, hazard ratio 0.82).",
    line("nordic-os", { gbmAgeGroup: "The Nordic population extended below the age of 65.", imprecise: "The interval from 0.63 to 1.06 does not establish equivalence." })),
  {
    id: "gbm-nordic-marker", assay: mgmtAssays["nordic-marker"], kind: "prognosis", situation: OLDER, outcome: { endpoint: os },
    statement: "In the Nordic trial, methylation was associated with longer survival among temozolomide recipients (hazard ratio 0.56) but showed no clear association among radiation recipients (hazard ratio 0.97).",
    evidence: ["nordic-tmz", "nordic-rt"].map(id => line(id, { gbmAgeGroup: "The Nordic trial also included people younger than 65." }, "prognostic-association")),
  },
  trial("ef-os", MAINTENANCE, fields, os,
    "In EF-14, median survival from randomisation after chemoradiation was 20.9 months with tumour treating fields and maintenance temozolomide versus 16.0 months with maintenance temozolomide alone (hazard ratio 0.63)."),
  trial("ef-pfs", MAINTENANCE, fields, pfs,
    "In EF-14 after chemoradiation for glioblastoma, adding tumour treating fields to maintenance temozolomide prolonged progression-free survival from randomisation over maintenance temozolomide alone (median 6.7 versus 4.0 months; hazard ratio 0.63, 95% CI 0.52 to 0.76, P < 0.001)."),
  trial("ef-skin", MAINTENANCE, fields, "adverse-event",
    "EF-14 specified at least 18 hours of device use daily, and 52% of people receiving it had mild to moderate skin toxicity under the scalp arrays.",
    line("ef-skin", {}, "rate-description")),
  trial("ceteg-os", M, ceteg, os,
    "In the 129 patients starting assigned chemotherapy in CeTeG, median survival was 48.1 months with lomustine and temozolomide versus 31.4 with standard temozolomide (log-rank P=0.0492, hazard ratio 0.60, 95% CI 0.35 to 1.03).",
    line("ceteg-os", { imprecise: "The confidence interval includes no effect even though the planned stratified log-rank test met its threshold." })),
  trial("ceteg-tox", M, ceteg, "adverse-event",
    "In CeTeG/NOA-09 for newly diagnosed MGMT-methylated glioblastoma, grade 3 or higher adverse events occurred in 59% (39 of 66) with lomustine plus temozolomide versus 51% (32 of 63) with standard temozolomide."),
  trial("ava-pfs", INITIAL, bev, pfs,
    "In AVAglio, adding bevacizumab increased median progression-free survival from 6.2 to 10.6 months (hazard ratio 0.64)."),
  trial("rtog-pfs", INITIAL, bev, pfs,
    "In RTOG-0825, median progression-free survival was longer with bevacizumab (10.7 versus 7.3 months), but P=0.007 missed the prespecified threshold of 0.004."),
  trial("bev-os", INITIAL, bev, os,
    "Neither AVAglio nor RTOG-0825 showed longer overall survival when bevacizumab was added to chemoradiation (death hazard ratios 0.88 and 1.13 respectively).",
    line("ava-os", { imprecise: "The interval from 0.76 to 1.02 includes no effect." }),
    line("rtog-os", { imprecise: "The interval from 0.93 to 1.37 includes no effect and possible harm." })),
  trial("cm498-os", U, replace, os,
    "In CheckMate-498 for unmethylated tumours, median survival was shorter with nivolumab than with temozolomide alongside radiation (13.4 versus 14.9 months, hazard ratio 1.31)."),
  trial("cm498-pfs", U, replace, pfs,
    "Replacing temozolomide with nivolumab in CheckMate-498 increased the hazard of progression or death (hazard ratio 1.38)."),
  trial("cm548-os", CM548, add, os,
    "In CheckMate-548 for methylated or indeterminate tumours, adding nivolumab to chemoradiation did not improve overall survival (median 28.9 versus 32.1 months, hazard ratio 1.1).",
    line("cm548-os", { imprecise: cm548 })),
  trial("cm548-pfs", CM548, add, pfs,
    "CheckMate-548 also found no improvement in progression-free survival by blinded central review (median 10.6 versus 10.3 months, hazard ratio 1.1).",
    line("cm548-pfs", { imprecise: cm548 })),
];
