import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { headToHead } from "./claims-absence";
import { regulatoryClaims } from "./claims-regulatory";
import { amplified, biliary, fgfr, fightAll, first, gemcis, high, idh, second } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const line = (result: string, applicability: Record<string, string> = {}, overlapNote?: string,
  inference: Line["inference"] = "randomized-comparison"): Line =>
  ({ result, direction: "supports", inference, applicability, overlapNote });
const sites = { cancer: "The trial enrolled cholangiocarcinoma and gallbladder cancer. Its pooled result does not cover ampullary cancer." };
const updated = { ...sites, superseded: "Longer follow-up updates this survival estimate." };
const repeated = "Earlier analysis of the same randomised participants.";
const os = { endpoint: "overall-survival", timeOrigin: "randomization" } as const;
const safety = { endpoint: "adverse-event" } as const;
const observedOs = { endpoint: "overall-survival", timeOrigin: "start-of-treatment" } as const;
const postHoc = { ...sites, analysis: "The final report identifies the staining subgroups as post hoc analyses." };
const response = { endpoint: "objective-response" } as const;
const imprecise = "The confidence interval includes no difference in survival.";

export const claims: ClaimInput[] = [
  {
    id: "btc-abc02-os", kind: "effect", situation: gemcis, ...arms.abc02, outcome: os,
    statement: "In advanced biliary tract cancer, median survival was 11.7 months with cisplatin plus gemcitabine and 8.1 months with gemcitabine alone.",
    evidence: [line("btc-abc02-os")],
  },
  {
    id: "btc-topaz-os", kind: "effect", situation: first, ...arms.topaz, outcome: os,
    statement: "Adding durvalumab to gemcitabine and cisplatin improved survival in advanced bile duct or gallbladder cancer, with estimated survival at 36 months of 14.6% versus 6.9% with placebo.",
    evidence: [
      line("btc-topaz-os", { ...sites, analysis: "The longer follow-up was exploratory after the trial met its primary endpoint." }),
      line("btc-topaz-os-update", updated, repeated),
      line("btc-topaz-os-primary", { ...updated, immature: "The trial met its primary endpoint at a planned interim analysis." }, repeated),
    ],
  },
  {
    id: "btc-topaz-safety", kind: "safety", situation: first, ...arms.topaz, outcome: safety,
    statement: "With gemcitabine and cisplatin, grade 3 or 4 adverse events occurred in 74% on durvalumab and 75% on placebo.",
    evidence: [line("btc-topaz-safety", sites, undefined, "rate-description")],
  },
  {
    id: "btc-keynote-os", kind: "effect", situation: first, ...arms.keynote, outcome: os,
    statement: "Adding pembrolizumab to gemcitabine and cisplatin improved survival in advanced bile duct or gallbladder cancer, with estimated survival at 36 months of 13% versus 11% with placebo.",
    evidence: [
      line("btc-keynote-os", { ...sites, analysis: "The update reports descriptive follow-up after the positive final analysis." }),
      line("btc-keynote-os-primary", updated, repeated),
    ],
  },
  {
    id: "btc-keynote-safety", kind: "safety", situation: first, ...arms.keynote, outcome: safety,
    statement: "With gemcitabine and cisplatin, grade 3 or 4 treatment-related events occurred in 70% on pembrolizumab and 69% on placebo.",
    evidence: [line("btc-keynote-safety", sites, undefined, "rate-description")],
  },
  headToHead,
  {
    id: "btc-indirect-choice", kind: "translation", situation: first,
    statement: "Both checkpoint inhibitors improved survival against their own chemotherapy controls. The separate trials cannot establish which combination works better.",
    premises: ["btc-topaz-os", "btc-keynote-os", "btc-no-head-to-head"],
    regimen: "durvalumab-versus-pembrolizumab-with-gemcitabine-and-cisplatin",
    assumptions: [{
      id: "either-trial-applies-to-the-same-patient", kind: "baseline-exchangeability",
      statement: "Each trial's survival result against its own chemotherapy control is read for one choice between durvalumab and pembrolizumab. Applying both results assumes a patient could have entered either trial. Chemotherapy duration and follow-up differed.",
      from: ["btc-topaz-os", "btc-keynote-os"],
      bridges: ["regimen"], carries: "direction-only", failsTo: "unknown-direction",
      untestedPer: "btc-no-head-to-head",
    }],
  },
  {
    id: "btc-abc06-os", kind: "effect", situation: second, ...arms.abc06, outcome: os,
    statement: "After progression on cisplatin and gemcitabine, median survival was 6.2 months with FOLFOX plus active symptom control and 5.3 months with active symptom control alone.",
    evidence: [line("btc-abc06-os")],
  },
  {
    id: "btc-abc06-safety", kind: "safety", situation: second, ...arms.abc06, outcome: safety,
    statement: "Grade 3 to 5 adverse events occurred in 69% with FOLFOX plus active symptom control and 52% with active symptom control alone, including chemotherapy-related deaths in the FOLFOX arm.",
    evidence: [line("btc-abc06-safety", {}, undefined, "rate-description")],
  },
  {
    id: "btc-claridhy-pfs", kind: "effect", situation: idh, ...arms.claridhy,
    outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
    statement: "In previously treated IDH1-mutant cholangiocarcinoma, median progression-free survival was 2.7 months with ivosidenib and 1.4 months with placebo.",
    evidence: [line("btc-claridhy-pfs")],
  },
  {
    id: "btc-claridhy-os", kind: "effect", situation: idh, ...arms.claridhy, outcome: os,
    statement: "Overall survival remained uncertain by original assignment (hazard ratio 0.79, 95% CI 0.56 to 1.12) and in the corrected crossover model (hazard ratio 0.49, 95% CI 0.25 to 1.24).",
    evidence: [
      line("btc-claridhy-os", { imprecise }),
      line("btc-claridhy-rpsft", { imprecise },
        "The RPSFT model uses the same deaths and assumes the same effect regardless of when ivosidenib starts."),
    ],
  },
  {
    id: "btc-fight-orr", kind: "effect", situation: fgfr, ...arms.fight, outcome: response,
    statement: "In previously treated cholangiocarcinoma with an FGFR2 fusion or rearrangement, 37% responded to pemigatinib in a single-arm study.",
    evidence: [line("btc-fight-orr", {}, undefined, "single-arm")],
  },
  {
    id: "btc-herizon-orr", kind: "effect", situation: amplified, ...arms.herizon, outcome: response,
    statement: "In the combined HER2-amplified IHC 2+ or 3+ cohort, 41.3% had a confirmed response to zanidatamab in a single-arm study.",
    evidence: [line("btc-herizon-orr", sites, undefined, "single-arm")],
  },
  {
    id: "btc-herizon-high-orr", kind: "effect", situation: high, ...arms.herizon, outcome: response,
    statement: "Among 62 patients with HER2-amplified IHC 3+ tumours, 51.6% had a confirmed response to zanidatamab without a comparison arm.",
    evidence: [line("btc-herizon-high-orr", postHoc, undefined, "single-arm")],
  },
  {
    id: "btc-claridhy-safety", kind: "safety", situation: idh, ...arms.claridhy, outcome: safety,
    statement: "At the progression analysis, serious adverse events occurred in 30% of people who received ivosidenib and 22% of those who received placebo.",
    evidence: [line("btc-claridhy-safety", {}, undefined, "rate-description")],
  },
  {
    id: "btc-fight-stop", kind: "safety", situation: fightAll, ...arms.fight, outcome: { endpoint: "treatment-discontinuation" },
    statement: "Across all molecular groups, adverse events during treatment led 10.2% of patients to stop pemigatinib.",
    evidence: [line("btc-fight-stop", {}, undefined, "single-arm")],
  },
  {
    id: "btc-fight-os", kind: "effect", situation: fgfr, ...arms.fight, outcome: observedOs,
    statement: "Median survival from starting pemigatinib was 17.5 months in the fusion or rearrangement cohort. Without a comparator this cannot measure a survival gain.",
    evidence: [line("btc-fight-os", {}, undefined, "single-arm")],
  },
  {
    id: "btc-herizon-safety", kind: "safety", situation: amplified, ...arms.herizon, outcome: safety,
    statement: "Across the combined staining groups, 76% of patients had a treatment-related adverse event with zanidatamab.",
    evidence: [line("btc-herizon-safety", sites, undefined, "single-arm")],
  },
  {
    id: "btc-herizon-high-os", kind: "effect", situation: high, ...arms.herizon, outcome: observedOs,
    statement: "In the post hoc IHC 3+ subgroup, median survival from starting zanidatamab was 18.1 months. The study had no control group to measure a survival gain.",
    evidence: [line("btc-herizon-high-os", postHoc, undefined, "single-arm")],
  },
  // The incidental-gallbladder slice owns the results and their mixed-site bindings.
  {
    id: "btc-bilcap-safety", kind: "safety", intervention: ["capecitabine"], outcome: safety,
    situation: { ...biliary, phase: ["adjuvant-after-primary-surgery"], performanceStatus: ["0-1"] },
    statement: "After surgery, 44% of those who received capecitabine had at least one grade 3 toxicity. BILCAP measured adverse events only in the treated group.",
    evidence: [line("igbc-bilcap-toxicity", {}, undefined, "single-arm")],
  },
  {
    id: "btc-bilcap-context", kind: "effect", intervention: ["capecitabine"], outcome: { endpoint: "overall-survival" },
    situation: { ...biliary, phase: ["adjuvant-after-primary-surgery"], performanceStatus: ["0-1"] },
    statement: "After resection, BILCAP found no clear survival benefit for capecitabine versus observation by intention to treat, although the per-protocol and planned sensitivity analyses favoured capecitabine.",
    evidence: [
      line("igbc-bilcap-update", { imprecise }),
      line("igbc-bilcap-primary", { imprecise, superseded: "The original trial test preceded the longer follow-up." }, repeated),
      line("igbc-bilcap-pp", {}, "A selected subset of the original participants met the protocol criteria."),
      line("igbc-bilcap-sensitivity", {}, "The planned adjustment used the same randomised participants."),
    ],
  },
  ...regulatoryClaims,
];
