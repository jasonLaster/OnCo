import { PaperResultSchema, type PaperResult } from "@/lib/paper-result";
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { PaperInput } from "@/lib/schema";
import { second } from "./gist-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { resistant } from "./ovarian-recurrent/situations";
import { refractoryTkiNaive } from "./thyroid-treatment/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing.
// PMC4030710 5561e644938ae8f2e9997571a878ba0a50df958901f5de684054f05b59986ecf
// PMC4366116 3fefcb79a43122b4b60496c9ed5e947796e4dec1610b72789fedc1478d1119e2
// PMC12449725 bd7ea198c90118db3c8ca28b9961838204ccfcc01692cb60aec5d57a42c3edd6
// PMC12858396 59eb3aed2d8bcbf386224441e28e2affe504ac143a945e422e579c831c22c4d8

// These two reports have no existing paper or trial entity. Keep their actual
// registry identifiers on the papers, including the non-NCT registration.
const reports: PaperInput[] = [
  {
    kind: "paper", id: "paper-sib-cervical-liu-2025", paperType: "rct", studyRole: "primary-report", asOf: "2026-12-12",
    name: "Radiation boost after surgery for cervical cancer with full-thickness stromal invasion",
    authors: "Liu S, Fang C, Wu X, Zhu J, Ke G.", journal: "JAMA Network Open", year: 2025,
    cancers: ["cervical"], drugs: ["cisplatin"], participants: 466,
    pmid: "40971156", doi: "10.1001/jamanetworkopen.2025.32501",
    pubmedIndex: {
      pmid: "40971156", pmcid: "PMC12449725", doi: "10.1001/jamanetworkopen.2025.32501", registrations: [],
      publicationTypes: ["Clinical Trial, Phase III", "Equivalence Trial", "Randomized Controlled Trial", "Journal Article"],
    },
    registrations: [{ registry: "Chinese Clinical Trial Registry", id: "ChiCTR1900027272", statedIn: "abstract" }],
    analysisTiming: { medianFollowUpMonths: 33, spread: { type: "range", lower: 8, upper: 54 } },
    tldr: "After surgery, more people who received an extra dose of radiation to the tumour bed were alive without the cancer getting worse at three years.",
    summary: "This phase 3 trial in China studied cervical cancer that had grown through the supporting tissue of the cervix. After radical hysterectomy, both groups received pelvic radiation with weekly cisplatin planned. One group also received a simultaneous boost to the tumour bed.",
    findings: ["At three years, estimated progression-free survival was 84.6% with the boost and 76.8% without it."],
    whatItMeans: "The boost improved disease control in this surgical setting. The study did not establish that people lived longer.",
    caveats: ["The study excluded parametrial involvement. Some participants missed cisplatin. Longer follow-up is needed to assess late side effects."],
    links: [
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/40971156/" },
      { label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12449725/" },
    ],
  },
  {
    kind: "paper", id: "paper-scores-yuan-2026", paperType: "rct", studyRole: "primary-report", asOf: "2026-12-12",
    name: "SCORES trial of suvemcitug with chemotherapy for platinum-resistant ovarian cancer",
    authors: "Yuan G, Lou G, Li J, et al.", journal: "Nature Cancer", journals: ["nature-cancer"], year: 2026,
    cancers: ["ovarian"], participants: 421, pmid: "41514054", doi: "10.1038/s43018-025-01085-z",
    pubmedIndex: {
      pmid: "41514054", pmcid: "PMC12858396", doi: "10.1038/s43018-025-01085-z", registrations: ["NCT04908787"],
      publicationTypes: ["Clinical Trial, Phase III", "Multicenter Study", "Randomized Controlled Trial", "Journal Article"],
    },
    analysisTiming: {
      dataCutoff: "2024-10-11", population: "Final overall survival analysis",
      arms: [{ name: "Suvemcitug plus chemotherapy", medianFollowUpMonths: 23.7 }, { name: "Placebo plus chemotherapy", medianFollowUpMonths: 23.4 }],
      additionalFollowUp: [
        { population: "Suvemcitug at primary progression analysis", statistic: "median", value: 14.4, unit: "months",
          source: { location: "Results", text: "At the data cutoff (December 8, 2023), the median follow-up duration was 14.4 and 14.3 months in the suvemcitug and placebo arms, respectively." } },
        { population: "Placebo at primary progression analysis", statistic: "median", value: 14.3, unit: "months",
          source: { location: "Results", text: "At the data cutoff (December 8, 2023), the median follow-up duration was 14.4 and 14.3 months in the suvemcitug and placebo arms, respectively." } },
      ],
    },
    tldr: "Adding suvemcitug to chemotherapy delayed cancer growth and modestly improved overall survival. Severe side effects were more common.",
    summary: "This double-blind phase 3 trial in China compared suvemcitug with placebo alongside paclitaxel, topotecan or pegylated liposomal doxorubicin. Participants had ovarian, fallopian tube or primary peritoneal cancer that progressed within six months of platinum therapy.",
    findings: ["Median progression-free survival was 5.5 months with suvemcitug and 2.7 months with placebo. Median overall survival was 15.3 and 14.0 months, respectively."],
    whatItMeans: "High blood pressure was among the severe side effects that occurred more often with suvemcitug.",
    caveats: ["Most participants had high-grade serous cancer. The study excluded people whose cancer was refractory to their first platinum treatment."],
    links: [
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/41514054/" },
      { label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12858396/" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT04908787" },
    ],
  },
];

export function registerPool182(byPmid: Record<string, unknown[]>, papers: PaperInput[], batch: Record<string, unknown[]>) {
  for (const paper of reports) {
    if (papers.some(p => p.id === paper.id || p.pmid === paper.pmid || p.doi === paper.doi)) {
      throw new Error("Check Pool 182 paper identity " + paper.id);
    }
    papers.push(paper);
  }
  // NCT00075218 and NCT00984282 define the randomisation clock for
  // progression and survival. Preserve the GIST table tests and earlier cuts.
  const gist = byPmid["22661587"];
  for (const id of ["gist-sunitinib-ttp", "gist-sunitinib-pfs"]) {
    const i = gist.findIndex(r => (r as { id?: string }).id === id);
    const original = PaperResultSchema.parse(gist[i]);
    if (original.kind !== "relative-effect" || original.timeOrigin !== "not-stated") throw new Error("Check clock for " + id);
    gist[i] = { ...original, timeOrigin: "randomization" };
  }
  for (const [pmid, rows] of Object.entries(batch)) {
    const current = byPmid[pmid] ??= [];
    for (const raw of rows) {
      const row = PaperResultSchema.parse(raw);
      if (!("id" in row) || !row.id) throw new Error("Missing Pool 182 id");
      const i = current.findIndex(r => (r as { id?: string }).id === row.id);
      if (row.id.startsWith("p182-") && i < 0) {
        current.push(row);
        continue;
      }
      // Enrich the five cited readings in place. No new data cut is implied.
      const old = PaperResultSchema.parse(current[i]);
      if (!("endpoint" in old) || !("endpoint" in row) || old.kind !== row.kind || old.cohort !== row.cohort ||
          old.endpoint !== row.endpoint || old.supersedes !== row.supersedes ||
          (old.kind === "relative-effect" && row.kind === "relative-effect" && old.estimate !== row.estimate)) {
        throw new Error("Check prior Pool 182 reading " + row.id);
      }
      current[i] = row;
    }
  }
}

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  pmid: string;
  population: Situation;
  cohorts: SliceAddition["cohorts"];
};

