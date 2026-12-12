import type { DecisionModelInput } from "@/lib/reasoning/decision";
import type { Situation } from "@/lib/reasoning/situation";

const local: Situation = { cancer: "nsclc", lungStage: ["IA", "IB", "IIA", "IIB", "II", "IIIA", "IIIB"] };
const early: Situation = { ...local, lungStage: ["IA", "IB", "IIA"] };
const considering: Situation = { ...early, resectability: ["resectable"], lungSurgeryStance: ["considering"] };

// The aid groups IIB with operable stage III. For either group, declining surgery and a tumour
// that cannot be removed are separate routes. The aid does not ask about tolerance of combined
// treatment. Leave that open until the team assesses it, independently of the spirometry answer.
// Chemoradiotherapy is written for stage II too, unsplit as the resection trials stage it, because
// NG122 1.6.16 says "stage 2 or 3" and the compiled aid reads its operable answer in those terms.
const withoutSurgery = (lungStage: Situation["lungStage"], nsclcCrt: Situation["nsclcCrt"]): Situation[] => [
  { ...local, lungStage, nsclcCrt, resectability: ["locally-advanced"] },
  { ...local, lungStage, nsclcCrt, lungSurgeryStance: ["decline"] },
];

const reason = (claim: string, summary: string) => ({ claim, summary });

const ild = reason("nsclc-ild-pneumonitis", "If you have had interstitial lung disease, chest radiotherapy carries a higher risk of severe or fatal lung inflammation (pneumonitis). Review this risk with the thoracic team.");

export const decisions: DecisionModelInput[] = [{
  id: "nsclc-early-local-decision",
  title: "Surgery and radiotherapy aimed at curing non-small-cell lung cancer",
  situation: local,
  options: [
    {
      id: "nsclc-early-lobectomy", label: "Remove the affected lobe of the lung (lobectomy)",
      appliesTo: { ...considering, lungFunctionAssessment: ["normal"] },
      intervention: [{ kind: "procedure", id: "lobectomy" }],
      argumentsFor: [reason("nsclc-ng122-lobectomy", "NICE offers lobectomy when you are well enough and treatment aimed at cure is suitable.")],
      argumentsAgainst: [reason("nsclc-ng122-operative-risk", "Ask about your risk of dying from the operation before deciding.")],
    },
    {
      // The aid groups IIB with stage III. Keep its stage I–IIA lobectomy and SABR branches separate.
      id: "nsclc-stage-ii-surgery", label: "Discuss lobectomy and assess fitness for surgery for stage II disease",
      appliesTo: { ...considering, lungStage: ["II", "IIB"] },
      intervention: [{ kind: "procedure", id: "lobectomy" }],
      argumentsFor: [reason("nsclc-ng122-lobectomy", "If you are well enough and surgery aimed at cure is suitable, NICE offers removal of the affected lobe.")],
      argumentsAgainst: [reason("nsclc-ng122-lung-assessment", "Check lung function and the expected effect of surgery on breathing before deciding.")],
    },
    {
      id: "nsclc-early-sublobar-or-sabr", label: "Discuss a smaller operation or stereotactic radiotherapy (SABR) if lobectomy is unsuitable or declined",
      appliesTo: { ...considering, lungFunctionAssessment: ["reduced"] },
      intervention: [{ kind: "procedure", id: "sublobar-resection" }, { kind: "radiotherapy", id: "sabr" }],
      argumentsFor: [reason("nsclc-ng122-sublobar-or-sabr", "NICE offers both choices if lobectomy is ruled out or declined. It is uncertain which is better.")],
      argumentsAgainst: [reason("nsclc-ng122-lung-function-thresholds", "A low predicted result alone does not rule out surgery. Discuss the risk of breathlessness."), ild],
    },
    {
      id: "nsclc-early-sabr-declining-surgery", label: "Stereotactic ablative radiotherapy (SABR) if you decline any operation",
      appliesTo: { ...early, lungSurgeryStance: ["decline"] },
      intervention: [{ kind: "radiotherapy", id: "sabr" }],
      argumentsFor: [reason("nsclc-ng122-sabr", "NICE offers SABR when you decline surgery, with other radiation schedules if SABR is unsuitable.")],
      argumentsAgainst: [reason("nsclc-ng122-lung-assessment", "The radiation team still needs to check your breathing and other medical conditions."), ild],
    },
    {
      id: "nsclc-early-radical-crt", label: "Consider chemoradiotherapy aimed at cure",
      appliesTo: withoutSurgery(["II", "IIB", "IIIA", "IIIB"], ["suitable", "planning-concurrent"]),
      intervention: [{ kind: "strategy", id: "definitive-chemoradiotherapy" }],
      // Safety screening uses the concurrent platinum alternatives documented in the PACIFIC-2
      // protocol (see siii-early in nsclc-stage3/decision.ts). NG122 1.6.16 does not choose a regimen.
      coAdministered: [["cisplatin", "etoposide"], ["carboplatin", "paclitaxel"], ["pemetrexed", "cisplatin"], ["pemetrexed", "carboplatin"]],
      argumentsFor: [reason("nsclc-ng122-chemoradiotherapy", "NICE asks teams to consider combined treatment if surgery is unsuitable or declined, weighing survival benefit against extra side effects.")],
      argumentsAgainst: [reason("nsclc-ng122-lung-assessment", "Check lung function and general suitability with a thoracic oncologist before combining chemotherapy and radiotherapy."), ild],
      conflictsWith: ["nsclc-early-radical-rt"],
    },
    {
      id: "nsclc-stage-ii-rt-review", label: "Review whether radical radiotherapy alone is suitable for stage II disease",
      appliesTo: withoutSurgery(["II", "IIB"], ["radiotherapy-only"]),
      intervention: [{ kind: "radiotherapy", id: "thoracic-radiotherapy" }],
      argumentsFor: [reason("nsclc-pdq-stage-ii-rt", "The NCI describes this for inoperable disease or a medical reason against surgery if lung function allows. If you decline an operation, ask how this evidence applies to you.")],
      argumentsAgainst: [reason("nsclc-ng122-lung-assessment", "A thoracic oncologist needs to assess your lung function and other medical conditions."), ild],
    },
    {
      id: "nsclc-early-radical-rt", label: "Consider radical radiotherapy alone",
      appliesTo: withoutSurgery(["IIIA", "IIIB"], ["radiotherapy-only"]),
      intervention: [{ kind: "radiotherapy", id: "thoracic-radiotherapy" }],
      argumentsFor: [
        reason("nsclc-ng122-radical-rt", "For stage IIIA or IIIB, this may be an option if you decline combined treatment or cannot tolerate it."),
        reason("nsclc-ng122-radiotherapy-schedules", "Ask how the available schedules would affect the number of visits."),
      ],
      argumentsAgainst: [reason("nsclc-ng122-lung-assessment", "A thoracic oncologist needs to assess whether radical radiotherapy itself is suitable."), ild],
      conflictsWith: ["nsclc-early-radical-crt"],
    },
    {
      id: "nsclc-early-lung-function-tests", label: "Review lung function and staging before treatment",
      appliesTo: local, intervention: [{ kind: "strategy", id: "curative-treatment-assessment" }],
      argumentsFor: [
        reason("nsclc-ng122-lung-assessment", "Check spirometry and how well gas moves from the lungs into the blood before treatment aimed at cure."),
        reason("nsclc-ng122-pet-ct", "NICE calls for an offer of a PET-CT scan before treatment."),
        reason("nsclc-ng122-thoracic-team", "If several treatments may be combined, both a thoracic surgeon and a thoracic oncologist should assess you."),
      ],
    },
  ],
}];
