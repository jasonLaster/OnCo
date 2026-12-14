/** Pool 27. The three single-arm trials describe outcomes within a regimen. */
import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { biliary, fgfr, fightAll } from "./biliary-tract-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { later } from "./metastatic-colorectal/situations";
import { arms } from "./oesophageal-treatment/bindings";
import { adeno } from "./oesophageal-treatment/situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Treatment = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "assay">;
const slice = (): SliceAddition => ({ cohorts: [], claims: [], bindings: [], defeaters: [] });

function report(data: SliceAddition, situation: Situation, treatment: Treatment, noControl?: string) {
  const { intervention, comparator, assay } = treatment;
  return (endpoint: Endpoint, results: string[], statement: string, limit: string, applicability: Line["applicability"] = {}) => {
    const id = results[0] + "-claim";
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    const survival = endpoint === "overall-survival" || endpoint === "disease-free-survival";
    const inference = noControl ? "single-arm" : survival ? "randomized-comparison" : "rate-description";
    for (const result of results) {
      data.bindings.push({ ...treatment, population: situation, endpoint, result });
      if (noControl) data.defeaters.push({
        id: result + "-no-control", kind: "undercutting", status: "open",
        target: { result }, basis: { result }, statement: noControl,
      });
    }
    data.claims.push({
      id, kind: safety ? "safety" : inference === "randomized-comparison" ? "effect" : "rate",
      situation, intervention, comparator, assay, statement, outcome: { endpoint },
      evidence: results.map((result, index) => ({
        result, direction: "supports", inference, applicability,
        ...(index > 0 && { overlapNote: "These outcomes come from one trial and cannot serve as independent confirmation." }),
      })),
    });
    data.defeaters.push({
      id: results[0] + "-limit", target: { claim: id }, basis: { result: results[0] },
      kind: "undercutting", status: "residual", statement: limit,
    });
  };
}

const colorectal = slice();
// The publication cites a later first-line trial. Its Methods identify the second-line cohort as NCT03829410.
colorectal.cohorts.push(
  { id: "p27-onv-treated", n: 53, description: "NCT03829410, second-line onvansertib at the recommended dose with FOLFIRI and bevacizumab, including participants from the dose-finding phase." },
  { id: "p27-onv-dna", containedIn: "p27-onv-treated", description: "Participants with a measured change in circulating KRAS-mutant tumour DNA after one cycle." },
);
const onv = report(colorectal, {
  ...later, rasStatus: ["kras-g12c", "other-mutant"], mismatchRepair: ["proficient"],
  priorCrcLines: ["one"], performanceStatus: ["0-1"],
}, { intervention: ["onvansertib", "folfiri", "bevacizumab"], comparator: [], comparatorKind: "none" },
"There was no control arm receiving FOLFIRI and bevacizumab alone. The contribution of onvansertib remains uncertain.");
onv("objective-response", ["p27-onv-orr"],
  "In KRAS-mutant metastatic colorectal cancer, investigators confirmed a response in 26.4% with second-line onvansertib, FOLFIRI and bevacizumab.",
  "The trial closed early. The response estimate includes people from the dose-finding phase and does not measure survival.");
onv("progression-free-survival", ["p27-onv-pfs"],
  "Median time to progression or death was 8.4 months from starting the combination.",
  "The confidence interval extends from 6.0 to 14.8 months. This estimate cannot establish longer overall survival.");
const prior = { analysis: "The analysis was post hoc.", subgroup: "Prior bevacizumab use was not randomly assigned." };
const selection = "The trial stopped early after this post hoc finding. Differences in first-line treatment history could reflect other prognostic differences.";
onv("objective-response", ["p27-onv-prior-orr"],
  "Response was 76.9% among 13 people without prior bevacizumab and 10.0% among 40 who had received it.", selection, prior);
onv("progression-free-survival", ["p27-onv-prior-pfs"],
  "Median time to progression or death was 14.9 months without prior bevacizumab and 6.6 months after prior bevacizumab.", selection, prior);
const dna = { subgroup: "The groups depend on blood tests after treatment began." };
onv("objective-response", ["p27-onv-dna-orr"],
  "Response was 55.0% when circulating KRAS-mutant tumour DNA fell by at least 90% after one cycle and 3.7% with a smaller fall.",
  "The change may reflect early response. It cannot guide the initial choice of treatment.", dna);
