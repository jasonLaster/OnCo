import type { Endpoint, InterventionItem } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 of the downloaded XML before parsing.
// PMC3273723 099f3ac074d3dc11205789dd3b6993dbcd9e71d15f6a0895d8761a02bc7e99f8
// PMC3551633 007255cd50aa0341894f4b4fc6acbc7d6ba5288d97072aeb2e17ae55e5ff0a41
// PMC4737894 a722eb79380155c7125a20c6e2aee91afb653ea13ec9dae01f3d0c60746f62fc
// PMC6451189 b075db04ed883289562254a16a7a61a679dd21521a2230e54c2d3e0ff5830328
// The reviews pool multiple trials. No single registration identifies a pooled cohort.
const addition = (cohorts: SliceAddition["cohorts"]): SliceAddition => ({ cohorts, bindings: [], claims: [], defeaters: [] });

const breast = addition([
  { id: "p60-poly", n: 100000, description: "Women with early breast cancer in the EBCTCG overview of 123 randomised chemotherapy trials (rounded trial counts)" },
  { id: "p60-poly-tax", n: 44000, containedIn: "p60-poly", description: "Women with early breast cancer in taxane trials (rounded trial counts)" },
  { id: "p60-poly-fixed", n: 11000, containedIn: "p60-poly-tax", description: "Women with early breast cancer in taxane trials with unchanged background chemotherapy (rounded trial counts)" },
  { id: "p60-poly-double", n: 10000, containedIn: "p60-poly-tax", description: "Women with early breast cancer in taxane trials with substantially more chemotherapy in controls (rounded trial counts)" },
  { id: "p60-poly-well", n: 3000, containedIn: "p60-poly-tax", description: "Women with early breast cancer in taxane trials with well differentiated ER-positive tumours (rounded trial counts)" },
  { id: "p60-poly-moderate", n: 11000, containedIn: "p60-poly-tax", description: "Women with early breast cancer in taxane trials with moderately differentiated ER-positive tumours (rounded trial counts)" },
  { id: "p60-poly-any", containedIn: "p60-poly", description: "Women with early breast cancer in anthracycline trials against CMF or no chemotherapy" },
  { id: "p60-poly-ac", n: 18000, containedIn: "p60-poly-any", description: "Women with early breast cancer in anthracycline versus CMF trials (rounded trial counts)" },
  { id: "p60-poly-higher", n: 9500, containedIn: "p60-poly-ac", description: "Women with early breast cancer in higher cumulative anthracycline versus CMF trials (rounded trial counts)" },
  { id: "p60-poly-caf", containedIn: "p60-poly-higher", description: "Women with early breast cancer in CAF or CEF comparisons with standard CMF" },
  { id: "p60-poly-high-er", containedIn: "p60-poly-ac", description: "Women with early breast cancer in anthracycline versus CMF trials with ER above 100 fmol/mg" },
  { id: "p60-poly-all-er", n: 3000, containedIn: "p60-poly-any", description: "Women with early breast cancer in anthracycline trials against CMF or no chemotherapy with ER above 100 fmol/mg (rounded trial counts)" },
  { id: "p60-poly-anth", n: 8500, containedIn: "p60-poly-any", description: "Women with early breast cancer in anthracycline trials against no chemotherapy (rounded trial counts)" },
  { id: "p60-poly-cmf", n: 5000, containedIn: "p60-poly", description: "Women with early breast cancer in CMF trials against no chemotherapy (rounded trial counts)" },
  { id: "p60-poly-poor", containedIn: "p60-poly-cmf", description: "Women with early breast cancer in CMF trials with ER-poor tumours" },
  { id: "p60-poly-positive", containedIn: "p60-poly-cmf", description: "Women with early breast cancer in CMF trials with ER-positive tumours" },
  { id: "p60-poly-older", n: 3000, containedIn: "p60-poly", description: "Women with early breast cancer in chemotherapy trials with endocrine therapy in both arms and ER-positive disease at entry ages 55–69 (rounded trial counts)" },
  { id: "p60-poly-young", n: 2000, containedIn: "p60-poly", description: "Women with early breast cancer in chemotherapy trials with endocrine therapy in both arms and ER-positive disease below age 55 (rounded trial counts)" },
  { id: "p60-poly-pre", n: 1000, containedIn: "p60-poly-young", description: "Women with early breast cancer in the younger ER-positive group known to be premenopausal or perimenopausal (rounded trial counts)" },
  { id: "p60-poly-early", containedIn: "p60-poly-tax", description: "Women with early breast cancer in taxane comparisons reporting early mortality before age 70" },
]);

