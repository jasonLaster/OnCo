import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { spread } from "./cutaneous-scc-merkel/situations";
import * as gist from "./gist-treatment/situations";
import { INITIAL } from "./glioblastoma-mgmt/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./soft-tissue-sarcoma/bindings";
import { laterLipo, laterLms } from "./soft-tissue-sarcoma/situations";

// Europe PMC /{PMCID}/fullTextXML, retrieved 2026-12-12. SHA-256 of the raw
// responses before whitespace normalisation and table cell separation.
// Separate supplements were not extracted. PMC11031404 lists a protocol,
// reporting summary and tables, PMC10878977 supplementary information and
// reporting summary, PMC6771856 a Word supplement, PMC7460151 a Data Supplement.
// PMC12225728  40f5137419f2870197b79f8a5369cd4bf9fcf4c3a8ec4093687cbaade8279d32
// PMC11031404  c1c729bd5a67059be5da74d5959d9446567edbc9f8142693f75815c31cc442b5
// PMC10878977  44883b7ce179e6a6e815c5b9e435b031cbe9f409e52182637258d2327c2cd366
// PMC7460151  054b581a2ae2ceaa23cd1428c56ce7ed4d6a702e67c629b53e7851dbf53faa91
// PMC6771856  b81af5d9bf32b665807af8e6ac1e46064949564eb010280d72557fb4fdcea51e
// PMC3691625  ec609f0251e3c89033df559c0c794d621d7ab4027c12c4ea02298e8308438a1d

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;
type Reading = {
  interprets?: string;
  inference?: Line["inference"];
  applicability?: Line["applicability"];
  assumptions?: ClaimInput["assumptions"];
};
const os = "overall-survival";
const pfs = "progression-free-survival";
const orr = "objective-response";
const ae = "adverse-event";
const stop = "treatment-discontinuation";
const therapy = "treatment-received";

function report(slice: SliceAddition, prefix: string, population: Situation, contrast: Contrast) {
  const { intervention, comparator, regimen, assay } = contrast;
  const uncontrolled = contrast.comparatorKind === "none";
  return (key: string, endpoint: Endpoint, statement: string, reading: Reading = {}) => {
    const result = prefix + key;
    const safety = endpoint === ae || endpoint === stop;
    const inference = reading.inference ?? (uncontrolled && !safety ? "single-arm" : "rate-description");
    slice.bindings.push({ ...contrast, result, population, endpoint });
    slice.claims.push({
      id: result, statement, situation: population, intervention, comparator, regimen, assay, outcome: { endpoint },
      kind: safety ? "safety" : reading.interprets ? "translation" : inference.startsWith("randomized") ? "effect" : "rate",
      premises: reading.interprets ? [reading.interprets] : [],
      ...(reading.assumptions ? { assumptions: reading.assumptions } : {}),
      evidence: [{ result, direction: "supports", inference, applicability: reading.applicability }],
    });
    if (uncontrolled) slice.defeaters.push({
      id: result + "-no-control", kind: "undercutting", status: "open", target: { claim: result }, basis: { result },
      statement: "There was no control group. This observation cannot establish how outcomes would differ without treatment.",
    });
  };
}

function limit(slice: SliceAddition, claim: string, statement: string, result = claim) {
  slice.defeaters.push({
    id: claim + "-limit", kind: "undercutting", status: "residual", target: { claim }, basis: { result }, statement,
  });
}

const imprecise = "The confidence interval includes both benefit and harm.";
const stratum: Reading = { inference: "randomized-subgroup" };
const comparison: Reading = { inference: "randomized-comparison" };

