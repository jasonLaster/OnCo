import type { ClaimInput, Endpoint, ResultBindingInput, SourceQuote } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MHSPC } from "./metastatic-prostate/situations";
import { ADJUVANT } from "./rcc-treatment/situations";
import { MEL_ADVANCED_FIRST } from "./melanoma-io/situations";
import { arms } from "./hnscc-treatment/bindings";
import { hn, lowRiskHpv } from "./hnscc-treatment/situations";

/**
 * Europe PMC fullTextXML, 2026-12-12. SHA-256 of each JATS response before parsing.
 * All estimates come from the articles. Only the ROMAN protocol was consulted among the supplements.
 * PMC7616864 ff3ff1e6729bbcb1b919d475a52f4ee533193292d5b695f9e2ee201aeb85c5fd (CC BY, appendix)
 * PMC12538942 c087f2ec7beb66de278903eb1f0d825913ec556355b883ef8c8bbc37b4ab547e (CC BY, figures and tables, protocol)
 * ROMAN mmc2.pdf 7a6824ce681987a27aa0ae15005f9cd825eba3c2a441e9c9450c46f4cabe7fee (section 10.6.3, post-IMRT clock)
 * PMC11709003 637235a466f00a2495e8902a97d3013eea318cec6f16bde8de67feaa44bb3c2c (CC BY-NC-ND, Data Supplement referenced)
 * PMC9870217 6c7dd4d42f2289368c635d8e0f139766144a803a25c84cef16106c73cb16c96d (CC BY-NC-ND, Data Supplement referenced)
 * PMC10472092 23546e58d9fd57fa5730271ae1d265608e807c218df31496b96d305e38b77709 (CC BY-NC-ND, Supplementary Data 1)
 * PMC6319250 8724fa3f81d16a6fa36b6314b49645a18850e4f97b75a924984352bf23bb609c (CC BY, supplementary appendix)
 */
const prostate: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "stampede-m1-abi", trial: "stampede", containedIn: "stampede-abiraterone", n: 1003, description: "Metastatic participants in the STAMPEDE abiraterone trial. Both groups received androgen deprivation." },
    { id: "stampede-m1-abi-safety", trial: "stampede", containedIn: "stampede-m1-abi", n: 1000, description: "First trial participants who started treatment, 498 with added abiraterone and 502 with standard care." },
    { id: "stampede-m1-abi-treated", trial: "stampede", containedIn: "stampede-m1-abi-safety", n: 498, description: "Patients starting abiraterone and prednisolone in the first trial." },
    { id: "stampede-m1-dual", trial: "stampede", n: 916, description: "Metastatic participants in the separate abiraterone and enzalutamide trial. Its own standard-care group included no controls from the first trial." },
    { id: "stampede-m1-dual-safety", trial: "stampede", containedIn: "stampede-m1-dual", n: 899, description: "Second trial participants who started treatment, 445 with added abiraterone and enzalutamide and 454 with standard care." },
    { id: "stampede-m1-dual-treated", trial: "stampede", containedIn: "stampede-m1-dual-safety", n: 445, description: "Patients starting abiraterone, prednisolone and enzalutamide in the second trial." },
  ],
};

const kidney: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "cm914b-mono-safety", containedIn: "cm914-part-b", n: 615, description: "CheckMate 914 part B, treated with nivolumab alone or placebo." },
    { id: "cm914b-combo-safety", containedIn: "cm914-part-b", overlapsWith: ["cm914b-mono-safety"], n: 411, description: "CheckMate 914 part B, treated with the combination or placebo. The placebo group also appears in the monotherapy comparison." },
    { id: "cm914b-hb", containedIn: "cm914-part-b", description: "Nivolumab versus placebo in patients with baseline haemoglobin below the lower limit of normal." },
    { id: "cm914b-sarcomatoid", containedIn: "cm914-part-b", description: "Nivolumab versus placebo in patients whose tumours showed sarcomatoid features." },
  ],
};