const gastric = addition([
  { id: "p60-hip", n: 1062, description: "Gastric cancer with macroscopic serosal invasion and no distant metastases or peritoneal carcinomatosis in ten randomised trials in China and Japan" },
  { id: "p60-hip-mmc", containedIn: "p60-hip", description: "Resected gastric cancer with serosal invasion in trials using mitomycin C" },
  { id: "p60-hip-fu", containedIn: "p60-hip", description: "Resected gastric cancer with serosal invasion in trials using fluorouracil" },
  { id: "p60-hip-without", containedIn: "p60-hip", description: "Resected gastric cancer with serosal invasion in trials without postoperative systemic chemotherapy" },
  { id: "p60-hip-with", containedIn: "p60-hip", description: "Resected gastric cancer with serosal invasion in trials with postoperative systemic chemotherapy in both arms" },
  { id: "p60-hip-sensitivity", containedIn: "p60-hip", description: "Resected gastric cancer with serosal invasion in the analysis excluding lower-quality trials" },
  { id: "p60-hip-peritoneal", containedIn: "p60-hip", description: "Patients with resected gastric cancer in the two trials reporting peritoneal recurrence for all participants" },
  { id: "p60-hip-hamazoe", containedIn: "p60-hip", description: "Patients who died in the Hamazoe gastric cancer trial" },
  { id: "p60-hip-fujimura", containedIn: "p60-hip", description: "Patients who died in the Fujimura gastric cancer trial" },
  { id: "p60-hip-ikeguchi", containedIn: "p60-hip", description: "Patients who died in the Ikeguchi gastric cancer trial" },
  { id: "p60-hip-fujimoto", containedIn: "p60-hip", description: "Patients who died in the Fujimoto gastric cancer trial" },
  { id: "p60-hip-marrow", containedIn: "p60-hip", description: "Resected gastric cancer in trials reporting bone marrow suppression" },
  { id: "p60-hip-leak", containedIn: "p60-hip", description: "Resected gastric cancer in trials reporting anastomotic leak" },
  { id: "p60-hip-fistula", containedIn: "p60-hip", description: "Resected gastric cancer in trials reporting bowel fistula" },
  { id: "p60-hip-ileus", containedIn: "p60-hip", description: "Resected gastric cancer in trials reporting adhesive ileus" },
  { id: "p60-hip-liver", containedIn: "p60-hip", description: "Resected gastric cancer in trials reporting liver dysfunction" },
]);

const metastatic = addition([
  { id: "p60-doc-m1", n: 2992, containedIn: "p60-doc-both", description: "Men with metastatic hormone-sensitive prostate cancer in the STOpCaP docetaxel trials" },
  { id: "p60-bis-m1", n: 2740, description: "Men with metastatic hormone-sensitive prostate cancer in the STOpCaP bisphosphonate trials" },
  { id: "p60-zo-m1", n: 2462, containedIn: "p60-bis-m1", description: "Men with metastatic hormone-sensitive prostate cancer in the STOpCaP zoledronic acid trials" },
  { id: "p60-clod-m1", containedIn: "p60-bis-m1", description: "Men with metastatic hormone-sensitive prostate cancer in the STOpCaP sodium clodronate trial" },
  { id: "p60-doc-exposed", containedIn: "p60-doc-m1", description: "Men with metastatic hormone-sensitive prostate cancer in the STOpCaP docetaxel arms" },
  { id: "p60-doc-both", description: "STOpCaP docetaxel trials across metastatic and non-metastatic disease" },
]);

const localised = addition([
  { id: "p60-doc-m0", n: 2348, containedIn: "p60-doc-both", description: "Men with non-metastatic hormone-sensitive prostate cancer in the STOpCaP docetaxel trials reporting failure" },
  { id: "p60-doc-m0-os", n: 2121, containedIn: "p60-doc-m0", description: "Men with non-metastatic hormone-sensitive prostate cancer in the STOpCaP docetaxel trials reporting survival" },
  { id: "p60-bis-m0", n: 4079, description: "Men with non-metastatic hormone-sensitive prostate cancer in the STOpCaP bisphosphonate trials" },
  { id: "p60-zo-m0", n: 3608, containedIn: "p60-bis-m0", description: "Men with non-metastatic hormone-sensitive prostate cancer in the STOpCaP zoledronic acid trials" },
]);

