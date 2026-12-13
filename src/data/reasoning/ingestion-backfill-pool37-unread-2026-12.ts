import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

const slice = (cohorts: SliceAddition["cohorts"]): SliceAddition => ({ cohorts, bindings: [], claims: [], defeaters: [] });

// The two brain tumour studies share a registry slice only. Neither studied adult glioblastoma.
const brain = slice([
  { id: "p37-lgg-itt", n: 497, description: "SIOP-LGG 2004, children without neurofibromatosis type 1 randomised to standard or intensified induction" },
  { id: "p37-lgg-scans", containedIn: "p37-lgg-itt", description: "Children with scans available for the scheduled response assessment" },
  { id: "p37-lgg-induction", containedIn: "p37-lgg-itt", description: "Children with detailed induction treatment records" },
  { id: "p37-bio-itt", trial: "biomede", n: 233, description: "BIOMEDE participants randomised across the biomarker-defined subtrials" },
  { id: "p37-bio-pair", trial: "biomede", containedIn: "p37-bio-itt", description: "Participants eligible for the randomised comparison of everolimus and dasatinib" },
  { id: "p37-bio-profile", trial: "biomede", containedIn: "p37-bio-pair", description: "Participants with biological evaluation for the exploratory comparison of everolimus and dasatinib" },
]);
const prevention = slice([
  { id: "p37-ibis-itt", trial: "ibis-i", n: 7154, description: "Eligible women in the long-term IBIS-I prevention analysis, excluding prior breast cancer" },
  { id: "p37-ibis-young", trial: "ibis-i", containedIn: "p37-ibis-itt", description: "Women aged 50 or younger at entry" },
  { id: "p37-ibis-older", trial: "ibis-i", containedIn: "p37-ibis-itt", description: "Women older than 50 at entry" },
  { id: "p37-ibis-no-hormones", trial: "ibis-i", containedIn: "p37-ibis-itt", description: "Never or former users of menopausal hormone therapy" },
  { id: "p37-ibis-hormones", trial: "ibis-i", containedIn: "p37-ibis-itt", description: "Women who used menopausal hormone therapy during the trial" },
]);
const lung = slice([
  { id: "p37-lung-itt", trial: "destiny-lung02", n: 152, description: "All patients randomised in DESTINY-Lung02 after prior platinum chemotherapy for HER2-mutant metastatic non-small-cell lung cancer" },
  { id: "p37-lung-treated", trial: "destiny-lung02", containedIn: "p37-lung-itt", description: "Patients who received at least one dose of trastuzumab deruxtecan" },
  { id: "p37-lung-prior", trial: "destiny-lung02", containedIn: "p37-lung-treated", description: "Treated patients with prior anti-PD-1 or anti-PD-L1 therapy" },
  { id: "p37-lung-naive", trial: "destiny-lung02", containedIn: "p37-lung-treated", description: "Treated patients without prior anti-PD-1 or anti-PD-L1 therapy" },
]);

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;
type Reading = "effect" | "subset" | "rate" | "safety" | "pooled";
type Note = "immature" | "analysis" | "subgroup" | "imprecise";

function report(slice: SliceAddition, prefix: string, situation: Situation, contrast: Contrast) {
  return (key: string, endpoint: Endpoint, reading: Reading, statement: string, limit: string, notes: Note[] = []) => {
    const result = `p37-${prefix}-${key}`;
    const { comparatorKind, ...treatment } = contrast;
    const uncontrolled = reading === "pooled";
    const applicability = Object.fromEntries(notes.map(note => [note, note === "imprecise"
      ? "The confidence interval includes no difference and allows benefit or harm." : limit]));
    slice.bindings.push({ result, population: situation, endpoint, comparatorKind, ...treatment });
    slice.claims.push({
      id: result, statement, situation, outcome: { endpoint }, ...treatment,
      kind: reading === "safety" || uncontrolled ? "safety" : reading === "rate" ? "rate" : "effect",
      evidence: [{ result, direction: "supports", applicability,
        inference: uncontrolled ? "single-arm" : reading === "subset" ? "randomized-subgroup"
          : reading === "effect" ? "randomized-comparison" : "rate-description" }],
    });
    slice.defeaters.push({
      id: result + (uncontrolled ? "-no-control" : "-limit"), target: { claim: result }, basis: { result },
      kind: "undercutting", status: uncontrolled ? "open" : "residual", statement: limit,
    });
    if (["progression-free-survival", "objective-response", "complete-response"].includes(endpoint)) {
      slice.defeaters.push({
        id: result + "-surrogate", target: { claim: result }, basis: { result }, kind: "undermining", status: "open",
        statement: "This outcome alone cannot establish whether treatment prolongs life.",
      });
    }
  };
}