const melanoma: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "masterkey265-itt", trial: "nct02263508", n: 692, description: "Randomised phase III population only. Unresectable melanoma with an injectable lesion and no prior PD-1 blockade. Prior BRAF inhibition was allowed for BRAF-mutant disease." },
    { id: "masterkey265-earlier", trial: "nct02263508", containedIn: "masterkey265-itt", description: "Sensitivity analysis excluding stage IVM1c disease." },
    { id: "masterkey265-treated", trial: "nct02263508", containedIn: "masterkey265-itt", description: "Treated phase III participants in the safety analysis. Table 4 is an image in the XML." },
    { id: "cm238-mutant", trial: "checkmate-238", containedIn: "checkmate-238-itt", description: "BRAF V600-mutant melanoma in the five-year report." },
    { id: "cm238-wild", trial: "checkmate-238", containedIn: "checkmate-238-itt", description: "BRAF V600 wild-type melanoma in the five-year report." },
  ],
};

const headNeck: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "roman-randomized", trial: "roman", n: 455, description: "ROMAN, locally advanced oral cavity or oropharyngeal squamous carcinoma treated with cisplatin and intensity-modulated radiation, definitive or postoperative." },
    { id: "roman-analysis", trial: "roman", n: 407, containedIn: "roman-randomized", description: "The authors call this ITT. They excluded 20 who never received study drug or placebo and 28 affected by an administrative dosing suspension." },
    { id: "deescalate-toxicity", trial: "de-escalate", containedIn: "hn-escalate", n: 327, description: "Table 3 toxicity population. Each patient counts once per category across acute and late events." },
    { id: "deescalate-early", trial: "de-escalate", containedIn: "hn-escalate", n: 276, description: "De-ESCALaTE HPV, TNM eighth edition stage I or II." },
    { id: "deescalate-iii", trial: "de-escalate", containedIn: "hn-escalate", n: 58, description: "De-ESCALaTE HPV, TNM eighth edition stage III." },
  ],
};

export const wave26GuMelBackfill: Record<string, SliceAddition> = {
  "metastatic-prostate": prostate, "rcc-treatment": kidney, "melanoma-io": melanoma, "hnscc-treatment": headNeck,
};

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
type Line = string | [string, Record<string, string>];
const effect = { kind: "effect", inference: "randomized-comparison" } as const;
const subgroup = { kind: "effect", inference: "randomized-subgroup" } as const;
const rate = { kind: "rate", inference: "rate-description" } as const;
const single = { kind: "safety", inference: "single-arm" } as const;
const safety = { kind: "safety", inference: "rate-description" } as const;

// One endpoint and one contrast per claim. Keep caveats on the exact line they qualify.
function comparison(slice: SliceAddition, population: Situation, contrast: Contrast) {
  return (endpoint: Endpoint, reading: { kind: ClaimInput["kind"]; inference: NonNullable<ClaimInput["evidence"]>[number]["inference"]; premises?: string[] },
    lines: Line[], statement: string, limit: string, source?: SourceQuote) => {
    const evidence: NonNullable<ClaimInput["evidence"]> = lines.map((line, i) => {
      const [result, applicability] = typeof line === "string" ? [line, {}] : line;
      slice.bindings.push({ result, endpoint, population, ...contrast });
      return { result, applicability, inference: reading.inference, direction: "supports",
        ...(i > 0 && { overlapNote: "Companion estimate from the same trial. Count the trial once." }) };
    });
    const result = evidence[0].result!;
    const id = result + "-claim";
    slice.claims.push({ id, kind: reading.kind, situation: population, outcome: { endpoint }, statement, premises: reading.premises,
      intervention: contrast.intervention, comparator: contrast.comparator, evidence });
    slice.defeaters.push({ id: result + (reading.inference === "single-arm" ? "-no-control" : "-limit"), target: { claim: id }, basis: source ? { quote: source } : { result },
      kind: "undercutting", status: reading.inference === "single-arm" ? "open" : "residual", statement: limit });
  };
}
const imprecise = "The confidence interval includes both benefit and harm.";
const exploratory = "The analysis was exploratory. A difference within one subgroup cannot establish an interaction.";
const unconfirmed = "The paper does not establish prespecification for this subgroup.";
const postHoc = { analysis: "The investigators selected this comparison after the fact.", subgroup: "This was a post-hoc subgroup." };
const os = "overall-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";

