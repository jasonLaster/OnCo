// DIRECT included both triple-negative and hormone receptor-positive disease.
// TUXEDO-1 was a single-arm phase II study despite the catalogue classification.
import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { PaperResult } from "@/lib/paper-result";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

type Arm = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay"> & {
  situation: Situation;
};
const arms = {
  tuxedo: {
    situation: {
      cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"],
      cnsMetastasisStatus: ["active-untreated", "active-progressing"],
    },
    intervention: ["trastuzumab-deruxtecan"], comparatorKind: "none",
    regimen: "Trastuzumab deruxtecan after prior trastuzumab and pertuzumab",
    assay: "IHC3+ and/or HER2/neu+ gene amplification",
  },
  direct: {
    situation: {
      cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative", "triple-negative"],
      clinicalStage: ["II", "III"], phase: ["neoadjuvant"],
    },
    intervention: [{ kind: "strategy", id: "fasting-mimicking-diet" }],
    comparator: [{ kind: "strategy", id: "regular-diet" }], comparatorKind: "active",
    regimen: "Fasting mimicking diet versus regular diet during neoadjuvant chemotherapy, with dexamethasone omitted during anthracycline cycles in the diet arm",
  },
  paloma: {
    situation: { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], phase: ["metastatic-first-line"], menopausalStatus: ["postmenopausal"] },
    intervention: ["palbociclib"], comparatorKind: "placebo", regimen: "Palbociclib or placebo added to first-line letrozole",
  },
} satisfies Record<string, Arm>;

const limits = {
  pfs: "Investigators assessed progression in a double-blind trial. The independent central review gave different medians for the same participants.",
  central: "The blinded reviewers evaluated the same trial participants as the investigators. Different assessments can change progression dates.",
  consistency: "The authors describe consistency across subgroups without reporting a formal interaction test in the article text.",
  subsequent: "This exploratory analysis counted death before the next treatment as an event. Multiple testing was unadjusted.",
  selected: "This comparison is restricted to patients who received another systemic treatment. Their next treatment was chosen after randomisation.",
  allCause: "These events were recorded during treatment and shortly afterwards regardless of cause. Only patients who started study therapy contributed.",
  neutropenia: "This update includes neutropenia of any severity. It does not measure the frequency of fever with neutropenia.",
  oneArm: "The authors give a rate for the palbociclib and letrozole group here without a corresponding placebo rate.",
  missing: "More women in the placebo group were lost to survival follow-up or withdrew consent, which limits the comparison.",
  recovery: "Recovery of missing outcomes reduced the imbalance in follow-up. Some survival outcomes remained unknown in both groups.",
  discontinued: "Treatment could end for reasons other than toxicity. This count includes discontinuation for any reason.",
  later: "The denominator includes only women who stopped study treatment. Subsequent therapy was chosen after randomisation.",
  crossover: "More patients assigned placebo received a later CDK inhibitor, which may affect the comparison of overall survival.",
  chemo: "The timing of chemotherapy can reflect later treatment choices and deaths before chemotherapy as well as disease progression.",
  censor: "This sensitivity analysis censors deaths before chemotherapy. Its estimate depends on how those deaths relate to the likelihood of starting chemotherapy.",
  brain: "Participants had active brain metastases without an immediate need for local treatment. This limits generalisation to people needing urgent local care.",
  pp: "The per-protocol analysis excluded the participant found to have dural metastasis on restaging.",
  extracranial: "Only patients with measurable disease outside the brain contributed to this estimate.",
  short: "Follow-up was short and the upper confidence limit for median progression-free survival was not recorded.",
  survival: "Few deaths had occurred. Longer follow-up was needed to estimate median survival.",
  posthoc: "Prior local treatment was not assigned at random. The comparison was post hoc and does not establish a treatment interaction.",
  small: "A few events can substantially change a rate in this small study, which excluded clinically significant heart and lung disease.",
  sepsis: "The fatal infection occurred on treatment. Timing alone cannot establish that the drug caused the death.",
  pneumonitis: "The trial excluded participants with some pre-existing lung conditions, limiting applicability to higher-risk patients.",
  serious: "Some participants experienced several serious events. This count describes people affected.",
  dose: "Dose reductions could reflect toxicity or participant preference. This count cannot establish the effect of reducing the dose.",
  design: "The phase III comparison was abandoned after low response rates and poor adherence in phase II.",
  uncertain: "The confidence interval includes both lower and higher odds of response. The planned phase III study did not proceed.",
  imaging: "Response on imaging was a secondary endpoint. At surgery the study found no significant difference in complete pathological response.",
  discordance: "The text and table give conflicting severe toxicity percentages. The counts here follow the table, which lists participants and denominators by arm.",
  fever: "There were few cases of neutropenic fever, leaving substantial uncertainty about the risk in either group.",
  steroid: "Dexamethasone use during anthracycline chemotherapy differed between groups, limiting attribution to diet alone.",
  adherence: "Adherence was determined during treatment, so this comparison loses the protection of randomisation.",
  compliance: "Dislike of the diet limited adherence. Outcomes among those who continued may differ from those who stopped.",
  delay: "The reported delays had different causes, including infection and ventricular dysfunction.",
};

