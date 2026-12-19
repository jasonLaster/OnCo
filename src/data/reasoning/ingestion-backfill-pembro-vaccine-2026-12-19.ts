import type { ClaimInput, Endpoint, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pembro-vaccine-2026-12-19.json";
import {
  definePool,
  descriptiveAnalysis,
  intervalSpansOne,
  type PoolDesign,
  type PoolReading,
  type PoolRow,
  type SliceAdditions,
} from "./ingestion-pool";
import { MEL_ADVANCED_FIRST } from "./melanoma-io/situations";
import { STAGE_II_III } from "./colon-adjuvant/situations";
import { biliary } from "./biliary-tract-treatment/situations";
import { PCR_AFTER_IO, RESIDUAL_AFTER_IO, RESIDUAL_WITHOUT_IO, STAGE_II_III_TNBC } from "./tnbc-residual/situations";

// Targeted full-text & meeting-abstract/registry ingestion (2026-12-19):
// - PMID 42680950 (PMC13668648, NCT03281954): NSABP B-59/GeparDouze phase 3 perioperative atezolizumab in stage II-III TNBC
// - PMID 42989797 (PMC13740672): Chen et al. systematic review & meta-analysis of ICI rechallenge after irAEs (35 cohorts, n=1,551)
// - Meeting abstracts & CT.gov results: SWOG S1418/BR006 (SABCS GS1-4), PETRHA (SABCS P4-10-18), Luen pCR pooled analysis (SABCS RF4-2),
//   IMCODE001 (NCT03815058 CT.gov results), BNT122-01 (NCT04486378 futility termination), and absence claim on PD-1 added to personalised neoantigen vaccines.

const ON = "2026-12-19";
const ctgov = (intr: string) =>
  `https://clinicaltrials.gov/api/v2/studies?query.intr=${encodeURIComponent(intr)}&filter.advanced=${encodeURIComponent("AREA[DesignAllocation]RANDOMIZED")}&pageSize=50`;
const pubmed = (term: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(term)}`;

const solidTumoursPop: Situation = {
  cancer: "metastatic-cancer",
  disease: ["solid-tumours"],
};

const gepStagePop: Situation = STAGE_II_III_TNBC;
const gepNodePosPop: Situation = { ...STAGE_II_III_TNBC, axillaryNodes: ["1-3", "4-or-more"] };
const gepNodeNegPop: Situation = { ...STAGE_II_III_TNBC, axillaryNodes: ["none"] };
const gepPcrPop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["post-neoadjuvant"],
  pathologicResponse: ["pcr"],
};
const gepNonPcrPop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["post-neoadjuvant"],
  pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
};

const vaccineMelanomaPop: Situation = MEL_ADVANCED_FIRST;
const bnt122CrcPop: Situation = { ...STAGE_II_III, ctdna: ["detected"] };
const btcAdvancedPop: Situation = { ...biliary, resectability: ["locally-advanced", "metastatic"] };
const vaccinePd1Pop: Situation = {
  cancer: "metastatic-cancer",
  disease: ["solid-tumours"],
};

const s1418Claims: ClaimInput[] = [
  {
    id: "swog-s1418-idfs-overall-sabcs",
    statement: "In SWOG S1418/NRG BR006, one year of adjuvant pembrolizumab versus observation in 1,108 patients with residual triple-negative breast cancer after neoadjuvant chemotherapy without prior immunotherapy did not meet statistical significance for invasive disease-free survival (hazard ratio 0.92, 95% CI 0.77 to 1.11, one-sided P = 0.198; five-year rates 62% versus 58%).",
    kind: "effect",
    situation: RESIDUAL_WITHOUT_IO,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["pembrolizumab"],
    comparator: [{ kind: "observation", id: "observation" }],
    evidence: [
      {
        quote: {
          label: "Pusztai et al., SWOG S1418/NRG BR006, SABCS meeting abstract GS1-4",
          url: "https://sabcs.org/events/2026/general-session-1-2/",
          checkedOn: ON,
          text: "Between February 6, 2017, and August 3, 2021, N=1,108 patients were randomized (N=554 to each arm), N=587 (53%) werePD-L1+ ... The HR of the overall population was 0.92 (95% CI:0.77-1.11, p=0.198) and the 5-year IDFS rates were 62% versus 58%, respectively.",
        },
        direction: "supports",
        inference: "randomized-comparison",
      },
    ],
  },
  {
    id: "swog-s1418-idfs-pdl1-sabcs",
    statement: "In the PD-L1 CPS 10 or higher subpopulation of SWOG S1418/NRG BR006 (587 of 1,108 patients), adjuvant pembrolizumab versus observation had an invasive disease-free survival hazard ratio of 0.8 (95% CI 0.6 to 1.05, one-sided P = 0.058 against an alpha threshold of 0.015; five-year rates 68% versus 60%).",
    kind: "rate",
    situation: RESIDUAL_WITHOUT_IO,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["pembrolizumab"],
    comparator: [{ kind: "observation", id: "observation" }],
    evidence: [
      {
        quote: {
          label: "Pusztai et al., SWOG S1418/NRG BR006, SABCS meeting abstract GS1-4",
          url: "https://sabcs.org/events/2026/general-session-1-2/",
          checkedOn: ON,
          text: "The IDFS hypothesis was tested using 1-sided alpha of 0.015 in the PD-L1+ subset and 1-sided alpha of 0.010 in the overall population. ... N=1,108 patients were randomized (N=554 to each arm), N=587 (53%) werePD-L1+ ... The HR for IDFS in the CPS >10 subpopulation was 0.8(095% CI: 0.6-1.05), p=0.058. The 5-year IDFS rates were 68% versus 60% in the pembrolizumab and control arms, respectively.",
        },
        direction: "supports",
        inference: "randomized-subgroup",
      },
    ],
  },
  {
    id: "petrha-adjuvant-pembro-omission-sabcs",
    statement: "In the PETRHA retrospective cohort of 401 patients started on KEYNOTE-522 chemo-immunotherapy, omitting adjuvant pembrolizumab among patients with residual disease (61 omitting versus 100 continuing) was associated with lower two-year recurrence-free survival (42% versus 56%, P = 0.003; multivariable hazard ratio 0.420, 95% CI 0.179 to 0.983 for receipt overall).",
    kind: "rate",
    situation: RESIDUAL_AFTER_IO,
    outcome: { endpoint: "recurrence-free-survival" },
    intervention: ["pembrolizumab"],
    comparator: [{ kind: "observation", id: "omission-of-adjuvant-pembrolizumab" }],
    evidence: [
      {
        quote: {
          label: "Aranda-Gutierrez et al., PETRHA cohort, SABCS meeting abstract P4-10-18",
          url: "https://sabcs.org/events/2026/poster-session-4-2/",
          checkedOn: ON,
          text: "Adjuvant pembrolizumab was omitted in 149 of 401 (37.2%) patients. ... In multivariate analysis, after adjusting for variables that reached statistical significance in univariate analyses, achieving a pCR (HR 0.100, 95% CI 0.041-0.272) and receiving adjuvant pembrolizumab (HR 0.420, 95% CI 0.179-0.983) independently predicted improved RFS. When stratified by pCR, patients in the non-pCR group who omitted adjuvant pembrolizumab (n=61) experienced a significantly worse 1-year RFS compared to those who received it (n=100) (65% vs. 88%), as well as a worse 2-year RFS (42% vs. 56%, p=0.003).",
        },
        direction: "supports",
        inference: "observational-comparison",
      },
    ],
  },
  {
    id: "luen-pcr-no-adjuvant-io-sabcs",
    statement: "In an individual-patient pooled analysis of five phase 2 trials of neoadjuvant chemo-immunotherapy without adjuvant PD-1 or PD-L1 inhibition, the 256 patients who achieved a pathological complete response had three-year event-free survival of 94.8% (95% CI 92.0 to 97.7) and five-year event-free survival of 93.3% (95% CI 89.1 to 96.6).",
    kind: "rate",
    situation: PCR_AFTER_IO,
    outcome: { endpoint: "event-free-survival" },
    intervention: [{ kind: "observation", id: "observation-after-complete-response" }],
    evidence: [
      {
        quote: {
          label: "Luen et al., pooled phase 2 analysis, SABCS meeting abstract RF4-2",
          url: "https://sabcs.org/events/2026/rapid-fire-4-2/",
          checkedOn: ON,
          text: "After a median follow-up of 49 months, 3-year and 5-year EFS in patients achieving pCR after NA-CIO (n=256) was 94.8% (95%CI 92.0-97.7) and 93.3% (95%CI 89.1-96.6) respectively.",
        },
        direction: "supports",
        inference: "rate-description",
      },
    ],
  },
  {
    id: "no-rct-pd1-added-to-personalized-neoantigen-vaccine",
    statement: "In ClinicalTrials.gov and PubMed searches, no randomised efficacy trial has compared a personalised neoantigen mRNA vaccine plus pembrolizumab (or another PD-1 inhibitor) against the personalised vaccine alone; positive melanoma trials (KEYNOTE-942, INTerpath-001) and negative IMCODE001 all compared vaccine plus pembrolizumab against pembrolizumab alone.",
    kind: "absence",
    situation: vaccinePd1Pop,
    intervention: [{ kind: "strategy", id: "individualised-mrna-vaccine" }, "pembrolizumab"],
    comparator: [{ kind: "strategy", id: "individualised-mrna-vaccine" }],
    searches: [
      {
        registry: "clinicaltrials.gov",
        query: "intervention: pembrolizumab AND (neoantigen OR personalized OR individualized) AND vaccine; randomized allocation",
        url: ctgov("pembrolizumab AND (neoantigen OR personalized OR individualized) AND vaccine"),
        on: ON,
        found: 6,
        reading: "KEYNOTE-942 (NCT03897881) compares mRNA-4157 plus pembrolizumab against pembrolizumab alone. NCT03568058 is a 25-patient phase 1b safety study in advanced solid tumours with zero objective responses across arms (including seven patients on vaccine alone, with median PFS and OS not estimable). NCT02287428 (glioblastoma) and NCT06324240 (TNBC) are phase 1 safety/cohort studies; NCT07300475 adds AB248 on a pembrolizumab backbone; NCT03804944 is an HR-positive breast cancer study. None is a randomised efficacy comparison isolating pembrolizumab added to a personalised neoantigen vaccine.",
      },
      {
        registry: "pubmed",
        query: "(\"neoantigen vaccine\" OR \"personalized mRNA vaccine\" OR \"individualized neoantigen\" OR \"intismeran\" OR \"autogene cevumeran\" OR \"mRNA-4157\") AND (pembrolizumab OR \"anti-PD-1\" OR \"PD-1\") AND randomized controlled trial[pt]",
        url: pubmed("(\"neoantigen vaccine\" OR \"personalized mRNA vaccine\" OR \"individualized neoantigen\" OR \"intismeran\" OR \"autogene cevumeran\" OR \"mRNA-4157\") AND (pembrolizumab OR \"anti-PD-1\" OR \"PD-1\") AND randomized controlled trial[pt]"),
        on: ON,
        found: 3,
        reading: "All three indexed randomised trial reports (KEYNOTE-942 primary PMID 38246194, KEYNOTE-942 five-year update PMID 42223134, and INTerpath-001 PMID 43013837) compare intismeran autogene plus pembrolizumab against pembrolizumab alone. None compares a personalised neoantigen vaccine plus anti-PD-1 against the vaccine alone.",
      },
    ],
  },
  {
    id: "pembro-adjuvant-continuation-translated-across-io-settings",
    statement: "No randomised trial has isolated continuing adjuvant pembrolizumab after neoadjuvant pembrolizumab in residual triple-negative breast cancer; extrapolating from trials without prior neoadjuvant immunotherapy (SWOG S1418 hazard ratio 0.92; A-BRAVE hazard ratio 0.80) or neoadjuvant-only durvalumab (GeparNuevo hazard ratio 0.56) rests on untested assumptions across prior checkpoint exposure, timing and drug.",
    kind: "translation",
    situation: RESIDUAL_AFTER_IO,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["pembrolizumab"],
    comparator: [{ kind: "observation", id: "observation" }],
    premises: [
      "swog-s1418-idfs-overall-sabcs",
      "adjuvant-avelumab-residual-without-io",
      "geparnuevo-neoadjuvant-only-survival",
      "no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io",
    ],
    assumptions: [
      {
        id: "s1418-without-neoadjuvant-io-transfers-to-continuation",
        kind: "modifier-independence",
        statement: "Applying SWOG S1418's null adjuvant pembrolizumab result to patients who already received neoadjuvant pembrolizumab assumes that prior checkpoint priming does not change the incremental effect of continuing adjuvant PD-1 blockade.",
        from: ["swog-s1418-idfs-overall-sabcs"],
        bridges: ["neoadjuvantImmunotherapy"],
        carries: "null-effect",
        failsTo: "unknown-direction",
        untestedPer: "no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io",
      },
      {
        id: "avelumab-without-neoadjuvant-io-transfers-to-pembro",
        kind: "exposure-equivalence",
        statement: "Applying A-BRAVE's residual-disease adjuvant avelumab estimate to continuing pembrolizumab assumes class equivalence between PD-L1 and PD-1 blockade and independence from prior neoadjuvant checkpoint exposure.",
        from: ["adjuvant-avelumab-residual-without-io"],
        bridges: ["neoadjuvantImmunotherapy", "intervention", "comparator"],
        carries: "relative-effect",
        failsTo: "source-does-not-apply",
        untestedPer: "no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io",
      },
      {
        id: "neoadjuvant-only-durvalumab-transfers-to-adjuvant-continuation",
        kind: "exposure-equivalence",
        statement: "Using GeparNuevo's survival gain with neoadjuvant-only durvalumab to argue that adjuvant continuation is unnecessary assumes durvalumab and pembrolizumab act interchangeably and that neoadjuvant-only benefit captures the full effect in residual-disease subsets.",
        from: ["geparnuevo-neoadjuvant-only-survival"],
        bridges: ["clinicalStage", "phase", "pathologicResponse", "neoadjuvantImmunotherapy", "intervention", "comparator"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: "no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io",
      },
    ],
  },
  {
    id: "ici-rechallenge-toxicity-translated-to-tnbc",
    statement: "Pooled pan-cancer observational checkpoint inhibitor rechallenge rates (index immune-related adverse event recurrence 25.4% and grade 3 or higher post-rechallenge toxicity 19.8%) can inform post-toxicity adjuvant pembrolizumab continuation in residual triple-negative breast cancer only under unverified exchangeability across tumour types, regimens and organ toxicities.",
    kind: "translation",
    situation: RESIDUAL_AFTER_IO,
    outcome: { endpoint: "adverse-event" },
    intervention: ["pembrolizumab"],
    premises: [
      "42989797-index-irae-recurrence-claim",
      "42989797-grade3-irae-rechallenge-claim",
      "no-reported-rct-stop-pembrolizumab-after-persistent-irae",
    ],
    assumptions: [
      {
        id: "pancancer-rechallenge-rates-stand-for-adjuvant-tnbc",
        kind: "baseline-exchangeability",
        statement: "Applying mixed solid-tumour metastatic and observational rechallenge rates to adjuvant pembrolizumab after neoadjuvant chemo-immunotherapy in triple-negative breast cancer assumes similar baseline toxicity recurrence across tumour types, organ classes and curative versus palliative treatment settings.",
        from: ["42989797-index-irae-recurrence-claim", "42989797-grade3-irae-rechallenge-claim"],
        bridges: ["cancer", "receptorStatus", "clinicalStage", "phase", "pathologicResponse", "neoadjuvantImmunotherapy", "intervention"],
        carries: "absolute-risk",
        failsTo: "source-does-not-apply",
        untestedPer: "no-reported-rct-stop-pembrolizumab-after-persistent-irae",
      },
    ],
  },
  {
    id: "personalized-vaccine-pd1-translation-to-tnbc",
    statement: "No randomised trial isolates adding pembrolizumab to a personalised neoantigen mRNA vaccine; translating across melanoma adjuvant combination benefit (hazard ratio 0.42 after 6 months), negative advanced melanoma combination results (hazard ratio 0.79) and futility termination of adjuvant vaccine monotherapy in colorectal cancer requires unverified cross-cancer and regimen-equivalence assumptions.",
    kind: "translation",
    situation: RESIDUAL_AFTER_IO,
    outcome: { endpoint: "recurrence-free-survival" },
    intervention: [{ kind: "strategy", id: "individualised-mrna-vaccine" }, "pembrolizumab"],
    comparator: [{ kind: "strategy", id: "individualised-mrna-vaccine" }],
    premises: [
      "intismeran-late-effect-in-melanoma",
      "imcode001-pfs-advanced-melanoma",
      "bnt122-01-futility-termination-crc",
      "no-rct-pd1-added-to-personalized-neoantigen-vaccine",
    ],
    assumptions: [
      {
        id: "adjuvant-melanoma-vaccine-combo-transfers-to-tnbc-pd1-addition",
        kind: "mechanism",
        statement: "Using adjuvant melanoma trials comparing personalised mRNA vaccine plus pembrolizumab against pembrolizumab alone to infer what pembrolizumab adds to a vaccine in residual triple-negative breast cancer assumes shared tumour immunogenicity across cancers and that a vaccine-over-PD-1 effect implies PD-1 is required alongside the vaccine.",
        from: ["intismeran-late-effect-in-melanoma"],
        bridges: ["cancer", "receptorStatus", "clinicalStage", "phase", "pathologicResponse", "neoadjuvantImmunotherapy", "intervention", "comparator"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: "no-rct-pd1-added-to-personalized-neoantigen-vaccine",
      },
      {
        id: "advanced-melanoma-imcode001-transfers-to-adjuvant-tnbc",
        kind: "mechanism",
        statement: "Applying IMCODE001's non-significant progression-free survival result in metastatic melanoma to adjuvant triple-negative breast cancer assumes metastatic tumour burden and vaccine platform differences do not alter combination efficacy.",
        from: ["imcode001-pfs-advanced-melanoma"],
        bridges: ["cancer", "receptorStatus", "clinicalStage", "phase", "pathologicResponse", "neoadjuvantImmunotherapy", "endpoint", "intervention", "comparator"],
        carries: "null-effect",
        failsTo: "source-does-not-apply",
        untestedPer: "no-rct-pd1-added-to-personalized-neoantigen-vaccine",
      },
      {
        id: "crc-vaccine-monotherapy-futility-transfers-to-tnbc-without-pd1",
        kind: "mechanism",
        statement: "Reading the futility termination of adjuvant autogene cevumeran monotherapy in ctDNA-positive colorectal cancer as evidence that a personalised vaccine fails without PD-1 in triple-negative breast cancer assumes comparable neoantigen presentation and checkpoint dependence across both tumour types and vaccine platforms.",
        from: ["bnt122-01-futility-termination-crc"],
        bridges: ["cancer", "receptorStatus", "phase", "pathologicResponse", "neoadjuvantImmunotherapy", "endpoint", "intervention", "comparator"],
        carries: "direction-only",
        failsTo: "unknown-direction",
        untestedPer: "no-rct-pd1-added-to-personalized-neoantigen-vaccine",
      },
    ],
  },
];

const imcode001Claim: ClaimInput = {
  id: "imcode001-pfs-advanced-melanoma",
  statement: "In IMCODE001 (NCT03815058), adding autogene cevumeran to pembrolizumab versus pembrolizumab alone in previously untreated advanced melanoma did not significantly prolong progression-free survival (median 8.3 months in 84 patients versus 7.9 months in 41 patients; hazard ratio 0.79, 95% CI 0.49 to 1.27, log-rank P = 0.3284).",
  kind: "effect",
  situation: vaccineMelanomaPop,
  outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
  intervention: ["autogene-cevumeran", "pembrolizumab"],
  comparator: ["pembrolizumab"],
  evidence: [
    {
      quote: {
        label: "IMCODE001 (NCT03815058), ClinicalTrials.gov results section",
        url: "https://clinicaltrials.gov/study/NCT03815058?tab=results",
        checkedOn: ON,
        text: "Progression-free Survival (PFS) According to Response Evaluation Criteria in Solid Tumors, Version 1.1 (RECIST v.1.1) After Randomization: Arm A: Pembrolizumab (n=41) median 7.9 months (95% CI 2.8 to 22.7); Arm B: Pembrolizumab + RO7198457 (n=84) median 8.3 months (95% CI 6.9 to 26.9); Hazard Ratio 0.79 (95% CI 0.49 to 1.27), Log Rank P = 0.3284.",
      },
      direction: "supports",
      inference: "randomized-comparison",
    },
  ],
};

const bnt122CrcClaim: ClaimInput = {
  id: "bnt122-01-futility-termination-crc",
  statement: "In NCT04486378, adjuvant autogene cevumeran monotherapy without a checkpoint inhibitor versus watchful waiting in ctDNA-positive resected high-risk stage II or III colorectal cancer crossed its prespecified futility boundary and was terminated after the monitoring board identified a numerical overall survival imbalance.",
  kind: "effect",
  situation: bnt122CrcPop,
  outcome: { endpoint: "disease-free-survival" },
  intervention: ["autogene-cevumeran"],
  comparator: [{ kind: "observation", id: "watchful-waiting" }],
  evidence: [
    {
      quote: {
        label: "Wen et al., Journal of Experimental & Clinical Cancer Research (PMC13883827, Table 2)",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13883827/",
        checkedOn: ON,
        text: "Crossed prespecified futility boundary; terminated after DSMB identified a numerical OS imbalance and concluded continuation was unlikely to change the efficacy outcome",
      },
      direction: "disputes",
      inference: "randomized-comparison",
    },
  ],
};

const btcPantumorClaims: ClaimInput[] = [
  {
    id: "btc-pantumor-her2-translation",
    statement: "Translating the pan-tumour central HER2 IHC 3+ response rate of 61.3% into advanced biliary tract cancer does not carry across lower staining intensity: in the biliary tract cohort, investigators confirmed responses in 9 of 41 patients overall and 9 of 16 with central HER2 IHC 3+.",
    kind: "translation",
    situation: btcAdvancedPop,
    outcome: { endpoint: "objective-response" },
    intervention: ["trastuzumab-deruxtecan"],
    premises: ["cup-her2", "p43-btc-orr-claim", "p43-btc-ihc-claim"],
    assumptions: [
      {
        id: "pantumor-her2-response-holds-in-biliary",
        kind: "effect-homogeneity",
        statement: "Applying the pooled pan-tumour HER2 IHC 3+ response rate to biliary tract cancer assumes tumour-type homogeneity and central IHC 3+ expression rather than IHC 2+ disease.",
        from: ["cup-her2"],
        bridges: ["cancer", "resectability"],
        carries: "absolute-risk",
        failsTo: "smaller-effect",
      },
    ],
  },
  {
    id: "btc-pantumor-ild-translation",
    statement: "Translating the pan-tumour adjudicated interstitial lung disease rate of 10.5% to biliary tract cancer understates the biliary cohort's observed 17.1% rate of adjudicated drug-related lung inflammation.",
    kind: "translation",
    situation: btcAdvancedPop,
    outcome: { endpoint: "adverse-event" },
    intervention: ["trastuzumab-deruxtecan"],
    premises: ["cup-lung", "p43-btc-any-claim"],
    assumptions: [
      {
        id: "pantumor-ild-rate-stands-for-biliary",
        kind: "baseline-exchangeability",
        statement: "Using the pooled pan-tumour interstitial lung disease rate for biliary tract cancer assumes equal pulmonary toxicity risk across tumour cohorts.",
        from: ["cup-lung"],
        bridges: ["cancer", "resectability"],
        carries: "absolute-risk",
        failsTo: "source-does-not-apply",
      },
    ],
  },
];

const additions = {
  "tnbc-residual": {
    cohorts: [
      { id: "gepardouze-itt", trial: "gepardouze", description: "NSABP B-59/GeparDouze (NCT03281954) intention-to-treat population with stage II to III triple-negative breast cancer", n: 1550 },
      { id: "gepardouze-safety", trial: "gepardouze", description: "NSABP B-59/GeparDouze as-treated safety population receiving at least one dose of study therapy", containedIn: ["gepardouze-itt"] },
      { id: "gepardouze-pcr", trial: "gepardouze", description: "NSABP B-59/GeparDouze patients achieving pathological complete response across both arms", containedIn: ["gepardouze-itt"] },
      { id: "gepardouze-non-pcr", trial: "gepardouze", description: "NSABP B-59/GeparDouze patients with residual invasive disease (non-pCR) across both arms", containedIn: ["gepardouze-itt"] },
      { id: "gepardouze-node-pos", trial: "gepardouze", description: "NSABP B-59/GeparDouze prespecified subgroup with clinical lymph node involvement", n: 649, containedIn: ["gepardouze-itt"] },
      { id: "gepardouze-node-neg", trial: "gepardouze", description: "NSABP B-59/GeparDouze prespecified subgroup with clinical node-negative disease", containedIn: ["gepardouze-itt"] },
    ],
    bindings: [],
    claims: s1418Claims,
    defeaters: [
      {
        id: "swog-s1418-no-prior-io-limit",
        kind: "undercutting",
        status: "residual",
        target: { claim: "swog-s1418-idfs-overall-sabcs" },
        statement: "SWOG S1418/NRG BR006 enrolled patients who had not received neoadjuvant checkpoint inhibition, so it tests starting pembrolizumab after surgery rather than continuing it after neoadjuvant pembrolizumab. Figures are from the SABCS meeting abstract pending peer-reviewed publication.",
        basis: {
          quote: {
            label: "Pusztai et al., SWOG S1418/NRG BR006, SABCS meeting abstract GS1-4",
            url: "https://sabcs.org/events/2026/general-session-1-2/",
            checkedOn: ON,
            text: "Adjuvant pembrolizumab does not improve IDFS In patients with residual disease after neoadjuvant chemotherapy when pembrolizumab is not included in the neoadjuvant regimen.",
          },
        },
      },
      {
        id: "swog-s1418-pdl1-limit",
        kind: "undercutting",
        status: "residual",
        target: { claim: "swog-s1418-idfs-pdl1-sabcs" },
        statement: "The PD-L1-positive comparison missed its prespecified one-sided alpha boundary of 0.015, and participants had no prior neoadjuvant immunotherapy. Figures are from the SABCS meeting abstract.",
        basis: {
          quote: {
            label: "Pusztai et al., SWOG S1418/NRG BR006, SABCS meeting abstract GS1-4",
            url: "https://sabcs.org/events/2026/general-session-1-2/",
            checkedOn: ON,
            text: "The IDFS hypothesis was tested using 1-sided alpha of 0.015 in the PD-L1+ subset and 1-sided alpha of 0.010 in the overall population.",
          },
        },
      },
      {
        id: "petrha-observational-limit",
        kind: "undercutting",
        status: "residual",
        target: { claim: "petrha-adjuvant-pembro-omission-sabcs" },
        statement: "PETRHA is a retrospective observational cohort with short follow-up (median 20.0 months), where omission of adjuvant pembrolizumab was driven by access constraints, pCR prioritisation, toxicity and early recurrence rather than randomisation. Figures are from the SABCS meeting abstract.",
        basis: {
          quote: {
            label: "Aranda-Gutierrez et al., PETRHA cohort, SABCS meeting abstract P4-10-18",
            url: "https://sabcs.org/events/2026/poster-session-4-2/",
            checkedOn: ON,
            text: "The main reasons for omission were lack of access (n=68), resource prioritization following the achievement of a pathologic complete response (pCR) (n=59), toxicity (n=10), disease recurrence/progression (n=4), patient preference (n=2), and other (n=6). With a median follow-up of 20.0 months (95% CI 18.9-21.0), the 1-year RFS rate was significantly lower for patients who did not receive adjuvant pembrolizumab (82% vs. 95%; p<0.001), as was the 2-year RFS rate (70% vs. 84%; p<0.001).",
          },
        },
      },
      {
        id: "luen-no-control-limit",
        kind: "undercutting",
        status: "open",
        target: { claim: "luen-pcr-no-adjuvant-io-sabcs" },
        statement: "The pooled analysis includes only patients achieving pathological complete response across five phase 2 studies without a randomised continuation arm, so it cannot establish equivalence to adjuvant continuation or inform patients with residual disease. Figures are from the SABCS meeting abstract.",
        basis: {
          quote: {
            label: "Luen et al., pooled phase 2 analysis, SABCS meeting abstract RF4-2",
            url: "https://sabcs.org/events/2026/rapid-fire-4-2/",
            checkedOn: ON,
            text: "Patients from five phase 2 clinical trials that received NA-CIO but without adjuvant PD-1/PD-L1 inhibitors for early-stage TNBC were included in this individual pooled analysis",
          },
        },
      },
    ],
  },
  "cup-treatment": {
    cohorts: [
      { id: "chen-2026-rechallenge-all", description: "Chen et al. systematic review and meta-analysis of 35 observational cohorts of immune checkpoint inhibitor rechallenge after irAE interruption", n: 1551 },
      { id: "chen-2026-rechallenge-index", description: "Chen et al. 30 observational cohorts contributing to pooled index-irAE recurrence after rechallenge", n: 1210, containedIn: ["chen-2026-rechallenge-all"] },
      { id: "chen-2026-rechallenge-any", description: "Chen et al. 23 observational cohorts contributing to pooled any post-rechallenge irAE", n: 901, containedIn: ["chen-2026-rechallenge-all"] },
      { id: "chen-2026-rechallenge-g3", description: "Chen et al. 22 observational cohorts contributing to pooled grade 3 or higher post-rechallenge irAE", n: 848, containedIn: ["chen-2026-rechallenge-all"] },
      { id: "chen-2026-rechallenge-deaths", description: "Chen et al. 23 observational cohorts with extractable treatment-related death counts after rechallenge", n: 964, containedIn: ["chen-2026-rechallenge-all"] },
      { id: "chen-2026-rechallenge-strategy", description: "Chen et al. 10 observational cohorts stratified by same versus different ICI regimen at rechallenge", n: 417, containedIn: ["chen-2026-rechallenge-all"] },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "melanoma-io": {
    cohorts: [],
    bindings: [],
    claims: [imcode001Claim],
    defeaters: [
      {
        id: "imcode001-advanced-melanoma-limit",
        kind: "undercutting",
        status: "residual",
        target: { claim: "imcode001-pfs-advanced-melanoma" },
        statement: "IMCODE001 tested intravenous autogene cevumeran in previously untreated advanced metastatic melanoma rather than resected adjuvant disease, and results are from ClinicalTrials.gov without a full peer-reviewed primary trial manuscript.",
        basis: { claim: "imcode001-pfs-advanced-melanoma" },
      },
    ],
  },
  "colon-adjuvant": {
    cohorts: [],
    bindings: [],
    claims: [bnt122CrcClaim],
    defeaters: [
      {
        id: "bnt122-01-unreported-figures-limit",
        kind: "undercutting",
        status: "open",
        target: { claim: "bnt122-01-futility-termination-crc" },
        statement: "NCT04486378 tested adjuvant vaccine monotherapy without a checkpoint inhibitor in ctDNA-positive resected colorectal cancer; primary survival hazard ratios and event counts have not yet been published or posted on ClinicalTrials.gov.",
        basis: { claim: "bnt122-01-futility-termination-crc" },
      },
    ],
  },
  "biliary-tract-treatment": {
    cohorts: [],
    bindings: [],
    claims: btcPantumorClaims,
    defeaters: [
      {
        id: "btc-pantumor-her2-heterogeneity",
        kind: "undercutting",
        status: "open",
        target: { claim: "btc-pantumor-her2-translation", assumption: "pantumor-her2-response-holds-in-biliary" },
        statement: "In the biliary tract cohort of the pan-tumour basket trial, investigators confirmed responses in 9 of 41 patients overall, far below the pooled pan-tumour average, demonstrating substantial heterogeneity across tumour types and staining levels.",
        basis: { claim: "p43-btc-orr-claim" },
      },
      {
        id: "btc-pantumor-ild-higher-in-biliary",
        kind: "undercutting",
        status: "open",
        target: { claim: "btc-pantumor-ild-translation", assumption: "pantumor-ild-rate-stands-for-biliary" },
        statement: "In the biliary tract cohort, the independent committee attributed lung inflammation to trastuzumab deruxtecan in 17.1% of patients, higher than the pooled pan-tumour rate.",
        basis: { claim: "p43-btc-any-claim" },
      },
    ],
  },
} as const satisfies SliceAdditions;

const gepIttDesign: PoolDesign = {
  slice: "tnbc-residual",
  population: gepStagePop,
  comparatorKind: "placebo",
  intervention: ["atezolizumab"],
};

const gepNodePosDesign: PoolDesign = {
  ...gepIttDesign,
  population: gepNodePosPop,
};

const gepNodeNegDesign: PoolDesign = {
  ...gepIttDesign,
  population: gepNodeNegPop,
};

const gepPcrDesign: PoolDesign = {
  ...gepIttDesign,
  population: gepPcrPop,
};

const gepNonPcrDesign: PoolDesign = {
  ...gepIttDesign,
  population: gepNonPcrPop,
};

const chenSingleDesign: PoolDesign = {
  slice: "cup-treatment",
  population: solidTumoursPop,
  comparatorKind: "none",
  intervention: [{ kind: "strategy", id: "ici-rechallenge-after-irae" }],
};

const chenStrategyDesign: PoolDesign = {
  slice: "cup-treatment",
  population: solidTumoursPop,
  comparatorKind: "active",
  intervention: [{ kind: "strategy", id: "same-ici-rechallenge" }],
  comparator: [{ kind: "strategy", id: "different-ici-rechallenge" }],
};

const designs = {
  gepItt: gepIttDesign,
  gepNodePos: gepNodePosDesign,
  gepNodeNeg: gepNodeNegDesign,
  gepPcr: gepPcrDesign,
  gepNonPcr: gepNonPcrDesign,
  chenSingle: chenSingleDesign,
  chenStrategy: chenStrategyDesign,
} as const;

const limits = {
  gepPrimaryMissed: "NSABP B-59/GeparDouze missed its primary event-free survival endpoint and randomized perioperative atezolizumab across both neoadjuvant and adjuvant phases together, so it cannot isolate the adjuvant phase or represent pembrolizumab.",
  gepSecondary: "NSABP B-59/GeparDouze missed its primary event-free survival endpoint, so secondary and descriptive efficacy estimates do not establish overall clinical benefit, and the trial randomized perioperative atezolizumab rather than isolating the adjuvant phase.",
  gepPostRand: "NSABP B-59/GeparDouze missed its primary event-free survival endpoint, and pCR versus non-pCR groups are formed after randomisation at surgery rather than being randomised strata.",
  gepSubgroup: "NSABP B-59/GeparDouze missed its primary event-free survival endpoint, and prespecified subgroup analyses had no adjustment for multiple comparisons and are exploratory.",
  gepSafety: "Safety counts in NSABP B-59/GeparDouze cover the perioperative chemo-immunotherapy course in the as-treated population alongside sequential paclitaxel, carboplatin and anthracycline-cyclophosphamide.",
  chenPooled: "Included cohorts in Chen et al. are observational and mostly retrospective across mixed solid tumours and organ-specific toxicities, with serious risk of selection bias (ROBINS-I) and very low certainty of evidence; funnel-plot asymmetry was present for index-irAE recurrence and severe toxicity.",
  chenStrategy: "The same-regimen versus different-regimen comparison in Chen et al. is an exploratory cohort-level analysis across observational studies with very low certainty of evidence and clinician selection confounding.",
} as const;

const readings: readonly PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["42680950-efs-hr-itt", "gepItt", "event-free-survival", "gepPrimaryMissed",
    "In NSABP B-59/GeparDouze (stage II to III triple-negative breast cancer), perioperative atezolizumab plus chemotherapy versus placebo plus chemotherapy did not meet statistical significance for event-free survival among 1,550 randomised patients (hazard ratio 0.800, 95% CI 0.621 to 1.030, stratified log-rank P = 0.083; 243 events)."],
  ["42680950-efs-4y-itt", "gepItt", "event-free-survival", "gepPrimaryMissed",
    "In NSABP B-59/GeparDouze (stage II to III triple-negative breast cancer), four-year event-free survival was 85.2% among 773 patients assigned to perioperative atezolizumab plus chemotherapy versus 81.9% among 777 assigned to placebo plus chemotherapy."],
  ["42680950-pcr-itt", "gepItt", "pathologic-complete-response", "gepSecondary",
    "In NSABP B-59/GeparDouze (stage II to III triple-negative breast cancer), pathological complete response was 63.3% among 773 patients assigned to atezolizumab plus chemotherapy versus 57.0% among 777 assigned to placebo plus chemotherapy (difference 6.3 percentage points, P = 0.009)."],
  ["42680950-efs-4y-pcr", "gepPcr", "event-free-survival", "gepPostRand",
    "Among patients achieving a pathological complete response in NSABP B-59/GeparDouze, four-year event-free survival was 93.0% in the atezolizumab arm and 91.4% in the placebo arm."],
  ["42680950-efs-4y-non-pcr", "gepNonPcr", "event-free-survival", "gepPostRand",
    "Among patients with residual invasive disease (non-pCR) in NSABP B-59/GeparDouze, four-year event-free survival was 71.3% in the atezolizumab arm and 71.1% in the placebo arm."],
  ["42680950-ddfs-hr-itt", "gepItt", "distant-disease-free-survival", "gepSecondary",
    "In NSABP B-59/GeparDouze (stage II to III triple-negative breast cancer), distant disease-free survival among 1,550 randomised patients had a hazard ratio of 0.834 (95% CI 0.633 to 1.098, P = 0.193; 205 events) for atezolizumab versus placebo."],
  ["42680950-os-hr-itt", "gepItt", "overall-survival", "gepSecondary",
    "In NSABP B-59/GeparDouze (stage II to III triple-negative breast cancer), overall survival among 1,550 randomised patients had a hazard ratio of 0.86 (95% CI 0.62 to 1.19; 70 deaths with atezolizumab versus 79 with placebo; four-year survival 90.2% versus 89.5%)."],
  ["42680950-efs-hr-node-pos", "gepNodePos", "event-free-survival", "gepSubgroup",
    "In the prespecified exploratory clinical node-positive subgroup of NSABP B-59/GeparDouze (649 patients), the event-free survival hazard ratio for perioperative atezolizumab versus placebo was 0.623 (95% CI 0.441 to 0.879, P = 0.007)."],
  ["42680950-efs-hr-node-neg", "gepNodeNeg", "event-free-survival", "gepSubgroup",
    "In the prespecified exploratory clinical node-negative subgroup of NSABP B-59/GeparDouze, the event-free survival hazard ratio for perioperative atezolizumab versus placebo was 1.066 (95% CI 0.732 to 1.552, P = 0.739)."],
  ["42680950-efs-interaction-nodal", "gepItt", "event-free-survival", "gepSubgroup",
    "In NSABP B-59/GeparDouze, the prespecified exploratory interaction test for event-free survival heterogeneity by clinical nodal status yielded P = 0.039."],
  ["42680950-safety-grade3-teae", "gepItt", "adverse-event", "gepSafety",
    "In the NSABP B-59/GeparDouze as-treated safety population, grade 3 or higher treatment-emergent adverse events occurred in 75.3% with atezolizumab plus chemotherapy versus 73.4% with placebo plus chemotherapy."],
  ["42680950-safety-irae", "gepItt", "adverse-event", "gepSafety",
    "In the NSABP B-59/GeparDouze as-treated safety population, immune-related adverse events occurred in 27.6% with atezolizumab plus chemotherapy versus 11.4% with placebo plus chemotherapy."],
  ["42680950-safety-teae-disc", "gepItt", "treatment-discontinuation", "gepSafety",
    "In the NSABP B-59/GeparDouze as-treated safety population, treatment-emergent adverse events led to therapy discontinuation in 163 patients (21.2%) on atezolizumab versus 81 patients (10.6%) on placebo."],
  ["42680950-safety-adjuvant-disc", "gepItt", "treatment-discontinuation", "gepSafety",
    "In NSABP B-59/GeparDouze, early adjuvant-phase discontinuation occurred in 116 of 773 patients (15.0%) assigned to atezolizumab versus 106 of 777 patients (13.6%) assigned to placebo."],
  ["42989797-index-irae-recurrence", "chenSingle", "adverse-event", "chenPooled",
    "In Chen et al. (30 observational cohorts, 1,210 patients rechallenged with an immune checkpoint inhibitor after an immune-related adverse event), the pooled proportion of index immune-related adverse event recurrence was 25.4% (95% CI 21.4 to 29.7)."],
  ["42989797-any-irae-rechallenge", "chenSingle", "adverse-event", "chenPooled",
    "In Chen et al. (23 observational cohorts, 901 patients rechallenged after an immune-related adverse event), the pooled proportion of any recurrent or new post-rechallenge immune-related adverse event was 44.2% (95% CI 37.8 to 50.8)."],
  ["42989797-grade3-irae-rechallenge", "chenSingle", "adverse-event", "chenPooled",
    "In Chen et al. (22 observational cohorts, 848 patients rechallenged after an immune-related adverse event), the pooled proportion of grade 3 or higher post-rechallenge immune-related adverse events was 19.8% (95% CI 15.3 to 25.1)."],
  ["42989797-toxicity-discontinuation", "chenSingle", "treatment-discontinuation", "chenPooled",
    "In Chen et al. (observational cohorts of immune checkpoint inhibitor rechallenge after immune-related adverse events), the pooled proportion of toxicity-related discontinuation was 25.3% (95% CI 17.4 to 35.3)."],
  ["42989797-treatment-related-deaths", "chenSingle", "adverse-event", "chenPooled",
    "Across 23 observational cohorts with extractable death data in Chen et al., 5 treatment-related deaths were reported among 964 patients rechallenged with an immune checkpoint inhibitor."],
  ["42989797-strategy-index-irae", "chenStrategy", "adverse-event", "chenStrategy",
    "In an exploratory cohort-level analysis in Chen et al., pooled index immune-related adverse event recurrence was 33.2% (95% CI 23.0 to 45.3; 199 patients across 5 cohorts) with the same checkpoint regimen versus 15.6% (95% CI 10.8 to 22.0; 218 patients across 5 cohorts) with a different regimen (interaction P = 0.003)."],
];

const isSingleArm = (r: PoolRow, design: PoolDesign) =>
  r.groupBasis === "single-group" || design.comparatorKind === "none";

const kindRule = (r: PoolRow, { design }: { design: PoolDesign }): ClaimInput["kind"] => {
  if (r.endpointType === "safety") return "safety";
  if (r.kind === "interaction-test") return "rate";
  if (descriptiveAnalysis(r)) return "rate";
  if (isSingleArm(r, design)) return "rate";
  return "effect";
};

const inferenceRule = (r: PoolRow, { design }: { design: PoolDesign }): EvidenceLine["inference"] => {
  if (r.endpointType === "safety") return r.groupBasis === "received-treatment" ? "observational-comparison" : "rate-description";
  if (r.groupBasis === "observed-outcome") return "observational-comparison";
  if (r.groupBasis === "received-treatment") return "observational-comparison";
  if (isSingleArm(r, design)) return "single-arm";
  if (r.subgroup) return r.subgroup.formedAt === "after-randomization" ? "observational-comparison" : "randomized-subgroup";
  return "randomized-comparison";
};

export const poolPembroVaccine202612 = definePool({
  pool: 9901,
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules: {
    applicability(r, c) {
      const notes: Record<string, string> = {};
      if (r.subgroup && !r.subgroup.prespecified && r.subgroup.formedAt !== "after-randomization") notes.subgroup = c.limit;
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") notes.analysis = c.limit;
      if (intervalSpansOne(r)) notes.imprecise = c.limit;
      return notes;
    },
    kind: kindRule,
    inference: inferenceRule,
    uncontrolled: {
      when: (r, { design }) => isSingleArm(r, design),
      note: "No concurrent control arm.",
    },
  },
});
