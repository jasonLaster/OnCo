import type { ClaimInput } from "@/lib/reasoning/argument";
import { advanced, arms } from "./bindings";
import { ae, comparison, line, os, pfs } from "./evidence";
import { ALK, EGFR, EGFR_NON_SQUAMOUS } from "./situations";

const flaura = {
  clinicalStage: "FLAURA also enrolled locally advanced disease unsuitable for curative surgery or radiation.",
};
const flaura2 = { clinicalStage: "FLAURA2 included locally advanced and recurrent disease and allowed mixed histology." };
const mariposa = { clinicalStage: "MARIPOSA pooled locally advanced and metastatic disease." };
const alex = { clinicalStage: "ALEX pooled stages III and IV." };
const crown = { clinicalStage: "CROWN included locally advanced as well as metastatic disease." };
const postHoc = { ...crown, analysis: "Post hoc investigator assessment, following a primary analysis by blinded central review." };

export const targetedClaims: ClaimInput[] = [
  comparison("flaura", EGFR_NON_SQUAMOUS, pfs, "mnsclc-flaura-pfs",
    "In FLAURA for EGFR-mutated non-small-cell lung cancer, osimertinib prolonged progression-free survival compared with gefitinib or erlotinib (median 18.9 versus 10.2 months; hazard ratio 0.46, 95% CI 0.37 to 0.57, P < 0.001).",
    line("flaura-pfs-hr-primary", flaura)),
  comparison("flaura", EGFR_NON_SQUAMOUS, os, "mnsclc-flaura-os",
    "In EGFR-mutated adenocarcinoma, median overall survival with osimertinib was 38.6 months versus 31.8 with gefitinib or erlotinib (hazard ratio 0.80, 95.05% CI 0.64 to 1.00).",
    line("flaura-os-hr-final", flaura)),
  comparison("flaura2", EGFR_NON_SQUAMOUS, pfs, "mnsclc-flaura2-pfs",
    "In FLAURA2 for EGFR-mutated non-small-cell lung cancer, adding platinum and pemetrexed to osimertinib prolonged progression-free survival versus osimertinib alone (hazard ratio 0.62, 95% CI 0.49 to 0.79, P < 0.001).",
    line("flaura2-pfs-hr-primary", flaura2)),
  comparison("flaura2", EGFR_NON_SQUAMOUS, os, "mnsclc-flaura2-os",
    "In FLAURA2 for EGFR-mutated non-small-cell lung cancer, median overall survival was 47.5 months with osimertinib plus platinum and pemetrexed versus 37.6 months with osimertinib alone (hazard ratio 0.77, 95% CI 0.61 to 0.96, P = 0.02).",
    line("flaura2-os-hr-final", flaura2)),
  comparison("flaura2", EGFR_NON_SQUAMOUS, ae, "mnsclc-flaura2-harm",
    "Grade 3 or higher adverse events of any cause occurred in 70% with osimertinib plus chemotherapy versus 34% with osimertinib alone.",
    line("flaura2-grade-3-ae", flaura2)),
  comparison("mariposa", EGFR, pfs, "mnsclc-mariposa-pfs",
    "In MARIPOSA for EGFR-mutated non-small-cell lung cancer, amivantamab plus lazertinib prolonged progression-free survival compared with osimertinib (median 23.7 versus 16.6 months; hazard ratio 0.70, 95% CI 0.58 to 0.85, P < 0.001).",
    line("mariposa-pfs-hr-primary", mariposa)),
  comparison("mariposa", EGFR, os, "mnsclc-mariposa-os",
    "In MARIPOSA for EGFR-mutated non-small-cell lung cancer, amivantamab plus lazertinib improved overall survival compared with osimertinib (hazard ratio 0.75, 95% CI 0.61 to 0.92, P = 0.005; 3-year overall survival 60% versus 51%).",
    line("mariposa-os-hr-final", mariposa)),
  comparison("mariposa", EGFR, ae, "mnsclc-mariposa-harm",
    "In MARIPOSA, grade 3 or higher adverse events occurred in 80% of participants with amivantamab plus lazertinib versus 52% with osimertinib.",
    line("mariposa-grade-3-ae", mariposa)),
  comparison("alex", ALK, pfs, "mnsclc-alex-pfs",
    "In ALEX for ALK-positive non-small-cell lung cancer, alectinib prolonged progression-free survival compared with crizotinib (final hazard ratio 0.43, 95% CI 0.32 to 0.58, median 34.8 versus 10.9 months; primary hazard ratio 0.47, 95% CI 0.34 to 0.65).",
    line("alex-pfs-hr-final", alex),
    line("alex-pfs-hr-primary", { ...alex, superseded: "The final investigator analysis extends the original follow-up." }, "Same ALEX participants.")),
  comparison("alex", ALK, os, "mnsclc-alex-os",
    "The final ALEX analysis left the overall survival difference uncertain (hazard ratio 0.78, 95% CI 0.56 to 1.08).",
    line("alex-os-hr-final", { ...alex, imprecise: "The final interval includes no difference and does not establish equivalence." })),
  comparison("alex", ALK, ae, "mnsclc-alex-harm",
    "In the primary ALEX report, grade 3 to 5 adverse events occurred in 41% with alectinib versus 50% with crizotinib.",
    line("alex-grade-3-5-ae", alex)),
  comparison("crown", ALK, pfs, "mnsclc-crown-pfs",
    "Lorlatinib prolonged time alive without progression versus crizotinib in CROWN. Investigators estimated that 55% versus 3% were alive without progression at seven years.",
    line("crown-pfs-hr-7y", postHoc)),
  {
    id: "mnsclc-crown-cns-safety", kind: "safety", situation: advanced(ALK), intervention: ["lorlatinib"],
    statement: "In the five-year CROWN report, 42% of people treated with lorlatinib had central nervous system adverse events of any cause. This describes one treatment group.",
    outcome: { endpoint: ae },
    evidence: [{ result: "crown-cns-ae-5y", direction: "supports", inference: "rate-description" }],
  },
  comparison("crown", ALK, ae, "mnsclc-crown-harm",
    "In the primary CROWN report, grade 3 or 4 adverse events occurred in 72% with lorlatinib versus 56% with crizotinib.",
    line("crown-grade-3-4-ae", crown)),

  // The inference here concerns what can be compared. Neither line estimates the head-to-head effect.
  {
    id: "mnsclc-egfr-comparison", kind: "effect", situation: EGFR_NON_SQUAMOUS,
    statement: "In separate trials against osimertinib alone, both osimertinib plus platinum and pemetrexed (FLAURA2 overall survival hazard ratio 0.77, 95% CI 0.61 to 0.96) and amivantamab plus lazertinib (MARIPOSA hazard ratio 0.75, 95% CI 0.61 to 0.92) improved overall survival, leaving their relative survival benefit uncertain.",
    intervention: arms.flaura2.intervention, comparator: arms.mariposa.intervention,
    outcome: { endpoint: os, timeOrigin: "randomization" }, premises: ["mnsclc-no-egfr-head-to-head"],
    evidence: [
      { result: "flaura2-os-hr-final", inference: "cross-trial", direction: "supports",
        applicability: { ...flaura2, comparator: "The control was osimertinib alone. Neither arm received amivantamab with lazertinib." } },
      { result: "mariposa-os-hr-final", inference: "cross-trial", direction: "supports",
        applicability: { ...mariposa, nsclcHistology: "The registry did not require non-squamous histology.",
          intervention: "MARIPOSA tested amivantamab with lazertinib. No group received osimertinib with chemotherapy.",
          comparator: "The common control was osimertinib alone in separate randomized populations." } },
    ],
  },
  {
    id: "mnsclc-alk-comparison", kind: "effect", situation: ALK,
    statement: "In separate trials against crizotinib, both alectinib (ALEX final progression-free survival hazard ratio 0.43, 95% CI 0.32 to 0.58) and lorlatinib (CROWN 7-year hazard ratio 0.19, 95% CI 0.13 to 0.26) improved progression-free survival, leaving the comparison between alectinib and lorlatinib uncertain.",
    intervention: arms.alex.intervention, comparator: arms.crown.intervention,
    outcome: { endpoint: pfs, timeOrigin: "randomization" }, premises: ["mnsclc-no-alk-head-to-head"],
    evidence: [
      { result: "alex-pfs-hr-final", inference: "cross-trial", direction: "supports",
        applicability: { ...alex, comparator: "ALEX compared alectinib with crizotinib." } },
      { result: "crown-pfs-hr-7y", inference: "cross-trial", direction: "supports",
        applicability: { ...postHoc, intervention: "CROWN studied lorlatinib and had no alectinib arm.",
          comparator: "Crizotinib was assigned in a different trial with different follow-up." } },
    ],
  },
];
