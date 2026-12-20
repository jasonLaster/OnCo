import type { ClaimInput, Endpoint, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool569-trials-2026-12-19.json";
import { recurrent } from "./gynae-endometrial-cervical/situations";
import {
  definePool,
  descriptiveAnalysis,
  intervalSpansOne,
  type PoolDesign,
  type PoolReading,
  type PoolRow,
  type SliceAdditions,
} from "./ingestion-pool";

// Wave 90 Pool 569 (full-text):
// - PMID 36823150 (PMC9950485, NCT01407822): EMERGING-CTONG 1103 final OS analysis (phase II RCT, stage IIIA-N2 EGFR-mutant NSCLC)
// - PMID 36826820 (PMC9958529, NCT01134523): Yuan et al. EP vs EC-P noninferiority phase 3 RCT in operable HR+/ERBB2- node+ breast cancer
// - PMID 36898292 (PMC10286827, NCT00803062): NRG/GOG-240 final OS analysis of topotecan-paclitaxel vs cisplatin-paclitaxel (supersedes p132-gog-chemo-os/pfs)
// - PMID 36972491 (PMC10414744, NCT01324596): REMoDL-B 5-year follow-up of RB-CHOP vs R-CHOP in DLBCL by molecular subgroup

const additions = {
  "nsclc-stage3": {
    cohorts: [
      { id: "p569-ctong1103-itt", trial: "emerging-ctong-1103", n: 72, description: "EMERGING-CTONG 1103 (NCT01407822) intention-to-treat population with stage IIIA-N2 EGFR-mutant NSCLC (erlotinib 37, GC 35)" },
      { id: "p569-ctong1103-safety", trial: "emerging-ctong-1103", n: 71, containedIn: ["p569-ctong1103-itt"], description: "EMERGING-CTONG 1103 safety population receiving at least one dose of study treatment (erlotinib 37, GC 34)" },
      { id: "p569-ctong1103-relapsed", trial: "emerging-ctong-1103", n: 65, containedIn: ["p569-ctong1103-itt"], description: "EMERGING-CTONG 1103 participants who experienced disease relapse or death (erlotinib 32, GC 33)" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "hr-positive-cdk46": {
    cohorts: [
      { id: "p569-yuan-itt", trial: "yuan-ep-vs-ecp-breast", n: 813, description: "Yuan et al. (NCT01134523) intention-to-treat and safety population with operable HR-positive, ERBB2-negative, node-positive breast cancer (EP 407, EC-P 406)" },
      { id: "p569-yuan-luminal-a", trial: "yuan-ep-vs-ecp-breast", n: 267, containedIn: ["p569-yuan-itt"], description: "Yuan et al. subgroup with luminal A breast cancer" },
      { id: "p569-yuan-luminal-b", trial: "yuan-ep-vs-ecp-breast", n: 546, containedIn: ["p569-yuan-itt"], description: "Yuan et al. subgroup with luminal B breast cancer" },
      { id: "p569-yuan-premenopausal-cia", trial: "yuan-ep-vs-ecp-breast", n: 249, containedIn: ["p569-yuan-itt"], description: "Yuan et al. premenopausal patients evaluable for chemotherapy-induced amenorrhea (EP 135, EC-P 114)" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "gynae-endometrial-cervical": {
    cohorts: [],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "dlbcl-treatment": {
    cohorts: [
      { id: "p569-remodlb-gep", trial: "remodl-b", n: 801, description: "REMoDL-B (NCT01324596) participants retrospectively classified by GEP as ABC, GCB, or MHG (R-CHOP 407, RB-CHOP 394; includes 8 nonrandomised patients)" },
      { id: "p569-remodlb-abc", trial: "remodl-b", n: 249, containedIn: ["p569-remodlb-gep"], description: "REMoDL-B participants with activated B-cell (ABC) DLBCL" },
      { id: "p569-remodlb-mhg", trial: "remodl-b", n: 83, containedIn: ["p569-remodlb-gep"], description: "REMoDL-B participants with molecular high-grade (MHG) DLBCL" },
      { id: "p569-remodlb-safety", trial: "remodl-b", n: 1041, description: "REMoDL-B safety analysis population" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const ctongPop = {
  cancer: "nsclc",
  clinicalStage: ["III"],
  phase: ["neoadjuvant"],
  driverAlteration: ["egfr-sensitizing"],
  resectability: ["resectable"],
} as const satisfies Situation;

const yuanPop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  phase: ["adjuvant-after-primary-surgery"],
  axillaryNodes: ["1-3", "4-or-more"],
} as const satisfies Situation;

const dlbclFirst = {
  cancer: "dlbcl",
  dlbclLine: ["first-line"],
} as const satisfies Situation;

const dlbclAbc = {
  cancer: "dlbcl",
  dlbclLine: ["first-line"],
  dlbclCellOfOrigin: ["abc"],
} as const satisfies Situation;

const designs = {
  ctong: {
    slice: "nsclc-stage3",
    population: ctongPop,
    intervention: ["erlotinib"],
    comparator: ["gemcitabine", "cisplatin"],
    comparatorKind: "active",
    regimen: "Neoadjuvant and adjuvant erlotinib versus gemcitabine plus cisplatin",
  },
  yuan: {
    slice: "hr-positive-cdk46",
    population: yuanPop,
    intervention: ["epirubicin", "paclitaxel"],
    comparator: ["epirubicin", "cyclophosphamide", "paclitaxel"],
    comparatorKind: "active",
    regimen: "Adjuvant epirubicin plus paclitaxel (EP) versus epirubicin and cyclophosphamide followed by paclitaxel (EC-P)",
  },
  yuanPremeno: {
    slice: "hr-positive-cdk46",
    population: { ...yuanPop, menopausalStatus: ["premenopausal"] },
    intervention: ["epirubicin", "paclitaxel"],
    comparator: ["epirubicin", "cyclophosphamide", "paclitaxel"],
    comparatorKind: "active",
    regimen: "Adjuvant EP versus EC-P in premenopausal patients",
  },
  yuanPostmeno: {
    slice: "hr-positive-cdk46",
    population: { ...yuanPop, menopausalStatus: ["postmenopausal"] },
    intervention: ["epirubicin", "paclitaxel"],
    comparator: ["epirubicin", "cyclophosphamide", "paclitaxel"],
    comparatorKind: "active",
    regimen: "Adjuvant EP versus EC-P in postmenopausal patients",
  },
  yuanStage2: {
    slice: "hr-positive-cdk46",
    population: { ...yuanPop, clinicalStage: ["II"] },
    intervention: ["epirubicin", "paclitaxel"],
    comparator: ["epirubicin", "cyclophosphamide", "paclitaxel"],
    comparatorKind: "active",
    regimen: "Adjuvant EP versus EC-P in TNM stage II breast cancer",
  },
  yuanStage3: {
    slice: "hr-positive-cdk46",
    population: { ...yuanPop, clinicalStage: ["III"] },
    intervention: ["epirubicin", "paclitaxel"],
    comparator: ["epirubicin", "cyclophosphamide", "paclitaxel"],
    comparatorKind: "active",
    regimen: "Adjuvant EP versus EC-P in TNM stage III breast cancer",
  },
  gogChemo: {
    slice: "gynae-endometrial-cervical",
    population: recurrent,
    intervention: ["topotecan", "paclitaxel"],
    comparator: ["cisplatin", "paclitaxel"],
    comparatorKind: "active",
    regimen: "Topotecan plus paclitaxel versus cisplatin plus paclitaxel, pooled across bevacizumab assignment",
  },
  gogChemoBev: {
    slice: "gynae-endometrial-cervical",
    population: recurrent,
    intervention: ["topotecan", "paclitaxel", "bevacizumab"],
    comparator: ["cisplatin", "paclitaxel", "bevacizumab"],
    comparatorKind: "active",
    regimen: "Topotecan plus paclitaxel plus bevacizumab versus cisplatin plus paclitaxel plus bevacizumab",
  },
  remodlbAll: {
    slice: "dlbcl-treatment",
    population: dlbclFirst,
    intervention: ["bortezomib", "rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
    comparator: ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
    comparatorKind: "active",
    regimen: "R-CHOP plus bortezomib (RB-CHOP) versus R-CHOP after one cycle of R-CHOP",
  },
  remodlbAbc: {
    slice: "dlbcl-treatment",
    population: dlbclAbc,
    intervention: ["bortezomib", "rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
    comparator: ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
    comparatorKind: "active",
    regimen: "RB-CHOP versus R-CHOP in activated B-cell (ABC) DLBCL",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  ctongOs: "The trial missed its primary objective response endpoint. Open-label phase II trial in China with a small sample size not powered for overall survival; not all patients had pathologically confirmed N2 disease, and higher subsequent EGFR-TKI crossover in the chemotherapy arm may confound survival. The confidence interval crosses no effect.",
  ctongPfs: "The trial missed its primary objective response endpoint. Open-label phase II trial in China with a small sample size; progression-free survival was measured from surgery rather than randomisation, and not all patients had pathologically confirmed N2 disease.",
  ctongPost: "The trial missed its primary objective response endpoint. This post hoc comparison depends on events after randomisation. It cannot establish a treatment effect.",
  ctongSafe: "The trial missed its primary objective response endpoint. Open-label phase II safety population during postoperative therapy only; one randomised chemotherapy patient refused treatment and was excluded.",
  yuanPrimary: "Open-label single-centre trial in China comparing EP against every-3-week EC-P rather than dose-dense EC-P; genomic assays and BRCA status were not assessed.",
  yuanSec: "Secondary endpoint in an open-label single-centre trial in China against every-3-week EC-P; the confidence interval crosses no effect and does not establish equivalence.",
  yuanSub: "Exploratory subgroup analysis in an open-label single-centre trial, underpowered and not adjusted for multiple testing; no formal interaction test is reported.",
  yuanRtSub: "Exploratory subgroup defined by receipt of adjuvant radiotherapy after randomisation; this is a post-randomisation observational grouping without multiple-testing adjustment.",
  yuanSafe: "Open-label single-centre safety analysis during study chemotherapy; chemical menopause was assessed only in an exploratory subset of premenopausal patients.",
  gogPrimary: "Open-label 2x2 factorial trial conducted before first-line immunotherapy; primary overall survival P value is one-sided, and the confidence interval crosses no effect.",
  gogSec: "Secondary or subgroup analysis from NRG/GOG-240, whose chemotherapy backbone comparison missed its primary overall survival endpoint; conducted before first-line immunotherapy.",
  gogExp: "Exploratory analysis from NRG/GOG-240, whose chemotherapy backbone comparison missed its primary overall survival endpoint; not controlled for multiple testing.",
  gogPps: "Exploratory post-progression analysis conditioned on progression after randomisation in NRG/GOG-240, whose chemotherapy backbone comparison missed its primary overall survival endpoint.",
  gogSafe: "The chemotherapy comparison missed its primary overall survival endpoint. Open-label safety analysis in NRG/GOG-240; text reports no toxic deaths attributed to either chemotherapy backbone whereas the adverse-events table lists one grade 5 gastrointestinal event per backbone.",
  remodlbPrimary: "Open-label phase III update restricted to patients retrospectively classified by gene expression profile (including eight nonrandomised patients); 95% confidence interval is not printed in the main text or abstract, time origin is not stated, and the overall comparison crossed no effect.",
  remodlbSub: "REMoDL-B missed its overall primary progression-free survival endpoint. Molecular subgroups were defined by a retrospective gene expression classifier with no adjustment for multiple testing, and time origin is not stated.",
  remodlbMhg: "REMoDL-B missed its overall primary progression-free survival endpoint. The molecular high-grade subgroup was small, defined retrospectively with no multiple-testing adjustment, and time origin is not stated.",
  remodlbSafe: "The trial missed its primary progression-free survival endpoint. Open-label safety analysis in REMoDL-B; per-arm safety denominators are not printed in the main text for neuropathy, serious adverse events, or second cancers.",
} as const;

type DesignKey = keyof typeof designs;
type LimitKey = keyof typeof limits;

const os: Endpoint = "overall-survival";
const pfs: Endpoint = "progression-free-survival";
const dfs: Endpoint = "disease-free-survival";
const ddfs: Endpoint = "distant-disease-free-survival";
const ae: Endpoint = "adverse-event";
const qol: Endpoint = "quality-of-life";
const txRec: Endpoint = "treatment-received";

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // 36823150: EMERGING-CTONG 1103
  ["ctong1103-os-hr", "ctong", os, "ctongOs",
    "In EMERGING-CTONG1103, final overall survival in stage IIIA-N2 EGFR-mutant NSCLC showed no clear difference between perioperative erlotinib and gemcitabine plus cisplatin (hazard ratio 0.83, 95% CI 0.47 to 1.47, P = 0.513; 47 deaths among 72 patients)."],
  ["ctong1103-os-median", "ctong", os, "ctongOs",
    "In EMERGING-CTONG1103, final median overall survival was 42.2 months (95% CI 29.8 to 54.6) with erlotinib versus 36.9 months (95% CI 25.6 to 48.1) with gemcitabine plus cisplatin (47 deaths among 72 patients)."],
  ["ctong1103-os-3y", "ctong", os, "ctongOs",
    "In EMERGING-CTONG1103, 3-year overall survival was 58.6% (95% CI 42.5% to 74.7%) with erlotinib versus 55.9% (95% CI 39.2% to 72.6%) with gemcitabine plus cisplatin (P = 0.819)."],
  ["ctong1103-os-5y", "ctong", os, "ctongOs",
    "In EMERGING-CTONG1103, 5-year overall survival was 40.8% (95% CI 24.3% to 57.3%) with erlotinib versus 27.6% (95% CI 12.1% to 43.1%) with gemcitabine plus cisplatin (P = 0.252)."],
  ["ctong1103-os-subgroups", "ctong", os, "ctongOs",
    "In EMERGING-CTONG1103, the authors reported no meaningful interaction or subgroup differences in overall survival by age, sex, N2 station status, or EGFR mutation subtype."],
  ["ctong1103-pfs-hr", "ctong", pfs, "ctongPfs",
    "In EMERGING-CTONG1103, updated progression-free survival from surgery favoured perioperative erlotinib over gemcitabine plus cisplatin (hazard ratio 0.36, 95% CI 0.21 to 0.61, P < 0.001; 65 events among 72 patients)."],
  ["ctong1103-pfs-median", "ctong", pfs, "ctongPfs",
    "In EMERGING-CTONG1103, updated median progression-free survival from surgery was 21.5 months (95% CI 16.6 to 26.4) with erlotinib versus 11.4 months (95% CI 7.1 to 15.7) with gemcitabine plus cisplatin."],
  ["ctong1103-pps-hr", "ctong", os, "ctongPost",
    "In a post hoc analysis of EMERGING-CTONG1103, post-progression survival hazard ratio for erlotinib versus gemcitabine plus cisplatin was 1.07 (95% CI 0.60 to 1.91, P = 0.806)."],
  ["ctong1103-subsequent-any", "ctong", txRec, "ctongPost",
    "Among EMERGING-CTONG1103 patients with relapse or death, subsequent treatment after relapse was given to 23 of 32 patients (71.9%) in the erlotinib arm and 27 of 33 (81.8%) in the gemcitabine plus cisplatin arm."],
  ["ctong1103-subsequent-tki", "ctong", txRec, "ctongPost",
    "Among EMERGING-CTONG1103 patients with relapse or death, subsequent targeted therapy after relapse was given to 15 of 32 patients (46.9%) in the erlotinib arm and 23 of 33 (69.7%) in the gemcitabine plus cisplatin arm."],
  ["ctong1103-ae-any", "ctong", ae, "ctongSafe",
    "In EMERGING-CTONG1103, any-grade adverse events during postoperative therapy occurred in 26 of 37 patients (70.3%) receiving erlotinib and 20 of 34 (58.8%) receiving gemcitabine plus cisplatin."],
  ["ctong1103-ae-g34", "ctong", ae, "ctongSafe",
    "In EMERGING-CTONG1103, grade 3 or 4 adverse events during postoperative therapy occurred in 5 of 37 patients (13.5%) receiving erlotinib and 10 of 34 (29.4%) receiving gemcitabine plus cisplatin."],

  // 36826820: Yuan et al. (NCT01134523) EP vs EC-P
  ["yuan-dfs-hr", "yuan", dfs, "yuanPrimary",
    "In Yuan and colleagues' phase 3 trial in operable HR-positive, ERBB2-negative, node-positive breast cancer, adjuvant epirubicin plus paclitaxel met noninferiority to EC followed by paclitaxel for disease-free survival (hazard ratio 0.82, 95% CI 0.62 to 1.10; one-sided noninferiority P = 0.001 against margin 1.30; 189 events among 813 patients)."],
  ["yuan-dfs-5y", "yuan", dfs, "yuanPrimary",
    "In Yuan and colleagues' phase 3 trial, 5-year disease-free survival was 86.0% with epirubicin plus paclitaxel (407 patients) versus 80.6% with EC followed by paclitaxel (406 patients)."],
  ["yuan-os-hr", "yuan", os, "yuanSec",
    "In Yuan and colleagues' phase 3 trial, overall survival showed no clear difference between adjuvant epirubicin plus paclitaxel and EC followed by paclitaxel (hazard ratio 0.95, 95% CI 0.61 to 1.49; 77 deaths among 813 patients)."],
  ["yuan-os-5y", "yuan", os, "yuanSec",
    "In Yuan and colleagues' phase 3 trial, 5-year overall survival was 94.7% with epirubicin plus paclitaxel (407 patients) versus 95.0% with EC followed by paclitaxel (406 patients)."],
  ["yuan-ddfs-hr", "yuan", ddfs, "yuanSec",
    "In Yuan and colleagues' phase 3 trial, distant disease-free survival showed no clear difference between epirubicin plus paclitaxel and EC followed by paclitaxel (hazard ratio 0.77, 95% CI 0.57 to 1.05; 161 events among 813 patients)."],
  ["yuan-ddfs-5y", "yuan", ddfs, "yuanSec",
    "In Yuan and colleagues' phase 3 trial, 5-year distant disease-free survival was 88.4% with epirubicin plus paclitaxel (407 patients) versus 84.5% with EC followed by paclitaxel (406 patients)."],
  ["yuan-dfss-hr", "yuan", dfs, "yuanSec",
    "In Yuan and colleagues' phase 3 trial, disease-free survival including second nonbreast invasive cancer showed no clear difference between epirubicin plus paclitaxel and EC followed by paclitaxel (hazard ratio 0.87, 95% CI 0.66 to 1.14; 217 events among 813 patients)."],
  ["yuan-dfs-luminal-a", "yuan", dfs, "yuanSub",
    "In Yuan and colleagues' exploratory luminal A subgroup (267 patients), the disease-free survival hazard ratio for epirubicin plus paclitaxel versus EC followed by paclitaxel was 0.84 (95% CI 0.45 to 1.57)."],
  ["yuan-dfs-luminal-b", "yuan", dfs, "yuanSub",
    "In Yuan and colleagues' exploratory luminal B subgroup, the disease-free survival hazard ratio for epirubicin plus paclitaxel versus EC followed by paclitaxel was 0.70 (95% CI 0.49 to 1.00)."],
  ["yuan-os-luminal-a", "yuan", os, "yuanSub",
    "In Yuan and colleagues' exploratory luminal A subgroup (267 patients), the overall survival hazard ratio for epirubicin plus paclitaxel versus EC followed by paclitaxel was 0.76 (95% CI 0.28 to 2.03)."],
  ["yuan-os-luminal-b", "yuan", os, "yuanSub",
    "In Yuan and colleagues' exploratory luminal B subgroup, the overall survival hazard ratio for epirubicin plus paclitaxel versus EC followed by paclitaxel was 0.85 (95% CI 0.49 to 1.49)."],
  ["yuan-dfs-premeno", "yuanPremeno", dfs, "yuanSub",
    "In Yuan and colleagues' exploratory premenopausal subgroup, the disease-free survival hazard ratio for epirubicin plus paclitaxel versus EC followed by paclitaxel was 1.05 (95% CI 0.72 to 1.54, P = 0.775)."],
  ["yuan-dfs-postmeno", "yuanPostmeno", dfs, "yuanSub",
    "In Yuan and colleagues' exploratory postmenopausal subgroup, the disease-free survival hazard ratio for epirubicin plus paclitaxel versus EC followed by paclitaxel was 0.59 (95% CI 0.38 to 0.91, P = 0.017)."],
  ["yuan-dfs-stage2", "yuanStage2", dfs, "yuanSub",
    "In Yuan and colleagues' exploratory TNM stage II subgroup, the disease-free survival hazard ratio for epirubicin plus paclitaxel versus EC followed by paclitaxel was 0.93 (95% CI 0.56 to 1.54, P = 0.774)."],
  ["yuan-dfs-stage3", "yuanStage3", dfs, "yuanSub",
    "In Yuan and colleagues' exploratory TNM stage III subgroup, the disease-free survival hazard ratio for epirubicin plus paclitaxel versus EC followed by paclitaxel was 0.78 (95% CI 0.55 to 1.10, P = 0.155)."],
  ["yuan-dfs-rt-yes", "yuan", dfs, "yuanRtSub",
    "In Yuan and colleagues' exploratory subgroup of patients who received adjuvant radiotherapy, the disease-free survival hazard ratio for epirubicin plus paclitaxel versus EC followed by paclitaxel was 0.98 (95% CI 0.69 to 1.37, P = 0.894)."],
  ["yuan-dfs-rt-no", "yuan", dfs, "yuanRtSub",
    "In Yuan and colleagues' exploratory subgroup of patients who did not receive adjuvant radiotherapy, the disease-free survival hazard ratio for epirubicin plus paclitaxel versus EC followed by paclitaxel was 0.55 (95% CI 0.32 to 0.93, P = 0.024)."],
  ["yuan-ae-neutropenia-g4", "yuan", ae, "yuanSafe",
    "In Yuan and colleagues' phase 3 trial, grade 4 neutropenia occurred in 196 of 407 patients (48.2%) given epirubicin plus paclitaxel and 131 of 406 (32.3%) given EC followed by paclitaxel."],
  ["yuan-ae-leukopenia-g4", "yuan", ae, "yuanSafe",
    "In Yuan and colleagues' phase 3 trial, grade 4 leukopenia occurred in 62 of 407 patients (15.2%) given epirubicin plus paclitaxel and 38 of 406 (9.4%) given EC followed by paclitaxel."],
  ["yuan-ae-neuro-g3", "yuan", ae, "yuanSafe",
    "In Yuan and colleagues' phase 3 trial, grade 3 neurotoxic effects occurred in 6 of 407 patients (1.5%) given epirubicin plus paclitaxel and 14 of 406 (3.4%) given EC followed by paclitaxel."],
  ["yuan-ae-cia", "yuanPremeno", ae, "yuanSafe",
    "In Yuan and colleagues' exploratory premenopausal safety subset, chemotherapy-induced amenorrhea occurred in 61 of 135 patients (45.2%) given epirubicin plus paclitaxel and 59 of 114 (51.8%) given EC followed by paclitaxel."],

  // 36898292: NRG/GOG-240 final survival analysis (supersedes p132-gog-chemo-os and p132-gog-chemo-pfs)
  ["gog-chemo-os", "gogChemo", os, "gogPrimary",
    "In the final survival analysis of NRG/GOG-240 in recurrent, persistent, or metastatic cervical cancer, topotecan plus paclitaxel showed no clear overall survival difference versus cisplatin plus paclitaxel (hazard ratio 1.12, 95% CI 0.91 to 1.38, one-sided P = 0.28; 348 deaths among 452 patients)."],
  ["gog-chemo-os-median", "gogChemo", os, "gogPrimary",
    "In the final survival analysis of NRG/GOG-240, median overall survival was 13.8 months with topotecan plus paclitaxel (223 patients) versus 16.3 months with cisplatin plus paclitaxel (229 patients)."],
  ["gog-chemo-pfs", "gogChemo", pfs, "gogSec",
    "In the updated NRG/GOG-240 analysis, progression-free survival favoured cisplatin plus paclitaxel over topotecan plus paclitaxel (hazard ratio for topotecan plus paclitaxel 1.24, 95% CI 1.02 to 1.50, P = 0.03; 452 patients)."],
  ["gog-chemo-pfs-median", "gogChemo", pfs, "gogSec",
    "In the updated NRG/GOG-240 analysis, median progression-free survival was 6.0 months with topotecan plus paclitaxel (223 patients) versus 7.8 months with cisplatin plus paclitaxel (229 patients)."],
  ["gog-chemo-os-nobev", "gogChemo", os, "gogSec",
    "In NRG/GOG-240 patients assigned chemotherapy without bevacizumab, the final overall survival hazard ratio for topotecan plus paclitaxel versus cisplatin plus paclitaxel was 1.10 (95% CI 0.82 to 1.48, P = 0.52)."],
  ["gog-chemo-os-bev", "gogChemoBev", os, "gogSec",
    "In NRG/GOG-240 patients assigned chemotherapy plus bevacizumab, the final overall survival hazard ratio for topotecan plus paclitaxel plus bevacizumab versus cisplatin plus paclitaxel plus bevacizumab was 1.16 (95% CI 0.86 to 1.56, P = 0.34)."],
  ["gog-chemo-os-prior-plat", "gogChemo", os, "gogSec",
    "In NRG/GOG-240 patients with prior platinum-based radiosensitising chemotherapy (337 patients), the final overall survival hazard ratio for topotecan plus paclitaxel versus cisplatin plus paclitaxel was 1.09 (95% CI 0.86 to 1.38, P = 0.48)."],
  ["gog-chemo-os-no-rt", "gogChemo", os, "gogSec",
    "In NRG/GOG-240 patients without prior radiotherapy, the final overall survival hazard ratio for topotecan plus paclitaxel versus cisplatin plus paclitaxel was 1.25 (95% CI 0.74 to 2.09, P = 0.40)."],
  ["gog-chemo-pps", "gogChemo", os, "gogPps",
    "In NRG/GOG-240, the post-progression survival hazard ratio for topotecan plus paclitaxel versus cisplatin plus paclitaxel was 0.95 (95% CI 0.75 to 1.19, P = 0.63)."],
  ["gog-chemo-qol", "gogChemo", qol, "gogSec",
    "In NRG/GOG-240, FACT-Cx Trial Outcome Index quality-of-life scores showed no clear difference between topotecan plus paclitaxel and cisplatin plus paclitaxel (difference 0.5, P = 0.66)."],
  ["gog-chemo-neurosensory", "gogChemo", ae, "gogSafe",
    "In NRG/GOG-240, grade 3 or worse neurosensory toxicity was less frequent with topotecan plus paclitaxel than cisplatin plus paclitaxel (odds ratio 0.25, 95% CI 0.09 to 0.69, P = 0.004)."],
  ["gog-chemo-os-adeno", "gogChemo", os, "gogExp",
    "In NRG/GOG-240's exploratory adenocarcinoma subgroup, the final overall survival hazard ratio for topotecan plus paclitaxel versus cisplatin plus paclitaxel was 1.58 (95% CI 0.97 to 2.57)."],
  ["gog-chemo-os-squamous", "gogChemo", os, "gogExp",
    "In NRG/GOG-240's exploratory squamous cell carcinoma subgroup, the final overall survival hazard ratio for topotecan plus paclitaxel versus cisplatin plus paclitaxel was 1.12 (95% CI 0.87 to 1.44)."],
  ["gog-chemo-os-moore-high", "gogChemo", os, "gogExp",
    "In NRG/GOG-240's exploratory Moore high-risk subgroup, the final overall survival hazard ratio for topotecan plus paclitaxel versus cisplatin plus paclitaxel was 0.81 (95% CI 0.48 to 1.39)."],
  ["gog-chemo-os-moore-mid", "gogChemo", os, "gogExp",
    "In NRG/GOG-240's exploratory Moore mid-risk subgroup, the final overall survival hazard ratio for topotecan plus paclitaxel versus cisplatin plus paclitaxel was 1.16 (95% CI 0.89 to 1.52)."],
  ["gog-chemo-os-moore-low", "gogChemo", os, "gogExp",
    "In NRG/GOG-240's exploratory Moore low-risk subgroup, the final overall survival hazard ratio for topotecan plus paclitaxel versus cisplatin plus paclitaxel was 1.10 (95% CI 0.62 to 1.95)."],

  // 36972491: REMoDL-B 5-year follow-up
  ["remodlb-pfs-overall", "remodlbAll", pfs, "remodlbPrimary",
    "At 64 months median follow-up in REMoDL-B (801 GEP-classified DLBCL patients), adding bortezomib to R-CHOP showed no clear overall progression-free survival difference (hazard ratio 0.81, P = 0.085)."],
  ["remodlb-os-overall", "remodlbAll", os, "remodlbPrimary",
    "At 64 months median follow-up in REMoDL-B (801 GEP-classified DLBCL patients), adding bortezomib to R-CHOP showed no clear overall survival difference (hazard ratio 0.86, P = 0.32)."],
  ["remodlb-pfs-abc-hr", "remodlbAbc", pfs, "remodlbSub",
    "In REMoDL-B's activated B-cell DLBCL subgroup (249 patients, 95 events), the progression-free survival hazard ratio for RB-CHOP versus R-CHOP was 0.65 (95% CI 0.43 to 0.98)."],
  ["remodlb-pfs-abc-5y", "remodlbAbc", pfs, "remodlbSub",
    "In REMoDL-B's activated B-cell DLBCL subgroup (249 patients), 60-month progression-free survival was 69.4% (95% CI 60.2% to 76.9%) with RB-CHOP versus 54.4% (95% CI 45.1% to 62.8%) with R-CHOP."],
  ["remodlb-os-abc-hr", "remodlbAbc", os, "remodlbSub",
    "In REMoDL-B's activated B-cell DLBCL subgroup (249 patients, 64 deaths), the overall survival hazard ratio for RB-CHOP versus R-CHOP was 0.58 (95% CI 0.35 to 0.95, P = 0.032)."],
  ["remodlb-os-abc-5y", "remodlbAbc", os, "remodlbSub",
    "In REMoDL-B's activated B-cell DLBCL subgroup (249 patients), 60-month overall survival was 80.4% (95% CI 72.0% to 86.5%) with RB-CHOP versus 67.4% (95% CI 58.2% to 75.0%) with R-CHOP."],
  ["remodlb-pfs-mhg-hr", "remodlbAll", pfs, "remodlbMhg",
    "In REMoDL-B's molecular high-grade DLBCL subgroup (83 patients), the progression-free survival hazard ratio for RB-CHOP versus R-CHOP was 0.46 (95% CI 0.26 to 0.84)."],
  ["remodlb-pfs-mhg-5y", "remodlbAll", pfs, "remodlbMhg",
    "In REMoDL-B's molecular high-grade DLBCL subgroup (83 patients), 60-month progression-free survival was 54.9% (95% CI 38.3% to 68.7%) with RB-CHOP versus 29.3% (95% CI 16.4% to 43.5%) with R-CHOP."],
  ["remodlb-os-mhg-hr", "remodlbAll", os, "remodlbMhg",
    "In REMoDL-B's molecular high-grade DLBCL subgroup (83 patients, 37 deaths), the overall survival hazard ratio for RB-CHOP versus R-CHOP was 0.62 (95% CI 0.32 to 1.20)."],
  ["remodlb-os-mhg-5y", "remodlbAll", os, "remodlbMhg",
    "In REMoDL-B's molecular high-grade DLBCL subgroup (83 patients), 60-month overall survival was 60.0% (95% CI 43.2% to 73.3%) with RB-CHOP versus 47.5% (95% CI 31.5% to 61.9%) with R-CHOP."],
  ["remodlb-pfs-del-hr", "remodlbAll", pfs, "remodlbSub",
    "In REMoDL-B's exploratory high MYC and BCL2 mRNA subgroup, the progression-free survival hazard ratio for RB-CHOP versus R-CHOP was 0.61 (95% CI 0.39 to 0.96)."],
  ["remodlb-ae-neuropathy-g3", "remodlbAll", ae, "remodlbSafe",
    "In REMoDL-B safety analyses, grade 3 or worse neuropathy was reported in 3.8% of patients given RB-CHOP versus 2.2% given R-CHOP."],
  ["remodlb-ae-sae", "remodlbAll", ae, "remodlbSafe",
    "In REMoDL-B safety analyses, serious adverse events occurred in 50.7% of patients given RB-CHOP versus 42.5% given R-CHOP."],
  ["remodlb-ae-second-cancers", "remodlbAll", ae, "remodlbSafe",
    "In REMoDL-B safety analyses, second cancers were reported in 1.4% of patients given RB-CHOP versus 2.3% given R-CHOP."],
  ["remodlb-completion-rbchop", "remodlbAll", txRec, "remodlbSafe",
    "In REMoDL-B, 398 of 459 participants assigned to RB-CHOP completed six planned cycles of treatment."],
];

const postRandIds = new Set([
  "p569-ctong1103-pps-hr",
  "p569-ctong1103-subsequent-any",
  "p569-ctong1103-subsequent-tki",
  "p569-yuan-dfs-rt-yes",
  "p569-yuan-dfs-rt-no",
  "p569-gog-chemo-pps",
]);

export const pool569 = definePool({
  pool: 569,
  prefix: "p569-",
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules: {
    applicability(r: PoolRow, c) {
      const notes: Record<string, string> = {};
      if (r.subgroup && !r.subgroup.prespecified && !postRandIds.has(r.id)) notes.subgroup = c.limit;
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") notes.analysis = c.limit;
      if (intervalSpansOne(r)) notes.imprecise = c.limit;
      return notes;
    },
    kind(r: PoolRow): ClaimInput["kind"] {
      if (r.endpointType === "safety") return "safety";
      if (postRandIds.has(r.id) || r.id === "p569-remodlb-completion-rbchop") return "rate";
      if (descriptiveAnalysis(r)) return "rate";
      return "effect";
    },
    inference(r: PoolRow): EvidenceLine["inference"] {
      if (r.id === "p569-remodlb-completion-rbchop") return "rate-description";
      if (postRandIds.has(r.id)) return "observational-comparison";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
  },
});