const strategy = (id: string): InterventionItem => ({ kind: "strategy", id });
const procedure = (id: string): InterventionItem => ({ kind: "procedure", id });
const comparisons = {
  doc: { intervention: ["docetaxel", strategy("standard-care")], comparator: [strategy("standard-care")],
    regimen: "Docetaxel plus standard care versus standard care" },
  bis: { intervention: [strategy("bisphosphonate"), strategy("standard-care")], comparator: [strategy("standard-care")],
    regimen: "Bisphosphonate plus standard care versus standard care" },
  zo: { intervention: ["zoledronic-acid", strategy("standard-care")], comparator: [strategy("standard-care")],
    regimen: "Zoledronic acid plus standard care versus standard care" },
  clod: { intervention: [strategy("sodium-clodronate"), strategy("standard-care")], comparator: [strategy("standard-care")],
    regimen: "Sodium clodronate plus standard care versus standard care" },
  docOnly: { intervention: ["docetaxel", strategy("standard-care")], comparator: [],
    regimen: "Docetaxel plus standard care" },
  hip: { intervention: [procedure("gastrectomy"), procedure("heated-intraperitoneal-chemotherapy")], comparator: [procedure("gastrectomy")],
    regimen: "Gastrectomy with heated intraperitoneal chemotherapy versus gastrectomy without heated intraperitoneal chemotherapy" },
  mmc: { intervention: [procedure("gastrectomy"), procedure("heated-intraperitoneal-chemotherapy"), "mitomycin"], comparator: [procedure("gastrectomy")],
    regimen: "Gastrectomy with heated intraperitoneal chemotherapy using mitomycin versus gastrectomy without heated intraperitoneal chemotherapy" },
  fu: { intervention: [procedure("gastrectomy"), procedure("heated-intraperitoneal-chemotherapy"), "fluorouracil"], comparator: [procedure("gastrectomy")],
    regimen: "Gastrectomy with heated intraperitoneal chemotherapy using fluorouracil versus gastrectomy without heated intraperitoneal chemotherapy" },
  tax: { intervention: [strategy("taxane-combination")], comparator: [strategy("non-taxane-chemotherapy")],
    regimen: "Taxane plus background chemotherapy versus same or more non-taxane chemotherapy" },
  fixed: { intervention: [strategy("added-taxane")], comparator: [strategy("fixed-background")],
    regimen: "Taxane added to fixed background chemotherapy versus fixed background chemotherapy" },
  double: { intervention: [strategy("added-taxane")], comparator: [strategy("extra-non-taxane")],
    regimen: "Four additional taxane cycles versus approximately doubled non-taxane chemotherapy" },
  ac: { intervention: [strategy("anthracycline-based")], comparator: [strategy("cmf")],
    regimen: "Anthracycline-based chemotherapy versus CMF" },
  higher: { intervention: [strategy("higher-cumulative-anthracycline")], comparator: [strategy("cmf")],
    regimen: "Higher cumulative anthracycline regimens versus CMF" },
  caf: { intervention: [strategy("caf-or-cef")], comparator: [strategy("cmf")],
    regimen: "CAF or CEF versus standard CMF" },
  any: { intervention: [strategy("anthracycline-based")], comparator: [strategy("cmf-or-no-chemotherapy")],
    regimen: "Anthracycline-based chemotherapy versus CMF or no chemotherapy" },
  anth: { intervention: [strategy("anthracycline-based")], comparator: [strategy("no-chemotherapy")],
    regimen: "Anthracycline-based chemotherapy versus no chemotherapy" },
  cmf: { intervention: [strategy("cmf")], comparator: [strategy("no-chemotherapy")],
    regimen: "Standard or near-standard CMF versus no chemotherapy" },
  endo: { intervention: [strategy("chemotherapy-plus-endocrine")], comparator: [strategy("endocrine-therapy")],
    regimen: "Chemotherapy plus endocrine therapy versus endocrine therapy alone" },
};

