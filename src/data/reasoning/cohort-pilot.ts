import type { Publication } from "../../lib/reasoning/cohort-depth";

// Coordinates are in the checked JATS document, not a private copy of a publication.
export const rxSource = { parser: "jats-1", sha256: "f8175b2c20cf6d574d5b3bc711d2e6401f6737c6acd601f74ba1de372e312cc8" };
const arms = ["Chemotherapy plus endocrine therapy", "Endocrine therapy alone"];
const timing = { at: "randomization", basis: "stated", evidence: "p16" } as const;
const idfs = {
  cohort: "p141-rx", arms, endpoint: "Invasive disease-free survival", scale: "hazard-ratio", model: "Cox",
  selection: "randomized", analysisSet: "intention-to-treat", origin: "randomization", cut: "Third interim analysis",
  denominatorReason: "34 consent withdrawals after assignment excluded from survival analyses (p19).",
} as const;
const test = {
  kind: "test", model: "Cox", scale: "hazard-ratio", contrast: arms.join(" versus "), appliesTo: [] as string[],
} as const;
const rx: Publication = {
  pmid: "34914339", scope: "IDFS menopause hazard ratios, primary and stratification interactions, and the age interaction within premenopausal participants. Partial inventory.",
  inspected: ["p16", "p18", "p19", "p21", "p22", "p24", "p25", "p26", "p27", "p28", "t1.r1", "t1.r10", "t1.r11", "t1.r12"],
  analyses: [
    { ...idfs, id: "idfs", adjustment: { status: "adjusted", covariates: ["Continuous recurrence score"] } },
    { ...idfs, id: "score-continuous", adjustment: { status: "adjusted", covariates: ["Menopausal status", "Continuous recurrence score", "Treatment"] } },
    { ...idfs, id: "score-categories" },
    { ...idfs, id: "pre-age", cohort: "p141-rx-pre", denominatorReason: "Restricted to premenopausal participants (p27)." },
  ],
  baselines: arms.map((arm, i) => ({
    cohort: "p141-rx-baseline", arm, variable: "Menopausal status", unit: "participants", timing,
    eligible: [2511, 2507][i], measured: [2511, 2507][i], missing: 0, partition: "exclusive-complete",
    regions: ["t1.r1", "t1.r10", "t1.r11", "t1.r12"],
    levels: [
      { id: "pre", n: [834, 831][i], percent: [33.2, 33.1][i], decimals: 1 },
      { id: "post", n: [1677, 1676][i], percent: [66.8, 66.9][i], decimals: 1 },
    ],
  })),
  families: [
    { id: "menopause", analysis: "idfs", modifier: "Menopausal status at randomisation", timing, prespecified: true,
      structure: "exclusive", unclassified: 0, levels: [
        { id: "pre", definition: "Premenopausal", cohort: "p141-rx-pre" },
        { id: "post", definition: "Postmenopausal", cohort: "p141-rx-post" },
      ] },
    { id: "score", analysis: "score-continuous", modifier: "Continuous recurrence score", timing, prespecified: true,
      structure: "continuous", unclassified: null, levels: [] },
    { id: "category", analysis: "score-categories", modifier: "Recurrence score categories", timing, prespecified: true,
      structure: "exclusive", unclassified: null, levels: [{ id: "low", definition: "0–13" }, { id: "high", definition: "14–25" }] },
    { id: "surgery", analysis: "idfs", modifier: "Axillary surgery", timing, prespecified: true, structure: "exclusive", unclassified: null,
      levels: [{ id: "sentinel", definition: "Sentinel node biopsy" }, { id: "dissection", definition: "Axillary dissection" }] },
    { id: "age", analysis: "pre-age", modifier: "Age", timing: { at: "baseline-clinical", basis: "inferred", evidence: "p27" },
      prespecified: null, structure: "exclusive", unclassified: null, levels: [{ id: "under50", definition: "<50" }, { id: "older", definition: "≥50" }] },
  ],
  rows: [
    { id: "pre-hr", analysis: "idfs", kind: "estimate", levels: ["pre"], result: "p141-rx-pre-idfs", status: "verified", regions: ["p26","p28"], denominatorRegion: "p28",
      denominators: arms.map((arm,i) => ({ arm, n: [829,826][i] })) },
    { id: "post-hr", analysis: "idfs", kind: "estimate", levels: ["post"], result: "p141-rx-post-idfs", status: "verified", regions: ["p25"], denominatorRegion: "p25",
      denominators: arms.map((arm,i) => ({ arm, n: [1658,1671][i] })) },
    { ...test, id: "menopause-test", analysis: "idfs", family: "menopause", levels: ["pre","post"], regions: ["p24"],
      appliesTo: ["pre-hr","post-hr"], status: "verified", result: "p141-rx-menopause" },
    { ...test, id: "continuous-test", analysis: "score-continuous", family: "score", levels: [], regions: ["p22"], status: "verified", result: "p141-rx-score" },
    { ...test, id: "category-test", analysis: "score-categories", family: "category", levels: ["low","high"], regions: ["p24"], status: "verified", result: "p141-rx-category-test" },
    { ...test, id: "surgery-test", analysis: "idfs", family: "surgery", levels: ["sentinel","dissection"], regions: ["p24"], status: "verified", result: "p141-rx-surgery-test" },
    { ...test, id: "age-test", analysis: "pre-age", family: "age", levels: ["under50","older"], regions: ["p27"], status: "verified", result: "p141-rx-age-test", appliesTo: ["under50-hr","older-hr"] },
    { id: "under50-hr", kind: "estimate", analysis: "pre-age", levels: ["under50"], status: "verified", result: "p141-rx-under50-hr", regions: ["p27"] },
    { id: "older-hr", kind: "estimate", analysis: "pre-age", levels: ["older"], status: "pending", regions: ["p27"],
      note: "Point estimate only. No interval or within-stratum test. The interaction p-value belongs to the family." },
  ],
};

