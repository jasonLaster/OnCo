import batch from "../paper-results-fulltext-pool226-gi-2026-12.json";
import { DEFAULT_RULES, definePool, type PoolDesign } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC5765991  493a2a05846b21fa4a441715b6fbcf9ef9acc625bb45648d3d7540f3d6ee99cd
// PMC4800978  f996222d240f753b71b27396b6935301e854b20ee847c66c168f19960babacc0

const crc = "metastatic-colorectal";
const gb = "incidental-gallbladder";
// The colorectal series included people under surveillance, with no line of therapy required.
// The gallbladder series included both planned and incidental diagnoses.
const mss: PoolDesign = {
  slice: crc, population: { cancer: "colorectal", clinicalStage: ["IV"], mismatchRepair: ["proficient"] },
  comparatorKind: "none",
};
const resected: PoolDesign = {
  slice: gb, population: { cancer: "gallbladder", gallbladderOperation: ["after-definitive-resection"] },
  comparatorKind: "none",
};
const t2: PoolDesign = { ...resected, population: { ...resected.population, gallbladderT: ["t2"] } };
const radical: PoolDesign = { ...t2, comparatorKind: "active", regimen: "radical-vs-nonradical-resection" };
const os = "overall-survival";

// Keep assay agreement, specimen counts, tumour features and residual disease at
// reoperation on the paper. These are neither response nor recurrence endpoints.
// Intrahepatic recurrence alone does not specify local versus distant relapse.
export const pool226 = definePool({
  pool: 226, prefix: "p226-", results: batch,
  additions: {
    [crc]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p226-msk", n: 1099, description: "People with colorectal adenocarcinoma sequenced at Memorial Sloan Kettering from April 2014 through September 2016. Most were referred for genotyping to guide consideration of anti-EGFR treatment." },
        { id: "p226-met", n: 979, containedIn: "p226-msk", description: "People with metastatic disease, including those under surveillance without active disease." },
        { id: "p226-mss-met", containedIn: "p226-met", description: "Microsatellite-stable metastatic disease by the study classification. Survival starts at the first radiographic evidence of metastasis. The paper gives no separate patient count for the survival comparison by side." },
        { id: "p226-mss-left", containedIn: "p226-mss-met", description: "Left-sided primaries from the distal transverse colon or splenic flexure through the rectum." },
        { id: "p226-specimens", n: 1134, description: "Colorectal specimens tested with MSK-IMPACT against matched blood. Panel versions covered 341, 410 or 468 genes. Some patients contributed multiple specimens." },
        { id: "p226-met-specimens", n: 1011, containedIn: "p226-specimens", description: "Primary and metastatic specimens from people with metastatic disease." },
        { id: "p226-msk-ihc", n: 806, containedIn: "p226-specimens", description: "Specimens with both MSIsensor and mismatch repair immunohistochemistry." },
      ],
    },
    [gb]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p226-gb", n: 437, description: "Four centres identified 622 patients who had surgery. They excluded 134 with insufficient data, 43 without potentially curative resection and 8 with other histologies. Pathologists reviewed specimens without knowing outcomes." },
        { id: "p226-t1", n: 46, containedIn: "p226-gb", description: "Resected T1 gallbladder cancer, including 33 hepatic-side tumours." },
        { id: "p226-t2", n: 252, containedIn: "p226-gb", description: "Resected T2 gallbladder adenocarcinoma. Any tumour in the wall attached to the liver counted as hepatic side. Peritoneal-side tumours involved only the free wall." },
        { id: "p226-t2-hepatic", n: 99, containedIn: "p226-t2", description: "Hepatic-side T2 tumours." },
        { id: "p226-t2-peritoneal", n: 153, containedIn: "p226-t2", description: "Peritoneal-side T2 tumours." },
        { id: "p226-t3", n: 131, containedIn: "p226-gb", description: "Resected T3 disease. Here hepatic side required direct invasion of the liver." },
        { id: "p226-t2-n0m0", containedIn: "p226-t2", description: "T2 tumours without nodal or distant spread." },
        { id: "p226-t2-path", containedIn: "p226-t2", description: "T2 cases with evaluable histopathology. Counts for each finding were not given in the results text." },
        { id: "p226-completion", n: 108, containedIn: "p226-t2", description: "Additional liver and lymph node resection after simple cholecystectomy, 39 hepatic-side and 69 peritoneal-side tumours." },
        { id: "p226-liver", n: 127, containedIn: "p226-t2", description: "Liver recurrence analysis after liver resection, 66 hepatic-side and 61 peritoneal-side tumours." },
        { id: "p226-nodes", n: 141, containedIn: "p226-t2", description: "Distant nodal recurrence analysis after regional lymphadenectomy, 74 hepatic-side and 67 peritoneal-side tumours." },
      ],
    },
  },
  designs: {
    side: { ...mss, regimen: "right-vs-left-primary" },
    apc: { ...mss, regimen: "apc-altered-vs-wild-type" },
    braf: { ...mss, regimen: "braf-altered-vs-wild-type" },
    kras: { ...mss, regimen: "kras-altered-vs-wild-type" },
    nras: { ...mss, regimen: "nras-altered-vs-wild-type" },
    resected,
    t1: { ...resected, population: { ...resected.population, gallbladderT: ["t1a", "t1b"] }, regimen: "hepatic-vs-peritoneal-side" },
    t2: { ...t2, regimen: "hepatic-vs-peritoneal-side" },
    t3: { ...resected, population: { ...resected.population, gallbladderT: ["t3"] }, regimen: "direct-liver-invasion-vs-none" },
    nodes: { ...t2, regimen: "regional-nodal-involvement-vs-none" },
    distant: { ...t2, regimen: "hepatic-vs-peritoneal-after-regional-lymphadenectomy" },
    radical,
    hepatic: { ...radical, regimen: "radical-vs-nonradical-hepatic-side" },
    peritoneal: { ...radical, regimen: "radical-vs-nonradical-peritoneal-side" },
  },
  limits: {
    side: "The authors give percentages at five years despite using the word median. The difference by side was no longer statistically significant after accounting for tumour alterations. The study did not test which treatment works better by side.",
    gene: "The researchers selected genes after examining survival in this same series and adjusted for primary site. The association cannot tell us whether a drug works better for people with the alteration.",
    series: "This retrospective series excluded people without a potentially curative operation or adequate records. Many patients were lost to follow-up.",
    wall: "Pathologists sometimes had to infer the side from slides. The comparison describes prognosis after surgery and cannot establish which operation to choose.",
    early: "Few early tumours were studied. A difference that did not reach statistical significance cannot establish equal survival.",
    deep: "For these deeper tumours the authors defined hepatic side by direct liver invasion. The comparison does not use the wall location alone.",
    nodal: "The model used imaging or pathology to classify lymph nodes. It cannot tell whether removing more nodes would improve survival.",
    recurrence: "Only patients assessed after regional lymph node removal contributed. These are proportions over follow-up, with no common time point specified.",
    surgery: "The operation was selected clinically. Differences in fitness, disease extent and era may influence survival. Separate comparisons within each side cannot establish that the effect of surgery differs by side.",
  },
  readings: [
    ["crc-side", "side", os, "side", "In the sequenced group with microsatellite-stable metastatic bowel cancer, estimated survival five years after scans first showed spread was 45% for right-sided primaries and 67% for left-sided primaries, including rectal tumours."],
    ["crc-apc", "apc", os, "gene", "In this metastatic bowel cancer series, an APC alteration was associated with a lower rate of death after spread than an unchanged APC gene (adjusted hazard ratio 0.57)."],
    ["crc-braf", "braf", os, "gene", "A BRAF alteration was associated with a higher rate of death after metastatic bowel cancer was detected than wild-type BRAF (adjusted hazard ratio 2.02)."],
    ["crc-kras", "kras", os, "gene", "A KRAS alteration was associated with a higher rate of death after metastatic bowel cancer was detected than wild-type KRAS (adjusted hazard ratio 1.40)."],
    ["crc-nras", "nras", os, "gene", "An NRAS alteration was associated with a higher rate of death after metastatic bowel cancer was detected than wild-type NRAS (adjusted hazard ratio 2.59)."],
    ["gb-os", "resected", os, "series", "Across all stages in this selected gallbladder cancer series, estimated survival five years after surgery was 48.9%."],
    ["t1-os", "t1", os, "early", "For T1 gallbladder cancer, five-year survival after surgery was 85% on the liver side and 90% on the free side. The survival curves did not differ significantly."],
    ["t2-os-3", "t2", os, "wall", "For T2 gallbladder cancer, three-year survival after surgery was 52.1% for tumours on the liver side and 73.7% for those on the free side."],
    ["t2-os-5", "t2", os, "wall", "For T2 gallbladder cancer, five-year survival after surgery was 42.6% for tumours on the liver side and 64.7% for those on the free side."],
    ["t2-hr-side", "t2", os, "wall", "Among people with resected T2 gallbladder cancer, tumours on the liver side were associated with a higher rate of death than those on the free side (adjusted hazard ratio 2.66, 95% confidence interval 1.67 to 4.24)."],
    ["t2-hr-nodes", "nodes", os, "nodal", "Regional lymph node involvement was associated with a higher rate of death after gallbladder surgery (adjusted hazard ratio 1.87, 95% confidence interval 1.06 to 3.29)."],
    ["t3-os", "t3", os, "deep", "For T3 gallbladder cancer, five-year survival after surgery was 29% with direct liver invasion and 25% without it. The survival curves did not differ significantly."],
    ["recur-nodes", "distant", "distant-metastasis", "recurrence", "After regional lymph node removal for T2 gallbladder cancer, distant lymph node recurrence was reported in 12 of 74 people with liver-side tumours and 2 of 67 with free-side tumours."],
    ["t2-hr-surgery", "radical", os, "surgery", "In this surgical series, people who had both liver and regional lymph node resection had a lower observed rate of death than those who did not have that combined operation (adjusted hazard ratio 0.49, 95% confidence interval 0.30 to 0.79)."],
    ["surgery-peritoneal", "peritoneal", os, "surgery", "With free-side gallbladder tumours, five-year survival was 75.5% after radical surgery and 49.8% after less extensive surgery."],
    ["surgery-hepatic", "hepatic", os, "surgery", "With liver-side gallbladder tumours, five-year survival was 48.2% after radical surgery and 28.9% after less extensive surgery. The difference was statistically uncertain."],
  ],
  rules: {
    kind: r => r.groupBasis === "single-group" ? "rate" : r.groupBasis === "received-treatment" ? "effect" : "prognosis",
    inference: r => r.groupBasis === "single-group" ? "observational-rate" : r.groupBasis === "received-treatment" ? "observational-comparison" : "prognostic-association",
    applicability(r, c) {
      const notes = DEFAULT_RULES.applicability(r, c);
      if (r.groupBasis === "received-treatment") notes.confounded = c.limit;
      return notes;
    },
  },
});
