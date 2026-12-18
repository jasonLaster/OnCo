import type { ClaimInput } from "@/lib/reasoning/argument";
import { studies } from "./bindings";
import { absenceClaims } from "./claims-absence";
import { brca, breast, clear, nsm } from "./situations";

type Design = "observational-comparison" | "observational-rate" | "systematic-review" | "single-arm" | "prognostic-association";
function finding(id: keyof typeof studies, kind: "effect" | "rate" | "safety" | "prognosis", inference: Design,
  statement: string, applicability: Record<string, string> = {}): ClaimInput {
  const { population, endpoint, intervention, comparator, regimen } = studies[id];
  return {
    id: "mst-" + id, kind, situation: population, outcome: { endpoint }, statement, intervention, comparator, regimen,
    evidence: [{ result: "mst-" + id, direction: "supports", inference, applicability }],
  };
}

const review = "systematic-review";
const comparison = "observational-comparison";
const rate = "observational-rate";
const ageBand = "The evidence stops at age 40. The under-70 band alone cannot identify this population.";
const imprecise = "The interval includes no difference and does not establish equivalence.";
const matched = { confounded: "Matching cannot remove all selection by tumour location and suitability for nipple preservation." };
const seer = { confounded: "Matching on registry variables cannot balance every reason for choosing bilateral surgery." };
const checkedOn = "2026-12-11";

