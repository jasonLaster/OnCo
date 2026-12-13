import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as gastricArms } from "./gastric-gej-treatment/bindings";
import { cpsOne, cpsTen, negative } from "./gastric-gej-treatment/situations";
import { arms as oesophagealArms } from "./oesophageal-treatment/bindings";
import { tap } from "./oesophageal-treatment/situations";

// Europe PMC fullTextXML, SHA-256 of the downloaded JATS before text extraction.
// PMC3551633 007255cd50aa0341894f4b4fc6acbc7d6ba5288d97072aeb2e17ae55e5ff0a41
// PMC8348431 fba92f53f962ee12d1ec7e6fbb2a0d81ded404176b9e3ba701835445f8603811
// PMC13595130 95e43ea2dc33ead62863defcd50c0132e67eae41828ce0a2de89351b1435ec52
// PMC13546845 8a9eee344c215a7ffe7d1b8b602b193b4cada838b777d2045e4798de491c7a9c

const gastric: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p69-hip", n: 1062, description: "Resected gastric cancer with macroscopic serosal invasion and no distant or peritoneal metastases in ten randomised trials in China and Japan." },
    { id: "p69-hip-mmc", containedIn: "p69-hip", description: "Trials using mitomycin C." },
    { id: "p69-hip-fu", containedIn: "p69-hip", description: "Trials using fluorouracil as the main drug." },
    { id: "p69-hip-without", containedIn: "p69-hip", description: "Trials without systemic chemotherapy." },
    { id: "p69-hip-with", containedIn: "p69-hip", description: "Trials with systemic chemotherapy." },
    { id: "p69-hip-quality", containedIn: "p69-hip", description: "Trials remaining after exclusion of low-quality studies." },
    { id: "p69-hip-koga", containedIn: ["p69-hip", "p69-hip-mmc", "p69-hip-without"], description: "Koga S and colleagues, 1988. Groups as reported for mortality in the review." },
    { id: "p69-hip-hamazoe", containedIn: ["p69-hip", "p69-hip-mmc", "p69-hip-without"], description: "Hamazoe R and colleagues, 1993. Groups as reported for mortality in the review." },
    { id: "p69-hip-deaths-hamazoe", containedIn: "p69-hip-hamazoe", description: "Deaths in the Hamazoe trial, irrespective of cause." },
    { id: "p69-hip-fujimura", containedIn: ["p69-hip", "p69-hip-mmc", "p69-hip-without"], description: "Fujimura T and colleagues, 1994. Groups as reported for mortality in the review." },
    { id: "p69-hip-deaths-fujimura", containedIn: "p69-hip-fujimura", description: "Deaths in the Fujimura trial, irrespective of cause." },
    { id: "p69-hip-ikeguchi", containedIn: ["p69-hip", "p69-hip-mmc", "p69-hip-with"], description: "Ikeguchi M and colleagues, 1995. Groups as reported for mortality in the review." },
    { id: "p69-hip-deaths-ikeguchi", containedIn: "p69-hip-ikeguchi", description: "Deaths in the Ikeguchi trial, irrespective of cause." },
    { id: "p69-hip-fujimoto", containedIn: ["p69-hip", "p69-hip-mmc", "p69-hip-without"], description: "Fujimoto S and colleagues, 1998. Groups as reported for mortality in the review." },
    { id: "p69-hip-deaths-fujimoto", containedIn: "p69-hip-fujimoto", description: "Deaths in the Fujimoto trial, irrespective of cause." },
    { id: "p69-hip-yonemura", containedIn: ["p69-hip", "p69-hip-mmc", "p69-hip-without", "p69-hip-recurrence"], description: "Yonemura Y and colleagues, 2001. Groups as reported for mortality in the review." },
    { id: "p69-hip-zuo", containedIn: ["p69-hip", "p69-hip-fu", "p69-hip-with"], description: "Zuo Y and colleagues, 2004. Groups as reported for mortality in the review." },
    { id: "p69-hip-wei", containedIn: ["p69-hip", "p69-hip-fu", "p69-hip-without"], description: "Wei G and colleagues, 2005. Groups as reported for mortality in the review." },
    { id: "p69-hip-zhang", containedIn: ["p69-hip", "p69-hip-mmc", "p69-hip-with", "p69-hip-recurrence"], description: "Zhang GY and colleagues, 2007. Groups as reported for mortality in the review." },
    { id: "p69-hip-deng", containedIn: ["p69-hip", "p69-hip-fu", "p69-hip-with"], description: "Deng HJ and colleagues, 2009. Groups as reported for mortality in the review." },
    { id: "p69-hip-recurrence", containedIn: "p69-hip", description: "The two trials reporting peritoneal recurrence for all participants." },
    { id: "p69-hip-marrow", containedIn: "p69-hip", description: "Participants in the 5 trials reporting bone marrow suppression." },
    { id: "p69-hip-leak", containedIn: "p69-hip", description: "Participants in the 5 trials reporting anastomotic leakage." },
    { id: "p69-hip-fistula", containedIn: "p69-hip", description: "Participants in the 3 trials reporting bowel fistula." },
    { id: "p69-hip-ileus", containedIn: "p69-hip", description: "Participants in the 3 trials reporting adhesive ileus." },
    { id: "p69-hip-liver", containedIn: "p69-hip", description: "Participants in the 5 trials reporting liver dysfunction." },
    { id: "p69-key-all-responders", trial: "keynote-859", containedIn: "gge-k859", description: "Participants with a complete or partial response, all scores." },
    { id: "p69-key-one-responders", trial: "keynote-859", containedIn: ["p69-key-all-responders", "gge-k859-one"], description: "Participants with a complete or partial response, PD-L1 CPS ≥1." },
    { id: "p69-key-high-responders", trial: "keynote-859", containedIn: ["p69-key-one-responders", "gge-k859-high"], description: "Participants with a complete or partial response, PD-L1 CPS ≥10." },
  ],
};

const gall: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p69-gb", n: 1789, description: "Resected T2 gallbladder cancer in retrospective studies included in the review by Kang and colleagues." },
    { id: "p69-gb-os", containedIn: "p69-gb", description: "Studies contributing overall survival by tumour location." },
    { id: "p69-gb-omit", containedIn: "p69-gb-os", description: "Survival analysis excluding the study by Lee W and colleagues." },
    { id: "p69-gb-peritoneal", n: 347, containedIn: "p69-gb", description: "Patients with peritoneal-side tumours in the comparison of surgical extent." },
    { id: "p69-gb-hepatic", n: 459, containedIn: "p69-gb", description: "Patients with hepatic-side tumours in the comparison of surgical extent." },
    { id: "p69-gb-recurrence", n: 1394, containedIn: "p69-gb", description: "Five studies reporting recurrence after resection." },
  ],
};

const oesophagus: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p69-rat-tap-responders", trial: "rationale-306", containedIn: "oes-rat-tap", description: "Participants with a complete or partial response, PD-L1 TAP ≥5%." },
  ],
};

