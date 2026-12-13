import fullText from "../paper-results-fulltext-pool92-gi-2026-12.json";
import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 before parsing JATS.
// PMC2634718 9336cdec7bf191253da7e3126e5f0fc779bebf4c77915c41ae630f3229c7d64d
// PMC4453851 9a80dc87840f7a63bf3193864fcc576bcfd38b4327b08748f2afc5c125e38090
// PMC4822095 ff6d641761530236fa86fdc66fbee57147940733b6ecac63f0bf38654f7e2439
// PMC13459594 e79aa270cb5a6afab6030e0a17cea191994720c1c7d0edc9cf18aa611bed6117
// The CAIRO analysis compares measured repair status, even within randomised arms.
// The remaining studies followed cohorts. None reports graded harms or discontinuation.
const limits = {
  cairo: "Tumour tissue was available for only part of CAIRO. Very few tumours had deficient repair, and the methylated group is part of the full deficient group. Treatment assignment did not randomise repair status.",
  cairoArm: "These small groups compare repair status within one treatment arm. They cannot show that repair status changes the effect of combination treatment.",
  cairoResponse: "Response assessment required completion of several cycles. The deficient group was small and included the methylated subgroup. Missing or dashed cells do not establish zero responses.",
  control: "Disease control included prolonged stable disease. It did not require tumour shrinkage. Very few evaluable patients had deficient repair.",
  cairoCount: "The printed numerator for methylated tumours conflicts with the percentage and denominator. The count is preserved only in the source until clarified.",
  cairoConflict: "The Results paragraph and table disagree on the median for all deficient tumours. The table reading needs clarification before use. The comparison does not test a treatment interaction.",
  resection: "The series selected people who underwent resection. Disease-free survival began at diagnosis. The overall survival analysis used a different subset.",
  brca: "The retrospective analysis excluded experimental PARP inhibitor recipients and a case with missing data. It cannot compare prognosis with noncarriers.",
  ancestry: "The authors did not explain how ancestry was assigned. The small groups and wide intervals leave this comparison uncertain.",
  platinum: "Choice of chemotherapy was not random. Platinum exposure could occur after diagnosis, so people had to survive until exposure. Regimens and centres also differed.",
  unclear: "The table gives an ambiguous time label for this column. No precise landmark can be assigned. Treatment was chosen during follow-up.",
  interval: "At least one printed median lies outside the interval labelled for it. The authors’ numbers are preserved. The interval needs clarification before use.",
  prognosis: "This comparison describes prognosis in a selected cohort with pretreatment biopsies. Other clinical factors may explain the association.",
  performance: "The table places a score of one in the lower category while the Results text includes it in the higher category. The table supplies the grouping here.",
  caMissing: "Some people had no marker measurement because of jaundice, blood group or missing data. The available subset may differ from the full cohort.",
  selection: "Fitness, age and other illness influenced who received chemotherapy. The study also reports collinearity between performance status and treatment.",
  pair: "Multiple pairwise comparisons used the same cohort. A difference between mutation groups does not identify the best treatment.",
  discordant: "The printed interval excludes the null while the reported test does not reach significance. Both are retained. The apparent discrepancy needs clarification.",
  treated: "Treatment depended on fitness and illness. This selected subgroup cannot determine whether a mutation changes the benefit of chemotherapy.",
  abstract: "The chemotherapy subgroup table and abstract disagree on the adjusted estimate and test. The table is reproduced here. The association does not establish drug resistance.",
  malformed: "The lower confidence limit is printed without an unambiguous decimal point. The estimate and test are retained without a reconstructed interval.",
  gem: "This was a selected group receiving gemcitabine. Differences by genotype cannot establish which treatment would help more.",
  btc: "This retrospective cohort included several primary sites and previously reported patients. Follow-up varied and the data cut does not establish a fixed-time risk.",
  sample: "Testing was ordered at the clinician’s discretion. Different people contributed at different times, so the percentages do not track clearance in the same people.",
  sites: "The site groups were small and sampling was selective. Differences in DNA shedding may affect detection.",
  mrd: "People had to remain event free through the postoperative window. A negative test can miss residual disease. Testing did not assign treatment.",
  mortality: "Deaths were few and the interval estimates are wide. The authors specify the relapse-free survival clock but leave the overall survival origin unclear.",
  adjust: "The text describes a multivariable model but the figure caption also refers to unadjusted ratios. Testing schedules varied and residual confounding remains possible.",
  surv: "Surveillance required remaining recurrence free until testing. Time-dependent modelling may leave some bias from differences in sampling schedules.",
  lead: "Only people with a positive result before recurrence contributed. Scan intervals affect lead time, and earlier detection alone cannot show a survival benefit.",
  recSite: "Recurrence location was available for only part of the cohort. The site distribution cannot estimate the risk of recurrence for everyone tested.",
  act: "The subgroup was defined by chemotherapy received. Clinicians chose treatment and testing. Differences between these subgroups do not establish a treatment interaction.",
  dynamics: "Serial testing depended on follow-up and treatment exposure. The last available test was not taken on a uniform schedule.",
  traditional: "Few people had conventional marker results. The hazard ratio reference category is unclear in the prose. Wide intervals leave clinically important differences possible.",
  detection: "Performance depends on the timing of blood draws, scans and follow-up. The estimates cannot be transferred to a single postoperative test.",
};

type Row = {
  id: string;
  population: string;
  endpoint: string;
  groupBasis: string;
  group?: string;
  referenceGroup?: string;
  groups?: { group: string }[];
  subgroup?: { definition: string };
};
type Reading = [endpoint: Endpoint, limitation: keyof typeof limits, statement: string];
const additions: Record<string, SliceAddition> = {};

