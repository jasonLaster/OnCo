import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import { refractory } from "./anal-scc/situations";
import { STAGE_III_DMMR } from "./colon-adjuvant/situations";
import { arms } from "./gastric-gej-treatment/bindings";
import { claudin } from "./gastric-gej-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { goodPS, MET } from "./pancreatic-first/situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">
  & { population: ClaimInput["situation"] };
const slice = (): SliceAddition => ({ claims: [], bindings: [], cohorts: [], defeaters: [] });
const ae = "adverse-event";
const stop = "treatment-discontinuation";
const os = "overall-survival";
const pfs = "progression-free-survival";
const imprecise = { imprecise: "The confidence interval includes no difference between arms." };

function report(data: SliceAddition, comparison: Arms) {
  const { population, intervention, comparator, regimen } = comparison;
  return (results: string[], endpoint: Endpoint, statement: string, limit: string,
    notes: Line["applicability"][] = [], subgroup = false) => {
    const id = results[0] + "-claim";
    const safety = endpoint === ae || endpoint === stop;
    for (const result of results) data.bindings.push({ ...comparison, result, endpoint });
    data.claims.push({
      id, kind: safety ? "safety" : "effect", situation: population, statement, intervention, comparator, regimen,
      outcome: { endpoint },
      evidence: results.map((result, i) => ({
        result, direction: "supports", applicability: notes[i] ?? {},
        inference: safety ? "rate-description" : subgroup ? "randomized-subgroup" : "randomized-comparison",
        ...(i > 0 && { overlapNote: "These results come from the same trial and do not provide independent confirmation." }),
      })),
    });
    data.defeaters.push({
      id: results[0] + "-limit", kind: "undercutting", status: "residual",
      target: { claim: id }, basis: { result: results[0] }, statement: limit,
    });
  };
}

const anal = slice();
anal.cohorts.push({
  id: "anal-scc-nci-b", n: 100, trial: "nci9673",
  description: "NCI9673 Part B, randomised patients who received treatment for incurable anal or rectal squamous cell carcinoma. Part A enrolled a separate single-arm cohort.",
});
const nci = report(anal, {
  population: refractory, intervention: ["nivolumab", "ipilimumab"], comparator: ["nivolumab"], comparatorKind: "active",
});
nci(["nci9673b-pfs-hr", "nci9673b-pfs-median"], pfs,
  "In NCI9673 Part B, median time from registration to progression or death was 3.7 months with nivolumab plus ipilimumab and 2.9 months with nivolumab alone. The difference was inconclusive (hazard ratio 0.86).",
  "The trial recorded fewer events than planned. The Results section and abstract give different confidence levels for the same interval.", [imprecise]);
nci(["nci9673b-os-hr", "nci9673b-os-median"], os,
  "Median survival from registration was 20 months with the combination and 15.9 months with nivolumab alone. The trial found no clear survival difference (hazard ratio 0.98).",
  "The investigators did not collect details of subsequent treatments. The lower confidence limit differs slightly between the abstract and full report.", [imprecise]);
nci(["nci9673b-os-1y", "nci9673b-os-2y"], os,
  "Estimated survival with the combination and nivolumab alone was 71.8% and 59.8% at one year, then 31.3% and 37% at two years from registration.",
  "The estimates have wide intervals. The change in their order over time cannot establish which treatment prolongs life.");
nci(["nci9673b-pneumonitis-g3", "nci9673b-pneumonitis-g5"], ae,
  "Grade 3 lung inflammation occurred in 3 of 48 people on the combination and 0 of 52 on nivolumab alone. One person on the combination died of lung inflammation.",
  "The fatal event is a separate grade. The table gives a grade 5 column only for the combination.");