// Cuban registry 1745 used histology. Neither the pooled population nor the
// anaplastic astrocytoma stratum establishes an IDH or MGMT classification.
const brain: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "hgg-nimo-all", n: 73, description: "Cuban trial 1745, newly diagnosed high-grade glioma" },
    { id: "hgg-nimo-analysed", n: 70, containedIn: "hgg-nimo-all", description: "Reported intention-to-treat analysis after three untreated patients left the nimotuzumab arm" },
    { id: "hgg-nimo-gbm", n: 29, containedIn: "hgg-nimo-analysed", description: "Histological glioblastoma at diagnosis" },
    { id: "hgg-nimo-aa", n: 41, containedIn: "hgg-nimo-analysed", description: "Histological anaplastic astrocytoma at diagnosis" },
    { id: "hgg-nimo-response", containedIn: "hgg-nimo-analysed", overlapsWith: ["hgg-nimo-gbm", "hgg-nimo-aa"], description: "Response assessment available in 33 anaplastic astrocytomas and 20 glioblastomas" },
    { id: "hgg-cart-enrolled", n: 92, description: "NCT02208362, recurrent high-grade glioma with IL-13Rα2 expression" },
    { id: "hgg-cart-treated", n: 65, containedIn: "hgg-cart-enrolled", description: "At least one locoregional CAR T-cell infusion" },
    { id: "hgg-cart-early", n: 43, containedIn: "hgg-cart-treated", description: "Tcm manufacturing, arms 1 to 4" },
    { id: "hgg-cart-dual", n: 22, containedIn: "hgg-cart-treated", description: "Dual delivery and Tn/mem manufacturing, arm 5" },
    { id: "hgg-cart-response", n: 58, containedIn: "hgg-cart-treated", overlapsWith: ["hgg-cart-early", "hgg-cart-dual"], description: "At least three infusions, evaluable for disease response" },
    { id: "hgg-cart-survival", n: 57, containedIn: "hgg-cart-response", overlapsWith: ["hgg-cart-early", "hgg-cart-dual"], description: "Survival analysis excluding one long delay between surgery and infusion" },
    { id: "hgg-cart-gbm", containedIn: "hgg-cart-survival", description: "Recurrent glioblastoma evaluable for survival under Table 1 footnote ^^" },
    { id: "hgg-cart-gbm-dual", n: 13, containedIn: ["hgg-cart-gbm", "hgg-cart-dual"], description: "Arm 5 glioblastoma survival subset under Table 1 footnote ^^" },
  ],
};
const mixed = { cancer: "brain-tumours" };
const nimoArms: Contrast = {
  intervention: ["nimotuzumab"], comparatorKind: "placebo",
  regimen: "Radiotherapy with nimotuzumab or placebo followed by maintenance in newly diagnosed high-grade glioma",
};
const nimo = report(brain, "hgg-nimo-", mixed, nimoArms);
const nimoGbm = report(brain, "hgg-nimo-", INITIAL, nimoArms);
const nimoAa = report(brain, "hgg-nimo-", mixed, { ...nimoArms, regimen: nimoArms.regimen + ", anaplastic astrocytoma only" });
const histology: Reading = { ...stratum, applicability: { subgroup: "Histology was a stratification factor. Separate Weibull tests do not test an interaction." } };
nimo("os", os, "Across glioblastoma and anaplastic astrocytoma, median survival was 17.76 months with nimotuzumab plus radiotherapy and 12.63 months with placebo plus radiotherapy.", comparison);
nimo("seizures", ae, "Investigators counted 6 seizure events on nimotuzumab and 16 on placebo as unrelated or unlikely to be related to treatment. The table counts events per arm.");
nimoGbm("gbm-os", os, "In glioblastoma, median survival with radiotherapy was 8.40 months with nimotuzumab and 8.36 with placebo. The Weibull test compared survival curves.", histology);
nimoAa("aa-os", os, "In anaplastic astrocytoma, median survival with radiotherapy was 44.56 months with nimotuzumab and 17.56 with placebo. The subgroup test did not show a clear difference.", histology);
nimo("pfs", pfs, "Across glioblastoma and anaplastic astrocytoma, median progression-free survival was 15.73 months with nimotuzumab plus radiotherapy and 6.5 months with placebo plus radiotherapy.", comparison);
nimo("response", orr, "Among patients assessed for response across glioblastoma and anaplastic astrocytoma, 59.25% responded with nimotuzumab and 53.84% with placebo. Both groups received radiotherapy.");
limit(brain, "hgg-nimo-os", "The reported intention-to-treat analysis excluded three people assigned nimotuzumab who left before treatment. The survival clock was not specified.");
limit(brain, "hgg-nimo-gbm-os", "The pooled estimate includes anaplastic astrocytoma. The nearly identical glioblastoma medians do not show how long an individual would gain.", "hgg-nimo-os");