function register(name: string, situation: Situation, cohorts: SliceAddition["cohorts"],
  rows: readonly Row[], readings: Record<string, Reading>) {
  const data: SliceAddition = additions[name] ??= { claims: [], bindings: [], cohorts: [], defeaters: [] };
  data.cohorts.push(...cohorts);
  for (const row of rows) {
    const result = row.id;
    const [endpoint, key, statement] = readings[result];
    const single = row.groupBasis === "single-group";
    const treated = row.groupBasis === "received-treatment";
    const groups = row.groups?.map(g => g.group) ?? [row.group, row.referenceGroup];
    const [first, ...others] = groups;
    if (!first || (!single && !others[0])) throw new Error("Missing groups for " + result);
    const item = (label: string) => ({
      kind: treated ? "strategy" as const : "observation" as const,
      id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    });
    const contrast = {
      intervention: [item(first)],
      comparator: single ? [] : others.flatMap(g => g ? [item(g)] : []),
      regimen: row.population + " (" + row.endpoint + ")",
    };
    data.bindings.push({ result, population: situation, endpoint, ...contrast,
      comparatorKind: single ? "none" : treated ? "active" : "observation" });
    const id = result + "-claim";
    data.claims.push({
      id, statement, situation, ...contrast, outcome: { endpoint },
      kind: single || groups.length > 2 ? "rate" : "prognosis",
      evidence: [{
        result, direction: "supports",
        inference: single ? "single-arm" : treated ? "observational-comparison" : "prognostic-association",
        applicability: row.subgroup ? { subgroup: limits[key] } : {},
      }],
    });
    data.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: (single ? "This estimate has no concurrent control. " : "") + limits[key],
    });
  }
}