const limits = {
  hipOS: "The review describes a survival benefit using a risk ratio below one. It pools deaths at different follow-up times across trials in Japan and China.",
  hipSub: "The comparisons across trial regimens and quality groups share patients with the pooled analysis. They do not test for an interaction.",
  hipDeath: "These are deaths reported by the review for one trial. Follow-up varied between trials, and the pooled estimate includes these participants.",
  hipWei: "The review gives different denominators for mortality and complete resection in this trial. These counts use only the mortality columns.",
  hipFatal: "Only people who died enter these denominators. The comparison cannot estimate the chance of recurrence among all patients assigned to surgery.",
  hipRec: "Only two trials reported peritoneal recurrence for all participants. Both included patients with complete resection.",
  hipHarm: "Reporting of complications varied between trials. The wide confidence interval includes both lower and higher risk.",
  gbOS: "All studies were retrospective. Tumour location definitions varied and the survival estimates differed substantially between studies. The reported chi-square test assesses heterogeneity.",
  gbSurgery: "Selection for surgery was nonrandom and the extent of lymph node removal varied. The estimates cannot establish equivalence of the operations or a treatment interaction.",
  gbRec: "Recurrence estimates varied substantially between retrospective studies. The lower confidence limit of the pooled odds ratio reaches one.",
  keyEff: "This follow-up includes the original trial participants. Subsequent treatment may influence overall survival.",
  keySub: "The combined positive score populations overlap. The study lacked power for formal comparisons between subgroups.",
  events: "These are observed events by the cut-off. The survival analysis also accounts for differing observation times.",
  response: "Only people who responded enter this analysis. Their groups formed during treatment and the duration clock starts at response.",
  keySafety: "Attribution to treatment reflects investigator judgement. Patients may have several events, and the any-grade count includes severe cases.",
  allCause: "Events were counted regardless of cause. These counts cannot establish how many events the drugs caused.",
  immune: "A sponsor-defined list captured immune-mediated events and infusion reactions regardless of investigator attribution.",
  disposition: "Stopping treatment could reflect disease progression or other causes. The reported counts are reproduced separately because they do not reconcile exactly with the treated totals.",
  later: "Subsequent treatment was not randomly assigned and could influence overall survival.",
  ratConsistency: "The authors describe consistency across the subgroups in the forest plot. They do not report an interaction test for previous definitive therapy, and the TAP analysis itself was post hoc.",
  ratEff: "The tumour area positivity analysis was post hoc. Few people remained under observation at later time points.",
  ratSafety: "This post hoc subgroup includes only treated patients. The study counted events with missing causality as treatment related. Severe events also count at any grade.",
  immuneRat: "These are immune-mediated events in a post hoc subgroup. Their definition differs from the treatment-related event table.",
  early: "The authors selected events based on earlier differences between arms. These treatment-emergent events can have causes other than treatment.",
  qol: "Higher scores indicate better function or health. The subgroup was post hoc and the authors applied no correction for multiple comparisons.",
  symptoms: "Lower symptom scores indicate improvement. These post hoc comparisons used nominal tests without adjustment for multiplicity.",
};

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;
type Design = "review" | "location" | "surgery" | "trial" | "subgroup" | "post-hoc";
type Clock = NonNullable<ClaimInput["outcome"]>["timeOrigin"];

function study(slice: SliceAddition, situation: Situation, arms: Contrast, design: Design) {
  const { intervention, comparator, assay, regimen } = arms;
  return (result: string, endpoint: Endpoint, statement: string, limit: keyof typeof limits, timeOrigin?: Clock) => {
    const id = result + "-claim";
    const safety = endpoint === "adverse-event" || (endpoint === "treatment-discontinuation" && limit !== "disposition");
    const rate = safety || limit === "disposition" || endpoint === "treatment-received" || limit === "response" || limit === "events" || limit === "hipFatal";
    const review = design === "review" || design === "location" || design === "surgery";
    const inference = review ? "systematic-review" : rate ? "rate-description"
      : design === "trial" ? "randomized-comparison" : "randomized-subgroup";
    const applicability: Record<string, string> = {};
    if (design === "post-hoc") applicability.analysis = "The TAP subgroup analysis was retrospective and descriptive.";
    if (design === "post-hoc" || design === "subgroup" || limit === "hipSub" || limit === "hipFatal" || limit === "response" || design === "surgery") {
      applicability.subgroup = limit === "response" ? limits.response : design === "post-hoc" ? limits.ratEff : limits[limit];
    }
    if (design === "surgery") {
      applicability.confounded = limits.gbSurgery;
      applicability.imprecise = "Both intervals for the comparison of operations include one.";
    }
    slice.bindings.push({ result, endpoint, population: situation, ...arms });
    slice.claims.push({
      id, situation, intervention, comparator, assay, regimen, statement, outcome: { endpoint, timeOrigin },
      kind: safety ? "safety" : design === "location" || design === "surgery" ? "prognosis" : rate ? "rate" : "effect",
      evidence: [{ result, inference, direction: "supports", applicability }],
    });
    slice.defeaters.push({
      id: result + "-limit", kind: "undercutting", status: "residual", target: { claim: id },
      basis: { result }, statement: limits[limit],
    });
  };
}

const resection = { kind: "procedure", id: "gastrectomy" } as const;
const hip = study(gastric, { cancer: "gastric", resectability: ["resectable"] }, {
  intervention: [resection, { kind: "procedure", id: "hipec" }], comparator: [resection], comparatorKind: "active",
}, "review");

const t2: Situation = { cancer: "gallbladder", gallbladderT: ["t2"] };
const gb = study(gall, t2, {
  intervention: [{ kind: "observation", id: "hepatic-side" }],
  comparator: [{ kind: "observation", id: "peritoneal-side" }], comparatorKind: "observation",
}, "location");
const surgery = study(gall, t2, {
  intervention: [{ kind: "procedure", id: "extended-cholecystectomy" }],
  comparator: [{ kind: "procedure", id: "simple-cholecystectomy" }], comparatorKind: "active",
}, "surgery");

const pembrolizumab = { ...gastricArms.k859, comparatorKind: "placebo" } as const;
const scored = { ...pembrolizumab, assay: "PD-L1 IHC 22C3 pharmDx (CPS)" };
const key = study(gastric, negative, pembrolizumab, "trial");
const one = study(gastric, cpsOne, scored, "subgroup");
const high = study(gastric, cpsTen, scored, "subgroup");
const rat = study(oesophagus, tap, {
  ...oesophagealArms.rat, comparatorKind: "placebo", assay: "VENTANA PD-L1 SP263 (TAP)",
}, "post-hoc");

// Benefits of hyperthermic intraperitoneal chemotherapy for patients with serosal invasion in gastric cancer: a meta-analysis of the randomized controlled trials. PMID 23153379.
hip("p69-hip-all", "overall-survival",
  "In all trials, the review reported a survival risk ratio of 0.73 (95% CI 0.64 to 0.83) favouring heated intraperitoneal chemotherapy with surgery.", "hipOS", "start-of-treatment");
hip("p69-hip-mmc", "overall-survival",
  "In trials using mitomycin C, the review reported a survival risk ratio of 0.75 (95% CI 0.65 to 0.86) favouring heated intraperitoneal chemotherapy with surgery.", "hipSub", "start-of-treatment");