const pancreatic = slice();
pancreatic.cohorts.push(
  { id: "halo301-itt", n: 492, trial: "halo-301",
    description: "HALO-301 patients with hyaluronan-high metastatic pancreatic cancer. Investigators excluded two patients from a site with unverifiable data." },
  { id: "halo301-safety", trial: "halo-301", containedIn: "halo301-itt",
    description: "HALO-301 safety population by treatment received, including three assigned placebo who received pegvorhyaluronidase alfa." },
);
const nab = ["gemcitabine-nab-paclitaxel"];
const halo = report(pancreatic, {
  population: goodPS(MET), intervention: ["pegvorhyaluronidase-alfa", ...nab], comparator: nab, comparatorKind: "placebo",
});
halo(["halo301-supportive-os-hr", "halo301-primary-os-hr", "halo301-primary-os-median"], os,
  "In hyaluronan-high pancreatic cancer, adding pegvorhyaluronidase alfa to chemotherapy showed no survival advantage. Median survival was 11.2 versus 11.5 months at the primary analysis. The hazard ratio was 1.00 after 330 deaths and 1.02 after 363 deaths.",
  "The later analysis adds follow-up to the same trial. Both analyses concern only patients whose tumours had high hyaluronan levels.",
  [imprecise, { ...imprecise, superseded: "The first analysis gives the prespecified test. The same claim includes the longer follow-up." }]);
halo(["halo301-pfs-hr"], pfs,
  "In HALO-301, the hazard ratio for progression or death with pegvorhyaluronidase alfa versus placebo alongside chemotherapy was 0.97.",
  "The trial tested survival first. It found no survival benefit, so this secondary endpoint cannot establish efficacy.", [imprecise]);
halo(["halo301-stop"], stop,
  "Adverse events led to treatment discontinuation in 28.9% with pegvorhyaluronidase alfa and 28.8% with placebo, both alongside chemotherapy.",
  "These figures exclude other reasons for stopping treatment, including progression.");
halo(["halo301-fatigue", "halo301-bleeding"], ae,
  "Grade 3 or worse fatigue occurred in 16% with pegvorhyaluronidase alfa and 9.6% with placebo. The corresponding bleeding rates were 4.6% and 1.9%.",
  "Both arms received chemotherapy and preventive anticoagulation. The trial excluded people who could not receive heparin.");
halo(["halo301-serious", "halo301-infection", "halo301-fatal"], ae,
  "Serious events occurred in 57.5% with pegvorhyaluronidase alfa and 51.3% with placebo. Serious infections occurred in 21.8% and 12.8%. The authors linked 19 and 7 deaths, respectively, to adverse events.",
  "Patients received chemotherapy in both arms. Deaths associated with adverse events cannot all be attributed to the study drug.");

const napoli = report(pancreatic, {
  population: goodPS(MET), intervention: ["nalirifox"], comparator: nab, comparatorKind: "active",
});
napoli(["panc-napoli-os-12m", "panc-napoli-os-18m"], os,
  "From randomisation, estimated survival with NALIRIFOX and with nab-paclitaxel plus gemcitabine was 45.6% and 39.5% at 12 months and 26.2% and 19.3% at 18 months.",
  "These estimates come from the same survival analysis. Median follow-up was shorter than the later time point.");
napoli(["panc-napoli-pfs-hr"], pfs,
  "NALIRIFOX reduced the hazard of progression or death compared with nab-paclitaxel plus gemcitabine (hazard ratio 0.69, 95% confidence interval 0.58 to 0.83).",
  "Investigators knew which treatment each patient received when they assessed progression.");
napoli(["panc-napoli-trae-g3", "panc-napoli-diarrhoea", "panc-napoli-neutropenia"], ae,
  "Grade 3 or worse treatment-related events occurred in 71% with NALIRIFOX and 68% with nab-paclitaxel plus gemcitabine. Grade 3 or 4 diarrhoea occurred in 20% and 5%, and neutropenia in 14% and 25%.",
  "The specific symptoms include events that emerged during treatment regardless of attribution. The overall figure counts only events linked to treatment.");
napoli(["panc-napoli-stop", "panc-napoli-related-stop"], stop,
  "Adverse events led to discontinuation in 32% with NALIRIFOX and 30% with nab-paclitaxel plus gemcitabine. For events attributed to treatment the rates were 25% and 23%.",
  "The treatment-related events are part of the broader count. The two percentages in each arm overlap.");
napoli(["panc-napoli-serious", "panc-napoli-related-serious"], ae,
  "Serious events occurred in 54% with NALIRIFOX and 52% with nab-paclitaxel plus gemcitabine. Serious events attributed to treatment occurred in 27% and 19%.",
  "Seriousness and severity grade capture different aspects of an adverse event.");
napoli(["panc-napoli-fatal", "panc-napoli-related-fatal"], ae,
  "Events leading to death affected 22 of 370 patients on NALIRIFOX and 23 of 379 on nab-paclitaxel plus gemcitabine. Investigators attributed 6 and 8 of these deaths to treatment.",
  "These counts cover patients who started therapy. Overall survival includes deaths from every cause in the randomised population.");

