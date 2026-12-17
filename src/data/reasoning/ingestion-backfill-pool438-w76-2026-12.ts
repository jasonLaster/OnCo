import batch from "../paper-results-fulltext-pool438-w76-2026-12.json";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool } from "./ingestion-pool";

// Pool 438 (wave 2026-12-w76):
// - PMID 38236959 (PMC11529396; Martin-Alonso et al., Science 2024): preclinical/murine proof-of-concept study of
//   intravenous cfDNA-clearance priming agents (SPE liposomes and engineered Fc-mutant DNA-binding mAb aST3) plus
//   binomial down-sampling sensitivity estimates. No human clinical cohort exists, so all 14 extracted results stay
//   cleanly unbound at paper level rather than being forced into a clinical treatment slice.
// - PMID 40522144 (PMC12402790; Srinivasan et al., Clin Cancer Res 2025; NCT04106492 / SQ3370-001): preclinical
//   murine/canine evaluation and first-in-human phase 1 dose-escalation trial of click-activated doxorubicin prodrug
//   SQ3370 in 38 adults with locally advanced or metastatic solid tumours (74% sarcoma, 79% metastatic). The declared
//   primary safety/RP2D endpoint and pooled phase 1 grade >=3 hematologic TEAE rates are bound to soft-tissue-sarcoma
//   via a union population binding with an explicit cancer applicability note and open no-control defeaters. Disease
//   control rates, stable-disease durations, all-cause discontinuation, cumulative exposure, the by-volume TEAE table,
//   exploratory multiplex IHC biomarker associations, and murine/canine preclinical results stay unbound at paper level.

const sarcoma: Situation = { cancer: "sarcoma" };
const sq3370Mixed: [Situation, Situation] = [
  sarcoma,
  { cancer: "metastatic-cancer", disease: ["solid-tumours"] },
];
const sq3370Regimen =
  "Intratumoral SQL70 biopolymer on day 1 plus five daily intravenous SQP33 infusions every 21 days (0.38 to 15 times conventional doxorubicin)";

const pooledBinding = {
  population: sq3370Mixed,
  intervention: ["sq3370"] as const,
  comparator: [] as const,
  comparatorKind: "none" as const,
  regimen: sq3370Regimen,
};

const pooledSafetyClaim = {
  kind: "safety" as const,
  situation: sarcoma,
  intervention: ["sq3370"],
  comparator: [],
  regimen: sq3370Regimen,
  outcome: { endpoint: "adverse-event" as const, timeOrigin: "start-of-treatment" as const },
};

const cancerNote = {
  cancer:
    "SQ3370-001 enrolled adults with locally advanced or metastatic solid tumours, of whom 74% had sarcoma and the remainder had other solid tumours; 79% had metastatic disease.",
};

const pooledHemeLimit =
  "This single-arm phase 1 trial had no concurrent control arm and pooled nine dose levels and two SQL70 volumes across mixed solid tumours; published conventional doxorubicin ranges are external historical comparators rather than a direct comparison.";