hip("p69-hip-fu", "overall-survival",
  "In trials using fluorouracil as the main drug, the review reported a survival risk ratio of 0.69 (95% CI 0.52 to 0.9) favouring heated intraperitoneal chemotherapy with surgery.", "hipSub", "start-of-treatment");
hip("p69-hip-without", "overall-survival",
  "In trials without systemic chemotherapy, the review reported a survival risk ratio of 0.71 (95% CI 0.59 to 0.87) favouring heated intraperitoneal chemotherapy with surgery.", "hipSub", "start-of-treatment");
hip("p69-hip-with", "overall-survival",
  "In trials with systemic chemotherapy, the review reported a survival risk ratio of 0.75 (95% CI 0.63 to 0.89) favouring heated intraperitoneal chemotherapy with surgery.", "hipSub", "start-of-treatment");
hip("p69-hip-quality", "overall-survival",
  "In trials remaining after exclusion of low-quality studies, the review reported a survival risk ratio of 0.74 (95% CI 0.64 to 0.86) favouring heated intraperitoneal chemotherapy with surgery.", "hipSub", "start-of-treatment");
hip("p69-hip-systemic", "overall-survival",
  "The review authors described similar survival results in trials with and without postoperative systemic chemotherapy.", "hipSub");
hip("p69-hip-death-koga", "overall-survival",
  "The review lists 4 deaths among 26 patients with heated chemotherapy and 7 among 21 controls in the Koga trial.", "hipDeath", "start-of-treatment");
hip("p69-hip-death-hamazoe", "overall-survival",
  "The review lists 18 deaths among 42 patients with heated chemotherapy and 22 among 40 controls in the Hamazoe trial.", "hipDeath", "start-of-treatment");
hip("p69-hip-fatal-rec-hamazoe", "locoregional-recurrence",
  "In the Hamazoe trial, peritoneal recurrence accounted for 7 of 18 deaths with heated chemotherapy and 13 of 22 control deaths.", "hipFatal");
hip("p69-hip-death-fujimura", "overall-survival",
  "The review lists 7 deaths among 22 patients with heated chemotherapy and 14 among 18 controls in the Fujimura trial.", "hipDeath", "start-of-treatment");
hip("p69-hip-fatal-rec-fujimura", "locoregional-recurrence",
  "In the Fujimura trial, peritoneal recurrence accounted for 2 of 7 deaths with heated chemotherapy and 4 of 14 control deaths.", "hipFatal");
hip("p69-hip-death-ikeguchi", "overall-survival",
  "The review lists 38 deaths among 78 patients with heated chemotherapy and 52 among 96 controls in the Ikeguchi trial.", "hipDeath", "start-of-treatment");
hip("p69-hip-fatal-rec-ikeguchi", "locoregional-recurrence",
  "In the Ikeguchi trial, peritoneal recurrence accounted for 27 of 38 deaths with heated chemotherapy and 38 of 52 control deaths.", "hipFatal");
hip("p69-hip-death-fujimoto", "overall-survival",
  "The review lists 27 deaths among 71 patients with heated chemotherapy and 36 among 70 controls in the Fujimoto trial.", "hipDeath", "start-of-treatment");
hip("p69-hip-fatal-rec-fujimoto", "locoregional-recurrence",
  "In the Fujimoto trial, peritoneal recurrence accounted for 1 of 27 deaths with heated chemotherapy and 16 of 36 control deaths.", "hipFatal");
hip("p69-hip-death-yonemura", "overall-survival",
  "The review lists 19 deaths among 48 patients with heated chemotherapy and 27 among 47 controls in the Yonemura trial.", "hipDeath", "start-of-treatment");
hip("p69-hip-rec-yonemura", "locoregional-recurrence",
  "The Yonemura trial recorded peritoneal recurrence in 6 of 48 patients with heated chemotherapy and 7 of 47 controls.", "hipRec");
hip("p69-hip-death-zuo", "overall-survival",
  "The review lists 8 deaths among 46 patients with heated chemotherapy and 14 among 36 controls in the Zuo trial.", "hipDeath", "start-of-treatment");
hip("p69-hip-death-wei", "overall-survival",
  "The review lists 21 deaths among 42 patients with heated chemotherapy and 25 among 46 controls in the Wei trial.", "hipWei", "start-of-treatment");
hip("p69-hip-death-zhang", "overall-survival",
  "The review lists 44 deaths among 92 patients with heated chemotherapy and 75 among 120 controls in the Zhang trial.", "hipDeath", "start-of-treatment");
hip("p69-hip-rec-zhang", "locoregional-recurrence",
  "The Zhang trial recorded peritoneal recurrence in 13 of 92 patients with heated chemotherapy and 45 of 120 controls.", "hipRec");
hip("p69-hip-death-deng", "overall-survival",
  "The review lists 18 deaths among 44 patients with heated chemotherapy and 27 among 41 controls in the Deng trial.", "hipDeath", "start-of-treatment");
hip("p69-hip-rec", "locoregional-recurrence",
  "In the two trials reporting recurrence for everyone, the risk ratio for peritoneal recurrence with heated chemotherapy was 0.45 (95% CI 0.28 to 0.72).", "hipRec");
hip("p69-hip-marrow", "adverse-event",
  "For bone marrow suppression, the risk ratio with heated chemotherapy versus control was 1.68 (95% CI 0.62 to 4.58).", "hipHarm");
hip("p69-hip-leak", "adverse-event",
  "For anastomotic leakage, the risk ratio with heated chemotherapy versus control was 0.52 (95% CI 0.16 to 1.73).", "hipHarm");
hip("p69-hip-fistula", "adverse-event",
  "For bowel fistula, the risk ratio with heated chemotherapy versus control was 1.38 (95% CI 0.28 to 6.85).", "hipHarm");
hip("p69-hip-ileus", "adverse-event",
  "For adhesive ileus, the risk ratio with heated chemotherapy versus control was 0.79 (95% CI 0.17 to 4.12).", "hipHarm");
hip("p69-hip-liver", "adverse-event",
  "For liver dysfunction, the risk ratio with heated chemotherapy versus control was 1.47 (95% CI 0.52 to 4.12).", "hipHarm");

// Prognostic Significance of Tumor Location in T2 Gallbladder Cancer: A Systematic Review and Meta-Analysis. PMID 34362101.
gb("p69-gb-os", "overall-survival",
  "The pooled hazard ratio for death after surgery was 2.141 (95% CI 1.14 to 4.023) for hepatic-side versus peritoneal-side tumours.", "gbOS", "surgery");
gb("p69-gb-sensitivity", "overall-survival",
  "After excluding the study by Lee and colleagues, the hazard ratio for death after surgery was 2.131 (95% CI 1.015 to 4.474) for hepatic-side versus peritoneal-side tumours.", "gbOS", "surgery");
surgery("p69-gb-peritoneal", "overall-survival",
  "For peritoneal-side tumours the review reported an odds ratio of 0.802 (95% CI 0.618 to 1.042) for five-year survival comparing extended and simple cholecystectomy.", "gbSurgery", "surgery");
surgery("p69-gb-hepatic", "overall-survival",
  "For hepatic-side tumours the review reported an odds ratio of 0.82 (95% CI 0.62 to 1.083) for five-year survival comparing extended and simple cholecystectomy.", "gbSurgery", "surgery");