type Row = [result: string, arm: keyof typeof arms, endpoint: Endpoint, statement: string, limit: keyof typeof limits];
const tuxedoRows: Row[] = [
  ["p33-tuxedo-orr", "tuxedo", "objective-response", "In TUXEDO-1, 11 of 15 participants had an intracranial response to trastuzumab deruxtecan.", "brain"],
  ["p33-tuxedo-cr", "tuxedo", "complete-response", "Two of 15 participants had a complete intracranial response.", "brain"],
  ["p33-tuxedo-orr-pp", "tuxedo", "objective-response", "Among participants with parenchymal brain metastases, 11 of 14 had an intracranial response.", "pp"],
  ["p33-tuxedo-extracranial", "tuxedo", "objective-response", "Among eight participants with measurable disease outside the brain, five had a partial response.", "extracranial"],
  ["p33-tuxedo-pfs", "tuxedo", "progression-free-survival", "Median progression-free survival from study entry was 14 months.", "short"],
  ["p33-tuxedo-os", "tuxedo", "overall-survival", "Median overall survival had not been reached after a median follow-up of 12 months.", "survival"],
  ["p33-tuxedo-prior", "tuxedo", "objective-response", "In the post hoc analysis, intracranial response was 100% for newly diagnosed brain metastases and 66.7% after progression despite local treatment.", "posthoc"],
  ["p33-tuxedo-anaemia", "tuxedo", "adverse-event", "Grade 3 anaemia occurred in 1 of 15 participants receiving trastuzumab deruxtecan.", "small"],
  ["p33-tuxedo-ejection", "tuxedo", "adverse-event", "Grade 3 decreased ejection fraction occurred in 1 of 15 participants receiving trastuzumab deruxtecan.", "small"],
  ["p33-tuxedo-diarrhoea", "tuxedo", "adverse-event", "Grade 3 diarrhoea occurred in 1 of 15 participants receiving trastuzumab deruxtecan.", "small"],
  ["p33-tuxedo-fatigue", "tuxedo", "adverse-event", "Grade 3 fatigue occurred in 2 of 15 participants receiving trastuzumab deruxtecan.", "small"],
  ["p33-tuxedo-uti", "tuxedo", "adverse-event", "Grade 3 urinary tract infection occurred in 1 of 15 participants receiving trastuzumab deruxtecan.", "small"],
  ["p33-tuxedo-dyspnoea", "tuxedo", "adverse-event", "Grade 3 shortness of breath occurred in 1 of 15 participants receiving trastuzumab deruxtecan.", "small"],
  ["p33-tuxedo-sepsis", "tuxedo", "adverse-event", "Grade 5 sepsis occurred in 1 of 15 participants receiving trastuzumab deruxtecan.", "sepsis"],
  ["p33-tuxedo-pneumonitis", "tuxedo", "adverse-event", "Grade 2 pneumonitis occurred in 1 of 15 participants receiving trastuzumab deruxtecan.", "pneumonitis"],
  ["p33-tuxedo-sae", "tuxedo", "adverse-event", "Four of 15 participants experienced serious adverse events.", "serious"],
  ["p33-tuxedo-once", "tuxedo", "treatment-received", "Five of 15 participants had one dose reduction.", "dose"],
  ["p33-tuxedo-twice", "tuxedo", "treatment-received", "Four of 15 participants required two dose reductions.", "dose"],
  ["p33-tuxedo-delay", "tuxedo", "treatment-received", "Three of 15 participants needed treatment delays.", "delay"],
];

