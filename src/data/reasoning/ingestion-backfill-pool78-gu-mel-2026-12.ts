import { PaperResultSchema } from "@/lib/paper-result";
import type { ClaimInput, Endpoint, InterventionItem } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import results from "../paper-results-fulltext-pool78-gu-mel-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { firstLine } from "./nasopharyngeal-carcinoma/situations";
import { all as bladder } from "./nmibc-treatment/situations";
import { MHSPC } from "./metastatic-prostate/situations";

// SHA-256 of Europe PMC fullTextXML before parsing.
// PMC7106982 3fb89e9f575a027c09e948941dea0da0af801be10ecd5fe3b4b040057b92fddf
// PMC9292663 01fe522686b573276828f33743481fcdbf17a129654d9a3adfee1d70e55c82c1
// PMC8500603 9fe58c473487d2f5297edd0a14be2d0c5604df965a00f558aa857c7d67e01a35
// PMC7225913 299cf42065e7f16336bdeba6064f51b7ba3607764f3046d7b0a4a2942f78ef3d

// Preserve the original ORIOLE rows, including the figure and appendix readings.
// Only the new results in the JSON batch belong to the live XML span audit.
// Check both endpoint and kind before attaching graph metadata by position.
const legacy = [
  [1, "p78-ori-psa", "oriole-composite-prog-cohort", "observed-proportion", "PSA progression at 6 months"],
  [2, "p78-ori-pfs-median", "oriole-composite-prog-cohort", "median-time-to-event", "Progression-free survival, composite"],
  [3, "p78-ori-pfs-hr", "oriole-composite-prog-cohort", "relative-effect", "Progression-free survival, composite"],
  [4, "p78-ori-biochem-median", "oriole-composite-prog-cohort", "median-time-to-event", "Biochemical progression-free survival"],
  [5, "p78-ori-biochem-hr", "oriole-composite-prog-cohort", "relative-effect", "Biochemical progression-free survival"],
  [6, "p78-ori-pet-progress", "p78-ori-pet", "observed-proportion", "Progression at 6 months by untreated PSMA-avid lesions"],
  [7, "p78-ori-pet-pfs", "p78-ori-pet", "relative-effect", "Progression-free survival by untreated PSMA-avid lesions"],
  [8, "p78-ori-pet-new", "p78-ori-pet", "observed-proportion", "New metastases at 180 days by untreated PSMA-avid lesions"],
  [9, "p78-ori-pet-dmfs", "p78-ori-pet", "relative-effect", "Distant metastasis-free survival by untreated PSMA-avid lesions"],
  [10, "p78-ori-pet-dmfs-median", "p78-ori-pet", "median-time-to-event", "Distant metastasis-free survival by untreated PSMA-avid lesions"],
  [11, "p78-ori-mutations", "oriole-composite-prog-cohort", "observed-proportion", "Nonsynonymous ctDNA mutations detected at baseline"],
  [12, "p78-ori-absent", "p78-ori-absent", "comparison-test", "Progression-free survival by high-risk mutation status"],
  [13, "p78-ori-present", "p78-ori-present", "comparison-test", "Progression-free survival by high-risk mutation status"],
  [14, "p78-ori-clonality", "p78-ori-sabr", "comparison-test", "Baseline blood T-cell receptor clonality by progression at 180 days, radiotherapy arm"],
  [15, "p78-ori-pain", "oriole-composite-prog-cohort", "stated-comparison", "Brief Pain Inventory scores during follow-up"],
  [16, "p78-ori-pain-change", "oriole-composite-prog-cohort", "continuous-summary", "Change in Brief Pain Inventory score"],
] as const;

export function appendPool78Results(byPmid: Record<string, unknown[]>) {
  const oriole = byPmid["32215577"];
  for (const [index, id, cohort, kind, endpoint] of legacy) {
    const row = PaperResultSchema.parse(oriole[index]);
    if (!("endpoint" in row) || row.kind !== kind || row.endpoint !== endpoint || row.id
      || (index === 12 && !row.subgroup?.definition.includes("without a high-risk mutation"))
      || (index === 13 && !row.subgroup?.definition.includes("with a high-risk mutation"))) {
      throw new Error("Check the ORIOLE extraction before binding " + id);
    }
    const timed = kind === "relative-effect" || kind === "median-time-to-event";
    oriole[index] = { ...row, id, cohort, ...(timed && { timeOrigin: "randomization" }) };
  }
  // The final report also quotes the immature OS estimate from the original
  // analysis. Link that cut to the existing final OS row, preserving its ID.
  const survival = byPmid["34379443"];
  const index = survival.findIndex(row => (row as { id?: string }).id === "npc-gem2011-os-hr");
  const final = PaperResultSchema.parse(survival[index]);
  if (final.kind !== "relative-effect" || final.estimate !== 0.72 || final.supersedes) {
    throw new Error("Check the GEM20110714 survival cuts");
  }
  survival[index] = { ...final, supersedes: "p78-gem-early-os" };
  for (const [pmid, rows] of Object.entries(results)) (byPmid[pmid] ??= []).push(...rows);
}

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

