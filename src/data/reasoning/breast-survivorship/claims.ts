import type { ClaimInput, Endpoint, EvidenceLine } from "@/lib/reasoning/argument";
import {
  type Arms, clinical, exemestane, goserelin, mri, pause, pooled, pregnancy, scans, tamoxifen, triptorelin,
} from "./bindings";
import { absenceClaims } from "./claims-absence";
import { chemotherapy, positive, surveillance } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const random = (id: string, applicability?: Record<string, string>): Line =>
  ({ result: "bsurv-" + id, direction: "supports", inference: "randomized-comparison", applicability });
const single = (id: string): Line => ({ result: "bsurv-" + id, direction: "supports", inference: "single-arm" });
const observed = (id: string): Line => ({ result: "bsurv-" + id, direction: "supports", inference: "observational-comparison" });
function poemsSurvival(endpoint: "dfs" | "os"): Line[] {
  return [
    random("poems-" + endpoint, imprecise),
    { ...random("poems-" + endpoint + "-5y"), overlapNote: "The five-year estimates describe the same evaluable participants as the hazard ratio." },
  ];
}
const postHoc = { analysis: "The trial was designed to assess early menopause. The long-term analyses were added later." };
const imprecise = { imprecise: "The confidence interval includes both benefit and harm." };
function result(id: string, arms: Arms, endpoint: Endpoint, statement: string, evidence: Line | Line[],
  timeOrigin?: NonNullable<ClaimInput["outcome"]>["timeOrigin"], kind: ClaimInput["kind"] = "effect"): ClaimInput {
  return { id: "bsurv-" + id, ...arms, kind, statement, outcome: { endpoint, timeOrigin }, evidence: Array.isArray(evidence) ? evidence : [evidence] };
}

const asco = (text: string): NonNullable<EvidenceLine["quote"]> => ({
  label: "ASCO fertility preservation guideline, Recommendations", checkedOn: "2026-12-11",
  url: "https://pubmed.ncbi.nlm.nih.gov/40106739/", text,
});

