import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { limitationBasis, type Limitation } from "./ingestion-limitations";
import { advanced, arms as lung } from "./metastatic-nsclc/bindings";
import { ALK } from "./metastatic-nsclc/situations";
import { arms as consolidation } from "./nsclc-stage3/bindings";
import { after } from "./nsclc-stage3/situations";
import { response, solo } from "./ovarian-maintenance/situations";
import { arms as smallCell } from "./sclc-treatment/bindings";
import { first } from "./sclc-treatment/situations";

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;
type Line = NonNullable<ClaimInput["evidence"]>[number];
const ae = "adverse-event", stop = "treatment-discontinuation", os = "overall-survival", pfs = "progression-free-survival";
const imprecise = "The confidence interval includes both benefit and harm.";
const empty = (): SliceAddition => ({ claims: [], bindings: [], cohorts: [], defeaters: [] });
const endometrial = empty(), nsclc = empty(), stageIII = empty(), ovarian = empty(), sclc = empty();

function comparison(slice: SliceAddition, situation: Situation, arms: Arms,
  population: ResultBindingInput["population"] = situation) {
  return (key: string, endpoint: Endpoint, statement: string, limit: Limitation,
    inference: Line["inference"] = "rate-description", applicability: Line["applicability"] = {}) => {
    const result = "ft25-" + key;
    const id = result + "-claim";
    const safety = endpoint === ae || endpoint === stop;
    slice.bindings.push({ result, population, endpoint, ...arms });
    slice.claims.push({
      id, statement, situation, kind: safety ? "safety" : "effect",
      intervention: arms.intervention, comparator: arms.comparator, regimen: arms.regimen, assay: arms.assay,
      outcome: safety ? { endpoint } : { endpoint, timeOrigin: "randomization" },
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    slice.defeaters.push({
      id: result + "-limit", target: { claim: id }, ...limitationBasis(result, limit),
      kind: "undercutting", status: "residual",
    });
  };
}

// PORTEC-3 used failure-free survival for relapse or death related to cancer or treatment.
// Keep its definition on the result within the graph's event-free survival family.
const ffs = "event-free-survival";
const pelvic = { kind: "radiotherapy", id: "pelvic-radiotherapy" } as const;
const portecArms: Arms = {
  intervention: [pelvic, "cisplatin", "carboplatin", "paclitaxel"], comparator: [pelvic], comparatorKind: "active",
  regimen: "concurrent-cisplatin-then-carboplatin-paclitaxel",
};
const adjuvant: Situation = { cancer: "endometrial", phase: ["adjuvant-after-primary-surgery"], clinicalStage: ["I", "II", "III"] };
const portec = comparison(endometrial, adjuvant, portecArms);
endometrial.cohorts.push(
  { id: "ft25-portec-eligible", trial: "portec-3", n: 660, description: "PORTEC-3 analysed 330 per arm after excluding 13 immediate withdrawals and 13 ineligible women from the 686 randomised." },
  { id: "ft25-portec-early", trial: "portec-3", containedIn: "ft25-portec-eligible", description: "High-risk FIGO stage I or II at entry." },
  { id: "ft25-portec-iii", trial: "portec-3", containedIn: "ft25-portec-eligible", description: "FIGO stage III at entry." },
  { id: "ft25-portec-followup", trial: "portec-3", containedIn: "ft25-portec-eligible", description: "Women assessed for persistent sensory neuropathy three years after randomisation." },
);
portec("portec-os", os,
  "At the first PORTEC-3 final analysis in high-risk endometrial cancer, adding chemotherapy to pelvic radiotherapy did not establish an overall survival advantage (adjusted hazard ratio 0.76).",
  "Fewer patients died than expected, so the investigators based the timing of this analysis on elapsed time instead of the planned number of deaths.",
  "randomized-comparison", { imprecise });
portec("portec-ffs", ffs,
  "In PORTEC-3, adding chemotherapy to radiotherapy improved failure-free survival in the adjusted analysis (hazard ratio 0.71).",
  "This counted relapse and deaths related to endometrial cancer or treatment. Death from another illness was a competing risk.",
  "randomized-comparison");
portec("portec-age", ffs,
  "In PORTEC-3, the effect of adding chemotherapy on failure-free survival varied by age group in an adjusted interaction test (P = 0.012).",
  "The investigators tested several possible modifiers. This finding alone cannot select treatment by age or establish an overall survival advantage.",
  "randomized-subgroup");
const stageLimit = "These are comparisons within stages. The reported age interaction does not test whether benefit differs by stage.";
const stageNotes = { subgroup: "The report does not establish prespecification of this stage-specific estimate." };
comparison(endometrial, { ...adjuvant, clinicalStage: ["I", "II"] }, portecArms)("portec-ffs-early", ffs,
  "For high-risk stage I or II disease in PORTEC-3, the failure-free survival hazard ratio with added chemotherapy was 0.85, with no clear difference.",
  stageLimit, "randomized-subgroup", { ...stageNotes, imprecise });
comparison(endometrial, { ...adjuvant, clinicalStage: ["III"] }, portecArms)("portec-ffs-iii", ffs,
  "For stage III disease in PORTEC-3, the failure-free survival hazard ratio with added chemotherapy was 0.66.",
  stageLimit, "randomized-subgroup", stageNotes);
portec("portec-severe", ae,
  "During PORTEC-3 treatment, 60% assigned to chemoradiotherapy and 12% assigned to radiotherapy alone had grade 3 or worse adverse events.",
  "Investigators recorded events regardless of their cause. These rates describe the treatment period.");
portec("portec-grade4", ae,
  "During PORTEC-3 treatment, 50 women assigned to chemoradiotherapy and none assigned to radiotherapy alone had a grade 4 adverse event.",
  "These women also contribute to the count of grade 3 or worse events.");
portec("portec-neuropathy", ae,
  "Three years after randomisation in PORTEC-3, grade 2 or worse sensory neuropathy persisted in 8% after chemoradiotherapy and 1% after radiotherapy alone.",
  "Only women assessed at that visit contribute to these percentages.");

// COMPEL randomised patients at progression outside the central nervous system on first-line osimertinib.
nsclc.cohorts.push(
  { id: "ft25-compel-itt", trial: "nct04765059", n: 98, description: "COMPEL randomised 49 per arm after non-CNS progression following response or stable disease for at least six months on first-line osimertinib." },
  { id: "ft25-compel-treated", trial: "nct04765059", n: 96, containedIn: "ft25-compel-itt", description: "COMPEL safety set by treatment received, 48 per arm." },
  { id: "ft25-compel-no-cns", trial: "nct04765059", n: 75, containedIn: "ft25-compel-itt", description: "No CNS metastases at baseline, 38 and 37 patients respectively." },
  { id: "ft25-crown-treated", trial: "crown", n: 291, containedIn: "crown-itt", overlapsWith: ["crown-lorlatinib-safety"], description: "CROWN safety population, 149 treated with lorlatinib and 142 with crizotinib. Five assigned to crizotinib never started it." },
);
const backbone = [{ kind: "strategy", id: "cisplatin-or-carboplatin" } as const, "pemetrexed"];
const compel = comparison(nsclc, {
  cancer: "nsclc", phase: ["metastatic-later-line"], driverAlteration: ["egfr-sensitizing"], performanceStatus: ["0-1"],
}, {
  intervention: ["osimertinib", ...backbone], comparator: backbone, comparatorKind: "placebo",
  regimen: "continue-osimertinib-after-non-cns-progression-with-platinum-pemetrexed",
});
const descriptive = "Recruitment fell short of the original plan. The investigators reported descriptive estimates without a formal hypothesis test.";
compel("compel-pfs", pfs,
  "After progression outside the central nervous system on osimertinib, median progression-free survival in COMPEL was 8.4 months with continued osimertinib plus chemotherapy and 4.4 months with placebo plus chemotherapy.",
  descriptive, "randomized-comparison");
compel("compel-os", os,
  "In COMPEL, the overall survival hazard ratio for continuing osimertinib versus placebo alongside chemotherapy was 0.71 (95% CI 0.42 to 1.23), leaving a survival benefit uncertain.",
  descriptive + " Survival data were 55% mature.", "randomized-comparison", { imprecise });
compel("compel-cns", pfs,
  "Among COMPEL participants without central nervous system metastases at baseline, the hazard ratio for central nervous system progression or death was 0.56 with continued osimertinib plus chemotherapy versus placebo plus chemotherapy.",
  "The interval included no difference. Too few events occurred among people with baseline metastases for the authors to estimate a hazard ratio there.",
  "randomized-subgroup", { imprecise, subgroup: "The secondary endpoint was assessed separately by baseline CNS status." });
const compelWindow = "COMPEL counted new or worsening events from first dose through 28 days after the last dose, stopping before new anticancer treatment.";
compel("compel-severe", ae,
  "In COMPEL, grade 3 or worse adverse events affected 63% with osimertinib plus chemotherapy and 46% with placebo plus chemotherapy.", compelWindow);
compel("compel-anaemia", ae,
  "In COMPEL, grade 3 or worse anaemia affected 13% in each chemotherapy group, with or without continued osimertinib.", compelWindow);
compel("compel-neutropenia", ae,
  "In COMPEL, grade 3 or worse neutropenia affected 15% with osimertinib plus chemotherapy and 4% with placebo plus chemotherapy.", compelWindow);
compel("compel-serious", ae,
  "In COMPEL, serious adverse events affected 38% with osimertinib plus chemotherapy and 31% with placebo plus chemotherapy.",
  "Both groups received chemotherapy. Serious events include events unrelated to treatment.");
compel("compel-fatal", ae,
  "COMPEL recorded one fatal adverse event in each treatment arm.",
  "Investigators attributed neither the pulmonary embolism nor the COVID-19 pneumonia to study treatment.");
compel("compel-stop", stop,
  "In COMPEL, adverse events led 13% to stop osimertinib and 2% to stop placebo.",
  "The authors counted stopping platinum or pemetrexed separately. Stopping one component could leave others in place.");

const crown = comparison(nsclc, advanced(ALK), { ...lung.crown, comparatorKind: "active" });
const exposure = {
  statement: "Median exposure was 57 months on lorlatinib and 9.6 months on crizotinib. These percentages do not adjust for time on treatment.",
  basis: { quote: { label: "CROWN, Safety", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11458101/",
    text: "The median duration of treatment was 57.0 months (IQR, 13.9-63.3) with lorlatinib and 9.6 months (IQR, 4.7-17.1) with crizotinib.", checkedOn: "2026-12-12" } },
};
const postHoc = { analysis: "The five-year CROWN analysis was post hoc." };
crown("crown-severe", ae,
  "In the five-year CROWN report, 77% on lorlatinib and 57% on crizotinib had grade 3 or 4 adverse events of any cause.",
  exposure, "rate-description", postHoc);
crown("crown-related-severe", ae,
  "In CROWN, treatment-related grade 3 or 4 adverse events affected 66% on lorlatinib and 39% on crizotinib.",
  exposure, "rate-description", postHoc);
crown("crown-fatal", ae,
  "CROWN recorded fatal adverse events in 14 people on lorlatinib and 7 on crizotinib.",
  { ...exposure, statement: "These counts include deaths unrelated to the drugs. " + exposure.statement }, "rate-description", postHoc);
crown("crown-related-fatal", ae,
  "CROWN investigators classified two fatal events on lorlatinib and none on crizotinib as treatment-related.",
  "These deaths are included in the totals for fatal events of any cause.", "rate-description", postHoc);
crown("crown-serious", ae,
  "In CROWN, 44% on lorlatinib and 32% on crizotinib had a serious adverse event.",
  exposure, "rate-description", postHoc);
crown("crown-stop", stop,
  "In CROWN, adverse events of any cause led 11% of each group to stop lorlatinib or crizotinib permanently.",
  "Temporary interruptions and dose reductions were recorded separately.", "rate-description", postHoc);
crown("crown-related-stop", stop,
  "In CROWN, treatment-related adverse events led 5% to stop lorlatinib and 6% to stop crizotinib permanently.",
  "These participants also contribute to the broader counts of permanent discontinuation for any adverse event.", "rate-description", postHoc);

// PACIFIC-5 safety included treated patients outside the modified efficacy population.
const five = comparison(stageIII, after, { ...consolidation.five, comparatorKind: "placebo" });
const windowFive = {
  statement: "The safety analysis included everyone who started treatment and counted events from screening through 90 days after the last dose.",
  basis: { quote: { label: "PACIFIC-5, Methods", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12696894/",
    text: "AEs were collected from screening until 90 days after the last dose of study drug", checkedOn: "2026-12-12" } },
};
five("five-stop", stop,
  "In the PACIFIC-5 safety population, adverse events led 14.4% to stop durvalumab and 8.2% to stop placebo.",
  "The modified efficacy population excludes some treated patients and gives different discontinuation percentages.");
five("five-serious", ae,
  "PACIFIC-5 recorded serious adverse events in 38.4% on durvalumab and 33.6% on placebo.", windowFive);
five("five-related-severe", ae,
  "In PACIFIC-5, treatment-related adverse events reached a maximum grade of 3 or 4 in 8.5% on durvalumab and 3.7% on placebo.",
  "The study counted missing investigator assessments of causality as related.");
five("five-immune", ae,
  "In PACIFIC-5, immune-mediated adverse events reached a maximum grade of 3 or 4 in 11 people on durvalumab and none on placebo.",
  "The study definition required a pattern consistent with an immune mechanism and no clear alternative explanation.");
five("five-pneumonitis", ae,
  "In PACIFIC-5, 3.7% on durvalumab and 2.2% on placebo had pneumonitis or radiation pneumonitis with a maximum grade of 3 or 4.",
  "The authors grouped these events because radiation injury and immune-mediated inflammation can look alike.");
five("five-fatal", ae,
  "PACIFIC-5 recorded fatal adverse events of any cause in 25 people on durvalumab and 2 on placebo.",
  "The arms differed in size and time on treatment. Only a subset of deaths was attributed to treatment.");
five("five-related-fatal", ae,
  "In PACIFIC-5, investigators linked fatal adverse events to treatment in 4 people on durvalumab and none on placebo.",
  "One person had both pneumonia and pneumonitis. The count refers to people, so each person appears once.");

// Preserve both germline and somatic routes to eligibility on the binding, as in the SOLO1 efficacy claims.
const maintenance = comparison(ovarian, { ...response, firstLineBevacizumab: ["not-given"] },
  { intervention: ["olaparib"], comparator: [], comparatorKind: "placebo" }, solo);
const serious = {
  statement: "Investigators recorded serious events during treatment and for 30 days afterwards. Seriousness and severity grade describe different aspects of an event.",
  basis: { quote: { label: "SOLO1, Outcomes", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9870219/",
    text: "throughout the treatment period and for 30 days after discontinuation of study treatment.", checkedOn: "2026-12-12" } },
};
maintenance("solo-serious", ae,
  "In BRCA-mutated ovarian cancer in SOLO1, serious adverse events affected 21.2% on maintenance olaparib and 13.8% on placebo.", serious);
maintenance("solo-anaemia", ae,
  "In BRCA-mutated ovarian cancer in SOLO1, 7.3% on maintenance olaparib and none on placebo had serious anaemia.", serious);
maintenance("solo-neutropenia", ae,
  "In BRCA-mutated ovarian cancer in SOLO1, 1.5% on maintenance olaparib and none on placebo had serious neutropenia.", serious);
maintenance("solo-new-primary", ae,
  "At seven years in SOLO1, new primary cancers had been reported in 5.4% on maintenance olaparib and 6.2% on placebo for BRCA-mutated ovarian cancer.",
  "Follow-up for these diagnoses continued beyond the usual safety window. These small counts cannot establish whether olaparib changed the risk.");

sclc.cohorts.push(
  { id: "ft25-impower-treated", trial: "impower133", containedIn: "sclc-impower", description: "IMpower133 participants given at least one dose. Figure 1 places one person assigned placebo who received atezolizumab in the atezolizumab safety arm." },
  { id: "ft25-impower-tested", trial: "impower133", containedIn: "sclc-impower", n: 137, description: "IMpower133 PD-L1 evaluable subset, 64 and 73 patients in the two randomised arms." },
  { id: "ft25-impower-below", trial: "impower133", containedIn: "ft25-impower-tested", n: 65, description: "SP263 staining below 1% for both tumour cells and immune cell area." },
  { id: "ft25-impower-positive", trial: "impower133", containedIn: "ft25-impower-tested", n: 72, description: "SP263 staining of at least 1% for tumour cells or immune cell area." },
  { id: "ft25-impower-high", trial: "impower133", containedIn: "ft25-impower-positive", n: 29, description: "SP263 staining of at least 5% for tumour cells or immune cell area." },
);
const impower = comparison(sclc, first, { ...smallCell.impower, comparatorKind: "placebo" });
impower("impower-steroid", ae,
  "In IMpower133, immune-related events required systemic corticosteroids in 20.2% with atezolizumab plus chemotherapy and 5.6% with placebo plus chemotherapy.",
  "This measure includes only events treated with systemic steroids. The safety analysis counted people by treatment received.");
impower("impower-lung", ae,
  "In IMpower133, five people in each treatment group had immune-related pneumonitis.",
  "This includes events regardless of treatment for the inflammation. Few events limit the comparison.");

// PMC8078320, Methods sec9. Immune cells were scored by occupied tumour area, so a tumour-cell-only band would be misleading.
// The decision already cites the randomised survival comparison. The question here is
// whether that benefit can be used to select patients by staining in the evaluable subset.
const tested: Situation = { ...first, pdl1Assay: ["sp263"] };
const assay = "VENTANA PD-L1 SP263 (tumour cells or immune cell area)";
const exploratory = {
  analysis: "Only about a third of the trial had evaluable tissue. The analyses were exploratory and descriptive.",
  subgroup: "The study used exploratory cutoffs without a validated selection threshold in small-cell lung cancer.",
};
const strata: (Line & { result: string })[] = [
  { result: "ft25-impower-os-below", direction: "supports", inference: "randomized-subgroup", applicability: exploratory },
  { result: "ft25-impower-os-positive", direction: "supports", inference: "randomized-subgroup", applicability: { ...exploratory, imprecise } },
  { result: "ft25-impower-os-high", direction: "supports", inference: "randomized-subgroup", applicability: { ...exploratory, imprecise },
    overlapNote: "The 5% group lies within the 1% group and provides no independent confirmation." },
];
for (const { result } of strata) {
  sclc.bindings.push({ result, population: tested, endpoint: os, ...smallCell.impower, comparatorKind: "placebo", assay });
}
sclc.claims.push({
  id: "ft25-impower-selection", kind: "translation", situation: tested, ...smallCell.impower, assay,
  outcome: { endpoint: os, timeOrigin: "randomization" }, evidence: strata,
  statement: "IMpower133 did not establish a PD-L1 threshold for selecting who benefits from atezolizumab. The hazard ratio for death was 0.51 below 1% on both measures and 0.87 at or above 1% on either measure. The latter interval included no difference, as did the interval at the 5% cutoff.",
});
sclc.defeaters.push({
  id: "ft25-impower-selection-limit", target: { claim: "sclc-impower-os" }, basis: { claim: "ft25-impower-selection" },
  kind: "undercutting", status: "residual",
  statement: "The overall survival result applies to the randomised population. The tissue subset was small and the authors reported no formal treatment-by-PD-L1 interaction P value.",
});

export const wave25ThoracicGynaeBackfill: Record<string, SliceAddition> = {
  "gynae-endometrial-cervical": endometrial,
  "metastatic-nsclc": nsclc,
  "nsclc-stage3": stageIII,
  "ovarian-maintenance": ovarian,
  "sclc-treatment": sclc,
};
