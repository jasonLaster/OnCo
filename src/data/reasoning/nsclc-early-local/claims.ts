import type { ClaimInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";

const nsclc = { cancer: "nsclc" };
const early: Situation = { ...nsclc, lungStage: ["IA", "IB", "IIA"] };
const stageThree: Situation = { ...nsclc, lungStage: ["IIIA", "IIIB"] };

// Checked against the three NG122 chapters, including the committee's explanations in Management.
// Keep NICE's nonbreaking hyphens in PET‑CT. The resection slice already holds 1.4.14 (exercise testing).
const q = (section: string, text: string, chapter = "Management") => ({
  quote: { label: `NICE NG122, ${section}`, url: `https://www.nice.org.uk/guidance/ng122/chapter/${chapter}`, text, checkedOn: "2026-12-12" },
  direction: "supports" as const, inference: "guideline" as const,
});

export const claims: ClaimInput[] = [
  {
    id: "nsclc-ild-pneumonitis", kind: "safety", situation: { ...nsclc, priorIld: ["history-of-ild"] },
    statement: "People with interstitial lung disease are at higher risk of severe or fatal lung inflammation (pneumonitis) after chest radiotherapy.",
    evidence: [{ direction: "supports", inference: "systematic-review", quote: {
      label: "Saha and colleagues, systematic review of thoracic radiotherapy in lung cancer with interstitial lung disease",
      url: "https://pubmed.ncbi.nlm.nih.gov/35168842/", checkedOn: "2026-12-12",
      text: "In conclusion, patients with lung cancer associated with ILD have a poor prognosis. They are at high risk of severe and even fatal radiation pneumonitis.",
    } }],
  },
  {
    id: "nsclc-pdq-stage-ii-rt", kind: "practice", situation: { ...nsclc, lungStage: ["II", "IIB"] },
    statement: "For stage II disease when surgery is medically unsuitable or the tumour is inoperable, the NCI describes radiotherapy aimed at cure if lung function allows.",
    evidence: [{ direction: "supports", inference: "guideline", quote: {
      label: "National Cancer Institute, NSCLC Treatment PDQ, treatment of stage II disease",
      url: "https://www.cancer.gov/types/lung/hp/non-small-cell-lung-treatment-pdq", checkedOn: "2026-12-12",
      text: "Patients with potentially operable tumors with medical contraindications to surgery or those with inoperable stage II disease and with sufficient pulmonary reserve are candidates for radiation therapy with curative intent.",
    } }],
  },
  {
    id: "nsclc-ng122-lobectomy", kind: "practice", situation: nsclc,
    statement: "NICE offers lobectomy to people well enough for treatment aimed at cure. A larger operation is reserved for when it is needed to get clear margins.",
    evidence: [
      q("1.5.1", "For people with NSCLC who are well enough and for whom treatment with curative intent is suitable, offer lobectomy (either open or thoracoscopic)."),
      q("1.4.10", "Offer people surgery if they have a forced expiratory volume in 1 second (FEV1) within normal limits and good exercise tolerance."),
      q("1.5.2", "Offer more extensive surgery (bronchoangioplastic surgery, bilobectomy, pneumonectomy) only when needed to obtain clear margins."),
    ],
  },
  {
    id: "nsclc-ng122-sublobar-or-sabr", kind: "practice", situation: early,
    statement: "For stage I to IIA node-negative disease, NICE offers a smaller operation or stereotactic ablative radiotherapy (SABR) if lobectomy is declined or contraindicated. The evidence does not establish which of the two is better.",
    evidence: [
      q("1.5.5", "For people with stage 1 to 2a (T1a to T2b, N0, M0) NSCLC who decline lobectomy or in whom it is contraindicated, offer radical radiotherapy with stereotactic ablative radiotherapy (SABR) or sublobar resection."),
      q("rationale for 1.5.5", "if they decline lobectomy or it is contraindicated, sublobar resection and SABR both provide better survival outcomes than conventionally fractionated radiotherapy, although it is not clear which of these 2 is better"),
    ],
  },
  {
    id: "nsclc-ng122-sabr", kind: "practice", situation: early,
    statement: "For stage I to IIA node-negative disease, NICE offers SABR if any surgery is declined or contraindicated. Other radiation schedules are available if SABR is contraindicated.",
    evidence: [
      q("1.5.8", "For people with stage 1 to 2a (T1a to T2b, N0, M0) NSCLC who decline surgery or in whom any surgery is contraindicated, offer SABR. If SABR is contraindicated, offer either conventional or hyperfractionated radiotherapy."),
      q("rationale for 1.5.8", "SABR is non-invasive, so if it is as effective as surgery then it may be a preferable option for many people with lung cancer. There are also various factors that may make SABR less costly than surgery. For example, it is usually delivered as outpatient treatment."),
      q("1.5.11", "If using SABR, follow the SABR Consortium guidance on fractionation."),
    ],
  },
  {
    id: "nsclc-ng122-chemoradiotherapy", kind: "practice", situation: { ...nsclc, lungStage: ["II", "IIA", "IIB", "IIIA", "IIIB"] },
    statement: "For stage II or III disease, NICE asks teams to consider chemoradiotherapy if surgery is unsuitable or declined and weigh possible survival benefit against additional side effects.",
    evidence: [q("1.6.16", "Consider chemoradiotherapy for people with stage 2 or 3 NSCLC whose condition is not suitable for or who decline surgery. Balance potential benefit in survival with the risk of additional toxicities.")],
  },
  {
    id: "nsclc-ng122-radical-rt", kind: "practice", situation: stageThree,
    statement: "For stage IIIA or IIIB disease, NICE asks teams to consider radical radiotherapy if chemoradiotherapy is declined or cannot be tolerated. Suitability for radiotherapy needs its own assessment.",
    evidence: [
      q("1.5.9", "Consider radical radiotherapy (either conventional or hyperfractionated) for people with stage 3a NSCLC who: are eligible for this treatment and cannot tolerate, or decline, chemoradiotherapy (with or without surgery)."),
      q("rationale for 1.5.9 and 1.5.10", "people who cannot tolerate chemoradiotherapy may also be unable to tolerate radical radiotherapy, so this will not be an option for everyone with stage 3a or 3b NSCLC"),
      q("1.5.10", "For people with stage 3b NSCLC who cannot tolerate or who decline chemoradiotherapy, consider radical radiotherapy (either conventional or hyperfractionated) if they are eligible for this treatment."),
    ],
  },
  {
    id: "nsclc-ng122-lung-assessment", kind: "practice", situation: nsclc,
    statement: "NICE asks for breathing tests before treatment aimed at cure, an estimate of lung function after surgery when planning an operation, and specialist assessment before radical radiotherapy.",
    evidence: [
      q("1.4.9", "Perform spirometry and transfer factor (TLCO) testing before proceeding with treatment with curative intent."),
      q("1.4.15", "A clinical oncologist specialising in thoracic oncology should determine suitability for radiotherapy with curative intent, taking into account performance status and comorbidities."),
      q("1.4.11", "Before surgery, perform a functional segment count to predict postoperative lung function."),
      q("1.5.6", "Offer pulmonary function tests (including lung volumes and transfer factor) before radical radiotherapy for NSCLC."),
    ],
  },
  {
    id: "nsclc-ng122-operative-risk", kind: "practice", situation: nsclc,
    statement: "NICE advises considering a risk score such as Thoracoscore and explaining the risk of death before consent to surgery.",
    evidence: [q("1.4.1", "When evaluating surgery as an option for people with NSCLC, consider a global risk score such as Thoracoscore to estimate the risk of death. Ensure the person is aware of the risk before they give consent for surgery.")],
  },
  {
    id: "nsclc-ng122-pet-ct", kind: "practice", situation: nsclc,
    statement: "NICE asks teams to offer PET-CT before treatment to anyone who might have treatment aimed at cure.",
    evidence: [
      q("1.2.4", "Ensure that all people with lung cancer who could potentially have treatment with curative intent are offered positron emission tomography CT (PET‑CT) before treatment.", "Diagnosis-and-staging"),
      q("1.2.5", "Every cancer alliance should have a system of rapid access to PET‑CT scanning for people who are eligible for this.", "Diagnosis-and-staging"),
    ],
  },
  {
    id: "nsclc-ng122-smoking", kind: "practice", situation: nsclc,
    statement: "NICE advises explaining the risk of lung complications and encouraging people who smoke to stop, without delaying surgery for this.",
    evidence: [
      q("1.3.1", "Inform people that smoking increases the risk of pulmonary complications after lung cancer surgery."),
      q("1.3.2", "Advise people to stop smoking as soon as the diagnosis of lung cancer is suspected and tell them why this is important."),
      q("1.3.3", "Do not postpone surgery for lung cancer to allow people to stop smoking."),
    ],
  },
  {
    id: "nsclc-ng122-thoracic-team", kind: "practice", situation: nsclc,
    statement: "When a combination of treatments may be suitable, NICE calls for assessment by both a thoracic surgeon and a thoracic oncologist.",
    evidence: [
      q("1.6.1", "Ensure that all people whose condition is potentially suitable for multimodality treatment (surgery, radiotherapy and systemic anticancer therapy in any combination) are assessed by a thoracic oncologist and by a thoracic surgeon."),
      q("1.6.6", "Multidisciplinary teams that provide chemoradiotherapy with surgery should have expertise in multimodality treatment and in all of the individual components."),
    ],
  },
  {
    id: "nsclc-ng122-nurse", kind: "practice", situation: nsclc,
    statement: "NICE calls for a lung cancer clinical nurse specialist to be available throughout care.",
    evidence: [q("1.1.1", "Ensure that a lung cancer clinical nurse specialist is available at all stages of care to support people and (as appropriate) their family members or carers.", "Support-from-clinical-nurse-specialists")],
  },
];