const rcb: Publication = {
  pmid: "38369015", scope: "Four reported event-free survival hazard ratios by residual cancer burden. No interaction verified in this inventory.",
  inspected: ["abstract-results", "full-text-results"],
  analyses: [{ id: "efs", cohort: "keynote-522-rcb-assessed", endpoint: "Event-free survival", selection: "randomized",
    scale: "hazard-ratio", analysisSet: "intention-to-treat", origin: "randomization", model: "unknown", arms: ["Pembrolizumab plus chemotherapy", "Placebo plus chemotherapy"],
    denominatorReason: "Only participants with residual cancer burden assessed at surgery." }],
  baselines: [],
  families: [{ id: "rcb", modifier: "Residual cancer burden", analysis: "efs", structure: "exclusive", unclassified: null,
    timing: { at: "surgery", basis: "stated", evidence: "abstract-results" }, prespecified: false,
    levels: [0,1,2,3].map(i => ({ id: "rcb" + i, definition: "RCB-" + i, cohort: "keynote-522-rcb-" + i })) }],
  rows: [0,1,2,3].map(i => ({ id: "hr-" + i, kind: "estimate", analysis: "efs", levels: ["rcb" + i],
    result: "keynote-522-efs-hr-rcb" + i, status: "verified", regions: [i % 2 ? "abstract-results" : "full-text-results"] })),
};

// These scoped migrations point to the exact reviewed span on each existing result.
// They are regression cases, never a gold denominator for an entire publication.
type Analysis = Publication["analyses"][number];
type Family = Publication["families"][number];
const unknown = { at: "unknown", basis: "unknown", evidence: "Not established by the selected span" } as const;
function family(id: string, analysis: string, modifier: string, levels: [string, string][], prespecified: boolean | null = null): Family {
  return { id, analysis, modifier, structure: "exclusive", timing: unknown, prespecified, unclassified: null,
    levels: levels.map(([id, definition]) => ({ id, definition })) };
}
function estimate(analysis: string, result: string, levels: string[], denominator = false): Publication["rows"][number] {
  return { id: result, analysis, result, kind: "estimate", levels, status: "verified", regions: [result],
    jointRegion: levels.length > 1 ? result : undefined, denominatorRegion: denominator ? result : undefined };
}
function migrated(pmid: string, scope: string, analyses: Analysis[], families: Family[], rows: Publication["rows"]): Publication {
  return { pmid, scope, analyses, families, rows, baselines: [], inspected: rows.flatMap(r => r.regions) };
}
function interaction(a: Analysis, f: Family, result: string, appliesTo: string[]): Publication["rows"][number] {
  return { id: result, analysis: a.id, family: f.id, result, kind: "test", status: "verified", regions: [result],
    levels: f.levels.map(l => l.id), model: a.model, scale: a.scale, contrast: a.arms.join(" versus "), appliesTo };
}

const idea = migrated("29590544", "Six 2018 duration comparisons, including two directly reported CAPOX risk strata.",
  [{ id: "duration", cohort: "idea-stage3-mitt", endpoint: "Disease-free survival", origin: "randomization",
    arms: ["3 months of adjuvant chemotherapy", "6 months of adjuvant chemotherapy"], scale: "hazard-ratio",
    selection: "randomized", model: "unknown", cut: "2018" }],
  [family("regimen", "duration", "Regimen chosen before randomization", [["capox","CAPOX"],["folfox","FOLFOX"]], true),
    family("risk", "duration", "Risk", [["low-risk","T1–3 and N1"],["high-risk","T4 or N2"]])],
  [["capox"],["folfox"],["low-risk"],["high-risk"],["low-risk","capox"],["high-risk","capox"]]
    .map(ls => estimate("duration", "idea-dfs-hr-" + ls.join("-") + "-2018", ls)));

// Require both the risk and regimen labels in each directly reported joint span.
for (const f of idea.families) for (const l of f.levels) l.sourceLabel = f.id === "regimen" ? l.definition : l.id;

