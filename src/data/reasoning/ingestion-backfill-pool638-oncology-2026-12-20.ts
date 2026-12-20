import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool638-oncology-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const primaPdsPop = {
  cancer: "ovarian",
  clinicalStage: ["III", "IV"],
  ovarianGrade: ["high-grade"],
  platinumResponse: ["complete-or-partial"],
  ovarianSurgery: ["upfront-complete", "upfront-residual"],
} as const satisfies Situation;

const primaNactIdsPop = {
  cancer: "ovarian",
  clinicalStage: ["III", "IV"],
  ovarianGrade: ["high-grade"],
  platinumResponse: ["complete-or-partial"],
  ovarianSurgery: ["interval"],
} as const satisfies Situation;

const primaPdsVrdPop = {
  cancer: "ovarian",
  clinicalStage: ["III", "IV"],
  ovarianGrade: ["high-grade"],
  platinumResponse: ["complete-or-partial"],
  ovarianSurgery: ["upfront-residual"],
} as const satisfies Situation;

const svatsNsclcPop = {
  cancer: "nsclc",
  lungStage: ["IA", "IB", "II"],
} as const satisfies Situation;

const designs = {
  primaPds: {
    slice: "ovarian-maintenance",
    population: primaPdsPop,
    intervention: ["niraparib"],
    comparator: [],
    comparatorKind: "placebo",
  },
  primaNactIds: {
    slice: "ovarian-maintenance",
    population: primaNactIdsPop,
    intervention: ["niraparib"],
    comparator: [],
    comparatorKind: "placebo",
  },
  primaPdsVrd: {
    slice: "ovarian-maintenance",
    population: primaPdsVrdPop,
    intervention: ["niraparib"],
    comparator: [],
    comparatorKind: "placebo",
  },
  svatsNsclc: {
    slice: "nsclc-early-local",
    population: svatsNsclcPop,
    intervention: [{ kind: "procedure", id: "subxiphoid-uniportal-vats" }],
    comparator: [{ kind: "procedure", id: "intercostal-uniportal-vats" }],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  primaPostHoc:
    "Post hoc subgroup analysis of PRIMA/ENGOT-OV26/GOG-3012 from the primary data cut; not prespecified, not powered to compare subgroups, and no interaction test or HRD-stratified breakdown was reported.",
  svatsArrhythmia:
    "Single-centre trial in China excluding patients with cardiac impairment; the abstract's printed P = 0.03 for total intraoperative arrhythmia (20/131 vs 3/131) does not reproduce on a 2x2 test (recomputed P < 0.001) and appears carried over from the premature beats row.",
  svatsSecondary:
    "Single-centre surgical trial in China excluding patients with cardiac impairment or multi-lobe disease; secondary endpoint tested without multiplicity adjustment.",
} as const;

const additions = {
  "ovarian-maintenance": {
    cohorts: [
      {
        id: "p638-prima-pds",
        trial: "prima",
        containedIn: "prima-itt",
        description: "PRIMA/ENGOT-OV26/GOG-3012 patients who underwent primary debulking surgery (n = 236)",
        n: 236,
      },
      {
        id: "p638-prima-nact-ids",
        trial: "prima",
        containedIn: "prima-itt",
        description: "PRIMA/ENGOT-OV26/GOG-3012 patients who received neoadjuvant chemotherapy and interval debulking surgery (n = 481)",
        n: 481,
      },
      {
        id: "p638-prima-pds-vrd",
        trial: "prima",
        containedIn: "p638-prima-pds",
        description: "PRIMA/ENGOT-OV26/GOG-3012 patients who underwent primary debulking surgery with visible residual disease (n = 183)",
        n: 183,
      },
      {
        id: "p638-prima-nact-ids-nvrd",
        trial: "prima",
        containedIn: "p638-prima-nact-ids",
        description: "PRIMA/ENGOT-OV26/GOG-3012 patients who received neoadjuvant chemotherapy and interval debulking surgery with no visible residual disease (n = 304)",
        n: 304,
      },
      {
        id: "p638-prima-nact-ids-vrd",
        trial: "prima",
        containedIn: "p638-prima-nact-ids",
        description: "PRIMA/ENGOT-OV26/GOG-3012 patients who received neoadjuvant chemotherapy and interval debulking surgery with visible residual disease (n = 149)",
        n: 149,
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "nsclc-early-local": {
    cohorts: [
      {
        id: "p638-svats-nsclc-itt",
        trial: "nct03331588-svats-nsclc",
        description: "Patients with stage I or II non-small-cell lung cancer randomised 1:1 to subxiphoid or intercostal uniportal thoracoscopic lobectomy or segmentectomy (N = 262)",
        n: 262,
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

// PROLAPS II (35580191, mixed-stage colorectal postoperative VTE prophylaxis) and AREN0533 ctDNA (35580298, Wilms tumour)
// have no matching oncology slice and remain unbound at paper level; acute 24h/48h NRS pain and recovery times in 35579360
// also remain unbound because no exact endpoint matches in argument-schema.ts.
export const pool638 = definePool({
  pool: 638,
  results: batch,
  designs,
  limits,
  additions,
  rules: {
    applicability(r): Record<string, string> {
      if (r.analysis === "post-hoc") {
        return {
          analysis: "Post hoc analysis of PRIMA not prespecified in the trial protocol.",
          subgroup: "Subgroup analysis not powered to compare subgroups and without a reported interaction test.",
        };
      }
      return {};
    },
    kind(r) {
      if (r.endpointType === "safety") return "safety";
      if (r.analysis === "post-hoc" || r.subgroup) return "rate";
      if (r.kind === "observed-proportion" || r.kind === "median-time-to-event") return "rate";
      return "effect";
    },
    inference(r) {
      if (r.analysis === "post-hoc" || r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
  },
  readings: [
    [
      "35550709-pds-pfs-hr",
      "primaPds",
      "progression-free-survival",
      "primaPostHoc",
      "In a post hoc analysis of PRIMA/ENGOT-OV26/GOG-3012 among patients with newly diagnosed advanced ovarian cancer who underwent primary debulking surgery (n = 236), the hazard ratio for progression-free survival with niraparib versus placebo was 0.67 (95% CI 0.47 to 0.96).",
    ],
    [
      "35550709-pds-pfs-median",
      "primaPds",
      "progression-free-survival",
      "primaPostHoc",
      "In a post hoc analysis of PRIMA/ENGOT-OV26/GOG-3012 among patients with newly diagnosed advanced ovarian cancer who underwent primary debulking surgery (n = 236), median progression-free survival was 13.7 months with niraparib versus 8.2 months with placebo.",
    ],
    [
      "35550709-nact-ids-pfs-hr",
      "primaNactIds",
      "progression-free-survival",
      "primaPostHoc",
      "In a post hoc analysis of PRIMA/ENGOT-OV26/GOG-3012 among patients with newly diagnosed advanced ovarian cancer who received neoadjuvant chemotherapy and interval debulking surgery (n = 481), the hazard ratio for progression-free survival with niraparib versus placebo was 0.57 (95% CI 0.44 to 0.73).",
    ],
    [
      "35550709-nact-ids-pfs-median",
      "primaNactIds",
      "progression-free-survival",
      "primaPostHoc",
      "In a post hoc analysis of PRIMA/ENGOT-OV26/GOG-3012 among patients with newly diagnosed advanced ovarian cancer who received neoadjuvant chemotherapy and interval debulking surgery (n = 481), median progression-free survival was 14.2 months with niraparib versus 8.2 months with placebo.",
    ],
    [
      "35550709-pds-vrd-pfs-hr",
      "primaPdsVrd",
      "progression-free-survival",
      "primaPostHoc",
      "In a post hoc analysis of PRIMA/ENGOT-OV26/GOG-3012 among patients with newly diagnosed advanced ovarian cancer who had visible residual disease after primary debulking surgery (n = 183), the hazard ratio for progression-free survival with niraparib versus placebo was 0.58 (95% CI 0.39 to 0.86).",
    ],
    [
      "35550709-pds-vrd-pfs-median",
      "primaPdsVrd",
      "progression-free-survival",
      "primaPostHoc",
      "In a post hoc analysis of PRIMA/ENGOT-OV26/GOG-3012 among patients with newly diagnosed advanced ovarian cancer who had visible residual disease after primary debulking surgery (n = 183), median progression-free survival was 11.8 months with niraparib versus 7.8 months with placebo.",
    ],
    [
      "35550709-nact-ids-nvrd-pfs-hr",
      "primaNactIds",
      "progression-free-survival",
      "primaPostHoc",
      "In a post hoc analysis of PRIMA/ENGOT-OV26/GOG-3012 among patients with newly diagnosed advanced ovarian cancer who had no visible residual disease after neoadjuvant chemotherapy and interval debulking surgery (n = 304), the hazard ratio for progression-free survival with niraparib versus placebo was 0.65 (95% CI 0.46 to 0.91).",
    ],
    [
      "35550709-nact-ids-nvrd-pfs-median",
      "primaNactIds",
      "progression-free-survival",
      "primaPostHoc",
      "In a post hoc analysis of PRIMA/ENGOT-OV26/GOG-3012 among patients with newly diagnosed advanced ovarian cancer who had no visible residual disease after neoadjuvant chemotherapy and interval debulking surgery (n = 304), median progression-free survival was 18.2 months with niraparib versus 10.9 months with placebo.",
    ],
    [
      "35550709-nact-ids-vrd-pfs-hr",
      "primaNactIds",
      "progression-free-survival",
      "primaPostHoc",
      "In a post hoc analysis of PRIMA/ENGOT-OV26/GOG-3012 among patients with newly diagnosed advanced ovarian cancer who had visible residual disease after neoadjuvant chemotherapy and interval debulking surgery (n = 149), the hazard ratio for progression-free survival with niraparib versus placebo was 0.41 (95% CI 0.27 to 0.62).",
    ],
    [
      "35550709-nact-ids-vrd-pfs-median",
      "primaNactIds",
      "progression-free-survival",
      "primaPostHoc",
      "In a post hoc analysis of PRIMA/ENGOT-OV26/GOG-3012 among patients with newly diagnosed advanced ovarian cancer who had visible residual disease after neoadjuvant chemotherapy and interval debulking surgery (n = 149), median progression-free survival was 11.1 months with niraparib versus 5.6 months with placebo.",
    ],
    [
      "35579360-intraop-arrhythmia",
      "svatsNsclc",
      "adverse-event",
      "svatsArrhythmia",
      "In Chen et al. (NCT03331588) among patients undergoing uniportal thoracoscopic major lung resection for stage I or II non-small-cell lung cancer, intraoperative arrhythmia occurred in 20 of 131 patients (15.3%) with subxiphoid access versus 3 of 131 patients (2.3%) with intercostal access.",
    ],
    [
      "35579360-atelectasis",
      "svatsNsclc",
      "adverse-event",
      "svatsSecondary",
      "In Chen et al. (NCT03331588) among patients undergoing uniportal thoracoscopic major lung resection for stage I or II non-small-cell lung cancer, postoperative atelectasis occurred in 2 of 131 patients (1.5%) with subxiphoid access versus 9 of 131 patients (6.9%) with intercostal access (P = 0.03).",
    ],
    [
      "35579360-chronic-pain-3m",
      "svatsNsclc",
      "persistent-symptoms",
      "svatsSecondary",
      "In Chen et al. (NCT03331588) among patients undergoing uniportal thoracoscopic major lung resection for stage I or II non-small-cell lung cancer, chronic pain at 3 months was reported in 4 of 131 patients (3.1%) with subxiphoid access versus 9 of 131 patients (6.9%) with intercostal access (P = 0.155).",
    ],
  ],
});