const carArms: Contrast = {
  intervention: [{ kind: "procedure", id: "locoregional-il13ra2-car-t" }], comparatorKind: "none",
  regimen: "Locoregional IL-13Rα2 CAR T cells for recurrent high-grade glioma", assay: "IL-13Rα2 expression by immunohistochemistry",
};
const newer = { ...carArms, regimen: "Intratumoral and intraventricular delivery of IL-13Rα2 CAR T cells made with the Tn/mem process" };
const recurrent = { cancer: "glioblastoma" };
const car = report(brain, "hgg-cart-", mixed, carArms);
const carGbm = report(brain, "hgg-cart-", recurrent, carArms);
const early = report(brain, "hgg-cart-", mixed, { ...carArms, regimen: "Locoregional IL-13Rα2 CAR T cells made with the earlier Tcm process" });
const dual = report(brain, "hgg-cart-", recurrent, newer);
const dualHgg = report(brain, "hgg-cart-", mixed, newer);
const gbmSubset = { subgroup: "This subset includes only recurrent glioblastoma evaluable for survival." };
car("os", os, "Across recurrent high-grade gliomas, median survival from surgery was 8 months among patients evaluable after CAR T-cell treatment.");
carGbm("gbm-os", os, "In recurrent glioblastoma, median survival from surgery was 7.7 months among patients evaluable after CAR T-cell treatment.", { applicability: gbmSubset });
dual("gbm-dual-os", os, "In the later dual-delivery group with recurrent glioblastoma, median survival from surgery was 10.2 months. The groups were not randomised.", { applicability: { ...gbmSubset, analysis: "Post hoc, nonrandomised arm." } });
car("severe", ae, "Across recurrent high-grade gliomas, 35% had grade 3 or higher toxicities at least possibly linked to CAR T cells.");
early("early-severe", ae, "Across the earlier CAR T-cell groups, 17 of 43 patients had grade 3 or higher toxicity at least possibly linked to treatment.");
dualHgg("dual-severe", ae, "With dual delivery and the newer manufacturing process, 6 of 22 patients had grade 3 or higher toxicity at least possibly linked to CAR T cells.");
car("ataxia", ae, "Among 65 treated patients with recurrent high-grade glioma, 1 had grade 3 ataxia probably linked to CAR T cells.");
car("encephalopathy", ae, "Among 65 treated patients with recurrent high-grade glioma, 1 had grade 3 encephalopathy probably linked to CAR T cells.");
car("oedema", ae, "Among 65 treated patients with recurrent high-grade glioma, 2 had grade 4 cerebral oedema possibly linked to CAR T cells.");
limit(brain, "hgg-cart-gbm-dual-os", "The later cohort differed in tumour volume and prior bevacizumab exposure. This post hoc comparison cannot isolate delivery route or manufacturing process.");
limit(brain, "hgg-cart-os", "Survival starts at surgery, but eligibility for this analysis required three infusions. It excludes people who progressed before infusion.");