const additions: Record<string, SliceAddition> = {
  "hnscc-treatment": addition([
    { id: "p78-hpv-all", description: "HPV-associated oropharyngeal cancer after definitive chemoradiotherapy", n: 115 },
    { id: "p78-hpv-negative", description: "No abnormal plasma HPV DNA test during surveillance", n: 87, containedIn: "p78-hpv-all" },
    { id: "p78-hpv-positive", description: "At least one abnormal HPV DNA test", n: 28, containedIn: "p78-hpv-all" },
    { id: "p78-hpv-repeat", description: "Patients retested after an abnormal HPV DNA result", n: 24, containedIn: "p78-hpv-positive" },
    { id: "p78-hpv-clear", description: "Retested patients without recurrence", n: 9, containedIn: "p78-hpv-repeat" },
    { id: "p78-hpv-twice", description: "Consecutive abnormal HPV DNA tests", n: 16, containedIn: "p78-hpv-positive" },
    { id: "p78-hpv-other", description: "Patients without consecutive abnormal tests", n: 99, containedIn: "p78-hpv-all" },
    { id: "p78-hpv-relapse", description: "Patients with biopsy-proven recurrence", n: 15, containedIn: ["p78-hpv-twice", "p78-hpv-repeat"] },
    { id: "p78-hpv-recent", description: "Patients sampled within six months before recurrence", n: 11, containedIn: "p78-hpv-relapse" },
    { id: "p78-hpv-no-relapse", description: "Participants without biopsy-proven recurrence", n: 100, containedIn: "p78-hpv-all" },
  ]),
  "nmibc-treatment": addition([
    { id: "p78-xpt-all", description: "Previous non-muscle-invasive bladder cancer at surveillance cystoscopy", n: 429, containedIn: "p78-xpt-screen" },
    { id: "p78-xpt-screen", description: "People screened for surveillance of non-muscle-invasive bladder cancer", n: 582 },
    { id: "p78-xpt-hg", description: "High-grade recurrences and reference negatives", n: 394, containedIn: "p78-xpt-all" },
    { id: "p78-xpt-cases", description: "Histologically confirmed recurrences", n: 58, containedIn: "p78-xpt-all" },
    { id: "p78-xpt-high", description: "High-grade recurrences", n: 23, containedIn: "p78-xpt-cases" },
    { id: "p78-xpt-low", description: "Low-grade Ta recurrences", n: 35, containedIn: "p78-xpt-cases" },
    { id: "p78-xpt-none", description: "Patients negative by the reference standard", n: 371, containedIn: "p78-xpt-all" },
    { id: "p78-xpt-positive", description: "Positive Xpert tests", n: 122, containedIn: "p78-xpt-all" },
    { id: "p78-xpt-negative", description: "Negative Xpert tests", n: 307, containedIn: "p78-xpt-all" },
    { id: "p78-xpt-hgpos", description: "Positive Xpert tests in the high-grade analysis", n: 107, containedIn: "p78-xpt-hg" },
    { id: "p78-xpt-hgneg", description: "Negative Xpert tests in the high-grade analysis", n: 287, containedIn: "p78-xpt-hg" },
    { id: "p78-xpt-matched", description: "Patients with all three test results", n: 405, containedIn: "p78-xpt-all" },
    { id: "p78-xpt-matched-cases", description: "All three tests available and recurrence confirmed", n: 56, containedIn: "p78-xpt-matched" },
    { id: "p78-xpt-matched-low", description: "Low-grade recurrence with all three tests available", n: 35, containedIn: "p78-xpt-matched-cases" },
    { id: "p78-xpt-matched-high", description: "High-grade recurrence with all three tests available", n: 21, containedIn: "p78-xpt-matched-cases" },
    { id: "p78-xpt-matched-neg", description: "Reference negatives with all three tests available", n: 349, containedIn: "p78-xpt-matched" },
    { id: "p78-xpt-bcg", description: "Prior intravesical BCG", n: 149, containedIn: "p78-xpt-all" },
    { id: "p78-xpt-recent", description: "BCG within three months before enrolment", n: 90, containedIn: "p78-xpt-bcg" },
    { id: "p78-xpt-naive", description: "No treatment before enrolment", n: 213, containedIn: "p78-xpt-all" },
    { id: "p78-xpt-follow", description: "Negative cystoscopy with one year of follow-up", n: 131, containedIn: "p78-xpt-all" },
    { id: "p78-xpt-cyto", description: "Valid cytology in the follow-up cohort", n: 129, containedIn: "p78-xpt-follow" },
    { id: "p78-xpt-fish", description: "UroVysion results in patients with negative cystoscopy at follow-up entry", n: 125, containedIn: "p78-xpt-follow" },
    { id: "p78-xpt-suspicious", description: "Suspicious cystoscopy followed by biopsy or resection", n: 80, containedIn: "p78-xpt-all" },
    { id: "p78-xpt-benign", description: "Suspicious cystoscopy with negative central pathology", n: 25, containedIn: "p78-xpt-suspicious" },
    { id: "p78-xpt-tah", description: "high-grade Ta recurrences", n: 9, containedIn: "p78-xpt-high" },
    { id: "p78-xpt-t1", description: "T1 recurrences", n: 5, containedIn: "p78-xpt-high" },
    { id: "p78-xpt-t2", description: "T2 recurrences", n: 4, containedIn: "p78-xpt-high" },
    { id: "p78-xpt-tis", description: "in situ recurrences", n: 5, containedIn: "p78-xpt-high" },
    { id: "p78-xpt-recent-cases", description: "Confirmed recurrences with recent BCG", n: 9, containedIn: "p78-xpt-recent" },
    { id: "p78-xpt-recent-negative", description: "Reference negatives with recent BCG", n: 81, containedIn: "p78-xpt-recent" },
    { id: "p78-xpt-bcg-cases", description: "Confirmed recurrences with any previous BCG", n: 13, containedIn: "p78-xpt-bcg" },
    { id: "p78-xpt-bcg-negative", description: "Reference negatives with any previous BCG", n: 136, containedIn: "p78-xpt-bcg" },
    { id: "p78-xpt-bcg-test-negative", description: "Negative Xpert with prior BCG", containedIn: "p78-xpt-bcg" },
    { id: "p78-xpt-naive-cases", description: "Confirmed recurrences with no previous treatment", n: 37, containedIn: "p78-xpt-naive" },
    { id: "p78-xpt-naive-negative", description: "Reference negatives with no previous treatment", n: 176, containedIn: "p78-xpt-naive" },
    { id: "p78-xpt-nn", description: "Negative Xpert and negative cystoscopy", n: 65, containedIn: "p78-xpt-follow" },
    { id: "p78-xpt-nn-high", description: "High-grade recurrence after negative Xpert and negative cystoscopy", n: 2, containedIn: "p78-xpt-nn" },
    { id: "p78-xpt-pn", description: "Positive Xpert and negative cystoscopy", n: 66, containedIn: "p78-xpt-follow" },
    { id: "p78-xpt-pn-high", description: "High-grade recurrence after positive Xpert and negative cystoscopy", n: 11, containedIn: "p78-xpt-pn" },
  ]),
  "nasopharyngeal-carcinoma": addition([
    { id: "p78-gem-next", description: "Patients starting subsequent systemic therapy", n: 194, containedIn: "npc-gem2011-itt", trial: "gem20110714" },
    { id: "p78-gem-ici", description: "Patients given checkpoint inhibitors after trial treatment", n: 20, containedIn: "npc-gem2011-itt", trial: "gem20110714" },
    { id: "p78-gem-long", description: "Observed survivors at five years", n: 35, containedIn: "npc-gem2011-itt", trial: "gem20110714" },
    { id: "p78-gem-long-gp", description: "Observed five-year survivors assigned gemcitabine and cisplatin", n: 25, containedIn: "p78-gem-long", trial: "gem20110714" },
    { id: "p78-gem-ebv", description: "Five-year survivors with EBV measurements", n: 29, containedIn: "p78-gem-long", trial: "gem20110714" },
    { id: "p78-gem-long-ici", description: "Five-year survivors who received checkpoint inhibitors", n: 8, containedIn: "p78-gem-long", trial: "gem20110714" },
    { id: "p78-gem-ebv-model", description: "Patients with baseline EBV DNA available for prognostic analysis", containedIn: "npc-gem2011-itt", trial: "gem20110714" },
  ]),
  "metastatic-prostate": addition([
    { id: "p78-ori-sabr", description: "Assigned stereotactic ablative radiotherapy", n: 36, containedIn: "oriole-composite-prog-cohort", trial: "oriole" },
    { id: "p78-ori-watch", description: "Assigned observation", n: 18, containedIn: "oriole-composite-prog-cohort", trial: "oriole" },
    { id: "p78-ori-pet", description: "Irradiated patients in the comparison by untreated PET-avid lesions", n: 35, containedIn: "p78-ori-sabr", trial: "oriole" },
    { id: "p78-ori-mutation", description: "Participants with detectable circulating tumour DNA or a high-risk germline variant", n: 22, containedIn: "oriole-composite-prog-cohort", trial: "oriole" },
    { id: "p78-ori-absent", description: "High-risk mutation absent in the molecular analysis", n: 15, containedIn: "p78-ori-mutation", trial: "oriole" },
    { id: "p78-ori-present", description: "High-risk mutation present in the molecular analysis", n: 7, containedIn: "p78-ori-mutation", trial: "oriole" },
    { id: "p78-ori-progress", description: "Participants who met the progression endpoint", n: 18, containedIn: "oriole-composite-prog-cohort", trial: "oriole" },
    { id: "p78-ori-next", description: "Participants receiving subsequent treatment", n: 29, containedIn: "oriole-composite-prog-cohort", trial: "oriole" },
    { id: "p78-ori-lesions", description: "Metastases treated with stereotactic ablative radiotherapy", containedIn: "p78-ori-sabr", trial: "oriole" },
    { id: "p78-ori-immune", description: "Participants with paired baseline and day 90 immune profiles", containedIn: "oriole-composite-prog-cohort", trial: "oriole" },
  ]),
};