// Separate randomisations with independent controls. The metastatic subset of the first trial
// cannot supersede the earlier estimate that included nonmetastatic disease.
const abi = ["abiraterone"];
const dual = ["abiraterone", "enzalutamide"];
const abiTrial = comparison(prostate, MHSPC, { intervention: abi, comparator: [], comparatorKind: "active" });
const dualTrial = comparison(prostate, MHSPC, { intervention: dual, comparator: [], comparatorKind: "active" });
abiTrial(os, effect, ["stampede-m1-abi-os", "stampede-m1-abi-rmst"],
  "In metastatic disease, adding abiraterone and prednisolone to standard care improved survival (hazard ratio 0.62). Over 84 months, patients lived an average of 10.2 months longer.",
  "This report covers the metastatic participants in the STAMPEDE abiraterone trial. They also contributed to the earlier report.");
dualTrial(os, effect, ["stampede-m1-dual-os", "stampede-m1-dual-rmst"],
  "Adding abiraterone, prednisolone and enzalutamide to standard care increased average survival by 7.3 months over 84 months. The hazard ratio was 0.65.",
  "The relative effect changed over time. The comparator was standard care alone, so this result cannot establish the contribution of enzalutamide.");
abiTrial(os, subgroup, ["stampede-m1-abi-interaction-age", "stampede-m1-abi-interaction-nsaid"],
  "In the abiraterone trial, the survival effect varied by age (interaction P = 0.002) and baseline aspirin or other anti-inflammatory drug use (interaction P = 0.037).",
  "Age and medication use were correlated. The other trial did not reproduce these findings. They do not show that taking aspirin changes the effect of abiraterone.");
dualTrial(os, subgroup, ["stampede-m1-dual-interaction-docetaxel"],
  "In the trial adding abiraterone and enzalutamide, the survival effect did not clearly differ by planned docetaxel use (interaction P = 0.38).",
  "Docetaxel was allowed only after a protocol amendment. The trial did not randomise its use.");
abiTrial(ae, safety, ["stampede-m1-abi-g35"],
  "During the first five years, grade 3 to 5 events affected 54% with added abiraterone and prednisolone and 38% with standard care.",
  "Safety analyses included people who started treatment. Exposure time could differ between groups.");
dualTrial(ae, safety, ["stampede-m1-dual-g35", "stampede-m1-dual-hypertension", "stampede-m1-dual-cardiac"],
  "With added abiraterone and enzalutamide, 68% had grade 3 to 5 events versus 45% with standard care alone. Grade 3 hypertension affected 16% versus 3%. Five fatal cardiac events occurred with the combination and none with standard care.",
  "These are all-cause events during the first five years. Only some cardiac deaths were attributed to treatment.");
comparison(prostate, MHSPC, { intervention: abi, comparator: [], comparatorKind: "none" })(stop, single, ["stampede-m1-abi-stop"],
  "Toxic effects led 65 of 498 patients to stop abiraterone.",
  "This drug-specific discontinuation rate has no control group. Standard care alone did not include abiraterone.");
comparison(prostate, MHSPC, { intervention: dual, comparator: [], comparatorKind: "none" })(stop, single, ["stampede-m1-dual-stop"],
  "Adverse effects led 66 of 445 patients to stop both abiraterone and enzalutamide.",
  "This rate has no control group. Stopping both drugs differs from stopping just one.");

const mono = comparison(kidney, ADJUVANT, { intervention: ["nivolumab"], comparator: [], comparatorKind: "placebo" });
const combo = comparison(kidney, ADJUVANT, { intervention: ["nivolumab", "ipilimumab"], comparator: [], comparatorKind: "placebo" });
const dfs = "disease-free-survival";
mono(dfs, effect, [["cm914b-dfs-investigator", { imprecise }], "cm914b-dfs-investigator-18m"],
  "After nephrectomy, investigators estimated 18-month disease-free survival at 81.1% with nivolumab and 75.0% with placebo. The hazard ratio of 0.80 did not establish a benefit.",
  "The primary analysis used independent central review. This investigator assessment describes the same patients.");
mono(dfs, subgroup, [["cm914b-dfs-hb", { analysis: exploratory }]],
  "In patients with low haemoglobin, the hazard ratio for recurrence or death with nivolumab versus placebo was 0.49.",
  "A prespecified exploratory subgroup finding cannot establish which patients benefit when the primary trial result is negative.");
mono(dfs, subgroup, [["cm914b-dfs-sarcomatoid", { analysis: exploratory, imprecise }]],
  "With sarcomatoid features, the hazard ratio for recurrence or death was 0.42 with nivolumab versus placebo (95% CI 0.17 to 1.07).",
  "The exploratory subgroup estimate remains compatible with no benefit.");