const designs: Record<string, Design> = {
  "gist-treatment": {
    pmid: "22661587", population: second, intervention: ["sunitinib"], comparator: [], comparatorKind: "placebo",
    cohorts: [
      { id: "p182-gist-safe", trial: "gist-sunitinib", containedIn: "gist-sunitinib", n: 342, description: "Received blinded treatment, 228 on sunitinib and 114 on placebo." },
      { id: "p182-gist-switch", trial: "gist-sunitinib", containedIn: "gist-sunitinib", n: 99, description: "Received blinded placebo and then open-label sunitinib in the progression analysis." },
    ],
  },
  "thyroid-treatment": {
    pmid: "24768112", population: refractoryTkiNaive, intervention: ["sorafenib"], comparator: [], comparatorKind: "placebo",
    cohorts: [
      { id: "p182-dec-safe", trial: "decision-sorafenib", containedIn: "thy-decision", n: 416, description: "Treated participants, 207 on sorafenib and 209 on placebo." },
      { id: "p182-dec-tissue", trial: "decision-sorafenib", containedIn: "thy-decision", n: 256, description: "Mutation data available for 126 on sorafenib and 130 on placebo." },
      { id: "p182-dec-braf", trial: "decision-sorafenib", containedIn: "p182-dec-tissue", n: 77, description: "Tumours with BRAF mutations, 34 on sorafenib and 43 on placebo." },
      { id: "p182-dec-wt", trial: "decision-sorafenib", containedIn: "p182-dec-tissue", description: "Tumours with wild-type BRAF." },
    ],
  },
  "gynae-endometrial-cervical": {
    pmid: "40971156", population: { cancer: "cervical", phase: ["adjuvant-after-primary-surgery"] },
    intervention: ["cisplatin", { kind: "radiotherapy", id: "pelvic-imrt-with-integrated-boost" }],
    comparator: ["cisplatin", { kind: "radiotherapy", id: "pelvic-imrt" }], comparatorKind: "active",
    regimen: "Postoperative pelvic radiation with or without a simultaneous tumour bed boost, with weekly cisplatin planned in both groups",
    cohorts: [{ id: "p182-sib", n: 466, description: "ChiCTR1900027272, 233 per group after radical hysterectomy for cervical cancer with full-thickness or outer full-thickness stromal invasion." }],
  },
  "ovarian-recurrent": {
    pmid: "41514054", population: resistant,
    intervention: [{ kind: "strategy", id: "suvemcitug-plus-investigator-choice-chemotherapy" }],
    comparator: [{ kind: "strategy", id: "placebo-plus-investigator-choice-chemotherapy" }], comparatorKind: "placebo",
    regimen: "Suvemcitug versus placebo with investigator-selected paclitaxel, pegylated liposomal doxorubicin or topotecan",
    cohorts: [
      { id: "p182-scores", n: 421, description: "SCORES, 281 assigned suvemcitug and 140 assigned placebo with chemotherapy." },
      { id: "p182-scores-safe", containedIn: "p182-scores", n: 420, description: "SCORES safety population, 281 on suvemcitug and 139 on placebo with chemotherapy." },
    ],
  },
};

