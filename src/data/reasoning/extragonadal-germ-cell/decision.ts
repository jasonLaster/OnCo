import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { egct } from "./cohorts";
import * as s from "./situations";

const reason = (id: string, summary: string) => ({ claim: egct(id), summary });
const lung = reason("lung", "Bleomycin can injure the lungs. Ask about age, lung function and any planned chest surgery. Report a new cough or shortness of breath promptly.");
const marrow = reason("vip-harm", "VIP caused more severe blood and urinary problems in the trial. Ask how the team protects against infection and monitors blood counts.");
const trial = reason("vip-os", "The randomised trial across several primary sites found no clear survival difference between VIP and BEP.");
const risk = reason("risk", "A non-seminoma that starts between the lungs is always poor risk under IGCCCG, even when the blood markers are low.");
const blood = reason("blood", "A separate blood cancer can occur with this particular tumour, sometimes around diagnosis. Ask how the team will check for it.");
const surgery = reason("thoracic", "Involve a chest surgeon early to plan removal of any remaining mass after chemotherapy.");
const transplant = reason("transplant", "A transplant centre can discuss high-dose carboplatin and etoposide. The team collects and returns your own stem cells to help the bone marrow recover.");
const gap = [egct("tiger")];
const alternatives = ["tip", "veip", "transplant", "mediastinal-transplant"];
const conflicts = (id: string) => alternatives.filter(other => other !== id).map(egct);