onv("progression-free-survival", ["p27-onv-dna-pfs"],
  "Median time to progression or death was 12.6 months with a fall of at least 90% in circulating KRAS-mutant tumour DNA and 5.8 months with a smaller fall.",
  "The clock began before the blood test that defined these groups. Only people with repeat measurements contributed.", dna);
onv("adverse-event", ["p27-onv-g3", "p27-onv-g4"],
  "During combination treatment, 33 people had grade 3 events and 4 had grade 4 events.",
  "People could have different events at both grades. Adding the counts could count someone twice.");
onv("adverse-event", ["p27-onv-neut3", "p27-onv-neut4", "p27-onv-perforation"],
  "Neutropenia reached grade 3 in 19 people and grade 4 in 3. One person had a grade 4 colonic perforation.",
  "The trial was too small to estimate the risk of rare bowel injuries precisely.");
onv("adverse-event", ["p27-onv-bp", "p27-onv-diarrhoea", "p27-onv-nausea"],
  "Grade 3 high blood pressure affected 5 people. Grade 3 diarrhoea and nausea each affected 4.",
  "These events occurred on a combination of drugs, so they cannot be attributed to one component.");
onv("treatment-discontinuation", ["p27-onv-stop"],
  "Adverse events led 4 people to discontinue treatment.",
  "Investigators attributed none of these withdrawals to onvansertib.");

const biliaryTrials = slice();
biliaryTrials.cohorts.push(
  { id: "p27-herb-treated", n: 32, description: "HERB, all patients who received trastuzumab deruxtecan after gemcitabine." },
  { id: "p27-herb-positive", n: 22, containedIn: "p27-herb-treated", description: "HERB, eligible patients with HER2-positive biliary tract cancer, IHC 3+ or IHC 2+ with positive ISH." },
  { id: "p27-herb-low", n: 8, containedIn: "p27-herb-treated", description: "HERB, exploratory HER2-low cohort, IHC 2+ with negative ISH, IHC 1+ or IHC 0 with positive ISH." },
);
const herb = report(biliaryTrials, { ...biliary, phase: ["metastatic-later-line"], performanceStatus: ["0-1"] }, {
  intervention: ["trastuzumab-deruxtecan"], comparator: [], comparatorKind: "none",
  assay: "I-VIEW PATHWAY [4B5] and PathVysion HER2 DNA Probe Kit, central testing of archival tissue",
}, "HERB had no control group. It cannot establish how trastuzumab deruxtecan compares with another treatment after gemcitabine.");
herb("objective-response", ["p27-herb-positive-orr"],
  "In HERB, central review confirmed responses in 8 of 22 people with HER2-positive biliary tract cancer (36.4%, 90% CI 19.6 to 56.1).",
  "The one-sided test compared response with a 15% benchmark. It cannot show a survival benefit.");
herb("objective-response", ["p27-herb-low-orr"],
  "One person in the exploratory HER2-low cohort responded to trastuzumab deruxtecan (12.5%).",
  "With only eight people, the response estimate is very uncertain. The 95% confidence interval spans 0.3% to 52.7%.");
herb("progression-free-survival", ["p27-herb-positive-pfs", "p27-herb-low-pfs"],
  "Local investigators estimated median progression-free survival of 5.1 months in HER2-positive disease and 3.5 months in HER2-low disease.",
  "Local investigators knew the treatment when they assessed progression. The groups differed in prior therapy and performance status.");
herb("overall-survival", ["p27-herb-positive-os", "p27-herb-low-os"],
  "Median survival was 7.1 months in HER2-positive disease and 8.9 months in HER2-low disease.",
  "The HER2-low group had better performance status and fewer prior regimens. Comparing these medians cannot establish which group benefits more.");
herb("adverse-event", ["p27-herb-severe", "p27-herb-serious"],
  "Among 32 people treated in HERB, 26 had grade 3 or higher treatment-related events and 6 had serious treatment-related events.",
  "Severity and seriousness are different classifications and can overlap. Safety includes everyone treated, including two people excluded from efficacy analyses.");
herb("adverse-event", ["p27-herb-anaemia", "p27-herb-neut", "p27-herb-wbc", "p27-herb-lymph"],
  "Grade 3 or higher treatment-related anaemia affected 17 people. Low neutrophils affected 10, low white blood cells 10 and low lymphocytes 7 at these grades.",
  "Several blood count abnormalities can occur in the same person.");
