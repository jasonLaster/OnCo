import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import { db09, tdxd, thp, triplet } from "./bindings";
import { active, firstClear, firstInactive, later, laterInactive, metastatic, stable, untreated } from "./situations";

const post = "mher2-no-post-tdxd-randomization";
const headToHead = "mher2-no-active-head-to-head";
const climbPrior = ["trastuzumab", "pertuzumab", "trastuzumab-emtansine"];
const activeOptions = ["mher2-tucatinib-untreated", "mher2-tucatinib-progressing"];
const climbSurvival = { claim: "mher2-climb-os", summary: "Survival improved in the full HER2CLIMB population, which included people with and without brain metastases." };
const activeArguments = [
  climbSurvival,
  { claim: "mher2-active-cns", summary: "Exploratory benefit for progression in the brain or death when immediate local treatment was unnecessary." },
  { claim: "mher2-active-os", summary: "Survival also favoured tucatinib in the combined active subgroup." },
];
const stableArguments = [
  climbSurvival,
  { claim: "mher2-stable-cns", summary: "Longer time to brain progression or death in the stable subgroup." },
];

// requiresPrior is conjunctive. Keep the two common taxane histories separate
// so a path through CLEOPATRA does not also require paclitaxel.
const secondLine: DecisionOptionInput[] = ["docetaxel", "paclitaxel"].map(taxane => ({
  id: `mher2-tdxd-after-${taxane}`, label: `T-DXd after trastuzumab and ${taxane}, without a prior HER2 antibody-drug conjugate`,
  intervention: tdxd, requiresPrior: ["trastuzumab", taxane], appliesTo: laterInactive,
  argumentsFor: [
    { claim: "mher2-db03-pfs", summary: "Longer progression-free survival than T-DM1 after trastuzumab and a taxane." },
    { claim: "mher2-db03-os", summary: "Longer survival in the same trial. Prior HER2 antibody-drug conjugates were excluded." },
    { claim: "mher2-db03-median", summary: "Median overall survival remained longer with T-DXd in the exploratory follow-up update." },
  ],
  argumentsAgainst: [{ claim: "mher2-db03-ild", summary: "Lung inflammation was more common with T-DXd." }],
  conflictsWith: [taxane === "docetaxel" ? "mher2-tdxd-after-paclitaxel" : "mher2-tdxd-after-docetaxel", "mher2-tucatinib-clear", "mher2-tucatinib-stable", "mher2-after-tdxd"],
}));