type Note = "subgroup" | "imprecise" | "immature";
function report(slice: SliceAddition, situation: Situation) {
  return (id: string, comparison: keyof typeof comparisons, endpoint: Endpoint, statement: string, limit: string, notes: Note[] = []) => {
    const contrast = comparisons[comparison];
    const single = !contrast.comparator.length;
    const safety = ["adverse-event", "cardiac-event", "treatment-discontinuation"].includes(endpoint);
    // These gastric trial fractions condition on death. Randomisation cannot support an effect in that subset.
    const conditional = id.endsWith("-cause");
    slice.bindings.push({ result: id, population: situation, endpoint, ...contrast, comparatorKind: single ? "none" : "active" });
    slice.claims.push({
      id, statement, situation, ...contrast, outcome: { endpoint },
      kind: safety ? "safety" : conditional ? "rate" : "effect",
      evidence: [{ result: id, direction: "supports", inference: single ? "single-arm" : conditional ? "rate-description" : "systematic-review",
        applicability: Object.fromEntries(notes.map(note => [note, limit])) }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result: id },
      kind: "undercutting", status: single ? "open" : "residual", statement: limit,
    });
  };
}

const m1 = report(metastatic, { cancer: "prostate", prostateDiseaseState: ["mhspc"] });
const m0 = report(localised, { cancer: "prostate" });
const stages = report(metastatic, { cancer: "prostate" });
const hip = report(gastric, { cancer: "gastric", resectability: ["resectable"] });
const early = report(breast, { cancer: "breast-cancer", phase: ["neoadjuvant", "adjuvant-after-primary-surgery"] });

const crossover = "The interval includes no effect. Crossover and treatment after progression could affect the survival comparison.";
const modelledRisk = "These projections depend on the assumed baseline risk and the same trials as the hazard ratio. Trials counted different events as failure. This estimate cannot establish how long people lived.";
const modelledSurvival = "This projection uses an assumed control survival and the same data as the hazard ratio. The interval allows a gain or a loss.";
const agentChoice = "The drug varied across trials. This comparison cannot establish which intraperitoneal drug works better.";
const systemicTherapy = "Systemic chemotherapy varied between studies. These subgroup estimates cannot establish an interaction.";
const amongDeaths = "The denominator includes only people who died. These proportions cannot estimate the risk of recurrence or death among all trial participants.";
const complications = "Trials reported different complications. The wide interval allows either a reduction or an increase in this risk.";
const taxaneDuration = "Adding the taxane also prolonged treatment. Follow-up beyond eight years was limited.";
const multipleSubgroups = "These subgroup analyses have limited power and many comparisons. A within-group result cannot establish a difference between groups.";
const doseChanges = "The higher-dose regimens often changed other drugs as well. Dose alone may not explain the difference.";
const variedRegimens = "The review pooled several drug combinations. Its estimate cannot predict the effect of one specific regimen.";
const incompleteAttribution = "Some trials did not report causes of death and lengths of follow-up differed. These counts cannot establish the risk for a particular regimen.";

// Addition of docetaxel or bisphosphonates to standard of care in men with localised or metastatic, hormone-sensitive prostate cancer: a systematic review and meta-analyses of aggregate data
m1("p60-doc-m1-os", "doc", "overall-survival",
  "In metastatic hormone-sensitive prostate cancer, the hazard ratio for death with added docetaxel was 0.77 (95% CI 0.68 to 0.87).",
  "Most men were starting long-term androgen deprivation for newly diagnosed metastatic disease. The pooled data could not isolate men who developed metastases after local treatment.");
m1("p60-doc-m1-ffs", "doc", "biochemical-or-clinical-failure",
  "In metastatic hormone-sensitive prostate cancer, the hazard ratio for treatment failure with added docetaxel was 0.64 (95% CI 0.58 to 0.7).",
  "Trials counted different events as failure. This estimate cannot establish how long people lived.");
m0("p60-doc-m0-os", "doc", "overall-survival",
  "In non-metastatic hormone-sensitive prostate cancer, the hazard ratio for death with added docetaxel was 0.87 (95% CI 0.69 to 1.09).",
  "Only about half of the eligible men contributed survival data. The interval allows benefit or harm.", ["imprecise", "immature"]);
m0("p60-doc-m0-ffs", "doc", "biochemical-or-clinical-failure",
  "In non-metastatic hormone-sensitive prostate cancer, the hazard ratio for treatment failure with added docetaxel was 0.7 (95% CI 0.61 to 0.81).",
  "Trials counted different events as failure. This estimate cannot establish how long people lived. The full text and abstract disagree on the total eligible population.");
