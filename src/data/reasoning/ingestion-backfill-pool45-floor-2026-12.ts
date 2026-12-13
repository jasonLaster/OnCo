import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as merkel } from "./cutaneous-scc-merkel/bindings";
import { metastaticFirst } from "./cutaneous-scc-merkel/situations";
import { arms as salivary } from "./salivary-gland/bindings";
import { cancer, secretory } from "./salivary-gland/situations";
import { arms as headNeck } from "./hnscc-treatment/bindings";
import { cps0, cps119, cps20, first } from "./hnscc-treatment/situations";
import { arms as npc } from "./nasopharyngeal-carcinoma/bindings";
import { firstLineAntibody } from "./nasopharyngeal-carcinoma/situations";
import results from "../paper-results-fulltext-pool45-floor-2026-12.json";

// SHA-256 of each Europe PMC fullTextXML response.
// PMC8311489 596f09b17bdc600c333b2bff19bf31400ea715418d8881cf9a3589f57daec3ce
// PMC9365368 ad25b400ad46960989e29960f6e0e6e429e57ed49b8eaf931fd5393da3c701e2
// PMC9287281 161078225f5585b014caa3c90f151cbe2cbe7926bfc8966fe4f9e0e630658e7b
// PMC12947082 6e75d573b0f33bd5d1144ceb4a08a498957c22aab718f6d95d3668deaf5d8a3b

const additions: Record<string, SliceAddition> = {
  "cutaneous-scc-merkel": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p45-jav-responders", n: 46, description: "Confirmed responders in JAVELIN Merkel 200 Part B", containedIn: "csccm-jav-b", trial: "javelin-merkel-200" },
      { id: "p45-jav-pd-pos", description: "PD-L1-positive tumours", n: 21, containedIn: "csccm-jav-b", trial: "javelin-merkel-200" },
      { id: "p45-jav-pd-neg", description: "PD-L1-negative tumours", n: 87, containedIn: "csccm-jav-b", trial: "javelin-merkel-200" },
      { id: "p45-jav-virus-pos", description: "MCPyV-positive tumours", n: 70, containedIn: "csccm-jav-b", trial: "javelin-merkel-200" },
      { id: "p45-jav-virus-neg", description: "MCPyV-negative tumours", n: 37, containedIn: "csccm-jav-b", trial: "javelin-merkel-200" },
      { id: "p45-jav-cd8-high", description: "CD8 cell density at or above the median at the invasive margin", n: 43, containedIn: "csccm-jav-b", trial: "javelin-merkel-200" },
      { id: "p45-jav-cd8-low", description: "CD8 cell density below the median at the invasive margin", n: 42, containedIn: "csccm-jav-b", trial: "javelin-merkel-200" },
      { id: "p45-jav-tmb-high", description: "high tumour mutational burden", containedIn: "csccm-jav-b", trial: "javelin-merkel-200" },
      { id: "p45-jav-tmb-low", description: "low tumour mutational burden", containedIn: "csccm-jav-b", trial: "javelin-merkel-200" },
    ],
  },
  "salivary-gland": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p45-ent-responders", description: "patients who responded on blinded central review", n: 74, containedIn: "sgc-demetri" },
      { id: "p45-ent-untreated", description: "no prior systemic therapy for metastatic disease", n: 37, containedIn: "sgc-demetri" },
      { id: "p45-ent-prior", description: "prior systemic therapy for metastatic disease", n: 84, containedIn: "sgc-demetri" },
      { id: "p45-ent-ntrk1", description: "an NTRK1 fusion", n: 48, containedIn: "sgc-demetri" },
      { id: "p45-ent-ntrk3", description: "an NTRK3 fusion", n: 67, containedIn: "sgc-demetri" },
      { id: "p45-ent-cns", description: "baseline central nervous system metastases on investigator assessment", n: 26, containedIn: "sgc-demetri" },
      { id: "p45-ent-no-cns", description: "no baseline central nervous system metastases on investigator assessment", n: 95, containedIn: "sgc-demetri" },
      { id: "p45-ent-measurable", description: "measurable brain metastases on central review", n: 11, containedIn: "p45-ent-intracranial" },
      { id: "p45-ent-intracranial", description: "measurable or nonmeasurable brain metastases on central review", n: 19, containedIn: "sgc-demetri" },
      { id: "p45-ent-ic-response", description: "intracranial responders with measurable brain metastases", n: 7, containedIn: "p45-ent-measurable" },
      { id: "p45-ent-adult", description: "Adults with NTRK fusion-positive solid tumours in the entrectinib safety analysis", n: 193, overlapsWith: ["sgc-demetri"], containedIn: "p45-ent-safety" },
      { id: "p45-ent-safety", description: "All adults and children treated with entrectinib across four studies", n: 626 },
    ],
  },
  "hnscc-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [],
  },
  "nasopharyngeal-carcinoma": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p45-r309-pd-high", description: "tumour cell PD-L1 expression of at least 10%", containedIn: "npc-r309-itt", trial: "rationale-309" },
      { id: "p45-r309-pd-low", description: "tumour cell PD-L1 expression below 10%", containedIn: "npc-r309-itt", trial: "rationale-309" },
      { id: "p45-r309-hot", description: "a hot tumour microenvironment", containedIn: "npc-r309-itt", trial: "rationale-309" },
      { id: "p45-r309-cold", description: "a cold tumour microenvironment", containedIn: "npc-r309-itt", trial: "rationale-309" },
      { id: "p45-r309-b-high", description: "a high B-cell signature", containedIn: "npc-r309-itt", trial: "rationale-309" },
      { id: "p45-r309-b-low", description: "a low B-cell signature", containedIn: "npc-r309-itt", trial: "rationale-309" },
      { id: "p45-r309-treated", n: 263, trial: "rationale-309", containedIn: "npc-r309-itt", description: "RATIONALE-309 safety analysis by treatment received" },
    ],
  },
};