surgery("p69-gb-five", "overall-survival",
  "For hepatic-side tumours the review reported five-year survival of 76.6% after extended and 80.6% after simple cholecystectomy.", "gbSurgery", "surgery");
gb("p69-gb-rec-odds", "clinical-progression",
  "The pooled odds ratio for recurrence after surgery was 2.234 for hepatic-side versus peritoneal-side tumours (95% CI 1.000 to 4.991).", "gbRec");
gb("p69-gb-rec-rates", "clinical-progression",
  "The review reported recurrence after surgery in 30.0% of patients with hepatic-side tumours and 20.8% with peritoneal-side tumours.", "gbRec");
surgery("p69-gb-extent", "overall-survival",
  "The review found no clear survival advantage for extended surgery on either side of the gallbladder.", "gbSurgery");

// Pembrolizumab plus chemotherapy as first-line therapy for advanced HER2-negative gastric or gastroesophageal junction adenocarcinoma: 4.5-year follow-up from the randomized phase III KEYNOTE-859 study. PMID 42748509.
key("p69-key-all-os", "overall-survival",
  "In the full randomised population, median overall survival was 12.9 months with pembrolizumab and chemotherapy versus 11.5 months with placebo and chemotherapy.", "keyEff", "randomization");
key("p69-key-all-os-24", "overall-survival",
  "In the full randomised population, estimated overall survival at 24 months was 28% with pembrolizumab and chemotherapy versus 19% with placebo and chemotherapy.", "keyEff", "randomization");
key("p69-key-all-os-36", "overall-survival",
  "In the full randomised population, estimated overall survival at 36 months was 19% with pembrolizumab and chemotherapy versus 10% with placebo and chemotherapy.", "keyEff", "randomization");
key("p69-key-all-os-48", "overall-survival",
  "In the full randomised population, estimated overall survival at 48 months was 14% with pembrolizumab and chemotherapy versus 8% with placebo and chemotherapy.", "keyEff", "randomization");
key("p69-key-all-os-events", "overall-survival",
  "In the full randomised population, deaths were recorded in 688 of 790 with pembrolizumab and chemotherapy versus 729 of 789 with placebo and chemotherapy.", "events", "randomization");
key("p69-key-all-pfs", "progression-free-survival",
  "In the full randomised population, median progression-free survival was 6.9 months with pembrolizumab and chemotherapy versus 5.6 months with placebo and chemotherapy.", "keyEff", "randomization");
key("p69-key-all-pfs-24", "progression-free-survival",
  "In the full randomised population, estimated progression-free survival at 24 months was 17% with pembrolizumab and chemotherapy versus 9% with placebo and chemotherapy.", "keyEff", "randomization");
key("p69-key-all-pfs-events", "progression-free-survival",
  "In the full randomised population, progression or death was recorded in 584 of 790 with pembrolizumab and chemotherapy versus 615 of 789 with placebo and chemotherapy.", "events", "randomization");
key("p69-key-all-pfs-hr", "progression-free-survival",
  "In the full randomised population, the hazard ratio for progression or death with pembrolizumab versus placebo alongside chemotherapy was 0.76 (95% CI 0.68 to 0.85).", "keyEff", "randomization");
key("p69-key-all-response", "objective-response",
  "In the full randomised population, the objective response rate was 51.1% with pembrolizumab and chemotherapy versus 42% with placebo and chemotherapy.", "keyEff");
key("p69-key-all-dor", "objective-response",
  "In the full randomised population, median response duration among responders was 8 months with pembrolizumab and chemotherapy versus 5.7 months with placebo and chemotherapy.", "response");
one("p69-key-one-os", "overall-survival",
  "Among people with a combined positive score of at least one, median overall survival was 13 months with pembrolizumab and chemotherapy versus 11.4 months with placebo and chemotherapy.", "keySub", "randomization");
one("p69-key-one-os-24", "overall-survival",
  "Among people with a combined positive score of at least one, estimated overall survival at 24 months was 29% with pembrolizumab and chemotherapy versus 18% with placebo and chemotherapy.", "keySub", "randomization");
one("p69-key-one-os-36", "overall-survival",
  "Among people with a combined positive score of at least one, estimated overall survival at 36 months was 20% with pembrolizumab and chemotherapy versus 10% with placebo and chemotherapy.", "keySub", "randomization");
one("p69-key-one-os-48", "overall-survival",
  "Among people with a combined positive score of at least one, estimated overall survival at 48 months was 16% with pembrolizumab and chemotherapy versus 8% with placebo and chemotherapy.", "keySub", "randomization");
one("p69-key-one-os-events", "overall-survival",
  "Among people with a combined positive score of at least one, deaths were recorded in 529 of 618 with pembrolizumab and chemotherapy versus 569 of 617 with placebo and chemotherapy.", "events", "randomization");
one("p69-key-one-pfs", "progression-free-survival",
  "Among people with a combined positive score of at least one, median progression-free survival was 6.9 months with pembrolizumab and chemotherapy versus 5.6 months with placebo and chemotherapy.", "keySub", "randomization");
one("p69-key-one-pfs-24", "progression-free-survival",
  "Among people with a combined positive score of at least one, estimated progression-free survival at 24 months was 19% with pembrolizumab and chemotherapy versus 8% with placebo and chemotherapy.", "keySub", "randomization");
one("p69-key-one-pfs-events", "progression-free-survival",
  "Among people with a combined positive score of at least one, progression or death was recorded in 452 of 618 with pembrolizumab and chemotherapy versus 487 of 617 with placebo and chemotherapy.", "events", "randomization");
one("p69-key-one-pfs-hr", "progression-free-survival",
  "Among people with a combined positive score of at least one, the hazard ratio for progression or death with pembrolizumab versus placebo alongside chemotherapy was 0.72 (95% CI 0.64 to 0.82).", "keySub", "randomization");
one("p69-key-one-response", "objective-response",
  "Among people with a combined positive score of at least one, the objective response rate was 51.9% with pembrolizumab and chemotherapy versus 42.6% with placebo and chemotherapy.", "keySub");
one("p69-key-one-dor", "objective-response",
  "Among people with a combined positive score of at least one, median response duration among responders was 8.3 months with pembrolizumab and chemotherapy versus 5.6 months with placebo and chemotherapy.", "response");
high("p69-key-high-os", "overall-survival",
  "Among people with a combined positive score of at least ten, median overall survival was 15.8 months with pembrolizumab and chemotherapy versus 11.8 months with placebo and chemotherapy.", "keySub", "randomization");
high("p69-key-high-os-24", "overall-survival",
  "Among people with a combined positive score of at least ten, estimated overall survival at 24 months was 38% with pembrolizumab and chemotherapy versus 22% with placebo and chemotherapy.", "keySub", "randomization");
high("p69-key-high-os-36", "overall-survival",
  "Among people with a combined positive score of at least ten, estimated overall survival at 36 months was 30% with pembrolizumab and chemotherapy versus 13% with placebo and chemotherapy.", "keySub", "randomization");
