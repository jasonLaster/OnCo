import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import fullText from "../paper-results-fulltext-pool82-gi-2026-12.json";

// Europe PMC fullTextXML, SHA-256 before parsing JATS.
// PMC8078416 5590a4f26755c27f9266c1c81eb364860acdd812c92841e18ce1a596dfd43fff
// PMC12931879 fdd963406096a5e590150a4f28aaedd00930368f4dab74dc53d9767923f9a71c
// PMC10196928 85395c0b6515c1873a7196be94de627665fca9e64acbbfe97f0d853d8a9f16bf
// PMC8213662 8060d005760e64236d23ae5915e1de954dff7cae6148c8ee0cd672394a94dfe0

// Older colorectal batches include anonymous rows as well as already cited results.
// Supplement each of those once. Fail on a changed read instead of adding a second
// copy of the same observation or silently redirecting an existing citation.
const anonymous = new Set([
  "p82-scot-capox-os", "p82-scot-capox-hr", "p82-scot-folfox-os",
  "p82-scot-folfox-hr", "p82-scot-low-os", "p82-scot-low-hr",
  "p82-scot-high-os", "p82-scot-high-hr", "p82-scot-rect-os",
  "p82-scot-rect-hr", "p82-scot-rectcapox-os", "p82-scot-rectcapox-hr",
  "p82-scot-rectfolfox-os", "p82-scot-rectfolfox-hr", "p82-scot-rect-rmst",
  "p82-scot-rectcapox-rmst", "p82-scot-rectfolfox-rmst", "p82-velo-six",
  "p82-velo-year", "p82-velo-control", "p82-velo-pr",
  "p82-velo-wild", "p82-velo-wt-median", "p82-velo-wt-hr",
  "p82-velo-wt-control", "p82-velo-wt-six", "p82-velo-wt-year",
  "p82-velo-variant", "p82-velo-seven-pfs", "p82-velo-seven-response",
  "p82-velo-paired", "p82-velo-reduction", "p82-velo-cycles",
  "p82-velo-apc", "p82-velo-tp53", "p82-ap-pfs",
  "p82-ap-os", "p82-ap-ttf", "p82-ap-orr",
  "p82-ap-dcr", "p82-ap-best", "p82-ap-dlt",
  "p82-ap-pani", "p82-ap-ftd", "p82-ap-rego",
]);
type Row = {
  id?: string; kind: string; population: string; endpoint: string; groupBasis: string;
  source: { location?: string }; cohort?: string; timeOrigin?: string; landmark?: unknown; groups?: unknown[]; estimate?: number; context?: unknown;
};

// The XML links to a DOCX. Online Resources 4–7 have separate spans in the
// existing colorectal file. Keep them there, outside the XML span count.
// 10147_2021_1902_MOESM1_ESM.docx SHA-256 ca67c849d3a4b7bc61a487a16373709c2c4f029fd622fd573f28f4ac5c2d7b62
// Online Resource 1 identifies https://clinicaltrials.gov/study/NCT02613221.
// The registry specifies enrolment as the origin for PFS, OS and time to failure.
const strata = [
  ["right", "Right-sided primary tumour", "a right-sided primary", [2.9, 5.1, 28.6]],
  ["left", "Left-sided primary tumour", "a left-sided primary", [6.1, 14.1, 38.3]],
  ["young", "Aged under 65 years patients", "age under 65", [5.5, 13.6, 30]],
  ["older", "Aged 65 years or over patients", "age 65 or older", [7, 17.9, 45.8]],
  ["male", "Male patients", "male sex", [6.1, 14.7, 32.1]],
  ["female", "Female patients", "female sex", [5.7, 12.6, 42.3]],
  ["ps0", "ECOG performance status 0 patients", "ECOG performance status 0", [6.1, 14.3, 29.7]],
  ["ps1", "ECOG performance status 1 patients", "ECOG performance status 1", [5.8, 12.6, 52.9]],
  ["no-adj", "No adjuvant chemotherapy patients", "no prior adjuvant chemotherapy", [5.8, 14, 39.5]],
  ["adj", "Adjuvant chemotherapy patients", "prior adjuvant chemotherapy", [6.2, 14.5, 31.3]],
  ["unresected", "Primary tumour not resected patients", "an unresected primary", [5.9, 12.9, 33.3]],
  ["resected", "Primary tumour resected patients", "a resected primary", [5.8, 14.5, 38.1]],
  ["recent", "Under 600 days since the start of first-line therapy patients", "under 600 days since starting first-line therapy", [6.1, 14.1, 37]],
  ["long", "600 days or more since the start of first-line therapy patients", "at least 600 days since starting first-line therapy", [5.8, 14.7, 38.5]],
] as const;
const measures = [
  ["Online Resource 4", "pfs", "Progression-free survival", "progression-free-survival"],
  ["Online Resource 5", "os", "Overall survival", "overall-survival"],
  ["Online Resource 6", "orr", "Objective response", "objective-response"],
] as const;

function linkApollonSubgroups(rows: Row[]) {
  for (const [slug, population] of strata) {
    for (const [location, key, endpoint] of measures) {
      const matches = rows.filter(r => r.population === population && r.endpoint === endpoint && r.source.location === location);
      if (matches.length !== 1 || matches[0].id) throw new Error("APOLLON subgroup changed: " + population + " " + endpoint);
      const prior = matches[0];
      rows[rows.indexOf(prior)] = {
        ...prior, id: "p82-ap-" + slug + "-" + key, cohort: "p82-ap-" + slug,
        ...(key !== "orr" && { timeOrigin: "registration" }),
      };
    }
  }
  for (const [key, endpoint] of [["pfs", "Progression-free survival"], ["os", "Overall survival"]]) {
    const matches = rows.filter(r => r.source.location === "Online Resource 7" && r.endpoint === endpoint);
    if (matches.length !== 1) throw new Error("APOLLON shrinkage analysis changed: " + endpoint);
    const prior = matches[0];
    rows[rows.indexOf(prior)] = { ...prior, id: prior.id ?? "p82-ap-shrinkage-" + key, cohort: "apollon-cohort", timeOrigin: "registration" };
  }
}