const lgg = report(brain, "lgg", { cancer: "paediatric-low-grade-glioma" }, {
  intervention: ["vincristine", "carboplatin", "etoposide"], comparator: ["vincristine", "carboplatin"], comparatorKind: "active",
  regimen: "Adding etoposide to vincristine and carboplatin during induction in children without neurofibromatosis type 1",
});
const radiation = { kind: "radiotherapy" as const, id: "focal-radiotherapy" };
const dipg = { cancer: "dipg-dmg" };
const pair = report(brain, "bio", dipg, {
  intervention: ["everolimus", radiation], comparator: ["dasatinib", radiation], comparatorKind: "active",
  regimen: "Everolimus versus dasatinib alongside radiotherapy for diffuse intrinsic pontine glioma",
});
// A three-arm summary is not the protocol's biomarker-stratified pairwise comparison.
const strategy = { kind: "strategy" as const, id: "biomarker-directed-drug-allocation" };
const bio = report(brain, "bio", dipg, {
  intervention: [strategy, radiation], comparator: [], comparatorKind: "none",
  regimen: "Erlotinib, dasatinib or everolimus alongside radiotherapy, with eligibility determined by tumour markers",
});
const ibis = report(prevention, "ibis", { cancer: "breast-cancer" }, {
  intervention: ["tamoxifen"], comparator: [], comparatorKind: "placebo",
  regimen: "Tamoxifen versus placebo for primary prevention in women at increased risk of breast cancer",
});
const dose = report(lung, "lung", { cancer: "nsclc", driverAlteration: ["her2-mutant"] }, {
  intervention: ["trastuzumab-deruxtecan"], comparator: ["trastuzumab-deruxtecan"], comparatorKind: "active",
  regimen: "Trastuzumab deruxtecan at 5.4 versus 6.4 mg/kg after platinum chemotherapy for metastatic disease",
  assay: "Certified local tumour testing for activating HER2 mutations, with retrospective central confirmation using the Oncomine Dx Target Test",
});

lgg("interim", "progression-free-survival", "effect",
  "The interim test found no clear progression-free survival advantage from adding etoposide.",
  "Accrual stopped for futility. The interim test cannot establish equivalence between the regimens.", ["immature"]);
lgg("pfs", "progression-free-survival", "effect",
  "Five-year progression-free survival was 46.1% with standard induction and 45.3% with added etoposide.",
  "The trial stopped accrual for futility and only some scans underwent central review.");
lgg("os", "overall-survival", "effect",
  "Five-year overall survival was 89.2% with standard induction and 88.8% with added etoposide.",
  "The trial tested progression-free survival. Later salvage treatment was incompletely recorded.");
const lggResponseLimit = "Imaging excluded children who stopped early for progression or death and children without a scan. This can make disease control look better.";
lgg("response", "objective-response", "rate",
  "At the scheduled scan, tumour volume fell in 46% with standard induction and 41% with added etoposide.",
  lggResponseLimit);
lgg("cr", "complete-response", "rate",
  "Three children in each group had a complete response on imaging.",
  lggResponseLimit);
lgg("pd", "clinical-progression", "rate",
  "Scans showed progression in 15 children on standard induction and 18 on intensified induction.",
  lggResponseLimit);
lgg("allergy", "adverse-event", "safety",
  "Carboplatin hypersensitivity affected 31 of 242 children on standard induction and 17 of 236 with added etoposide.",
  "The difference was unexpected. Treatment substitutions after allergy complicate interpretation of subsequent outcomes.");