high("p69-key-high-os-48", "overall-survival",
  "Among people with a combined positive score of at least ten, estimated overall survival at 48 months was 26% with pembrolizumab and chemotherapy versus 10% with placebo and chemotherapy.", "keySub", "randomization");
high("p69-key-high-os-events", "overall-survival",
  "Among people with a combined positive score of at least ten, deaths were recorded in 218 of 280 with pembrolizumab and chemotherapy versus 247 of 273 with placebo and chemotherapy.", "events", "randomization");
high("p69-key-high-pfs", "progression-free-survival",
  "Among people with a combined positive score of at least ten, median progression-free survival was 7.8 months with pembrolizumab and chemotherapy versus 5.6 months with placebo and chemotherapy.", "keySub", "randomization");
high("p69-key-high-pfs-24", "progression-free-survival",
  "Among people with a combined positive score of at least ten, estimated progression-free survival at 24 months was 25% with pembrolizumab and chemotherapy versus 8% with placebo and chemotherapy.", "keySub", "randomization");
high("p69-key-high-pfs-events", "progression-free-survival",
  "Among people with a combined positive score of at least ten, progression or death was recorded in 196 of 280 with pembrolizumab and chemotherapy versus 213 of 273 with placebo and chemotherapy.", "events", "randomization");
high("p69-key-high-pfs-hr", "progression-free-survival",
  "Among people with a combined positive score of at least ten, the hazard ratio for progression or death with pembrolizumab versus placebo alongside chemotherapy was 0.62 (95% CI 0.51 to 0.76).", "keySub", "randomization");
high("p69-key-high-response", "objective-response",
  "Among people with a combined positive score of at least ten, the objective response rate was 60.4% with pembrolizumab and chemotherapy versus 43.2% with placebo and chemotherapy.", "keySub");
high("p69-key-high-dor", "objective-response",
  "Among people with a combined positive score of at least ten, median response duration among responders was 10 months with pembrolizumab and chemotherapy versus 5.7 months with placebo and chemotherapy.", "response");
key("p69-key-nausea-any", "adverse-event",
  "Investigators recorded treatment-related nausea in 325 of 785 with pembrolizumab and chemotherapy versus 326 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-nausea-severe", "adverse-event",
  "Investigators recorded grade 3 to 5 treatment-related nausea in 26 of 785 with pembrolizumab and chemotherapy versus 29 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-diarrhoea-any", "adverse-event",
  "Investigators recorded treatment-related diarrhoea in 252 of 785 with pembrolizumab and chemotherapy versus 214 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-diarrhoea-severe", "adverse-event",
  "Investigators recorded grade 3 to 5 treatment-related diarrhoea in 46 of 785 with pembrolizumab and chemotherapy versus 37 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-anaemia-any", "adverse-event",
  "Investigators recorded treatment-related anaemia in 245 of 785 with pembrolizumab and chemotherapy versus 212 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-anaemia-severe", "adverse-event",
  "Investigators recorded grade 3 to 5 treatment-related anaemia in 63 of 785 with pembrolizumab and chemotherapy versus 53 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-vomiting-any", "adverse-event",
  "Investigators recorded treatment-related vomiting in 215 of 785 with pembrolizumab and chemotherapy versus 175 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-vomiting-severe", "adverse-event",
  "Investigators recorded grade 3 to 5 treatment-related vomiting in 35 of 785 with pembrolizumab and chemotherapy versus 32 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-decreased-platelet-count-any", "adverse-event",
  "Investigators recorded treatment-related decreased platelet count in 197 of 785 with pembrolizumab and chemotherapy versus 177 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-decreased-platelet-count-severe", "adverse-event",
  "Investigators recorded grade 3 to 5 treatment-related decreased platelet count in 55 of 785 with pembrolizumab and chemotherapy versus 37 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-decreased-neutrophil-count-any", "adverse-event",
  "Investigators recorded treatment-related decreased neutrophil count in 195 of 785 with pembrolizumab and chemotherapy versus 171 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-decreased-neutrophil-count-severe", "adverse-event",
  "Investigators recorded grade 3 to 5 treatment-related decreased neutrophil count in 72 of 785 with pembrolizumab and chemotherapy versus 58 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-hand-foot-syndrome-any", "adverse-event",
  "Investigators recorded treatment-related hand-foot syndrome in 189 of 785 with pembrolizumab and chemotherapy versus 167 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-hand-foot-syndrome-severe", "adverse-event",
  "Investigators recorded grade 3 to 5 treatment-related hand-foot syndrome in 25 of 785 with pembrolizumab and chemotherapy versus 14 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-decreased-appetite-any", "adverse-event",
  "Investigators recorded treatment-related decreased appetite in 170 of 785 with pembrolizumab and chemotherapy versus 169 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-decreased-appetite-severe", "adverse-event",
  "Investigators recorded grade 3 to 5 treatment-related decreased appetite in 15 of 785 with pembrolizumab and chemotherapy versus 14 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-fatigue-any", "adverse-event",
  "Investigators recorded treatment-related fatigue in 158 of 785 with pembrolizumab and chemotherapy versus 164 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-fatigue-severe", "adverse-event",
  "Investigators recorded grade 3 to 5 treatment-related fatigue in 28 of 785 with pembrolizumab and chemotherapy versus 32 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-peripheral-neuropathy-any", "adverse-event",
  "Investigators recorded treatment-related peripheral neuropathy in 149 of 785 with pembrolizumab and chemotherapy versus 163 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-peripheral-neuropathy-severe", "adverse-event",
  "Investigators recorded grade 3 to 5 treatment-related peripheral neuropathy in 10 of 785 with pembrolizumab and chemotherapy versus 25 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-neutropenia-any", "adverse-event",
  "Investigators recorded treatment-related neutropenia in 142 of 785 with pembrolizumab and chemotherapy versus 135 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-neutropenia-severe", "adverse-event",
  "Investigators recorded grade 3 to 5 treatment-related neutropenia in 55 of 785 with pembrolizumab and chemotherapy versus 60 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-raised-aspartate-aminotransferase-any", "adverse-event",
  "Investigators recorded treatment-related raised aspartate aminotransferase in 141 of 785 with pembrolizumab and chemotherapy versus 104 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-raised-aspartate-aminotransferase-severe", "adverse-event",
  "Investigators recorded grade 3 to 5 treatment-related raised aspartate aminotransferase in 11 of 785 with pembrolizumab and chemotherapy versus 8 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-peripheral-sensory-neuropathy-any", "adverse-event",
  "Investigators recorded treatment-related peripheral sensory neuropathy in 137 of 785 with pembrolizumab and chemotherapy versus 131 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-peripheral-sensory-neuropathy-severe", "adverse-event",
  "Investigators recorded grade 3 to 5 treatment-related peripheral sensory neuropathy in 22 of 785 with pembrolizumab and chemotherapy versus 8 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-variation", "overall-survival",
  "The authors described the largest survival improvement in the high combined positive score group, but the trial lacked power for formal subgroup comparisons.", "keySub");
key("p69-key-all-any", "adverse-event",
  "Adverse events of any grade regardless of cause were reported in 776 of 785 with pembrolizumab and chemotherapy versus 771 of 787 with placebo and chemotherapy.", "allCause");