m1("p60-bis-m1-os", "bis", "overall-survival",
  "In metastatic hormone-sensitive prostate cancer, the hazard ratio for death with added bisphosphonate was 0.88 (95% CI 0.79 to 0.98).",
  "The pooled result includes a favourable sodium clodronate trial. It cannot establish a survival benefit for zoledronic acid.");
m1("p60-zo-m1-os", "zo", "overall-survival",
  "In metastatic hormone-sensitive prostate cancer, the hazard ratio for death with added zoledronic acid was 0.94 (95% CI 0.83 to 1.07).",
  crossover, ["imprecise"]);
m1("p60-clod-m1-os", "clod", "overall-survival",
  "In metastatic hormone-sensitive prostate cancer, the hazard ratio for death with added sodium clodronate was 0.77 (95% CI 0.6 to 0.98).",
  "Only one metastatic trial tested sodium clodronate. This result cannot be extrapolated to other bisphosphonates.");
m0("p60-bis-m0-os", "bis", "overall-survival",
  "In non-metastatic hormone-sensitive prostate cancer, the hazard ratio for death with added bisphosphonate was 1.03 (95% CI 0.89 to 1.18).",
  "Only four trials supplied survival data. The interval allows benefit or harm.", ["imprecise"]);
m0("p60-zo-m0-os", "zo", "overall-survival",
  "In non-metastatic hormone-sensitive prostate cancer, the hazard ratio for death with added zoledronic acid was 0.98 (95% CI 0.82 to 1.16).",
  crossover, ["imprecise"]);
m1("p60-doc-m1-failure-risk", "doc", "biochemical-or-clinical-failure",
  "In metastatic disease, the authors estimated a four-year failure risk of 64% with docetaxel added to standard care, assuming 80% on standard care alone.",
  modelledRisk);
m0("p60-doc-m0-failure-risk", "doc", "biochemical-or-clinical-failure",
  "In non-metastatic disease, the authors estimated a four-year failure risk of 22% with docetaxel added to standard care, assuming 30% on standard care alone.",
  modelledRisk);
m1("p60-doc-m1-tox", "doc", "adverse-event",
  "The metastatic trials reported more severe toxic effects with docetaxel, most often neutropenia.",
  "The review gives the direction of the difference without a pooled toxicity rate.");
m1("p60-doc-m1-deaths", "docOnly", "adverse-event",
  "The metastatic trials attributed 16 deaths to docetaxel.",
  "This attribution count has no control group or exposed denominator and cannot estimate excess mortality.");
stages("p60-doc-stage", "doc", "biochemical-or-clinical-failure",
  "The authors considered the failure-free survival estimates with added docetaxel similar across metastatic and non-metastatic disease.",
  "This indirect comparison uses aggregate results and supplies no interaction test. Definitions of failure differed.");
m1("p60-doc-m1-absolute", "doc", "overall-survival",
  "In metastatic disease, the review estimated an increase of 9 percentage points in four-year survival with added docetaxel (95% CI 5 to 14 percentage points).",
  "This projection uses an assumed control survival and the same data as the hazard ratio. The estimate applies to men fit for chemotherapy.");
m0("p60-doc-m0-os-absolute", "doc", "overall-survival",
  "In non-metastatic disease, the review estimated an increase of 2 percentage points in four-year survival with added docetaxel (95% CI -2 to 7 percentage points).",
  modelledSurvival);
m1("p60-bis-m1-absolute", "bis", "overall-survival",
  "In metastatic disease, the review estimated an increase of 5 percentage points in four-year survival with added bisphosphonate (95% CI 1 to 8 percentage points).",
  "This projection uses an assumed control survival and the same data as the hazard ratio. The clodronate study influenced this pooled estimate.");
m1("p60-zo-m1-absolute", "zo", "overall-survival",
  "In metastatic disease, the review estimated an increase of 2 percentage points in four-year survival with added zoledronic acid (95% CI -3 to 7 percentage points).",
  modelledSurvival);
m0("p60-bis-m0-absolute", "bis", "overall-survival",
  "In non-metastatic disease, the review estimated a decrease of 1 percentage point in four-year survival with added bisphosphonate (95% CI -3 to 2 percentage points).",
  modelledSurvival);
m0("p60-zo-m0-absolute", "zo", "overall-survival",
  "In non-metastatic disease, the review estimated no change in four-year survival with added zoledronic acid (95% CI -3 to 3 percentage points).",
  modelledSurvival);

