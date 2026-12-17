import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

const lung: SliceAddition = { cohorts: [], bindings: [], claims: [], defeaters: [] };
export const pool16ThoracicGynaeBackfill: Record<string, SliceAddition> = { "metastatic-nsclc": lung };

const os = "overall-survival", pfs = "progression-free-survival", orr = "objective-response";
const ae = "adverse-event", stop = "treatment-discontinuation";
const prefix = "p16-tg-";
const imprecise = "The interval includes both benefit and harm.";
type Line = NonNullable<ClaimInput["evidence"]>[number];
type Study = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "assay"> & {
  situation: Situation;
};

function add(study: Study, endpoint: Endpoint, keys: string[], statement: string, limit: string,
  notes: Line["applicability"] = {}, inference?: Line["inference"]) {
  const { situation, ...arms } = study;
  const safety = endpoint === ae || endpoint === stop;
  const single = arms.comparatorKind === "none";
  const association = inference === "prognostic-association";
  const id = prefix + keys[0] + "-claim";
  const lineInference = inference ?? (single ? "single-arm" : safety ? "rate-description" : "randomized-comparison");
  const evidence: Line[] = keys.map((key, i) => {
    const result = prefix + key;
    lung.bindings.push({ result, population: situation, endpoint, ...arms });
    return {
      result, direction: "supports",
      inference: lineInference,
      applicability: i && notes.imprecise ? {} : notes,
      ...(i ? { overlapNote: "These estimates describe the same trial participants." } : {}),
    };
  });
  lung.claims.push({
    id, statement, situation, intervention: arms.intervention, comparator: arms.comparator, assay: arms.assay,
    kind: safety ? "safety" : association ? "prognosis" : "effect",
    outcome: endpoint === os || endpoint === pfs
      ? { endpoint, timeOrigin: association ? "start-of-treatment" : "randomization" } : { endpoint },
    evidence,
  });
  const basis = { result: prefix + keys[0] };
  lung.defeaters.push({ id: id + "-limit", target: { claim: id }, basis, kind: "undercutting", status: "residual", statement: limit });
  if (lineInference === "single-arm") lung.defeaters.push({
    id: id + "-no-control", target: { claim: id }, basis, kind: "undercutting", status: "open",
    statement: "This rate has no separate control group and cannot establish a difference between treatments.",
  });
}

// AENEAS. Everyone randomised received treatment. The arm sizes are in image tables only.
const aen: Study = {
  situation: { cancer: "nsclc", phase: ["metastatic-first-line"], driverAlteration: ["egfr-sensitizing"] },
  intervention: ["aumolertinib"], comparator: ["gefitinib"], comparatorKind: "active",
};
lung.cohorts.push({ id: "p16-tg-aen", trial: "aeneas", n: 429, description: "AENEAS, all randomised and treated participants in China" });
add(aen, pfs, ["aen-pfs", "aen-pfs-med", "aen-pfs-y1", "aen-pfs-y2"],
  "In AENEAS, people taking aumolertinib went longer without progression than those taking gefitinib.",
  "The trial compared these drugs as first treatment in China for advanced lung cancer with specific EGFR mutations.");
for (const [key, description] of [
  ["ex19", "an EGFR exon 19 deletion"], ["l858r", "the EGFR L858R mutation"],
  ["cns", "central nervous system metastases at entry"], ["no-cns", "no central nervous system metastases at entry"],
]) {
  lung.cohorts.push({ id: prefix + "aen-" + key, trial: "aeneas", containedIn: "p16-tg-aen", description: "AENEAS participants with " + description });
  add(aen, pfs, ["aen-pfs-" + key, "aen-med-" + key],
    `Among AENEAS participants with ${description}, median time without progression was longer with aumolertinib.`,
    "The test compares treatments within this group. The paper gives no interaction test showing that the treatment effect differs between groups.",
    {}, "randomized-subgroup");
}
add(aen, os, ["aen-os"], "Fewer deaths had been recorded with aumolertinib at the preliminary AENEAS analysis.",
  "Follow-up was incomplete and some people switched from gefitinib to aumolertinib.",
  { immature: "Only preliminary death counts were available at this analysis." });