export function appendPool78(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

type Mode = "single" | "rate" | "association" | "effect" | "subgroup";
function report(slice: SliceAddition, situation: Situation, intervention: InterventionItem[],
  comparator: InterventionItem[] = [], observation = false) {
  return (id: string, endpoint: Endpoint, statement: string, limit: string, mode: Mode, applicability: Record<string, string> = {}) => {
    const single = mode === "single";
    const inference = single ? "single-arm" : mode === "association" ? "prognostic-association"
      : mode === "effect" ? "randomized-comparison" : mode === "subgroup" ? "randomized-subgroup" : "rate-description";
    const repertoire = ["p78-ori-expanded", "p78-ori-contracted", "p78-ori-clusters"].includes(id);
    slice.bindings.push({ result: id, population: situation, intervention, comparator, endpoint,
      ...(repertoire && { assay: "Peripheral blood T-cell receptor sequencing, baseline and day 90" }),
      comparatorKind: single ? "none" : observation ? "observation" : "active" });
    const evidence: NonNullable<ClaimInput["evidence"]> = [{ result: id, direction: "supports", inference, applicability }];
    // Keep the prespecified PFS test distinct from the later descriptive
    // reassessment at the OS cutoff. Both estimates come from the same trial.
    if (id === "p78-gem-pfs") evidence.push({
      result: "npc-gem2011-pfs-hr", direction: "supports", inference: "randomized-comparison",
      overlapNote: "The original primary endpoint test and its later reassessment use the same randomised cohort.",
    });
    if (id === "p78-gem-early-os") evidence.push({
      result: "npc-gem2011-os-hr", direction: "supports", inference: "randomized-comparison",
      overlapNote: "The final survival analysis replaces the immature estimate from the original progression cutoff in the same randomised cohort.",
    });
    slice.claims.push({
      id, statement, situation, intervention, comparator, outcome: { endpoint },
      kind: endpoint === "adverse-event" ? "safety" : mode === "association" ? "prognosis" : single || mode === "rate" ? "rate" : "effect",
      evidence,
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), kind: "undercutting", target: { claim: id }, basis: { result: id },
      status: single ? "open" : "residual", statement: (single ? "There was no concurrent control group for this estimate. " : "") + limit,
    });
  };
}

const strategy = (id: string, qualifier: string): InterventionItem => ({ kind: "strategy", id, qualifier });
const marker = (id: string): InterventionItem => ({ kind: "observation", id });
const hn = additions["hnscc-treatment"];
const hpvCancer = { cancer: "hpv-positive-oropharyngeal-cancer" } satisfies Situation;
const hpv = report(hn, hpvCancer, [strategy("plasma-cthpvdna", "Surveillance after chemoradiotherapy")]);
const hpvAny = report(hn, hpvCancer, [marker("any-abnormal-cthpvdna")], [marker("persistently-negative-cthpvdna")]);
const hpvTwo = report(hn, hpvCancer, [marker("consecutive-abnormal-cthpvdna")], [marker("no-consecutive-abnormal-cthpvdna")]);
const hpvSample = "The unit is a blood sample. Each person could contribute several samples.";
const hpvTest = "These estimates depend on the assay, sampling schedule and recurrence frequency. Longer follow-up could reveal later recurrences.";
const hpvPost = "The researchers chose the repeated-test rule after seeing transient elevations. Independent validation is needed.";
const hpvTiming = "The groups were defined during surveillance after the survival clock started. These comparisons cannot show that testing improves survival.";
const hpvRepeat = "Only some people with an abnormal result had repeat samples. The small number of recurrences limits precision.";
const hpvFollow = "Most participants received reduced-dose chemoradiotherapy. Follow-up was short for late recurrence.";
const hpvLead = "The interval depends on blood collection and imaging schedules. Detecting a signal sooner does not establish longer survival.";
const hpvPattern = "Only people with confirmed recurrence contributed. Treatments could overlap and were chosen after recurrence.";

const nm = additions["nmibc-treatment"];
const xpert = strategy("xpert-bladder-monitor", "Urinary mRNA");
const fish = strategy("urovysion", "Urinary FISH");
const cytology = strategy("urine-cytology", "Urine cytology");
const xpt = report(nm, bladder, [xpert]);
const scope = report(nm, bladder, [strategy("white-light-cystoscopy", "Surveillance")]);
const paired = report(nm, bladder, [xpert], [fish, cytology]);
const combined = report(nm, bladder, [xpert, cytology], [xpert]);
const fishCombo = report(nm, bladder, [xpert, fish]);
const xptRiskGroups = report(nm, bladder, [marker("positive-xpert")], [marker("negative-xpert")]);
const fishGroups = report(nm, bladder, [marker("positive-urovysion")], [marker("negative-urovysion")]);
const xptScreen = "Indeterminate tests were excluded before calculating accuracy. The screened group also included other exclusions.";
const xptVerify = "Negative white-light cystoscopy generally lacked biopsy confirmation. Missed tumours could change the apparent accuracy.";
const xptHigh = "This analysis excludes low-grade recurrences. Its predictive values depend on the prevalence of high-grade disease.";
const xptStage = "Very few recurrences occurred in several stage groups. Complete detection in a small group cannot exclude missed disease elsewhere.";
const xptPaired = "Only people with results from all tests contributed. The tests used the same urine and the estimates are correlated.";
const xptBcg = "Prior therapy was not randomised. The recent BCG group overlaps the group with any prior BCG.";
const xptBiopsy = "Only selected suspicious lesions underwent biopsy. A negative urine test alone cannot establish that a biopsy is unnecessary.";
const xptRisk = "The follow-up groups differed in prior high-grade disease and intravesical therapy. Positive cytology was also more common with positive Xpert.";

const npc = additions["nasopharyngeal-carcinoma"];
const gp = ["gemcitabine", "cisplatin"];
const gem = report(npc, firstLine, gp, ["fluorouracil", "cisplatin"]);
const gpOnly = report(npc, firstLine, gp);
const ici = report(npc, { cancer: "nasopharyngeal", npcSetting: ["recurrent-or-metastatic"] }, [strategy("subsequent-checkpoint-inhibition", "After study chemotherapy")]);
const prognostic = (id: string) => report(npc, firstLine, [marker(id)], [marker(id + "-reference")]);
const sex = prognostic("baseline-sex");
const smoking = prognostic("baseline-smoking-status");
const sites = prognostic("metastatic-site-count");
const liver = prognostic("liver-metastasis-status");
const bone = prognostic("bone-metastasis-status");
const ecog = prognostic("baseline-ecog");
const ebv = prognostic("baseline-ebv-load");
const gemEarly = "Overall survival was immature at the original cutoff. The final survival analysis in the same patients replaces this estimate.";
const gemPfs = "This updates the original progression analysis in the same patients. The landmark tests had no adjustment for multiple comparisons.";
const gemLimit = "Overall survival was secondary. The statistical plan gave it no testing hierarchy and the reported tests were nominal.";
npc.defeaters.push({
  id: "p78-gem-final-os-limit", target: { claim: "npc-gem2011-os-hr" }, basis: { result: "npc-gem2011-os-hr" },
  kind: "undercutting", status: "residual", statement: gemLimit,
});
const gemDifference = "The confidence interval for the difference in medians includes zero. This test addresses a different question from the hazard ratio.";
const gemInteraction = "The trial lacked power for interaction testing. The text gives no subgroup ratios, which appear in a forest plot.";
const gemCensor = "Starting later therapy can depend on prognosis. Censoring at that point can bias the comparison.";
const gemNext = "Treatment after progression depended on subsequent clinical decisions and could influence overall survival.";
const gemSelected = "Only people starting another therapy contributed. The initial randomisation cannot establish which later therapy worked better.";
const gemIci = "The small group receiving immunotherapy was selected after progression. Its responses cannot establish comparative benefit.";
const gemObserved = "These are observed survivor counts as a share of the original arms. Kaplan-Meier estimates account for censoring differently.";
const gemLong = "Selection for survival after treatment breaks the original randomised comparison. Some progression observations were censored.";
const gemEbv = "EBV DNA testing was optional and this analysis selected long-term survivors. Clearance cannot be used here to predict benefit.";
const gemModel = "The multivariable analysis was exploratory. The text gives significance tests without corresponding adjusted effect sizes.";
const gemUnadjusted = "The univariable association may reflect other baseline characteristics. It cannot show who benefits from a particular chemotherapy.";

