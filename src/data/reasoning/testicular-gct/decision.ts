import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms, bep, ep, fieldRadiotherapy } from "./bindings";
import { salvageGap, stageTwoGap, surveillanceGap } from "./claims-absence";
import { tgctId } from "./cohorts";
import * as s from "./situations";

export const tgctDecisionId = "testicular-gct-decision";
const reason = (id: string, summary: string) => ({ claim: tgctId(id), summary });
const lung = reason("bleomycin-lung", "Bleomycin can damage the lungs, more often with poor kidney function or older age.");

export const decisions: DecisionModelInput[] = [{
  id: tgctDecisionId,
  title: "Trial evidence for testicular germ cell tumours by histology, stage and risk",
  situation: s.tgct,
  options: [
    {
      id: tgctId("surveillance-seminoma"), label: "Active surveillance after removal of the testicle (seminoma)",
      appliesTo: s.stageOneSeminoma, intervention: arms.surveillance.intervention, uncertainties: [surveillanceGap.id],
      argumentsFor: [reason("surv-dss-5y", "Very few people in surveillance series died of the cancer.")],
      argumentsAgainst: [reason("surv-seminoma-relapse", "Some people relapse and then need treatment.")],
    },
    {
      id: tgctId("carboplatin-seminoma"), label: "One dose of carboplatin after removal of the testicle (seminoma)",
      appliesTo: s.stageOneSeminoma, intervention: ["carboplatin"], uncertainties: [surveillanceGap.id],
      argumentsFor: [reason("te19-rfr-hr", "Relapse was no more common than after radiotherapy."),
        reason("te19-contralateral-hr", "Fewer new tumours in the other testicle than with radiotherapy."),
        reason("te19-wellbeing", "Less tiredness and time off work than with radiotherapy.")],
      argumentsAgainst: [],
    },
    {
      id: tgctId("radiotherapy-seminoma"), label: "Radiotherapy to the abdominal lymph nodes after removal of the testicle (seminoma)",
      appliesTo: s.stageOneSeminoma, intervention: [fieldRadiotherapy],
      argumentsFor: [reason("te19-rfr-hr", "Most people stayed free of relapse in the randomised trial.")],
      argumentsAgainst: [reason("te19-contralateral-hr", "More new tumours in the other testicle than with carboplatin."),
        reason("te19-wellbeing", "More tiredness and time off work than with carboplatin.")],
    },
    {
      id: tgctId("surveillance-non-seminoma"), label: "Active surveillance after removal of the testicle (non-seminoma)",
      appliesTo: s.stageOneNonSeminoma, intervention: arms.surveillance.intervention,
      argumentsFor: [reason("surv-dss-5y", "Very few people in surveillance series died of the cancer.")],
      argumentsAgainst: [reason("surv-nsgct-relapse", "About one in five relapse and then need treatment.")],
    },
    {
      id: tgctId("bep-one-cycle"), label: "One cycle of BEP for stage I non-seminoma with vascular invasion",
      appliesTo: s.highRiskStageOneBleomycin, intervention: bep,
      argumentsFor: [reason("111-recurrence-2y", "Few people had a malignant recurrence in a single-group study.")],
      argumentsAgainst: [reason("111-febrile-neutropenia", "Some people had fever with a low white cell count."), lung],
    },
    {
      id: tgctId("rplnd-seminoma"), label: "Lymph node surgery as first treatment for seminoma with small nodes",
      appliesTo: s.stageTwoSmallNodes, intervention: arms.sems.intervention, uncertainties: [stageTwoGap.id],
      argumentsFor: [reason("sems-rfs-2y", "Most people avoided recurrence in a single-group study.")],
      argumentsAgainst: [reason("sems-short-complications", "Surgery can cause short-term and lasting complications, including loss of ejaculation.")],
    },
    {
      id: tgctId("carboplatin-node-radiotherapy"), label: "One dose of carboplatin then radiotherapy to the involved nodes (stage II seminoma)",
      appliesTo: s.stageTwo, intervention: arms.sakk.intervention, uncertainties: [stageTwoGap.id],
      argumentsFor: [reason("sakk-pfs-3y", "Most people were free of progression at three years in a single-group study.")],
      argumentsAgainst: [reason("sakk-neutropenia", "A few people had a serious fall in white cells.")],
    },
    {
      id: tgctId("bep-three-cycles"), label: "Three cycles of BEP for good-prognosis metastatic disease",
      appliesTo: s.goodBleomycin, intervention: bep, conflictsWith: [tgctId("ep-four-cycles")],
      argumentsFor: [reason("dewit-pfs-2y", "Three cycles were as good as four."),
        reason("dewit-quality-of-life", "Quality of life was better than with four cycles.")],
      argumentsAgainst: [lung],
    },
    {
      id: tgctId("ep-four-cycles"), label: "Four cycles of EP, without bleomycin, for good-prognosis metastatic disease",
      appliesTo: s.goodEither, intervention: ep, conflictsWith: [tgctId("bep-three-cycles")],
      argumentsFor: [reason("culine-efs-4y", "Not significantly different from three cycles of BEP, and no bleomycin is given.")],
      argumentsAgainst: [reason("culine-os", "There were more deaths, a difference that could be chance.")],
    },
    {
      id: tgctId("bep-four-cycles"), label: "Four cycles of BEP for intermediate-risk or poor-risk metastatic non-seminoma",
      appliesTo: s.higherRiskNonSeminomaBleomycin, intervention: bep, conflictsWith: [tgctId("dose-dense")],
      argumentsFor: [reason("igcccg-ns-int-os", "Modern survival figures for intermediate-prognosis non-seminoma."),
        reason("igcccg-ns-poor-os", "Modern survival figures for poor-risk non-seminoma.")],
      argumentsAgainst: [lung, reason("getug13-pfs-5y-hr", "In poor-risk non-seminoma with slowly falling markers, intensified treatment delayed progression more.")],
    },
    {
      id: tgctId("bep-four-cycles-seminoma"), label: "Four cycles of BEP for intermediate-risk metastatic seminoma",
      appliesTo: s.intermediateSeminomaBleomycin, intervention: bep,
      argumentsFor: [reason("igcccg-sem-int-os", "Survival figures for intermediate-risk seminoma come from several chemotherapy regimens.")],
      argumentsAgainst: [lung],
    },
    {
      id: tgctId("dose-dense"), label: "Switching to dose-dense chemotherapy when markers fall slowly (poor-risk non-seminoma)",
      appliesTo: s.slowDeclineBleomycin, intervention: arms.getug13.intervention, conflictsWith: [tgctId("bep-four-cycles")],
      argumentsFor: [reason("getug13-pfs-5y-hr", "It delayed progression compared with continuing BEP."),
        reason("getug13-salvage-hdct", "Fewer people later needed high-dose chemotherapy.")],
      argumentsAgainst: [reason("getug13-os-hr", "A gain in survival could still be chance."),
        reason("getug13-neurotoxicity", "Serious nerve toxicity was more frequent.")],
    },
    {
      id: tgctId("tip-second-line"), label: "Paclitaxel, ifosfamide and cisplatin for a first relapse after a complete response",
      appliesTo: s.relapsedEither, intervention: arms.tip.intervention, uncertainties: [salvageGap.id],
      argumentsFor: [reason("tip-cr", "Most selected patients had all signs of cancer cleared."),
        reason("tip-pfs-2y", "About two thirds were free of progression at two years.")],
      argumentsAgainst: [],
    },
  ],
}];