const assays = {
  positive: "Dako PD-L1 73-10 IHC, at least 1% of tumour cells",
  negative: "Dako PD-L1 73-10 IHC, below 1% of tumour cells",
  virus: "MCPyV large T antigen IHC, clone CM2B4",
  cd8: "CD8 IHC, clone C8/144B, digital image analysis",
  burdenHigh: "Matched tumour and blood exome sequencing, at least 2 nonsynonymous somatic variants per megabase",
  burdenLow: "Matched tumour and blood exome sequencing, fewer than 2 nonsynonymous somatic variants per megabase",
  ntrk: "Tissue molecular profiling for NTRK1, NTRK2 or NTRK3 fusions, including sequencing or PCR",
  cps: "PD-L1 IHC 22C3 pharmDx (CPS)",
  tumourCells: "Tumour cell PD-L1 expression, clone unspecified in the main text",
  expression: "EdgeSeq Precision Immuno-Oncology Panel, NextSeq 500 sequencing",
};

const limits = {
  scan: "A scan response alone cannot show whether patients live longer.",
  responders: "Only patients who responded contributed. These results cannot give the chance of a lasting response for someone starting treatment.",
  jTime: "The main report does not specify the starting point for this survival estimate. The follow-up report includes the same cohort.",
  jMarker: "Only patients with evaluable specimens contributed. These exploratory groups cannot establish which patients benefit more from avelumab.",
  any: "Events were counted regardless of cause. Cancer and other illnesses may also contribute.",
  jStop: "The safety table counts any event leading to permanent discontinuation. The separate patient disposition summary counts fewer patients stopping for an adverse event.",
  related: "Investigators judged whether treatment contributed. Attribution can be uncertain, particularly for rare events.",
  immune: "Medical review used prespecified criteria. These counts depend on how suspected immune reactions were classified.",
  infusion: "The expanded definition included symptoms around the infusion even when clinicians considered them unrelated to treatment.",
  basket: "These are pooled results across different tumour types. They cannot estimate the outcome for salivary gland cancer alone.",
  eGroup: "The studies pooled different tumour types. The patient groups may also differ in previous treatment and disease burden.",
  brain: "The brain metastasis subgroup was small. These intracranial outcomes apply only to patients meeting the review criteria.",
  masc: "The study could not estimate this median in the small salivary subgroup. The pooled median cannot substitute for it.",
  eAdult: "This safety group included adults across tumour types and extended beyond the smaller group assessed for response.",
  eAll: "This group includes adults and children across studies and overlaps the adult NTRK fusion-positive group. The two rates cannot be treated as independent.",
  eDeaths: "The authors described the relationship as uncertain. They did not assign a separate rate to either safety population.",
  low: "These low score subgroups were unplanned. The analyses used nominal tests without adjustment for multiple comparisons or a test of interaction.",
  concurrent: "These comparisons were unplanned and used only concurrently enrolled controls. The authors did not test for interaction or adjust for multiple comparisons.",
  high: "The planned high score analysis used the final follow-up. The earlier interim analysis had already settled the progression endpoint.",
  pattern: "This describes the authors’ reading of the subgroup estimates. They explicitly omitted an interaction term, so similarity of effects remains uncertain.",
  model: "Switching treatments after progression complicates overall survival. The adjusted estimate depends on assumptions about survival without crossover.",
  next: "This endpoint includes subsequent treatment and uses investigator assessments. It answers a different question from the first progression endpoint.",
  rMarker: "Only participants with evaluable biomarkers contributed. The report gives no interaction test establishing different treatment effects across these groups.",
  received: "Safety was analysed by treatment received. Exposure was longer with tislelizumab, and the events include those unrelated to treatment.",
  rRelated: "The safety analysis used treatment received. Attribution to a component of combination treatment involves clinical judgement.",
  rStop: "The safety analysis used treatment received. A change to one component does not establish that all therapy stopped.",
  rImmune: "A predefined algorithm classified immune-mediated events without individual medical adjudication. The groups reflect treatment received.",
  rSingle: "The text reports this outcome for the tislelizumab arm only. The trial was randomised, but this count cannot establish a difference between groups.",
};

type Arm = Omit<ResultBindingInput, "result" | "endpoint" | "population"> & { population: ClaimInput["situation"] };

function setting(pmid: string, result: string, cohort: string, singleGroup: boolean): [string, Arm] {
  switch (pmid) {
    case "34301810":
      return ["cutaneous-scc-merkel", { population: metastaticFirst, ...merkel.avelumab }];
    case "35144967":
      // Only the MASC rows are salivary-specific. Keep the borrowed basket evidence explicitly cross-disease.
      return ["salivary-gland", {
        population: cohort === "sgc-masc" ? secretory : { cancer, disease: ["solid-tumours"] },
        intervention: salivary.entre, comparatorKind: "none",
      }];
    case "35333599": {
      const population = cohort === "hn-k048-cps0" ? cps0 : cohort === "hn-k048-cps119" ? cps119
        : cohort === "hn-k048-cps20" ? cps20 : { ...first, hnsccCps: [...cps0.hnsccCps!, ...cps119.hnsccCps!] };
      return ["hnscc-treatment", {
        population, comparatorKind: "active",
        ...(result.startsWith("p45-k048-mono-") ? headNeck.mono : headNeck.combo),
      }];
    }
    case "41746630":
      return ["nasopharyngeal-carcinoma", { population: firstLineAntibody, ...npc.rationale,
        ...(singleGroup ? { comparator: [], comparatorKind: "none" as const } : {}),
      }];
    default:
      throw new Error("Missing trial setting for " + pmid);
  }
}