// Benefits of hyperthermic intraperitoneal chemotherapy for patients with serosal invasion in gastric cancer: a meta-analysis of the randomized controlled trials
hip("p60-hip-mortality", "hip", "overall-survival",
  "Pooling the ten trials, the risk ratio for death with heated intraperitoneal chemotherapy added to gastric surgery was 0.73 (95% CI 0.64 to 0.83).",
  "All trials came from China or Japan and follow-up differed. The review pooled risks of death at study follow-up, without a common survival landmark.");
hip("p60-hip-mmc-mortality", "mmc", "overall-survival",
  "In trials using mitomycin C, the risk ratio for death with heated intraperitoneal chemotherapy added to gastric surgery was 0.75 (95% CI 0.65 to 0.86).",
  agentChoice, ["subgroup"]);
hip("p60-hip-fu-mortality", "fu", "overall-survival",
  "In trials using fluorouracil, the risk ratio for death with heated intraperitoneal chemotherapy added to gastric surgery was 0.69 (95% CI 0.52 to 0.9).",
  agentChoice, ["subgroup"]);
hip("p60-hip-without-mortality", "hip", "overall-survival",
  "In trials without postoperative systemic chemotherapy, the risk ratio for death with heated intraperitoneal chemotherapy added to gastric surgery was 0.71 (95% CI 0.59 to 0.87).",
  systemicTherapy, ["subgroup"]);
hip("p60-hip-with-mortality", "hip", "overall-survival",
  "In trials with postoperative systemic chemotherapy in both arms, the risk ratio for death with heated intraperitoneal chemotherapy added to gastric surgery was 0.75 (95% CI 0.63 to 0.89).",
  systemicTherapy, ["subgroup"]);
hip("p60-hip-sensitivity-mortality", "hip", "overall-survival",
  "In the analysis excluding lower-quality trials, the risk ratio for death with heated intraperitoneal chemotherapy added to gastric surgery was 0.74 (95% CI 0.64 to 0.86).",
  "Removing trials with lower quality scores cannot address biases shared by the remaining studies.");
hip("p60-hip-systemic", "hip", "overall-survival",
  "The authors described similar survival results for heated intraperitoneal chemotherapy whether or not trials used postoperative systemic treatment.",
  systemicTherapy);
hip("p60-hip-recurrence", "hip", "local-recurrence",
  "In the trials reporting recurrence for everyone, the risk ratio for peritoneal recurrence with heated intraperitoneal chemotherapy was 0.45 (95% CI 0.28 to 0.72).",
  "Only two trials reported this outcome for all participants. The other four reported deaths from recurrence.");
hip("p60-hip-hamazoe-cause", "hip", "local-recurrence",
  "Among deaths in the Hamazoe trial, peritoneal recurrence accounted for 7 of 18 with heated intraperitoneal chemotherapy and 13 of 22 without it.",
  amongDeaths, ["subgroup"]);
hip("p60-hip-fujimura-cause", "hip", "local-recurrence",
  "Among deaths in the Fujimura trial, peritoneal recurrence accounted for 2 of 7 with heated intraperitoneal chemotherapy and 4 of 14 without it.",
  amongDeaths, ["subgroup"]);
hip("p60-hip-ikeguchi-cause", "hip", "local-recurrence",
  "Among deaths in the Ikeguchi trial, peritoneal recurrence accounted for 27 of 38 with heated intraperitoneal chemotherapy and 38 of 52 without it.",
  amongDeaths, ["subgroup"]);
hip("p60-hip-fujimoto-cause", "hip", "local-recurrence",
  "Among deaths in the Fujimoto trial, peritoneal recurrence accounted for 1 of 27 with heated intraperitoneal chemotherapy and 16 of 36 without it.",
  amongDeaths, ["subgroup"]);
hip("p60-hip-marrow", "hip", "adverse-event",
  "The risk ratio for bone marrow suppression with heated intraperitoneal chemotherapy versus surgery without it was 1.68 (95% CI 0.62 to 4.58).",
  complications);
hip("p60-hip-leak", "hip", "adverse-event",
  "The risk ratio for anastomotic leak with heated intraperitoneal chemotherapy versus surgery without it was 0.52 (95% CI 0.16 to 1.73).",
  complications);
hip("p60-hip-fistula", "hip", "adverse-event",
  "The risk ratio for bowel fistula with heated intraperitoneal chemotherapy versus surgery without it was 1.38 (95% CI 0.28 to 6.85).",
  complications);