const directRows: Row[] = [
  ["p33-direct-pcr", "direct", "pathologic-complete-response", "In DIRECT, pathological complete response was 10.8% with the fasting mimicking diet and 12.7% with the regular diet.", "design"],
  ["p33-direct-pcr-or", "direct", "pathologic-complete-response", "The trial found no significant difference in pathological complete response between diets.", "uncertain"],
  ["p33-direct-imaging-unadjusted", "direct", "objective-response", "The unadjusted odds of a complete or partial response on imaging were higher with the fasting mimicking diet.", "imaging"],
  ["p33-direct-imaging-adjusted", "direct", "objective-response", "After adjustment, the odds ratio for a response on imaging with the fasting mimicking diet versus regular diet was 3.168.", "imaging"],
  ["p33-direct-severe", "direct", "adverse-event", "The safety table reports severe toxicity in 31 of 65 patients assigned the fasting mimicking diet and 36 of 64 controls.", "discordance"],
  ["p33-direct-fever", "direct", "adverse-event", "Severe neutropenic fever occurred in five patients in each diet group.", "fever"],
  ["p33-direct-neutropenia", "direct", "adverse-event", "Severe neutropenia occurred in 19 of 65 patients assigned the fasting mimicking diet and 18 of 64 controls.", "steroid"],
  ["p33-direct-stop", "direct", "treatment-discontinuation", "Chemotherapy was discontinued in 27.7% with the fasting mimicking diet and 23.8% with regular diet.", "steroid"],
  ["p33-direct-pp-pcr", "direct", "pathologic-complete-response", "Among adherent participants, pathological complete response was 13.6% with the fasting mimicking diet and 12.1% with regular diet.", "adherence"],
  ["p33-direct-pp-or", "direct", "pathologic-complete-response", "The per-protocol comparison of pathological complete response was imprecise and included the possibility of no difference.", "adherence"],
  ["p33-direct-four", "direct", "treatment-received", "Only 22 of 65 participants assigned the fasting mimicking diet followed it for at least four cycles.", "compliance"],
  ["p33-direct-all", "direct", "treatment-received", "Only 20.0% of participants assigned the fasting mimicking diet adhered during all chemotherapy cycles.", "compliance"],
];