const sarcoma: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "sts-trab-final-treated", trial: "sar-3007", n: 550, containedIn: "sts-trab", overlapsWith: ["sts-trab-treated"], description: "Treated patients at final survival analysis" },
    { id: "sts-trab-lms", trial: "sar-3007", n: 423, containedIn: "sts-trab", description: "Randomised with leiomyosarcoma by final cutoff" },
    { id: "sts-trab-lps", trial: "sar-3007", n: 154, containedIn: "sts-trab", description: "Randomised with liposarcoma by final cutoff" },
    { id: "sts-trab-lms-early", trial: "sar-3007", containedIn: ["sts-trab-lms", "sts-trab-early"], description: "Leiomyosarcoma at earlier progression analysis" },
    { id: "sts-trab-lps-early", trial: "sar-3007", containedIn: ["sts-trab-lps", "sts-trab-early"], description: "Liposarcoma at earlier progression analysis" },
    { id: "sts-trab-lms-treated", trial: "sar-3007", n: 403, containedIn: ["sts-trab-lms", "sts-trab-final-treated"], description: "Treated for leiomyosarcoma" },
    { id: "sts-trab-lps-treated", trial: "sar-3007", n: 147, containedIn: ["sts-trab-lps", "sts-trab-final-treated"], description: "Treated for liposarcoma" },
  ],
};
const { population, ...trabArms } = arms.trab;
const trab = report(sarcoma, "sts-trab-", population, trabArms);
const trabLms = report(sarcoma, "sts-trab-", laterLms, trabArms);
const trabLps = report(sarcoma, "sts-trab-", laterLipo, trabArms);
// The decision already cites the randomised survival result. Interpret the
// histology and censoring analyses against it, keeping their own bindings.
const byHistology = { ...stratum, interprets: "sts-trab-os" };
const weighted: Reading = { ...comparison, interprets: "sts-trab-os", applicability: { analysis: "The interval includes both benefit and harm. Post hoc sensitivity analysis of subsequent treatment." } };
trab("median", os, "Median survival from randomisation was 13.7 months with trabectedin and 13.1 with dacarbazine. The final analysis showed no clear survival advantage.");
trab("ipcw", os, "After weighting for censoring at later therapy, the estimated hazard ratio for death was 0.68 with trabectedin versus dacarbazine. As in the primary analysis, the interval included no difference.", weighted);
trabLms("lms-os", os, "In leiomyosarcoma, median survival was 14.1 months with trabectedin and 13.6 with dacarbazine. The subgroup also showed no clear survival advantage.", {
  ...byHistology,
  assumptions: [{
    id: "overall-null-os-applies-to-lms",
    kind: "effect-homogeneity",
    statement: "The absence of a clear overall survival advantage for trabectedin over dacarbazine across liposarcoma and leiomyosarcoma carries over to the leiomyosarcoma subgroup.",
    from: ["sts-trab-os"],
    bridges: ["stsHistology"],
    carries: "null-effect",
    failsTo: "unknown-direction",
  }],
});
trabLms("lms-pfs", pfs, "In leiomyosarcoma, median progression-free survival was 4.3 months with trabectedin and 1.6 with dacarbazine.", stratum);
trabLms("lms-febrile", ae, "In leiomyosarcoma, febrile neutropenia affected 4% on trabectedin and 2% on dacarbazine.");
trabLps("lps-os", os, "In liposarcoma, median survival was 13.1 months with trabectedin and 12.6 with dacarbazine. The subgroup also showed no clear survival advantage.", {
  ...byHistology,
  assumptions: [{
    id: "overall-null-os-applies-to-lps",
    kind: "effect-homogeneity",
    statement: "The absence of a clear overall survival advantage for trabectedin over dacarbazine across liposarcoma and leiomyosarcoma carries over to the liposarcoma subgroup.",
    from: ["sts-trab-os"],
    bridges: ["stsHistology"],
    carries: "null-effect",
    failsTo: "unknown-direction",
  }],
});
trabLps("lps-pfs", pfs, "In liposarcoma, median progression-free survival was 3 months with trabectedin and 1.5 with dacarbazine.", stratum);
trabLps("lps-febrile", ae, "In liposarcoma, febrile neutropenia affected 7% on trabectedin and 2% on dacarbazine.");
trab("fatal", ae, "Investigators attributed 9 deaths among 378 patients on trabectedin and none among 172 on dacarbazine to treatment.");
trab("early-death", ae, "Within 60 days of the first dose, 7% of patients on each treatment died from any cause.");
trab("all-stops", stop, "By the final analysis, 370 of 378 patients on trabectedin and 170 of 172 on dacarbazine had stopped treatment, most often because the cancer progressed.");
trab("post-study-therapy", therapy, "After study treatment, 71% assigned trabectedin and 69% assigned dacarbazine received further anticancer therapy.");
limit(sarcoma, "sts-trab-ipcw", "Weighting assumes the measured factors adequately explain censoring at subsequent therapy. The primary analysis retained the randomised groups.", "sts-trab-os");
limit(sarcoma, "sts-trab-median", "Most patients in each group received further treatment that could affect survival.", "sts-trab-post-study-therapy");