lgg("blood", "adverse-event", "safety",
  "Haematological toxicity reached grade 4 in 159 children on standard induction and 188 with added etoposide.",
  "The table groups blood toxicities together and does not measure how long low blood counts lasted.");
lgg("infection", "adverse-event", "safety",
  "Infection reached grade 3 in 44 children on standard induction and 73 with added etoposide.",
  "The table records each child’s worst grade. More severe infections appear in a separate column.");
lgg("infection-severe", "adverse-event", "safety",
  "Infection reached grade 4 in 2 children on standard induction and 1 with added etoposide.",
  "Few children had infection of this severity, so the difference between arms is uncertain.");
lgg("nausea", "adverse-event", "safety",
  "Nausea or vomiting reached grade 3 in 23 children on standard induction and 36 with added etoposide.",
  "The combined category cannot distinguish nausea from vomiting or capture symptom duration.");
lgg("constitutional", "adverse-event", "safety",
  "Constitutional symptoms reached grade 3 in 18 children on standard induction and 27 with added etoposide.",
  "Systemic symptoms may reflect the tumour or the underlying illness as well as chemotherapy.");
lgg("gut", "adverse-event", "safety",
  "Gastrointestinal toxicity reached grade 3 in 7 children on standard induction and 12 with added etoposide.",
  "This category groups different digestive problems and only counts the worst grade during induction.");
lgg("liver", "adverse-event", "safety",
  "Hepatic toxicity reached grade 3 in 12 children on standard induction and 10 with added etoposide.",
  "The table reports the worst grade during induction without showing whether liver abnormalities persisted.");
const lggMotorLimit = "Neurological impairment can reflect the tumour and the child’s general condition as well as vincristine exposure.";
lgg("motor", "adverse-event", "safety",
  "Motor impairment of grade 3 or 4 affected 18 children on standard induction and 17 with added etoposide.",
  lggMotorLimit);
lgg("sensory", "adverse-event", "safety",
  "Sensory impairment of grade 3 or 4 affected 13 children on standard induction and 14 with added etoposide.",
  lggMotorLimit);
lgg("radiation", "treatment-received", "rate",
  "During follow-up, 33 children on standard induction and 26 on intensified induction received radiation for progression.",
  "Salvage practice changed during the trial and other salvage treatments were incompletely documented.");

pair("os-pair", "overall-survival", "effect",
  "Median overall survival was 11.3 months with everolimus and 9.4 months with dasatinib.",
  "Randomisation stopped for futility. The numerical difference does not establish superiority.");
bio("os-biopsy", "overall-survival", "rate",
  "From biopsy, median survival was 9.7 months with erlotinib, 9.9 with dasatinib and 11.9 with everolimus.",
  "Which drugs a patient could receive depended on tumour markers. The pooled arms differ in their biomarker mix.");
bio("os-diagnosis", "overall-survival", "rate",
  "From radiological diagnosis, median survival was 10.3 months with erlotinib, 10.5 with dasatinib and 12.1 with everolimus.",
  "This clock includes time before randomisation. It cannot be compared directly with survival from biopsy or treatment allocation.");
bio("pfs", "progression-free-survival", "rate",
  "The trial found no clear difference in progression-free survival across the three treatment arms.",
  "The study stopped for futility on survival. Similar progression curves cannot establish equivalent activity.");
bio("repeat-rt", "treatment-received", "rate",
  "Repeat radiotherapy was reported in 22% with erlotinib, 22% with dasatinib and 30% with everolimus.",
  "Clinicians selected salvage treatment after progression. The trial did not randomise patients to repeat radiotherapy.");
const bioEyeLimit = "The groups differed in size and biomarker eligibility. The report gives a comparison across arms without a pairwise estimate of excess risk.";
bio("eye", "adverse-event", "safety",
  "Eye adverse events of any grade were more frequent with erlotinib.",
  bioEyeLimit);
bio("skin", "adverse-event", "safety",
  "Skin adverse events of any grade were more frequent with erlotinib.",
  bioEyeLimit);
bio("infection", "adverse-event", "safety",
  "Infectious adverse events of any grade were more frequent with erlotinib.",
  bioEyeLimit);