const prostate = additions["metastatic-prostate"];
const radiation: InterventionItem = { kind: "radiotherapy", id: "ablative-radiation" };
const ori = report(prostate, MHSPC, [radiation], [], true);
const oriOnly = report(prostate, MHSPC, [radiation]);
const watch = report(prostate, MHSPC, [marker("observation")]);
const oriBlood = report(prostate, MHSPC, [strategy("baseline-capp-seq", "Plasma and matched leukocyte sequencing")]);
const pet = report(prostate, MHSPC, [marker("no-untreated-pet-lesions")], [marker("untreated-pet-lesions")]);
const clonal = report(prostate, MHSPC, [marker("progression")], [marker("no-progression")]);
const oriPsa = "PSA changes do not measure symptoms or overall survival. The primary endpoint also counted imaging and clinical events.";
const oriLimit = "This was a small phase II trial. Crossover after the primary endpoint limits long-term comparisons.";
const oriPet = "The team planned treatment without the PET results. Coverage of PET lesions was not randomised and may reflect disease burden.";
const oriDna = "Little circulating tumour DNA was detectable. Tissue was unavailable to confirm the origin of each mutation.";
const oriMutation = "This exploratory analysis selected participants with detectable circulating tumour DNA or a high-risk germline variant. Separate tests do not establish an interaction.";
// The endpoint vocabulary has no immune-repertoire category. Anchor the
// treatment exposure and name the immune readout on the binding and result.
const oriImmune = "These exploratory blood measurements cannot establish that immune changes mediated clinical benefit.";
const oriPain = "The small sample limits detection of differences in pain. The questionnaire does not measure every aspect of quality of life.";
const oriLocal = "Control of treated lesions cannot exclude new disease elsewhere.";
const oriSafety = "A small trial with limited follow-up can miss uncommon or late serious effects.";
const oriProgress = "These subgroups formed after randomisation. Decisions about further treatment depended on subsequent progression.";

// HPV-associated oropharyngeal cancer after definitive chemoradiotherapy (PMID 32017652).
hpv("p78-hpv-success", "ctdna-detection", "The plasma assay gave a result for 999 of 1,006 samples.", hpvSample, "single");
hpv("p78-hpv-undetectable", "ctdna-detection", "Plasma HPV DNA stayed undetectable for 87 of 115 people.", hpvTest, "single");
hpv("p78-hpv-npv", "ctdna-detection", "The negative predictive value of consistently negative tests was 100% (95% CI 96% to 100%).", hpvTest, "single", { subgroup: hpvTest });
hpv("p78-hpv-recurrence", "recurrence-free-survival", "During follow-up, 15 of 115 people had a recurrence.", hpvFollow, "single");
hpv("p78-hpv-no-relapse", "ctdna-detection", "None of the 87 people with consistently negative blood tests had a diagnosed recurrence.", hpvTest, "single", { subgroup: hpvTest });
hpv("p78-hpv-abnormal", "ctdna-detection", "An abnormal blood test occurred in 28 people.", hpvTest, "single");
hpv("p78-hpv-first-time", "ctdna-detection", "The median time from completion of chemoradiotherapy to an abnormal test was 12.3 months.", hpvTest, "single", { subgroup: hpvTest });
hpv("p78-hpv-level", "ctdna-detection", "The median plasma HPV DNA level at the first abnormal test was 71 copies per millilitre.", hpvTest, "single", { subgroup: hpvTest });
hpv("p78-hpv-ppv", "ctdna-detection", "With any abnormal test, 15 of 28 people had a recurrence. The positive predictive value was 54%.", hpvTest, "single", { subgroup: hpvTest });
hpv("p78-hpv-next-draw", "ctdna-detection", "Of 28 people with an abnormal signal, 24 had a subsequent sample.", hpvRepeat, "single", { subgroup: hpvRepeat });
hpv("p78-hpv-clear", "ctdna-detection", "Among retested people without recurrence, 8 of 9 cleared the signal by the next sample.", hpvRepeat, "single", { subgroup: hpvRepeat });
hpv("p78-hpv-persist", "ctdna-detection", "All 15 retested patients with recurrence still had an elevated level.", hpvRepeat, "single", { subgroup: hpvRepeat });
hpv("p78-hpv-transient", "ctdna-detection", "About 8% had a temporary elevation without clinical recurrence.", hpvRepeat, "single");
hpv("p78-hpv-reclassified", "ctdna-detection", "Under the consecutive-test rule, 99 of 115 people tested negative.", hpvPost, "single", { analysis: hpvPost });
hpv("p78-hpv-two-npv", "ctdna-detection", "The negative predictive value with the repeated-test rule was 100%.", hpvPost, "single", { analysis: hpvPost, subgroup: hpvPost });
hpv("p78-hpv-two-ppv", "ctdna-detection", "After consecutive abnormal tests, 15 of 16 people had biopsy-proven recurrence, a positive predictive value of 94%.", hpvPost, "single", { analysis: hpvPost, subgroup: hpvPost });
hpv("p78-hpv-sensitivity", "ctdna-detection", "With the consecutive-test rule, sensitivity was 100%.", hpvPost, "single", { analysis: hpvPost, subgroup: hpvPost });
hpv("p78-hpv-specificity", "ctdna-detection", "With the consecutive-test rule, specificity was 99%.", hpvPost, "single", { analysis: hpvPost, subgroup: hpvPost });
hpv("p78-hpv-regional-distant", "ctdna-detection", "The authors reported 100% sensitivity for both local-regional and distant recurrences.", hpvRepeat, "single", { subgroup: hpvRepeat, confounded: hpvRepeat });
hpv("p78-hpv-lc", "local-recurrence", "Estimated local control at 2 years after chemoradiotherapy was 98%.", hpvFollow, "single");
hpv("p78-hpv-rc", "locoregional-recurrence", "Estimated regional control at 2 years after chemoradiotherapy was 97%.", hpvFollow, "single");
hpv("p78-hpv-lrc", "locoregional-recurrence-free", "Estimated locoregional control at 2 years after chemoradiotherapy was 96%.", hpvFollow, "single");
hpv("p78-hpv-dmfs", "distant-disease-free-survival", "Estimated distant metastasis-free survival at 2 years after chemoradiotherapy was 86%.", hpvFollow, "single");
hpv("p78-hpv-rfs", "recurrence-free-survival", "Estimated relapse-free survival at 2 years after chemoradiotherapy was 83%.", hpvFollow, "single");
hpv("p78-hpv-css", "disease-specific-survival", "Estimated cause-specific survival at 2 years after chemoradiotherapy was 97%.", hpvFollow, "single");
hpv("p78-hpv-os", "overall-survival", "Estimated overall survival at 2 years after chemoradiotherapy was 97%.", hpvFollow, "single");
hpvAny("p78-hpv-any-rfs", "recurrence-free-survival", "At 2 years, estimated relapse-free survival was 30% with any abnormal test and 100% in the rest of the cohort.", hpvTiming, "association", { confounded: hpvTiming });
hpvTwo("p78-hpv-repeat-rfs", "recurrence-free-survival", "At 2 years, estimated relapse-free survival was 5% with consecutive abnormal tests and 100% in the rest of the cohort.", hpvTiming, "association", { analysis: hpvTiming, confounded: hpvTiming });
hpvTwo("p78-hpv-repeat-lrc", "locoregional-recurrence-free", "At 2 years, estimated locoregional control was 65% with consecutive abnormal tests and 100% in the rest of the cohort.", hpvTiming, "association", { analysis: hpvTiming, confounded: hpvTiming });
hpvTwo("p78-hpv-repeat-dmfs", "distant-disease-free-survival", "At 2 years, estimated distant metastasis-free survival was 21% with consecutive abnormal tests and 100% in the rest of the cohort.", hpvTiming, "association", { analysis: hpvTiming, confounded: hpvTiming });
hpv("p78-hpv-local", "local-recurrence", "Of the 15 recurrences, 1 was local only.", hpvPattern, "single", { subgroup: hpvPattern });
hpv("p78-hpv-regional", "locoregional-recurrence", "Of the 15 recurrences, 1 was regional only.", hpvPattern, "single", { subgroup: hpvPattern });
hpv("p78-hpv-distant", "distant-metastasis", "Of the 15 recurrences, 10 were distant only.", hpvPattern, "single", { subgroup: hpvPattern });
hpv("p78-hpv-both", "distant-metastasis", "Of the 15 recurrences, 1 was local and distant.", hpvPattern, "single", { subgroup: hpvPattern });
hpv("p78-hpv-nodes", "distant-metastasis", "Of the 15 recurrences, 2 were regional and distant.", hpvPattern, "single", { subgroup: hpvPattern });
hpv("p78-hpv-sampled", "ctdna-detection", "Of 15 patients with recurrence, 11 had a blood draw in the preceding six months.", hpvLead, "single", { subgroup: hpvLead });
hpv("p78-hpv-before", "ctdna-detection", "Among those recently sampled, 10 of 11 had an abnormal signal before diagnosis.", hpvLead, "single", { subgroup: hpvLead });
hpv("p78-hpv-lead", "ctdna-detection", "Median lead time from the first abnormal blood test to biopsy confirmation was 3.9 months.", hpvLead, "single", { subgroup: hpvLead });
hpv("p78-hpv-missed", "ctdna-detection", "Four imaging examinations missed recurrence outside the scanned regions.", hpvLead, "single", { subgroup: hpvLead });
hpv("p78-hpv-exam", "recurrence-free-survival", "Clinical examination missed all 14 asymptomatic recurrences.", hpvPattern, "single", { subgroup: hpvPattern });
hpv("p78-hpv-salvage-dna", "ctdna-detection", "The authors reported that HPV DNA levels tracked disease control during salvage treatment.", hpvPattern, "single", { subgroup: hpvPattern });
hpv("p78-hpv-silent", "recurrence-free-survival", "Among patients with recurrence, 93% had asymptomatic recurrence.", hpvPattern, "single", { subgroup: hpvPattern });
hpv("p78-hpv-oligo", "recurrence-free-survival", "Among patients with recurrence, 67% had oligorecurrence.", hpvPattern, "single", { subgroup: hpvPattern });
hpv("p78-hpv-salvage", "treatment-received", "Among patients with recurrence, 53% had surgery or salvage radiotherapy.", hpvPattern, "single", { subgroup: hpvPattern });
hpv("p78-hpv-ici", "treatment-received", "Among patients with recurrence, 47% had checkpoint inhibitor treatment.", hpvPattern, "single", { subgroup: hpvPattern });
hpv("p78-hpv-dead", "disease-specific-survival", "At the cutoff, 3 of 15 people with recurrence died of disease.", hpvPattern, "single", { subgroup: hpvPattern });
hpv("p78-hpv-alive", "overall-survival", "At the cutoff, 7 of 15 people with recurrence were alive with disease.", hpvPattern, "single", { subgroup: hpvPattern });
hpv("p78-hpv-ned", "recurrence-free-survival", "At the cutoff, 5 of 15 people with recurrence had no evidence of disease.", hpvPattern, "single", { subgroup: hpvPattern });