const cutaneous: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "csccm-kn629-rm-positive", trial: "keynote-629", n: 69, containedIn: "csccm-kn629-rm", description: "PD-L1 combined positive score at least 1" },
    { id: "csccm-kn629-rm-low", trial: "keynote-629", n: 10, containedIn: "csccm-kn629-rm", description: "PD-L1 combined positive score below 1" },
  ],
};
const skin = report(cutaneous, "csccm-kn629-rm-", spread, { intervention: ["pembrolizumab"], comparatorKind: "none" });
const interim = { applicability: { immature: "First interim report of the recurrent or metastatic cohort." } };
// The interim paper cites the assay manual. The joint LA and R/M report specifies the kit and CPS scoring.
// Hughes et al., PMID 34293460, Methods: https://www.annalsofoncology.org/article/S0923-7534(21)02186-4/fulltext
const skinCps = report(cutaneous, "csccm-kn629-rm-", spread, { intervention: ["pembrolizumab"], comparatorKind: "none", assay: "22C3" });
const cps = { applicability: { analysis: "Exploratory response analysis.", subgroup: "Only participants with a reported PD-L1 score contribute to these groups." } };
skin("os", os, "At the first analysis, 40 of 105 patients had died. Median survival on pembrolizumab had not been reached.", interim);
skin("year", os, "At the first analysis, estimated survival at 12 months on pembrolizumab was 60.3%.", interim);
skin("related", ae, "Investigators linked side effects to pembrolizumab in 70 of 105 people.", interim);
skin("severe", ae, "Grade 3 to 5 side effects linked to pembrolizumab affected 6 of 105 people.", interim);
skin("serious", ae, "Serious side effects linked to pembrolizumab affected 7 of 105 people.", interim);
skin("fatal", ae, "One of 105 patients died of cranial nerve neuropathy attributed to pembrolizumab.", interim);
skin("stop", stop, "Adverse events of any cause led 13 of 105 people to stop pembrolizumab.", interim);
skin("related-stop", stop, "Side effects attributed to pembrolizumab led 5 of 105 people to stop treatment.", interim);
skin("interrupt", ae, "Side effects linked to pembrolizumab interrupted treatment for 9 of 105 people.", interim);
skin("immune", ae, "On pembrolizumab, 23 of 105 people experienced an immune-mediated adverse event.", interim);
skin("rash", ae, "Severe immune-mediated skin reactions of grade 3 or higher affected 5 of 105 people on pembrolizumab.", interim);
skinCps("positive", orr, "With a PD-L1 combined positive score at least 1, 23 of 69 patients responded to pembrolizumab.", cps);
skinCps("low", orr, "With a PD-L1 combined positive score below 1, 2 of 10 patients responded to pembrolizumab.", cps);
limit(cutaneous, "csccm-kn629-rm-low", "The low-score group was small. Separate response rates cannot show whether PD-L1 modifies treatment benefit.", "csccm-kn629-rm-positive");

