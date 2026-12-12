import type { ClaimInput, Cohort, Defeater, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { later, proficient } from "./gynae-endometrial-cervical/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { advanced } from "./metastatic-nsclc/bindings";
import { ALK, HIGH, NEGATIVE, NEITHER } from "./metastatic-nsclc/situations";
import { her2Expressing, her2High } from "./ovarian-recurrent/situations";
import { confirm } from "./pleural-mesothelioma/situations";

// Full text of six open-access papers: MYSTIC (PMC7146551), eXalt3 (PMC8414368), EXCLAIM-2 (PMC12054980), CONFIRM
// (PMC8560642), the gynaecological cohorts of DESTINY-PanTumor02 (PMC13226093) and the final KEYNOTE-775 report
// (PMC10414727).

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;
type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Line["applicability"];

const ae = "adverse-event", stop = "treatment-discontinuation", os = "overall-survival", pfs = "progression-free-survival";
const orr = "objective-response", cr = "complete-response", cns = "cns-recurrence", qol = "quality-of-life";

const imprecise = "The confidence interval includes both benefit and harm.";
const exploratory = "An exploratory analysis, so it suggests a question rather than settling one.";
const immature = "An interim or preliminary analysis; later follow-up can change the figure.";
const unplanned = "The paper does not state that this subgroup was planned before the data were seen.";

const empty = (): SliceAddition => ({ claims: [], bindings: [], cohorts: [], defeaters: [] });
const lung = empty(), meso = empty(), ovarian = empty(), gynae = empty();

interface Options {
  endpoint: Endpoint;
  /** How the lines support the claim; a randomized comparison unless said otherwise. */
  inference?: Line["inference"];
  /** Applicability notes shared by every line, then by the line for one result. */
  notes?: Notes;
  by?: Record<string, Notes>;
  /** A result that measured a different endpoint from the claim's; its note says so. */
  measured?: Record<string, Endpoint>;
  kind?: ClaimInput["kind"];
}

/** One claim, its bindings and its stated limit. `results` are ids without the `ft26-` prefix. */
function add(slice: SliceAddition, situation: Situation, arms: Arms, key: string, results: string[],
  statement: string, limit: string, { endpoint, inference = "randomized-comparison", notes = {}, by = {}, measured = {}, kind }: Options) {
  const id = `ft26-${key}-claim`;
  const safety = endpoint === ae || endpoint === stop;
  const single = inference === "single-arm";
  const evidence: Line[] = results.map((result, i) => ({
    result: `ft26-${result}`, direction: "supports", inference,
    applicability: { ...notes, ...by[result] },
    ...(i ? { overlapNote: "The same patients as the first line, measured another way." } : {}),
  }));
  for (const result of results) slice.bindings.push({ result: `ft26-${result}`, population: situation, endpoint: measured[result] ?? endpoint, ...arms });
  slice.claims.push({
    id, statement, situation, kind: kind ?? (safety ? "safety" : single ? "rate" : "effect"),
    intervention: arms.intervention, comparator: arms.comparator, regimen: arms.regimen, assay: arms.assay,
    outcome: safety || single || inference === "rate-description" ? { endpoint } : { endpoint, timeOrigin: "randomization" },
    evidence,
  });
  const basis = { result: evidence[0].result! };
  slice.defeaters.push({ id: `ft26-${key}-limit`, target: { claim: id }, basis, statement: limit, kind: "undercutting", status: "residual" });
  if (single) slice.defeaters.push({
    id: `ft26-${key}-no-control`, target: { claim: id }, basis, kind: "undercutting", status: "open",
    statement: "This was a single group with no control arm, so it cannot show how the drug compares with other treatment.",
  });
}

const cohort = (slice: SliceAddition, id: string, trial: string, description: string, containedIn?: string, n?: number) =>
  slice.cohorts.push({ id, trial, description, ...(containedIn ? { containedIn } : {}), ...(n ? { n } : {}) } satisfies Cohort);

// ---------------------------------------------------------------- MYSTIC: first-line durvalumab, with or without tremelimumab
const mystic = "nct02453282";
cohort(lung, "ft26-mystic-itt", mystic, "MYSTIC, all randomised patients with untreated stage IV non-small cell lung cancer", undefined, 1118);
cohort(lung, "ft26-mystic-pdl1-25", mystic, "MYSTIC patients with PD-L1 on 25% or more of tumour cells", "ft26-mystic-itt", 488);
cohort(lung, "ft26-mystic-treated", mystic, "MYSTIC patients who received study treatment", "ft26-mystic-itt");
cohort(lung, "ft26-mystic-under1", mystic, "MYSTIC patients with PD-L1 on less than 1% of tumour cells", "ft26-mystic-itt");
cohort(lung, "ft26-mystic-25to49", mystic, "MYSTIC patients with PD-L1 on 25 to 49% of tumour cells", "ft26-mystic-pdl1-25");
cohort(lung, "ft26-mystic-50", mystic, "MYSTIC patients with PD-L1 on 50% or more of tumour cells", "ft26-mystic-pdl1-25");
cohort(lung, "ft26-mystic-btmb-high", mystic, "MYSTIC patients with a blood tumour mutational burden of 20 or more mutations per megabase", "ft26-mystic-itt");
cohort(lung, "ft26-mystic-btmb-low", mystic, "MYSTIC patients with a blood tumour mutational burden below 20 mutations per megabase", "ft26-mystic-itt");

const chemo = { kind: "strategy", id: "platinum-doublet-chemotherapy" } as const;
const sp263 = "PD-L1 IHC VENTANA SP263 (tumour cells)";
const durva: Arms = { intervention: ["durvalumab"], comparator: [chemo], comparatorKind: "active", assay: sp263 };
const durvaTreme: Arms = { ...durva, intervention: ["durvalumab", "tremelimumab"] };
const stageIV: Situation = { ...NEITHER, performanceStatus: ["0-1"] };
const under1: Situation = { ...NEGATIVE, performanceStatus: ["0-1"] };
const over50: Situation = { ...HIGH, performanceStatus: ["0-1"] };
const cutLimit = "The situation record cannot express the PD-L1 cut used here, so these figures apply only to tumours at or above it.";

add(lung, stageIV, durva, "mystic-d-os", ["mystic-os-d", "mystic-os-d-median", "mystic-os-d-24m"],
  "In advanced lung cancer with PD-L1 on 25% or more of tumour cells, first-line durvalumab did not significantly lengthen survival compared with platinum chemotherapy.",
  cutLimit, { endpoint: os, by: { "mystic-os-d": { imprecise } } });
add(lung, stageIV, durvaTreme, "mystic-dt-os", ["mystic-os-dt"],
  "Adding tremelimumab to durvalumab did not significantly lengthen survival over platinum chemotherapy when PD-L1 was on at least a quarter of tumour cells.",
  cutLimit, { endpoint: os, notes: { imprecise } });
add(lung, stageIV, durvaTreme, "mystic-dt-pfs", ["mystic-pfs-dt"],
  "Durvalumab plus tremelimumab did not delay progression compared with platinum chemotherapy when PD-L1 was on at least a quarter of tumour cells.",
  cutLimit, { endpoint: pfs, notes: { imprecise } });
add(lung, stageIV, durva, "mystic-itt-d-os", ["mystic-os-itt-d"],
  "Across all randomised patients, whatever the PD-L1 level, durvalumab alone showed no clear survival difference from platinum chemotherapy.",
  "This comparison was not a primary endpoint of the trial.", { endpoint: os, notes: { imprecise } });
add(lung, stageIV, durvaTreme, "mystic-itt-dt-os", ["mystic-os-itt-dt"],
  "Across all randomised patients, whatever the PD-L1 level, durvalumab plus tremelimumab showed no clear survival difference from platinum chemotherapy.",
  "A secondary endpoint, outside the trial's controlled tests.", { endpoint: os, notes: { imprecise } });
add(lung, under1, durva, "mystic-under1-os", ["mystic-os-under1-d"],
  "When PD-L1 was on less than 1% of tumour cells, durvalumab showed no survival advantage over chemotherapy.",
  "One of several PD-L1 groups, with no reported test that the groups differ.",
  { endpoint: os, inference: "randomized-subgroup", notes: { imprecise } });
add(lung, stageIV, durva, "mystic-25to49-os", ["mystic-os-25to49-d"],
  "When PD-L1 was on 25 to 49% of tumour cells, the survival difference between durvalumab and chemotherapy was uncertain.",
  "A small group, with no reported test that the PD-L1 groups differ.",
  { endpoint: os, inference: "randomized-subgroup", notes: { imprecise, subgroup: unplanned } });
add(lung, over50, durva, "mystic-50-os", ["mystic-os-50-d"],
  "When PD-L1 was on 50% or more of tumour cells, the estimate favoured durvalumab for survival but did not exclude no difference.",
  "One of several PD-L1 groups, with no reported test that the groups differ.",
  { endpoint: os, inference: "randomized-subgroup", notes: { imprecise } });
add(lung, stageIV, durvaTreme, "mystic-btmb-high-os", ["mystic-btmb-high-os", "mystic-btmb-high-24m"],
  "In an exploratory analysis, people with 20 or more mutations per megabase in a blood test had longer survival on durvalumab plus tremelimumab than on chemotherapy.",
  "The blood test cut-off was chosen using this trial's own data, so it needs testing in a separate trial before use.",
  { endpoint: os, inference: "randomized-subgroup", notes: { analysis: exploratory, subgroup: unplanned } });
add(lung, stageIV, durvaTreme, "mystic-btmb-low-os", ["mystic-btmb-low-os"],
  "In the same exploratory analysis, people below 20 mutations per megabase showed no survival advantage from durvalumab plus tremelimumab.",
  "No formal test that the two blood test groups differ was reported.",
  { endpoint: os, inference: "randomized-subgroup", notes: { imprecise, analysis: exploratory, subgroup: unplanned } });

const openLabel = "The trial was not blinded, and treatment lengths differed between the groups.";
const safetyRate = { endpoint: ae, inference: "rate-description" } as const;
const stopRate = { endpoint: stop, inference: "rate-description" } as const;
add(lung, stageIV, durva, "mystic-d-severe", ["mystic-d-trae", "mystic-d-anemia", "mystic-d-neutropenia"],
  "Durvalumab alone caused fewer severe treatment-related side effects than chemotherapy, including less severe anaemia and low neutrophil counts.",
  openLabel, safetyRate);
add(lung, stageIV, durva, "mystic-d-immune", ["mystic-d-immune"],
  "Severe immune-related side effects were more common with durvalumab than with chemotherapy.", openLabel, safetyRate);
add(lung, stageIV, durva, "mystic-d-serious", ["mystic-d-serious"],
  "Serious treatment-related side effects were less common with durvalumab than with chemotherapy.", openLabel, safetyRate);
add(lung, stageIV, durva, "mystic-d-stop", ["mystic-d-stop"],
  "Fewer people stopped durvalumab than chemotherapy because of treatment-related side effects.", openLabel, stopRate);
add(lung, stageIV, durvaTreme, "mystic-dt-severe", ["mystic-dt-trae", "mystic-dt-anemia", "mystic-dt-neutropenia"],
  "Durvalumab plus tremelimumab caused fewer severe treatment-related side effects than chemotherapy overall.", openLabel, safetyRate);
add(lung, stageIV, durvaTreme, "mystic-dt-immune", ["mystic-dt-immune"],
  "Severe immune-related side effects were much more common with durvalumab plus tremelimumab than with chemotherapy.", openLabel, safetyRate);
add(lung, stageIV, durvaTreme, "mystic-dt-serious", ["mystic-dt-serious"],
  "Serious treatment-related side effects were more common with durvalumab plus tremelimumab than with chemotherapy.", openLabel, safetyRate);
add(lung, stageIV, durvaTreme, "mystic-dt-stop", ["mystic-dt-stop"],
  "More people stopped durvalumab plus tremelimumab than chemotherapy because of treatment-related side effects.", openLabel, stopRate);

// ---------------------------------------------------------------- eXalt3: ensartinib against crizotinib
const exalt = "nct02767804";
cohort(lung, "ft26-exalt3-itt", exalt, "eXalt3, all randomised patients with ALK-positive non-small cell lung cancer", undefined, 290);
cohort(lung, "ft26-exalt3-mitt", exalt, "eXalt3 patients with centrally confirmed ALK status", "ft26-exalt3-itt");
cohort(lung, "ft26-exalt3-safety", exalt, "eXalt3 patients who received study treatment", "ft26-exalt3-itt");
cohort(lung, "ft26-exalt3-no-brain", exalt, "eXalt3 patients without brain metastases at baseline", "ft26-exalt3-mitt");
cohort(lung, "ft26-exalt3-brain", exalt, "eXalt3 patients with brain metastases at baseline", "ft26-exalt3-mitt");
cohort(lung, "ft26-exalt3-brain-target", exalt, "eXalt3 patients with target brain metastases at baseline", "ft26-exalt3-itt");

const ensartinib: Arms = { intervention: ["ensartinib"], comparator: ["crizotinib"], comparatorKind: "active" };
const alk: Situation = { ...advanced(ALK), performanceStatus: ["0-1", "2"] };
const priorChemo = "Some people had already had one course of chemotherapy, and the trial was not blinded.";

add(lung, alk, ensartinib, "exalt3-pfs", ["exalt3-pfs", "exalt3-pfs-median", "exalt3-pfs-mitt"],
  "Ensartinib delayed progression or death compared with crizotinib in ALK-positive lung cancer not previously treated with an ALK inhibitor.",
  "Crizotinib is an older drug; the trial does not compare ensartinib with newer ALK inhibitors.",
  { endpoint: pfs, by: { "exalt3-pfs": { immature }, "exalt3-pfs-median": { immature } } });
add(lung, alk, ensartinib, "exalt3-os", ["exalt3-os", "exalt3-os-2y"],
  "A survival advantage for ensartinib over crizotinib has not been shown: survival looked similar in the two groups.",
  "Survival data were immature, and later treatment with other ALK inhibitors can blur the difference.",
  { endpoint: os, notes: { immature }, by: { "exalt3-os": { imprecise } } });
add(lung, alk, ensartinib, "exalt3-cns", ["exalt3-cns-hr", "exalt3-cns-12m"],
  "Among people without brain metastases at the start, fewer developed them on ensartinib than on crizotinib.",
  priorChemo, { endpoint: cns, inference: "randomized-subgroup", notes: { subgroup: unplanned } });
add(lung, alk, ensartinib, "exalt3-pfs-brain", ["exalt3-pfs-brain"],
  "In people who already had brain metastases, the gain in time without progression from ensartinib was uncertain.",
  "A small group the authors describe as exploratory.",
  { endpoint: pfs, inference: "randomized-subgroup", notes: { imprecise, analysis: exploratory, subgroup: unplanned } });
add(lung, alk, ensartinib, "exalt3-intracranial", ["exalt3-intracranial"],
  "Brain metastases that could be measured shrank in a larger share of people on ensartinib than on crizotinib.",
  "Only a few people in each group had measurable brain metastases.",
  { endpoint: orr, inference: "randomized-subgroup", notes: { subgroup: unplanned } });
add(lung, alk, ensartinib, "exalt3-orr", ["exalt3-orr"],
  "More tumours responded to ensartinib than to crizotinib, although the intervals for the two rates overlap.",
  "Response is a measure of shrinkage, not of longer life.", { endpoint: orr });
const exaltSafety = "Treatment was open label and lasted longer in the ensartinib group.";
add(lung, alk, ensartinib, "exalt3-grade3", ["exalt3-grade3", "exalt3-rash3"],
  "Grade 3 side effects, and grade 3 rash in particular, were more common with ensartinib than with crizotinib.", exaltSafety, safetyRate);
add(lung, alk, ensartinib, "exalt3-alt", ["exalt3-alt3"],
  "Grade 3 rises in a liver enzyme were less common with ensartinib than with crizotinib.", exaltSafety, safetyRate);
add(lung, alk, ensartinib, "exalt3-serious", ["exalt3-serious", "exalt3-reduction"],
  "Serious treatment-related side effects and dose reductions were broadly similar with ensartinib and crizotinib.", exaltSafety, safetyRate);
add(lung, alk, ensartinib, "exalt3-stop", ["exalt3-stop"],
  "Stopping treatment because of side effects was uncommon in both groups and a little more frequent with ensartinib.", exaltSafety, stopRate);

// ---------------------------------------------------------------- EXCLAIM-2: mobocertinib for EGFR exon 20 insertions
const exclaim = "nct04129502";
cohort(lung, "ft26-exclaim2-itt", exclaim, "EXCLAIM-2, all randomised patients with untreated EGFR exon 20 insertion lung cancer", undefined, 354);
cohort(lung, "ft26-exclaim2-safety", exclaim, "EXCLAIM-2 patients who received study treatment", "ft26-exclaim2-itt");

const mobo: Arms = {
  intervention: ["mobocertinib"], comparator: ["pemetrexed", { kind: "strategy", id: "cisplatin-or-carboplatin" }], comparatorKind: "active",
};
const exon20: Situation = {
  ...advanced(NEITHER), driverAlteration: ["egfr-exon20-insertion"], performanceStatus: ["0-1"],
};
const stopped = "The trial stopped early at its planned interim analysis, and mobocertinib has since been withdrawn.";

add(lung, exon20, mobo, "exclaim2-pfs", ["exclaim2-pfs", "exclaim2-pfs-median"],
  "Mobocertinib did not delay progression or death compared with platinum chemotherapy for untreated EGFR exon 20 insertion lung cancer.",
  stopped, { endpoint: pfs, notes: { immature }, by: { "exclaim2-pfs": { imprecise } } });
add(lung, exon20, mobo, "exclaim2-os", ["exclaim2-os", "exclaim2-os-median", "exclaim2-os-2y", "exclaim2-os-3y"],
  "Survival was similar with mobocertinib and with platinum chemotherapy, with few deaths recorded so far.",
  "Some people in the chemotherapy group later received mobocertinib.",
  { endpoint: os, notes: { immature }, by: { "exclaim2-os": { imprecise } } });
add(lung, exon20, mobo, "exclaim2-orr", ["exclaim2-orr"],
  "Tumour response rates were similar with mobocertinib and platinum chemotherapy.", stopped, { endpoint: orr });
add(lung, exon20, mobo, "exclaim2-symptoms", ["exclaim2-lc13"],
  "Cough, breathlessness and chest pain took longer to worsen with mobocertinib than with chemotherapy.",
  "Patients knew which treatment they had, which can affect how they report symptoms.", { endpoint: qol });
add(lung, exon20, mobo, "exclaim2-severe", ["exclaim2-teae3", "exclaim2-trae3"],
  "Severe side effects were more common with mobocertinib than with platinum chemotherapy.", stopped, safetyRate);
add(lung, exon20, mobo, "exclaim2-serious", ["exclaim2-serious"],
  "Serious side effects were more common with mobocertinib than with chemotherapy.", stopped, safetyRate);
add(lung, exon20, mobo, "exclaim2-gut", ["exclaim2-diarrhea3", "exclaim2-lipase3", "exclaim2-qt3"],
  "Severe diarrhoea, raised lipase and a change in heart rhythm on tracing were more common with mobocertinib.", stopped, safetyRate);
add(lung, exon20, mobo, "exclaim2-marrow", ["exclaim2-anemia3", "exclaim2-neutropenia3"],
  "Severe anaemia and low neutrophil counts were less common with mobocertinib than with chemotherapy.", stopped, safetyRate);
add(lung, exon20, mobo, "exclaim2-reduction", ["exclaim2-reduction"],
  "Side effects led to a lower dose more often with mobocertinib than with chemotherapy.", stopped, safetyRate);
add(lung, exon20, mobo, "exclaim2-stop", ["exclaim2-stop"],
  "Similar shares of each group stopped treatment because of side effects.", stopped, stopRate);
lung.defeaters.push({
  id: "ft26-exclaim2-withdrawn", target: { claim: "ft26-exclaim2-orr-claim" }, kind: "undercutting", status: "residual",
  statement: "The maker has withdrawn mobocertinib from sale worldwide, so a response rate here does not make it an available option.",
  basis: { quote: {
    label: "EXCLAIM-2 discussion", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12054980/",
    text: "Takeda has voluntarily withdrawn all marketing authorizations for mobocertinib globally.", checkedOn: "2026-12-12",
  } },
} satisfies Defeater);

// ---------------------------------------------------------------- CONFIRM: nivolumab after platinum in mesothelioma
cohort(meso, "ft26-meso-confirm-pdl1", "nct03063450", "CONFIRM patients with a quantifiable tumour PD-L1 result", "meso-confirm", 252);
cohort(meso, "ft26-meso-confirm-pdl1-positive", "nct03063450", "CONFIRM patients with PD-L1 positive tumours", "ft26-meso-confirm-pdl1", 86);
cohort(meso, "ft26-meso-confirm-pdl1-negative", "nct03063450", "CONFIRM patients with PD-L1 negative tumours", "ft26-meso-confirm-pdl1", 166);

const nivolumab: Arms = {
  intervention: ["nivolumab"], comparator: [], comparatorKind: "placebo", assay: "PD-L1 IHC 22C3 pharmDx",
};
const preliminary = "A preliminary analysis, released early; the trial was still following patients.";

add(meso, confirm, nivolumab, "confirm-pfs", ["confirm-pfs-median", "confirm-pfs-1y"],
  "At the preliminary analysis, people given nivolumab after platinum chemotherapy went longer without progression than those given placebo.",
  preliminary, { endpoint: pfs, notes: { immature } });
// Medians and one-year rates are reported figures. The effect on survival is the hazard ratio's claim, not a second one.
add(meso, confirm, nivolumab, "confirm-os", ["confirm-os-median", "confirm-os-1y"],
  "At the preliminary analysis, median survival was 10.2 months with nivolumab and 6.9 months with placebo.",
  "Longer follow-up did not confirm a survival advantage, so these early figures should not be relied on alone.",
  { endpoint: os, inference: "rate-description", kind: "rate", notes: { immature } });
add(meso, confirm, nivolumab, "confirm-orr", ["confirm-orr"],
  "Some tumours shrank with nivolumab, and this was rare with placebo.",
  "Investigators assessed response without central review.", { endpoint: orr });
const interactionLimit = "Few tumours were PD-L1 positive, so the test had little power to detect a real difference.";
add(meso, confirm, nivolumab, "confirm-pdl1-interaction", ["confirm-int-pfs", "confirm-int-os"],
  "The trial found no sign that the effect of nivolumab, on progression or on survival, depended on whether the tumour expressed PD-L1.",
  interactionLimit, { endpoint: pfs, measured: { "confirm-int-os": os }, by: { "confirm-int-os": { endpoint: "The second test is on overall survival." } } });
add(meso, confirm, nivolumab, "confirm-orr-pdl1", ["confirm-orr-pdl1-positive", "confirm-orr-pdl1-negative"],
  "Partial responses to nivolumab occurred in both PD-L1 positive and PD-L1 negative tumours.",
  "Small counts in each group, shown for description only.", { endpoint: orr, inference: "rate-description" });
const blinded = "Placebo controlled, but reported at the preliminary analysis.";
add(meso, confirm, nivolumab, "confirm-serious", ["confirm-serious"],
  "Serious adverse events from any cause were about as common with nivolumab as with placebo.", blinded, safetyRate);
add(meso, confirm, nivolumab, "confirm-related", ["confirm-trae", "confirm-tr-serious", "confirm-diarrhoea3"],
  "Side effects attributed to treatment, including serious ones, were more common with nivolumab than with placebo.", blinded, safetyRate);

// ---------------------------------------------------------------- DESTINY-PanTumor02: endometrial, cervical and ovarian cohorts
const pantumor = "destiny-pantumor02";
cohort(ovarian, "ovrec-dpt02-ovarian-resistant", pantumor, "DESTINY-PanTumor02 ovarian patients with platinum-resistant disease", "ovrec-dpt02-ovarian", 33);
cohort(ovarian, "ovrec-dpt02-ovarian-sensitive", pantumor, "DESTINY-PanTumor02 ovarian patients with platinum-sensitive disease", "ovrec-dpt02-ovarian", 7);
cohort(gynae, "ovrec-dpt02-endometrial", pantumor, "DESTINY-PanTumor02 endometrial cancer cohort, treated patients", "ovrec-dpt02-gyn", 40);
cohort(gynae, "ovrec-dpt02-endometrial-ihc3", pantumor, "DESTINY-PanTumor02 endometrial patients with HER2 immunohistochemistry 3+ on central testing", "ovrec-dpt02-endometrial", 13);
cohort(gynae, "ovrec-dpt02-cervical", pantumor, "DESTINY-PanTumor02 cervical cancer cohort", "ovrec-dpt02-gyn", 40);
cohort(gynae, "ovrec-dpt02-cervical-ihc3", pantumor, "DESTINY-PanTumor02 cervical patients with HER2 immunohistochemistry 3+ on central testing", "ovrec-dpt02-cervical", 8);

const tdxd: Arms = { intervention: ["trastuzumab-deruxtecan"], comparator: [], comparatorKind: "none" };
const oneArm = "single-arm" as const;
const smallGroup = "A small group within one cohort.";
const short = "Median follow-up was short, and survival without a control group depends heavily on who was enrolled.";

add(ovarian, her2Expressing, tdxd, "dpt02-ovarian-pfs", ["dpt02-ovarian-pfs"],
  "In the ovarian cohort, median time to progression or death on trastuzumab deruxtecan was 5.9 months.",
  short, { endpoint: pfs, inference: oneArm });
add(ovarian, her2Expressing, tdxd, "dpt02-ovarian-os", ["dpt02-ovarian-os", "dpt02-ovarian-os-12m"],
  "In the ovarian cohort, median survival on trastuzumab deruxtecan was 13.2 months.", short, { endpoint: os, inference: oneArm, kind: "effect" });
add(ovarian, her2Expressing, tdxd, "dpt02-ovarian-platinum", ["dpt02-ovarian-resistant-orr", "dpt02-ovarian-sensitive-orr"],
  "Tumours responded in both platinum-resistant and platinum-sensitive ovarian cancer.",
  "Very few people had platinum-sensitive disease, so the two groups cannot be compared.", { endpoint: orr, inference: oneArm });
const pooled = "Pooled across the endometrial, cervical and ovarian cohorts.";
add(ovarian, her2Expressing, tdxd, "dpt02-gyn-severe", ["dpt02-gyn-grade3", "dpt02-gyn-anemia3", "dpt02-gyn-neutropenia3"],
  "Across the three gynaecological cohorts, severe drug-related side effects were common, with anaemia and low neutrophil counts among them.",
  pooled, { endpoint: ae, inference: oneArm });
add(ovarian, her2Expressing, tdxd, "dpt02-gyn-serious", ["dpt02-gyn-serious", "dpt02-gyn-death", "dpt02-gyn-reduction"],
  "Some people in these cohorts had serious drug-related side effects or needed a lower dose, and a small number of deaths were associated with treatment.",
  pooled, { endpoint: ae, inference: oneArm });
add(ovarian, her2Expressing, tdxd, "dpt02-gyn-stop", ["dpt02-gyn-stop"],
  "A small share of people in these cohorts stopped trastuzumab deruxtecan because of side effects.",
  pooled, { endpoint: stop, inference: oneArm });

const endometrialHer2: Situation = { cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-later-line"] };
const cervicalHer2: Situation = { cancer: "recurrent-metastatic-cervical-cancer", phase: ["metastatic-later-line"] };
const her2Note = "Applies only to HER2-expressing tumours, which the situation record for this cancer cannot express.";
for (const [site, situation, progression, survival] of [
  ["endometrial", endometrialHer2, "11.1", "26.0"], ["cervical", cervicalHer2, "7.0", "13.6"],
] as const) {
  add(gynae, situation, tdxd, `dpt02-${site}-orr`, [`dpt02-${site}-orr`],
    `In previously treated HER2-expressing ${site} cancer, a substantial share of tumours responded to trastuzumab deruxtecan.`,
    her2Note, { endpoint: orr, inference: oneArm });
  add(gynae, situation, tdxd, `dpt02-${site}-ihc3`, [`dpt02-${site}-ihc3-orr`],
    `Responses were frequent in ${site} tumours with the highest HER2 staining score.`,
    smallGroup, { endpoint: orr, inference: oneArm });
  add(gynae, situation, tdxd, `dpt02-${site}-pfs`, [`dpt02-${site}-pfs`],
    `In the ${site} cohort, median time to progression or death on trastuzumab deruxtecan was ${progression} months.`,
    short, { endpoint: pfs, inference: oneArm });
  add(gynae, situation, tdxd, `dpt02-${site}-os`, [`dpt02-${site}-os`, `dpt02-${site}-os-12m`],
    `In the ${site} cohort, median survival on trastuzumab deruxtecan was ${survival} months.`, short, { endpoint: os, inference: oneArm, kind: "effect" });
}

// ---------------------------------------------------------------- KEYNOTE-775: final analysis
const k775: Arms = {
  intervention: ["lenvatinib", "pembrolizumab"], comparator: ["doxorubicin", "paclitaxel"], comparatorKind: "active",
  regimen: "versus-either-doxorubicin-or-paclitaxel",
};
const descriptive = "The final report calls all of its analyses descriptive.";
for (const [key, situation, who, inference, combined, chemotherapy] of [
  ["all", later, "all patients", "randomized-comparison", "18.7", "11.9"],
  ["p", proficient(later), "patients with mismatch repair proficient tumours", "randomized-subgroup", "18.0", "12.2"],
] as const) {
  // The existing hazard ratio claims carry the survival effect; the medians here are the figures reported beside them.
  add(gynae, situation, k775, `k775-${key}-medians`, [`k775-${key}-pfs-median`, `k775-${key}-os-median`],
    `In ${who}, median time without progression was longer with lenvatinib plus pembrolizumab than with chemotherapy, and median survival was ${combined} months against ${chemotherapy} months.`,
    descriptive, { endpoint: pfs, inference, measured: { [`k775-${key}-os-median`]: os }, by: { [`k775-${key}-os-median`]: { endpoint: "Median overall survival." } } });
  add(gynae, situation, k775, `k775-${key}-response`, [`k775-${key}-orr`, `k775-${key}-cr`],
    `In ${who}, more tumours responded to lenvatinib plus pembrolizumab than to chemotherapy, and more disappeared on scans.`,
    descriptive, { endpoint: orr, inference, measured: { [`k775-${key}-cr`]: cr }, by: { [`k775-${key}-cr`]: { endpoint: "Complete responses only." } } });
}
add(gynae, later, k775, "k775-severe", ["k775-grade3", "k775-grade5"],
  "Severe side effects were more common with lenvatinib plus pembrolizumab than with chemotherapy, and fatal ones slightly more common.",
  "Treatment lasted longer with the combination, which gives more time for side effects to appear.", safetyRate);

export const wave26ThoracicGynaeBackfill: Record<string, SliceAddition> = {
  "metastatic-nsclc": lung, "pleural-mesothelioma": meso, "ovarian-recurrent": ovarian, "gynae-endometrial-cervical": gynae,
};
