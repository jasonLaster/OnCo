import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { treated } from "./adrenocortical-carcinoma/situations";
import { BCC } from "./bcc-treatment/situations";
import { arms } from "./cutaneous-scc-merkel/bindings";
import { spread, transplant } from "./cutaneous-scc-merkel/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, 2026-12-12. Raw SHA-256 before whitespace normalisation.
// The excerpts use body prose and table cells. External supplements are excluded.
// PMC5433030  efb41a2bf4c6d2f5bc035c646bf77edc1619d2d4769da894714dc2288dbc0971
// PMC10582968  47bd95bffbcce1eb2aae0d61c523f92349b920c2dec11dbb906642678464219f
// PMC10950183  a0111159864942627fa6ebac5c69c2a45bc58b3a72c15bd5c89be8ff7e9daa87
// PMC6751592  024045e23ae5e4f2a059f747d946bd90309e25d05d9c5e8497063c19d3443df6

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Reading = { limit?: string; assay?: string; applicability?: Line["applicability"]; inference?: Line["inference"] };
const os = "overall-survival";
const pfs = "progression-free-survival";
const orr = "objective-response";
const cr = "complete-response";
const ae = "adverse-event";
const stop = "treatment-discontinuation";

function slice(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

// Response duration and best-response categories share the graph's response
// endpoint. The result identifies the precise measure and its denominator.
function singleArm(
  target: SliceAddition, tag: string, population: Situation,
  intervention: ResultBindingInput["intervention"], regimen: string,
) {
  return (key: string, endpoint: Endpoint, statement: string, reading: Reading = {}) => {
    const result = `p11-rare-${tag}-${key}`;
    const safety = endpoint === ae || endpoint === stop;
    const { assay, applicability, inference = safety ? "rate-description" : "single-arm" } = reading;
    const treatment = { intervention, regimen, assay };
    target.bindings.push({ result, population, endpoint, ...treatment, comparatorKind: "none" });
    target.claims.push({
      id: result, statement, situation: population, ...treatment, outcome: { endpoint },
      kind: safety ? "safety" : "rate", evidence: [{ result, direction: "supports", inference, applicability }],
    });
    target.defeaters.push({
      id: result + "-no-control", kind: "undercutting", status: "open", target: { claim: result }, basis: { result },
      statement: "The study had no control group. It cannot establish how often this outcome would occur with another treatment." + (reading.limit ? " " + reading.limit : ""),
    });
    if (endpoint === orr || endpoint === cr || endpoint === pfs) {
      target.defeaters.push({
        id: result + "-survival-limit", kind: "undermining", status: "open", target: { claim: result }, basis: { result },
        statement: endpoint === pfs
          ? "Time without progression alone cannot establish that treatment extends life."
          : "Tumour response alone cannot establish that treatment extends life.",
      });
    }
  };
}

const basal = slice([
  { id: "p11-rare-eri", trial: "erivance", n: 104, description: "All patients treated with vismodegib in ERIVANCE" },
  { id: "p11-rare-eri-m", trial: "erivance", n: 33, containedIn: "p11-rare-eri", description: "Efficacy-evaluable metastatic disease" },
  { id: "p11-rare-eri-la", trial: "erivance", n: 63, containedIn: "p11-rare-eri", description: "Locally advanced disease with pathology confirmed for efficacy assessment" },
  { id: "p11-rare-eri-m-responders", trial: "erivance", n: 16, containedIn: "p11-rare-eri-m", description: "Metastatic disease responding by investigator assessment" },
  { id: "p11-rare-eri-la-responders", trial: "erivance", n: 38, containedIn: "p11-rare-eri-la", description: "Locally advanced disease responding by investigator assessment" },
  { id: "p11-rare-eri-short", trial: "erivance", n: 48, containedIn: "p11-rare-eri", description: "Exposure to vismodegib for less than 12 months" },
  { id: "p11-rare-eri-long", trial: "erivance", n: 56, containedIn: "p11-rare-eri", description: "Exposure to vismodegib for at least 12 months" },
]);
const eri = singleArm(basal, "eri", BCC, ["vismodegib"], "Vismodegib for metastatic or locally advanced basal cell carcinoma");
const histology = { applicability: { subgroup: "The histology analysis was post hoc and descriptive. It cannot establish a difference in benefit by subtype." } };
const doses = { applicability: { subgroup: "Patients missed doses after starting treatment. This exploratory grouping cannot show the effect of changing the schedule." } };
const exposure = { applicability: { subgroup: "Patients had to stay on treatment to enter the longer exposure group. Toxicity itself could shorten exposure." } };
eri("m-orr", orr, "Investigators recorded responses to vismodegib in 16 of 33 patients with metastatic basal cell carcinoma.");
eri("m-dor", orr, "Among responders to vismodegib, median response duration was 14.8 months in metastatic basal cell carcinoma.");
eri("m-pfs", pfs, "Median time to progression or death on vismodegib was 9.3 months in metastatic basal cell carcinoma.");
eri("m-os", os, "Median overall survival was 33.4 months in metastatic basal cell carcinoma treated with vismodegib.");
eri("m-os-1", os, "Among patients with metastatic basal cell carcinoma treated with vismodegib, an estimated 78.7% were alive at 1 year.");
eri("m-os-2", os, "Among patients with metastatic basal cell carcinoma treated with vismodegib, an estimated 62.3% were alive at 2 years.");
eri("m-infiltrative", orr, "In the exploratory analysis of infiltrative tumours, the response rate with vismodegib was 85.7% in metastatic basal cell carcinoma.", histology);
eri("m-none", orr, "Among patients with metastatic disease who missed no doses, 6 of 10 responded to vismodegib.", doses);
eri("m-missed", orr, "Among patients with metastatic disease who missed up to 33% of doses, 10 of 23 responded to vismodegib.", doses);
eri("la-orr", orr, "Investigators recorded responses to vismodegib in 38 of 63 patients with locally advanced basal cell carcinoma.");
eri("la-cr", cr, "Investigators recorded complete responses to vismodegib in 20 of 63 patients with locally advanced disease.");
eri("la-dor", orr, "Among responders to vismodegib, median response duration was 26.2 months in locally advanced basal cell carcinoma.");
eri("la-pfs", pfs, "Median time to progression or death on vismodegib was 12.9 months in locally advanced basal cell carcinoma.");
eri("la-os", os, "Median overall survival could not be estimated in locally advanced basal cell carcinoma treated with vismodegib.");
eri("la-os-1", os, "Among patients with locally advanced basal cell carcinoma treated with vismodegib, an estimated 93.2% were alive at 1 year.");
eri("la-os-2", os, "Among patients with locally advanced basal cell carcinoma treated with vismodegib, an estimated 85.5% were alive at 2 years.");
eri("la-infiltrative", orr, "In the exploratory analysis of infiltrative tumours, the response rate with vismodegib was 53.8% in locally advanced basal cell carcinoma.", histology);
eri("la-none", orr, "Among patients with locally advanced disease who missed no doses, 7 of 12 responded to vismodegib.", doses);
eri("la-missed", orr, "Among patients with locally advanced disease who missed up to 33% of doses, 31 of 49 responded to vismodegib.", doses);
eri("any", ae, "All 104 patients treated with vismodegib experienced an adverse event.");
eri("severe", ae, "Grade 3 or higher adverse events affected 58 of 104 patients receiving vismodegib.");
eri("serious", ae, "Serious adverse events occurred in 36 of 104 patients receiving vismodegib.");
eri("related", ae, "Investigators considered serious adverse events in 9 of 104 patients related to vismodegib.");
eri("stop", stop, "Adverse events were the main reason 22 of 104 patients stopped vismodegib.");
eri("fatal", ae, "Adverse events caused 8 deaths among 104 patients. Investigators judged these deaths unrelated to vismodegib.");
eri("spasms", ae, "Muscle spasms affected 74 of 104 patients receiving vismodegib.");
eri("hair", ae, "Hair loss affected 69 of 104 patients receiving vismodegib.");
eri("taste", ae, "Changes in taste affected 58 of 104 patients receiving vismodegib.");
eri("weight", ae, "Weight loss affected 54 of 104 patients receiving vismodegib.");
eri("severe-short", ae, "Among patients who received vismodegib for less than 12 months, 27 of 48 had a grade 3 or higher adverse event.", exposure);
eri("severe-long", ae, "Among patients who received vismodegib for at least 12 months, 31 of 56 had a grade 3 or higher adverse event.", exposure);

const skin = slice([
  { id: "p11-rare-ck", trial: "ck-301-101", n: 78, description: "All treated participants in the metastatic cutaneous squamous cell carcinoma cohort" },
  { id: "p11-rare-ck-responders", trial: "ck-301-101", n: 37, containedIn: "p11-rare-ck", description: "Confirmed responses on independent review" },
  { id: "p11-rare-ck-tested", trial: "ck-301-101", n: 55, containedIn: "p11-rare-ck", description: "Baseline tumour PD-L1 measurements available" },
  { id: "p11-rare-ck-positive", trial: "ck-301-101", n: 37, containedIn: "p11-rare-ck-tested", description: "Baseline tumour PD-L1 expression at least 1%" },
  { id: "p11-rare-ck-negative", trial: "ck-301-101", n: 18, containedIn: "p11-rare-ck-tested", description: "Baseline tumour PD-L1 expression below 1%" },
  { id: "p11-rare-ktr-evaluable", trial: "cemiplimab-kidney-transplant-cscc", n: 11, containedIn: "csccm-ktr", description: "Kidney transplant recipients evaluable for response" },
  { id: "p11-rare-ktr-responders", trial: "cemiplimab-kidney-transplant-cscc", n: 5, containedIn: "p11-rare-ktr-evaluable", description: "Kidney transplant recipients with an objective response" },
]);
const ck = singleArm(skin, "ck", spread, ["cosibelimab"], "Cosibelimab for metastatic cutaneous squamous cell carcinoma");
const pdl1 = {
  assay: "Central PD-L1 IHC 22C3 pharmDx, baseline tumour cell surface staining",
  applicability: { subgroup: "Only patients with available samples entered this exploratory analysis. It cannot establish an interaction with treatment." },
};
ck("orr", orr, "Independent review found confirmed responses in 37 of 78 patients receiving cosibelimab for metastatic cutaneous squamous cell carcinoma.");
ck("cr", cr, "Independent review found a complete response in 6 of 78 patients receiving cosibelimab.");
ck("modified", orr, "The modified analysis excluded patients who died of COVID-19 before reassessment. The response rate was 48.7%.");
ck("dor", orr, "Among 37 responders to cosibelimab, median response duration had not been reached.");
ck("dor-6", orr, "Among responders to cosibelimab, an estimated 88.9% maintained their response at 6 months.");
ck("dor-12", orr, "Among responders to cosibelimab, an estimated 73% maintained their response at 12 months.");
ck("dor-24", orr, "Among responders to cosibelimab, an estimated 73% maintained their response at 24 months.");
ck("positive", orr, "Among patients with PD-L1-positive tumours, 17 of 37 responded to cosibelimab.", pdl1);
ck("negative", orr, "Among patients with PD-L1-negative tumours, 8 of 18 responded to cosibelimab.", pdl1);
ck("any", ae, "76 of 78 patients receiving cosibelimab had a treatment-emergent adverse event.");
ck("severe", ae, "41 of 78 patients receiving cosibelimab had a grade 3 or higher treatment-emergent adverse event.");
ck("immune", ae, "18 of 78 patients receiving cosibelimab had an immune-related adverse event.");
ck("immune-severe", ae, "2 of 78 patients receiving cosibelimab had a grade 3 or higher immune-related adverse event.");
ck("anaemia", ae, "5 of 78 patients receiving cosibelimab had grade 3 or higher anaemia.");
ck("stop", stop, "Adverse events led 9 of 78 patients to stop cosibelimab.");
ck("related-stop", stop, "Events attributed to cosibelimab led 2 of 78 patients to stop treatment.");
ck("related-severe", ae, "Investigators attributed grade 3 adverse events to cosibelimab in 8 of 78 patients.");
ck("fatal", ae, "Adverse events led to 3 deaths among 78 patients. Investigators judged all unrelated to cosibelimab.");

const ktr = singleArm(skin, "ktr", transplant, arms.kidney.intervention,
  "Cemiplimab with an mTOR inhibitor and pulsed prednisone for advanced cutaneous squamous cell carcinoma in kidney transplant recipients");
const shortFollowUp = { limit: "Follow-up was short and the estimates have wide confidence intervals." };
const tmb: Reading = {
  assay: "Pretreatment targeted sequencing with FoundationOneCDx or Caris Molecular Intelligence",
  inference: "prognostic-association",
  applicability: { analysis: "The groups were defined by later response on the same regimen. This is an exploratory association." },
};
ktr("rejection", ae, "No kidney rejection occurred among 12 recipients given cemiplimab with an mTOR inhibitor and pulsed prednisone. The small trial cannot rule out rejection risk.");
ktr("dialysis", ae, "None of the 12 kidney transplant recipients required haemodialysis during the trial.");
ktr("any", ae, "All 12 kidney transplant recipients experienced an adverse event during the study.");
ktr("infection", ae, "Infections required hospital admission for 5 of 12 kidney transplant recipients.");
ktr("related", ae, "Investigators considered adverse events in 10 of 12 kidney transplant recipients at least possibly related to treatment.");
ktr("serious", ae, "Serious treatment-related adverse events occurred in 5 of 12 kidney transplant recipients.");
ktr("stop", stop, "A treatment-related adverse event led 1 of 12 kidney transplant recipients to stop treatment.");
ktr("angioedema", ae, "Among 12 kidney transplant recipients, 1 died after angioedema attributed to everolimus with an ACE inhibitor. Investigators considered a link to immunotherapy unlikely.");
ktr("cr", cr, "Among 11 evaluable kidney transplant recipients, 3 had a complete response to cemiplimab.");
ktr("dor", orr, "Median response duration was 11.4 months among kidney transplant recipients who responded to cemiplimab.");
ktr("pfs", pfs, "Median time to progression or death was estimated at 22.5 months in the kidney transplant trial. Median follow-up was 6.8 months.", shortFollowUp);
ktr("os", os, "Median overall survival was estimated at 22.5 months in the kidney transplant trial. Median follow-up was 6.8 months.", shortFollowUp);
ktr("os-3", os, "An estimated 72% were alive at 3 months in the kidney transplant trial. Median follow-up was 6.8 months.", shortFollowUp);
ktr("tmb", orr, "Median tumour mutational burden was 80 mutations per megabase among responders and 37 among nonresponders. This exploratory comparison cannot identify who benefits from cemiplimab.", tmb);
skin.defeaters.push({
  id: "p11-rare-ktr-interval", target: { claim: "csccm-ktr-orr" }, kind: "undermining", status: "residual",
  statement: "The abstract and the full text agree on the response count but give different lower confidence limits.",
  basis: { quote: {
    label: "Results, Clinical Efficacy and Survival", checkedOn: "2026-12-12",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10950183/",
    text: "After treatment with cemiplimab and dynamic mTOR inhibitor–based IS with pulsed prednisone, five of 11 evaluable patients (46%; 90% CI, 20 to 73) demonstrated a response, including three CRs and two PRs (Fig 1).",
  } },
});

const adrenal = slice([
  { id: "p11-rare-acc-evaluable", n: 14, containedIn: "acc-pembro", description: "Adrenocortical carcinoma evaluable for imaging response" },
  { id: "p11-rare-acc-cortisol", n: 7, containedIn: "p11-rare-acc-evaluable", description: "Evaluable cortisol-producing tumours" },
  { id: "p11-rare-acc-til", n: 12, containedIn: "acc-pembro", description: "Lymphocyte score and non-progression status both available" },
]);
const acc = singleArm(adrenal, "acc", treated, ["pembrolizumab"],
  "Pembrolizumab after prior treatment for advanced adrenocortical carcinoma, interim analysis");
const cortisol = { applicability: { subgroup: "The small cortisol-producing subgroup cannot establish whether hormonal activity changes treatment benefit." } };
const til: Reading = {
  assay: "Morphological assessment of tumour-infiltrating lymphocytes in haematoxylin and eosin stained sections",
  inference: "prognostic-association",
  limit: "This association test on a single regimen cannot show an interaction between lymphocyte score and treatment.",
};
acc("benefit", orr, "Among 14 evaluable patients, 57% had a response or stable disease lasting at least 4 months on pembrolizumab.");
acc("stable", orr, "Among 14 evaluable patients with adrenocortical carcinoma, 7 had stable disease as their best response.");
acc("progression", orr, "Among 14 evaluable patients with adrenocortical carcinoma, 5 had progressive disease as their best response.");
acc("cortisol-partial", orr, "Among 7 evaluable patients with cortisol-producing tumours, 1 had a partial response as their best response to pembrolizumab.", cortisol);
acc("cortisol-stable", orr, "Among 7 evaluable patients with cortisol-producing tumours, 3 had stable disease as their best response to pembrolizumab.", cortisol);
acc("cortisol-progression", orr, "Among 7 evaluable patients with cortisol-producing tumours, 3 had progressive disease as their best response to pembrolizumab.", cortisol);
acc("til", pfs, "Among 12 patients with both measurements, the study found no clear association between tumour-infiltrating lymphocyte score and non-progression at 27 weeks.", til);
acc("deaths", os, "At analysis, 10 of 16 patients with adrenocortical carcinoma had died. The study lost contact with one patient.");
acc("immune", ae, "Immune-related adverse events affected 4 of 16 patients with adrenocortical carcinoma receiving pembrolizumab.");
acc("stop", stop, "Pneumonitis led 1 of 16 patients with adrenocortical carcinoma to stop pembrolizumab.");
acc("colitis", ae, "Grade 3 immune-related colitis occurred in 1 of 16 patients receiving pembrolizumab for adrenocortical carcinoma.");
acc("pneumonitis", ae, "Grade 3 immune-related pneumonitis occurred in 1 of 16 patients receiving pembrolizumab for adrenocortical carcinoma.");
acc("fatigue", ae, "Fatigue attributed to pembrolizumab affected 3 of 16 patients with adrenocortical carcinoma.");
acc("rash", ae, "Maculopapular rash attributed to pembrolizumab affected 2 of 16 patients with adrenocortical carcinoma.");
acc("thyroid", ae, "Hypothyroidism attributed to pembrolizumab affected 2 of 16 patients with adrenocortical carcinoma.");

export const pool11CnsRareBackfill: Record<string, SliceAddition> = {
  "bcc-treatment": basal,
  "cutaneous-scc-merkel": skin,
  "adrenocortical-carcinoma": adrenal,
};