herb("adverse-event", ["p27-herb-ild", "p27-herb-ild-severe", "p27-herb-ild-fatal"],
  "Interstitial lung disease affected 8 people. Four cases were grade 3 or higher, including 2 deaths attributed to treatment.",
  "Screening excluded people with lung disease that imaging could not rule out or interstitial lung disease requiring steroids. Risk in those groups is uncertain.");
herb("treatment-discontinuation", ["p27-herb-stop"],
  "Treatment-related events led 8 of 32 people to stop trastuzumab deruxtecan.",
  "The safety analysis combined HER2-positive and HER2-low disease. It cannot give separate discontinuation risks.");
herb("adverse-event", ["p27-herb-pause", "p27-herb-reduce"],
  "Treatment-related events led to interruptions in 12 people and dose reductions in 6.",
  "An interruption or dose reduction could precede discontinuation. The counts cannot be added.");

biliaryTrials.cohorts.push(
  { id: "p27-fight-fusion", trial: "fight-202", n: 93, containedIn: "btc-fight", description: "FIGHT-202, FGFR2 fusion subgroup." },
  { id: "p27-fight-rearranged", trial: "fight-202", n: 15, containedIn: "btc-fight", description: "FIGHT-202, other FGFR2 rearrangements." },
  { id: "p27-fight-b", trial: "fight-202", n: 20, containedIn: "btc-fight-all", description: "FIGHT-202, other FGF or FGFR alterations." },
  { id: "p27-fight-c", trial: "fight-202", n: 17, containedIn: "btc-fight-all", description: "FIGHT-202, no FGF or FGFR alterations." },
);
const pemigatinib = (population: Situation) => report(biliaryTrials, population, {
  intervention: ["pemigatinib"], comparator: [], comparatorKind: "none",
}, "All molecular cohorts received pemigatinib. Without a control arm, outcomes cannot establish benefit over other treatments.");
const fight = pemigatinib(fgfr);
fight("objective-response", ["p27-fight-fusion-orr", "p27-fight-rearranged-orr"],
  "In FIGHT-202, 36.6% of people with FGFR2 fusions responded to pemigatinib, as did 40.0% with other FGFR2 rearrangements.",
  "The smaller group had only 15 people. These response rates cannot establish that the type of rearrangement changes treatment benefit.",
  { subgroup: "The report does not establish that this split was prespecified." });
fight("complete-response", ["p27-fight-cr"],
  "Independent review found complete responses in 3 people (2.8%) with FGFR2 fusions or rearrangements.",
  "Complete response on scans cannot establish cure.");
fight("progression-free-survival", ["p27-fight-pfs", "p27-fight-pfs-6m", "p27-fight-pfs-12m"],
  "With FGFR2 fusions or rearrangements, median time to progression or death was 7.0 months. An estimated 61.1% were alive without progression at 6 months and 32.3% at 12 months.",
  "The estimates apply to previously treated cholangiocarcinoma. They cannot establish benefit in first-line treatment.");
fight("overall-survival", ["p27-fight-os-6m", "p27-fight-os-12m"],
  "In the FGFR2 fusion or rearrangement cohort, estimated survival was 88.7% at 6 months and 67.6% at 12 months.",
  "Some participants received further treatment after pemigatinib. Survival includes time on those therapies.");
const other = pemigatinib({ ...fightAll, fgfr2Alteration: ["other", "none"] });
other("objective-response", ["p27-fight-b-orr", "p27-fight-c-orr"],
  "No objective responses were seen among 20 people with other FGF or FGFR alterations or 17 with no such alterations.",
  "Small cohorts and unevaluable scans leave uncertainty about uncommon responses.");
other("progression-free-survival", ["p27-fight-b-pfs", "p27-fight-c-pfs"],
  "Median time to progression or death was 2.1 months with other FGF or FGFR alterations and 1.5 months with no such alterations.",
  "These molecular groups had different disease characteristics. They cannot serve as untreated controls for the FGFR2 fusion cohort.");
other("overall-survival", ["p27-fight-b-os", "p27-fight-c-os"],
  "Median survival was 6.7 months with other FGF or FGFR alterations and 4.0 months with no such alterations.",
  "The groups were small and defined by tumour biology. A difference in prognosis could explain the difference in survival.");