export const claims: ClaimInput[] = [
  ...absenceClaims,
  finding("cochrane-os", "effect", review,
    "The Cochrane review found very uncertain evidence about survival after nipple versus skin preservation. Its full text gives a hazard ratio of 0.70 (95% CI 0.28 to 1.72).",
    { imprecise, confounded: "Both contributing cohorts were subject to selection bias." }),
  finding("direct", "effect", comparison,
    "The prospective nonrandomised comparison recorded 5 deaths among 157 patients after endoscopic nipple preservation with an implant and 6 among 189 after conservation with radiation.",
    { ageBand: "The study enrolled women aged 18 to 60. The under-70 band is broader.",
      confounded: "Eligibility differed by breast size, tumour location and focality. Few deaths occurred, so similar counts cannot establish equivalence." }),
  finding("skin-local", "effect", review,
    "The review found no clear difference in local recurrence between skin preservation with reconstruction and conventional mastectomy without reconstruction (odds ratio 1.25, 95% CI 0.81 to 1.94).",
    { imprecise, confounded: "Reconstruction and skin preservation differed together across the observational groups." }),
  finding("review-local", "rate", review, "In the Rohrich et al. review of nipple-sparing mastectomy, 10-year local recurrence was 15.1% (13.9% to 16.2%) among 391 patients with 10 years of follow-up."),
  finding("review-nipple", "rate", review, "In the Rohrich et al. review of nipple-sparing mastectomy, 10-year recurrence in the nipple or areola was 1.1% (1.0% to 1.1%) among 391 patients with 10 years of follow-up."),
  finding("milan-local", "rate", rate, "In the Milan series by Galimberti et al., 91 of 1711 patients (5.3%) with invasive disease had local recurrence after nipple preservation over a median follow-up of 94 months."),
  finding("asan-nipple", "rate", rate, "Without preoperative systemic treatment, the Asan series of 944 patients by Wu, Kim and colleagues (median follow-up 85 months) estimated 5-year cumulative incidence of nipple-areola complex recurrence at 3.5% (34 events)."),
  finding("focality", "effect", comparison, "In the Asan series by Wu et al., multiple tumour foci were associated with more nipple or areola recurrences after nipple preservation (adjusted hazard ratio 3.309, 95% CI 1.501 to 7.294, P = 0.003).",
    { confounded: "Focality was a measured feature of the tumour. This comparison cannot estimate the effect of removing the nipple." }),
  finding("distance-local", "effect", comparison, "In the matched series, 5-year local recurrence was 8.1% at distances up to 1 cm and 6.3% farther away.", matched),
  finding("distance-nipple", "effect", comparison, "At distances up to 1 cm versus farther away, 5-year nipple or areola recurrence was 5.1% versus 2.8% (P = 0.072).", matched),
  finding("mri-distance", "effect", comparison, "The MRI subset showed a trend toward more local or regional recurrences at distances up to 2 cm (8.7% versus 2.0%).",
    { confounded: "MRI was available only for a subset. No factor was significant in regression analysis." }),
  finding("distance-letter", "prognosis", "prognostic-association",
    "Wu’s letter describes the same MRI series by Frey. Local or regional recurrence was more frequent with tumours up to 1 cm from the nipple than farther away (25% versus 2.4%), but the closer group was too small to estimate risk reliably."),
  finding("pretreated-regional", "rate", rate, "After preoperative chemotherapy and nipple preservation, the series estimated 5-year local or regional recurrence at 11.0%."),
  finding("pretreated-nipple", "rate", rate, "The same post-chemotherapy series estimated 5-year nipple or areola recurrence at 1.9%."),
  finding("explant", "safety", comparison, "After nipple preservation and immediate implant reconstruction, postoperative radiation was associated with more implant removals (odds ratio 5.634, 95% CI 1.405 to 22.603)."),
  finding("prevention", "rate", rate, "On the preventive side in BRCA carriers, the series recorded 0 new breast cancers over a median 34 months of follow-up."),
  finding("sweden", "effect", comparison, "In Sweden, mastectomy without radiation was associated with higher all-cause mortality than conservation with radiation (adjusted hazard ratio 1.79).",
    { confounded: "Health and socioeconomic circumstances differed by treatment despite adjustment." }),
  finding("dutch", "effect", comparison, "In the Dutch registry, conservation with radiotherapy was associated with lower all-cause mortality than mastectomy (adjusted hazard ratio 0.81).",
    { confounded: "Disease severity may influence both operation and survival." }),
  finding("posh", "effect", comparison, "In POSH, overall survival did not clearly differ by BRCA status in women diagnosed at age 40 or younger (hazard ratio 0.96).",
    { ageBand, imprecise, confounded: "This is a comparison of inherited status, independent of how surgery was chosen." }),
  finding("young", "effect", review, "At age 40 or younger, pooled overall survival did not clearly differ between conservation with radiation and mastectomy (hazard ratio 0.99, 95% CI 0.88 to 1.10).",
    { ageBand, imprecise, confounded: "The observational studies differed in stage and adjustment." }),
  finding("tnbc", "effect", review, "In triple-negative disease, patients selected for conservation had fewer local or regional recurrences than those having mastectomy (pooled odds ratio 0.64).",
    { confounded: "Smaller tumours were more often treated with conservation. The analysis groups by surgery, without a uniform radiation comparison." }),
  finding("brca-local", "effect", review, "In BRCA carriers, the pooled local recurrence hazard was higher after conservation (hazard ratio 3.838), without a clear survival difference.",
    { confounded: "Tumour size, nodal status and use of contralateral surgery differed between groups." }),
  finding("multiple", "rate", "single-arm", "With two or three sites in one breast, ACOSOG Z11102 (Boughey et al.) estimated 5-year local recurrence at 3.1% (95% CI 1.3% to 6.4%) after conservation with planned whole-breast radiation and boosts over a median follow-up of 66.4 months.",
    { ageBand: "Participants were at least 40. Neither the under-70 band nor an unspecified age establishes eligibility." }),
  finding("opposite", "effect", comparison, "SEER recorded fewer opposite-breast cancers after bilateral than unilateral mastectomy (97 versus 728 in equally sized groups).", seer),
  finding("mortality", "effect", comparison, "In the matched SEER cohort by Giannakeas et al., observed breast cancer mortality was 8.50% (3,062 deaths) after bilateral mastectomy, 9.07% (3,269 deaths) after unilateral mastectomy and 8.54% (3,077 deaths) after lumpectomy.", seer),
  finding("california", "effect", comparison, "In California, all-cause mortality did not clearly differ after bilateral mastectomy versus conservation with radiation (hazard ratio 1.02).",
    { imprecise, confounded: "Access to care and use of bilateral surgery varied together." }),
  finding("young-risk", "effect", comparison, "Among BRCA carriers diagnosed by age 40, risk-reducing mastectomy was associated with better overall survival (adjusted hazard ratio 0.65).",
    { ageBand, confounded: "Retrospective comparison of risk-reducing surgery, without isolation of contralateral surgery alone." }),
  finding("carrier-cpm", "effect", review, "In BRCA carrier cohorts, preventive removal of the opposite breast was associated with better breast cancer-specific survival (hazard ratio 0.601).",
    { confounded: "The pooled cohorts cannot rule out differences in prognosis and treatment selection." }),
  {
    id: "mst-nipple-margin", kind: "practice", situation: nsm,
    statement: "The consensus panel considered clinical nipple involvement or cancer at the nipple margin reasons against preserving the nipple.",
    evidence: [{ direction: "supports", inference: "guideline", quote: {
      label: "Oncoplastic Breast Consortium, contraindications to preservation of the nipple",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6245050/", checkedOn,
      text: "There was strong consensus that clinical signs of nipple involvement and any R1 resection at the nipple margin are contra-indications to nipple preservation (Fig. 3 and Supplementary Appendix 6).",
    } }],
  },
  {
    id: "mst-skin-assessment", kind: "practice", situation: breast,
    statement: "The panel advised against preserving the skin in inflammatory breast cancer even when the skin changes disappear after preoperative chemotherapy.",
    evidence: [{ direction: "supports", inference: "guideline", quote: {
      label: "Oncoplastic Breast Consortium, contraindications to preservation of the skin envelope",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6245050/", checkedOn,
      text: "The panel reached consensus that inflammatory breast cancer is an absolute contraindication even with complete remission of all skin changes after NACT.",
    } }],
  },
  {
    id: "mst-brca-nipple", kind: "practice", situation: brca,
    statement: "The hereditary breast cancer guideline considers nipple preservation reasonable for eligible BRCA carriers having mastectomy.",
    evidence: [{ direction: "supports", inference: "guideline", quote: {
      label: "ASCO, ASTRO and SSO hereditary breast cancer guideline, surgical approach",
      url: "https://pubmed.ncbi.nlm.nih.gov/32243226/", checkedOn,
      text: "For women with mutations in BRCA1/2 or moderate-penetrance genes who are eligible for mastectomy, nipple-sparing mastectomy is a reasonable approach.",
    } }],
  },
  {
    id: "mst-brca-guideline", kind: "practice", situation: brca,
    statement: "The hereditary breast cancer guideline allows conservation for BRCA carriers and calls for discussing bilateral surgery because new cancers can arise in either breast.",
    evidence: [{ direction: "supports", inference: "guideline", quote: {
      label: "ASCO, ASTRO and SSO hereditary breast cancer guideline, recommendations",
      url: "https://pubmed.ncbi.nlm.nih.gov/32243226/", checkedOn,
      text: "Patients with newly diagnosed BC and BRCA1/2 mutations may be considered for breast-conserving therapy (BCT), with local control of the index cancer similar to that of noncarriers. The significant risk of a contralateral BC (CBC), especially in young women, and the higher risk of new cancers in the ipsilateral breast warrant discussion of bilateral mastectomy.",
    } }],
  },
  {
    id: "mst-close", kind: "translation", situation: { ...clear, tumourToNippleDistance: ["up-to-1cm"] },
    statement: "A short distance alone leaves room to discuss nipple preservation if examination and imaging show no involvement and the margin behind the nipple is clear.",
    premises: ["mst-no-direct-trial", "mst-distance-local", "mst-distance-nipple", "mst-mri-distance", "mst-distance-letter", "mst-nipple-margin"],
    assumptions: [{
      id: "selection-comparable-to-matched-cohort", kind: "baseline-exchangeability",
      statement: "Without direct randomised evidence, the discussion relies on selection and pathology assessment comparable to the matched cohort. The studies cannot establish a universal safe distance.",
      from: ["mst-distance-local", "mst-distance-nipple", "mst-mri-distance", "mst-distance-letter", "mst-nipple-margin"],
      bridges: ["tumourToNippleDistance", "nippleMargin"], carries: "absolute-risk", failsTo: "source-does-not-apply",
      untestedPer: "mst-no-direct-trial",
    }],
  },
  {
    id: "mst-prevention-indirect", kind: "translation", situation: { ...brca },
    statement: "Preventive nipple preservation in BRCA carriers says little directly about a carrier who has a cancer to remove, because the series counted new cancers rather than recurrence.",
    evidence: [{ result: "mst-prevention", direction: "supports", inference: "cross-trial", applicability: { endpoint: "The series counted new breast cancers after preventive surgery, not recurrence after a cancer was removed." } }],
    premises: ["mst-prevention"],
    outcome: { endpoint: "local-recurrence" },
    assumptions: [{
      id: "new-cancers-stand-for-recurrence", kind: "endpoint-equivalence",
      statement: "Carrying preventive results over to treatment assumes that removing a known cancer adds no risk at the preserved nipple, which this series did not test.",
      from: ["mst-prevention"],
      bridges: ["endpoint"], carries: "direction-only", failsTo: "source-does-not-apply",
    }],
  },
  {
    id: "mst-selection", kind: "translation", situation: breast,
    statement: "The survival associations favouring conservation in modern registries cannot establish that changing the operation prolongs life.",
    premises: ["mst-sweden", "mst-dutch", "mst-tnbc", "mst-young"],
    outcome: { endpoint: "overall-survival" },
    assumptions: [{
      id: "recurrence-read-beside-survival", kind: "endpoint-equivalence",
      statement: "The comparison of local or regional recurrence in triple-negative disease is read beside the survival associations as bearing on survival. An estimate of the effect of surgery would require comparable disease burden, fitness and access to treatment across groups.",
      from: ["mst-tnbc"],
      bridges: ["endpoint"], carries: "direction-only", failsTo: "unknown-direction",
    }],
  },
  {
    id: "mst-cpm-balance", kind: "translation", situation: breast,
    statement: "The studies do not establish that removing the opposite breast to prevent a new cancer reduces breast cancer deaths. The survival associations in BRCA carriers warrant a separate discussion.",
    premises: ["mst-opposite", "mst-mortality", "mst-california", "mst-young-risk", "mst-carrier-cpm", "mst-brca-guideline"],
    outcome: { endpoint: "breast-cancer-mortality" },
    assumptions: [{
      id: "incidence-read-against-mortality", kind: "endpoint-equivalence",
      statement: "Counts of new cancers in the opposite breast and the survival associations are read against breast cancer deaths. The risk of a second cancer and the risk from the first cancer vary independently enough that incidence cannot stand in for mortality.",
      from: ["mst-opposite", "mst-california", "mst-young-risk", "mst-carrier-cpm"],
      bridges: ["endpoint"], carries: "direction-only", failsTo: "unknown-direction",
    }],
  },
];