hip("p60-hip-ileus", "hip", "adverse-event",
  "The risk ratio for adhesive ileus with heated intraperitoneal chemotherapy versus surgery without it was 0.79 (95% CI 0.17 to 4.12).",
  complications);
hip("p60-hip-liver", "hip", "adverse-event",
  "The risk ratio for liver dysfunction with heated intraperitoneal chemotherapy versus surgery without it was 1.47 (95% CI 0.52 to 4.12).",
  complications);

// Comparisons between different polychemotherapy regimens for early breast cancer: meta-analyses of long-term outcome among 100 000 women in 123 randomised trials
early("p60-poly-fixed", "fixed", "breast-cancer-mortality",
  "Adding a taxane to a fixed chemotherapy regimen gave a breast cancer mortality rate ratio of 0.86.",
  taxaneDuration);
early("p60-poly-fixed-risk", "fixed", "breast-cancer-mortality",
  "At eight years, breast cancer mortality was 21.1% with an added taxane and 23.9% with the fixed background regimen alone.",
  taxaneDuration);
early("p60-poly-double", "double", "breast-cancer-mortality",
  "When controls received roughly twice as much non-taxane chemotherapy, the breast cancer mortality rate ratio with a taxane was 0.94.",
  "The body and abstract give different p-values for this comparison. Neither supports a clear difference.");
early("p60-poly-well", "tax", "breast-cancer-mortality",
  "In well differentiated ER-positive tumours the breast cancer mortality rate ratio for taxane versus non-taxane regimens was 0.68.",
  multipleSubgroups, ["subgroup"]);
early("p60-poly-moderate", "tax", "breast-cancer-mortality",
  "In moderately differentiated ER-positive tumours the breast cancer mortality rate ratio for taxane versus non-taxane regimens was 0.77.",
  multipleSubgroups, ["subgroup"]);
early("p60-poly-higher-time-to-recurrence", "higher", "time-to-recurrence",
  "For higher cumulative anthracycline regimens versus CMF, the rate ratio for any recurrence was 0.89.",
  doseChanges);
early("p60-poly-higher-breast-cancer-mortality", "higher", "breast-cancer-mortality",
  "For higher cumulative anthracycline regimens versus CMF, the rate ratio for breast cancer mortality was 0.8.",
  doseChanges);
early("p60-poly-higher-overall-survival", "higher", "overall-survival",
  "For higher cumulative anthracycline regimens versus CMF, the rate ratio for death from any cause was 0.84.",
  doseChanges);
early("p60-poly-ac-distant-metastasis", "ac", "distant-metastasis",
  "For all anthracycline regimens pooled versus CMF, the rate ratio for distant recurrence was 0.88.",
  variedRegimens);
early("p60-poly-ac-time-to-recurrence", "ac", "time-to-recurrence",
  "For all anthracycline regimens pooled versus CMF, the rate ratio for any recurrence was 0.93.",
  variedRegimens);
early("p60-poly-ac-breast-cancer-mortality", "ac", "breast-cancer-mortality",
  "For all anthracycline regimens pooled versus CMF, the rate ratio for breast cancer mortality was 0.89.",
  variedRegimens);
early("p60-poly-ac-overall-survival", "ac", "overall-survival",
  "For all anthracycline regimens pooled versus CMF, the rate ratio for death from any cause was 0.91.",
  variedRegimens);
early("p60-poly-anth-adverse-event", "anth", "adverse-event",
  "For anthracycline regimens versus no chemotherapy, the rate ratio for mortality without recurrence was 1.2.",
  incompleteAttribution);
early("p60-poly-cmf-adverse-event", "cmf", "adverse-event",
  "For CMF versus no chemotherapy, the rate ratio for mortality without recurrence was 1.24.",
  incompleteAttribution);
early("p60-poly-cmf-overall-survival", "cmf", "overall-survival",
  "For CMF versus no chemotherapy, the rate ratio for death from any cause was 0.84.",
  "These trials used older chemotherapy regimens. The absolute benefit depends on baseline risk and other treatments.");
early("p60-poly-caf", "caf", "breast-cancer-mortality",
  "For CAF or CEF versus standard CMF the breast cancer mortality rate ratio was 0.78.",
  doseChanges);
early("p60-poly-trend", "ac", "breast-cancer-mortality",
  "The review reported a trend toward greater efficacy at higher cumulative anthracycline doses (p = 0.005).",
  doseChanges);