key("p69-key-all-severe", "adverse-event",
  "Grade 3 to 5 adverse events regardless of cause were reported in 595 of 785 with pembrolizumab and chemotherapy versus 550 of 787 with placebo and chemotherapy.", "allCause");
key("p69-key-all-stop", "treatment-discontinuation",
  "Treatment discontinuation due to adverse events regardless of cause occurred in 264 of 785 with pembrolizumab and chemotherapy versus 206 of 787 with placebo and chemotherapy.", "allCause");
key("p69-key-all-fatal", "adverse-event",
  "Deaths due to adverse events regardless of cause were reported in 65 of 785 with pembrolizumab and chemotherapy versus 58 of 787 with placebo and chemotherapy.", "allCause");
key("p69-key-rel-any", "adverse-event",
  "Treatment-related adverse events of any grade were reported in 751 of 785 with pembrolizumab and chemotherapy versus 736 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-rel-severe", "adverse-event",
  "Grade 3 to 5 treatment-related adverse events were reported in 466 of 785 with pembrolizumab and chemotherapy versus 404 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-rel-stop", "treatment-discontinuation",
  "Treatment discontinuation due to treatment-related adverse events occurred in 212 of 785 with pembrolizumab and chemotherapy versus 160 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-rel-fatal", "adverse-event",
  "Deaths due to treatment-related adverse events were reported in 8 of 785 with pembrolizumab and chemotherapy versus 16 of 787 with placebo and chemotherapy.", "keySafety");
key("p69-key-immune-any", "adverse-event",
  "Immune-mediated events and infusion reactions of any grade were reported in 251 of 785 with pembrolizumab and chemotherapy versus 108 of 787 with placebo and chemotherapy.", "immune");
key("p69-key-immune-severe", "adverse-event",
  "Grade 3 to 5 immune-mediated events and infusion reactions were reported in 79 of 785 with pembrolizumab and chemotherapy versus 16 of 787 with placebo and chemotherapy.", "immune");
key("p69-key-immune-stop", "treatment-discontinuation",
  "Treatment discontinuation due to immune-mediated events and infusion reactions occurred in 43 of 785 with pembrolizumab and chemotherapy versus 14 of 787 with placebo and chemotherapy.", "immune");
key("p69-key-immune-fatal", "adverse-event",
  "Deaths due to immune-mediated events and infusion reactions were reported in 1 of 785 with pembrolizumab and chemotherapy versus 1 of 787 with placebo and chemotherapy.", "immune");
key("p69-key-subsequent", "treatment-received",
  "Subsequent systemic therapy was given to 384 of 790 people assigned pembrolizumab and 394 of 789 assigned placebo alongside chemotherapy.", "later");
key("p69-key-completed", "treatment-received",
  "Of those treated, 83 of 785 completed treatment with pembrolizumab and chemotherapy versus 36 of 787 with placebo and chemotherapy.", "disposition");
key("p69-key-discontinued", "treatment-discontinuation",
  "Of those treated, 703 of 785 discontinued treatment with pembrolizumab and chemotherapy versus 750 of 787 with placebo and chemotherapy.", "disposition");

// Tislelizumab plus chemotherapy for advanced or metastatic esophageal squamous-cell carcinoma in patients with PD-L1 Tumor Area Positivity score ≥5%: a post hoc, exploratory, long-term follow-up of RATIONALE-306. PMID 42659894.
rat("p69-rat-tap-os", "overall-survival",
  "Among people with tumour area positivity of at least five percent, median overall survival was 19.1 months with tislelizumab and chemotherapy versus 10 months with placebo and chemotherapy.", "ratEff", "randomization");
rat("p69-rat-tap-os-9", "overall-survival",
  "Among people with tumour area positivity of at least five percent, estimated overall survival at 9 months was 76.9% with tislelizumab and chemotherapy versus 55.7% with placebo and chemotherapy.", "ratEff", "randomization");
rat("p69-rat-tap-os-12", "overall-survival",
  "Among people with tumour area positivity of at least five percent, estimated overall survival at 12 months was 69.2% with tislelizumab and chemotherapy versus 42.1% with placebo and chemotherapy.", "ratEff", "randomization");
rat("p69-rat-tap-os-18", "overall-survival",
  "Among people with tumour area positivity of at least five percent, estimated overall survival at 18 months was 51.7% with tislelizumab and chemotherapy versus 32.9% with placebo and chemotherapy.", "ratEff", "randomization");
rat("p69-rat-tap-os-24", "overall-survival",
  "Among people with tumour area positivity of at least five percent, estimated overall survival at 24 months was 42.7% with tislelizumab and chemotherapy versus 23.4% with placebo and chemotherapy.", "ratEff", "randomization");
rat("p69-rat-tap-os-36", "overall-survival",
  "Among people with tumour area positivity of at least five percent, estimated overall survival at 36 months was 24.4% with tislelizumab and chemotherapy versus 15.4% with placebo and chemotherapy.", "ratEff", "randomization");
rat("p69-rat-tap-pfs", "progression-free-survival",
  "Among people with tumour area positivity of at least five percent, median progression-free survival was 8.2 months with tislelizumab and chemotherapy versus 5.5 months with placebo and chemotherapy.", "ratEff", "randomization");
rat("p69-rat-tap-pfs-9", "progression-free-survival",
  "Among people with tumour area positivity of at least five percent, estimated progression-free survival at 9 months was 45.1% with tislelizumab and chemotherapy versus 22.1% with placebo and chemotherapy.", "ratEff", "randomization");
rat("p69-rat-tap-pfs-12", "progression-free-survival",
  "Among people with tumour area positivity of at least five percent, estimated progression-free survival at 12 months was 37.8% with tislelizumab and chemotherapy versus 13.1% with placebo and chemotherapy.", "ratEff", "randomization");
rat("p69-rat-tap-pfs-18", "progression-free-survival",
  "Among people with tumour area positivity of at least five percent, estimated progression-free survival at 18 months was 26.3% with tislelizumab and chemotherapy versus 8.8% with placebo and chemotherapy.", "ratEff", "randomization");
rat("p69-rat-tap-pfs-24", "progression-free-survival",
  "Among people with tumour area positivity of at least five percent, estimated progression-free survival at 24 months was 24% with tislelizumab and chemotherapy versus 7.1% with placebo and chemotherapy.", "ratEff", "randomization");
rat("p69-rat-tap-pfs-36", "progression-free-survival",
  "Among people with tumour area positivity of at least five percent, estimated progression-free survival at 36 months was 19.6% with tislelizumab and chemotherapy versus 4% with placebo and chemotherapy.", "ratEff", "randomization");
rat("p69-rat-tap-response", "objective-response",
  "Among people with tumour area positivity of at least five percent, the objective response rate was 71.5% with tislelizumab and chemotherapy versus 41.4% with placebo and chemotherapy.", "ratEff");
rat("p69-rat-tap-dor", "objective-response",
  "Among people with tumour area positivity of at least five percent, median response duration among responders was 7.1 months with tislelizumab and chemotherapy versus 5.4 months with placebo and chemotherapy.", "response");