add(aen, orr, ["aen-orr"], "Tumour response rates were similar with aumolertinib and gefitinib in AENEAS.",
  "This measure describes shrinkage and leaves the duration of response open.");
const aenSafety = "The safety analysis included everyone who started treatment. The drugs differed in how long people took them.";
add(aen, ae, ["aen-any", "aen-severe", "aen-serious"], "Severe and serious events occurred at similar rates in both AENEAS groups.", aenSafety);
add(aen, ae, ["aen-rash", "aen-diarrhoea"], "Rash and diarrhoea were less common with aumolertinib than gefitinib in AENEAS.", aenSafety);
add(aen, ae, ["aen-fatal"], "Fatal adverse events occurred in both AENEAS groups.",
  "Investigators judged the deaths unrelated to study treatment or could not determine the cause.");
add(aen, stop, ["aen-stop"], "Fewer people stopped aumolertinib permanently because of adverse events in AENEAS.", aenSafety);
add({ ...aen, intervention: [{ kind: "strategy", id: "either-aeneas-study-drug" }], comparator: [], comparatorKind: "none" },
  ae, ["aen-pooled"], "Almost everyone treated in AENEAS experienced an adverse event.",
  "The pooled rate includes events regardless of their cause.");

// PRESERVE-003. The efficacy comparison excludes the discontinued lower dose.
const pres: Study = {
  situation: { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-later-line"], nsclcHistology: ["squamous"] },
  intervention: ["gotistobart"], comparator: ["docetaxel"], comparatorKind: "active",
};
lung.cohorts.push(
  { id: "p16-tg-pres", trial: "nct05671510", n: 217, description: "PRESERVE-003 nonpivotal stage, all doses and histologies" },
  { id: "p16-tg-pres-sq", trial: "nct05671510", n: 87, containedIn: "p16-tg-pres", description: "Squamous cancers assigned to the selected gotistobart dose or docetaxel" },
  { id: "p16-tg-pres-safety", trial: "nct05671510", containedIn: "p16-tg-pres-sq", description: "Treated squamous cohort, 45 on gotistobart and 41 on docetaxel" },
  { id: "p16-tg-pres-non-sq", trial: "nct05671510", containedIn: "p16-tg-pres", description: "Non-squamous cancers at the selected dose or on docetaxel" },
);
add(pres, os, ["pres-os", "pres-os-med", "pres-os-year"],
  "In the early squamous lung cancer comparison, overall survival favoured gotistobart over docetaxel after chemotherapy and immunotherapy.",
  "This dose selection stage used a nominal test. The confirmatory stage was still underway and more people received subsequent therapy after docetaxel.");
add(pres, pfs, ["pres-pfs", "pres-pfs-med", "pres-pfs-year"],
  "Median time without progression was similar with gotistobart and docetaxel in squamous lung cancer.",
  "Investigators knew which drug each person received and the estimate was uncertain.", { imprecise });
add(pres, orr, ["pres-orr"], "More squamous lung cancers shrank with gotistobart than with docetaxel.",
  "Doctors assessed scans in a small open-label comparison.");
const nonSq: Study = { ...pres, situation: { ...pres.situation, nsclcHistology: ["non-squamous"] } };
const histology = "The report gives a direction without a formal interaction test by tumour type. The monitoring committee advised pausing development for this group.";
add(nonSq, os, ["pres-os-non-sq"], "In non-squamous disease, median overall survival numerically favoured docetaxel over gotistobart.", histology, {}, "randomized-subgroup");
add(nonSq, pfs, ["pres-pfs-non-sq"], "In non-squamous disease, median time without progression numerically favoured docetaxel over gotistobart.", histology, {}, "randomized-subgroup");
const presSafety = "Only treated patients with squamous disease contributed to these safety rates. Investigators assessed whether treatment caused an event.";
add(pres, ae, ["pres-trae", "pres-trae-severe", "pres-severe"], "Severe events were common with both gotistobart and docetaxel.", presSafety);
add(pres, ae, ["pres-serious", "pres-immune", "pres-colitis", "pres-diarrhoea"], "Serious treatment-related events and immune reactions were more common with gotistobart. Bowel inflammation and diarrhoea were among the risks.", presSafety);
add(pres, ae, ["pres-anaemia", "pres-neutrophils"], "Anaemia and reduced neutrophil counts were more common with docetaxel than with gotistobart.", presSafety);
add(pres, stop, ["pres-stop"], "More people stopped gotistobart than docetaxel because of adverse events.", presSafety);

// SKYSCRAPER-01. The primary analysis and safety populations overlap but have different eligibility.
const sky: Study = {
  situation: { cancer: "nsclc", phase: ["metastatic-first-line"], driverAlteration: ["no-egfr-alk"],
    pdl1TumourCells: ["50-or-more"], pdl1Assay: ["22c3"] },
  assay: "PD-L1 IHC 22C3 pharmDx (TPS)",
  intervention: ["tiragolumab", "atezolizumab"], comparator: ["atezolizumab"], comparatorKind: "active",
};
lung.cohorts.push(
  { id: "p16-tg-sky", n: 534, description: "SKYSCRAPER-01, all randomised participants" },
  { id: "p16-tg-sky-pas", n: 521, containedIn: "p16-tg-sky", description: "Primary analysis with high PD-L1 by 22C3", overlapsWith: ["p16-tg-sky-safety"] },
  { id: "p16-tg-sky-safety", n: 530, containedIn: "p16-tg-sky", description: "All treated patients by treatment received, 267 on the combination and 263 on control" },
);
add(sky, os, ["sky-os", "sky-os-med"], "Adding tiragolumab to atezolizumab did not establish an overall survival benefit in advanced lung cancer with high PD-L1.",
  "The difference in medians alone cannot settle whether the combination helps people live longer.", { imprecise });
add(sky, pfs, ["sky-pfs", "sky-pfs-med"], "The initial progression analysis favoured adding tiragolumab but missed the trial’s prespecified threshold.",
  "The trial divided its allowance for false positives between the primary outcomes. The progression test had the stricter threshold.");
add(sky, pfs, ["sky-pfs-update", "sky-pfs-update-med"], "At longer follow-up the difference in time without progression remained uncertain with added tiragolumab.",
  "This later look follows the same people as the planned progression analysis.", { imprecise });
add(sky, orr, ["sky-orr"], "Tumours shrank more often with tiragolumab plus atezolizumab than with atezolizumab alone.",
  "Tumour shrinkage was a secondary outcome.");
const skyGroups = "The authors summarise subgroup findings without a formal test of whether effects differed across groups.";
add(sky, os, ["sky-os-sub"], "The subgroup analyses did not establish a survival advantage from adding tiragolumab.", skyGroups, {}, "randomized-subgroup");
add(sky, pfs, ["sky-pfs-sub"], "Investigators reported that progression estimates favoured adding tiragolumab across key subgroups.", skyGroups, {}, "randomized-subgroup");
const skyTreated: Study = {
  ...sky, situation: { ...sky.situation, pdl1Assay: ["22c3", "sp263"] },
  assay: "PD-L1 IHC 22C3 pharmDx (TPS) or VENTANA SP263 CDx (tumour cells)",
};
const exposure = "The safety groups reflect treatment received. Safety follow-up was longer with the combination.";
add(skyTreated, ae, ["sky-any", "sky-severe", "sky-serious", "sky-fatal"], "Severe events were more frequent with added tiragolumab. Serious and fatal events occurred in both groups.", exposure);
add(skyTreated, ae, ["sky-trae", "sky-trae-severe", "sky-serious-related", "sky-trae-fatal"], "Investigators attributed more severe, serious and fatal events to treatment with the combination.", exposure);
add(skyTreated, ae, ["sky-immune", "sky-immune-severe", "sky-immune-fatal", "sky-steroids"], "Immune reactions and steroid use were more common with added tiragolumab. Both groups had fatal immune reactions.", exposure);
add(skyTreated, ae, ["sky-interrupt"], "Adverse events interrupted dosing more often with added tiragolumab.", exposure);
add(skyTreated, stop, ["sky-stop"], "More people stopped treatment because of adverse events with added tiragolumab.", exposure);

// BOOSTER. The existing abstract rows start at immunotherapy initiation. Only the additional
// randomised comparisons below start at allocation. Modality and biopsy groups were not randomised.
const maintenance = { kind: "strategy", id: "maintenance-immunotherapy" } as const;
const boost: Study = {
  situation: { cancer: "nsclc", phase: ["metastatic-maintenance"], performanceStatus: ["0-1"] },
  intervention: [{ kind: "procedure", id: "lung-lesion-ablation" }, maintenance],
  comparator: [maintenance], comparatorKind: "active",
};
lung.cohorts.push(
  { id: "p16-tg-boost", n: 65, description: "BOOSTER participants randomised after first-line immunotherapy with limited residual disease" },
  { id: "p16-tg-boost-treated", n: 62, containedIn: "p16-tg-boost", description: "BOOSTER after withdrawals, 42 with ablation and 20 without" },
  { id: "p16-tg-boost-ablation", n: 42, containedIn: "p16-tg-boost-treated", description: "BOOSTER participants who received ablation" },
);
const selected = "This additional analysis excluded people who withdrew before treatment. The small trial enrolled only people whose limited residual disease was suitable for ablation.";
add(boost, pfs, ["boost-pfs", "boost-pfs-med"], "Counting from randomisation, time without progression was longer with ablation added to continuing immunotherapy in BOOSTER.", selected);
add(boost, os, ["boost-os", "boost-os-med"], "Overall survival measured from randomisation favoured ablation in BOOSTER, though neither group had reached the median.", selected);
const modality: Study = {
  ...boost, intervention: [{ kind: "procedure", id: "cryoablation" }, maintenance],
  comparator: [{ kind: "procedure", id: "thermal-ablation" }, maintenance],
};
const choice = "Doctors chose the procedure according to lesion characteristics. People receiving heat treatment had larger lung lesions and the tests had no adjustment for multiple comparisons.";
const exploratory = { analysis: "The authors describe the comparison of ablation methods as exploratory." };
add(modality, pfs, ["boost-pfs-modality"], "In BOOSTER, freezing lung lesions was associated with longer time without progression than heating them.", choice, exploratory, "prognostic-association");
add(modality, os, ["boost-os-modality"], "BOOSTER did not establish an overall survival difference between freezing and heating lung lesions.", choice, exploratory, "prognostic-association");
const biopsy: Study = {
  ...boost, intervention: [{ kind: "strategy", id: "negative-biopsy-before-ablation" }],
  comparator: [{ kind: "strategy", id: "positive-biopsy-or-no-ablation" }],
};
const pathology = "This comparison includes people without ablation alongside groups defined by biopsy. It cannot establish whether biopsy findings predict the benefit of ablation.";
add(biopsy, pfs, ["boost-pfs-path"], "Time without progression differed across the negative biopsy, positive biopsy and no ablation groups in BOOSTER.", pathology, {}, "prognostic-association");
add(biopsy, os, ["boost-os-path"], "BOOSTER did not establish an overall survival difference across the biopsy and no ablation groups.", pathology, {}, "prognostic-association");
add(boost, ae, ["boost-fatigue", "boost-fatigue-severe", "boost-pneumonia", "boost-pneumonia-severe"],
  "Both BOOSTER groups had fatigue and pneumonia attributed to immunotherapy, including severe cases.",
  "The small treated groups give limited information about uncommon risks.");
const ablated: Study = { ...boost, comparator: [], comparatorKind: "none" };
const procedure = "BOOSTER is a randomised phase II trial (65 randomised; 42 with ablation and 20 with maintenance immunotherapy alone in the safety set). Procedure-specific ablation complications were reported only among the 42 patients who received ablation, as the control arm did not undergo ablation.";
add(ablated, ae, ["boost-pneumothorax", "boost-pneumothorax-severe"],
  "In the randomised phase II BOOSTER trial (advanced NSCLC with oligo-residual disease after first-line immunotherapy), ablation-related pneumothorax occurred in 15 of 42 patients (35.7%) in the ablation plus maintenance immunotherapy arm, including 1 grade 3 event (2.3%).",
  procedure, {}, "rate-description");
add(ablated, ae, ["boost-effusion"],
  "In the randomised phase II BOOSTER trial (advanced NSCLC with oligo-residual disease after first-line immunotherapy), ablation-related pleural effusion occurred in 10 of 42 patients (23.8%) in the ablation plus maintenance immunotherapy arm, with 0 grade 3 or higher events.",
  procedure, {}, "rate-description");