const pfs = "progression-free-survival";
const os = "overall-survival";
const ae = "adverse-event";
const surgery = "The trial excluded parametrial involvement and used institutional pathology criteria. Some participants in each group missed concurrent cisplatin.";
const subgroup = "The authors found no significant heterogeneity. A within-group result cannot establish which patients benefit more from a boost.";
const histology = "Most participants had high-grade serous disease. The trial excluded people whose cancer was refractory to first-line platinum.";
const survival = "The trial tested survival after progression-free survival met its threshold. The confidence interval approaches no effect and the median difference was modest.";
const partner = "Investigators selected the chemotherapy. These subgroup estimates cannot establish which chemotherapy partner works best.";
const mutation = "Only participants with available tumour testing contributed. This exploratory interaction test cannot exclude a difference in benefit.";
const braf = "The interaction test did not establish that BRAF status predicted benefit. Tissue testing covered only part of the trial.";

const readings: Record<string, [Endpoint, string, string]> = {
  "p182-gist-os-median": [os, "Median survival by original assignment was 72.7 weeks with sunitinib and 64.9 weeks with placebo.",
    "Most participants assigned placebo later received sunitinib. The randomised survival comparison did not show a statistically significant difference."],
  "p182-gist-model": [os, "The exploratory model without crossover estimated a hazard ratio for death of 0.505 with sunitinib versus placebo.",
    "The model assumes that treatment changes survival time while preserving the order of events. The interval includes no effect. The authors retained the conventional test’s P value."],
  "p182-gist-response": ["objective-response", "During blinded treatment, 16 patients on sunitinib had a partial response and none on placebo did.",
    "Tumour shrinkage alone cannot establish longer survival. Responses after crossover are outside this comparison."],
  "p182-gist-deaths": [ae, "During blinded treatment, investigators reported four treatment-related deaths with sunitinib and two with placebo.",
    "Only people who started blinded treatment contributed. The small counts cannot exclude a difference in risk. Later open-label deaths are separate."],
  "p182-gist-switch": ["clinical-progression", "Among placebo recipients who switched to sunitinib, median time to progression after the switch was 10.4 weeks.",
    "Only people who later started sunitinib contributed. Without a concurrent control from the switch date, this estimate cannot establish the effect of delaying treatment."],

  "p182-dec-local": [pfs, "Investigators estimated a hazard ratio of 0.49 for progression or death with sorafenib versus placebo.",
    "Investigators and central reviewers evaluated the same participants. Their readings cannot count as independent confirmation."],
  "p182-dec-ttp": ["clinical-progression", "The hazard ratio for tumour progression was 0.56 with sorafenib versus placebo.",
    "Time to progression and survival measure different outcomes. Placebo recipients could switch to sorafenib after progression."],
  "p182-dec-ttp-median": ["clinical-progression", "Median time to tumour progression was 11.1 months with sorafenib and 5.7 months with placebo.",
    "This comparison concerns tumour progression. It cannot establish a survival benefit."],
  "p182-dec-braf": [pfs, "The test for a difference in sorafenib effect on progression-free survival by BRAF mutation status gave P = 0.653.", mutation],
  "p182-dec-ras": [pfs, "The test for a difference in sorafenib effect on progression-free survival by RAS mutation status gave P = 0.422.", mutation],
  "p182-dec-braf-mut": [pfs, "Among participants with a BRAF mutation, the progression-free survival hazard ratio for sorafenib versus placebo was 0.46.", braf],
  "p182-dec-braf-wt": [pfs, "In the wild-type BRAF subgroup the progression-free survival hazard ratio was 0.55 with sorafenib versus placebo.", braf],
  "p182-dec-serious": [ae, "Serious adverse events affected 37.2% on sorafenib and 26.3% on placebo.",
    "Exposure was longer with sorafenib. The events include illnesses that treatment may not have caused."],
  "p182-dec-withdraw": ["treatment-discontinuation", "Adverse events led to withdrawal in 18.8% with sorafenib and 3.8% with placebo.",
    "Temporary interruptions and dose reductions were recorded separately. These percentages describe withdrawal only."],

  "p182-sib-pfs": [pfs, "After surgery, the hazard ratio for progression or death with a simultaneous radiation boost versus no boost was 0.64.", surgery],
  "p182-sib-pfs-rate": [pfs, "At 3 years, estimated progression-free survival was 84.6% with the boost and 76.8% without it.", surgery],
  "p182-sib-os": [os, "Estimated survival at 3 years was 90.6% with the boost and 88.3% without it. The difference was not statistically significant.",
    "Median follow-up was shorter than the survival landmark. The trial was designed around progression-free survival and cannot establish equal survival."],
  "p182-sib-squamous": [pfs, "In the squamous cell subgroup the hazard ratio for progression or death with the boost was 0.57.", subgroup],
  "p182-sib-lvsi": [pfs, "With lymphovascular space invasion, the hazard ratio for progression or death with the boost was 0.63.", subgroup],
  "p182-sib-consistency": [pfs, "The investigators reported no significant variation in the boost effect across the subgroups examined.",
    "The listed groups can overlap. The text gives no numerical interaction test and cannot establish identical benefit."],
  "p182-sib-toxicity": [ae, "Grade 3 to 4 blood toxicities occurred in 17 of 233 patients with the boost and 12 of 233 without it.",
    "Cisplatin use varied in both groups. These on-treatment events cannot establish the risk of late complications."],

  "p182-scores-pfs": [pfs, "Independent review found a hazard ratio for progression or death of 0.46 with suvemcitug plus chemotherapy versus placebo plus chemotherapy.", histology],
  "p182-scores-pfs-median": [pfs, "Median progression-free survival was 5.5 months with suvemcitug plus chemotherapy and 2.7 months with placebo plus chemotherapy.", histology],
  "p182-scores-os": [os, "With chemotherapy in both groups, the final hazard ratio for death on suvemcitug versus placebo was 0.77.", survival],
  "p182-scores-os-median": [os, "Median survival was 15.3 months with suvemcitug and chemotherapy and 14.0 months with placebo and chemotherapy.", survival],
  "p182-scores-response": ["objective-response", "Independent review confirmed a response in 26% with added suvemcitug and 12.1% with added placebo.",
    "Response describes tumour shrinkage at the first analysis. It does not measure how long that response lasted."],
  "p182-scores-paclitaxel": [pfs, "With paclitaxel, the hazard ratio for progression or death with added suvemcitug versus placebo was 0.45.", partner],
  "p182-scores-topotecan": [pfs, "With topotecan, the hazard ratio for progression or death with added suvemcitug versus placebo was 0.37.", partner],
  "p182-scores-pld": [pfs, "With pegylated liposomal doxorubicin, the hazard ratio for progression or death with added suvemcitug versus placebo was 0.69.",
    partner + " The interval includes no effect."],
  "p182-scores-prior-parp": [pfs, "Progression-free survival estimates favoured adding suvemcitug both with and without previous PARP inhibitor use.",
    "The authors analysed previous PARP inhibitor use after the fact. Similar directions cannot establish equal benefit."],
  "p182-scores-severe": [ae, "Grade 3 or higher events occurred in 83.3% with suvemcitug and 66.2% with placebo alongside chemotherapy.",
    "Exposure was longer with suvemcitug. The analysis excluded one untreated placebo recipient. Treatment-emergent events need not have been caused by the study drug."],
  "p182-scores-bp": [ae, "Grade 3 or higher hypertension affected 53 of 281 people receiving suvemcitug and 1 of 139 receiving placebo.",
    "Both groups also received chemotherapy. The percentages do not adjust for longer treatment exposure with suvemcitug."],
  "p182-scores-serious": [ae, "Investigators attributed serious events to suvemcitug or placebo in 22.4% and 15.8% of participants, respectively.",
    "Attribution reflects clinical judgement. Seriousness and toxicity grade use different definitions."],
};

