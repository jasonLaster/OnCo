import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { gtn } from "./cohorts";
import * as s from "./situations";

const reason = (id: string, summary: string) => ({ claim: gtn(id), summary });
const weekly = reason("weekly", "In the GOG trial, more people had a complete response with pulsed dactinomycin than with weekly methotrexate injections.");
const multi = reason("multiday", "A trial that pooled different multi-day methotrexate schedules closed early and could not settle the comparison.");
const interval = reason("interval", "In UK records, overall survival was lower for people whose pregnancy had ended at least four years earlier than for those with a more recent pregnancy. This finding cannot predict an individual outcome.");

export const decisions: DecisionModelInput[] = [{
  id: "gtn-treatment-decision", title: "Gestational trophoblastic neoplasia by type, risk and response to treatment",
  situation: { cancer: s.cancer },
  options: [
    {
      id: gtn("mtx-folinic"), label: "Methotrexate with folinic acid over eight days",
      appliesTo: s.standard, intervention: arms.folinic,
      argumentsFor: [reason("mtx", "Methotrexate injections alternate with folinic acid tablets. Ask about the visit schedule and blood tests."), multi],
      argumentsAgainst: [reason("review", "Across several schedules, first treatment failed more often with methotrexate. The pooled result includes weekly schedules.")],
    },
    {
      id: gtn("weekly-mtx"), label: "Weekly methotrexate injection into muscle",
      appliesTo: s.standard, intervention: arms.mtx,
      argumentsFor: [reason("yarandi", "Weekly methotrexate produced remissions in the Yarandi trial, though fewer than pulsed dactinomycin.")],
      argumentsAgainst: [weekly],
    },
    {
      id: gtn("dactinomycin"), label: "Dactinomycin (actinomycin D) by vein every two weeks",
      appliesTo: s.standard, intervention: arms.act,
      argumentsFor: [reason("act", "This is another single-drug option."), weekly],
      argumentsAgainst: [reason("act-harms", "Ask about nausea, vomiting and hair thinning."), multi],
    },
    {
      id: gtn("schedule-comparison"), label: "Direct comparison with the eight-day schedule",
      appliesTo: s.lower, intervention: arms.act,
      argumentsFor: [reason("folinic", "In a Chinese trial limited to the lower scores, more people reached remission on dactinomycin alone than on methotrexate with folinic acid. This comparison concerns the first drug only.")],
    },
    {
      id: gtn("upfront-review"), label: "Discuss starting with combination chemotherapy such as EMA-CO",
      appliesTo: s.adverse, intervention: arms.emaCo,
      argumentsFor: [reason("adverse", "Ask whether to start with several drugs even though the score is in the low-risk range."),
        reason("adverse-factors", "The hCG threshold depends on whether the disease followed a mole, whether it has spread and whether it is choriocarcinoma."),
        reason("resistance", "In specialist records some people needed several drugs after single drugs failed. The score alone cannot tell who will need them.")],
    },
    {
      id: gtn("switch-act"), label: "Switch from methotrexate to dactinomycin",
      appliesTo: s.switchAct, intervention: arms.act,
      argumentsFor: [reason("switch-act", "When hCG initially fell and is still low, ask if a switch is reasonable and how the team will check for another rise.")],
    },
    {
      id: gtn("switch-mtx"), label: "Switch from dactinomycin to methotrexate",
      appliesTo: s.switchMtx, intervention: arms.mtx,
      argumentsFor: [reason("switch-mtx", "If a further single drug is suitable, ask about methotrexate and how soon the team will review hCG.")],
    },
    {
      id: gtn("primary-ema-co"), label: "Discuss EMA-CO when methotrexate never worked",
      appliesTo: s.primary, intervention: arms.emaCo,
      argumentsFor: [reason("primary", "In a small review, sustained normal hCG was more common after EMA-CO than after switching to dactinomycin. The groups differed before treatment, so the comparison is uncertain.")],
    },
    {
      id: gtn("escalation"), label: "Combination treatment such as EMA-CO after single drugs",
      appliesTo: s.escalate, intervention: arms.emaCo,
      argumentsFor: [reason("escalate", "If hCG is too high for a switch or single drugs have failed, discuss several drugs together. Centres use local guidance on hCG thresholds.")],
    },
    {
      id: gtn("avelumab"), label: "Avelumab research after methotrexate resistance",
      appliesTo: s.afterMtx, intervention: arms.avelumab,
      argumentsFor: [reason("trophimmun", "In TROPHIMMUN cohort A, hCG returned to normal in some participants. There was no comparison group.")],
      argumentsAgainst: [reason("avelumab-limit", "FIGO does not recommend this as routine treatment after methotrexate failure in low-risk disease.")],
    },
    {
      id: gtn("ema-co"), label: "EMA-CO for high-risk disease",
      appliesTo: s.combination, intervention: arms.emaCo,
      argumentsFor: [reason("combination", "Etoposide, methotrexate and dactinomycin alternate with cyclophosphamide and vincristine."),
        reason("bower", "The Charing Cross series included previously treated patients. It had no randomised comparison with another combination.")],
    },
    {
      id: gtn("ep-induction"), label: "Urgent specialist assessment for low-dose EP induction",
      appliesTo: s.induction, intervention: arms.ep,
      argumentsFor: [reason("induction", "Starting gently with etoposide and cisplatin before full-dose chemotherapy aims to reduce the risk of severe bleeding as large tumours break down."),
        reason("early", "Charing Cross recorded fewer early deaths in the era of selective induction before EMA-CO. The figures cover everyone at high risk, including those who did not receive induction."),
        reason("intensive", "Ask whether liver or brain involvement calls for a different full-dose plan, such as EP-EMA.")],
    },
    {
      id: gtn("ep-ema"), label: "EP-EMA (EMA-EP) after EMA-CO",
      appliesTo: s.salvageBranches(s.salvage), intervention: arms.epEma,
      argumentsFor: [reason("ep-ema", "Etoposide and cisplatin replace cyclophosphamide and vincristine in the alternating treatment."),
        reason("salvage", "A small series reported remissions after relapse or resistance. Ask about effects on blood counts and the liver.")],
    },
    {
      id: gtn("pembrolizumab"), label: "Pembrolizumab after resistance to several drugs",
      appliesTo: s.salvageBranches(s.resistant), intervention: arms.pembro,
      argumentsFor: [reason("checkpoint", "Discuss immunotherapy and access with a specialist centre before high-dose chemotherapy."),
        reason("pembro", "Some people with measurable disease had complete responses in an international series. There was no comparison group.")],
    },
    {
      id: gtn("hysterectomy"), label: "Hysterectomy for a placental site or epithelioid tumour confined to the uterus",
      appliesTo: s.local, intervention: arms.surgery,
      argumentsFor: [reason("surgery", "These tumours respond less well to chemotherapy. Removing the uterus is the main treatment. Discuss fertility before surgery."),
        reason("schmid", "The earlier UK study reported outcomes for placental site tumours only. Ask how the interval since pregnancy affects the plan.")],
    },
    {
      id: gtn("interval-review"), label: "Review additional treatment with a specialist centre",
      appliesTo: s.longInterval, intervention: arms.review,
      argumentsFor: [reason("long", "A long interval since pregnancy matters even when the tumour is confined to the uterus. Ask whether surgery alone is likely to be enough."), interval],
    },
    {
      id: gtn("advanced-pstt"), label: "EP-EMA and surgical review for spread of a placental site or epithelioid tumour",
      appliesTo: s.spread, intervention: arms.epEma,
      argumentsFor: [reason("advanced", "Discuss a platinum combination with the specialist team and whether surgery could remove remaining disease."), interval],
    },
  ],
}];