rat("p69-rat-tap-complete", "complete-response",
  "Among people with tumour area positivity of at least five percent, the complete response rate was 7% with tislelizumab and chemotherapy versus 1.6% with placebo and chemotherapy.", "ratEff");
rat("p69-rat-tap-partial", "objective-response",
  "Among people with tumour area positivity of at least five percent, the partial response rate was 64.5% with tislelizumab and chemotherapy versus 39.8% with placebo and chemotherapy.", "ratEff");
rat("p69-rat-tap-dor-9", "objective-response",
  "Among people with tumour area positivity of at least five percent, estimated ongoing response among responders at 9 months was 43.3% with tislelizumab and chemotherapy versus 22.1% with placebo and chemotherapy.", "response");
rat("p69-rat-tap-dor-12", "objective-response",
  "Among people with tumour area positivity of at least five percent, estimated ongoing response among responders at 12 months was 36.6% with tislelizumab and chemotherapy versus 16.4% with placebo and chemotherapy.", "response");
rat("p69-rat-tap-dor-18", "objective-response",
  "Among people with tumour area positivity of at least five percent, estimated ongoing response among responders at 18 months was 28.5% with tislelizumab and chemotherapy versus 14.3% with placebo and chemotherapy.", "response");
rat("p69-rat-tap-dor-24", "objective-response",
  "Among people with tumour area positivity of at least five percent, estimated ongoing response among responders at 24 months was 24.4% with tislelizumab and chemotherapy versus 14.3% with placebo and chemotherapy.", "response");
rat("p69-rat-tap-dor-36", "objective-response",
  "Among people with tumour area positivity of at least five percent, estimated ongoing response among responders at 36 months was 21.1% with tislelizumab and chemotherapy versus 7.2% with placebo and chemotherapy.", "response");
rat("p69-rat-adverse-events-any", "adverse-event",
  "Investigators recorded treatment-related adverse events in 167 of 171 with tislelizumab and chemotherapy versus 182 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-adverse-events-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related adverse events in 120 of 171 with tislelizumab and chemotherapy versus 123 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-anaemia-any", "adverse-event",
  "Investigators recorded treatment-related anaemia in 98 of 171 with tislelizumab and chemotherapy versus 87 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-anaemia-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related anaemia in 23 of 171 with tislelizumab and chemotherapy versus 21 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-decreased-neutrophil-count-any", "adverse-event",
  "Investigators recorded treatment-related decreased neutrophil count in 90 of 171 with tislelizumab and chemotherapy versus 89 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-decreased-neutrophil-count-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related decreased neutrophil count in 60 of 171 with tislelizumab and chemotherapy versus 59 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-decreased-white-blood-cell-count-any", "adverse-event",
  "Investigators recorded treatment-related decreased white blood cell count in 87 of 171 with tislelizumab and chemotherapy versus 94 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-decreased-white-blood-cell-count-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related decreased white blood cell count in 21 of 171 with tislelizumab and chemotherapy versus 33 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-decreased-appetite-any", "adverse-event",
  "Investigators recorded treatment-related decreased appetite in 63 of 171 with tislelizumab and chemotherapy versus 67 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-decreased-appetite-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related decreased appetite in 4 of 171 with tislelizumab and chemotherapy versus 5 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-nausea-any", "adverse-event",
  "Investigators recorded treatment-related nausea in 56 of 171 with tislelizumab and chemotherapy versus 86 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-nausea-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related nausea in 4 of 171 with tislelizumab and chemotherapy versus 3 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-alopecia-any", "adverse-event",
  "Investigators recorded treatment-related alopecia in 40 of 171 with tislelizumab and chemotherapy versus 34 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-alopecia-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related alopecia in 0 of 171 with tislelizumab and chemotherapy versus 0 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-peripheral-sensory-neuropathy-any", "adverse-event",
  "Investigators recorded treatment-related peripheral sensory neuropathy in 38 of 171 with tislelizumab and chemotherapy versus 37 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-peripheral-sensory-neuropathy-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related peripheral sensory neuropathy in 7 of 171 with tislelizumab and chemotherapy versus 4 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-decreased-platelet-count-any", "adverse-event",
  "Investigators recorded treatment-related decreased platelet count in 37 of 171 with tislelizumab and chemotherapy versus 32 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-decreased-platelet-count-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related decreased platelet count in 6 of 171 with tislelizumab and chemotherapy versus 2 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-diarrhoea-any", "adverse-event",
  "Investigators recorded treatment-related diarrhoea in 33 of 171 with tislelizumab and chemotherapy versus 34 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-diarrhoea-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related diarrhoea in 5 of 171 with tislelizumab and chemotherapy versus 3 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-stomatitis-any", "adverse-event",
  "Investigators recorded treatment-related stomatitis in 32 of 171 with tislelizumab and chemotherapy versus 23 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-stomatitis-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related stomatitis in 5 of 171 with tislelizumab and chemotherapy versus 4 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-vomiting-any", "adverse-event",
  "Investigators recorded treatment-related vomiting in 31 of 171 with tislelizumab and chemotherapy versus 47 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-vomiting-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related vomiting in 3 of 171 with tislelizumab and chemotherapy versus 4 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-weight-loss-any", "adverse-event",
  "Investigators recorded treatment-related weight loss in 30 of 171 with tislelizumab and chemotherapy versus 26 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-weight-loss-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related weight loss in 0 of 171 with tislelizumab and chemotherapy versus 0 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-constipation-any", "adverse-event",
  "Investigators recorded treatment-related constipation in 29 of 171 with tislelizumab and chemotherapy versus 22 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-constipation-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related constipation in 0 of 171 with tislelizumab and chemotherapy versus 0 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-fatigue-any", "adverse-event",
  "Investigators recorded treatment-related fatigue in 26 of 171 with tislelizumab and chemotherapy versus 35 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-fatigue-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related fatigue in 6 of 171 with tislelizumab and chemotherapy versus 4 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-raised-aspartate-aminotransferase-any", "adverse-event",
  "Investigators recorded treatment-related raised aspartate aminotransferase in 25 of 171 with tislelizumab and chemotherapy versus 11 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-raised-aspartate-aminotransferase-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related raised aspartate aminotransferase in 5 of 171 with tislelizumab and chemotherapy versus 0 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-malaise-any", "adverse-event",
  "Investigators recorded treatment-related malaise in 24 of 171 with tislelizumab and chemotherapy versus 33 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-malaise-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related malaise in 1 of 171 with tislelizumab and chemotherapy versus 1 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-neutropenia-any", "adverse-event",
  "Investigators recorded treatment-related neutropenia in 24 of 171 with tislelizumab and chemotherapy versus 30 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-neutropenia-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related neutropenia in 7 of 171 with tislelizumab and chemotherapy versus 18 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-raised-alanine-aminotransferase-any", "adverse-event",
  "Investigators recorded treatment-related raised alanine aminotransferase in 23 of 171 with tislelizumab and chemotherapy versus 16 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-raised-alanine-aminotransferase-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related raised alanine aminotransferase in 4 of 171 with tislelizumab and chemotherapy versus 1 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-raised-blood-creatinine-any", "adverse-event",
  "Investigators recorded treatment-related raised blood creatinine in 21 of 171 with tislelizumab and chemotherapy versus 15 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-raised-blood-creatinine-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related raised blood creatinine in 0 of 171 with tislelizumab and chemotherapy versus 0 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-reduced-sensation-any", "adverse-event",
  "Investigators recorded treatment-related reduced sensation in 21 of 171 with tislelizumab and chemotherapy versus 27 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-reduced-sensation-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related reduced sensation in 0 of 171 with tislelizumab and chemotherapy versus 1 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-hyponatraemia-any", "adverse-event",
  "Investigators recorded treatment-related hyponatraemia in 21 of 171 with tislelizumab and chemotherapy versus 26 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-hyponatraemia-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related hyponatraemia in 9 of 171 with tislelizumab and chemotherapy versus 9 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-hypothyroidism-any", "adverse-event",
  "Investigators recorded treatment-related hypothyroidism in 21 of 171 with tislelizumab and chemotherapy versus 7 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-hypothyroidism-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related hypothyroidism in 0 of 171 with tislelizumab and chemotherapy versus 0 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-rash-any", "adverse-event",
  "Investigators recorded treatment-related rash in 21 of 171 with tislelizumab and chemotherapy versus 14 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-rash-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related rash in 4 of 171 with tislelizumab and chemotherapy versus 0 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-asthenia-any", "adverse-event",
  "Investigators recorded treatment-related asthenia in 18 of 171 with tislelizumab and chemotherapy versus 25 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-asthenia-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related asthenia in 2 of 171 with tislelizumab and chemotherapy versus 1 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-hypokalaemia-any", "adverse-event",
  "Investigators recorded treatment-related hypokalaemia in 18 of 171 with tislelizumab and chemotherapy versus 19 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-hypokalaemia-severe", "adverse-event",
  "Investigators recorded grade 3 or higher treatment-related hypokalaemia in 10 of 171 with tislelizumab and chemotherapy versus 8 of 185 with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-serious", "adverse-event",
  "Investigators reported serious treatment-related adverse events in 29.2% with tislelizumab and chemotherapy versus 20.5% with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-fatal", "adverse-event",
  "Investigators reported fatal treatment-related adverse events in 2.9% with tislelizumab and chemotherapy versus 1.6% with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-stop", "treatment-discontinuation",
  "Investigators reported treatment discontinuation due to treatment-related adverse events in 32.2% with tislelizumab and chemotherapy versus 18.4% with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-stop-neuropathy", "treatment-discontinuation",
  "Investigators reported treatment discontinuation due to peripheral sensory neuropathy in 9.4% with tislelizumab and chemotherapy versus 3.2% with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-stop-hypoesthesia", "treatment-discontinuation",
  "Investigators reported treatment discontinuation due to reduced sensation in 2.9% with tislelizumab and chemotherapy versus 2.2% with placebo and chemotherapy.", "ratSafety");