const palomaRows: Row[] = [
  ["p33-pal-local", "paloma", "progression-free-survival", "Investigators estimated median progression-free survival of 27.6 months with palbociclib plus letrozole and 14.5 months with placebo plus letrozole.", "pfs"],
  ["p33-pal-central", "paloma", "progression-free-survival", "Blinded review estimated median progression-free survival of 35.7 months with palbociclib and 19.5 months with placebo, each added to letrozole.", "central"],
  ["p33-pal-central-hr", "paloma", "progression-free-survival", "Blinded review found a lower hazard of progression or death with palbociclib plus letrozole than with placebo plus letrozole.", "central"],
  ["p33-pal-prior", "paloma", "progression-free-survival", "The authors described similar progression-free survival benefit with and without prior endocrine therapy.", "consistency"],
  ["p33-pal-next", "paloma", "time-to-treatment", "Median time to the next systemic treatment or death was 28.0 months with palbociclib and 17.7 months with placebo.", "subsequent"],
  ["p33-pal-second", "paloma", "time-to-treatment", "Median time to a second subsequent systemic treatment or death was 38.8 months with palbociclib and 28.8 months with placebo.", "subsequent"],
  ["p33-pal-endocrine", "paloma", "treatment-received", "Endocrine therapy was the next treatment for 60.8% of subsequent therapy recipients in the palbociclib group and 58% in the placebo group.", "selected"],
  ["p33-pal-chemo", "paloma", "treatment-received", "Chemotherapy was the next treatment for 36.6% of subsequent therapy recipients in the palbociclib group and 34% in the placebo group.", "selected"],
  ["p33-pal-discontinuation", "paloma", "treatment-discontinuation", "Adverse events led to permanent discontinuation in 12.2% with palbociclib and 5.9% with placebo.", "allCause"],
  ["p33-pal-febrile", "paloma", "adverse-event", "Febrile neutropenia was reported in 2.0% of patients receiving palbociclib with letrozole.", "oneArm"],
  ["p33-pal-neutropenia-stop", "paloma", "treatment-discontinuation", "Neutropenia led to permanent discontinuation in 1.8% of patients receiving palbociclib with letrozole.", "oneArm"],
  ["p33-pal-serious", "paloma", "adverse-event", "Serious adverse events occurred in 23.6% with palbociclib and 15.3% with placebo.", "allCause"],
  ["p33-pal-infections", "paloma", "adverse-event", "Serious infections occurred in 5.2% with palbociclib and 4.1% with placebo.", "allCause"],
  ["p33-os-median", "paloma", "overall-survival", "Median survival was 53.9 months with palbociclib plus letrozole and 51.2 months with placebo plus letrozole, with no statistically significant difference.", "missing"],
  ["p33-os-deaths", "paloma", "overall-survival", "The final survival analysis recorded 273 deaths among 444 women assigned palbociclib and 132 among 222 assigned placebo.", "missing"],
  ["p33-os-recovered", "paloma", "overall-survival", "After recovery of missing outcomes, median survival was 53.8 months with palbociclib and 49.8 months with placebo, still without a statistically significant difference.", "recovery"],
  ["p33-os-discontinued", "paloma", "treatment-discontinuation", "By the final survival analysis, 89.9% assigned palbociclib and 97.7% assigned placebo had discontinued study treatment.", "discontinued"],
  ["p33-os-later", "paloma", "treatment-received", "After stopping study treatment, 80.7% in the palbociclib group and 87.6% in the placebo group received further systemic therapy.", "later"],
  ["p33-os-et", "paloma", "treatment-received", "After stopping study treatment, 65.7% in the palbociclib group and 74.2% in the placebo group received endocrine therapy.", "later"],
  ["p33-os-ct", "paloma", "treatment-received", "After stopping study treatment, 55.4% in the palbociclib group and 61.8% in the placebo group received chemotherapy.", "later"],
  ["p33-os-cdk", "paloma", "treatment-received", "After stopping study treatment, 11.8% in the palbociclib group and 26.7% in the placebo group received a CDK inhibitor.", "crossover"],
  ["p33-os-chemo-median", "paloma", "time-to-treatment", "Median time to first subsequent chemotherapy was 38.1 months with palbociclib and 29.8 months with placebo.", "chemo"],
  ["p33-os-chemo-hr", "paloma", "time-to-treatment", "Time to first subsequent chemotherapy favoured palbociclib over placebo, with a hazard ratio of 0.73.", "chemo"],
  ["p33-os-censor-median", "paloma", "time-to-treatment", "When deaths before chemotherapy were censored, median time to chemotherapy was 53.0 months with palbociclib and 36.1 months with placebo.", "censor"],
  ["p33-os-censor-hr", "paloma", "time-to-treatment", "With deaths before chemotherapy censored, the hazard ratio for starting chemotherapy with palbociclib versus placebo was 0.68.", "censor"],
  ["p33-os-neutropenia", "paloma", "adverse-event", "In PALOMA-2, neutropenia with palbociclib was reported in 81.8% at extended follow-up and 82.2% at the final survival analysis, versus 6.3% with placebo at both analyses.", "neutropenia"],
];

const tuxedoCohorts: SliceAddition["cohorts"] = [
  { id: "p33-tuxedo-itt", trial: "tuxedo-1", n: 15, description: "TUXEDO-1 participants who received trastuzumab deruxtecan, including the participant with dural metastasis" },
  { id: "p33-tuxedo-pp", trial: "tuxedo-1", n: 14, containedIn: "p33-tuxedo-itt", description: "TUXEDO-1 participants with parenchymal brain metastases" },
  { id: "p33-tuxedo-measurable", trial: "tuxedo-1", n: 8, containedIn: "p33-tuxedo-pp", description: "TUXEDO-1 participants with measurable extracranial disease at entry" },
];

// DIRECT (NCT02126449) has a paper but no separate trial entity.
const directCohorts: SliceAddition["cohorts"] = [
  { id: "p33-direct-randomised", n: 131, description: "DIRECT, women randomised before neoadjuvant chemotherapy for HER2-negative breast cancer" },
  { id: "p33-direct-analysed", n: 129, containedIn: "p33-direct-randomised", description: "DIRECT analysis population after one withdrawal of consent and one exclusion for metastatic disease" },
  { id: "p33-direct-compliant", containedIn: "p33-direct-analysed", description: "DIRECT participants who followed the diet for at least half the cycles and controls who did not fast" },
];