export function appendPool92(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

register("metastatic-colorectal", { cancer: "colorectal", phase: ["metastatic-first-line"] }, [
  { id: "p92-cairo-trial", description: "CAIRO participants with advanced colorectal cancer", n: 820 },
  { id: "p92-cairo-tissue", description: "CAIRO participants with advanced colorectal cancer and available tumour tissue", n: 515, containedIn: "p92-cairo-trial" },
  { id: "p92-cairo-response", description: "CAIRO participants with tumour tissue evaluable for first-line response", n: 469, containedIn: "p92-cairo-tissue" },
  { id: "p92-cairo-seq", description: "First-line response evaluable in the sequential arm of the CAIRO tissue study", containedIn: "p92-cairo-response" },
  { id: "p92-cairo-combo", description: "First-line response evaluable in the combination arm of the CAIRO tissue study", containedIn: "p92-cairo-response" },
], fullText["19165197"], {
  "p92-cairo-os-all-methylated": ["overall-survival", "cairo", "Across the CAIRO tissue study, the table reports median overall survival of 7.4 months for deficient MMR with MLH1 promoter hypermethylation and 17.9 months for proficient MMR."],
  "p92-cairo-pfs-all-methylated": ["progression-free-survival", "cairo", "Across the CAIRO tissue study, the table reports median first-line progression-free survival of 4.3 months for deficient MMR with MLH1 promoter hypermethylation and 6.9 months for proficient MMR."],
  "p92-cairo-orr-all-methylated": ["objective-response", "cairoResponse", "Across the CAIRO tissue study, objective response was reported in 33% with MLH1-hypermethylated deficient MMR and 31% with proficient MMR."],
  "p92-cairo-dcr-all-methylated": ["objective-response", "control", "Across the CAIRO tissue study, disease control was reported in 58% with MLH1-hypermethylated deficient MMR and 83% with proficient MMR."],
  "p92-cairo-os-all-deficient": ["overall-survival", "cairo", "Across the CAIRO tissue study, the table reports median overall survival of 10.2 months for the full deficient MMR group and 17.9 months for proficient MMR."],
  "p92-cairo-pfs-all-deficient": ["progression-free-survival", "cairo", "Across the CAIRO tissue study, the table reports median first-line progression-free survival of 4 months for the full deficient MMR group and 6.9 months for proficient MMR."],
  "p92-cairo-orr-all-deficient": ["objective-response", "cairoResponse", "Across the CAIRO tissue study, objective response was reported in 25% with deficient MMR and 31% with proficient MMR."],
  "p92-cairo-dcr-all-deficient": ["objective-response", "control", "Across the CAIRO tissue study, disease control was reported in 56% with deficient MMR and 83% with proficient MMR."],
  "p92-cairo-os-seq-methylated": ["overall-survival", "cairoArm", "In the sequential arm of the CAIRO tissue study, the table reports median overall survival of 12.4 months for deficient MMR with MLH1 promoter hypermethylation and 17.2 months for proficient MMR."],
  "p92-cairo-pfs-seq-methylated": ["progression-free-survival", "cairoArm", "In the sequential arm of the CAIRO tissue study, the table reports median first-line progression-free survival of 6.6 months for deficient MMR with MLH1 promoter hypermethylation and 5.8 months for proficient MMR."],
  "p92-cairo-orr-seq-methylated": ["objective-response", "cairoResponse", "In the sequential arm of the CAIRO tissue study, objective response was reported in 40% with MLH1-hypermethylated deficient MMR and 17% with proficient MMR."],
  "p92-cairo-dcr-seq-methylated": ["objective-response", "control", "In the sequential arm of the CAIRO tissue study, disease control was reported in 60% with MLH1-hypermethylated deficient MMR and 76% with proficient MMR."],
  "p92-cairo-os-seq-deficient": ["overall-survival", "cairoArm", "In the sequential arm of the CAIRO tissue study, the table reports median overall survival of 12.7 months for the full deficient MMR group and 17.2 months for proficient MMR."],
  "p92-cairo-pfs-seq-deficient": ["progression-free-survival", "cairoArm", "In the sequential arm of the CAIRO tissue study, the table reports median first-line progression-free survival of 4.2 months for the full deficient MMR group and 5.8 months for proficient MMR."],
  "p92-cairo-orr-seq-deficient": ["objective-response", "cairoResponse", "In the sequential arm of the CAIRO tissue study, objective response was reported in 25% with deficient MMR and 17% with proficient MMR."],
  "p92-cairo-dcr-seq-deficient": ["objective-response", "control", "In the sequential arm of the CAIRO tissue study, disease control was reported in 50% with deficient MMR and 76% with proficient MMR."],
  "p92-cairo-os-combo-methylated": ["overall-survival", "cairoArm", "In the combination arm of the CAIRO tissue study, the table reports median overall survival of 6.2 months for deficient MMR with MLH1 promoter hypermethylation and 18.3 months for proficient MMR."],
  "p92-cairo-pfs-combo-methylated": ["progression-free-survival", "cairoArm", "In the combination arm of the CAIRO tissue study, the table reports median first-line progression-free survival of 4 months for deficient MMR with MLH1 promoter hypermethylation and 8.3 months for proficient MMR."],
  "p92-cairo-orr-combo-methylated": ["objective-response", "cairoCount", "In the combination arm of the CAIRO tissue study, objective response was reported in 29% with MLH1-hypermethylated deficient MMR and 46% with proficient MMR."],
  "p92-cairo-dcr-combo-methylated": ["objective-response", "control", "In the combination arm of the CAIRO tissue study, disease control was reported in 57% with MLH1-hypermethylated deficient MMR and 90% with proficient MMR."],
  "p92-cairo-os-combo-deficient": ["overall-survival", "cairoArm", "In the combination arm of the CAIRO tissue study, the table reports median overall survival of 6.2 months for the full deficient MMR group and 18.3 months for proficient MMR."],
  "p92-cairo-pfs-combo-deficient": ["progression-free-survival", "cairoConflict", "In the combination arm of the CAIRO tissue study, the table reports median first-line progression-free survival of 4 months for the full deficient MMR group and 8.3 months for proficient MMR."],
  "p92-cairo-orr-combo-deficient": ["objective-response", "cairoResponse", "In the combination arm of the CAIRO tissue study, objective response was reported in 25% with deficient MMR and 46% with proficient MMR."],
  "p92-cairo-dcr-combo-deficient": ["objective-response", "control", "In the combination arm of the CAIRO tissue study, disease control was reported in 63% with deficient MMR and 90% with proficient MMR."],
  "p92-cairo-cr": ["complete-response", "cairoResponse", "In the CAIRO tissue study, complete response was the best first-line response for 4% with proficient MMR."],
  "p92-cairo-pr": ["objective-response", "cairoResponse", "In the CAIRO tissue study, partial response was the best first-line response for 27% with proficient MMR and 25% with deficient MMR."],
  "p92-cairo-sd": ["clinical-progression", "cairoResponse", "In the CAIRO tissue study, stable disease was the best first-line response for 52% with proficient MMR and 31% with deficient MMR."],
  "p92-cairo-pd": ["clinical-progression", "cairoResponse", "In the CAIRO tissue study, progressive disease was the best first-line response for 17% with proficient MMR and 44% with deficient MMR."],
});

register("pancreatic-first", { cancer: "pancreatic", germlineBrca: ["pathogenic-variant"] }, [
  { id: "p92-golan-all", description: "People with pancreatic ductal adenocarcinoma and germline BRCA mutations at three centres", n: 71 },
  { id: "p92-golan-dfs", description: "BRCA carriers with early pancreatic cancer resected with curative intent", n: 20, containedIn: "p92-golan-all" },
  { id: "p92-golan-os", description: "Pancreatic cancer in BRCA carriers with survival data and no experimental PARP inhibitor exposure", n: 58, containedIn: "p92-golan-all" },
  { id: "p92-golan-early", description: "BRCA carriers with early pancreatic cancer in the survival analysis", n: 15, containedIn: ["p92-golan-os", "p92-golan-dfs"] },
  { id: "p92-golan-advanced", description: "BRCA carriers with advanced pancreatic cancer in the survival analysis", n: 43, containedIn: "p92-golan-os" },
  { id: "p92-golan-iii", description: "BRCA carriers with stage III pancreatic cancer in the survival analysis", n: 15, containedIn: "p92-golan-advanced" },
  { id: "p92-golan-iv", description: "BRCA carriers with stage IV pancreatic cancer in the survival analysis", n: 28, containedIn: "p92-golan-advanced" },
], fullText["25072261"], {
  "p92-golan-dfs-median": ["disease-free-survival", "resection", "In the early-stage BRCA cohort, median time from diagnosis to recurrence was 13 months."],
  "p92-golan-dfs-1": ["disease-free-survival", "resection", "In the early-stage BRCA cohort, the probability of remaining disease free at 1 year was 0.54."],
  "p92-golan-dfs-5": ["disease-free-survival", "resection", "In the early-stage BRCA cohort, the probability of remaining disease free at 5 years was 0.27."],
  "p92-golan-os-median": ["overall-survival", "brca", "Among 58 eligible BRCA carriers with pancreatic cancer, median overall survival was 14 months."],
  "p92-golan-gene": ["overall-survival", "brca", "Median overall survival was 15 months for BRCA1 carriers and 13 months for BRCA2 carriers."],
  "p92-golan-ancestry": ["overall-survival", "ancestry", "The authors reported median overall survival of 13 months in Jewish patients and 15 months in non-Jewish patients."],
  "p92-golan-os-five": ["overall-survival", "brca", "In the BRCA cohort, the probability of survival at 5 years was 0.52 with early disease (median not reached) and 0.11 with advanced disease."],
  "p92-golan-os-advanced": ["overall-survival", "brca", "In advanced pancreatic cancer among BRCA carriers, median overall survival was 12 months."],
  "p92-golan-iii-platinum": ["overall-survival", "platinum", "In BRCA carriers with pancreatic cancer at stage III, median survival was over 48 months with platinum exposure and 10 months without it."],
  "p92-golan-iii-prob-4": ["overall-survival", "platinum", "In BRCA carriers with pancreatic cancer at stage III, survival probabilities at 12 months were 0.69 with platinum exposure and 0.21 without it."],
  "p92-golan-iii-prob-5": ["overall-survival", "unclear", "In BRCA carriers with pancreatic cancer at stage III, the middle column of survival probabilities has an unclear time label and reports 0.69 with platinum exposure and 0 without it."],
  "p92-golan-iv-platinum": ["overall-survival", "platinum", "In BRCA carriers with pancreatic cancer at stage IV, median survival was 15 months with platinum exposure and 7 months without it."],
  "p92-golan-iv-prob-4": ["overall-survival", "platinum", "In BRCA carriers with pancreatic cancer at stage IV, survival probabilities at 12 months were 0.7 with platinum exposure and 0.3 without it."],
  "p92-golan-iv-prob-5": ["overall-survival", "unclear", "In BRCA carriers with pancreatic cancer at stage IV, the middle column of survival probabilities has an unclear time label and reports 0.15 with platinum exposure and 0.2 without it."],
  "p92-golan-advanced-platinum": ["overall-survival", "platinum", "In BRCA carriers with pancreatic cancer at stages III and IV combined, median survival was 22 months with platinum exposure and 9 months without it."],
  "p92-golan-advanced-prob-4": ["overall-survival", "platinum", "In BRCA carriers with pancreatic cancer at stages III and IV combined, survival probabilities at 12 months were 0.7 with platinum exposure and 0.26 without it."],
  "p92-golan-advanced-prob-6": ["overall-survival", "platinum", "In BRCA carriers with pancreatic cancer at stages III and IV combined, survival probabilities at 36 months were 0.16 with platinum exposure and 0.07 without it."],
});

register("pancreatic-first", { cancer: "pancreatic", resectability: ["locally-advanced", "metastatic"] }, [
  { id: "p92-bournet-all", description: "Locally advanced or metastatic pancreatic ductal carcinoma with pretreatment KRAS testing", n: 219 },
  { id: "p92-bournet-chemo", description: "Advanced pancreatic ductal carcinoma treated with chemotherapy after KRAS testing", n: 162, containedIn: "p92-bournet-all" },
  { id: "p92-bournet-gem", description: "Advanced pancreatic ductal carcinoma treated with first-line gemcitabine alone after KRAS testing", n: 119, containedIn: "p92-bournet-chemo" },
], fullText["27010960"], {
  "p92-bournet-all-age-med": ["overall-survival", "interval", "In the advanced pancreatic cancer cohort, median survival was 8 months for age over 65 years and 9 months for age 65 years or younger."],
  "p92-bournet-all-age-unadjusted": ["overall-survival", "prognosis", "In the advanced pancreatic cancer cohort, the unadjusted hazard ratio for death was 1.12 for age over 65 years compared with age 65 years or younger."],
  "p92-bournet-all-age-adjusted": ["overall-survival", "prognosis", "In the advanced pancreatic cancer cohort, the adjusted hazard ratio for death was 1.01 for age over 65 years compared with age 65 years or younger."],
  "p92-bournet-all-ps-med": ["overall-survival", "interval", "In the advanced pancreatic cancer cohort, median survival was 5 months for WHO performance status above 1 and 11 months for WHO performance status of 1 or less."],
  "p92-bournet-all-ps-unadjusted": ["overall-survival", "performance", "In the advanced pancreatic cancer cohort, the unadjusted hazard ratio for death was 2.2 for WHO performance status above 1 compared with WHO performance status of 1 or less."],
  "p92-bournet-all-ps-adjusted": ["overall-survival", "performance", "In the advanced pancreatic cancer cohort, the adjusted hazard ratio for death was 1.61 for WHO performance status above 1 compared with WHO performance status of 1 or less."],
  "p92-bournet-all-ca-med": ["overall-survival", "interval", "In the advanced pancreatic cancer cohort, median survival was 8 months for elevated CA 19-9 and 6.5 months for normal CA 19-9."],
  "p92-bournet-all-ca-unadjusted": ["overall-survival", "caMissing", "In the advanced pancreatic cancer cohort, the unadjusted hazard ratio for death was 1.2 for elevated CA 19-9 compared with normal CA 19-9."],
  "p92-bournet-all-met-med": ["overall-survival", "interval", "In the advanced pancreatic cancer cohort, median survival was 7 months for metastatic disease and 9 months for locally advanced disease."],
  "p92-bournet-all-met-unadjusted": ["overall-survival", "prognosis", "In the advanced pancreatic cancer cohort, the unadjusted hazard ratio for death was 1.24 for metastatic disease compared with locally advanced disease."],
  "p92-bournet-all-met-adjusted": ["overall-survival", "prognosis", "In the advanced pancreatic cancer cohort, the adjusted hazard ratio for death was 1.08 for metastatic disease compared with locally advanced disease."],
  "p92-bournet-all-therapy-med": ["overall-survival", "interval", "In the advanced pancreatic cancer cohort, median survival was 10 months for chemotherapy and 4 months for supportive care alone."],
  "p92-bournet-all-therapy-unadjusted": ["overall-survival", "selection", "In the advanced pancreatic cancer cohort, the unadjusted hazard ratio for death was 0.53 for chemotherapy compared with supportive care alone."],
  "p92-bournet-all-therapy-adjusted": ["overall-survival", "selection", "In the advanced pancreatic cancer cohort, the adjusted hazard ratio for death was 0.82 for chemotherapy compared with supportive care alone."],
  "p92-bournet-all-kras-med": ["overall-survival", "interval", "In the advanced pancreatic cancer cohort, median survival was 8 months for mutated KRAS and 9 months for wild-type KRAS."],
  "p92-bournet-all-kras-unadjusted": ["overall-survival", "prognosis", "In the advanced pancreatic cancer cohort, the unadjusted hazard ratio for death was 1.03 for mutated KRAS compared with wild-type KRAS."],
  "p92-bournet-all-kras-adjusted": ["overall-survival", "prognosis", "In the advanced pancreatic cancer cohort, the adjusted hazard ratio for death was 0.82 for mutated KRAS compared with wild-type KRAS."],
  "p92-bournet-all-g12d-med": ["overall-survival", "interval", "In the advanced pancreatic cancer cohort, median survival was 6 months for KRAS G12D and 9 months for all other KRAS results."],
  "p92-bournet-all-g12d-unadjusted": ["overall-survival", "prognosis", "In the advanced pancreatic cancer cohort, the unadjusted hazard ratio for death was 1.47 for KRAS G12D compared with all other KRAS results."],
  "p92-bournet-all-g12d-adjusted": ["overall-survival", "prognosis", "In the advanced pancreatic cancer cohort, the adjusted hazard ratio for death was 1.44 for KRAS G12D compared with all other KRAS results."],
  "p92-bournet-all-g12v-med": ["overall-survival", "interval", "In the advanced pancreatic cancer cohort, median survival was 8 months for KRAS G12V and 9 months for all other KRAS results."],
  "p92-bournet-all-g12v-unadjusted": ["overall-survival", "prognosis", "In the advanced pancreatic cancer cohort, the unadjusted hazard ratio for death was 1.2 for KRAS G12V compared with all other KRAS results."],
  "p92-bournet-all-g12v-adjusted": ["overall-survival", "prognosis", "In the advanced pancreatic cancer cohort, the adjusted hazard ratio for death was 1 for KRAS G12V compared with all other KRAS results."],
  "p92-bournet-all-g12r-med": ["overall-survival", "interval", "In the advanced pancreatic cancer cohort, median survival was 14 months for KRAS G12R and 8 months for all other KRAS results."],
  "p92-bournet-all-g12r-unadjusted": ["overall-survival", "prognosis", "In the advanced pancreatic cancer cohort, the unadjusted hazard ratio for death was 0.68 for KRAS G12R compared with all other KRAS results."],
  "p92-bournet-all-g12r-adjusted": ["overall-survival", "prognosis", "In the advanced pancreatic cancer cohort, the adjusted hazard ratio for death was 1.08 for KRAS G12R compared with all other KRAS results."],
  "p92-bournet-all-pair-1": ["overall-survival", "pair", "In the advanced pancreatic cancer cohort, the hazard ratio for death was 1.34 for KRAS G12D compared with wild-type KRAS."],
  "p92-bournet-all-pair-2": ["overall-survival", "pair", "In the advanced pancreatic cancer cohort, the hazard ratio for death was 1.43 for KRAS G12D compared with KRAS G12V."],
  "p92-bournet-all-pair-3": ["overall-survival", "pair", "In the advanced pancreatic cancer cohort, the hazard ratio for death was 1.81 for KRAS G12D compared with KRAS G12R."],
  "p92-bournet-all-pair-4": ["overall-survival", "pair", "In the advanced pancreatic cancer cohort, the hazard ratio for death was 1.2 for KRAS G12V compared with KRAS G12R."],
  "p92-bournet-all-pair-5": ["overall-survival", "pair", "In the advanced pancreatic cancer cohort, the hazard ratio for death was 0.88 for KRAS G12V compared with wild-type KRAS."],
  "p92-bournet-all-pair-6": ["overall-survival", "discordant", "In the advanced pancreatic cancer cohort, the hazard ratio for death was 0.71 for KRAS G12R compared with wild-type KRAS."],
  "p92-bournet-chemo-age-med": ["overall-survival", "interval", "Among people receiving chemotherapy for advanced pancreatic cancer, median survival was 9.5 months for age over 65 years and 10 months for age 65 years or younger."],
  "p92-bournet-chemo-age-unadjusted": ["overall-survival", "treated", "Among people receiving chemotherapy for advanced pancreatic cancer, the unadjusted hazard ratio for death was 1.05 for age over 65 years compared with age 65 years or younger."],
  "p92-bournet-chemo-age-adjusted": ["overall-survival", "treated", "Among people receiving chemotherapy for advanced pancreatic cancer, the adjusted hazard ratio for death was 1.01 for age over 65 years compared with age 65 years or younger."],
  "p92-bournet-chemo-ps-med": ["overall-survival", "interval", "Among people receiving chemotherapy for advanced pancreatic cancer, median survival was 6 months for WHO performance status above 1 and 10.5 months for WHO performance status of 1 or less."],
  "p92-bournet-chemo-ps-unadjusted": ["overall-survival", "performance", "Among people receiving chemotherapy for advanced pancreatic cancer, the unadjusted hazard ratio for death was 1.76 for WHO performance status above 1 compared with WHO performance status of 1 or less."],
  "p92-bournet-chemo-ps-adjusted": ["overall-survival", "performance", "Among people receiving chemotherapy for advanced pancreatic cancer, the adjusted hazard ratio for death was 1.71 for WHO performance status above 1 compared with WHO performance status of 1 or less."],
  "p92-bournet-chemo-ca-med": ["overall-survival", "interval", "Among people receiving chemotherapy for advanced pancreatic cancer, median survival was 9 months for elevated CA 19-9 and 9 months for normal CA 19-9."],
  "p92-bournet-chemo-ca-unadjusted": ["overall-survival", "caMissing", "Among people receiving chemotherapy for advanced pancreatic cancer, the unadjusted hazard ratio for death was 1.2 for elevated CA 19-9 compared with normal CA 19-9."],
  "p92-bournet-chemo-met-med": ["overall-survival", "interval", "Among people receiving chemotherapy for advanced pancreatic cancer, median survival was 9 months for metastatic disease and 10 months for locally advanced disease."],
  "p92-bournet-chemo-met-unadjusted": ["overall-survival", "treated", "Among people receiving chemotherapy for advanced pancreatic cancer, the unadjusted hazard ratio for death was 1.14 for metastatic disease compared with locally advanced disease."],
  "p92-bournet-chemo-met-adjusted": ["overall-survival", "treated", "Among people receiving chemotherapy for advanced pancreatic cancer, the adjusted hazard ratio for death was 1.08 for metastatic disease compared with locally advanced disease."],
  "p92-bournet-chemo-kras-med": ["overall-survival", "interval", "Among people receiving chemotherapy for advanced pancreatic cancer, median survival was 9.5 months for mutated KRAS and 10 months for wild-type KRAS."],
  "p92-bournet-chemo-kras-unadjusted": ["overall-survival", "treated", "Among people receiving chemotherapy for advanced pancreatic cancer, the unadjusted hazard ratio for death was 1.02 for mutated KRAS compared with wild-type KRAS."],
  "p92-bournet-chemo-kras-adjusted": ["overall-survival", "treated", "Among people receiving chemotherapy for advanced pancreatic cancer, the adjusted hazard ratio for death was 1.08 for mutated KRAS compared with wild-type KRAS."],
  "p92-bournet-chemo-g12d-med": ["overall-survival", "treated", "Among people receiving chemotherapy for advanced pancreatic cancer, median survival was 8 months for KRAS G12D and 11 months for all other KRAS results."],
  "p92-bournet-chemo-g12d-unadjusted": ["overall-survival", "treated", "Among people receiving chemotherapy for advanced pancreatic cancer, the unadjusted hazard ratio for death was 1.66 for KRAS G12D compared with all other KRAS results."],
  "p92-bournet-chemo-g12d-adjusted": ["overall-survival", "abstract", "Among people receiving chemotherapy for advanced pancreatic cancer, the adjusted hazard ratio for death was 1.79 for KRAS G12D compared with all other KRAS results."],
  "p92-bournet-chemo-g12v-med": ["overall-survival", "interval", "Among people receiving chemotherapy for advanced pancreatic cancer, median survival was 10 months for KRAS G12V and 9.5 months for all other KRAS results."],
  "p92-bournet-chemo-g12v-unadjusted": ["overall-survival", "malformed", "Among people receiving chemotherapy for advanced pancreatic cancer, the unadjusted hazard ratio for death was 0.8 for KRAS G12V compared with all other KRAS results."],
  "p92-bournet-chemo-g12v-adjusted": ["overall-survival", "treated", "Among people receiving chemotherapy for advanced pancreatic cancer, the adjusted hazard ratio for death was 1.02 for KRAS G12V compared with all other KRAS results."],
  "p92-bournet-chemo-g12r-med": ["overall-survival", "interval", "Among people receiving chemotherapy for advanced pancreatic cancer, median survival was 14 months for KRAS G12R and 9 months for all other KRAS results."],
  "p92-bournet-chemo-g12r-unadjusted": ["overall-survival", "treated", "Among people receiving chemotherapy for advanced pancreatic cancer, the unadjusted hazard ratio for death was 0.68 for KRAS G12R compared with all other KRAS results."],
  "p92-bournet-chemo-g12r-adjusted": ["overall-survival", "treated", "Among people receiving chemotherapy for advanced pancreatic cancer, the adjusted hazard ratio for death was 1.04 for KRAS G12R compared with all other KRAS results."],
  "p92-bournet-chemo-pair-1": ["overall-survival", "pair", "Among people receiving chemotherapy for advanced pancreatic cancer, the hazard ratio for death was 1.49 for KRAS G12D compared with wild-type KRAS."],
  "p92-bournet-chemo-pair-2": ["overall-survival", "pair", "Among people receiving chemotherapy for advanced pancreatic cancer, the hazard ratio for death was 1.61 for KRAS G12D compared with KRAS G12V."],
  "p92-bournet-chemo-pair-3": ["overall-survival", "pair", "Among people receiving chemotherapy for advanced pancreatic cancer, the hazard ratio for death was 2.03 for KRAS G12D compared with KRAS G12R."],
  "p92-bournet-chemo-pair-4": ["overall-survival", "pair", "Among people receiving chemotherapy for advanced pancreatic cancer, the hazard ratio for death was 1.15 for KRAS G12V compared with KRAS G12R."],
  "p92-bournet-chemo-pair-5": ["overall-survival", "pair", "Among people receiving chemotherapy for advanced pancreatic cancer, the hazard ratio for death was 0.87 for KRAS G12V compared with wild-type KRAS."],
  "p92-bournet-chemo-pair-6": ["overall-survival", "pair", "Among people receiving chemotherapy for advanced pancreatic cancer, the hazard ratio for death was 0.73 for KRAS G12R compared with wild-type KRAS."],
  "p92-bournet-gem-wt-med": ["overall-survival", "gem", "With first-line gemcitabine, median survival was 8 months for KRAS G12D and 9.5 months for wild-type KRAS."],
  "p92-bournet-gem-wt-hr": ["overall-survival", "gem", "With first-line gemcitabine, the hazard ratio for death was 2 for KRAS G12D compared with wild-type KRAS."],
  "p92-bournet-gem-val-med": ["overall-survival", "gem", "With first-line gemcitabine, median survival was 8 months for KRAS G12D and 10 months for KRAS G12V."],
  "p92-bournet-gem-val-hr": ["overall-survival", "gem", "With first-line gemcitabine, the hazard ratio for death was 1.8 for KRAS G12D compared with KRAS G12V."],
  "p92-bournet-gem-arg-med": ["overall-survival", "gem", "With first-line gemcitabine, median survival was 8 months for KRAS G12D and 13.5 months for KRAS G12R."],
  "p92-bournet-gem-arg-hr": ["overall-survival", "gem", "With first-line gemcitabine, the hazard ratio for death was 2.07 for KRAS G12D compared with KRAS G12R."],
});

register("biliary-tract-treatment", { cancer: "biliary-tract-cancer", resectability: ["resectable"] }, [
  { id: "p92-malla-all", description: "Resected biliary tract cancer with tumour-informed ctDNA testing", n: 167 },
  { id: "p92-malla-baseline", description: "Resected biliary tract cancer with baseline ctDNA data", n: 13, containedIn: "p92-malla-all" },
  { id: "p92-malla-mrd", description: "Resected biliary tract cancer with ctDNA at two to twelve weeks after surgery data", n: 82, containedIn: "p92-malla-all" },
  { id: "p92-malla-on", description: "Resected biliary tract cancer with on-treatment ctDNA data", n: 61, containedIn: "p92-malla-all" },
  { id: "p92-malla-surv", description: "Resected biliary tract cancer with post-treatment surveillance ctDNA data", n: 82, containedIn: "p92-malla-all" },
  { id: "p92-malla-sites", description: "Resected biliary tract cancer with documented recurrence site data", n: 24, containedIn: "p92-malla-all" },
  { id: "p92-malla-lead", description: "Resected biliary tract cancer with a positive ctDNA result before clinical recurrence data", n: 39, containedIn: "p92-malla-all" },
  { id: "p92-malla-ca-mrd", description: "Resected biliary tract cancer with postoperative CA19-9 data", n: 50, containedIn: "p92-malla-all" },
  { id: "p92-malla-ca-surv", description: "Resected biliary tract cancer with surveillance CA19-9 data", n: 62, containedIn: "p92-malla-all" },
  { id: "p92-malla-cea-mrd", description: "Resected biliary tract cancer with postoperative CEA data", n: 18, containedIn: "p92-malla-all" },
  { id: "p92-malla-cea-surv", description: "Resected biliary tract cancer with surveillance CEA data", n: 15, containedIn: "p92-malla-all" },
  { id: "p92-malla-act", description: "Resected biliary tract cancer with surveillance ctDNA after adjuvant chemotherapy", n: 46, containedIn: "p92-malla-surv" },
  { id: "p92-malla-noact", description: "Resected biliary tract cancer with surveillance ctDNA without adjuvant chemotherapy", n: 36, containedIn: "p92-malla-surv" },
], fullText["42583118"], {
  "p92-malla-rfs": ["recurrence-free-survival", "btc", "Median relapse-free survival in the resected biliary cohort was 11 months."],
  "p92-malla-relapse": ["clinical-progression", "btc", "In the resected biliary cohort, 70 of 167 people had a recorded relapse."],
  "p92-malla-death": ["overall-survival", "btc", "In the resected biliary cohort, 18 of 167 people died during follow-up."],
  "p92-malla-alive": ["overall-survival", "btc", "In the resected biliary cohort, 149 of 167 people were alive at last assessment."],
  "p92-malla-free": ["clinical-progression", "btc", "In the resected biliary cohort, 97 of 167 people had no recorded relapse."],
  "p92-malla-baseline-detect": ["ctdna-detection", "sample", "In the biliary cohort, ctDNA was detected at baseline in 13 of 13 people tested."],
  "p92-malla-mrd-detect": ["ctdna-detection", "sample", "In the biliary cohort, ctDNA was detected in the postoperative residual disease window in 19 of 82 people tested."],
  "p92-malla-on-detect": ["ctdna-detection", "sample", "In the biliary cohort, ctDNA was detected during treatment in 15 of 61 people tested."],
  "p92-malla-surv-detect": ["ctdna-detection", "sample", "In the biliary cohort, ctDNA was detected during surveillance in 31 of 82 people tested."],
  "p92-malla-mrd-sites": ["ctdna-detection", "sites", "In the biliary cohort, ctDNA detection in the postoperative residual disease window ranged from 13% to 35% across primary sites."],
  "p92-malla-surv-sites": ["ctdna-detection", "sites", "In the biliary cohort, ctDNA detection during surveillance ranged from 27% to 50% across primary sites."],
  "p92-malla-mrd-rfs": ["recurrence-free-survival", "mrd", "In the postoperative biliary analysis, the hazard ratio for relapse or death was 9.33 for positive ctDNA compared with negative ctDNA."],
  "p92-malla-mrd-os": ["overall-survival", "mortality", "In the postoperative biliary analysis, the hazard ratio for death was 5.29 for positive ctDNA compared with negative ctDNA."],
  "p92-malla-mrd-adjusted": ["recurrence-free-survival", "adjust", "In the postoperative biliary analysis, the adjusted hazard ratio for relapse or death was 15.86 for positive ctDNA compared with negative ctDNA."],
  "p92-malla-mrd-rfs-year": ["recurrence-free-survival", "mrd", "In the postoperative biliary analysis, estimated relapse-free survival at 12 months was 12.9% for positive ctDNA and 75.3% for negative ctDNA."],
  "p92-malla-mrd-os-year": ["overall-survival", "mortality", "In the postoperative biliary analysis, estimated overall survival at 12 months was 55.7% for positive ctDNA and 95.8% for negative ctDNA."],
  "p92-malla-surv-rfs": ["recurrence-free-survival", "surv", "During biliary cancer surveillance, the hazard ratio for relapse or death was 18.12 for positive ctDNA compared with serially negative ctDNA."],
  "p92-malla-surv-os": ["overall-survival", "mortality", "During biliary cancer surveillance, the hazard ratio for death was 47.54 for positive ctDNA compared with serially negative ctDNA."],
  "p92-malla-surv-adjusted": ["recurrence-free-survival", "adjust", "During biliary cancer surveillance, the adjusted hazard ratio for relapse or death was 14.93 for positive ctDNA compared with serially negative ctDNA."],
  "p92-malla-surv-rfs-year": ["recurrence-free-survival", "surv", "During biliary cancer surveillance, estimated relapse-free survival at 12 months was 32.26% for positive ctDNA and 91.8% for serially negative ctDNA."],
  "p92-malla-surv-os-year": ["overall-survival", "mortality", "During biliary cancer surveillance, estimated overall survival at 12 months was 85.1% for positive ctDNA and 98% for serially negative ctDNA."],
  "p92-malla-lead-time": ["time-to-recurrence", "lead", "Among 39 people with ctDNA detected before biliary cancer recurrence, the median lead over imaging was 3.7 months."],
  "p92-malla-distant": ["distant-metastasis", "recSite", "Among biliary recurrences with site information, distant disease was reported in 14 of 18 people with positive ctDNA and 5 of 6 with negative ctDNA, while local-only relapse occurred in three people with positive ctDNA and one with negative ctDNA."],
  "p92-malla-act-rfs": ["recurrence-free-survival", "act", "During biliary surveillance after adjuvant chemotherapy, the hazard ratio for relapse or death was 16.4 for positive ctDNA compared with serially negative ctDNA."],
  "p92-malla-act-year": ["recurrence-free-survival", "act", "During biliary surveillance after adjuvant chemotherapy, estimated relapse-free survival at 12 months was 41.2% for positive ctDNA."],
  "p92-malla-act-relapse": ["clinical-progression", "act", "During biliary surveillance after adjuvant chemotherapy, 15 of 17 people with detectable ctDNA relapsed."],
  "p92-malla-noact-rfs": ["recurrence-free-survival", "act", "During biliary surveillance without adjuvant chemotherapy, the hazard ratio for relapse or death was 28.72 for positive ctDNA compared with serially negative ctDNA."],
  "p92-malla-noact-year": ["recurrence-free-survival", "act", "During biliary surveillance without adjuvant chemotherapy, estimated relapse-free survival at 12 months was 21.43% for positive ctDNA."],
  "p92-malla-noact-relapse": ["clinical-progression", "act", "During biliary surveillance without adjuvant chemotherapy, 14 of 14 people with detectable ctDNA relapsed."],
  "p92-malla-persistent": ["recurrence-free-survival", "dynamics", "In the biliary treatment analysis, the hazard ratio for relapse or death was 41.38 for persistently positive ctDNA compared with persistently negative ctDNA."],
  "p92-malla-last": ["recurrence-free-survival", "dynamics", "In the biliary treatment analysis, the hazard ratio for relapse or death was 19.23 for positive ctDNA at the last on-treatment test compared with persistently negative ctDNA."],
  "p92-malla-ca-mrd-rfs": ["recurrence-free-survival", "traditional", "In the postoperative biliary analysis, the hazard ratio for relapse or death was 1.22 by CA19-9 status, with no reference category specified."],
  "p92-malla-ca-mrd-year": ["recurrence-free-survival", "traditional", "In the postoperative biliary analysis, estimated relapse-free survival at 12 months was 58.7% for normal CA19-9 levels and 65.5% for elevated CA19-9 levels."],
  "p92-malla-ca-mrd-relapse": ["clinical-progression", "traditional", "In the postoperative biliary analysis, relapse occurred in 5 of 15 people with elevated CA19-9 levels and 15 of 35 people with normal CA19-9 levels."],
  "p92-malla-ca-surv-rfs": ["recurrence-free-survival", "traditional", "In the surveillance biliary analysis, the hazard ratio for relapse or death was 1.32 by CA19-9 status, with no reference category specified."],
  "p92-malla-ca-surv-year": ["recurrence-free-survival", "traditional", "In the surveillance biliary analysis, estimated relapse-free survival at 12 months was 63.7% for normal CA19-9 levels and 66.5% for elevated CA19-9 levels."],
  "p92-malla-ca-surv-relapse": ["clinical-progression", "traditional", "In the surveillance biliary analysis, relapse occurred in 12 of 25 people with elevated CA19-9 levels and 16 of 37 people with normal CA19-9 levels."],
  "p92-malla-cea-mrd-rfs": ["recurrence-free-survival", "traditional", "In the postoperative biliary analysis, the hazard ratio for relapse or death was 2.01 by CEA status, with no reference category specified."],
  "p92-malla-cea-mrd-year": ["recurrence-free-survival", "traditional", "In the postoperative biliary analysis, estimated relapse-free survival at 12 months was 64.8% for normal CEA and 53.3% for elevated CEA."],
  "p92-malla-cea-mrd-relapse": ["clinical-progression", "traditional", "In the postoperative biliary analysis, relapse occurred in 2 of 6 people with elevated CEA."],
  "p92-malla-cea-surv-rfs": ["recurrence-free-survival", "traditional", "In the surveillance biliary analysis, the hazard ratio for relapse or death was 0.62 by CEA status, with no reference category specified."],
  "p92-malla-cea-surv-year": ["recurrence-free-survival", "traditional", "In the surveillance biliary analysis, estimated relapse-free survival at 12 months was 58.3% for normal CEA and 66.7% for elevated CEA."],
  "p92-malla-cea-surv-relapse": ["clinical-progression", "traditional", "In the surveillance biliary analysis, relapse occurred in 2 of 6 people with elevated CEA."],
  "p92-malla-ct-sensitivity": ["clinical-progression", "detection", "The reported sensitivity of ctDNA for detecting biliary cancer relapse was 80.6%."],
  "p92-malla-ct-specificity": ["clinical-progression", "detection", "The reported specificity of ctDNA for detecting biliary cancer relapse was 95.7%."],
  "p92-malla-within-sensitivity": ["clinical-progression", "detection", "The reported sensitivity of ctDNA within a year of treatment completion for detecting biliary cancer relapse was 80%."],
  "p92-malla-within-specificity": ["clinical-progression", "detection", "The reported specificity of ctDNA within a year of treatment completion for detecting biliary cancer relapse was 97.5%."],
  "p92-malla-ca-sensitivity": ["clinical-progression", "detection", "The reported sensitivity of CA19-9 for detecting biliary cancer relapse was 42.9%."],
  "p92-malla-ca-specificity": ["clinical-progression", "detection", "The reported specificity of CA19-9 for detecting biliary cancer relapse was 61.8%."],
  "p92-malla-cea-sensitivity": ["clinical-progression", "detection", "The reported sensitivity of CEA for detecting biliary cancer relapse was 33.33%."],
  "p92-malla-cea-specificity": ["clinical-progression", "detection", "The reported specificity of CEA for detecting biliary cancer relapse was 55.6%."],
});