// Previous non-muscle-invasive bladder cancer at surveillance cystoscopy (PMID 33793062).
xpt("p78-xpt-all-sensitivity", "local-recurrence", "For all recurrences, Xpert sensitivity was 60.3% (95% CI 47.5 to 71.9%).", xptVerify, "single", { subgroup: xptVerify });
xpt("p78-xpt-all-specificity", "local-recurrence", "For all recurrences, Xpert specificity was 76.5% (95% CI 72 to 80.6%).", xptVerify, "single", { subgroup: xptVerify });
xpt("p78-xpt-all-ppv", "local-recurrence", "For all recurrences, Xpert positive predictive value was 28.7% (95% CI 21.4 to 37.3%).", xptVerify, "single", { subgroup: xptVerify });
xpt("p78-xpt-all-npv", "local-recurrence", "For all recurrences, Xpert negative predictive value was 92.5% (95% CI 89 to 95%).", xptVerify, "single", { subgroup: xptVerify });
xpt("p78-xpt-all-accuracy", "local-recurrence", "For all recurrences, Xpert accuracy was 74.4% (95% CI 70 to 78.3%).", xptVerify, "single");
xpt("p78-xpt-all-prevalence", "local-recurrence", "The prevalence in the analysis of all recurrences was 13.5%.", xptVerify, "single");
xpt("p78-xpt-hg-sensitivity", "local-recurrence", "For high-grade recurrences, Xpert sensitivity was 87% (95% CI 67.9 to 95.5%).", xptHigh, "single", { subgroup: xptHigh });
xpt("p78-xpt-hg-specificity", "local-recurrence", "For high-grade recurrences, Xpert specificity was 76.5% (95% CI 72 to 80.6%).", xptHigh, "single", { subgroup: xptHigh });
xpt("p78-xpt-hg-ppv", "local-recurrence", "For high-grade recurrences, Xpert positive predictive value was 18.7% (95% CI 12.4 to 27.1%).", xptHigh, "single", { subgroup: xptHigh });
xpt("p78-xpt-hg-npv", "local-recurrence", "For high-grade recurrences, Xpert negative predictive value was 99% (95% CI 97 to 99.6%).", xptHigh, "single", { subgroup: xptHigh });
xpt("p78-xpt-hg-accuracy", "local-recurrence", "For high-grade recurrences, Xpert accuracy was 77.2% (95% CI 72.8 to 81%).", xptHigh, "single", { subgroup: xptHigh });
xpt("p78-xpt-hg-prevalence", "local-recurrence", "The prevalence in the analysis of high-grade recurrences was 5.8%.", xptHigh, "single", { subgroup: xptHigh });
xpt("p78-xpt-sens-tah", "local-recurrence", "Xpert detected 7 of 9 high-grade Ta recurrences.", xptStage, "single", { subgroup: xptStage });
xpt("p78-xpt-sens-low", "local-recurrence", "Xpert detected 15 of 35 low-grade Ta recurrences.", xptStage, "single", { subgroup: xptStage });
xpt("p78-xpt-sens-t1", "local-recurrence", "Xpert detected 5 of 5 T1 recurrences.", xptStage, "single", { subgroup: xptStage });
xpt("p78-xpt-sens-t2", "local-recurrence", "Xpert detected 4 of 4 T2 recurrences.", xptStage, "single", { subgroup: xptStage });
xpt("p78-xpt-sens-tis", "local-recurrence", "Xpert detected 4 of 5 in situ recurrences.", xptStage, "single", { subgroup: xptStage });
paired("p78-xpt-matched-sensitivity", "local-recurrence", "In paired samples, sensitivity was 59% for Xpert, 45% for UroVysion and 23% for cytology.", xptPaired, "rate", { subgroup: xptPaired });
paired("p78-xpt-matched-low-sensitivity", "local-recurrence", "In paired samples, low-grade sensitivity was 43% for Xpert, 29% for UroVysion and 8.6% for cytology.", xptPaired, "rate", { subgroup: xptPaired });
paired("p78-xpt-matched-high-sensitivity", "local-recurrence", "In paired samples, high-grade sensitivity was 86% for Xpert, 71% for UroVysion and 48% for cytology.", xptPaired, "rate", { subgroup: xptPaired });
paired("p78-xpt-matched-specificity", "local-recurrence", "In paired samples, specificity was 76% for Xpert, 73% for UroVysion and 88% for cytology.", xptPaired, "rate", { subgroup: xptPaired });
paired("p78-xpt-matched-ppv", "local-recurrence", "In paired samples, positive predictive value was 28% for Xpert, 21% for UroVysion and 24% for cytology.", xptPaired, "rate", { subgroup: xptPaired });
paired("p78-xpt-matched-npv", "local-recurrence", "In paired samples, negative predictive value was 92% for Xpert, 89% for UroVysion and 88% for cytology.", xptPaired, "rate", { subgroup: xptPaired });
paired("p78-xpt-matched-accuracy", "local-recurrence", "In paired samples, accuracy was 74% for Xpert, 69% for UroVysion and 79% for cytology.", xptPaired, "rate", { subgroup: xptPaired });
xpt("p78-xpt-matched-prevalence", "local-recurrence", "Recurrence prevalence was 14% among people with all three tests.", xptPaired, "single", { subgroup: xptPaired });
xpt("p78-xpt-recent-sensitivity", "local-recurrence", "With recent BCG, Xpert sensitivity was 78%.", xptBcg, "single", { subgroup: xptBcg });
xpt("p78-xpt-recent-specificity", "local-recurrence", "With recent BCG, Xpert specificity was 69%.", xptBcg, "single", { subgroup: xptBcg });
xpt("p78-xpt-bcg-sensitivity", "local-recurrence", "With any previous BCG, Xpert sensitivity was 69%.", xptBcg, "single", { subgroup: xptBcg });
xpt("p78-xpt-bcg-specificity", "local-recurrence", "With any previous BCG, Xpert specificity was 73%.", xptBcg, "single", { subgroup: xptBcg });
xpt("p78-xpt-bcg-negative", "local-recurrence", "With any previous BCG, Xpert negative predictive value was 96%.", xptBcg, "single", { subgroup: xptBcg });
xpt("p78-xpt-naive-sensitivity", "local-recurrence", "With no previous treatment, Xpert sensitivity was 57%.", xptBcg, "single", { subgroup: xptBcg });
xpt("p78-xpt-naive-specificity", "local-recurrence", "With no previous treatment, Xpert specificity was 81%.", xptBcg, "single", { subgroup: xptBcg });
xpt("p78-xpt-indeterminate", "local-recurrence", "Xpert was indeterminate for 10 of 582 people screened.", xptScreen, "single");
combined("p78-xpt-combined", "local-recurrence", "Adding cytology to Xpert did not increase sensitivity in this sample.", xptPaired, "rate", { subgroup: xptPaired });
fishCombo("p78-xpt-additional", "local-recurrence", "Adding UroVysion to Xpert would have identified one additional high-grade tumour.", xptPaired, "single", { subgroup: xptPaired });
scope("p78-xpt-biopsy", "local-recurrence", "Central pathology was negative in 25 of 80 people biopsied after suspicious cystoscopy.", xptBiopsy, "single", { subgroup: xptBiopsy });
xpt("p78-xpt-benign", "local-recurrence", "Xpert was negative in 16 of 25 people with suspicious cystoscopy and negative pathology.", xptBiopsy, "single", { subgroup: xptBiopsy });
xptRiskGroups("p78-xpt-hr-any", "time-to-recurrence", "After negative cystoscopy, the hazard ratio for any recurrence with positive versus negative Xpert was 2.7 (95% CI 1.2 to 5.9).", xptRisk, "association", { subgroup: xptRisk, confounded: xptRisk });
xptRiskGroups("p78-xpt-hr-high", "time-to-recurrence", "After negative cystoscopy, the hazard ratio for high-grade recurrence with positive versus negative Xpert was 6.8 (95% CI 1.5 to 30.9).", xptRisk, "association", { subgroup: xptRisk, confounded: xptRisk });
xptRiskGroups("p78-xpt-lg", "time-to-recurrence", "The study found no difference in low-grade recurrence rates by baseline Xpert result.", xptRisk, "association", { subgroup: xptRisk, confounded: xptRisk });
xptRiskGroups("p78-xpt-prior-risk", "local-recurrence", "Prior high-grade disease was more common with a positive Xpert test than with a negative test.", xptRisk, "association", { subgroup: xptRisk, confounded: xptRisk });
xptRiskGroups("p78-xpt-cytology", "local-recurrence", "Cytology was positive in 22.7% with positive Xpert and 6.3% with negative Xpert.", xptRisk, "rate", { subgroup: xptRisk, confounded: xptRisk });
xptRiskGroups("p78-xpt-follow-any", "local-recurrence", "After negative cystoscopy, 21 of 66 people with positive Xpert and 9 of 65 with negative Xpert had a recurrence.", xptRisk, "rate", { subgroup: xptRisk, confounded: xptRisk });
xptRiskGroups("p78-xpt-follow-high", "local-recurrence", "After negative cystoscopy, 11 of 66 people with positive Xpert and 2 of 65 with negative Xpert had high-grade recurrence.", xptRisk, "rate", { subgroup: xptRisk, confounded: xptRisk });
xptRiskGroups("p78-xpt-follow-low", "local-recurrence", "After negative cystoscopy, 10 of 66 people with positive Xpert and 7 of 65 with negative Xpert had low-grade recurrence.", xptRisk, "rate", { subgroup: xptRisk, confounded: xptRisk });
xpt("p78-xpt-nn-high-ta", "local-recurrence", "Both high-grade recurrences in the negative Xpert follow-up group were Ta.", xptStage, "single", { subgroup: xptStage });
xpt("p78-xpt-pn-ta", "local-recurrence", "Of 11 high-grade recurrences after positive Xpert and negative cystoscopy, 2 were Ta.", xptStage, "single", { subgroup: xptStage });
xpt("p78-xpt-pn-t1", "local-recurrence", "Of 11 high-grade recurrences after positive Xpert and negative cystoscopy, 4 were T1.", xptStage, "single", { subgroup: xptStage });
xpt("p78-xpt-pn-tis", "local-recurrence", "Of 11 high-grade recurrences after positive Xpert and negative cystoscopy, 5 were in situ.", xptStage, "single", { subgroup: xptStage });
fishGroups("p78-xpt-fish", "local-recurrence", "In people with negative cystoscopy, recurrence was more frequent with a positive UroVysion result.", xptRisk, "association", { subgroup: xptRisk, confounded: xptRisk });