export const decisions: DecisionModelInput[] = [{
  id: "extragonadal-germ-cell-decision", title: "Extragonadal germ cell tumours by site, type and risk group",
  situation: s.all,
  options: [
    {
      id: egct("workup"), label: "Check where the tumour started", appliesTo: s.workup, intervention: arms.ultrasound,
      argumentsFor: [
        reason("workup", "Ask about examination and ultrasound of both testicles, even if they feel normal. Review the scans, tissue findings and blood markers AFP, beta-hCG and LDH. A raised AFP needs an explanation before assuming pure seminoma."),
        reason("origin", "A mass at the back of the abdomen may have spread from a tiny testicular cancer. Sometimes only a scar remains in the testicle (a burned-out primary). Ask a urologist to review abnormal findings."),
      ],
    },
    {
      id: egct("bep-three"), label: "Good risk · three cycles of BEP", appliesTo: s.bleomycin(s.good, "suitable"), intervention: arms.bep,
      argumentsFor: [reason("bep", "BEP combines bleomycin, etoposide and cisplatin. Ask how the team confirmed good risk and when it will check your response.")],
      argumentsAgainst: [lung], conflictsWith: [egct("radiation")],
    },
    {
      id: egct("ep"), label: "Good risk · four cycles of EP", appliesTo: s.bleomycin(s.good, "avoid"), intervention: arms.ep,
      argumentsFor: [reason("ep", "EP uses etoposide and cisplatin. It leaves out bleomycin when lung damage is a concern, including before major chest surgery.")],
      conflictsWith: [egct("radiation")],
    },
    {
      id: egct("radiation"), label: "Radiotherapy for small localised retroperitoneal seminoma", appliesTo: s.local, intervention: arms.radiation,
      argumentsFor: [reason("radiation", "Ask whether the size and location make radiotherapy an option and how its long-term risks compare with chemotherapy.")],
      argumentsAgainst: [reason("progression", "In Bokemeyer's international series, fewer people remained free of progression after radiotherapy alone than after chemotherapy. The study included several sites and did not assign treatment at random.")],
      conflictsWith: [egct("bep-three"), egct("ep")],
    },
    {
      id: egct("bep-four"), label: "Four cycles of BEP for intermediate or poor risk", appliesTo: s.bleomycin(s.higher, "suitable"), intervention: arms.bep,
      argumentsFor: [reason("bep", "BEP combines bleomycin, etoposide and cisplatin. This course covers intermediate-risk seminoma and retroperitoneal non-seminoma with intermediate or poor risk. Ask how the team will assess any remaining mass.")],
      argumentsAgainst: [lung],
    },
    {
      id: egct("vip"), label: "Four cycles of VIP when bleomycin is unsuitable", appliesTo: s.bleomycin(s.higher, "avoid"), intervention: arms.vip,
      argumentsFor: [reason("vip", "For intermediate or poor risk, VIP uses etoposide, ifosfamide and cisplatin. Ask about growth factor support to reduce the risk from low white blood cell counts."), trial],
      argumentsAgainst: [marrow],
    },
    {
      id: egct("mediastinal-vip"), label: "Primary mediastinal non-seminoma · four cycles of VIP", appliesTo: s.bleomycin([s.poor], "avoid"), intervention: arms.vip,
      argumentsFor: [
        risk, reason("thoracic-plan", "When major chest surgery is expected, the Indiana team favours VIP (etoposide, ifosfamide and cisplatin) to avoid bleomycin."),
        reason("respiratory", "In an Indiana surgical series, severe breathing problems after surgery were more common after bleomycin. Other differences between patients could have played a part."),
        surgery, blood,
      ],
      argumentsAgainst: [trial, marrow],
    },
    {
      id: egct("mediastinal-bep"), label: "Primary mediastinal non-seminoma · four cycles of BEP", appliesTo: s.bleomycin([s.poor], "suitable"), intervention: arms.bep,
      argumentsFor: [risk, reason("bep", "Discuss bleomycin, etoposide and cisplatin only after the specialist team reviews lung and surgical risks."), surgery, blood],
      argumentsAgainst: [lung, reason("thoracic-plan", "If major chest surgery is likely, ask about VIP before treatment starts.")],
    },
    {
      id: egct("observe"), label: "Assess a remaining seminoma mass", appliesTo: s.observe, intervention: arms.observe,
      argumentsFor: [reason("observe", "The team usually watches a mass smaller than 3 cm. For a mass of 3 cm or more, ask when a PET/CT scan would help. Inflammation can affect the result. Ask whether a positive scan needs confirmation with a biopsy before more treatment.")],
    },
    {
      id: egct("nodes"), label: "Surgical review of remaining retroperitoneal nodes", appliesTo: s.nodes, intervention: arms.nodes,
      argumentsFor: [reason("nodes", "Once markers return to normal, ask about surgery to remove lymph nodes at least 1 cm across. A PET scan cannot reliably guide this decision for non-seminoma.")],
    },
    {
      id: egct("thoracic"), label: "Surgery for remaining mediastinal non-seminoma", appliesTo: s.thoracic, intervention: arms.thoracic,
      argumentsFor: [reason("thoracic", "Once markers return to normal, ask an experienced chest surgery team whether it can remove all remaining masses."), blood],
      argumentsAgainst: [reason("respiratory", "Tell the surgeon and anaesthetist about earlier bleomycin and any breathing problems. Ask how they will protect your lungs.")],
    },
    {
      id: egct("tip"), label: "Conventional-dose salvage with TIP", appliesTo: s.salvage, intervention: arms.tip,
      argumentsFor: [reason("tip", "TIP combines paclitaxel, ifosfamide and cisplatin. Ask a specialist centre to compare it with high-dose treatment before starting salvage therapy.")],
      uncertainties: gap, conflictsWith: conflicts("tip"),
    },
    {
      id: egct("veip"), label: "Conventional-dose salvage with VeIP", appliesTo: s.salvage, intervention: arms.veip,
      argumentsFor: [reason("veip", "VeIP uses vinblastine, ifosfamide and cisplatin. Ask how earlier treatment and side effects affect the choice between VeIP and TIP.")],
      conflictsWith: conflicts("veip"),
    },
    {
      id: egct("transplant"), label: "High-dose salvage with stem cell support",
      appliesTo: s.otherSalvage,
      intervention: arms.transplant, argumentsFor: [transplant], uncertainties: gap, conflictsWith: conflicts("transplant"),
    },
    {
      id: egct("mediastinal-transplant"), label: "High-dose salvage for primary mediastinal non-seminoma",
      appliesTo: s.chestSalvage, intervention: arms.transplant,
      argumentsFor: [transplant, reason("salvage-os", "Some patients lived for years in the Indiana series. The study had no conventional-dose comparison group.")],
      argumentsAgainst: [reason("salvage-harm", "Some patients died from treatment. Ask about your individual risks and whether surgery could help.")],
      uncertainties: gap, conflictsWith: conflicts("mediastinal-transplant"),
    },
  ],
}];