early("p60-poly-high-er", "ac", "breast-cancer-mortality",
  "Among women with very high oestrogen receptor levels, the breast cancer mortality rate ratio for anthracyclines versus CMF was 0.69.",
  multipleSubgroups, ["subgroup"]);
early("p60-poly-all-er", "any", "breast-cancer-mortality",
  "Pooling CMF and no-chemotherapy controls in the high-ER subgroup yielded a breast cancer mortality rate ratio of 0.77 for anthracycline regimens.",
  multipleSubgroups, ["subgroup"]);
early("p60-poly-poor", "cmf", "breast-cancer-mortality",
  "In ER-poor disease, the breast cancer mortality rate ratio for CMF versus no chemotherapy was 0.8.",
  multipleSubgroups, ["subgroup"]);
early("p60-poly-positive", "cmf", "breast-cancer-mortality",
  "In ER-positive disease, the breast cancer mortality rate ratio for CMF versus no chemotherapy was 0.74.",
  multipleSubgroups, ["subgroup"]);
early("p60-poly-older", "endo", "breast-cancer-mortality",
  "For women aged 55 to 69 with ER-positive disease, the breast cancer mortality rate ratio with added chemotherapy versus endocrine therapy alone was 0.78.",
  multipleSubgroups, ["subgroup"]);
early("p60-poly-young", "endo", "breast-cancer-mortality",
  "For younger women with ER-positive disease, the breast cancer mortality rate ratio with added chemotherapy versus endocrine therapy alone was 0.72.",
  multipleSubgroups, ["subgroup"]);
early("p60-poly-pre", "endo", "breast-cancer-mortality",
  "For younger premenopausal or perimenopausal women with ER-positive disease, the breast cancer mortality rate ratio with added chemotherapy versus endocrine therapy alone was 0.76.",
  multipleSubgroups, ["subgroup"]);
early("p60-poly-early", "tax", "adverse-event",
  "First-year deaths without recurrence before age 70 numbered 59 among 19477 with taxanes and 40 among 19386 controls.",
  incompleteAttribution, ["subgroup"]);
early("p60-poly-aml-tax", "tax", "adverse-event",
  "Deaths from acute myeloid leukaemia without recurrence numbered 11 with taxane plus background chemotherapy and 1 with same or more non-taxane chemotherapy.",
  incompleteAttribution);
early("p60-poly-aml-ac", "ac", "adverse-event",
  "Deaths from acute myeloid leukaemia without recurrence numbered 5 with anthracycline-based chemotherapy and 5 with CMF.",
  incompleteAttribution);
early("p60-poly-aml-anth", "anth", "adverse-event",
  "Deaths from acute myeloid leukaemia without recurrence numbered 8 with anthracycline-based chemotherapy and 0 with no chemotherapy.",
  incompleteAttribution);
early("p60-poly-aml-cmf", "cmf", "adverse-event",
  "Deaths from acute myeloid leukaemia without recurrence numbered 1 with standard or near-standard CMF and 3 with no chemotherapy.",
  incompleteAttribution);
early("p60-poly-cardiac", "any", "cardiac-event",
  "The cardiac mortality rate ratio for anthracycline regimens versus CMF or no chemotherapy was 1.56.",
  incompleteAttribution);
early("p60-poly-er-tax", "tax", "breast-cancer-mortality",
  "For taxane plus background chemotherapy versus same or more non-taxane chemotherapy, the authors found no clear variation in proportional benefit by oestrogen receptor status.",
  multipleSubgroups);
early("p60-poly-er-ac", "ac", "breast-cancer-mortality",
  "For anthracycline-based chemotherapy versus CMF, the authors found no clear variation in proportional benefit by oestrogen receptor status.",
  multipleSubgroups);
early("p60-poly-er-anth", "anth", "breast-cancer-mortality",
  "For anthracycline-based chemotherapy versus no chemotherapy, the authors found no clear variation in proportional benefit by oestrogen receptor status.",
  multipleSubgroups);
early("p60-poly-er-cmf", "cmf", "breast-cancer-mortality",
  "For standard or near-standard CMF versus no chemotherapy, the authors found no clear variation in proportional benefit by oestrogen receptor status.",
  multipleSubgroups);

const additions: Record<string, SliceAddition> = {
  "breast-survivorship": breast,
  "gastric-gej-treatment": gastric,
  "metastatic-prostate": metastatic,
  "prostate-localised": localised,
};

export function appendPool60(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