const readings: Record<string, [Endpoint, string, keyof typeof limits, string?]> = {
  // PMC8311489
  "p45-jav-cr": ["complete-response", "In the first-line JAVELIN Merkel cohort receiving avelumab, 16.4% of patients had a complete response as their best response.", "scan"],
  "p45-jav-pr": ["objective-response", "In the first-line JAVELIN Merkel cohort receiving avelumab, 23.3% of patients had a partial response as their best response.", "scan"],
  "p45-jav-pd": ["clinical-progression", "In the first-line JAVELIN Merkel cohort receiving avelumab, 41.4% of patients had progressive disease as their best response.", "scan"],
  "p45-jav-duration": ["objective-response", "Among responders to first-line avelumab in the JAVELIN Merkel study, median response duration was 18.2 months.", "responders"],
  "p45-jav-early": ["objective-response", "Among responders to first-line avelumab in the JAVELIN Merkel study, 43 of 46 had responded by three months.", "responders"],
  "p45-jav-os-primary": ["overall-survival", "At the primary analysis of first-line avelumab in the JAVELIN Merkel study, median overall survival was 20.3 months and the upper confidence limit could not be estimated.", "jTime"],
  "p45-jav-pfs-6": ["progression-free-survival", "In the first-line JAVELIN Merkel cohort receiving avelumab, estimated progression-free survival at 6 months was 41%.", "jTime"],
  "p45-jav-pfs-12": ["progression-free-survival", "In the first-line JAVELIN Merkel cohort receiving avelumab, estimated progression-free survival at 12 months was 31%.", "jTime"],
  "p45-jav-os-6": ["overall-survival", "In the first-line JAVELIN Merkel cohort receiving avelumab, estimated overall survival at 6 months was 75%.", "jTime"],
  "p45-jav-os-12": ["overall-survival", "In the first-line JAVELIN Merkel cohort receiving avelumab, estimated overall survival at 12 months was 60%.", "jTime"],
  "p45-jav-pd-pos-orr": ["objective-response", "The objective response rate with first-line avelumab was 61.9% for patients with PD-L1-positive tumours in the JAVELIN Merkel study.", "jMarker", assays.positive],
  "p45-jav-pd-pos-drr": ["objective-response", "The durable response rate with first-line avelumab was 47.6% for patients with PD-L1-positive tumours in the JAVELIN Merkel study.", "jMarker", assays.positive],
  "p45-jav-pd-pos-os": ["overall-survival", "Median overall survival on first-line avelumab was not reached for patients with PD-L1-positive tumours in the JAVELIN Merkel study.", "jMarker", assays.positive],
  "p45-jav-pd-pos-year": ["overall-survival", "Estimated overall survival at 12 months on first-line avelumab was 71% for patients with PD-L1-positive tumours in the JAVELIN Merkel study.", "jMarker", assays.positive],
  "p45-jav-pd-neg-orr": ["objective-response", "The objective response rate with first-line avelumab was 33.3% for patients with PD-L1-negative tumours in the JAVELIN Merkel study.", "jMarker", assays.negative],
  "p45-jav-pd-neg-drr": ["objective-response", "The durable response rate with first-line avelumab was 25.3% for patients with PD-L1-negative tumours in the JAVELIN Merkel study.", "jMarker", assays.negative],
  "p45-jav-pd-neg-os": ["overall-survival", "Median overall survival on first-line avelumab was 15.9 months for patients with PD-L1-negative tumours in the JAVELIN Merkel study.", "jMarker", assays.negative],
  "p45-jav-pd-neg-year": ["overall-survival", "Estimated overall survival at 12 months on first-line avelumab was 56% for patients with PD-L1-negative tumours in the JAVELIN Merkel study.", "jMarker", assays.negative],
  "p45-jav-virus-pos-orr": ["objective-response", "The objective response rate with first-line avelumab was 34.3% for patients with MCPyV-positive tumours in the JAVELIN Merkel study.", "jMarker", assays.virus],
  "p45-jav-virus-pos-drr": ["objective-response", "The durable response rate with first-line avelumab was 27.1% for patients with MCPyV-positive tumours in the JAVELIN Merkel study.", "jMarker", assays.virus],
  "p45-jav-virus-neg-orr": ["objective-response", "The objective response rate with first-line avelumab was 48.6% for patients with MCPyV-negative tumours in the JAVELIN Merkel study.", "jMarker", assays.virus],
  "p45-jav-virus-neg-drr": ["objective-response", "The durable response rate with first-line avelumab was 35.1% for patients with MCPyV-negative tumours in the JAVELIN Merkel study.", "jMarker", assays.virus],
  "p45-jav-cd8-high-orr": ["objective-response", "The objective response rate with first-line avelumab was 51.2% for patients with CD8 cell density at or above the median at the invasive margin in the JAVELIN Merkel study.", "jMarker", assays.cd8],
  "p45-jav-cd8-high-drr": ["objective-response", "The durable response rate with first-line avelumab was 37.2% for patients with CD8 cell density at or above the median at the invasive margin in the JAVELIN Merkel study.", "jMarker", assays.cd8],
  "p45-jav-cd8-high-os": ["overall-survival", "Median overall survival on first-line avelumab was 20.3 months for patients with CD8 cell density at or above the median at the invasive margin in the JAVELIN Merkel study.", "jMarker", assays.cd8],
  "p45-jav-cd8-low-orr": ["objective-response", "The objective response rate with first-line avelumab was 28.6% for patients with CD8 cell density below the median at the invasive margin in the JAVELIN Merkel study.", "jMarker", assays.cd8],
  "p45-jav-cd8-low-drr": ["objective-response", "The durable response rate with first-line avelumab was 23.8% for patients with CD8 cell density below the median at the invasive margin in the JAVELIN Merkel study.", "jMarker", assays.cd8],
  "p45-jav-cd8-low-os": ["overall-survival", "Median overall survival on first-line avelumab was 15.9 months for patients with CD8 cell density below the median at the invasive margin in the JAVELIN Merkel study.", "jMarker", assays.cd8],
  "p45-jav-tmb-high-orr": ["objective-response", "The objective response rate with first-line avelumab was 50% for patients with high tumour mutational burden in the JAVELIN Merkel study.", "jMarker", assays.burdenHigh],
  "p45-jav-tmb-high-os": ["overall-survival", "Median overall survival on first-line avelumab was not estimable for patients with high tumour mutational burden in the JAVELIN Merkel study.", "jMarker", assays.burdenHigh],
  "p45-jav-tmb-low-orr": ["objective-response", "The objective response rate with first-line avelumab was 41.2% for patients with low tumour mutational burden in the JAVELIN Merkel study.", "jMarker", assays.burdenLow],
  "p45-jav-tmb-low-os": ["overall-survival", "Median overall survival on first-line avelumab was 17.2 months for patients with low tumour mutational burden in the JAVELIN Merkel study.", "jMarker", assays.burdenLow],
  "p45-jav-any": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 116 of 116 patients had an adverse event of any grade.", "any"],
  "p45-jav-related": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 94 of 116 patients had a treatment-related adverse event of any grade.", "related"],
  "p45-jav-severe": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 70 of 116 patients had an adverse event of grade 3 or higher.", "any"],
  "p45-jav-serious": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 58 of 116 patients had a serious adverse event.", "any"],
  "p45-jav-related-serious": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 17 of 116 patients had a serious treatment-related adverse event.", "related"],
  "p45-jav-fatal": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 15 of 116 patients had a fatal adverse event.", "any"],
  "p45-jav-stop": ["treatment-discontinuation", "In the first-line JAVELIN Merkel cohort receiving avelumab, 30 of 116 patients had an adverse event leading to permanent discontinuation.", "jStop"],
  "p45-jav-stop-related": ["treatment-discontinuation", "In the first-line JAVELIN Merkel cohort receiving avelumab, 14 of 116 patients had a treatment-related adverse event leading to permanent discontinuation.", "related"],
  "p45-jav-immune": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 35 of 116 patients had an immune-related adverse event.", "immune"],
  "p45-jav-immune-severe": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 7 of 116 patients had an immune-related adverse event of grade 3 or higher.", "immune"],
  "p45-jav-infusion": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 34 of 116 patients had an infusion-related reaction.", "infusion"],
  "p45-jav-infusion-severe": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 1 of 116 patients had an infusion-related reaction of grade 3 or higher.", "infusion"],
  "p45-jav-related-three": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 20 of 116 patients had a grade 3 treatment-related adverse event.", "related"],
  "p45-jav-related-four": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 1 of 116 patients had grade 4 psoriasiform dermatitis attributed to treatment.", "related"],
  "p45-jav-lipase": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 4 of 116 patients had a treatment-related rise in lipase of grade 3 or higher.", "related"],
  "p45-jav-amylase": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, 3 of 116 patients had a treatment-related rise in amylase of grade 3 or higher.", "related"],
  "p45-jav-related-death": ["adverse-event", "In the first-line JAVELIN Merkel cohort receiving avelumab, no deaths among 116 patients were attributed to treatment.", "related"],

  // PMC9365368
  "p45-ent-orr": ["objective-response", "Across solid tumours with an NTRK fusion, 74 of 121 adults had a confirmed response to entrectinib.", "basket", assays.ntrk],
  "p45-ent-cr": ["complete-response", "Across solid tumours with an NTRK fusion, 19 of 121 adults had a complete response to entrectinib.", "basket", assays.ntrk],
  "p45-ent-pr": ["objective-response", "Across solid tumours with an NTRK fusion, 55 of 121 adults had a partial response to entrectinib.", "basket", assays.ntrk],
  "p45-ent-duration": ["objective-response", "Across NTRK fusion-positive solid tumours, median response duration among the 74 adults who responded to entrectinib was 20 months.", "responders", assays.ntrk],
  "p45-ent-pfs": ["progression-free-survival", "Across NTRK fusion-positive solid tumours, median progression-free survival from the first dose of entrectinib was 13.8 months.", "basket", assays.ntrk],
  "p45-ent-os": ["overall-survival", "Across NTRK fusion-positive solid tumours, median overall survival from the first dose of entrectinib was 33.8 months.", "basket", assays.ntrk],
  "p45-ent-pfs-6": ["progression-free-survival", "Across NTRK fusion-positive solid tumours, the estimated probability of being alive without progression 6 months after starting entrectinib was 0.74.", "basket", assays.ntrk],
  "p45-ent-pfs-12": ["progression-free-survival", "Across NTRK fusion-positive solid tumours, the estimated probability of being alive without progression 12 months after starting entrectinib was 0.53.", "basket", assays.ntrk],
  "p45-ent-pfs-18": ["progression-free-survival", "Across NTRK fusion-positive solid tumours, the estimated probability of being alive without progression 18 months after starting entrectinib was 0.41.", "basket", assays.ntrk],
  "p45-ent-untreated-orr": ["objective-response", "Among adults with NTRK fusion-positive tumours and no prior systemic therapy for metastatic disease, 30 of 37 responded to entrectinib.", "eGroup", assays.ntrk],
  "p45-ent-prior-orr": ["objective-response", "Among adults with NTRK fusion-positive tumours and prior systemic therapy for metastatic disease, 44 of 84 responded to entrectinib.", "eGroup", assays.ntrk],
  "p45-ent-ntrk1-orr": ["objective-response", "Among adults with NTRK fusion-positive tumours and an NTRK1 fusion, 26 of 48 responded to entrectinib.", "eGroup", assays.ntrk],
  "p45-ent-ntrk3-orr": ["objective-response", "Among adults with NTRK fusion-positive tumours and an NTRK3 fusion, 47 of 67 responded to entrectinib.", "eGroup", assays.ntrk],
  "p45-ent-cns-orr": ["objective-response", "Among adults with NTRK fusion-positive tumours and baseline central nervous system metastases on investigator assessment, 15 of 26 responded to entrectinib.", "eGroup", assays.ntrk],
  "p45-ent-cns-os": ["overall-survival", "For adults with NTRK fusion-positive tumours and baseline central nervous system metastases on investigator assessment, median overall survival on entrectinib was 19.9 months.", "eGroup", assays.ntrk],
  "p45-ent-cns-pfs": ["progression-free-survival", "For adults with NTRK fusion-positive tumours and baseline central nervous system metastases on investigator assessment, median progression-free survival on entrectinib was 11.7 months.", "eGroup", assays.ntrk],
  "p45-ent-no-cns-orr": ["objective-response", "Among adults with NTRK fusion-positive tumours and no baseline central nervous system metastases on investigator assessment, 59 of 95 responded to entrectinib.", "eGroup", assays.ntrk],
  "p45-ent-no-cns-os": ["overall-survival", "For adults with NTRK fusion-positive tumours and no baseline central nervous system metastases on investigator assessment, median overall survival on entrectinib was 37.1 months.", "eGroup", assays.ntrk],
  "p45-ent-no-cns-pfs": ["progression-free-survival", "For adults with NTRK fusion-positive tumours and no baseline central nervous system metastases on investigator assessment, median progression-free survival on entrectinib was 13.8 months.", "eGroup", assays.ntrk],
  "p45-ent-ic-orr": ["objective-response", "Among adults with measurable brain metastases from NTRK fusion-positive tumours, 7 of 11 had an intracranial response on entrectinib.", "brain", assays.ntrk],
  "p45-ent-ic-all": ["objective-response", "Including nonmeasurable brain metastases, the intracranial response rate on entrectinib was 52.6% across NTRK fusion-positive tumours.", "brain", assays.ntrk],
  "p45-ent-ic-pfs": ["progression-free-survival", "In patients with NTRK fusion-positive tumours and measurable brain metastases, median intracranial progression-free survival on entrectinib was 19.9 months.", "brain", assays.ntrk],
  "p45-ent-ic-duration": ["objective-response", "Among intracranial responders with measurable brain metastases from NTRK fusion-positive tumours, median intracranial response duration on entrectinib was 22.1 months.", "responders", assays.ntrk],
  "p45-ent-masc-pfs": ["progression-free-survival", "Median progression-free survival could not be estimated for the 24 adults with NTRK fusion-positive salivary secretory carcinoma treated with entrectinib.", "masc", assays.ntrk],
  "p45-ent-masc-os": ["overall-survival", "Median overall survival could not be estimated for the 24 adults with NTRK fusion-positive salivary secretory carcinoma treated with entrectinib.", "masc", assays.ntrk],
  "p45-ent-adult-any": ["adverse-event", "Among 193 adults with NTRK fusion-positive tumours in the entrectinib safety analysis, 99.5% had an adverse event of any cause.", "eAdult"],
  "p45-ent-adult-related": ["adverse-event", "Among 193 adults with NTRK fusion-positive tumours in the entrectinib safety analysis, 90.7% had a treatment-related adverse event.", "eAdult"],
  "p45-ent-adult-severe": ["adverse-event", "Among 193 adults with NTRK fusion-positive tumours in the entrectinib safety analysis, 41.5% had a treatment-related adverse event of grade 3 or higher.", "eAdult"],
  "p45-ent-adult-serious": ["adverse-event", "Among 193 adults with NTRK fusion-positive tumours in the entrectinib safety analysis, 12.4% had a serious treatment-related adverse event.", "eAdult"],
  "p45-ent-adult-weight": ["adverse-event", "Among 193 adults with NTRK fusion-positive tumours in the entrectinib safety analysis, 8.3% had grade 3 or 4 weight gain attributed to treatment.", "eAdult"],
  "p45-ent-adult-anaemia": ["adverse-event", "Among 193 adults with NTRK fusion-positive tumours in the entrectinib safety analysis, 5.2% had grade 3 or 4 anaemia attributed to treatment.", "eAdult"],
  "p45-ent-adult-fatigue": ["adverse-event", "Among 193 adults with NTRK fusion-positive tumours in the entrectinib safety analysis, 4.7% had grade 3 or 4 fatigue attributed to treatment.", "eAdult"],
  "p45-ent-adult-reduction": ["adverse-event", "Among 193 adults with NTRK fusion-positive tumours in the entrectinib safety analysis, 25.4% had a dose reduction due to treatment-related adverse events.", "eAdult"],
  "p45-ent-adult-pause": ["adverse-event", "Among 193 adults with NTRK fusion-positive tumours in the entrectinib safety analysis, 33.7% had a treatment interruption due to treatment-related adverse events.", "eAdult"],
  "p45-ent-adult-stop": ["treatment-discontinuation", "Among 193 adults with NTRK fusion-positive tumours in the entrectinib safety analysis, 8.3% stopped treatment because of treatment-related adverse events.", "eAdult"],
  "p45-ent-all-any": ["adverse-event", "Among all 626 people treated with entrectinib across four studies, 99.2% had an adverse event of any cause.", "eAll"],
  "p45-ent-all-related": ["adverse-event", "Among all 626 people treated with entrectinib across four studies, 92% had a treatment-related adverse event.", "eAll"],
  "p45-ent-all-severe": ["adverse-event", "Among all 626 people treated with entrectinib across four studies, 38% had a treatment-related adverse event of grade 3 or higher.", "eAll"],
  "p45-ent-all-serious": ["adverse-event", "Among all 626 people treated with entrectinib across four studies, 11.5% had a serious treatment-related adverse event.", "eAll"],
  "p45-ent-all-reduction": ["adverse-event", "Among all 626 people treated with entrectinib across four studies, 25.6% had a dose reduction due to treatment-related adverse events.", "eAll"],
  "p45-ent-all-pause": ["adverse-event", "Among all 626 people treated with entrectinib across four studies, 31.2% had a treatment interruption due to treatment-related adverse events.", "eAll"],
  "p45-ent-all-stop": ["treatment-discontinuation", "Among all 626 people treated with entrectinib across four studies, 6.5% stopped treatment because of treatment-related adverse events.", "eAll"],
  "p45-ent-possible-deaths": ["adverse-event", "The entrectinib investigators reported five deaths as possibly related to treatment and considered causation unclear.", "eDeaths"],

  // PMC9287281
  "p45-k048-mono-0-os": ["overall-survival", "In KEYNOTE-048 with PD-L1 CPS below 1, median overall survival was 7.9 months with pembrolizumab alone and 11.3 months with cetuximab plus chemotherapy.", "low", assays.cps],
  "p45-k048-mono-0-year": ["overall-survival", "In KEYNOTE-048 with PD-L1 CPS below 1, estimated overall survival at 12 months was 39% with pembrolizumab alone and 49% with cetuximab plus chemotherapy.", "low", assays.cps],
  "p45-k048-mono-0-orr": ["objective-response", "In KEYNOTE-048 with PD-L1 CPS below 1, the response rate was 4.5% with pembrolizumab alone and 42.2% with cetuximab plus chemotherapy.", "low", assays.cps],
  "p45-k048-mono-0-pr": ["objective-response", "In KEYNOTE-048 with PD-L1 CPS below 1, the partial response rate was 4.5% with pembrolizumab alone and 40% with cetuximab plus chemotherapy.", "low", assays.cps],
  "p45-k048-mono-0-pfs": ["progression-free-survival", "In KEYNOTE-048 with PD-L1 CPS below 1, median progression-free survival was 2.1 months with pembrolizumab alone and 6.2 months with cetuximab plus chemotherapy.", "low", assays.cps],
  "p45-k048-mono-0-pfs-hr": ["progression-free-survival", "In KEYNOTE-048 with PD-L1 CPS below 1, the hazard ratio for progression or death was 4.31 for pembrolizumab alone versus cetuximab plus chemotherapy.", "low", assays.cps],
  "p45-k048-mono-119-os": ["overall-survival", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, median overall survival was 10.8 months with pembrolizumab alone and 10.1 months with cetuximab plus chemotherapy.", "low", assays.cps],
  "p45-k048-mono-119-year": ["overall-survival", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, estimated overall survival at 12 months was 44% with pembrolizumab alone and 42% with cetuximab plus chemotherapy.", "low", assays.cps],
  "p45-k048-mono-119-orr": ["objective-response", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, the response rate was 14.5% with pembrolizumab alone and 33.8% with cetuximab plus chemotherapy.", "low", assays.cps],
  "p45-k048-mono-119-pr": ["objective-response", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, the partial response rate was 11.3% with pembrolizumab alone and 31.6% with cetuximab plus chemotherapy.", "low", assays.cps],
  "p45-k048-mono-119-cr": ["complete-response", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, the complete response rate was 3.2% with pembrolizumab alone and 2.3% with cetuximab plus chemotherapy.", "low", assays.cps],
  "p45-k048-mono-119-pfs": ["progression-free-survival", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, median progression-free survival was 2.2 months with pembrolizumab alone and 4.9 months with cetuximab plus chemotherapy.", "low", assays.cps],
  "p45-k048-mono-119-pfs-hr": ["progression-free-survival", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, the hazard ratio for progression or death was 1.25 for pembrolizumab alone versus cetuximab plus chemotherapy.", "low", assays.cps],
  "p45-k048-combo-0-os": ["overall-survival", "In KEYNOTE-048 with PD-L1 CPS below 1, median overall survival was 11.3 months with pembrolizumab plus chemotherapy and 10.7 months with cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-combo-0-year": ["overall-survival", "In KEYNOTE-048 with PD-L1 CPS below 1, estimated overall survival at 12 months was 41% with pembrolizumab plus chemotherapy and 47% with cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-combo-0-orr": ["objective-response", "In KEYNOTE-048 with PD-L1 CPS below 1, the response rate was 30.8% with pembrolizumab plus chemotherapy and 39.5% with cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-combo-0-pr": ["objective-response", "In KEYNOTE-048 with PD-L1 CPS below 1, the partial response rate was 28.2% with pembrolizumab plus chemotherapy and 37.2% with cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-combo-0-cr": ["complete-response", "In KEYNOTE-048 with PD-L1 CPS below 1, the complete response rate was 2.6% with pembrolizumab plus chemotherapy and 2.3% with cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-combo-0-pfs": ["progression-free-survival", "In KEYNOTE-048 with PD-L1 CPS below 1, median progression-free survival was 4.7 months with pembrolizumab plus chemotherapy and 6.2 months with cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-combo-0-pfs-hr": ["progression-free-survival", "In KEYNOTE-048 with PD-L1 CPS below 1, the hazard ratio for progression or death was 1.46 for pembrolizumab plus chemotherapy versus cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-combo-119-os": ["overall-survival", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, median overall survival was 12.7 months with pembrolizumab plus chemotherapy and 9.9 months with cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-combo-119-year": ["overall-survival", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, estimated overall survival at 12 months was 53% with pembrolizumab plus chemotherapy and 41% with cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-combo-119-orr": ["objective-response", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, the response rate was 29.3% with pembrolizumab plus chemotherapy and 33.6% with cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-combo-119-pr": ["objective-response", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, the partial response rate was 25.9% with pembrolizumab plus chemotherapy and 31.2% with cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-combo-119-cr": ["complete-response", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, the complete response rate was 3.4% with pembrolizumab plus chemotherapy and 2.4% with cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-combo-119-pfs": ["progression-free-survival", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, median progression-free survival was 4.9 months with pembrolizumab plus chemotherapy and 4.9 months with cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-combo-119-pfs-hr": ["progression-free-survival", "In KEYNOTE-048 with PD-L1 CPS of 1 to 19, the hazard ratio for progression or death was 0.93 for pembrolizumab plus chemotherapy versus cetuximab plus chemotherapy.", "concurrent", assays.cps],
  "p45-k048-mono-20-pfs": ["progression-free-survival", "In KEYNOTE-048 with PD-L1 CPS of at least 20, median progression-free survival was 3.4 months with pembrolizumab alone and 5.3 months with cetuximab plus chemotherapy.", "high", assays.cps],
  "p45-k048-mono-20-pfs-hr": ["progression-free-survival", "In KEYNOTE-048 with PD-L1 CPS of at least 20, the hazard ratio for progression or death was 0.99 for pembrolizumab alone versus cetuximab plus chemotherapy.", "high", assays.cps],
  "p45-k048-combo-20-pfs": ["progression-free-survival", "In KEYNOTE-048 with PD-L1 CPS of at least 20, median progression-free survival was 5.8 months with pembrolizumab plus chemotherapy and 5.3 months with cetuximab plus chemotherapy.", "high", assays.cps],
  "p45-k048-combo-20-pfs-hr": ["progression-free-survival", "In KEYNOTE-048 with PD-L1 CPS of at least 20, the hazard ratio for progression or death was 0.76 for pembrolizumab plus chemotherapy versus cetuximab plus chemotherapy.", "high", assays.cps],
  "p45-k048-mono-pfs-pattern": ["progression-free-survival", "The KEYNOTE-048 authors reported no improvement in progression-free survival with pembrolizumab alone versus cetuximab plus chemotherapy in either low CPS subgroup.", "pattern", assays.cps],
  "p45-k048-combo-pfs-pattern": ["progression-free-survival", "The KEYNOTE-048 authors reported no improvement in progression-free survival with pembrolizumab plus chemotherapy versus cetuximab plus chemotherapy in either low CPS subgroup.", "pattern", assays.cps],

  // PMC12947082
  "p45-r309-rank-preserving": ["overall-survival", "In RATIONALE-309 the rank-preserving model adjusting for crossover estimated a hazard ratio for death of 0.56 for tislelizumab plus chemotherapy versus placebo plus chemotherapy.", "model"],
  "p45-r309-two-stage": ["overall-survival", "In RATIONALE-309 the two-stage model adjusting for crossover estimated a hazard ratio for death of 0.62 for tislelizumab plus chemotherapy versus placebo plus chemotherapy.", "model"],
  "p45-r309-next-hr": ["progression-free-survival", "In RATIONALE-309 the hazard ratio for further progression after starting another therapy or death was 0.51 for tislelizumab plus chemotherapy versus placebo plus chemotherapy.", "next"],
  "p45-r309-next-median": ["progression-free-survival", "In RATIONALE-309 median time from randomisation to further progression after another therapy or death was 45.3 months with tislelizumab plus chemotherapy and 20.5 months with placebo plus chemotherapy.", "next"],
  "p45-r309-pdl-pattern": ["progression-free-survival", "The RATIONALE-309 investigators described longer progression-free survival with tislelizumab plus chemotherapy across tumour PD-L1 expression levels.", "rMarker", assays.tumourCells],
  "p45-r309-pd-high-os": ["overall-survival", "In RATIONALE-309 participants with tumour cell PD-L1 expression of at least 10%, the hazard ratio for death was 0.66 for tislelizumab plus chemotherapy versus placebo plus chemotherapy.", "rMarker", assays.tumourCells],
  "p45-r309-pd-low-os": ["overall-survival", "In RATIONALE-309 participants with tumour cell PD-L1 expression below 10%, the hazard ratio for death was 0.68 for tislelizumab plus chemotherapy versus placebo plus chemotherapy.", "rMarker", assays.tumourCells],
  "p45-r309-hot-os": ["overall-survival", "In RATIONALE-309 participants with a hot tumour microenvironment, the hazard ratio for death was 0.66 for tislelizumab plus chemotherapy versus placebo plus chemotherapy.", "rMarker", assays.expression],
  "p45-r309-hot-pfs": ["progression-free-survival", "In RATIONALE-309 participants with a hot tumour microenvironment, the hazard ratio for progression or death was 0.46 for tislelizumab plus chemotherapy versus placebo plus chemotherapy.", "rMarker", assays.expression],
  "p45-r309-hot-os-median": ["overall-survival", "In RATIONALE-309 participants with a hot tumour microenvironment, median overall survival was not reached with tislelizumab plus chemotherapy and 36.8 months with placebo plus chemotherapy.", "rMarker", assays.expression],
  "p45-r309-cold-os": ["overall-survival", "In RATIONALE-309 participants with a cold tumour microenvironment, the hazard ratio for death was 0.9 for tislelizumab plus chemotherapy versus placebo plus chemotherapy.", "rMarker", assays.expression],
  "p45-r309-cold-pfs": ["progression-free-survival", "In RATIONALE-309 participants with a cold tumour microenvironment, the hazard ratio for progression or death was 0.78 for tislelizumab plus chemotherapy versus placebo plus chemotherapy.", "rMarker", assays.expression],
  "p45-r309-cold-os-median": ["overall-survival", "In RATIONALE-309 participants with a cold tumour microenvironment, median overall survival was 35.1 months with tislelizumab plus chemotherapy and 26.7 months with placebo plus chemotherapy.", "rMarker", assays.expression],
  "p45-r309-b-high-os": ["overall-survival", "In RATIONALE-309 participants with a high B-cell signature, the hazard ratio for death was 0.41 for tislelizumab plus chemotherapy versus placebo plus chemotherapy.", "rMarker", assays.expression],
  "p45-r309-b-high-pfs": ["progression-free-survival", "In RATIONALE-309 participants with a high B-cell signature, the hazard ratio for progression or death was 0.47 for tislelizumab plus chemotherapy versus placebo plus chemotherapy.", "rMarker", assays.expression],
  "p45-r309-b-high-os-median": ["overall-survival", "In RATIONALE-309 participants with a high B-cell signature, median overall survival was not reached with tislelizumab plus chemotherapy and 31.6 months with placebo plus chemotherapy.", "rMarker", assays.expression],
  "p45-r309-b-low-os": ["overall-survival", "In RATIONALE-309 participants with a low B-cell signature, the hazard ratio for death was 1.14 for tislelizumab plus chemotherapy versus placebo plus chemotherapy.", "rMarker", assays.expression],
  "p45-r309-b-low-pfs": ["progression-free-survival", "In RATIONALE-309 participants with a low B-cell signature, the hazard ratio for progression or death was 0.61 for tislelizumab plus chemotherapy versus placebo plus chemotherapy.", "rMarker", assays.expression],
  "p45-r309-b-low-os-median": ["overall-survival", "In RATIONALE-309 participants with a low B-cell signature, median overall survival was 33.4 months with tislelizumab plus chemotherapy and not reached with placebo plus chemotherapy.", "rMarker", assays.expression],
  "p45-r309-any": ["adverse-event", "In RATIONALE-309, 133 of 133 patients on tislelizumab plus chemotherapy and 129 of 130 on placebo plus chemotherapy had an adverse event during treatment.", "received"],
  "p45-r309-severe": ["adverse-event", "In RATIONALE-309, 113 of 133 patients on tislelizumab plus chemotherapy and 111 of 130 on placebo plus chemotherapy had an adverse event of grade 3 or higher.", "received"],
  "p45-r309-related-severe": ["adverse-event", "In RATIONALE-309, 102 of 133 patients on tislelizumab plus chemotherapy and 109 of 130 on placebo plus chemotherapy had a grade 3 or higher event linked to any study treatment.", "rRelated"],
  "p45-r309-drug-severe": ["adverse-event", "In RATIONALE-309, 32 of 133 patients on tislelizumab plus chemotherapy and 29 of 130 on placebo plus chemotherapy had a grade 3 or higher event linked to the study antibody or placebo.", "rRelated"],
  "p45-r309-serious": ["adverse-event", "In RATIONALE-309, 47 of 133 patients on tislelizumab plus chemotherapy and 46 of 130 on placebo plus chemotherapy had a serious adverse event.", "received"],
  "p45-r309-serious-severe": ["adverse-event", "In RATIONALE-309, 40 of 133 patients on tislelizumab plus chemotherapy and 37 of 130 on placebo plus chemotherapy had a serious event of grade 3 or higher.", "received"],
  "p45-r309-related-serious": ["adverse-event", "In RATIONALE-309, 31 of 133 patients on tislelizumab plus chemotherapy and 39 of 130 on placebo plus chemotherapy had a serious event linked to any study treatment.", "rRelated"],
  "p45-r309-drug-serious": ["adverse-event", "In RATIONALE-309, 13 of 133 patients on tislelizumab plus chemotherapy and 15 of 130 on placebo plus chemotherapy had a serious event linked to the study antibody or placebo.", "rRelated"],
  "p45-r309-fatal": ["adverse-event", "In RATIONALE-309, 6 of 133 patients on tislelizumab plus chemotherapy and 2 of 130 on placebo plus chemotherapy had an adverse event leading to death.", "received"],
  "p45-r309-related-fatal": ["adverse-event", "In RATIONALE-309, 2 of 133 patients on tislelizumab plus chemotherapy and 2 of 130 on placebo plus chemotherapy had a fatal event linked to any study treatment.", "rRelated"],
  "p45-r309-drug-fatal": ["adverse-event", "In RATIONALE-309, 1 of 133 patients on tislelizumab plus chemotherapy and 1 of 130 on placebo plus chemotherapy had a fatal event linked to the study antibody or placebo.", "rRelated"],
  "p45-r309-stop": ["treatment-discontinuation", "In RATIONALE-309, 22 of 133 patients on tislelizumab plus chemotherapy and 14 of 130 on placebo plus chemotherapy had an adverse event leading to permanent discontinuation of any study treatment component.", "rStop"],
  "p45-r309-drug-stop": ["treatment-discontinuation", "In RATIONALE-309, 12 of 133 patients on tislelizumab plus chemotherapy and 6 of 130 on placebo plus chemotherapy had an adverse event leading to permanent discontinuation of tislelizumab or placebo.", "rStop"],
  "p45-r309-modify": ["adverse-event", "In RATIONALE-309, 97 of 133 patients on tislelizumab plus chemotherapy and 93 of 130 on placebo plus chemotherapy had an adverse event leading to modification of any study treatment component.", "rStop"],
  "p45-r309-drug-modify": ["adverse-event", "In RATIONALE-309, 66 of 133 patients on tislelizumab plus chemotherapy and 53 of 130 on placebo plus chemotherapy had an adverse event leading to modification of tislelizumab or placebo administration.", "rStop"],
  "p45-r309-severe-unrelated": ["adverse-event", "In RATIONALE-309, 111 of 133 patients on tislelizumab plus chemotherapy and 111 of 130 on placebo plus chemotherapy had an event of grade 3 or higher unrelated to disease progression.", "received"],
  "p45-r309-serious-unrelated": ["adverse-event", "In RATIONALE-309, 42 of 133 patients on tislelizumab plus chemotherapy and 43 of 130 on placebo plus chemotherapy had a serious event unrelated to disease progression.", "received"],
  "p45-r309-fatal-unrelated": ["adverse-event", "In RATIONALE-309, 4 of 133 patients on tislelizumab plus chemotherapy and 2 of 130 on placebo plus chemotherapy had a fatal event unrelated to disease progression.", "received"],
  "p45-r309-infusion": ["adverse-event", "In RATIONALE-309, 5 of 133 patients on tislelizumab plus chemotherapy and 6 of 130 on placebo plus chemotherapy had an infusion-related reaction.", "received"],
  "p45-r309-immune-severe": ["adverse-event", "In RATIONALE-309, 6 of 133 patients on tislelizumab plus chemotherapy and 1 of 130 on placebo plus chemotherapy had an immune-mediated event of grade 3 or higher.", "rImmune"],
  "p45-r309-immune-serious": ["adverse-event", "In RATIONALE-309, 5 of 133 patients on tislelizumab plus chemotherapy and 1 of 130 on placebo plus chemotherapy had a serious immune-mediated event.", "rImmune"],
  "p45-r309-steroids": ["adverse-event", "In RATIONALE-309, 8 of 133 patients on tislelizumab plus chemotherapy and 7 of 130 on placebo plus chemotherapy had systemic corticosteroids for immune-mediated events.", "rImmune"],
  "p45-r309-immune-stop": ["treatment-discontinuation", "In RATIONALE-309, 4 of 133 patients on tislelizumab plus chemotherapy stopped tislelizumab because of immune-mediated events.", "rSingle"],
  "p45-r309-immune-modification": ["adverse-event", "In RATIONALE-309, 7 of 133 patients on tislelizumab plus chemotherapy had treatment modified because of immune-mediated events.", "rSingle"],
};

for (const [pmid, rows] of Object.entries(results)) {
  for (const row of rows) {
    const result = row.id;
    const [endpoint, statement, limit, assay] = readings[result];
    const [name, arm] = setting(pmid, result, row.cohort, row.groupBasis === "single-group");
    const slice = additions[name];
    const { population, intervention, comparator } = arm;
    const single = arm.comparatorKind === "none";
    const safety = row.endpointType === "safety";
    const subgroup = "subgroup" in row ? row.subgroup : undefined;
    const model = "analysisMethod" in row && row.analysisMethod;
    const inference = single ? "single-arm" : safety ? "observational-comparison" : model ? "rate-description"
      : subgroup || row.kind === "effect-modification-claim" ? "randomized-subgroup" : "randomized-comparison";
    const applicability: Record<string, string> = {};
    if ("analysis" in row && (row.analysis === "post-hoc" || row.analysis === "exploratory")) {
      applicability.analysis = limits[limit];
    }
    if (subgroup && !("prespecified" in subgroup && subgroup.prespecified)) applicability.subgroup = limits[limit];
    if (!model && "confidenceInterval" in row && row.confidenceInterval &&
        row.confidenceInterval.lower < 1 && row.confidenceInterval.upper > 1) {
      applicability.imprecise = "The confidence interval includes both a lower and a higher hazard.";
    }

    const id = result + "-claim";
    slice.bindings.push({ result, endpoint, ...arm, assay });
    slice.claims.push({
      id, statement, situation: population, intervention, comparator, assay, outcome: { endpoint },
      kind: safety ? "safety" : single || model ? "rate" : "effect",
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    slice.defeaters.push({
      id: result + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      status: single ? "open" : "residual", kind: "undercutting",
      statement: (single ? "There was no control group for this estimate. " : "") + limits[limit],
    });
  }
}

export function appendPool45(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
    cohorts: [...slice.cohorts, ...extra.cohorts],
  });
}