export function supplementPool82(byPmid: Record<string, unknown[]>) {
  linkApollonSubgroups(byPmid["33928486"] as Row[]);
  for (const [pmid, records] of Object.entries(fullText)) {
    const rows = byPmid[pmid] as Row[];
    for (const record of records) {
      const next: Row = record;
      if (record.id.startsWith("p82-") && !anonymous.has(record.id)) {
        rows.push(record);
        continue;
      }
      const matches = rows.filter(row => {
        if (row.id) return row.id === record.id;
        if (!anonymous.has(record.id) || row.kind !== next.kind || row.population !== next.population ||
          row.groupBasis !== next.groupBasis || row.estimate !== next.estimate) return false;
        if (row.endpoint !== next.endpoint) return false;
        return JSON.stringify(row.groups) === JSON.stringify(next.groups) || rectalLandmark(record.id);
      });
      if (matches.length !== 1 || matches[0].kind !== next.kind || matches[0].estimate !== next.estimate) {
        throw new Error("Pool 82 could not identify a unique original result for " + record.id);
      }
      const prior = matches[0];
      // The original reader also transcribed figure A5. Keep those intervals and
      // the five-year clock alongside the independently verifiable prose.
      const figure = rectalLandmark(record.id)
        ? { groups: prior.groups, landmark: prior.landmark, context: prior.context } : {};
      // The older VELO row preserves the protocol's different significance boundary.
      const protocol = record.id === "velo-rechallenge-pfs" ? { context: prior.context } : {};
      rows[rows.indexOf(prior)] = { ...prior, ...record, ...figure, ...protocol };
    }
  }
}
function rectalLandmark(id: string) {
  return ["p82-scot-rect-os", "p82-scot-rectcapox-os", "p82-scot-rectfolfox-os"].includes(id);
}

const adjuvant: SliceAddition = {
  claims: [], bindings: [], defeaters: [], cohorts: [
    {id: "p82-idea-factors", containedIn: "idea-high-risk-stage2", description: "SCOT, ACHIEVE2 and HORG participants with six risk features recorded.", trial: "idea-collaboration"},
    {id: "p82-idea-t34", containedIn: "idea-high-risk-stage2", description: "High-risk stage II participants with T3 or T4 disease.", trial: "idea-collaboration"},
    {id: "p82-scot-capox", containedIn: "scot-itt", description: "SCOT participants selected for CAPOX before randomisation.", trial: "scot", n: 4109},
    {id: "p82-scot-folfox", containedIn: "scot-itt", description: "SCOT participants selected for FOLFOX before randomisation.", trial: "scot", n: 1979},
    {id: "p82-scot-iii", containedIn: "scot-itt", description: "SCOT participants with stage III disease.", trial: "scot"},
    {id: "p82-scot-low", containedIn: "p82-scot-iii", description: "Low-risk stage III group described as T3 N1.", trial: "scot"},
    {id: "p82-scot-high", containedIn: "p82-scot-iii", description: "High-risk stage III group with T4 or N2 disease.", trial: "scot"},
    {id: "p82-scot-rectum", containedIn: "scot-itt", description: "Rectal cancer in the results and Table 1. The abstract gives a different count.", trial: "scot", n: 1101},
    {id: "p82-scot-rectum-capox", containedIn: ["p82-scot-rectum", "p82-scot-capox"], description: "Rectal cancer with CAPOX in Table A1.", trial: "scot", n: 745},
    {id: "p82-scot-rectum-folfox", containedIn: ["p82-scot-rectum", "p82-scot-folfox"], description: "Rectal cancer with FOLFOX in Table A1.", trial: "scot", n: 356},
    {id: "p82-scot-low-capox", containedIn: ["p82-scot-low", "p82-scot-capox"], description: "Stage III colon cancer, low risk, treated with CAPOX.", trial: "scot"},
    {id: "p82-scot-low-folfox", containedIn: ["p82-scot-low", "p82-scot-folfox"], description: "Stage III colon cancer, low risk, treated with FOLFOX.", trial: "scot"},
    {id: "p82-scot-high-capox", containedIn: ["p82-scot-high", "p82-scot-capox"], description: "Stage III colon cancer, high risk, treated with CAPOX.", trial: "scot"},
    {id: "p82-scot-high-folfox", containedIn: ["p82-scot-high", "p82-scot-folfox"], description: "Stage III colon cancer, high risk, treated with FOLFOX.", trial: "scot"},
    {id: "p82-idea-confirmed", containedIn: "idea-high-risk-stage2", description: "Confirmed high-risk stage II participants in the sensitivity analysis.", trial: "idea-collaboration"},
  ],
};
const metastatic: SliceAddition = {
  claims: [], bindings: [], defeaters: [], cohorts: [
    {id: "p82-velo-b", containedIn: "velo-rechallenge-cohort", description: "Arm B received panitumumab with trifluridine-tipiracil.", trial: "nct05468892", n: 31},
    {id: "p82-velo-wt", containedIn: "velo-rechallenge-cohort", description: "Plasma RAS and BRAF wild type before rechallenge, 23 in arm A and 26 in arm B.", trial: "nct05468892"},
    {id: "p82-velo-variant", containedIn: "velo-rechallenge-cohort", description: "Plasma RAS variant detected before rechallenge.", trial: "nct05468892"},
    {id: "p82-velo-ngs", containedIn: "velo-rechallenge-cohort", description: "Baseline plasma sequenced with FoundationOne Liquid CDx.", trial: "nct05468892", n: 46},
    {id: "p82-velo-wt-ngs", containedIn: ["p82-velo-ngs", "p82-velo-wt"], description: "Pretreatment sequencing available in the plasma wild-type subset.", trial: "nct05468892"},
    {id: "p82-velo-b-ngs", containedIn: ["p82-velo-wt-ngs", "p82-velo-b"], description: "Plasma wild-type participants in arm B with baseline sequencing.", trial: "nct05468892", n: 23},
    {id: "p82-velo-seven", containedIn: "p82-velo-b-ngs", description: "No variant in the seven specified EGFR pathway genes.", trial: "nct05468892", n: 15},
    {id: "p82-velo-paired", containedIn: ["p82-velo-b-ngs", "p82-velo-b"], description: "Arm B plasma wild-type subgroup sequenced at baseline and progression.", trial: "nct05468892", n: 11},
    {id: "p82-ap-phase", containedIn: "apollon-ae-cohort", description: "Phase one participants in the dose evaluation.", n: 7},
    {id: "p82-ap-right", containedIn: "apollon-cohort", description: "Efficacy population with a right-sided primary.", n: 7},
    {id: "p82-ap-later", containedIn: "apollon-ae-cohort", description: "Patients receiving further therapy after the study regimen.", n: 39},
    {id: "p82-ap-left", containedIn: "apollon-cohort", description: "APOLLON efficacy subgroup with a left-sided primary.", n: 47},
    {id: "p82-ap-young", containedIn: "apollon-cohort", description: "APOLLON efficacy subgroup with age under 65.", n: 30},
    {id: "p82-ap-older", containedIn: "apollon-cohort", description: "APOLLON efficacy subgroup with age 65 or older.", n: 24},
    {id: "p82-ap-male", containedIn: "apollon-cohort", description: "APOLLON efficacy subgroup with male sex.", n: 28},
    {id: "p82-ap-female", containedIn: "apollon-cohort", description: "APOLLON efficacy subgroup with female sex.", n: 26},
    {id: "p82-ap-ps0", containedIn: "apollon-cohort", description: "APOLLON efficacy subgroup with ECOG performance status 0.", n: 37},
    {id: "p82-ap-ps1", containedIn: "apollon-cohort", description: "APOLLON efficacy subgroup with ECOG performance status 1.", n: 17},
    {id: "p82-ap-no-adj", containedIn: "apollon-cohort", description: "APOLLON efficacy subgroup with no prior adjuvant chemotherapy.", n: 38},
    {id: "p82-ap-adj", containedIn: "apollon-cohort", description: "APOLLON efficacy subgroup with prior adjuvant chemotherapy.", n: 16},
    {id: "p82-ap-unresected", containedIn: "apollon-cohort", description: "APOLLON efficacy subgroup with an unresected primary.", n: 12},
    {id: "p82-ap-resected", containedIn: "apollon-cohort", description: "APOLLON efficacy subgroup with a resected primary.", n: 42},
    {id: "p82-ap-recent", containedIn: "apollon-cohort", description: "APOLLON efficacy subgroup with under 600 days since starting first-line therapy.", n: 27},
    {id: "p82-ap-long", containedIn: "apollon-cohort", description: "APOLLON efficacy subgroup with at least 600 days since starting first-line therapy.", n: 26},
  ],
};