bio("metabolic", "adverse-event", "safety",
  "Metabolic adverse events of any grade were more frequent with everolimus.",
  bioEyeLimit);
bio("stop", "treatment-discontinuation", "safety",
  "Toxicity led to stopping treatment in 20% with erlotinib, 14% with dasatinib and 3% with everolimus.",
  "The pooled groups had different eligibility criteria and stopping treatment depends on clinical judgement.");
bio("severe", "adverse-event", "pooled",
  "Across the treatment groups, 78% experienced grade 3 or 4 adverse events.",
  "There was no control group without targeted therapy. The combined rate cannot identify the risk attributable to any individual drug or separate disease effects from treatment effects.");
pair("selected", "overall-survival", "subset",
  "In the exploratory biomarker subgroup, median survival was 14 months with everolimus and 9 months with dasatinib.",
  "This subgroup combines several tumour features and the trial did not validate them as a treatment selection rule.", ["subgroup", "analysis"]);
const bioPfsInteractionLimit = "The trial examined multiple markers in a molecularly evaluable subset using a liberal exploratory threshold. The separate expression signature interaction (P = 0.1085) did not meet that threshold. The text does not identify its survival endpoint.";
pair("pfs-interaction", "progression-free-survival", "effect",
  "Progression-free survival showed an exploratory interaction between treatment and PI3K pathway mutation status.",
  bioPfsInteractionLimit, ["analysis"]);
pair("os-interaction", "overall-survival", "effect",
  "Overall survival showed an exploratory interaction between treatment and PI3K pathway mutation status.",
  bioPfsInteractionLimit, ["analysis"]);

const ibisIncidenceLimit = "Participants had an elevated underlying risk, usually because of family history. The absolute reduction may be smaller for women at average risk.";
ibis("incidence", "breast-cancer-detection", "effect",
  "Tamoxifen reduced the incidence of breast cancer in women at increased risk.",
  ibisIncidenceLimit);
ibis("absolute", "breast-cancer-detection", "rate",
  "Breast cancer was diagnosed in 251 of 3579 women assigned tamoxifen and 350 of 3575 assigned placebo.",
  "The crude proportions include different lengths of follow-up. They do not give a fixed-time risk.");
ibis("risk", "breast-cancer-detection", "effect",
  "Estimated breast cancer risk over 20 years was 7.8% with tamoxifen and 12.3% with placebo.",
  ibisIncidenceLimit);
ibis("nnt", "breast-cancer-detection", "effect",
  "The authors estimated that treating 22 women with tamoxifen for five years would prevent one breast cancer over 20 years.",
  ibisIncidenceLimit);
const ibisYoungLimit = "The age interaction did not show clear variation in the preventive effect. These estimates come from the same trial.";
ibis("young", "breast-cancer-detection", "subset",
  "In the younger age group, the hazard ratio for breast cancer with tamoxifen versus placebo was 0.62.",
  ibisYoungLimit, ["subgroup"]);
ibis("older", "breast-cancer-detection", "subset",
  "In the older age group, the hazard ratio for breast cancer with tamoxifen versus placebo was 0.78.",
  ibisYoungLimit, ["subgroup"]);
const ibisNoHormonesLimit = "The trial did not assign menopausal hormone therapy. These groups were defined after randomisation and may differ in other ways.";
ibis("no-hormones", "breast-cancer-detection", "rate",
  "Breast cancer was less frequent with tamoxifen among women who did not use menopausal hormone therapy during the study.",
  ibisNoHormonesLimit, ["subgroup"]);
ibis("hormones", "breast-cancer-detection", "rate",
  "Among women using menopausal hormone therapy during the study, the breast cancer estimate was uncertain.",
  ibisNoHormonesLimit, ["subgroup", "imprecise"]);
ibis("dcis", "breast-cancer-detection", "effect",
  "The estimate favoured tamoxifen for ductal carcinoma in situ.",
  "The upper confidence limit reaches the null at the reported precision and the difference was concentrated in earlier follow-up.");