// GEM20110714 first-line chemotherapy for recurrent or metastatic nasopharyngeal carcinoma (PMID 34379443).
gem("p78-gem-early-os", "overall-survival", "At the original progression analysis the immature hazard ratio for death was 0.62, superseded by 0.72 at final overall survival analysis for gemcitabine versus fluorouracil, each with cisplatin.", gemEarly, "effect", { immature: gemEarly, superseded: gemEarly });
gem("p78-gem-pfs", "progression-free-survival", "The primary progression analysis gave a hazard ratio of 0.55 for gemcitabine versus fluorouracil, each with cisplatin. At the survival update it was 0.54 (95% CI 0.43 to 0.67).", gemPfs, "effect");
gem("p78-gem-pfs-1y", "progression-free-survival", "Estimated progression-free survival at 1 year was 21.2% with gemcitabine and 6% with fluorouracil, each with cisplatin.", gemPfs, "rate");
gem("p78-gem-pfs-3y", "progression-free-survival", "Estimated progression-free survival at 3 years was 8.5% with gemcitabine and 1.1% with fluorouracil, each with cisplatin.", gemPfs, "rate");
gem("p78-gem-pfs-5y", "progression-free-survival", "Estimated progression-free survival at 5 years was 7.6% with gemcitabine and 0% with fluorouracil, each with cisplatin.", gemPfs, "rate");
gem("p78-gem-os-1y", "overall-survival", "Estimated overall survival at 1 year was 79.9% with gemcitabine and 71.8% with fluorouracil, each with cisplatin.", gemLimit, "rate");
gem("p78-gem-os-3y", "overall-survival", "Estimated overall survival at 3 years was 31% with gemcitabine and 20.4% with fluorouracil, each with cisplatin.", gemLimit, "rate");
gem("p78-gem-os-5y", "overall-survival", "Estimated overall survival at 5 years was 19.2% with gemcitabine and 7.8% with fluorouracil, each with cisplatin.", gemLimit, "rate");
gem("p78-gem-deaths", "overall-survival", "By final follow-up, 148 of 181 people assigned gemcitabine and 166 of 181 assigned fluorouracil had died.", gemLimit, "rate");
gem("p78-gem-gap", "overall-survival", "The estimated difference in median survival was 3.53 months (95% CI −0.95 to 8.02).", gemDifference, "effect");
gem("p78-gem-rmst", "overall-survival", "Over 88.73 months, average survival was 33.0 months with gemcitabine and 25.4 months with fluorouracil, each with cisplatin.", gemLimit, "effect");
gem("p78-gem-heterogeneity", "overall-survival", "The authors described generally consistent survival results, with exceptions for de novo metastasis and bone involvement.", gemInteraction, "rate");
gem("p78-gem-censored-hr", "overall-survival", "When follow-up stopped at second-line therapy, the hazard ratio for death with gemcitabine versus fluorouracil was 0.51 (95% CI 0.36 to 0.71).", gemCensor, "effect");
gem("p78-gem-censored-median", "overall-survival", "When follow-up stopped at second-line therapy, median survival was 29.3 months with gemcitabine and 16.1 months with fluorouracil.", gemCensor, "rate");
gem("p78-gem-next", "treatment-received", "After trial chemotherapy, 51.9% of the gemcitabine group and 55.2% of the fluorouracil group started another systemic therapy.", gemNext, "rate");
gem("p78-gem-cross", "treatment-received", "After trial chemotherapy, 23.2% of the gemcitabine group received a fluoropyrimidine and 26% of the fluorouracil group received gemcitabine.", gemNext, "rate");
gem("p78-gem-checkpoint", "treatment-received", "Ten people in each treatment arm subsequently received checkpoint inhibitors.", gemNext, "rate");
gem("p78-gem-platinum", "treatment-received", "Among those starting subsequent treatment, 68.1% in the original gemcitabine group and 83% in the fluorouracil group had platinum combination chemotherapy.", gemSelected, "rate", { subgroup: gemSelected });
gem("p78-gem-response", "objective-response", "On subsequent treatment, overall response was 20.2% in the original gemcitabine group and partial response was 17% in the fluorouracil group.", gemSelected, "rate", { subgroup: gemSelected });
gem("p78-gem-stable", "objective-response", "Among those starting subsequent treatment, 44.7% in the original gemcitabine group and 52% in the fluorouracil group had stable disease.", gemSelected, "rate", { subgroup: gemSelected });
gem("p78-gem-progress", "clinical-progression", "Among those starting subsequent treatment, 23.4% in the original gemcitabine group and 20% in the fluorouracil group had progressive disease.", gemSelected, "rate", { subgroup: gemSelected });
gem("p78-gem-second", "treatment-received", "Among those starting subsequent treatment, 37.2% in the original gemcitabine group and 47% in the fluorouracil group had a further line of treatment.", gemSelected, "rate", { subgroup: gemSelected });
ici("p78-gem-ici-pr", "objective-response", "Among later checkpoint inhibitor recipients, 30% had partial response.", gemIci, "single", { subgroup: gemIci });
ici("p78-gem-ici-sd", "objective-response", "Among later checkpoint inhibitor recipients, 30% had stable disease.", gemIci, "single", { subgroup: gemIci });
ici("p78-gem-ici-pd", "clinical-progression", "Among later checkpoint inhibitor recipients, 40% had progression.", gemIci, "single", { subgroup: gemIci });
gem("p78-gem-long", "overall-survival", "The observed proportions surviving at least five years were 13.8% on gemcitabine and 5.5% on fluorouracil.", gemObserved, "rate");
gem("p78-gem-long-progressed", "progression-free-survival", "Among five-year survivors, the reported rates of progression were 60% in the gemcitabine group and 90% in the fluorouracil group.", gemLong, "rate", { subgroup: gemLong });
gem("p78-gem-long-censor", "progression-free-survival", "Among five-year survivors, the reported rates of censoring for progression-free survival were 24% in the gemcitabine group and 10% in the fluorouracil group.", gemLong, "rate", { subgroup: gemLong });
gpOnly("p78-gem-long-free", "progression-free-survival", "Among five-year survivors on gemcitabine, 4 of 25 had no progression by that point.", gemLong, "single", { subgroup: gemLong });
gem("p78-gem-ebv-negative", "ctdna-detection", "Among tested five-year survivors, 38.1% on gemcitabine and 12.5% on fluorouracil had undetectable EBV DNA at baseline.", gemEbv, "rate", { subgroup: gemEbv });
gem("p78-gem-ebv-clear", "ctdna-detection", "Among tested five-year survivors, 61.9% on gemcitabine and 75% on fluorouracil had detectable EBV DNA that cleared after treatment.", gemEbv, "rate", { subgroup: gemEbv });
gem("p78-gem-long-ici", "treatment-received", "Among five-year survivors, 4 of 25 on gemcitabine and 4 of 10 on fluorouracil had received checkpoint inhibitors.", gemLong, "rate", { subgroup: gemLong });
gem("p78-gem-durable", "objective-response", "Among five-year survivors given checkpoint inhibitors, 2 of 4 in each original arm had a response lasting over two years.", gemIci, "rate", { subgroup: gemIci });
gem("p78-gem-adjusted-gp", "overall-survival", "In the multivariable model, assignment to gemcitabine with cisplatin was associated with longer survival.", gemModel, "effect", { analysis: gemModel });
ecog("p78-gem-adjusted-ecog", "overall-survival", "In the multivariable model, better performance status was associated with longer survival.", gemModel, "association", { analysis: gemModel, confounded: gemModel });
liver("p78-gem-adjusted-liver", "overall-survival", "In the multivariable model, absence of liver metastasis was associated with longer survival.", gemModel, "association", { analysis: gemModel, confounded: gemModel });
ebv("p78-gem-adjusted-ebv", "overall-survival", "In the multivariable model, low baseline EBV DNA was associated with longer survival.", gemModel, "association", { analysis: gemModel, subgroup: gemModel, confounded: gemModel });
sex("p78-gem-unadjusted-sex", "overall-survival", "The univariable analysis linked sex to overall survival.", gemUnadjusted, "association", { analysis: gemUnadjusted, confounded: gemUnadjusted });
smoking("p78-gem-unadjusted-smoking", "overall-survival", "The univariable analysis linked smoking status to overall survival.", gemUnadjusted, "association", { analysis: gemUnadjusted, confounded: gemUnadjusted });
ecog("p78-gem-unadjusted-ecog", "overall-survival", "The univariable analysis linked performance status to overall survival.", gemUnadjusted, "association", { analysis: gemUnadjusted, confounded: gemUnadjusted });
sites("p78-gem-unadjusted-sites", "overall-survival", "The univariable analysis linked number of metastatic sites to overall survival.", gemUnadjusted, "association", { analysis: gemUnadjusted, confounded: gemUnadjusted });
liver("p78-gem-unadjusted-liver", "overall-survival", "The univariable analysis linked liver metastasis to overall survival.", gemUnadjusted, "association", { analysis: gemUnadjusted, confounded: gemUnadjusted });
bone("p78-gem-unadjusted-bone", "overall-survival", "The univariable analysis linked bone metastasis to overall survival.", gemUnadjusted, "association", { analysis: gemUnadjusted, confounded: gemUnadjusted });
ebv("p78-gem-unadjusted-ebv", "overall-survival", "The univariable analysis linked baseline EBV DNA to overall survival.", gemUnadjusted, "association", { analysis: gemUnadjusted, subgroup: gemUnadjusted, confounded: gemUnadjusted });