const limits = {
  idea: "This pooled analysis excludes participants who never started chemotherapy and some rectal cancers. The noninferiority test used an 80% confidence interval.",
  regimen: "Patients and clinicians chose the regimen before randomisation. Different estimates within the two regimens cannot by themselves establish an interaction.",
  completion: "Completing the planned treatment requires a longer period without stopping in the six-month group.",
  ideaSafety: "Toxicity accumulates over treatment. The main text gives no separate denominator for each adverse event.",
  interaction: "The report describes the subgroup pattern without a numerical interaction test in the text. It cannot establish equal effects.",
  risk: "The clinical features were not assigned at random. These associations do not show who benefits from a longer course.",
  scot: "SCOT contributed patients to the IDEA analyses. The reports overlap, and noninferiority allows differences within the prespecified margin.",
  stage: "Risk groups are subsets of the randomised population. Separate noninferiority tests do not show that duration works differently across groups.",
  rect: "These analyses are exploratory. The rectal cancer group had received no preoperative chemotherapy. The abstract and results disagree on its size.",
  nnt: "The authors translate an exploratory subgroup difference into a number needed to treat. The size of any survival benefit remains uncertain.",
  rmst: "The analysis stops at the table cutoff. The table omits the time unit, which the original extraction infers from the survival plots.",
  scotSafety: "This is the earlier toxicity assessment in a subset. SCOT did not update safety at the final survival analysis.",
  velo: "VELO was small and open label. Participants had already responded to an EGFR antibody and had a treatment break before rechallenge. This report gives no overall survival estimate.",
  control: "Disease control includes stable disease. It can occur without tumour shrinkage and does not establish longer survival.",
  baseline: "The assay looked for specific KRAS, NRAS and BRAF alterations. A negative test cannot exclude every resistance mechanism.",
  plasma: "The plasma subgroups were small. A comparison within a subgroup cannot establish a treatment interaction with plasma RAS status.",
  variant: "The interval includes substantial benefit and harm. The small plasma variant subgroup cannot rule out benefit.",
  seven: "This exploratory subgroup required both available sequencing and absence of selected variants. It cannot validate a selection rule.",
  paired: "Only participants with two available samples enter this analysis. A variant at progression does not prove that it caused resistance.",
  seq: "Sequencing was available for only part of the trial. These proportions may differ in participants without a sample.",
  veloSafety: "These counts describe treated patients. Exposure differed between arms and the sample was small.",
  exposure: "The number of cycles depends on progression and tolerance after assignment.",
  apPrimary: "Investigators assessed progression without central review. A missing assessment counted as failure and the historical threshold came from another trial.",
  apTime: "The registry starts follow-up at enrolment. Investigators assessed progression, and later treatments may influence overall survival.",
  failure: "Treatment failure may reflect stopping therapy for reasons other than disease progression. The registry also counts progression and death.",
  apResponse: "Investigators assessed response in the efficacy population. The categories in the response table do not reconcile with its denominator.",
  counts: "The printed progression count and percentage are inconsistent with the denominator. The categories are reproduced as printed.",
  dose: "One participant was excluded after receiving growth factor support. The small dose evaluation cannot exclude uncommon severe effects.",
  intensity: "Dose reductions and delays affect relative dose intensity. It cannot establish the efficacy of a lower dose.",
  teae: "The table lists events during treatment, regardless of cause. The same person may have several events. Grade-specific counts are included in all grades.",
  subsequent: "Later therapy was selected after study treatment and may have influenced overall survival.",
  ets: "Early shrinkage was assessed after treatment began. The article text and the supplementary analysis count different numbers of patients with early shrinkage. These groups are not interchangeable.",
  side: "Only seven patients had a right-sided primary. Differences by site may reflect prognosis or chance.",
  baselineAp: "The authors tested several baseline factors in a small cohort. Failure to detect an association does not exclude one.",
  onset: "Early adverse events arise during therapy. Their association with later survival may reflect treatment exposure or selection.",
};