const metastatic = slice();
metastatic.cohorts.push(
  { id: "focus4c-itt", trial: "focus4", n: 69,
    description: "FOCUS4-C randomised patients with both RAS and TP53 mutations whose metastatic colorectal cancer was stable or responding after 16 weeks of chemotherapy." },
  { id: "focus4c-pp", trial: "focus4", n: 64, containedIn: "focus4c-itt",
    description: "FOCUS4-C per-protocol analysis excluding four patients who never started adavosertib and one with progression at randomisation." },
  { id: "focus4c-left", trial: "focus4", containedIn: "focus4c-itt", description: "FOCUS4-C left-sided primary, including rectal cancer." },
  { id: "focus4c-right", trial: "focus4", containedIn: "focus4c-itt", description: "FOCUS4-C right-sided primary." },
);
const focus = report(metastatic, {
  population: { cancer: "colorectal", phase: ["metastatic-maintenance"], rasStatus: ["kras-g12c", "other-mutant"], performanceStatus: ["0-1"] },
  intervention: ["adavosertib"], comparator: [{ kind: "observation", id: "active-monitoring" }], comparatorKind: "observation",
});
focus(["focus4c-pfs-pp", "focus4c-pfs-itt"], pfs,
  "In FOCUS4-C, adavosertib delayed progression compared with monitoring after chemotherapy in people with both RAS and TP53 mutations. The adjusted hazard ratio was 0.35 in the per-protocol analysis and 0.40 by intention to treat.",
  "The primary analysis excluded patients after randomisation. The intention-to-treat analysis censored four patients the day after assignment.");
focus(["focus4c-os-itt"], os,
  "FOCUS4-C found no clear survival benefit with adavosertib over monitoring (adjusted hazard ratio 0.92, 95% confidence interval 0.44 to 1.94).",
  "The small trial could not rule out a substantial benefit or harm.", [imprecise]);
focus(["focus4c-pfs-interaction-site", "focus4c-pfs-left", "focus4c-pfs-right"], pfs,
  "The hazard ratio for progression or death with adavosertib was 0.24 for left-sided tumours and 1.02 for right-sided tumours. The planned test suggested a difference by side (interaction P = 0.043).",
  "The right-sided result was inconclusive. The trial evaluated several subgroups and these findings need confirmation.", [{}, {}, imprecise], true);
focus(["focus4c-pfs-interaction-induction", "focus4c-pfs-interaction-sites"], pfs,
  "The trial found no clear difference in the progression-free survival effect by response to initial treatment (interaction P = 0.14) or number of metastatic sites (P = 0.12).",
  "The study had limited power to detect differences between subgroups.", [], true);
focus(["focus4c-pfs-interaction-ras"], pfs,
  "An exploratory analysis suggested that the effect of adavosertib on progression-free survival varied by RAS mutation subtype (interaction P = 0.014).",
  "The analysis grouped mutations and cannot establish a benefit for each individual variant.",
  [{ analysis: "The investigators describe the mutation analysis as exploratory." }], true);
focus(["focus4c-os-interaction-site"], os,
  "An unplanned test suggested a difference in the survival effect of adavosertib by tumour side (interaction P = 0.0032).",
  "There were few deaths in each subgroup. The published right-sided hazard ratio falls outside its reported interval, so its magnitude is uncertain.",
  [{ analysis: "Investigators examined survival by side after seeing the progression results." }], true);
focus(["focus4c-diarrhoea", "focus4c-fatigue"], ae,
  "With adavosertib, 9% reported grade 3 or worse diarrhoea and 11% reported fatigue of this severity. Neither occurred at that severity with monitoring.",
  "These figures combine two adavosertib doses and the trial was open label.");

const gastric = slice();
gastric.cohorts.push({
  id: "gge-glow-treated", trial: "spotlight-glow", containedIn: "gge-glow", overlapsWith: ["gge-zol-safety"],
  description: "GLOW safety set by treatment received. One patient assigned placebo received zolbetuximab and was counted with that arm.",
});
const glow = report(gastric, { ...arms.glow, population: claudin, comparatorKind: "placebo" });
glow(["gge-glow-g3", "gge-glow-serious"], ae,
  "In GLOW, grade 3 or worse events occurred in 72.8% with zolbetuximab plus CAPOX and 69.9% with placebo plus CAPOX. Serious events occurred in 47.2% and 49.8%.",
  "The investigators counted events during treatment and for 90 days afterwards. These figures include events regardless of cause.");