const allTreated = pemigatinib(fightAll);
allTreated("adverse-event", ["p27-fight-severe", "p27-fight-related"],
  "Across FIGHT-202, 101 of 147 people had a grade 3 or higher event during treatment. Investigators judged events of this severity treatment-related in 48.",
  "These counts overlap. The safety population includes people whose molecular status was unknown.");
allTreated("adverse-event", ["p27-fight-serious", "p27-fight-fatal"],
  "Serious adverse events affected 46.3% of participants. Six people had fatal events during treatment.",
  "Investigators judged none of the fatal events related to pemigatinib.");

const oesophageal = slice();
oesophageal.cohorts.push({
  id: "p27-neo-surgery", trial: "neo-aegis", containedIn: "oes-neo-treated",
  description: "Neo-AEGIS, participants who underwent surgery and contributed to the pathology analysis.",
});
const neo = report(oesophageal, adeno, { ...arms.neo, comparatorKind: "active" });
neo("overall-survival", ["p27-neo-os", "p27-neo-os-1y", "p27-neo-os-2y", "p27-neo-os-3y"],
  "In Neo-AEGIS, median survival was 48.0 months with perioperative chemotherapy and 49.2 with trimodality therapy. Estimated survival at 1, 2 and 3 years was 84%, 67% and 55% versus 87%, 69% and 57%.",
  "The trial closed early and did not establish non-inferiority. Most people receiving perioperative chemotherapy took modified MAGIC, limiting conclusions about FLOT.");
neo("disease-free-survival", ["p27-neo-dfs"],
  "Median disease-free survival was 32.4 months with perioperative chemotherapy and 24.0 with trimodality therapy. The comparison was inconclusive (P = 0.41).",
  "This secondary analysis excluded people who never started treatment. The difference between medians alone cannot establish a benefit.");
neo("pathologic-complete-response", ["p27-neo-pcr"],
  "After surgery, pathology showed no residual cancer in 7 of 162 people assigned perioperative chemotherapy and 20 of 167 assigned trimodality therapy.",
  "Only people reaching surgery contributed. A higher complete response rate does not establish longer survival.");
neo("adverse-event", ["p27-neo-sae"],
  "Grade 3 or 4 serious adverse events affected 71 of 183 people receiving perioperative chemotherapy and 57 of 178 receiving trimodality therapy.",
  "Safety was analysed by treatment received. The table includes events regardless of whether treatment caused them.");
neo("adverse-event", ["p27-neo-diarrhoea", "p27-neo-vomiting", "p27-neo-nausea", "p27-neo-odynophagia"],
  "With perioperative chemotherapy versus trimodality therapy, grade 3 or 4 diarrhoea affected 20 versus 0 people, vomiting 14 versus 5, nausea 10 versus 8 and painful swallowing 0 versus 5.",
  "The adverse event table covers multiple grades. Its row tests cannot be assigned to the severe events alone.");
neo("adverse-event", ["p27-neo-fatigue", "p27-neo-sepsis", "p27-neo-infection", "p27-neo-embolism"],
  "Grade 3 or 4 fatigue affected 5 people with perioperative chemotherapy versus 2 with trimodality therapy, neutropenic sepsis 4 versus 1, infections 15 versus 16 and pulmonary embolism 10 versus 9.",
  "These grade ranges exclude fatal events. Infection and sepsis counts may overlap.");

export const pool27GiBackfill: Record<string, SliceAddition> = {
  "metastatic-colorectal": colorectal,
  "biliary-tract-treatment": biliaryTrials,
  "oesophageal-treatment": oesophageal,
};

/** Append to the extended slices before the graph collects their arrays. */
export function addPool27Gi(slices: readonly (readonly [string, Record<keyof SliceAddition, readonly unknown[]>])[]) {
  for (const [name, slice] of slices) {
    const extra = pool27GiBackfill[name];
    if (!extra) continue;
    Object.assign(slice, {
      cohorts: [...slice.cohorts, ...extra.cohorts],
      bindings: [...slice.bindings, ...extra.bindings],
      claims: [...slice.claims, ...extra.claims],
      defeaters: [...slice.defeaters, ...extra.defeaters],
    });
  }
}
