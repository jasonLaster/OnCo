import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { ADJUVANT, BORDERLINE, LOCAL, MET, OPERABLE, PDAC, RESECTABLE, UNRESECTABLE, canCombine, fit, goodPS, jaundiced, lessFit, noCombination } from "./situations";

const argument = (claim: string, summary: string) => ({ claim, summary });
const fitMet = goodPS(fit(MET));
const gem = ["gemcitabine"];
const nab = ["gemcitabine-nab-paclitaxel"];
const ff = ["folfirinox"];

// Options are discussions at different decision points. A scan category alone
// cannot establish fitness, access, recovery or response to first-line therapy.
export const decisions: DecisionModelInput[] = [{
  id: "pancreatic-first-decision",
  title: "First treatment for pancreatic ductal adenocarcinoma by resectability and fitness",
  situation: PDAC,
  options: [
    {
      id: "panc-surgery-first", label: "Surgery first if the specialist team agrees", appliesTo: fit(RESECTABLE),
      argumentsFor: [argument("panc-nice-surgery", "NICE restricts preoperative treatment to trials."), argument("panc-norpact", "The Nordic trial found no survival advantage with preoperative FOLFIRINOX.")],
      argumentsAgainst: [argument("panc-preopanc", "A different radiation and chemotherapy strategy improved survival across two scan classes.")],
      uncertainties: ["panc-await-sequence"], conflictsWith: ["panc-perioperative", "panc-chemoradiation"],
    },
    {
      id: "panc-perioperative", label: "Discuss a trial of modified FOLFIRINOX around surgery", appliesTo: fit(RESECTABLE), intervention: ff,
      argumentsFor: [argument("panc-adjuvant-os", "The regimen has evidence after primary surgery. Moving cycles earlier is under study.")],
      argumentsAgainst: [argument("panc-norpact", "Conventional preoperative FOLFIRINOX did not improve survival in resectable head tumours.")],
      uncertainties: ["panc-await-sequence"], conflictsWith: ["panc-surgery-first", "panc-chemoradiation"],
    },
    {
      id: "panc-borderline-first", label: "Discuss preoperative chemotherapy and restaging in a trial", appliesTo: fit(BORDERLINE), intervention: ff,
      argumentsFor: [argument("panc-espac5", "Short-course FOLFIRINOX had encouraging survival in borderline disease."), argument("panc-borderline-modified", "Alliance studied the modified regimen before surgery.")],
      argumentsAgainst: [argument("panc-nice-borderline", "NICE restricts this approach to trials.")],
      conflictsWith: ["panc-chemoradiation"],
    },
    {
      id: "panc-chemoradiation", label: "Discuss a trial of preoperative gemcitabine chemoradiotherapy", appliesTo: goodPS(fit(OPERABLE)), intervention: [...gem, { kind: "radiotherapy", id: "pancreatic-radiotherapy" }],
      argumentsFor: [argument("panc-preopanc", "The Dutch trial found a long-term survival benefit across both scan classes.")],
      argumentsAgainst: [argument("panc-preopanc-harm", "Serious adverse events were common in both arms.")],
      conflictsWith: ["panc-surgery-first", "panc-perioperative", "panc-borderline-first"],
    },
    {
      id: "panc-postop-modified", label: "Modified FOLFIRINOX after recovery from primary surgery", appliesTo: goodPS(fit(ADJUVANT)), intervention: ff,
      argumentsFor: [argument("panc-adjuvant-os", "Longer survival than gemcitabine."), argument("panc-adjuvant-dfs", "Longer time free of disease.")],
      argumentsAgainst: [argument("panc-adjuvant-harm", "More severe side effects.")], conflictsWith: ["panc-postop-gemcap"],
    },
    {
      id: "panc-postop-gemcap", label: "Gemcitabine plus capecitabine after recovery", appliesTo: canCombine(ADJUVANT), intervention: [...gem, "capecitabine"],
      argumentsFor: [argument("panc-gemcap-os", "Longer survival than gemcitabine alone."), argument("panc-nice-adjuvant", "The combination NICE names after resection.")],
      argumentsAgainst: [argument("panc-gemcap-harm", "More patients reported severe events with the combination.")],
      conflictsWith: ["panc-postop-modified"],
    },
    {
      id: "panc-postop-single", label: "Consider gemcitabine after recovery", appliesTo: noCombination(ADJUVANT), intervention: gem,
      argumentsFor: [argument("panc-nice-adjuvant-single", "An option if a combination is too demanding.")],
    },
    {
      id: "panc-local-combination", label: "Combination chemotherapy with reassessment", appliesTo: canCombine(LOCAL),
      // NICE NG85 1.9.1 names the class. PANOVA-3 used gemcitabine/nab-paclitaxel (panc-fields).
      // NEOLAP (https://pubmed.ncbi.nlm.nih.gov/33338442/) also studied sequential FOLFIRINOX
      // in locally advanced disease. Check each regimen separately, without pooling their drugs.
      coAdministered: [ff, nab],
      argumentsFor: [argument("panc-nice-local", "NICE recommends systemic treatment when tolerated."), argument("panc-local-radiation", "Discuss radiation if surgery remains impossible.")],
    },
    {
      id: "panc-local-device", label: "Discuss adding tumour treating fields to gemcitabine and nab-paclitaxel where available",
      appliesTo: { ...canCombine(LOCAL), performanceStatus: ["0-1", "2"] }, intervention: ["optune", ...nab],
      argumentsFor: [argument("panc-fields", "The trial found longer survival."), argument("panc-fields-access", "US regulatory approval is specific to this setting.")],
      argumentsAgainst: [argument("panc-fields-skin", "Device-related skin reactions were common.")],
    },
    {
      id: "panc-local-single", label: "Consider gemcitabine for locally advanced disease", appliesTo: noCombination(LOCAL), intervention: gem,
      argumentsFor: [argument("panc-nice-local-single", "NICE names this option when combinations are unsuitable.")],
    },
    {
      id: "panc-met-ff", label: "First-line FOLFIRINOX", appliesTo: fitMet, intervention: ff,
      argumentsFor: [argument("panc-nice-met", "NICE offer for good performance status."), argument("panc-folfirinox-os", "Longer survival than gemcitabine alone.")],
      argumentsAgainst: [argument("panc-folfirinox-fever", "Risk of fever with low neutrophils.")],
      uncertainties: ["panc-no-triplet-comparison"], conflictsWith: ["panc-met-nal", "panc-met-nab"],
    },
    {
      id: "panc-met-nal", label: "First-line NALIRIFOX where available", appliesTo: fitMet, intervention: ["nalirifox"],
      argumentsFor: [argument("panc-nalirifox-os", "Longer survival than gemcitabine and nab-paclitaxel.")],
      argumentsAgainst: [argument("panc-nalirifox-harm", "Severe side effects were common in both groups."), argument("panc-nalirifox-access", "The terminated NICE appraisal leaves access unresolved.")],
      uncertainties: ["panc-no-triplet-comparison"], conflictsWith: ["panc-met-ff", "panc-met-nab"],
    },
    {
      id: "panc-met-nab", label: "Gemcitabine with nab-paclitaxel, subject to local access criteria", appliesTo: [fitMet, lessFit(MET)], intervention: nab,
      argumentsFor: [argument("panc-mpact-os", "Longer survival than gemcitabine alone.")],
      argumentsAgainst: [argument("panc-neuropathy", "More severe nerve damage."), argument("panc-mpact-less-fit", "Check tolerance and NICE restrictions separately."), argument("panc-nalirifox-os", "In fit patients NALIRIFOX improved survival over this combination.")],
      uncertainties: ["panc-await-ras"], conflictsWith: ["panc-met-ff", "panc-met-nal"],
    },
    {
      id: "panc-met-single", label: "Gemcitabine alone if tolerated", appliesTo: noCombination(MET), intervention: gem,
      argumentsFor: [argument("panc-nice-single", "The NICE offer for people unable to tolerate combination treatment.")],
    },
    {
      id: "panc-reassess", label: "Assess whether surgery could become possible with support",
      appliesTo: { ...OPERABLE, treatmentFitness: ["less-fit", "not-fit"] },
      argumentsFor: [argument("panc-fitness", "Review surgical fitness and prehabilitation with the team.")],
    },
    {
      id: "panc-direct-resection", label: "Avoid routine preoperative drainage unless a trial requires it",
      appliesTo: jaundiced(fit(RESECTABLE)),
      argumentsFor: [argument("panc-no-drain", "NICE favours resection for patients well enough for surgery.")],
    },
    {
      id: "panc-biliary", label: "Assess need for endoscopic drainage before treatment",
      appliesTo: [jaundiced({ ...RESECTABLE, treatmentFitness: ["less-fit", "not-fit"] }), jaundiced(BORDERLINE), jaundiced(UNRESECTABLE)],
      argumentsFor: [argument("panc-drain-wait", "When surgery must wait and drainage is needed."), argument("panc-drain-preop", "Before chemotherapy if jaundiced."), argument("panc-drain-advanced", "For known unresectable disease.")],
    },
    {
      id: "panc-supportive", label: "Supportive care throughout", appliesTo: PDAC,
      argumentsFor: [argument("panc-support", "Assess symptoms, nutrition and emotional needs alongside treatment.")],
    },
  ],
}];