export const pool438 = definePool({
  pool: 438,
  results: batch,
  additions: {
    "soft-tissue-sarcoma": {
      cohorts: [
        {
          id: "p438-sq3370-phase1",
          trial: "nct04106492",
          n: 38,
          description:
            "SQ3370-001 first-in-human phase 1 dose-escalation cohort (NCT04106492): 38 adults with locally advanced or metastatic solid tumours (74% sarcoma; 30 with 10-mL SQL70 and 8 with 20-mL SQL70) across nine SQP33 dose levels up to 15 times conventional doxorubicin.",
        },
        {
          id: "p438-sq3370-phase1-10ml",
          n: 30,
          containedIn: "p438-sq3370-phase1",
          description:
            "SQ3370-001 phase 1 patients treated with 10-mL intratumoral SQL70 biopolymer and escalating SQP33 up to 15 times conventional doxorubicin.",
        },
        {
          id: "p438-sq3370-phase1-20ml",
          n: 8,
          containedIn: "p438-sq3370-phase1",
          description:
            "SQ3370-001 phase 1 patients treated with 20-mL intratumoral SQL70 biopolymer and SQP33 at 4 and 6 times conventional doxorubicin.",
        },
      ],
      bindings: [
        {
          result: "p438-sq3370-rp2d",
          endpoint: "adverse-event",
          ...pooledBinding,
          intervention: [...pooledBinding.intervention],
          comparator: [...pooledBinding.comparator],
        },
        {
          result: "p438-sq3370-g3-anemia",
          endpoint: "adverse-event",
          ...pooledBinding,
          intervention: [...pooledBinding.intervention],
          comparator: [...pooledBinding.comparator],
        },
        {
          result: "p438-sq3370-g3-neutropenia",
          endpoint: "adverse-event",
          ...pooledBinding,
          intervention: [...pooledBinding.intervention],
          comparator: [...pooledBinding.comparator],
        },
        {
          result: "p438-sq3370-g3-thrombocytopenia",
          endpoint: "adverse-event",
          ...pooledBinding,
          intervention: [...pooledBinding.intervention],
          comparator: [...pooledBinding.comparator],
        },
      ],
      claims: [
        {
          ...pooledSafetyClaim,
          id: "p438-sq3370-rp2d-claim",
          statement:
            "In the SQ3370-001 phase 1 dose-escalation trial of 38 adults with advanced solid tumours (74% sarcoma) treated across nine SQP33 dose levels from 0.38 to 15 times the conventional doxorubicin dose of 75 mg/m2 per cycle, no protocol-defined maximum tolerated dose was reached in the absence of reported dose-limiting toxicities, and 12 times the conventional doxorubicin dose was selected as the recommended phase 2 dose.",
          evidence: [
            {
              result: "p438-sq3370-rp2d",
              direction: "supports",
              inference: "single-arm",
              applicability: cancerNote,
            },
          ],
        },
        {
          ...pooledSafetyClaim,
          id: "p438-sq3370-g3-anemia-claim",
          statement:
            "In the SQ3370-001 phase 1 dose-escalation trial of SQ3370 across 38 adults with advanced solid tumours (mostly sarcoma), grade 3 or higher anemia occurred in 8 of 38 patients (21%).",
          evidence: [
            {
              result: "p438-sq3370-g3-anemia",
              direction: "supports",
              inference: "rate-description",
              applicability: cancerNote,
            },
          ],
        },
        {
          ...pooledSafetyClaim,
          id: "p438-sq3370-g3-neutropenia-claim",
          statement:
            "In the SQ3370-001 phase 1 dose-escalation trial of SQ3370 across 38 adults with advanced solid tumours (mostly sarcoma), grade 3 or higher neutropenia occurred in 5 of 38 patients (13%).",
          evidence: [
            {
              result: "p438-sq3370-g3-neutropenia",
              direction: "supports",
              inference: "rate-description",
              applicability: cancerNote,
            },
          ],
        },
        {
          ...pooledSafetyClaim,
          id: "p438-sq3370-g3-thrombocytopenia-claim",
          statement:
            "In the SQ3370-001 phase 1 dose-escalation trial of SQ3370 across 38 adults with advanced solid tumours (mostly sarcoma), grade 3 or higher thrombocytopenia occurred in 3 of 38 patients (8%).",
          evidence: [
            {
              result: "p438-sq3370-g3-thrombocytopenia",
              direction: "supports",
              inference: "rate-description",
              applicability: cancerNote,
            },
          ],
        },
      ],
      defeaters: [
        {
          id: "p438-sq3370-rp2d-claim-no-control",
          target: { claim: "p438-sq3370-rp2d-claim" },
          basis: { result: "p438-sq3370-rp2d" },
          kind: "undercutting",
          status: "open",
          statement:
            "This first-in-human phase 1 dose-escalation trial had no concurrent control arm, pooled nine dose levels and two SQL70 volumes across mixed solid tumours (74% sarcoma), and saw no objective responses by the December 2022 cutoff. The pharmacokinetics section prints the 12-times recommended dose ambiguously as 1,250 mg/m2 per cycle and 250 mg/m2 without specifying per day, and long-term cardiac follow-up was not yet established.",
        },
        {
          id: "p438-sq3370-g3-anemia-claim-no-control",
          target: { claim: "p438-sq3370-g3-anemia-claim" },
          basis: { result: "p438-sq3370-g3-anemia" },
          kind: "undercutting",
          status: "open",
          statement:
            "This single-arm phase 1 trial had no concurrent control arm, pooled nine dose levels and two SQL70 volumes across mixed solid tumours, and allowed patients with baseline grade 1 anemia to enrol; published conventional doxorubicin ranges are external historical comparators rather than a direct comparison.",
        },
        {
          id: "p438-sq3370-g3-neutropenia-claim-no-control",
          target: { claim: "p438-sq3370-g3-neutropenia-claim" },
          basis: { result: "p438-sq3370-g3-neutropenia" },
          kind: "undercutting",
          status: "open",
          statement: pooledHemeLimit,
        },
        {
          id: "p438-sq3370-g3-thrombocytopenia-claim-no-control",
          target: { claim: "p438-sq3370-g3-thrombocytopenia-claim" },
          basis: { result: "p438-sq3370-g3-thrombocytopenia" },
          kind: "undercutting",
          status: "open",
          statement: pooledHemeLimit,
        },
      ],
    },
  },
  readings: [],
});