const bowel: Situation = { cancer: "colorectal", phase: ["adjuvant-after-primary-surgery"], primarySite: ["colon", "rectum"] };
const idea: Situation = { ...bowel, clinicalStage: ["II"], stageIIRisk: ["high-risk"] };
const scot: Situation = { ...bowel, clinicalStage: ["II", "III"] };
const stage: Situation = { ...bowel, clinicalStage: ["III"] };
const rect: Situation = { ...scot, primarySite: ["rectum"] };
const refractory: Situation = { cancer: "colorectal", phase: ["metastatic-later-line"], rasStatus: ["wild-type"], crcChemoRefractory: ["yes"] };
const velo: Situation = { ...refractory, priorCrcLines: ["two"] };
type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "assay" | "regimen">;
const duration = (drugs = ["oxaliplatin"]): Contrast => ({
  intervention: drugs, comparator: drugs, comparatorKind: "active", regimen: "3-months-vs-6-months",
});
const capox = duration(["oxaliplatin", "capecitabine"]);
const folfox = duration(["oxaliplatin", "fluorouracil"]);
const observe = (a: string, b: string): Contrast => ({
  intervention: [{ kind: "observation", id: a }], comparator: [{ kind: "observation", id: b }], comparatorKind: "observation",
});
const combination = ["panitumumab", "trifluridine-tipiracil"];
const rechallenge: Contrast = { intervention: combination, comparator: ["trifluridine-tipiracil"], comparatorKind: "active" };
const single: Contrast = { intervention: combination, comparator: [], comparatorKind: "none" };
const sequencing = "FoundationOne Liquid CDx";
const designs: Record<string, [Situation, Contrast]> = {
  idea: [idea, duration()], ideaCAPOX: [idea, capox], ideaFOLFOX: [idea, folfox],
  risk: [idea, observe("multiple-risk-factors", "one-risk-factor")], tstage: [idea, observe("t4", "t3")],
  scotOriginal: [scot, { intervention: ["oxaliplatin"], comparator: ["oxaliplatin"], comparatorKind: "active" }],
  scot: [scot, duration()], scotCAPOX: [scot, capox], scotFOLFOX: [scot, folfox],
  stage: [stage, duration()], low: [stage, duration()], high: [{ ...stage, stageIIIRiskGroup: ["t4-or-n2"] }, duration()],
  "low-capox": [{ ...stage, primarySite: ["colon"], stageIIIRiskGroup: ["t1-3-n1"] }, capox],
  "low-folfox": [{ ...stage, primarySite: ["colon"], stageIIIRiskGroup: ["t1-3-n1"] }, folfox],
  "high-capox": [{ ...stage, primarySite: ["colon"], stageIIIRiskGroup: ["t4-or-n2"] }, capox],
  "high-folfox": [{ ...stage, primarySite: ["colon"], stageIIIRiskGroup: ["t4-or-n2"] }, folfox],
  longFOLFOX: [{ ...stage, primarySite: ["colon"], stageIIIRiskGroup: ["t4-or-n2"] }, { ...folfox, regimen: "6-months-vs-3-months" }],
  rect: [rect, duration()], rectCAPOX: [rect, capox], rectFOLFOX: [rect, folfox],
  veloOriginal: [{ cancer: "colorectal", phase: ["metastatic-first-line", "metastatic-later-line"] }, rechallenge],
  velo: [velo, rechallenge], veloSingle: [velo, single],
  idyll: [velo, { ...rechallenge, assay: "Idylla Biocartis plasma RAS/BRAF" }],
  tested: [velo, { ...rechallenge, assay: sequencing }], ngs: [velo, { ...single, assay: sequencing }],
  both: [velo, { intervention: [], comparator: [], comparatorKind: "none", assay: sequencing }],
  left: [{ ...refractory, primarySide: ["left"] }, single],
  ap: [refractory, single], right: [{ ...refractory, primarySide: ["right"] }, single],
  side: [refractory, observe("left-sided-primary", "right-sided-primary")],
  ets: [refractory, observe("early-shrinkage", "no-early-shrinkage")],
  onset: [refractory, observe("early-toxicity", "no-early-toxicity")],
  bothEarly: [refractory, observe("neither-early-event", "other-participants")],
  baseline: [refractory, observe("baseline-factors", "reference-strata")],
};