// Each evaluation covers one treatment decision. Reassess CNS disease and
// pass the actual drug history to validatePlan when the next line starts.
export const decisions: DecisionModelInput[] = [{
  id: "metastatic-her2-decision",
  title: "Systemic treatment for HER2-positive metastatic breast cancer by prior therapy and brain metastasis status",
  situation: metastatic,
  options: [
    {
      id: "mher2-thp", label: "First-line docetaxel, trastuzumab and pertuzumab", appliesTo: firstClear, intervention: thp,
      argumentsFor: [
        { claim: "mher2-thp-pfs", summary: "Pertuzumab delayed progression compared with trastuzumab and docetaxel alone." },
        { claim: "mher2-thp-os", summary: "The survival difference persisted at eight years." },
      ],
      argumentsAgainst: [{ claim: "mher2-db09-pfs", summary: "T-DXd plus pertuzumab delayed progression longer than the taxane-based regimen in DESTINY-Breast09." }],
      conflictsWith: ["mher2-tdxd-pertuzumab"],
    },
    {
      id: "mher2-tdxd-pertuzumab", label: "First-line T-DXd plus pertuzumab", appliesTo: firstInactive, intervention: db09.intervention,
      argumentsFor: [{ claim: "mher2-db09-pfs", summary: "Longer progression-free survival at interim analysis. This comparison does not establish longer overall survival." }],
      argumentsAgainst: [{ claim: "mher2-db09-ild", summary: "Lung inflammation occurred more often and included fatal cases." }],
      uncertainties: [post], conflictsWith: ["mher2-thp"],
    },
    ...secondLine,
    {
      id: "mher2-tdxd-active", label: "T-DXd after prior HER2 therapy for active lesions without an immediate need for local treatment",
      appliesTo: active, intervention: tdxd, requiresPrior: ["trastuzumab"],
      argumentsFor: [
        { claim: "mher2-db12-active", summary: "Prospective single-arm outcomes for untreated or progressing lesions." },
        { claim: "mher2-db12-brain", summary: "The full cohort also includes stable disease and shares patients with this subgroup." },
      ],
      argumentsAgainst: [{ claim: "mher2-db12-ild", summary: "Investigators reported fatal lung inflammation in the broader brain metastasis cohort." }],
      uncertainties: [headToHead], conflictsWith: [...activeOptions, "mher2-after-tdxd"],
    },
    {
      id: "mher2-tucatinib-clear", label: "Tucatinib, trastuzumab and capecitabine after T-DM1 without brain metastases",
      appliesTo: { ...later, cnsMetastasisStatus: ["none"] }, intervention: triplet, requiresPrior: climbPrior,
      argumentsFor: [
        { claim: "mher2-climb-pfs", summary: "Delayed progression across HER2CLIMB, which included patients with and without brain metastases." },
        climbSurvival,
        { claim: "mher2-active-os", summary: "An exploratory analysis also favoured tucatinib in active brain metastases. This cannot quantify benefit without brain metastases." },
        { claim: "mher2-untreated-os", summary: "Longer median survival in the untreated subset comes from the same active brain metastasis group." },
      ],
      argumentsAgainst: [
        { claim: "mher2-stable-os", summary: "Survival was inconclusive in the separate stable brain metastasis subgroup. That result cannot establish benefit here." },
      ],
      conflictsWith: ["mher2-after-tdxd"],
    },
    {
      id: "mher2-tucatinib-stable", label: "Tucatinib, trastuzumab and capecitabine after T-DM1 with stable brain metastases",
      appliesTo: stable, intervention: triplet, requiresPrior: climbPrior, argumentsFor: stableArguments,
      argumentsAgainst: [{ claim: "mher2-stable-os", summary: "The stable subgroup alone cannot establish a survival difference." }],
      conflictsWith: ["mher2-after-tdxd"],
    },
    {
      id: activeOptions[0], label: "Tucatinib, trastuzumab and capecitabine after T-DM1 with untreated lesions not requiring immediate local therapy",
      appliesTo: untreated, intervention: triplet, requiresPrior: climbPrior,
      argumentsFor: [
        ...activeArguments,
        { claim: "mher2-untreated-cns", summary: "Untreated-only medians come from a subset of the active group." },
        { claim: "mher2-untreated-os", summary: "Survival in this small nested subset is exploratory." },
      ],
      uncertainties: [headToHead], conflictsWith: ["mher2-tdxd-active", "mher2-after-tdxd"],
    },
    {
      id: activeOptions[1], label: "Tucatinib, trastuzumab and capecitabine after T-DM1 with progression after local therapy and no need for immediate retreatment",
      appliesTo: { ...later, cnsMetastasisStatus: ["active-progressing"] }, intervention: triplet, requiresPrior: climbPrior,
      argumentsFor: [
        ...activeArguments,
        { claim: "mher2-untreated-os", summary: "The combined active group includes untreated lesions. The longer median survival in that subset cannot establish benefit after progression on local therapy." },
      ],
      uncertainties: [headToHead], conflictsWith: ["mher2-tdxd-active", "mher2-after-tdxd"],
    },
    {
      id: "mher2-after-tdxd", label: "Tucatinib, trastuzumab and capecitabine after T-DXd exposure",
      appliesTo: later, intervention: triplet, requiresPrior: tdxd,
      argumentsFor: [{ claim: "mher2-post-tdxd", summary: "A French cohort describes this sequence. HER2CLIMB does not supply a randomized effect after T-DXd." }],
      uncertainties: [post],
    },
  ],
}];