const stromal: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "gist-intrigue-pocket-safety", trial: "nct03673501", containedIn: ["gist-intrigue-pocket", "gist-intrigue-safety"], description: "Treated patients in the binding pocket subgroup" },
    { id: "gist-intrigue-loop-safety", trial: "nct03673501", containedIn: ["gist-intrigue-loop", "gist-intrigue-safety"], description: "Treated patients in the activation loop subgroup" },
    { id: "gist-intrigue-both", trial: "nct03673501", n: 22, containedIn: "gist-intrigue-ctdna", description: "Both KIT binding pocket and activation loop resistance mutations in baseline blood" },
    { id: "gist-intrigue-third", trial: "nct03673501", containedIn: "gist-intrigue", description: "Received third-line therapy after stopping the assigned study drug" },
  ],
};
const drugs: Contrast = { intervention: ["ripretinib"], comparator: ["sunitinib"], comparatorKind: "active" };
const assay = { ...drugs, assay: "Guardant360 sequencing of circulating tumour DNA in baseline blood" };
const dna = report(stromal, "gist-intrigue-dna-", gist.second, assay);
const both = report(stromal, "gist-intrigue-dna-", { ...gist.second, gistResistance: ["other-or-mixed"] }, assay);
const pocket = report(stromal, "gist-intrigue-dna-", gist.pocket, assay);
const loop = report(stromal, "gist-intrigue-dna-", gist.loop, assay);
const exploratory = { ...comparison, applicability: { analysis: "The authors describe all P values in this exploratory analysis as nominal." } };
const dnaSafety = { applicability: { ...exploratory.applicability, subgroup: "The analysis was planned, but the particular mutation groups emerged from the data." } };
const dnaGroup = { ...stratum, ...dnaSafety };
const uncertainDna = { ...dnaGroup, applicability: { ...dnaGroup.applicability, analysis: dnaGroup.applicability.analysis + " " + imprecise } };
dna("interaction", os, "In the exploratory blood analysis, the survival comparison between ripretinib and sunitinib varied by KIT mutation pattern. The nominal interaction P value of 0.0179 does not establish an overall survival advantage.", { ...exploratory, interprets: "gist-intrigue-os" });
both("both", pfs, "With resistance mutations in both the binding pocket and activation loop, the hazard ratio for progression or death with ripretinib versus sunitinib was 1.07. The interval included no difference despite the interaction signal.", {
  ...uncertainDna,
  interprets: "gist-intrigue-dna-interaction",
  assumptions: [
    {
      id: "interaction-signal-checked-in-mixed-resistance",
      kind: "effect-homogeneity",
      statement: "The exploratory ctDNA interaction test across KIT mutation patterns informs the subgroup carrying resistance mutations in both the binding pocket and the activation loop.",
      from: ["gist-intrigue-dna-interaction"],
      bridges: ["gistResistance"],
      carries: "direction-only",
      failsTo: "source-does-not-apply",
    },
    {
      id: "os-interaction-informs-pfs-reading",
      kind: "endpoint-equivalence",
      statement: "The overall survival interaction signal by KIT mutation pattern is read only for direction alongside progression-free survival in this dual-mutation subgroup, not as a progression-free survival effect size.",
      from: ["gist-intrigue-dna-interaction"],
      bridges: ["endpoint"],
      carries: "direction-only",
      failsTo: "source-does-not-apply",
    },
  ],
});
pocket("pocket-os", os, "With additional mutations confined to the binding pocket, the exploratory hazard ratio for death with ripretinib versus sunitinib was 1.75. The interval included no difference despite the interaction signal.", {
  ...uncertainDna,
  interprets: "gist-intrigue-dna-interaction",
  assumptions: [{
    id: "interaction-signal-applies-to-binding-pocket",
    kind: "effect-homogeneity",
    statement: "The exploratory ctDNA overall survival interaction across KIT mutation patterns informs the KIT exon 11 subgroup with resistance mutations confined to the binding pocket.",
    from: ["gist-intrigue-dna-interaction"],
    bridges: ["gistGenotype", "gistResistance"],
    carries: "direction-only",
    failsTo: "source-does-not-apply",
  }],
});
pocket("pocket-orr", orr, "With additional mutations confined to the binding pocket, 9.5% responded on ripretinib and 15% on sunitinib in the exploratory analysis.", dnaGroup);
pocket("pocket-tox", ae, "With additional mutations confined to the binding pocket, grade 3 or 4 drug-related side effects affected 28.6% on ripretinib and 50% on sunitinib.", dnaSafety);
loop("loop-os", os, "With additional mutations confined to the activation loop, the exploratory hazard ratio for death with ripretinib versus sunitinib was 0.34. This subgroup signal needs confirmation.", {
  ...dnaGroup,
  interprets: "gist-intrigue-dna-interaction",
  assumptions: [{
    id: "interaction-signal-applies-to-activation-loop",
    kind: "effect-homogeneity",
    statement: "The exploratory ctDNA overall survival interaction across KIT mutation patterns supports reading the KIT exon 11 activation-loop subgroup separately, though the subgroup signal remains exploratory and needs confirmation.",
    from: ["gist-intrigue-dna-interaction"],
    bridges: ["gistGenotype", "gistResistance"],
    carries: "direction-only",
    failsTo: "no-effect",
  }],
});
loop("loop-orr", orr, "With additional mutations confined to the activation loop, 44.4% responded on ripretinib and 0% on sunitinib in the exploratory analysis.", dnaGroup);
loop("loop-tox", ae, "With additional mutations confined to the activation loop, grade 3 or 4 drug-related side effects affected 33.3% on ripretinib and 50% on sunitinib.", dnaSafety);
limit(stromal, "gist-intrigue-dna-interaction", "The exploratory survival interaction used baseline blood samples from a subset and cannot by itself establish a treatment rule.");
limit(stromal, "gist-intrigue-dna-loop-os", "The signal in the activation loop group cannot be extended to the binding pocket group.", "gist-intrigue-dna-pocket-os");

