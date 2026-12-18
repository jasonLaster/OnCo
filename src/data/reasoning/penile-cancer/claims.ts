import type { ClaimInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms, bindings } from "./bindings";
import { pscc } from "./cohorts";
import * as s from "./situations";

export const checkedOn = "2026-12-12";
export const management = "https://uroweb.org/guidelines/penile-cancer/chapter/disease-management";
export const staging = "https://uroweb.org/guidelines/penile-cancer/chapter/diagnostic-evaluation-and-staging";

function measured(id: string, statement: string, inference: "single-arm" | "observational-rate" | "observational-comparison" | "rate-description" = "single-arm"): ClaimInput {
  const result = pscc(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing penile cancer result binding for " + result);
  const { intervention, comparator, endpoint, population } = binding;
  return {
    id: result, kind: endpoint === "adverse-event" ? "safety" : "rate", situation: population,
    intervention, comparator, statement, outcome: { endpoint },
    evidence: [{ result, direction: "supports", inference }],
  };
}

function practice(id: string, situation: Situation, arm: string, statement: string, text: string, url = management, label = "EAU–ASCO penile cancer guideline"): ClaimInput {
  return {
    id: pscc(id), kind: "practice", situation, intervention: arms[arm], statement,
    evidence: [{ direction: "supports", inference: "guideline",
      quote: { label, url, text, checkedOn } }],
  };
}

export const claims: ClaimInput[] = [
  practice("preserve", s.superficial, "preserve",
    "If the tumour is confined to the glans or foreskin, surgery can preserve the penis provided close follow-up is possible.",
    "Offer organ-sparing surgery and reconstructive techniques to patients with lesions confined to the glans and prepuce (PeIN, Ta, T1–T2) and who are willing to comply with strict follow-up."),
  practice("glans", s.glans, "preserve",
    "Removal of the glans is an option when the tumour is confined there but local excision or resurfacing is unsuitable.",
    "Patients with tumours confined to the glans and prepuce that are not eligible for wide local excision or glans resurfacing are good candidates for glansectomy."),
  practice("partial", s.extensive, "penectomy",
    "The guideline recommends partial removal when the tumour has grown into the main erectile bodies.",
    "Offer partial penectomy – with or without reconstruction – to patients with invasion of the corpora cavernosa (T3) and those not willing to undergo organ-sparing surgery or not willing to comply with strict follow-up."),
  practice("total", s.extensive, "penectomy",
    "A large invasive tumour that cannot be removed by partial surgery may require total removal and a new opening for urine.",
    "Offer total penectomy with perineal urethrostomy to patients with large invasive tumours not amenable to partial amputation."),
  measured("local", "In the two-centre retrospective series by Leijte and colleagues, local recurrence was 27.7% after penile-preserving therapy and 5.3% after partial or total amputation.", "observational-comparison"),
  {
    id: pscc("function"), kind: "rate", situation: s.primary, intervention: arms.preserve, comparator: arms.penectomy,
    outcome: { endpoint: "quality-of-life" },
    statement: "Both operations can affect sexual function. People who had an amputation reported more concerns about appearance.",
    evidence: [{ direction: "supports", inference: "systematic-review", quote: {
      label: "Sakalis and colleagues, systematic review", url: "https://pubmed.ncbi.nlm.nih.gov/35540709/", checkedOn,
      text: "Penile surgery affects sexual function, but amputative surgery causes more appearance concerns.",
    } }],
  },
  practice("observe", s.low, "watch",
    "A low-risk tumour with clinically clear groins usually does not need surgical node staging.",
    "In patients with low-risk tumours, the risk of metastases is too low to justify surgical staging.", staging),
  practice("intermediate", s.intermediate, "watch",
    "In intermediate-risk disease, especially with frailty, close surveillance is an alternative to discuss.",
    "In case of T1a G2 disease, also discuss surveillance as an alternative to surgical staging in (frail) patients willing to comply with strict follow-up.", staging),
  practice("stage", s.staging, "sentinel",
    "When surgical staging is needed, the guideline favours dynamic sentinel node biopsy.",
    "When surgical staging is indicated, offer dynamic sentinel node biopsy (DSNB).", staging),
  practice("high-risk", { ...s.staging, penileSetting: ["cn0-high"] }, "sentinel",
    "With clinically clear groins, surgical staging is recommended for high-risk tumours.",
    "If there are no palpable/suspicious nodes (cN0) at physical examination, offer surgical LN staging to all patients at high risk of having micrometastatic disease (T1b or higher).", staging),
  practice("fallback", s.staging, "modified",
    "If specialist biopsy or referral is unavailable or the person prefers dissection, discuss groin surgery and its higher complication risk.",
    "If DSNB is not available, and referral to a centre with experience with DSNB is not feasible, or if the patient does not want to run the risk of a false-negative procedure, ILND (modified/superficial/videoendoscopic) can be considered after informing the patient of the inherent risk of higher morbidity associated with these procedures.", staging),
  measured("missed", "The false-negative rate for sentinel node biopsy was 7% in a study at two centres.", "observational-rate"),
  measured("complications", "Complications followed sentinel node biopsy in 4.7% of explored groins.", "observational-rate"),
  practice("mobile", s.mobile, "dissection",
    "Groin node dissection is standard for confirmed mobile groin node disease.",
    "While (inguinal) LN dissection remains the standard for node-positive disease, multimodal treatment is needed in patients with advanced disease.",
    "https://pubmed.ncbi.nlm.nih.gov/36906413/", "Brouwer and colleagues, EAU–ASCO guideline"),
  practice("bulky-mobile", { ...s.bulky, penileSetting: ["bulky-mobile"] }, "tip",
    "For selected people with bulky mobile or bilateral nodes, chemotherapy before surgery is an alternative.",
    "Offer chemotherapy as an alternative approach to upfront surgery to selected patients with bulky mobile inguinal nodes or bilateral disease (cN2) who are candidates for cisplatin and taxane-based chemotherapy."),
  practice("fixed", { ...s.bulky, penileSetting: ["fixed-or-pelvic"] }, "tip",
    "In extensive groin or pelvic node disease the guideline favours chemotherapy first for people fit enough to receive it.",
    "Offer neoadjuvant chemotherapy using a cisplatin- and taxane-based combination to chemotherapy-fit patients with pelvic lymph node (LN) involvement or those with extensive inguinal involvement (cN3), in preference to upfront surgery."),
  practice("consolidate", s.bulky, "tip",
    "After a response to chemotherapy, the team should reassess whether surgery can remove the remaining disease.",
    "Offer surgery to patients responding to NAC in whom resection is feasible."),
  measured("tip-response", "In the TIP study, 15 of 30 people (50%) had a response and 22 completed treatment and went on to surgery."),
  measured("tip-pcr", "After TIP, the rate of complete response under the microscope was 10% of all enrolled."),
  measured("tip-os", "In the single-arm phase 2 study of neoadjuvant TIP by Pagliaro and colleagues (30 patients, 20 deaths), median overall survival was 17.1 months (95% CI 10.3 to 60+); there was no upfront surgery comparator."),
  measured("tip-toxicity", "In the neoadjuvant TIP study by Pagliaro and colleagues, 1 grade 4 neutropenia event occurred during the fourth course of treatment.", "rate-description"),
  practice("palliative-tip", s.distantFirst, "tip",
    "TIP is among the platinum combinations used for distant spread, where direct evidence is limited.",
    "Choices include triplet regimens (TPF, TIP) and doublets (PF, paclitaxel/carboplatin), where doublets appear to have less toxicity."),
  measured("pf-response", "In a review of records, 32% had a partial response to cisplatin and fluorouracil.", "observational-rate"),
  measured("pf-toxicity", "Severe neutropenia, a fall in infection-fighting white cells, affected 20% on cisplatin and fluorouracil.", "observational-rate"),
  measured("hercules-response", "In HERCULES the investigators recorded an objective response in 39.4% of the group eligible for analysis."),
  measured("hercules-pfs", "Median time until the cancer grew or the person died was 5.4 months in HERCULES."),
  measured("hercules-os", "Median overall survival was 9.6 months in HERCULES. There was no chemotherapy-only group."),
  measured("hercules-toxicity", "Across everyone treated in HERCULES, 51.4% had grade 3 or 4 treatment-related side effects.", "rate-description"),
  measured("orpheus-response", "In ORPHEUS, 16.7% had a partial response to retifanlimab."),
  measured("pericles-response", "In PERICLES, 16.7% of those assessed had a response to atezolizumab with or without radiotherapy."),
  measured("pericles-pfs", "At one year, 12.5% were alive without progression in PERICLES. The study missed its main goal."),
  practice("trial", s.afterPlatinum, "trial",
    "For progression on platinum treatment, the guideline recommends discussing trials.",
    "Offer patients with progressive disease under platinum chemotherapy the opportunity to enrol in clinical trials, including experimental therapies within phase I or basket trials."),
  practice("msi", s.msi, "pembrolizumab",
    "The ESMO guideline discusses pembrolizumab across tumour types for unresectable or metastatic MSI-H or mismatch repair deficient cancer.",
    "Pembrolizumab has an FDA approval in a tumour-agnostic setting based on the responses seen across tumour types in patients with unresectable or metastatic MSI-H or mismatch repair deficient (dMMR) solid tumours as well as those with a high TMB status.",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC11360427/", "ESMO–EURACAN penile cancer guideline, immunotherapy"),
  practice("tmb", s.tmb, "pembrolizumab",
    "For high tumour mutational burden the guideline discusses treatment across tumour types, including pembrolizumab where available.",
    "While enrolment into clinical trials is preferred, in some jurisdictions, tumour-agnostic, molecularly-selected therapy is available, such as pembrolizumab or dostarlimab for mismatch repair-deficient tumours (or high tumour mutational burden) or trastuzumab deruxtecan for HER2-positive solid tumours."),
  measured("basket", "In the rare-tumour pembrolizumab trial by Hahn and colleagues, 1 patient with MSI-H penile cancer had a durable partial response, underwent surgical consolidation and remained disease-free at 38.7 months."),
];