rat("p69-rat-immune-thyroid", "adverse-event",
  "Investigators reported immune-mediated hypothyroidism in 13.5% with tislelizumab and chemotherapy versus 3.8% with placebo and chemotherapy.", "immuneRat");
rat("p69-rat-immune-rash", "adverse-event",
  "Investigators reported immune-mediated rash in 12.3% with tislelizumab and chemotherapy versus 7.6% with placebo and chemotherapy.", "immuneRat");
rat("p69-rat-immune-pneumonitis", "adverse-event",
  "Investigators reported immune-mediated pneumonitis in 7% with tislelizumab and chemotherapy versus 3.2% with placebo and chemotherapy.", "immuneRat");
rat("p69-rat-immune-hyper", "adverse-event",
  "Investigators reported immune-mediated hyperthyroidism in 4.1% with tislelizumab and chemotherapy versus 1.1% with placebo and chemotherapy.", "immuneRat");
rat("p69-rat-early-appetite", "adverse-event",
  "At 12 months, investigators reported decreased appetite in 40.9% with tislelizumab and chemotherapy versus 40% with placebo and chemotherapy.", "early");
rat("p69-rat-early-vomiting", "adverse-event",
  "At 12 months, investigators reported vomiting in 21.6% with tislelizumab and chemotherapy versus 29.2% with placebo and chemotherapy.", "early");
rat("p69-rat-early-pruritus", "adverse-event",
  "At 12 months, investigators reported itching in 11.7% with tislelizumab and chemotherapy versus 5.9% with placebo and chemotherapy.", "early");
rat("p69-rat-early-hypothyroidism", "adverse-event",
  "At 12 months, investigators reported hypothyroidism in 12.9% with tislelizumab and chemotherapy versus 3.8% with placebo and chemotherapy.", "early");
rat("p69-rat-later-systemic", "treatment-received",
  "Subsequent systemic therapy was reported for 55.2% of those assigned tislelizumab and 61.3% of those assigned placebo alongside chemotherapy.", "later");
rat("p69-rat-later-radiation", "treatment-received",
  "Subsequent radiotherapy was reported for 21.5% of those assigned tislelizumab and 25.3% of those assigned placebo alongside chemotherapy.", "later");
rat("p69-rat-later-io", "treatment-received",
  "Subsequent immunotherapy was reported for 15.7% of those assigned tislelizumab and 23.7% of those assigned placebo alongside chemotherapy.", "later");
rat("p69-rat-global-15", "quality-of-life",
  "At week 15, the adjusted mean change in global health was 1.5 points with tislelizumab and chemotherapy versus -3.1 points with placebo and chemotherapy.", "qol");
rat("p69-rat-physical-15", "quality-of-life",
  "At week 15, the adjusted mean change in physical functioning was -4 points with tislelizumab and chemotherapy versus -8.3 points with placebo and chemotherapy.", "qol");
rat("p69-rat-pain-15", "quality-of-life",
  "At week 15, the adjusted mean change in pain was -5.9 points with tislelizumab and chemotherapy versus -2.7 points with placebo and chemotherapy.", "symptoms");
rat("p69-rat-global-21", "quality-of-life",
  "At week 21, the adjusted mean change in global health was 3.2 points with tislelizumab and chemotherapy versus -0.3 points with placebo and chemotherapy.", "qol");
rat("p69-rat-physical-21", "quality-of-life",
  "At week 21, the adjusted mean change in physical functioning was -4.1 points with tislelizumab and chemotherapy versus -7 points with placebo and chemotherapy.", "qol");
rat("p69-rat-swallow-21", "quality-of-life",
  "At week 21, the adjusted mean change in difficulty swallowing was -2.3 points with tislelizumab and chemotherapy versus -11.9 points with placebo and chemotherapy.", "symptoms");
rat("p69-rat-pain-21", "quality-of-life",
  "At week 21, the adjusted mean change in pain was -5.2 points with tislelizumab and chemotherapy versus -2.8 points with placebo and chemotherapy.", "symptoms");
rat("p69-rat-consistency", "overall-survival",
  "The authors described consistent survival benefit across prespecified subgroups within the post hoc tumour area positivity population.", "ratConsistency");

const additions: Record<string, SliceAddition> = {
  "gastric-gej-treatment": gastric,
  "incidental-gallbladder": gall,
  "oesophageal-treatment": oesophagus,
};

export function appendPool69(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