const earlyDeaths = { immature: "There were too few deaths to estimate median overall survival." };
mono(os, rate, [["cm914b-mono-os", earlyDeaths]],
  "At the cutoff after nephrectomy, 19 of 411 people assigned nivolumab and 8 of 208 assigned placebo had died.",
  "These are crude death counts with variable follow-up. A survival benefit remains uncertain.");
combo(os, rate, [["cm914b-combo-os", earlyDeaths]],
  "In part B, 8 of 206 people assigned nivolumab plus ipilimumab and 8 of 208 assigned placebo had died at the cutoff.",
  "The comparison shares its control group with the nivolumab comparison. Survival was immature.");
const windowNote = "The table counts all causes through thirty days after the last dose. Fatal events are separate.";
mono(ae, safety, ["cm914b-mono-g34"],
  "After nephrectomy, grade 3 or 4 events affected 17.2% with nivolumab and 15.0% with placebo.", windowNote);
combo(ae, safety, ["cm914b-combo-g34"],
  "In part B, grade 3 or 4 events affected 28.9% with nivolumab plus ipilimumab and 15.0% with placebo.", windowNote);
const allCauseStopNote = "Counts all-cause adverse events through 30 days after the last dose, distinct from treatment-related discontinuations of any grade. One additional placebo patient discontinued for a grade 5 all-cause event of disease recurrence.";
const relatedStopNote = "Counts treatment-related adverse events of any grade through 30 days after the last dose (Results and Data Supplement Table S3), distinct from all-cause grade 3 or 4 discontinuations.";
const eventWindow = {
  label: "CheckMate 914 part B, Methods", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11709003/", checkedOn: "2026-12-18",
  text: "All-cause and treatment-related AEs are reported within 30 days of last dose of study drug; immune-mediated AEs are reported within 100 days of last dose.",
} satisfies SourceQuote;
mono(stop, safety, ["cm914b-mono-stop-g34"],
  "In CheckMate 914 part B (adjuvant high-risk localised renal cell carcinoma after nephrectomy), all-cause grade 3 or 4 adverse events led to discontinuation in 6.1% (25 of 408) with nivolumab versus 1.9% (4 of 207) with placebo; all-cause grade 1 or 2 events led to discontinuation in 5.9% (24 of 408) versus 0.5% (1 of 207).", allCauseStopNote, eventWindow);
mono(stop, safety, ["cm914b-mono-related-stop"],
  "In CheckMate 914 part B (adjuvant high-risk localised renal cell carcinoma after nephrectomy), treatment-related adverse events of any grade led to discontinuation in 9.6% of 408 patients on nivolumab versus 1.0% of 207 patients on placebo.", relatedStopNote, eventWindow);
combo(stop, safety, ["cm914b-combo-stop-g34"],
  "In CheckMate 914 part B (adjuvant high-risk localised renal cell carcinoma after nephrectomy), all-cause grade 3 or 4 adverse events led to discontinuation in 17.6% (36 of 204) with nivolumab plus ipilimumab versus 1.9% (4 of 207) with placebo; all-cause grade 1 or 2 events led to discontinuation in 13.2% (27 of 204) versus 0.5% (1 of 207).", allCauseStopNote, eventWindow);
combo(stop, safety, ["cm914b-combo-related-stop"],
  "In CheckMate 914 part B (adjuvant high-risk localised renal cell carcinoma after nephrectomy), treatment-related adverse events of any grade led to discontinuation in 28.4% of 204 patients on nivolumab plus ipilimumab versus 1.0% of 207 patients on placebo.", relatedStopNote, eventWindow);

const masterkey = comparison(melanoma, { ...MEL_ADVANCED_FIRST, phase: ["metastatic-first-line", "metastatic-later-line"] }, {
  intervention: ["talimogene-laherparepvec", "pembrolizumab"], comparator: ["pembrolizumab"], comparatorKind: "placebo",
});
const superseded = "This is the earlier prespecified test. The final analysis updates the hazard ratio.";
masterkey("progression-free-survival", effect, [["masterkey265-pfs-final", { imprecise }], ["masterkey265-pfs-primary", { imprecise, superseded }], ["masterkey265-ipfs", { imprecise }]],
  "Adding T-VEC to pembrolizumab did not establish longer progression-free survival. The hazard ratio was 0.86 at the primary analysis and 0.87 at the final analysis. Using immune-response criteria gave 1.05.",
  "The alternative response criteria used fewer events. Patients needed an injectable lesion and could have received prior BRAF inhibition.");