const palomaCohorts: SliceAddition["cohorts"] = [
  { id: "p33-pal-safety", trial: "paloma-2", containedIn: "mhrpos-pal2", description: "PALOMA-2 participants who started study treatment" },
  { id: "p33-pal-stopped", trial: "paloma-2", containedIn: "mhrpos-pal2", description: "Women who stopped study treatment by the final PALOMA-2 survival analysis" },
  { id: "p33-pal-recipients", trial: "paloma-2", containedIn: "p33-pal-stopped", description: "Women who had received subsequent systemic therapy by the extended PALOMA-2 progression analysis" },
];

/** Both PALOMA-2 reports share the original randomised cohort. The later
 * neutropenia estimate updates the early one, so cite both on one claim. */
export function pool33BreastBackfill(name: string, papers: Record<string, PaperResult[]>): SliceAddition | undefined {
  const group = name === "metastatic-her2" ? { pmids: ["35941372"], cohorts: tuxedoCohorts, rows: tuxedoRows }
    : name === "tnbc-residual" ? { pmids: ["32576828"], cohorts: directCohorts, rows: directRows }
    : name === "metastatic-hrpos" ? { pmids: ["30632023", "38252901"], cohorts: palomaCohorts, rows: palomaRows }
    : undefined;
  if (!group) return;
  const results = new Map(group.pmids.flatMap(pmid => papers[pmid]).map(r => ["id" in r ? r.id : undefined, r]));
  const slice: SliceAddition = { cohorts: group.cohorts, bindings: [], claims: [], defeaters: [] };
  for (const [result, arm, endpoint, statement, limit] of group.rows) {
    const r = results.get(result);
    if (!r || !("endpointType" in r)) throw new Error(`Missing clinical result ${result}`);
    const { situation, ...treatment }: Arm = arms[arm];
    slice.bindings.push({ result, endpoint, population: situation, ...treatment });
    const id = result + "-claim";
    const safety = r.endpointType === "safety";
    const kind: ClaimInput["kind"] = safety ? "safety"
      : r.kind === "reported-percentage" || r.kind === "observed-proportion" || r.kind === "landmark-rate" ? "rate" : "effect";
    const descriptive = safety || endpoint === "treatment-received" || endpoint === "treatment-discontinuation" || r.analysisSet === "per-protocol";
    const single = arm === "tuxedo";
    const inference = single ? "single-arm" : r.groupBasis === "received-treatment" ? "observational-comparison"
      : descriptive ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison";
    const applicability: Record<string, string> = {};
    if (r.analysis === "exploratory" || r.analysis === "post-hoc") applicability.analysis = limits[limit];
    if (r.maturity?.final === false) applicability.immature = limits[limit];
    if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = r.analysis === "post-hoc" ? limits.posthoc : "The report does not establish prespecification of this subgroup analysis.";
    if (kind === "effect" && r.groupBasis === "received-treatment") applicability.confounded = limits.adherence;
    if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
      applicability.imprecise = "The confidence interval includes no effect and allows both benefit and harm.";
    }
    const evidence: NonNullable<ClaimInput["evidence"]> = [{ result, direction: "supports", inference, applicability }];
    if (r.supersedes) {
      slice.bindings.push({ result: r.supersedes, endpoint, population: situation, ...treatment });
      evidence.push({
        result: r.supersedes, direction: "supports", inference: "rate-description",
        applicability: { superseded: "The final survival report updates the earlier safety analysis." },
        overlapNote: "Both measurements describe neutropenia in the same PALOMA-2 trial.",
      });
    }
    slice.claims.push({
      id, kind, statement, situation, outcome: { endpoint, timeOrigin: r.timeOrigin },
      intervention: treatment.intervention, comparator: treatment.comparator, regimen: treatment.regimen, assay: treatment.assay,
      evidence,
    });
    slice.defeaters.push({
      id: result + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: single ? "The trial had no control arm. " + limits[limit] : limits[limit],
    });
  }
  return slice;
}