export function appendPool182(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }, results: Record<string, PaperResult[]>) {
  const design = designs[name];
  if (!design) return;
  const { pmid, population, cohorts, comparatorKind, ...contrast } = design;
  const extra: SliceAddition = { cohorts, bindings: [], claims: [], defeaters: [] };
  for (const r of results[pmid]) {
    if (!("id" in r) || !r.id?.startsWith("p182-")) continue;
    const result = r.id;
    const [endpoint, statement, limit] = readings[result];
    const id = result + "-claim";
    const single = r.groupBasis === "single-group";
    const safety = r.endpointType === "safety";
    const rate = r.kind === "reported-percentage" || r.kind === "observed-proportion" || r.kind === "landmark-rate";
    const subset = r.subgroup || r.kind === "interaction-test" || r.kind === "effect-modification-claim";
    const applicability: Record<string, string> = {};
    if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
    if (r.analysis === "post-hoc" || r.analysis === "exploratory") applicability.analysis = limit;
    if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
      applicability.imprecise = limit;
    }
    extra.bindings.push({ result, population, endpoint, comparatorKind: single ? "none" : comparatorKind, ...contrast });
    extra.claims.push({
      id, situation: population, statement, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
      kind: safety ? "safety" : single || rate ? "rate" : "effect",
      evidence: [{
        result, direction: "supports", applicability,
        inference: single ? "single-arm" : safety || rate ? "rate-description" : subset ? "randomized-subgroup" : "randomized-comparison",
      }],
    });
    extra.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual", statement: limit,
    });
  }
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