ibis("invasive", "breast-cancer-detection", "effect",
  "Fewer women developed invasive breast cancer with tamoxifen than with placebo.",
  "Fewer invasive diagnoses do not establish a reduction in breast cancer deaths.");
const ibisPositiveLimit = "Receptor status describes cancers that developed during follow-up. Women were not selected by receptor status at entry.";
ibis("positive", "breast-cancer-detection", "effect",
  "Tamoxifen reduced diagnoses of invasive oestrogen receptor-positive breast cancer.",
  ibisPositiveLimit);
ibis("negative", "breast-cancer-detection", "effect",
  "The trial did not show a clear reduction in invasive oestrogen receptor-negative breast cancer.",
  ibisPositiveLimit, ["imprecise"]);
ibis("interaction-age", "breast-cancer-detection", "effect",
  "The trial found no clear difference in the effect of tamoxifen by age.",
  ibisYoungLimit);
ibis("interaction-mht", "breast-cancer-detection", "effect",
  "The reduction in breast cancer diagnoses was smaller among women who used menopausal hormone therapy during treatment.",
  ibisNoHormonesLimit);
ibis("interaction-er", "breast-cancer-detection", "effect",
  "The effect on invasive breast cancer incidence differed by the receptor status of the cancers diagnosed.",
  ibisPositiveLimit);
const ibisInteractionGradeLimit = "Tumour features were observed only after cancer developed. Several characteristics were tested and comparisons between categories have limited power.";
ibis("interaction-grade", "breast-cancer-detection", "effect",
  "The trial found no clear variation in prevention by tumour grade.",
  ibisInteractionGradeLimit);
ibis("interaction-nodes", "breast-cancer-detection", "effect",
  "Nodal status of the cancers diagnosed did not clearly distinguish the preventive effects.",
  ibisInteractionGradeLimit);
ibis("interaction-size", "breast-cancer-detection", "effect",
  "The preventive effect did not clearly differ by tumour size at diagnosis.",
  ibisInteractionGradeLimit);
ibis("interaction-mht-positive", "breast-cancer-detection", "effect",
  "For invasive oestrogen receptor-positive cancer, the preventive effect was smaller among women who used menopausal hormone therapy.",
  ibisNoHormonesLimit);
ibis("endometrial", "adverse-event", "safety",
  "Endometrial cancer occurred more often with tamoxifen during active treatment.",
  "Few cases occurred during treatment. The analysis did not adjust for prior hysterectomy.");
ibis("thrombosis", "adverse-event", "safety",
  "Deep vein thrombosis was more common with tamoxifen than with placebo.",
  "Women with prior deep vein thrombosis or pulmonary embolism were excluded, and the excess was concentrated in earlier follow-up.");
ibis("cardiac", "cardiac-event", "safety",
  "The trial found no clear difference in major cardiovascular events.",
  "Few major cardiovascular events occurred, and ascertainment of nonfatal events relied in part on questionnaires.", ["imprecise"]);
const ibisDeathLimit = "The prevention trial had limited power to assess deaths. The interval includes both benefit and harm.";
ibis("death", "overall-survival", "effect",
  "The trial did not establish a difference in all-cause mortality.",
  ibisDeathLimit, ["imprecise"]);
ibis("bc-death", "breast-cancer-mortality", "effect",
  "The reduction in diagnoses did not translate into a demonstrated reduction in breast cancer deaths.",
  ibisDeathLimit, ["imprecise"]);

const lungOrrLimit = "The trial assigned two doses of the same drug and lacked power to compare them. Response cannot establish a survival benefit.";
dose("orr", "objective-response", "rate",
  "Central review confirmed objective responses in 49% at the lower dose and 56% at the higher dose.",
  lungOrrLimit);
dose("cr", "complete-response", "rate",
  "Complete responses were uncommon at both doses of trastuzumab deruxtecan.",
  lungOrrLimit);
const lungPfsLimit = "Follow-up was short and many patients had no event by the cutoff. The survival estimates can change with longer observation.";
dose("pfs", "progression-free-survival", "rate",
  "Median progression-free survival was 9.9 months at the lower dose and 15.4 months at the higher dose.",
  lungPfsLimit, ["immature"]);
