import type { ClaimInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms, bindings, pdl1Assay22c3 } from "./bindings";
import { vul } from "./cohorts";
import * as s from "./situations";

export const checkedOn = "2026-12-12";
export const gogCisplatinUrl = "https://pubmed.ncbi.nlm.nih.gov/3754234/";

type Kind = ClaimInput["kind"];
type Inference = "randomized-comparison" | "single-arm" | "observational-comparison" | "prognostic-association" | "observational-rate" | "rate-description";

function claim(id: string, kind: Kind, inference: Inference, statement: string,
  extra: { situation?: Situation; applicability?: Record<string, string>; assay?: string } = {}): ClaimInput {
  const result = vul(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing vulvar cancer result binding for " + result);
  const { intervention, comparator, endpoint, population } = binding;
  return {
    id: result, kind, intervention, comparator, statement,
    situation: extra.situation ?? population as Situation,
    outcome: { endpoint },
    ...(extra.assay && { assay: extra.assay }),
    evidence: [{ result, direction: "supports", inference, ...(extra.applicability && { applicability: extra.applicability }) }],
  };
}

const notRandomised = { confounded: "Treatment was not assigned by chance. The people in each group may have differed before treatment." };

export const claims: ClaimInput[] = [
  claim("groinss-v-groin", "rate", "observational-rate",
    "After a clear sentinel node and no further groin surgery, cancer came back in the groin in 6 of 259 people (2.3%) with a single tumour."),
  claim("groinss-v-lymphoedema", "safety", "observational-comparison",
    "Lymphoedema (lasting swelling) of the legs affected 1.9% after sentinel node removal alone and 25.2% after removal of the groin nodes as well."),
  claim("v1-dss", "prognosis", "prognostic-association",
    "Estimated survival from vulvar cancer at 10 years was 91% with a clear sentinel node and 65% with a positive one."),
  claim("v1-groin-long", "prognosis", "prognostic-association",
    "By 5 years, cancer had come back only in the groin in 2.5% with a clear sentinel node and 8.0% with a positive one."),
  claim("v1-local", "prognosis", "prognostic-association",
    "Cancer often came back on the vulva itself: by 10 years in 36.4% with a clear sentinel node and 46.4% with a positive one."),
  claim("v2-micro", "rate", "single-arm",
    "After radiotherapy for a sentinel node deposit of 2 mm or less, cancer had come back only in the groin in 1.6% at 2 years."),
  claim("v2-macro", "effect", "observational-comparison",
    "For a sentinel node deposit over 2 mm, groin recurrence at 2 years was 6.9% after node removal and 22.0% after radiotherapy alone.",
    { applicability: notRandomised }),
  claim("v2-lymphoedema", "safety", "observational-comparison",
    "At 12 months, lymphoedema affected 10.7% after sentinel node biopsy and radiotherapy and 22.9% after removal of the groin nodes."),
  claim("gog37-two-year", "effect", "randomized-comparison",
    "In a randomised trial, estimated 2-year survival was 68% with radiotherapy to the groins and pelvis and 54% with removal of the pelvic nodes."),
  claim("gog37-six-year", "effect", "randomized-comparison",
    "At 6 years, overall survival was 51% and 41%, a gap that could be due to chance. More people died of other causes after radiotherapy."),
  claim("gog37-cancer-death", "effect", "randomized-comparison",
    "By 6 years, 29% had died of the cancer after radiotherapy and 51% after removal of the pelvic nodes."),
  claim("ago-pfs", "effect", "observational-comparison",
    "In German records, 39.6% with positive nodes given radiotherapy and 25.9% without adjuvant treatment were free of progression at 3 years.",
    { applicability: notRandomised }),
  claim("ago-os", "effect", "observational-comparison",
    "After statistical adjustment, death was less likely with radiotherapy (hazard ratio 0.63). Before adjustment the gap could be due to chance.",
    { applicability: notRandomised }),
  claim("gog205-ccr", "rate", "single-arm",
    "With radiotherapy and weekly cisplatin, 64% of people with advanced vulvar tumours had no tumour visible on examination."),
  claim("gog205-pcr", "rate", "single-arm",
    "Of 34 people with no visible tumour who then had a biopsy, 29 had no cancer in the sample."),
  claim("gog205-stopped", "safety", "rate-description",
    "With radiotherapy and weekly cisplatin, 9 of 58 people stopped treatment early because of side effects."),
  claim("gog101-clear", "rate", "single-arm",
    "After split-course radiotherapy with cisplatin and fluorouracil, 46.5% had no visible vulvar cancer at the time of planned surgery."),
  claim("gog279-pcr", "rate", "single-arm",
    "With intensity-modulated radiotherapy, cisplatin and gemcitabine, 73% (38 of 52) had no cancer found under the microscope."),
  claim("kn158-orr", "rate", "single-arm",
    "In previously treated vulvar cancer, tumours shrank on pembrolizumab in 10.9% of people."),
  claim("kn158-pdl1", "rate", "single-arm",
    "In KEYNOTE-158 for previously treated advanced vulvar squamous cell carcinoma, objective response on pembrolizumab was 9.5% (95% CI 4.2% to 17.9%) among 84 people with PD-L1-positive tumours and 28.6% (95% CI 3.7% to 71.0%) among 7 with PD-L1-negative tumours, too few to compare.",
    { assay: pdl1Assay22c3 }),
  claim("kn158-survival", "rate", "single-arm",
    "Median overall survival on pembrolizumab was 6.2 months. With no comparison group, this does not show what the drug added."),
  claim("kn158-toxicity", "safety", "rate-description",
    "Severe side effects put down to pembrolizumab affected 11.9%. Two people died of liver inflammation."),
  claim("cm358-orr", "rate", "single-arm",
    "Five people with vaginal or vulvar cancer received nivolumab. The response rate was 20.0%, with a very wide range of 0.5% to 71.6%.",
    { situation: s.spread, applicability: {
      cancer: "The study reported vaginal and vulvar cancers together, so neither has its own figure.",
      vulvarHistology: "The pooled report does not give the cell type for the vaginal tumours.",
      vulvarSetting: "The vulvar setting cannot describe the vaginal tumours in the pooled group.",
    } }),
  claim("paclitaxel-response", "rate", "single-arm",
    "With paclitaxel, 13.8% had a response. The median time without progression was 2.6 months."),
  claim("paclitaxel-neutropenia", "safety", "rate-description",
    "In the EORTC phase 2 study of paclitaxel by Witteveen and colleagues, grade 3 or 4 neutropenia occurred in 8 of 29 people (27.6%), with 1 death from neutropenic fever."),
  claim("cormio-response", "rate", "single-arm",
    "With cisplatin and vinorelbine, 40% of 15 people assessed had a response."),
  claim("han-response", "rate", "single-arm",
    "In a pilot study of weekly carboplatin and paclitaxel, none of the 6 people had a response."),
  {
    id: vul("gog-cisplatin"), kind: "rate", situation: s.advancedOrSpread, intervention: arms.cisplatin,
    outcome: { endpoint: "objective-response" },
    statement: "With cisplatin alone, none of 22 people whose tumour could be measured had it shrink.",
    evidence: [{ direction: "supports", inference: "single-arm", quote: {
      label: "Thigpen and colleagues, Gynecologic Oncology Group phase II results", url: gogCisplatinUrl, checkedOn,
      text: "Of the 22 who were evaluable for response because of the presence of measurable disease, no objective regression of disease was observed.",
    } }],
  },
];