masterkey(os, effect, [["masterkey265-os-final", { imprecise }], ["masterkey265-os-interim", { imprecise, superseded, immature: "The interim analysis crossed both futility boundaries." }]],
  "Adding T-VEC to pembrolizumab did not establish longer survival (final hazard ratio 0.97, 95% CI 0.77 to 1.21).",
  "The trial ended early for futility. Investigators knew the assignments for the final analysis.");
masterkey(os, subgroup, [["masterkey265-os-earlier", { imprecise, subgroup: unconfirmed }]],
  "Excluding stage IVM1c disease, the survival hazard ratio with added T-VEC was 0.87 (95% CI 0.61 to 1.24).",
  "This sensitivity analysis cannot establish a difference in benefit by stage.");
masterkey("objective-response", rate, ["masterkey265-orr"],
  "Independent reviewers found an objective response in 48.6% with T-VEC plus pembrolizumab and 41.3% with placebo plus pembrolizumab.",
  "The trial treated response rates as descriptive because neither primary endpoint met its target.");
masterkey("complete-response", rate, ["masterkey265-cr"],
  "Independent reviewers found a complete response in 17.9% with T-VEC plus pembrolizumab and 11.6% with placebo plus pembrolizumab.",
  "A complete response on imaging does not establish longer survival.");
masterkey(ae, safety, ["masterkey265-related-g3"],
  "The full report counted grade 3 or higher treatment-related events in 70 patients (20.3%) with added T-VEC and 54 (15.7%) with added placebo.",
  "The abstract gives different percentages. The main text includes counts alongside the rates. The discrepancy remains unresolved.");
masterkey(ae, safety, ["masterkey265-fatal", "masterkey265-related-fatal"],
  "Fatal adverse events affected 45 patients with added T-VEC and 42 with placebo. Investigators attributed four deaths and one death, respectively, to treatment.",
  "Treatment-related deaths are part of the fatal-event total. Few were attributed to treatment.");

const resected: Situation = { cancer: "melanoma", clinicalStage: ["III", "IV"], phase: ["adjuvant-after-primary-surgery"], melanomaPrimary: ["cutaneous", "unknown-primary", "mucosal"] };
const adj: Contrast = { intervention: ["nivolumab"], comparator: ["ipilimumab"], comparatorKind: "active" };
const cm238 = comparison(melanoma, resected, adj);
const rfs = "recurrence-free-survival";
cm238(rfs, rate, ["cm238-rfs-5y"],
  "Five years after randomisation, estimated recurrence-free survival was 50% with adjuvant nivolumab and 39% with ipilimumab.",
  "Recurrence-free survival included new primary melanomas and death from any cause. This landmark describes the five-year report.");
const dmfs = { analysis: "Distant metastasis-free survival was an exploratory endpoint." };
cm238("distant-disease-free-survival", effect, [["cm238-dmfs-5y-hr", dmfs], ["cm238-dmfs-5y", dmfs]],
  "Five-year distant metastasis-free survival was 58% with nivolumab and 51% with ipilimumab (hazard ratio 0.79).",
  "The exploratory endpoint counted distant spread or death, including distant spread after a regional recurrence.");
cm238(os, rate, [["cm238-os-5y", { immature: "At five years fewer deaths had occurred than planned." }]],
  "Five-year survival was 76% with nivolumab and 72% with ipilimumab. Investigators had observed 228 of 302 planned deaths.",
  "This historical landmark does not establish a survival advantage. Treatment after recurrence differed between arms.");
for (const [key, status, statement] of [
  ["mutant", "mutant", "With a BRAF V600 mutation, five-year recurrence-free survival was 50% with nivolumab and 42% with ipilimumab."],
  ["wild", "wild-type", "With BRAF V600 wild-type melanoma, five-year recurrence-free survival was 47% with nivolumab and 36% with ipilimumab."],
] as const) {
  comparison(melanoma, { ...resected, brafV600: [status] }, adj)(rfs, rate,
    [["cm238-rfs-5y-" + key, { subgroup: unconfirmed }]], statement,
    "Separate landmark estimates cannot establish whether the effect differs by BRAF status.");
}