type Reading = [Endpoint, keyof typeof limits, string, string];
const readings: Record<string, Reading> = {
  "idea-hrs2-dfs-hr-mitt": ["disease-free-survival", "idea", "idea", ""],
  "idea-hrs2-dfs-5y-mitt": ["disease-free-survival", "idea", "idea", ""],
  "p82-idea-capox": ["disease-free-survival", "regimen", "ideaCAPOX", "With CAPOX, the disease-free survival hazard ratio for three versus six months was 1.02 (95% CI 0.82 to 1.27)."],
  "p82-idea-folfox": ["disease-free-survival", "regimen", "ideaFOLFOX", "With FOLFOX, the disease-free survival hazard ratio for three versus six months was 1.41 (95% CI 1.08 to 1.84)."],
  "idea-hrs2-neuropathy-grade2": ["adverse-event", "ideaSafety", "idea", ""],
  "p82-idea-completion": ["treatment-received", "completion", "idea", "Approximately 90% completed three months of planned treatment versus 65% for six months."],
  "p82-idea-all": ["adverse-event", "ideaSafety", "idea", "The investigators reported more adverse events with six months of chemotherapy than with three."],
  "p82-idea-diarrhoea": ["adverse-event", "ideaSafety", "idea", "The investigators reported more diarrhoea with six months of chemotherapy than with three."],
  "p82-idea-hand-foot": ["adverse-event", "ideaSafety", "idea", "The investigators reported more hand and foot syndrome with six months of chemotherapy than with three."],
  "p82-idea-mucositis": ["adverse-event", "ideaSafety", "idea", "The investigators reported more mucositis with six months of chemotherapy than with three."],
  "p82-idea-regimen": ["disease-free-survival", "regimen", "idea", "The apparent difference by regimen did not reach the interaction threshold after adjustment for multiple comparisons."],
  "p82-idea-t": ["disease-free-survival", "interaction", "idea", "The authors reported no marked difference in the duration effect by t category."],
  "p82-idea-grade": ["disease-free-survival", "interaction", "idea", "The authors reported no marked difference in the duration effect by poor differentiation."],
  "p82-idea-nodes": ["disease-free-survival", "interaction", "idea", "The authors reported no marked difference in the duration effect by inadequate nodal harvest."],
  "p82-idea-risk": ["disease-free-survival", "risk", "risk", "Disease-free survival was 74.8% with multiple risk factors versus 87.3% with one."],
  "p82-idea-t4": ["disease-free-survival", "risk", "tstage", "Across four studies the authors reported worse outcomes with T4 than with T3 disease."],
  "p82-idea-capox-gap": ["disease-free-survival", "regimen", "ideaCAPOX", "The authors put the absolute disease-free survival difference for three versus six months of CAPOX at 0.3%."],
  "scot-dfs-5y-itt-2026": ["disease-free-survival", "scot", "scot", ""],
  "scot-dfs-hr-itt-2026": ["disease-free-survival", "scot", "scot", ""],
  "scot-os-5y-itt-2026": ["overall-survival", "scot", "scotOriginal", "Five-year overall survival was 82.4% in both groups."],
  "scot-os-hr-itt-2026": ["overall-survival", "scot", "scot", ""],
  "p82-scot-capox-os": ["overall-survival", "regimen", "scotCAPOX", "In SCOT for patients treated with CAPOX, 5-year overall survival was 82.5% with 3 months and 81.4% with 6 months of adjuvant chemotherapy (hazard ratio 0.90, 95% CI 0.78 to 1.03)."],
  "p82-scot-capox-hr": ["overall-survival", "regimen", "scotCAPOX", "For CAPOX, the hazard ratio for death with three versus six months was 0.9 (95% CI 0.78 to 1.03)."],
  "p82-scot-folfox-os": ["overall-survival", "regimen", "scotFOLFOX", "For FOLFOX, overall survival was 82% with three months and 84.4% with six months."],
  "p82-scot-folfox-hr": ["overall-survival", "regimen", "scotFOLFOX", "For FOLFOX, the hazard ratio for death with three versus six months was 1.1 (95% CI 0.93 to 1.34)."],
  "p82-scot-low-os": ["overall-survival", "stage", "low", "For low-risk stage III disease, overall survival was 91% with three months and 89.1% with six months."],
  "p82-scot-low-hr": ["overall-survival", "stage", "low", "For low-risk stage III disease, the hazard ratio for death with three versus six months was 0.87 (95% CI 0.7 to 1.07)."],
  "p82-scot-high-os": ["overall-survival", "stage", "high", "For high-risk stage III disease, overall survival was 69.5% with three months and 71.7% with six months."],
  "p82-scot-high-hr": ["overall-survival", "stage", "high", "For high-risk stage III disease, the hazard ratio for death with three versus six months was 1.02 (95% CI 0.88 to 1.17)."],
  "p82-scot-rect-os": ["overall-survival", "rect", "rect", "For rectal cancer, overall survival was 88.6% with three months and 87.3% with six months."],
  "p82-scot-rect-hr": ["overall-survival", "rect", "rect", "For rectal cancer, the hazard ratio for death with three versus six months was 0.74 (95% CI 0.55 to 1)."],
  "p82-scot-rectcapox-os": ["overall-survival", "rect", "rectCAPOX", "For rectal cancer with CAPOX, overall survival was 89.8% with three months and 88.1% with six months."],
  "p82-scot-rectcapox-hr": ["overall-survival", "rect", "rectCAPOX", "For rectal cancer with CAPOX, the hazard ratio for death with three versus six months was 0.67 (95% CI 0.47 to 0.97)."],
  "p82-scot-rectfolfox-os": ["overall-survival", "rect", "rectFOLFOX", "For rectal cancer with FOLFOX, overall survival was 86.4% with three months and 85.6% with six months."],
  "p82-scot-rectfolfox-hr": ["overall-survival", "rect", "rectFOLFOX", "For rectal cancer with FOLFOX, the hazard ratio for death with three versus six months was 0.91 (95% CI 0.55 to 1.53)."],
  "p82-scot-stage": ["overall-survival", "stage", "stage", "Among stage III participants overall survival was 81% in both duration groups."],
  "p82-scot-rect-rmst": ["overall-survival", "rmst", "rect", "In the rectum subgroup the restricted mean survival times were 8.69 and 8.37 for three and six months of therapy respectively."],
  "p82-scot-rectcapox-rmst": ["overall-survival", "rmst", "rectCAPOX", "In the rectum and CAPOX subgroup the restricted mean survival times were 8.78 and 8.36 for three and six months of therapy respectively."],
  "p82-scot-rectfolfox-rmst": ["overall-survival", "rmst", "rectFOLFOX", "In the rectum and FOLFOX subgroup the restricted mean survival times were 8.54 and 8.44 for three and six months of therapy respectively."],
  "scot-regimen-os-subgroups": ["overall-survival", "regimen", "scot", ""],
  "p82-scot-neuropathy": ["adverse-event", "scotSafety", "scot", "SCOT reports grade 2 or worse peripheral neuropathy in 25% with shorter treatment and 58% with longer treatment."],
  "velo-rechallenge-pfs-median": ["progression-free-survival", "velo", "velo", ""],
  "velo-rechallenge-pfs": ["progression-free-survival", "velo", "velo", ""],
  "p82-velo-six": ["progression-free-survival", "velo", "velo", "At six months, 35.5% were alive without progression with panitumumab versus 9.7% without it."],
  "p82-velo-year": ["progression-free-survival", "velo", "velo", "At twelve months, 12.9% were alive without progression with panitumumab versus 0% without it."],
  "p82-velo-control": ["objective-response", "control", "velo", "Disease control for at least four months occurred in 74.2% with panitumumab and 38.7% without it."],
  "p82-velo-pr": ["objective-response", "control", "veloSingle", "Only the panitumumab group had confirmed partial responses, in 3 patients."],
  "p82-velo-wild": ["ctdna-detection", "baseline", "idyll", "Before rechallenge, plasma RAS and BRAF were wild type in 23 patients in the control arm and 26 in the panitumumab arm."],
  "p82-velo-wt-median": ["progression-free-survival", "plasma", "idyll", "With wild-type RAS and BRAF in plasma, median progression-free survival was 4.5 months with panitumumab versus 2.6 months without it."],
  "p82-velo-wt-hr": ["progression-free-survival", "plasma", "idyll", "With wild-type RAS and BRAF in plasma, the hazard ratio for progression or death with panitumumab was 0.48 (95% CI 0.26 to 0.89)."],
  "p82-velo-wt-control": ["objective-response", "plasma", "idyll", "In the plasma wild-type group, disease control was 80.7% with panitumumab and 47.8% without it."],
  "p82-velo-wt-six": ["progression-free-survival", "plasma", "idyll", "In the plasma wild-type group, six-month progression-free survival was 38.5% with panitumumab versus 13.0% without it."],
  "p82-velo-wt-year": ["progression-free-survival", "plasma", "idyll", "In the plasma wild-type group, twelve-month progression-free survival was 15.4% with panitumumab versus 0% without it (P = .052)."],
  "p82-velo-variant": ["progression-free-survival", "variant", "idyll", "With a plasma RAS variant, the hazard ratio for progression or death with panitumumab was 0.72 (95% CI 0.15 to 1.75)."],
  "velo-rechallenge-pfs-subgroups": ["progression-free-survival", "plasma", "idyll", ""],
  "p82-velo-seven-pfs": ["progression-free-survival", "seven", "ngs", "In the panitumumab group with no detected alterations across the seven genes, median progression-free survival was 6.4 months."],
  "p82-velo-seven-response": ["objective-response", "seven", "ngs", "Among 15 selected patients, 2 had a partial response, 11 had stable disease and 2 had progression."],
  "p82-velo-paired": ["ctdna-detection", "paired", "ngs", "At progression, 6 of 11 patients with paired plasma samples had EGFR pathway variants."],
  "velo-rechallenge-ae": ["adverse-event", "veloSafety", "veloOriginal", "Grade 3 or 4 events occurred in 16 patients with panitumumab versus 9 without it."],
  "p82-velo-reduction": ["adverse-event", "veloSafety", "velo", "Dose reductions were necessary for 16 patients with panitumumab and 9 without it."],
  "p82-velo-cycles": ["treatment-received", "exposure", "velo", "Patients received a median of four cycles with panitumumab versus two without it."],
  "p82-velo-apc": ["ctdna-detection", "seq", "both", "The sequencing panel detected APC alterations in 43 of 46 baseline samples."],
  "p82-velo-tp53": ["ctdna-detection", "seq", "both", "The sequencing panel detected TP53 alterations in 42 of 46 baseline samples."],
  "p82-velo-death": ["adverse-event", "veloSafety", "velo", "VELO reported no treatment-related deaths."],
  "p82-velo-stop": ["treatment-discontinuation", "veloSafety", "velo", "VELO reported no treatment discontinuations from adverse events."],
  "p82-velo-ngs-availability": ["ctdna-detection", "seq", "tested", "Baseline sequencing was available for 16 of 23 control patients and 23 of 26 panitumumab patients with wild-type RAS and BRAF in plasma."],
  "p82-velo-seven-wt": ["ctdna-detection", "seven", "ngs", "In the panitumumab arm, 15 of 23 sequenced patients in the plasma wild-type subgroup had no alteration in the seven genes."],
  "apollon-pfs": ["progression-free-survival", "apPrimary", "ap", ""],
  "p82-ap-pfs": ["progression-free-survival", "apTime", "ap", "Median progression-free survival was 5.8 months (95% CI 4.5 to 6.5)."],
  "p82-ap-os": ["overall-survival", "apTime", "ap", "Median overall survival was 14.1 months (95% CI 12.2 to 19.3)."],
  "p82-ap-ttf": ["treatment-discontinuation", "failure", "ap", "Median time to treatment failure was 5.8 months (95% CI 4.29 to 6.21)."],
  "p82-ap-orr": ["objective-response", "apResponse", "ap", "Investigators recorded 20 objective responses among 54 patients."],
  "p82-ap-dcr": ["objective-response", "control", "ap", "Investigators recorded disease control in 44 of 54 patients."],
  "p82-ap-best": ["objective-response", "counts", "ap", "The response table lists no complete responses, 20 partial responses, 24 cases of stable disease and 11 of progression. The counts exceed the stated total."],
  "p82-ap-dlt": ["adverse-event", "dose", "ap", "Investigators observed no dose-limiting toxicity in the six evaluable participants."],
  "p82-ap-pani": ["treatment-received", "intensity", "ap", "Median relative dose intensity for panitumumab was 73.7%."],
  "p82-ap-ftd": ["treatment-received", "intensity", "ap", "Median relative dose intensity for trifluridine-tipiracil was 73.8%."],
  "apollon-ae": ["adverse-event", "teae", "ap", ""],
  "p82-ap-rego": ["treatment-received", "subsequent", "ap", "Of 39 patients receiving subsequent treatment, 25 received regorafenib."],
  "p82-ap-next": ["treatment-received", "subsequent", "ap", "After study treatment, 39 of 55 patients received further therapy."],
  "p82-ap-fatal": ["adverse-event", "teae", "ap", "The investigators reported no treatment-related deaths."],
  "p82-ap-early": ["objective-response", "ets", "ap", "The article text reports early tumour shrinkage in 19 of 54 patients."],
  "p82-ap-right-pr": ["objective-response", "side", "right", "Two of seven participants with right-sided tumours had partial responses."],
  "p82-ap-baseline-pfs": ["progression-free-survival", "baselineAp", "baseline", "The authors found no baseline prognostic factor for progression-free survival."],
  "p82-ap-side-pfs": ["progression-free-survival", "side", "side", "The authors described relatively better progression-free survival with left-sided tumours."],
  "p82-ap-ets-pfs": ["progression-free-survival", "ets", "ets", "The authors found no significant increase in progression-free survival with early tumour shrinkage."],
  "p82-ap-onset-pfs": ["progression-free-survival", "onset", "onset", "The authors found no clear association between early skin toxicity, neutropenia or stomatitis and progression-free survival."],
  "p82-ap-both-pfs": ["progression-free-survival", "onset", "bothEarly", "The authors described apparently worse progression-free survival in the absence of both early neutrophil decline and skin toxicity."],
  "p82-ap-baseline-os": ["overall-survival", "baselineAp", "baseline", "The authors found no baseline prognostic factor for overall survival."],
  "p82-ap-side-os": ["overall-survival", "side", "side", "The authors described relatively better overall survival with left-sided tumours."],
  "p82-ap-ets-os": ["overall-survival", "ets", "ets", "The authors reported longer overall survival with early tumour shrinkage."],
  "p82-ap-onset-os": ["overall-survival", "onset", "onset", "The authors found no clear association between early skin toxicity, neutropenia or stomatitis and overall survival."],
  "p82-ap-both-os": ["overall-survival", "onset", "bothEarly", "The authors described apparently worse overall survival in the absence of both early neutrophil decline and skin toxicity."],
  "p82-ap-baseline-orr": ["objective-response", "baselineAp", "baseline", "The authors found no baseline prognostic factor for objective response."],
  "p82-ap-neutrophil-count-decreased-all": ["adverse-event", "teae", "ap", "APOLLON recorded 36 of 55 patients with neutrophil count decreased (any grade)."],
  "p82-ap-neutrophil-count-decreased-3": ["adverse-event", "teae", "ap", "APOLLON recorded 17 of 55 patients with neutrophil count decreased (grade 3)."],
  "p82-ap-neutrophil-count-decreased-4": ["adverse-event", "teae", "ap", "APOLLON recorded 9 of 55 patients with neutrophil count decreased (grade 4)."],
  "p82-ap-platelet-count-decreased-all": ["adverse-event", "teae", "ap", "APOLLON recorded 13 of 55 patients with platelet count decreased (any grade)."],
  "p82-ap-platelet-count-decreased-3": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with platelet count decreased (grade 3)."],
  "p82-ap-platelet-count-decreased-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with platelet count decreased (grade 4)."],
  "p82-ap-anaemia-all": ["adverse-event", "teae", "ap", "APOLLON recorded 9 of 55 patients with anaemia (any grade)."],
  "p82-ap-anaemia-3": ["adverse-event", "teae", "ap", "APOLLON recorded 2 of 55 patients with anaemia (grade 3)."],
  "p82-ap-anaemia-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with anaemia (grade 4)."],
  "p82-ap-white-blood-cell-count-decreased-all": ["adverse-event", "teae", "ap", "APOLLON recorded 7 of 55 patients with white blood cell count decreased (any grade)."],
  "p82-ap-white-blood-cell-count-decreased-3": ["adverse-event", "teae", "ap", "APOLLON recorded 1 of 55 patients with white blood cell count decreased (grade 3)."],
  "p82-ap-white-blood-cell-count-decreased-4": ["adverse-event", "teae", "ap", "APOLLON recorded 1 of 55 patients with white blood cell count decreased (grade 4)."],
  "p82-ap-stomatitis-all": ["adverse-event", "teae", "ap", "APOLLON recorded 39 of 55 patients with stomatitis (any grade)."],
  "p82-ap-stomatitis-3": ["adverse-event", "teae", "ap", "APOLLON recorded 5 of 55 patients with stomatitis (grade 3)."],
  "p82-ap-stomatitis-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with stomatitis (grade 4)."],
  "p82-ap-dermatitis-acneiform-all": ["adverse-event", "teae", "ap", "APOLLON recorded 34 of 55 patients with dermatitis acneiform (any grade)."],
  "p82-ap-dermatitis-acneiform-3": ["adverse-event", "teae", "ap", "APOLLON recorded 5 of 55 patients with dermatitis acneiform (grade 3)."],
  "p82-ap-dermatitis-acneiform-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with dermatitis acneiform (grade 4)."],
  "p82-ap-decreased-appetite-all": ["adverse-event", "teae", "ap", "APOLLON recorded 30 of 55 patients with decreased appetite (any grade)."],
  "p82-ap-decreased-appetite-3": ["adverse-event", "teae", "ap", "APOLLON recorded 1 of 55 patients with decreased appetite (grade 3)."],
  "p82-ap-decreased-appetite-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with decreased appetite (grade 4)."],
  "p82-ap-fatigue-all": ["adverse-event", "teae", "ap", "APOLLON recorded 27 of 55 patients with fatigue (any grade)."],
  "p82-ap-fatigue-3": ["adverse-event", "teae", "ap", "APOLLON recorded 2 of 55 patients with fatigue (grade 3)."],
  "p82-ap-fatigue-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with fatigue (grade 4)."],
  "p82-ap-dry-skin-all": ["adverse-event", "teae", "ap", "APOLLON recorded 27 of 55 patients with dry skin (any grade)."],
  "p82-ap-dry-skin-3": ["adverse-event", "teae", "ap", "APOLLON recorded 2 of 55 patients with dry skin (grade 3)."],
  "p82-ap-dry-skin-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with dry skin (grade 4)."],
  "p82-ap-nausea-all": ["adverse-event", "teae", "ap", "APOLLON recorded 23 of 55 patients with nausea (any grade)."],
  "p82-ap-nausea-3": ["adverse-event", "teae", "ap", "APOLLON recorded 1 of 55 patients with nausea (grade 3)."],
  "p82-ap-nausea-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with nausea (grade 4)."],
  "p82-ap-paronychia-all": ["adverse-event", "teae", "ap", "APOLLON recorded 23 of 55 patients with paronychia (any grade)."],
  "p82-ap-paronychia-3": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with paronychia (grade 3)."],
  "p82-ap-paronychia-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with paronychia (grade 4)."],
  "p82-ap-diarrhoea-all": ["adverse-event", "teae", "ap", "APOLLON recorded 17 of 55 patients with diarrhoea (any grade)."],
  "p82-ap-diarrhoea-3": ["adverse-event", "teae", "ap", "APOLLON recorded 1 of 55 patients with diarrhoea (grade 3)."],
  "p82-ap-diarrhoea-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with diarrhoea (grade 4)."],
  "p82-ap-palmar-plantar-erythrodysaesthesia-syndrome-all": ["adverse-event", "teae", "ap", "APOLLON recorded 14 of 55 patients with palmar-plantar erythrodysaesthesia syndrome (any grade)."],
  "p82-ap-palmar-plantar-erythrodysaesthesia-syndrome-3": ["adverse-event", "teae", "ap", "APOLLON recorded 1 of 55 patients with palmar-plantar erythrodysaesthesia syndrome (grade 3)."],
  "p82-ap-palmar-plantar-erythrodysaesthesia-syndrome-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with palmar-plantar erythrodysaesthesia syndrome (grade 4)."],
  "p82-ap-hypomagnesaemia-all": ["adverse-event", "teae", "ap", "APOLLON recorded 12 of 55 patients with hypomagnesaemia (any grade)."],
  "p82-ap-hypomagnesaemia-3": ["adverse-event", "teae", "ap", "APOLLON recorded 2 of 55 patients with hypomagnesaemia (grade 3)."],
  "p82-ap-hypomagnesaemia-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with hypomagnesaemia (grade 4)."],
  "p82-ap-dysgeusia-all": ["adverse-event", "teae", "ap", "APOLLON recorded 12 of 55 patients with dysgeusia (any grade)."],
  "p82-ap-dysgeusia-3": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with dysgeusia (grade 3)."],
  "p82-ap-dysgeusia-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with dysgeusia (grade 4)."],
  "p82-ap-peripheral-sensory-neuropathy-all": ["adverse-event", "teae", "ap", "APOLLON recorded 11 of 55 patients with peripheral sensory neuropathy (any grade)."],
  "p82-ap-peripheral-sensory-neuropathy-3": ["adverse-event", "teae", "ap", "APOLLON recorded 2 of 55 patients with peripheral sensory neuropathy (grade 3)."],
  "p82-ap-peripheral-sensory-neuropathy-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with peripheral sensory neuropathy (grade 4)."],
  "p82-ap-rash-all": ["adverse-event", "teae", "ap", "APOLLON recorded 11 of 55 patients with rash (any grade)."],
  "p82-ap-rash-3": ["adverse-event", "teae", "ap", "APOLLON recorded 1 of 55 patients with rash (grade 3)."],
  "p82-ap-rash-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with rash (grade 4)."],
  "p82-ap-malaise-all": ["adverse-event", "teae", "ap", "APOLLON recorded 10 of 55 patients with malaise (any grade)."],
  "p82-ap-malaise-3": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with malaise (grade 3)."],
  "p82-ap-malaise-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with malaise (grade 4)."],
  "p82-ap-vomiting-all": ["adverse-event", "teae", "ap", "APOLLON recorded 9 of 55 patients with vomiting (any grade)."],
  "p82-ap-vomiting-3": ["adverse-event", "teae", "ap", "APOLLON recorded 1 of 55 patients with vomiting (grade 3)."],
  "p82-ap-vomiting-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with vomiting (grade 4)."],
  "p82-ap-pyrexia-all": ["adverse-event", "teae", "ap", "APOLLON recorded 9 of 55 patients with pyrexia (any grade)."],
  "p82-ap-pyrexia-3": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with pyrexia (grade 3)."],
  "p82-ap-pyrexia-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with pyrexia (grade 4)."],
  "p82-ap-pruritus-all": ["adverse-event", "teae", "ap", "APOLLON recorded 9 of 55 patients with pruritus (any grade)."],
  "p82-ap-pruritus-3": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with pruritus (grade 3)."],
  "p82-ap-pruritus-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with pruritus (grade 4)."],
  "p82-ap-febrile-neutropenia-all": ["adverse-event", "teae", "ap", "APOLLON recorded 6 of 55 patients with febrile neutropenia (any grade)."],
  "p82-ap-febrile-neutropenia-3": ["adverse-event", "teae", "ap", "APOLLON recorded 6 of 55 patients with febrile neutropenia (grade 3)."],
  "p82-ap-febrile-neutropenia-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with febrile neutropenia (grade 4)."],
  "p82-ap-abdominal-pain-all": ["adverse-event", "teae", "ap", "APOLLON recorded 6 of 55 patients with abdominal pain (any grade)."],
  "p82-ap-abdominal-pain-3": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with abdominal pain (grade 3)."],
  "p82-ap-abdominal-pain-4": ["adverse-event", "teae", "ap", "APOLLON recorded 0 of 55 patients with abdominal pain (grade 4)."],
  "p82-ap-deviation": ["adverse-event", "dose", "ap", "One participant with grade 3 neutrophil decline received growth factor support and was excluded from dose-limiting toxicity assessment."],
  "p82-scot-low-capox": ["overall-survival", "stage", "low-capox", "In SCOT for low-risk stage III colon cancer treated with CAPOX, 3 months of adjuvant chemotherapy met the non-inferiority criterion for overall survival."],
  "p82-scot-low-folfox": ["overall-survival", "stage", "low-folfox", "For low-risk stage III colon cancer treated with FOLFOX, three months did not meet the noninferiority criterion for overall survival."],
  "p82-scot-high-capox": ["overall-survival", "stage", "high-capox", "For high-risk stage III colon cancer treated with CAPOX, three months did not meet the noninferiority criterion for overall survival."],
  "p82-scot-high-folfox": ["overall-survival", "stage", "high-folfox", "For high-risk stage III colon cancer treated with FOLFOX, three months did not meet the noninferiority criterion for overall survival."],
  "p82-scot-high-folfox-nnt": ["overall-survival", "nnt", "longFOLFOX", "The authors estimated that 50 people with high-risk stage III disease would need six months of FOLFOX instead of three to prevent one death."],
  "p82-idea-intensity-fluoro": ["treatment-received", "intensity", "idea", "The reported drop in median dose intensity for fluoropyrimidine was approximately 8%."],
  "p82-idea-intensity-folfox": ["treatment-received", "intensity", "ideaFOLFOX", "The reported drop in median dose intensity for oxaliplatin in FOLFOX was 15%."],
  "p82-idea-intensity-capox": ["treatment-received", "intensity", "ideaCAPOX", "The reported drop in median dose intensity for oxaliplatin in CAPOX was 25%."],
  "p82-idea-sensitivity": ["disease-free-survival", "idea", "idea", "Restricting the analysis to confirmed high-risk stage II disease gave a similar result according to the authors."],
};