// ORIOLE recurrent hormone-sensitive oligometastatic prostate cancer (PMID 32215577).
ori("p78-ori-psa", "biochemical-or-clinical-failure", "PSA progression occurred in 4 of 36 participants assigned radiotherapy and 9 of 18 assigned observation.", oriPsa, "effect");
ori("p78-ori-pfs-median", "progression-free-survival", "Median progression-free survival was not reached with radiotherapy and was 5.8 months with observation.", oriLimit, "effect");
ori("p78-ori-pfs-hr", "progression-free-survival", "The hazard ratio for progression or death with radiotherapy versus observation was 0.30 (95% CI 0.11 to 0.81).", oriLimit, "effect");
ori("p78-ori-biochem-median", "biochemical-or-clinical-failure", "Median biochemical progression-free survival was not reached with radiotherapy and was 6.4 months with observation.", oriLimit, "effect");
ori("p78-ori-biochem-hr", "biochemical-or-clinical-failure", "For biochemical progression-free survival, the hazard ratio with radiotherapy versus observation was 0.31 (95% CI 0.13 to 0.75).", oriLimit, "effect");
pet("p78-ori-pet-progress", "clinical-progression", "Progression occurred in 1 of 19 men with no untreated PET lesions and 6 of 16 with untreated lesions.", oriPet, "association", { analysis: oriPet, subgroup: oriPet, confounded: oriPet });
pet("p78-ori-pet-pfs", "progression-free-survival", "For progression-free survival, the hazard ratio with no untreated PET lesions versus residual lesions was 0.26.", oriPet, "association", { analysis: oriPet, subgroup: oriPet, confounded: oriPet });
pet("p78-ori-pet-new", "distant-metastasis", "New metastases occurred in 3 of 19 men without untreated PET lesions and 10 of 16 with untreated lesions.", oriPet, "association", { analysis: oriPet, subgroup: oriPet, confounded: oriPet });
pet("p78-ori-pet-dmfs", "distant-disease-free-survival", "For distant metastasis-free survival, the hazard ratio with no untreated PET lesions versus residual lesions was 0.19.", oriPet, "association", { analysis: oriPet, subgroup: oriPet, confounded: oriPet });
pet("p78-ori-pet-dmfs-median", "distant-disease-free-survival", "Median distant metastasis-free survival was 29 months without untreated PET lesions and 6 months with untreated lesions.", oriPet, "association", { analysis: oriPet, subgroup: oriPet, confounded: oriPet });
oriBlood("p78-ori-mutations", "ctdna-detection", "Baseline blood testing found nonsynonymous mutations in 20 of 54 participants.", oriDna, "single");
ori("p78-ori-absent", "progression-free-survival", "In the subgroup without high-risk mutations, progression-free survival was longer with radiotherapy than observation.", oriMutation, "subgroup", { analysis: oriMutation, subgroup: oriMutation });
ori("p78-ori-present", "progression-free-survival", "In the subgroup with high-risk mutations, the study did not detect a progression-free survival difference.", oriMutation, "subgroup", { analysis: oriMutation, subgroup: oriMutation });
clonal("p78-ori-clonality", "clinical-progression", "In the radiotherapy arm, baseline T-cell receptor clonality was higher among men who later progressed.", oriImmune, "association", { analysis: oriImmune, subgroup: oriImmune, confounded: oriImmune });
ori("p78-ori-pain", "quality-of-life", "The study detected no difference in pain scores between groups or within groups over time.", oriPain, "rate");
ori("p78-ori-pain-change", "quality-of-life", "The median change in pain score was zero in each arm.", oriPain, "rate");
oriOnly("p78-ori-local", "local-treatment-success", "Local control at 6 months was 98.9% for treated lesions.", oriLocal, "single", { subgroup: oriLocal });
ori("p78-ori-safety", "adverse-event", "The trial reported no grade 3 or higher adverse events.", oriSafety, "rate");
oriOnly("p78-ori-coverage", "treatment-received", "Baseline PET showed lesions outside the radiation fields in 16 of 36 men assigned radiotherapy.", oriPet, "single", { subgroup: oriPet });
pet("p78-ori-pet-median", "progression-free-survival", "Median progression-free survival was not reached without untreated PET lesions and was 11.8 months with untreated lesions.", oriPet, "association", { analysis: oriPet, subgroup: oriPet, confounded: oriPet });
ori("p78-ori-biochem-only", "biochemical-or-clinical-failure", "Among men who progressed, 2 of 7 on radiotherapy and 7 of 11 under observation had biochemical progression alone.", oriProgress, "rate", { subgroup: oriProgress });
ori("p78-ori-salvage", "treatment-received", "Among those receiving further treatment, 6 of 14 assigned radiation and 14 of 15 assigned observation next had ablative radiotherapy.", oriProgress, "rate", { subgroup: oriProgress });
watch("p78-ori-cross", "treatment-received", "Of 18 men assigned observation, 15 later sought radiation.", oriLimit, "single", { subgroup: oriLimit });
ori("p78-ori-signature", "progression-free-survival", "The authors suggested that the association with radiotherapy might differ by high-risk mutation status.", oriMutation, "rate", { analysis: oriMutation, subgroup: oriMutation });
clonal("p78-ori-concentration", "clinical-progression", "Neither arm showed a significant difference in baseline circulating tumour DNA concentration by subsequent progression.", oriDna, "association", { analysis: oriDna, confounded: oriDna });
oriBlood("p78-ori-burden", "ctdna-detection", "The mean was 1.3 nonsynonymous mutations per participant.", oriDna, "single", { analysis: oriDna });
oriBlood("p78-ori-allele", "ctdna-detection", "The median variant allele fraction was 0.25%.", oriDna, "single", { analysis: oriDna });
clonal("p78-ori-clones-sabr", "clinical-progression", "With radiotherapy, baseline clonality was 0.082085 among men who progressed and 0.026051 among those who did not.", oriImmune, "association", { analysis: oriImmune, subgroup: oriImmune, confounded: oriImmune });
clonal("p78-ori-clones-watch", "clinical-progression", "With observation, baseline clonality was 0.084299 among men who progressed and 0.060002 among those who did not.", oriImmune, "association", { analysis: oriImmune, subgroup: oriImmune, confounded: oriImmune });
ori("p78-ori-expanded", "treatment-received", "At day 90, the radiation group had significantly more expanded T-cell clones than the observation group.", oriImmune, "rate", { subgroup: oriImmune });
ori("p78-ori-contracted", "treatment-received", "At day 90, more T-cell clones contracted with radiation, but the difference was not statistically significant.", oriImmune, "rate", { subgroup: oriImmune });
oriOnly("p78-ori-clusters", "treatment-received", "At day 90, all 3 participants with clusters of similar expanded T-cell receptors were in the radiation arm.", oriImmune, "single", { subgroup: oriImmune });