export const claims: ClaimInput[] = [
  result("ovarian-protection", goserelin, "premature-ovarian-insufficiency",
    "In premenopausal women with hormone receptor-negative disease and complete measurements, ovarian failure at two years occurred in 8% with goserelin during chemotherapy and 22% with chemotherapy alone.",
    random("poems-failure")),
  result("poems-toxicity", goserelin, "adverse-event",
    "In POEMS, grade 2 or higher toxic effects occurred in 48% with goserelin and 24% with chemotherapy alone.",
    random("poems-toxicity"), undefined, "safety"),
  result("poems-pregnancy", goserelin, "pregnancy-rate",
    "In POEMS, estimated pregnancy incidence by five years was 23.1% with goserelin during chemotherapy and 12.2% with chemotherapy alone.",
    random("poems-pregnancy"), "randomization"),
  result("poems-dfs", goserelin, "disease-free-survival",
    "Five-year disease-free survival was 88.1% with goserelin and 78.6% without it in POEMS, with an inconclusive hazard ratio.", poemsSurvival("dfs"), "randomization"),
  result("poems-os", goserelin, "overall-survival",
    "Five-year overall survival was 91.7% with goserelin and 83.1% without it in POEMS, with an inconclusive hazard ratio.", poemsSurvival("os"), "randomization"),
  result("promise-menses", triptorelin, "menstrual-resumption",
    "In PROMISE-GIM6 the rate of menstrual recovery, a sign of returning ovarian function, was higher with triptorelin after adjustment for age, while the unadjusted comparison was inconclusive.",
    random("promise-menses", postHoc), "not-stated"),
  result("promise-pregnancy", triptorelin, "pregnancy-rate",
    "Few participants reported a pregnancy in PROMISE-GIM6 and the difference between groups was uncertain.",
    random("promise-pregnancy", { ...postHoc, ...imprecise }), "randomization"),
  result("promise-dfs", triptorelin, "disease-free-survival",
    "The long-term PROMISE-GIM6 analysis found no clear difference in disease-free survival.",
    random("promise-dfs", { ...postHoc, ...imprecise }), "randomization"),
  result("promise-os", triptorelin, "overall-survival",
    "The long-term PROMISE-GIM6 analysis found no clear difference in overall survival.",
    random("promise-os", { ...postHoc, ...imprecise }), "randomization"),
  result("pooled-ovarian", pooled, "premature-ovarian-insufficiency",
    "Across the pooled trials, premature ovarian insufficiency was less common with a GnRH agonist during chemotherapy (adjusted odds ratio 0.38).",
    random("ipd-poi")),
  result("pooled-os", pooled, "overall-survival",
    "The pooled individual-patient meta-analysis by Lambertini et al. did not establish an overall survival benefit from adding a GnRH agonist during chemotherapy (adjusted hazard ratio 0.67, 95% CI 0.42 to 1.06, P = 0.083).",
    random("ipd-os", imprecise), "randomization"),
  result("pooled-pregnancy", pooled, "pregnancy-rate",
    "The pooled trials found more post-treatment pregnancies with a GnRH agonist during chemotherapy (incidence rate ratio 1.83).",
    random("ipd-pregnancy")),
  {
    id: "bsurv-preservation", kind: "practice", situation: chemotherapy,
    statement: "ASCO recommends discussing fertility before cancer treatment and offering established options including egg or embryo freezing, with a GnRH agonist as a possible additional measure in breast cancer.",
    evidence: [
      "Patients interested in or uncertain about FP should be referred to reproductive specialists. FP approaches should be discussed before cancer-directed therapy.",
      "For females, established FP methods should be offered, including embryo, oocyte, and ovarian tissue cryopreservation (OTC), ovarian transposition, and conservative gynecologic surgery.",
      "Gonadotropin-releasing hormone agonist (GnRHa) should not be used in place of established FP methods but may be offered as an adjunct to females with breast cancer.",
    ].map(text => ({ direction: "supports", inference: "guideline", quote: asco(text) })),
  },
  {
    id: "bsurv-positive-protocol", kind: "practice", situation: positive,
    statement: "POSITIVE enrolled women aged 42 or younger with hormone receptor-positive early breast cancer after 18 to 30 months of endocrine therapy and allowed a pause of up to 2 years to try for pregnancy.",
    evidence: [{ direction: "supports", inference: "single-arm", quote: {
      label: "POSITIVE update, Patients and methods", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/42214557/",
      text: "POSITIVE, a single-arm prospective trial evaluating temporary interruption of adjuvant ET (after 18-30 months and for up to 2 years) to attempt pregnancy in young patients with BC, enrolled 518 eligible women (≤42 years of age, stage I-III BC, desiring pregnancy) from December 2014 to December 2019.",
    } }, { direction: "supports", inference: "single-arm", quote: {
      label: "POSITIVE, trial procedures", checkedOn: "2026-12-11", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10358451/",
      text: "After pregnancy and breast-feeding were completed or after unsuccessful conception, resumption of endocrine therapy to complete the planned 5 to 10 years of treatment was strongly recommended.",
    } }],
  },
  result("positive-events", pause, "breast-cancer-free-interval",
    "At five years, breast cancer events occurred in an estimated 12.3% in POSITIVE and 13.2% in matched external SOFT/TEXT controls.",
    single("positive-5y"), "registration", "safety"),
  result("positive-birth", pause, "live-birth",
    "Among POSITIVE participants followed for reproductive outcomes, 69% had at least one live birth.",
    single("positive-birth"), undefined, "rate"),
  result("brca-pregnancy", pregnancy, "disease-free-survival",
    "In young germline BRCA carriers, the retrospective cohort found no clear overall association between subsequent pregnancy and disease-free survival (adjusted hazard ratio 0.99).",
    observed("brca-dfs"), "not-stated", "safety"),
  result("soft-dfs", tamoxifen, "disease-free-survival",
    "In SOFT, twelve-year disease-free survival was 76.1% with ovarian suppression plus tamoxifen and 71.9% with tamoxifen alone.",
    random("soft-dfs"), "randomization"),
  result("soft-os", tamoxifen, "overall-survival",
    "In the 12-year SOFT analysis, overall survival was 89.0% with ovarian suppression plus tamoxifen versus 86.8% with tamoxifen alone (hazard ratio 0.78, 95% CI 0.60 to 1.01), so the confidence interval included no difference.",
    random("soft-os", imprecise), "randomization"),
  result("combined-toxicity", exemestane, "adverse-event",
    "In the combined SOFT and TEXT safety population receiving ovarian suppression, targeted grade 3 or higher adverse events occurred in 32.3% with exemestane and 31.0% with tamoxifen.",
    random("combined-toxicity"), undefined, "safety"),
  result("soft-recurrence", tamoxifen, "breast-cancer-free-interval",
    "In premenopausal women with hormone receptor-positive disease in the final SOFT analysis, adding ovarian suppression to tamoxifen improved 15-year breast cancer-free interval (75.7% versus 72.1%; hazard ratio 0.82, 95% CI 0.69 to 0.98, P = 0.03).",
    random("soft-bcfi"), "randomization"),
  result("combined-dfs", exemestane, "disease-free-survival",
    "In the combined SOFT and TEXT trials with ovarian suppression in both groups, exemestane improved 12-year disease-free survival compared with tamoxifen (hazard ratio 0.79, 95% CI 0.70 to 0.90, P < 0.001; 4.6% absolute improvement).",
    random("combined-dfs"), "randomization"),
  result("combined-os", exemestane, "overall-survival",
    "In the combined SOFT and TEXT trials, overall survival with exemestane versus tamoxifen plus ovarian suppression was inconclusive (hazard ratio 0.93, 95% CI 0.78 to 1.11).",
    random("combined-os", imprecise), "randomization"),
  {
    id: "bsurv-follow-up", kind: "practice", situation: surveillance,
    statement: "ASCO recommends clinical follow-up and mammography, with closer follow-up for some people at higher risk of recurrence.",
    evidence: [{ direction: "supports", inference: "guideline", quote: {
      label: "ASCO follow-up guideline, Recommendations", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/42462191/",
      text: "Regular history, physical examination, and mammography are recommended for breast cancer follow-up. Either virtual or in-person visits can be offered. Certain patients at a high risk of cancer recurrence warrant closer surveillance, such as those patients with locally advanced disease or residual disease following neoadjuvant chemotherapy.",
    } }],
  },
  result("givio", scans, "overall-survival",
    "At a median follow-up of 71 months, GIVIO found no clear survival benefit from scheduled tests added to clinical follow-up and yearly mammography (132 deaths, 20%, with intensive surveillance versus 122 deaths, 18%, in the control group).",
    random("givio-deaths")),
  result("italian", scans, "overall-survival",
    "In the Italian trial updated by Palli and colleagues, the review found no clear reduction in ten-year mortality with routine chest X-rays and bone scans (risk ratio 1.05).",
    random("palli-10y", imprecise)),
  result("pooled-survival", clinical, "overall-survival",
    "The Cochrane comparison of clinical visits and mammography against intensive surveillance found no clear overall survival difference (hazard ratio 0.98, 95% confidence interval 0.84 to 1.15).",
    random("cochrane-os", imprecise), "not-stated"),
  result("mri-detection", mri, "breast-cancer-detection",
    "In the Wernli et al. surveillance cohort, breast MRI was associated with more cancers detected per examination than mammography alone (adjusted odds ratio 1.7, 95% CI 1.1 to 2.7, P = 0.03).",
    observed("mri-detection"), undefined, "rate"),
  result("mri-sensitivity", mri, "breast-imaging-sensitivity",
    "In the Wernli et al. surveillance cohort, adjusted sensitivity did not clearly differ between breast MRI and mammography alone (odds ratio 1.1, 95% CI 0.4 to 2.9).",
    observed("mri-sensitivity"), undefined, "rate"),
  result("mri-biopsy", mri, "breast-biopsy",
    "In the Wernli et al. surveillance cohort, breast MRI was associated with more biopsies per examination than mammography alone (adjusted odds ratio 2.2, 95% CI 1.9 to 2.7, P < 0.001).",
    observed("mri-biopsy"), undefined, "rate"),
  ...absenceClaims,
];