const intrigue = report(stromal, "gist-intrigue-final-", gist.second, drugs);
const exon = report(stromal, "gist-intrigue-final-", gist.eleven(gist.second), drugs);
const third = report(stromal, "gist-intrigue-final-", gist.second, { ...drugs, regimen: "Earlier randomised assignment among patients who started third-line treatment" });
const exonNote = { ...stratum, interprets: "gist-intrigue-os" };
const selected = { applicability: { analysis: "Exploratory analysis starting at the first dose of subsequent treatment." } };
exon("eleven", os, "In the KIT exon 11 population, the final hazard ratio for death with ripretinib versus sunitinib was 0.98. As in the full trial, the interval included no difference.", {
  ...exonNote,
  assumptions: [{
    id: "overall-null-os-applies-to-kit-exon-11",
    kind: "effect-homogeneity",
    statement: "The absence of a clear overall survival difference between ripretinib and sunitinib in the full INTRIGUE trial carries over to the KIT exon 11 subgroup.",
    from: ["gist-intrigue-os"],
    bridges: ["gistGenotype"],
    carries: "null-effect",
    failsTo: "unknown-direction",
  }],
});
exon("eleven-median", os, "For KIT exon 11 tumours, median survival from randomisation was 35.5 months with ripretinib and 32.8 with sunitinib.");
intrigue("median", os, "At final analysis, median survival from randomisation was 35.5 months with ripretinib and 31.5 months with sunitinib.");
third("third-line", pfs, "Among patients starting third-line therapy, the hazard ratio for progression or death was 1.03 by earlier assignment to ripretinib versus sunitinib. The interval included no difference.", selected);
intrigue("subsequent", therapy, "After second-line treatment, 70% assigned ripretinib and 63% assigned sunitinib received third-line therapy.");
intrigue("related", ae, "Grade 3 or 4 drug-related side effects affected 27% on ripretinib and 58% on sunitinib.");
intrigue("serious", ae, "Serious adverse events of any cause affected 29% on ripretinib and 28% on sunitinib.");
intrigue("related-serious", ae, "Serious drug-related side effects affected 9% on ripretinib and 10% on sunitinib.");
intrigue("reduce", ae, "Adverse events led to dose reductions in 20% on ripretinib and 48% on sunitinib.");
intrigue("interrupt", ae, "Adverse events interrupted treatment in 31% on ripretinib and 43% on sunitinib.");
intrigue("stop", stop, "Adverse events led 5% on ripretinib and 9% on sunitinib to stop treatment.");
intrigue("fatal", ae, "Adverse events of any cause led to death in 6 patients on ripretinib and 8 on sunitinib.");
intrigue("drug-death", ae, "Investigators attributed no deaths to ripretinib and one to sunitinib.");
limit(stromal, "gist-intrigue-final-third-line", "Physicians chose subsequent therapy after randomisation. This comparison includes only patients who reached that treatment.", "gist-intrigue-final-subsequent");

// Carry the survival limitations through to the progression claims used in
// the decisions. Each decision already includes the primary survival claim.
function survivalLimit(slice: SliceAddition, progression: string, survival: string, statement: string) {
  slice.defeaters.push({
    id: progression + "-limit-from-" + survival, kind: "undercutting", status: "residual",
    target: { claim: progression }, basis: { claim: survival }, statement,
  });
}
survivalLimit(sarcoma, "sts-trab-pfs", "sts-trab-ipcw",
  "Accounting for subsequent treatment still left a survival benefit uncertain.");
survivalLimit(sarcoma, "sts-trab-pfs", "sts-trab-lms-os",
  "The progression result in leiomyosarcoma did not translate into a clear survival advantage.");
survivalLimit(sarcoma, "sts-trab-pfs", "sts-trab-lps-os",
  "Survival in the smaller liposarcoma subgroup remained uncertain despite longer progression-free survival.");
survivalLimit(stromal, "gist-intrigue-pfs", "gist-intrigue-final-eleven",
  "In the prespecified KIT exon 11 population, the final survival interval included no difference.");
survivalLimit(stromal, "gist-intrigue-exon9", "gist-intrigue-dna-interaction",
  "The exploratory blood analysis cannot establish a survival benefit for primary KIT exon 9 tumours.");
survivalLimit(stromal, "gist-intrigue-pocket", "gist-intrigue-dna-pocket-os",
  "The survival interval in the binding pocket group included no difference despite the progression result.");
survivalLimit(stromal, "gist-intrigue-loop", "gist-intrigue-dna-loop-os",
  "The survival signal in the activation loop group also came from the exploratory blood analysis in the same trial.");

export const wave26CnsRareBackfill: Record<string, SliceAddition> = {
  "glioblastoma-mgmt": brain,
  "soft-tissue-sarcoma": sarcoma,
  "cutaneous-scc-merkel": cutaneous,
  "gist-treatment": stromal,
};