glow(["gge-glow-nausea", "gge-glow-vomiting"], ae,
  "Grade 3 or worse nausea occurred in 8.7% with zolbetuximab plus CAPOX and 2.4% with placebo plus CAPOX. Vomiting of that severity occurred in 12.2% and 3.6%.",
  "The same patient could have both symptoms. The two percentages cannot be added.");
glow(["gge-glow-stop-any", "gge-glow-related-stop-any", "gge-glow-related-stop-antibody"], stop,
  "Events led to stopping at least one study drug in 31.1% with zolbetuximab plus CAPOX and 25.3% with placebo plus CAPOX. Treatment-related events led 7.1% to stop zolbetuximab and 4.4% to stop placebo.",
  "Stopping any study drug includes stopping a chemotherapy component. It does not necessarily mean stopping the antibody or placebo.");
glow(["gge-glow-fatal", "gge-glow-related-fatal"], ae,
  "Events leading to death occurred in 27 of 254 people on zolbetuximab plus CAPOX and 32 of 249 on placebo plus CAPOX. The report classified 6 and 7 deaths, respectively, as treatment-related.",
  "These counts refer to the treated safety population. They cannot replace the randomised survival comparison.");

const colon = slice();
colon.cohorts.push(
  { id: "atomic-treated", trial: "atomic", containedIn: "atomic-itt",
    description: "ATOMIC safety analysis by treatment received. Four patients assigned atezolizumab who never received it were counted with chemotherapy alone." },
  { id: "atomic-cycles-long", trial: "atomic", containedIn: "atomic-itt", description: "ATOMIC patients who received more than six mFOLFOX6 cycles." },
  { id: "atomic-cycles-short", trial: "atomic", containedIn: "atomic-itt", description: "ATOMIC patients who received six or fewer mFOLFOX6 cycles." },
);
const folfox = ["oxaliplatin", "fluorouracil"];
const atomic = report(colon, {
  population: STAGE_III_DMMR, intervention: ["atezolizumab", ...folfox], comparator: folfox, comparatorKind: "active",
});
const cycles = { "post-randomization": "The number of cycles received was determined after randomisation and may reflect tolerability or early recurrence." };
atomic(["atomic-dfs-cycles-long", "atomic-dfs-cycles-short"], "disease-free-survival",
  "The hazard ratio for recurrence or death with added atezolizumab was 0.41 among people who received more than six chemotherapy cycles and 0.97 among those who received six or fewer.",
  "Patients were not randomly assigned to different numbers of cycles. These estimates cannot establish a minimum effective duration or prove that the treatment effect differs.",
  [cycles, { ...cycles, ...imprecise }], true);
atomic(["atomic-stop-ae"], stop,
  "Adverse events led to early discontinuation in 62 of 355 people assigned atezolizumab plus chemotherapy and 32 of 357 assigned chemotherapy alone.",
  "The atezolizumab arm included a further period of antibody treatment after chemotherapy. These percentages use everyone randomised.");
atomic(["atomic-trae-g34", "atomic-trae-fatigue-g34", "atomic-trae-neutrophils-g34"], ae,
  "Treatment-related grade 3 or 4 events occurred in 72.5% with atezolizumab plus chemotherapy and 61.7% with chemotherapy alone. The rates were 9% and 3.3% for fatigue and 40.5% and 34.7% for a fall in neutrophil count.",
  "Investigators assessed treatment attribution. The safety groups reflect the drugs people received.");
atomic(["atomic-g5"], ae,
  "ATOMIC recorded grade 5 events in 6 of 346 patients who received atezolizumab with chemotherapy and 2 of 334 who received chemotherapy alone. Investigators attributed two deaths in the combination group to treatment.",
  "The counts include deaths judged unrelated to treatment. Both deaths in the chemotherapy group were judged unrelated.");

export const wave25GiBackfill: Record<string, SliceAddition> = {
  "anal-scc": anal,
  "pancreatic-first": pancreatic,
  "metastatic-colorectal": metastatic,
  "gastric-gej-treatment": gastric,
  "colon-adjuvant": colon,
};