dose("os", "overall-survival", "rate",
  "Median overall survival was 19.5 months at the lower dose and could not yet be estimated at the higher dose.",
  lungPfsLimit, ["immature"]);
dose("pfs-year", "progression-free-survival", "rate",
  "At 12 months, estimated progression-free survival was 45% at the lower dose and 53% at the higher dose.",
  lungPfsLimit);
dose("os-year", "overall-survival", "rate",
  "At 12 months, estimated survival was 67% at the lower dose and 73% at the higher dose.",
  lungPfsLimit);
const lungNauseaLimit = "These events arose during treatment regardless of attribution. Treatment duration differed between doses and the smaller group gives less precise estimates.";
dose("nausea", "adverse-event", "safety",
  "Nausea of any grade occurred in 67.3% at the lower dose and 82% at the higher dose.",
  lungNauseaLimit);
dose("neutropenia", "adverse-event", "safety",
  "Neutropenia of any grade occurred in 42.6% at the lower dose and 56% at the higher dose.",
  lungNauseaLimit);
dose("fatigue", "adverse-event", "safety",
  "Fatigue of any grade occurred in 44.6% at the lower dose and 50% at the higher dose.",
  lungNauseaLimit);
dose("appetite", "adverse-event", "safety",
  "Decreased appetite of any grade occurred in 39.6% at the lower dose and 50% at the higher dose.",
  lungNauseaLimit);
dose("severe-neutropenia", "adverse-event", "safety",
  "Neutropenia of grade 3 or higher occurred in 18.8% at the lower dose and 36% at the higher dose.",
  lungNauseaLimit);
dose("severe-anaemia", "adverse-event", "safety",
  "Anaemia of grade 3 or higher occurred in 10.9% at the lower dose and 16% at the higher dose.",
  lungNauseaLimit);
const lungSevereLimit = "Investigators judged drug relatedness. Decisions about changing the dose also depend on severity, recovery and clinical judgement.";
dose("severe", "adverse-event", "safety",
  "Drug-related adverse events of grade 3 or higher affected 38.6% at the lower dose and 58% at the higher dose.",
  lungSevereLimit);
dose("stop", "treatment-discontinuation", "safety",
  "Discontinuation due to drug-related events occurred in 13.9% at the lower dose and 20% at the higher dose.",
  lungSevereLimit);
dose("reduce", "adverse-event", "safety",
  "Dose reduction due to drug-related events occurred in 16.8% at the lower dose and 32% at the higher dose.",
  lungSevereLimit);
dose("interrupt", "adverse-event", "safety",
  "Treatment interruption due to drug-related events occurred in 26.7% at the lower dose and 48% at the higher dose.",
  lungSevereLimit);
dose("ild", "adverse-event", "safety",
  "Adjudicated drug-related interstitial lung disease affected 12.9% at the lower dose and 28% at the higher dose.",
  "Both groups included a fatal case. These all-grade rates do not measure the risk of fatal disease separately.");
const lungIldPriorLimit = "Prior checkpoint therapy was not randomly assigned. Small subgroups and possible confounding preclude attributing the difference to prior therapy.";
dose("ild-prior", "adverse-event", "safety",
  "With prior checkpoint inhibition, lung toxicity affected 11 of 74 patients at the lower dose and 11 of 39 at the higher dose.",
  lungIldPriorLimit, ["subgroup"]);
dose("ild-naive", "adverse-event", "safety",
  "Without prior checkpoint inhibition, lung toxicity affected 2 of 27 patients at the lower dose and 3 of 11 at the higher dose.",
  lungIldPriorLimit, ["subgroup"]);

const additions: Record<string, SliceAddition> = {
  "glioblastoma-mgmt": brain,
  "breast-survivorship": prevention,
  "metastatic-nsclc": lung,
};

export function registerPool37([name, slice]: readonly [string, SliceAddition]) {
  const extra = additions[name];
  if (!extra) return;
  slice.cohorts.push(...extra.cohorts);
  slice.bindings.push(...extra.bindings);
  slice.claims.push(...extra.claims);
  slice.defeaters.push(...extra.defeaters);
}