const ma = migrated("40250161", "Observed clinical stage and HER2 strata. Separate comparisons only.",
  [{ id: "dfs", cohort: "ma-henan-tnbc-non-pcr", endpoint: "Disease-free survival", origin: "surgery",
    selection: "other", arms: ["Adjuvant capecitabine", "No capecitabine"], scale: "comparison-test", model: "unknown" }],
  [{ ...family("stage", "dfs", "Clinical stage", [["stage-ii","II"],["stage-iii","III"]], false),
    timing: { at: "baseline-clinical", basis: "stated", evidence: "ma-henan-dfs-capecitabine-stage-iii" } },
    family("her2", "dfs", "HER2", [["her2-zero","IHC 0"],["her2-low","IHC 1+ or 2+/FISH-negative"]], false)],
  ["stage-ii","stage-iii","her2-zero","her2-low"].map(id => estimate("dfs", "ma-henan-dfs-capecitabine-" + id, [id])));

const cps = migrated("35857659", "Progression-free survival medians in overlapping PD-L1 populations.",
  [{ id: "pfs", cohort: "mtnbc-keynote-355", endpoint: "Progression-free survival", origin: "not-stated",
    arms: ["Pembrolizumab plus chemotherapy", "Placebo plus chemotherapy"], selection: "randomized", scale: "median-time-to-event", model: "unknown" }],
  [{ ...family("cps", "pfs", "PD-L1 combined positive score", [["cps1","≥1"],["cps10","≥10"]], true), structure: "nested" }],
  ["cps1","cps10"].map(id => estimate("pfs", "mtnbc-keynote-355-pfs-median-" + id + "-2022", [id])));

const response: Analysis = { id: "orr", cohort: "p141-tn-tested", endpoint: "Objective response", selection: "randomized",
  arms: ["Carboplatin", "Docetaxel"], scale: "observed-proportion", model: "reported response interaction", analysisSet: "intention-to-treat" };
const brca = family("brca", "orr", "Germline BRCA1 or BRCA2 mutation status", [["carrier","Carrier"],["wt","Noncarrier"]], true);
const tnt = migrated("29713086", "Germline BRCA objective response comparison only.", [response], [brca], [
  estimate("orr", "p141-tn-brca", ["carrier"], true), estimate("orr", "p141-tn-noncarrier", ["wt"], true),
  interaction(response, brca, "p141-tn-brca-interaction", ["p141-tn-brca","p141-tn-noncarrier"]),
]);

function geicam(pam: boolean) {
  const assay = pam ? "pam50" : "ihc";
  const a: Analysis = { id: assay, cohort: pam ? "geicam-ciboma-pam50-evaluable" : "geicam-ciboma-itt",
    endpoint: pam ? "Distant recurrence-free survival" : "Disease-free survival", selection: "randomized",
    arms: ["Capecitabine", "Observation"], scale: "hazard-ratio", model: "reported survival interaction",
    origin: "randomization", analysisSet: pam ? undefined : "intention-to-treat" };
  const f = family(assay, a.id, pam ? "PAM50 basal-like versus non-basal subtype" :
    "Immunohistochemical basal (CK5/6 or EGFR positive) versus non-basal phenotype", [["basal","Basal"],["nonbasal","Non-basal"]], true);
  for (const l of f.levels) l.cohort = "geicam-ciboma-" + assay + "-" + l.id;
  const prefix = pam ? "geicam-ciboma-pam50-drfs-" : "geicam-ciboma-dfs-";
  const rows = f.levels.map(l => estimate(a.id, prefix + "hr-" + l.id, [l.id]));
  return migrated(pam ? "36346687" : "31804894", "Basal phenotype by " + assay + " for " + a.endpoint, [a], [f],
    [...rows, interaction(a, f, prefix + (pam ? "interaction" : "interaction-basal-status"), rows.map(r => r.id))]);
}

const en = migrated("39908431", "Single-arm response by tumor site and assessor. No treatment contrast.", [], [], []);
en.paperCohorts = [];
for (const site of ["nsclc", "pancreas"]) for (const assessor of ["inv", "bicr"]) {
  const id = site + "-" + assessor, cohort = "p217-enrgy-" + id;
  const by = assessor === "inv" ? "investigator assessment" : "blinded independent central review";
  en.paperCohorts.push({ id: cohort, description: site + " evaluated by " + by });
  en.analyses.push({ id, cohort, endpoint: "Confirmed objective response by " + by, assessor: by, arms: ["Zenocutuzumab"],
    selection: "other", scale: "reported-percentage", model: "descriptive" });
  en.families.push({ ...family(id, id, "Tumor site", [[id, site]], true), structure: "overlapping" });
  const result = "p217-" + id + "-orr";
  en.rows.push(estimate(id, result, [id], true));
  en.inspected.push(result);
}

export const pilotPublications = [rx, rcb, idea, ma, cps, tnt, geicam(false), geicam(true), en];
