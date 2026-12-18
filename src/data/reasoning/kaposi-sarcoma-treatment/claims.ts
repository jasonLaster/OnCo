import type { ClaimInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { art, arms, bindings, pld } from "./bindings";
import { ksId } from "./cohorts";
import * as s from "./situations";

export const checkedOn = "2026-12-12";
type Line = NonNullable<ClaimInput["evidence"]>[number];

function claim(kind: NonNullable<ClaimInput["kind"]>, inference: Line["inference"], id: string, statement: string): ClaimInput {
  const result = ksId(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing Kaposi sarcoma binding for " + result);
  const { intervention, comparator, endpoint, population } = binding;
  return { id: result, kind, situation: population, intervention, comparator, outcome: { endpoint }, statement, evidence: [{ result, direction: "supports", inference }] };
}

const trial = (id: string, statement: string) => claim("effect", "randomized-comparison", id, statement);
const single = (id: string, statement: string) => claim("rate", "single-arm", id, statement);
const safety = (id: string, statement: string) => claim("safety", "rate-description", id, statement);

const pubmed = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
const daunoxomeNotice = "https://www.federalregister.gov/documents/2021/11/01/2021-23729/allergan-sales-llc-et-al-withdrawal-of-approval-of-18-new-drug-applications";
const dailymed = (setid: string) => `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setid}`;

const guidelineText = {
  local: "For localised lesions, several local therapies have been developed without randomised trial comparisons. Radiotherapy, intralesional chemotherapies and electrochemotherapy have high response rates.",
  systemic: "Systemic treatments are reserved for locally aggressive extensive and disseminated KS: the recommended first-line agents are pegylated liposomal doxorubicin (PLD) and paclitaxel.",
  classic: "In CKS, PLD or low-dose interferon-alfa are the recommended first-line agents in younger patients.",
  aids: "In AIDS-related KS, combination antiretroviral therapy is the first treatment option; specific systemic treatment is needed only in case of extensive disease and in the prevention and treatment of immune reconstitution inflammatory syndrome.",
  transplant: "In post-transplant KS, tapering down immunosuppressive therapy and switching to mammalian target of rapamycin (m-TOR) inhibitors are used.",
};
const guideline = (id: string, situation: Situation, intervention: InterventionItem[], text: string, statement: string): ClaimInput => ({
  id: ksId(id), kind: "practice", situation, intervention, statement,
  evidence: [{ quote: { label: "EDF, EADO and EORTC guideline on Kaposi sarcoma", url: pubmed("31096150"), text, checkedOn }, direction: "supports", inference: "guideline" }],
});
const fromLabel = (kind: "practice" | "safety", id: string, situation: Situation, intervention: InterventionItem[], setid: string, drug: string, texts: string[], statement: string): ClaimInput => ({
  id: ksId(id), kind, situation, intervention, statement,
  evidence: texts.map(text => ({ quote: { label: `FDA, ${drug} label (DailyMed)`, url: dailymed(setid), text, checkedOn }, direction: "supports", inference: "regulatory" })),
});

export const localTherapy: InterventionItem = { kind: "procedure", id: "kaposi-local-therapy" };
export const reduceImmunosuppression: InterventionItem = { kind: "strategy", id: "immunosuppression-reduction" };
export const calcineurin: InterventionItem = { kind: "strategy", id: "calcineurin-inhibitor-immunosuppression" };

const fields = "NCTId,BriefTitle,InterventionName,ArmGroupLabel,DesignAllocation,StudyType,Phase,OverallStatus";
type Search = NonNullable<ClaimInput["searches"]>[number];
function registry(interventions: string, found: number, reading: string, ongoingTrials?: string[]): Search {
  const query = `query.cond=Kaposi sarcoma&query.intr=${interventions}`;
  return {
    registry: "clinicaltrials.gov", on: checkedOn, query, found, reading, ...(ongoingTrials && { ongoingTrials }),
    url: "https://clinicaltrials.gov/api/v2/studies?" + query.replaceAll(" ", "+") + "&countTotal=true&pageSize=1000&fields=" + encodeURIComponent(fields),
  };
}
function searched(query: string, found: number, reading: string): Search {
  return { registry: "pubmed", on: checkedOn, query, found, reading, url: "https://pubmed.ncbi.nlm.nih.gov/?term=" + encodeURIComponent(query) };
}

export const noTransplantRct: ClaimInput = {
  id: ksId("no-transplant-rct"), kind: "absence", situation: s.transplant, intervention: ["sirolimus"], comparator: [calcineurin],
  statement: "The dated searches found no randomised trial that treats established Kaposi sarcoma after a transplant by switching immunosuppression.",
  searches: [
    searched("(Kaposi sarcoma[Title/Abstract]) AND (sirolimus OR everolimus) AND randomized controlled trial[Publication Type]", 3,
      "All three are kidney transplant immunosuppression trials; none treats established Kaposi sarcoma."),
    registry("sirolimus OR everolimus", 4, "The one randomised record studies heart muscle disease, not treatment of the sarcoma."),
  ],
};

export const noImmunotherapyRct: ClaimInput = {
  id: ksId("no-immune-drug-rct"), kind: "absence", situation: s.ks, intervention: ["pomalidomide", "pembrolizumab", "nivolumab", "ipilimumab"],
  statement: "The dated searches found no randomised comparison of pomalidomide, pembrolizumab, or nivolumab with ipilimumab for Kaposi sarcoma.",
  searches: [
    searched("(Kaposi sarcoma[Title/Abstract]) AND (pembrolizumab OR nivolumab OR ipilimumab OR pomalidomide) AND randomized controlled trial[Publication Type]", 0,
      "No record."),
    registry("pembrolizumab OR nivolumab OR ipilimumab OR pomalidomide", 17,
      "The one randomised record is a lymphoma trial. Trials of pomalidomide, alone or with nivolumab, are still listed as open or active; neither is randomised.",
      ["NCT04577755", "NCT04902443"]),
  ],
};

export const noClassicRct: ClaimInput = {
  id: ksId("no-classic-systemic-rct"), kind: "absence", situation: s.classicOrEndemic, intervention: [pld, "paclitaxel"],
  statement: "The dated searches found no randomised trial of liposomal doxorubicin or paclitaxel in classic or endemic Kaposi sarcoma.",
  searches: [
    searched("(Kaposi sarcoma[Title/Abstract]) AND (classic OR endemic) AND (paclitaxel OR liposomal doxorubicin) AND randomized controlled trial[Publication Type]", 3,
      "All three records are trials in people with HIV."),
    registry("paclitaxel OR doxorubicin", 28,
      "None of the randomised records compares treatments in classic or endemic disease. A phase 1 trial still listed as active adds pomalidomide to liposomal doxorubicin in advanced disease; it is not randomised.",
      ["NCT02659930"]),
  ],
};

export const claims: ClaimInput[] = [
  trial("northfelt-orr", "In advanced AIDS-related disease, liposomal doxorubicin got a response in 45.9% against 24.8% with doxorubicin, bleomycin and vincristine."),
  trial("stewart-orr", "Liposomal doxorubicin got a response in 58.7% of people with HIV against 23.3% with bleomycin and vincristine."),
  trial("stewart-discontinuation", "26.7% on bleomycin and vincristine stopped early because of an adverse event, against 10.7% on liposomal doxorubicin."),
  trial("gill-orr", "Response was 25% with liposomal daunorubicin and 28% with doxorubicin, bleomycin and vincristine, not a significant difference."),
  trial("gill-os", "In the randomised trial by Gill and colleagues for advanced AIDS-related Kaposi sarcoma, median overall survival was 369 days with liposomal daunorubicin versus 342 days with doxorubicin, bleomycin and vincristine (P = 0.19)."),
  trial("cianfrocca-orr", "Response was 56% with paclitaxel and 46% with liposomal doxorubicin (P = .49), not a significant difference."),
  trial("cianfrocca-pfs", "In E1D96 (Cianfrocca and colleagues) for advanced HIV-associated Kaposi sarcoma, median progression-free survival was 17.5 months with paclitaxel versus 12.2 months with pegylated liposomal doxorubicin (P = 0.66)."),
  trial("cianfrocca-os", "In E1D96 (Cianfrocca and colleagues) for advanced HIV-associated Kaposi sarcoma, 2-year overall survival was 79% with paclitaxel versus 78% with pegylated liposomal doxorubicin (P = 0.75)."),
  trial("cianfrocca-toxicity", "In E1D96 (Cianfrocca and colleagues) for advanced HIV-associated Kaposi sarcoma, grade 3 to 5 toxicity occurred in 84% with paclitaxel versus 66% with pegylated liposomal doxorubicin (P = 0.077)."),
  trial("a5263-etop-pfs", "At 48 weeks 50% were free of progression on paclitaxel and 20% on oral etoposide, each with antiretroviral therapy."),
  trial("a5263-bv-pfs", "At 48 weeks 64% were free of progression on paclitaxel and 44% on bleomycin with vincristine, each with antiretroviral therapy."),
  trial("a5264-response", "Response at week 48 was 30% with antiretroviral therapy and etoposide as needed, and 32.5% with immediate etoposide; the outcome did not differ (P = .91)."),
  trial("a5264-progression", "Immediate etoposide delayed Kaposi sarcoma progression (P = .021); the authors call the early benefit nondurable."),
  trial("kaart-response", "Overall response at 12 months was 39% with antiretroviral therapy alone and 66% with chemotherapy added (P = 0.005)."),
  trial("kaart-os", "At 12 months 77% were alive, with no survival difference between antiretroviral therapy alone and with chemotherapy (P = 0.49)."),
  trial("martin-response", "At 48 weeks 76% responded when liposomal doxorubicin was added to antiretroviral therapy, against 20% without it."),
  single("pom-orr", "In the full pomalidomide cohort, 71% had a response (95% CI 51 to 87)."),
  single("pom-orr-hiv", "12 of 18 people with HIV had a response to pomalidomide."),
  single("pom-orr-hivneg", "8 of 10 people without HIV had a response to pomalidomide."),
  single("pom-pfs", "Median time without progression on pomalidomide was 10.2 months (95% CI 7.6 to 15.7)."),
  safety("pom-neutropenia", "In the NCI phase 2 trial by Ramaswami and colleagues for symptomatic Kaposi sarcoma with or without HIV, grade 3 neutropenia occurred in 50% of participants on pomalidomide."),
  single("delyon-orr", "In classic or endemic disease, 71% had a response to pembrolizumab (95% CI 44 to 90)."),
  safety("delyon-ae", "13 of 17 people on pembrolizumab had a treatment-related adverse event."),
  single("zer-orr", "In previously treated classic disease, the response rate with nivolumab and ipilimumab was 87%."),
  single("zer-pfs6", "In the phase 2 trial by Zer and colleagues for previously treated progressive classic Kaposi sarcoma, 6-month progression-free survival with nivolumab plus ipilimumab was 76.5% (12-month rate 58.8%)."),
  safety("zer-ae", "In the phase 2 trial by Zer and colleagues for previously treated classic Kaposi sarcoma, grade 3 to 4 adverse events occurred in 22% (4 patients) on nivolumab plus ipilimumab."),
  single("stallone-remission", "In 15 of 15 kidney transplant recipients, skin lesions had gone 3 months after ciclosporin was replaced by sirolimus."),

  guideline("edf-local", { ...s.ks, ksExtent: ["localised"] }, [localTherapy], guidelineText.local,
    "The European guideline lists local treatments for localised lesions, and notes they have not been compared in randomised trials."),
  guideline("edf-systemic-pld", s.ks, [pld], guidelineText.systemic,
    "For extensive disease needing systemic treatment, the European guideline names liposomal doxorubicin as a first-line drug."),
  guideline("edf-systemic-paclitaxel", s.ks, ["paclitaxel"], guidelineText.systemic,
    "For extensive disease needing systemic treatment, the European guideline names paclitaxel as a first-line drug."),
  guideline("edf-classic-pld", s.classic, [pld], guidelineText.classic,
    "In younger people with classic disease, the European guideline recommends liposomal doxorubicin or low-dose interferon alfa first."),
  guideline("edf-aids", s.hiv, [art], guidelineText.aids,
    "In AIDS-related disease the European guideline puts antiretroviral therapy first, with other systemic treatment for extensive disease or immune reconstitution inflammatory syndrome."),
  guideline("edf-transplant-taper", s.transplant, [reduceImmunosuppression], guidelineText.transplant,
    "After a transplant, the European guideline describes lowering immunosuppression."),
  guideline("edf-transplant-mtor", s.transplant, ["sirolimus"], guidelineText.transplant,
    "After a transplant, the European guideline describes switching to an mTOR inhibitor."),

  fromLabel("practice", "us-doxil-indication", s.hiv, [pld], "1c153e9e-4cf2-4ac7-9cf9-16f9b48d7dce", "DOXIL",
    ["DOXIL liposomal infusion is indicated for the treatment of AIDS-related Kaposi's sarcoma in patients after failure of prior systemic chemotherapy or intolerance to such therapy."],
    "The US label approves DOXIL for AIDS-related Kaposi sarcoma after earlier systemic chemotherapy has failed or could not be tolerated."),
  fromLabel("safety", "doxil-cardiac-infusion", s.ks, [pld], "1c153e9e-4cf2-4ac7-9cf9-16f9b48d7dce", "DOXIL",
    ["DOXIL liposomal infusion can cause myocardial damage, including acute left ventricular failure.", "Serious, life-threatening, and fatal infusion-related reactions can occur with DOXIL liposomal infusion"],
    "Liposomal doxorubicin carries boxed warnings about heart damage and serious infusion reactions."),
  fromLabel("safety", "paclitaxel-neutrophil", s.hiv, ["paclitaxel"], "e4be6cbf-72b9-4f7f-9b1b-459b2d35961a", "paclitaxel",
    ["should not be given to patients with AIDS-related Kaposi’s sarcoma if the baseline neutrophil count is less than 1000 cells/mm 3"],
    "The paclitaxel label says not to give it in AIDS-related Kaposi sarcoma if the neutrophil count is below 1000 before treatment."),
  fromLabel("practice", "us-pomalidomide-indication", s.ks, ["pomalidomide"], "2b25ef01-5c9e-11e1-b86c-0800200c9a66", "POMALYST",
    [
      "Adult patients with AIDS-related Kaposi sarcoma (KS) after failure of highly active antiretroviral therapy (HAART).",
      "Kaposi sarcoma (KS) in adult patients who are HIV-negative. This indication is approved under accelerated approval based on overall response rate",
    ],
    "The US label includes pomalidomide for adults with AIDS-related Kaposi sarcoma after antiretroviral therapy has failed. For adults without HIV the approval is accelerated, based on how often tumours shrank."),
  fromLabel("safety", "pomalidomide-pregnancy", s.ks, ["pomalidomide"], "2b25ef01-5c9e-11e1-b86c-0800200c9a66", "POMALYST",
    ["POMALYST is contraindicated in pregnancy."],
    "Pomalidomide must not be taken in pregnancy."),
  fromLabel("safety", "sirolimus-graft", s.transplant, ["sirolimus"], "57fb4d90-3ccb-4a69-af1e-53be83f7a504", "sirolimus",
    ["The safety and efficacy of sirolimus as immunosuppressive therapy have not been established in liver or lung transplant patients, and therefore, such use is not recommended"],
    "The sirolimus label does not recommend it as immunosuppression after a liver or lung transplant."),
  fromLabel("safety", "sirolimus-immunosuppression", s.transplant, ["sirolimus"], "57fb4d90-3ccb-4a69-af1e-53be83f7a504", "sirolimus",
    ["Increased susceptibility to infection and the possible development of lymphoma and other malignancies may result from immunosuppression"],
    "Sirolimus suppresses the immune system, with a boxed warning about infection and cancers."),
  fromLabel("safety", "bleomycin-lung", s.ks, ["bleomycin"], "640602f9-a7df-46f0-a9b1-19c471008bee", "bleomycin",
    ["Pulmonary fibrosis is the most severe toxicity associated with bleomycin."],
    "The most severe harm of bleomycin is scarring of the lungs."),
  fromLabel("safety", "pembrolizumab-transplant", s.ks, ["pembrolizumab"], "9333c79b-d487-4538-a9f0-71b91a02b287", "KEYTRUDA",
    ["immune-mediated dermatologic adverse reactions, and solid organ transplant rejection."],
    "The pembrolizumab label lists rejection of a transplanted organ among its immune-related adverse reactions."),
  fromLabel("safety", "nivolumab-transplant", s.ks, ["nivolumab"], "f570b9c4-6846-4de2-abfa-4d0a4ae4e394", "OPDIVO",
    ["solid organ transplant rejection, other transplant (including corneal graft) rejection"],
    "The nivolumab label lists rejection of a transplanted organ or graft among its adverse reactions."),

  {
    id: ksId("gill-neutropenia"), kind: "safety", situation: s.hivT1, intervention: arms.gill.intervention, comparator: arms.gill.comparator,
    outcome: { endpoint: "adverse-event" },
    statement: "More people had very low infection-fighting white cell counts (grade 4 neutropenia) on liposomal daunorubicin than on the three-drug mix.",
    evidence: [{ direction: "supports", inference: "rate-description", quote: {
      label: "Gill and colleagues, liposomal daunorubicin against ABV", url: pubmed("8708728"), checkedOn,
      text: "DaunoXome patients experienced more grade 4 neutropenia (P = .021).",
    } }],
  },
  {
    id: ksId("daunoxome-us-withdrawn"), kind: "practice", situation: s.hiv, intervention: arms.gill.intervention,
    statement: "FDA withdrew its approval of DaunoXome, the liposomal daunorubicin used in the trial, from 1 December 2021. The company had said it was no longer marketed and asked for this. The notice covers the United States.",
    evidence: [
      "DaunoXome (daunorubicin citrate liposome injection), EQ 2 mg base/mL",
      "The applicants notified the Agency in writing that the drug products were no longer marketed and requested that the approval of the applications be withdrawn.",
      "Approval is withdrawn as of December 1, 2021.",
    ].map(text => ({ direction: "supports" as const, inference: "regulatory" as const,
      quote: { label: "FDA, Federal Register notice 2021-23729, withdrawal of approval", url: daunoxomeNotice, checkedOn, text } })),
  },

  noTransplantRct,
  noImmunotherapyRct,
  noClassicRct,
];