type Result = Pick<Row, "groupBasis"> & {
  id: string; analysis?: string; subgroup?: { definition?: string; prespecified?: boolean }; timeOrigin?: string;
  confidenceInterval?: { lower: number; upper: number };
};
function wire(slice: SliceAddition, row: Result, apollon: boolean) {
  const result = row.id;
  const [endpoint, limit, design, statement] = readings[result];
  const [situation, contrast] = designs[design];
  const { intervention, comparator, regimen, assay } = contrast;
  const singleGroup = row.groupBasis === "single-group";
  const descriptive = row.groupBasis === "received-treatment" || endpoint === "treatment-received" || endpoint === "ctdna-detection";
  const prognosis = ["observed-outcome", "measured-characteristic"].includes(row.groupBasis);
  const safety = endpoint === "adverse-event" || (endpoint === "treatment-discontinuation" && limit !== "failure");
  const inference = singleGroup ? "single-arm" : prognosis ? "prognostic-association" : descriptive || safety ? "rate-description"
    : row.subgroup ? "randomized-subgroup" : "randomized-comparison";
  const id = "pool82-claim-" + result;
  const applicability: Record<string, string> = {};
  if (row.subgroup && !row.subgroup.prespecified) applicability.subgroup = limits[limit];
  if (row.analysis === "exploratory" || row.analysis === "post-hoc") applicability.analysis = limits[limit];
  if (row.groupBasis === "received-treatment") applicability.confounded = limits[limit];
  if (row.confidenceInterval && row.confidenceInterval.lower < 1 && row.confidenceInterval.upper > 1) {
    applicability.imprecise = "The confidence interval includes no difference between groups.";
  }
  // Retain the original binding for a previously named result.
  if (result.startsWith("p82-")) {
    slice.bindings.push({ result, population: situation, endpoint, ...contrast });
  }
  if (statement) {
    slice.claims.push({
      id, situation, intervention, comparator, regimen, assay, statement, outcome: { endpoint },
      kind: safety ? "safety" : prognosis ? "prognosis" : singleGroup || descriptive ? "rate" : "effect",
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
  }
  const target = { result };
  const basis = { result };
  slice.defeaters.push({ id: result + "-p82-limit", target, basis, kind: "undercutting", status: "residual", statement: limits[limit] });
  if (apollon || singleGroup) slice.defeaters.push({
    id: result + "-p82-no-control", target, basis, kind: "undercutting", status: "open",
    statement: apollon
      ? "APOLLON had no control arm. These observations cannot isolate the effect of adding panitumumab."
      : "This result describes one group without a concurrent comparison. It cannot establish a treatment effect.",
  });
}

for (const row of fullText["33439695"]) wire(adjuvant, row, false);
for (const row of fullText["41512219"]) wire(adjuvant, row, false);
for (const row of fullText["37200022"]) wire(metastatic, row, false);
for (const row of fullText["33928486"]) wire(metastatic, row, true);

// The measurements stay attached to their original supplementary table cells.
for (const [slug, , label, values] of strata) {
  for (const [, key, , endpoint] of measures) {
    const result = "p82-ap-" + slug + "-" + key;
    const outcome = key === "orr" ? "the objective response rate was " + values[2] + "%"
      : key === "pfs" ? "median progression-free survival was " + values[0] + " months"
      : "median overall survival was " + values[1] + " months";
    const statement = "Among APOLLON participants with " + label + ", " + outcome + ".";
    readings[result] = [endpoint, "baselineAp", slug === "right" ? "right" : slug === "left" ? "left" : "ap", statement];
    wire(metastatic, { id: result, groupBasis: "single-group", analysis: "exploratory", subgroup: {} }, true);
  }
}
readings["p82-ap-shrinkage-pfs"] = ["progression-free-survival", "ets", "ets",
  "The supplementary analysis reported median progression-free survival of 6.1 months with early shrinkage and 6.3 months without it."];
wire(metastatic, { id: "p82-ap-shrinkage-pfs", groupBasis: "observed-outcome", analysis: "post-hoc" }, true);

export function appendPool82(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = name === "colon-adjuvant" ? adjuvant : name === "metastatic-colorectal" ? metastatic : undefined;
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