const hpv = comparison(headNeck, lowRiskHpv, { ...arms.cetuximabRt, comparatorKind: "active" });
hpv("time-to-recurrence", effect, ["deescalate-recurrence", "deescalate-recurrence-1y", "deescalate-recurrence-2y"],
  "With radiotherapy, estimated recurrence was 12.9% with cetuximab versus 3.8% with cisplatin at one year and 16.1% versus 6.0% at two years (hazard ratio 3.4).",
  "Head and neck cancer death as the first event counted as recurrence. Persistent disease and new primary cancers were excluded.");
// These are sensitivity analyses of the existing survival claim, not independent trials.
const sensitivity = { kind: "effect" as const, premises: ["hn-escalate-os"] };
hpv(os, { ...sensitivity, inference: "randomized-comparison" }, ["deescalate-os-adjusted"],
  "Adjustment for prognostic factors preserved the direction of the survival result. The hazard ratio for death with cetuximab versus cisplatin was 5.9 (95% CI 2.0 to 17.8).",
  "The trial was designed around severe toxicity. Few deaths made the size of the survival difference uncertain.");
hpv(os, { ...sensitivity, inference: "randomized-subgroup" }, [["deescalate-os-early", { ...postHoc, imprecise: "The confidence interval includes no difference between the groups, despite the reported log-rank P value." }],
    ["deescalate-os-iii", postHoc]],
  "After restaging, the hazard ratio for death with cetuximab versus cisplatin was 4.3 in stage I or II and 4.8 in stage III.",
  "These post-hoc estimates have wide intervals. The early-stage interval includes no difference despite the reported log-rank P value. Neither test compares stages.");
const toxicityNote = "Table 3 counted each patient once per category across acute and late events. The categories overlap.";
hpv(ae, safety, ["deescalate-skin", "deescalate-gi"],
  "With cetuximab versus cisplatin alongside radiotherapy, grade 3 to 5 skin toxicity affected 31% versus 4% and gastrointestinal toxicity affected 92% versus 91%.", toxicityNote);
hpv(ae, safety, ["deescalate-ear", "deescalate-renal", "deescalate-blood"],
  "Grade 3 to 5 ear or balance problems affected 7% with cetuximab and 15% with cisplatin. Kidney or urinary problems affected 1% versus 8% and blood or lymphatic problems 2% versus 13%.", toxicityNote);

// ROMAN used a modified WHO scale for mucositis and CTCAE for other adverse events.
const roman = comparison(headNeck, { ...hn, hnsccCisplatinFitness: ["eligible"] }, {
  intervention: ["avasopasem-manganese", "cisplatin"], comparator: ["cisplatin"], comparatorKind: "placebo",
});
roman(ae, safety, ["roman-som-rr", "roman-som", "roman-duration"],
  "With cisplatin and radiotherapy, severe mouth ulcers affected 54% with avasopasem and 64% with placebo (relative risk 0.84). Median duration was 8 versus 18 days.",
  "The primary analysis excluded some randomised participants and used imputation for missing assessments. Duration included zero days for people without severe ulcers.");
roman(ae, safety, ["roman-g4"],
  "Grade 4 mouth ulcers affected 24% with avasopasem versus 33% with placebo. This secondary endpoint did not reach statistical significance (P = 0.052).",
  "The trial graded ulcers by their effect on eating and drinking. The primary endpoint also included less severe ulcers.");
roman(ae, safety, ["roman-hypotension", "roman-syncope", "roman-embolism", "roman-aki"],
  "With avasopasem versus placebo, grade 3 or higher events included low blood pressure (3% versus 4%), fainting (5% versus 3%), pulmonary embolism (3% versus 1%) and acute kidney injury (1% versus 4%).",
  "Investigators reported these safety comparisons descriptively. Underlying illnesses and chemoradiotherapy may also have contributed.");
roman(os, rate, ["roman-os-1y", "roman-os-2y"],
  "After radiotherapy, survival with avasopasem versus placebo was 95% versus 97% at one year and 89% versus 93% at two years.",
  "ROMAN was powered for mouth ulcers. Overlapping survival intervals cannot rule out a survival difference.");
