import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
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
    "In EGFR-mutated adenocarcinoma, osimertinib prolonged time alive without progression compared with gefitinib or erlotinib (hazard ratio 0.46).",
    line("flaura-pfs-hr-primary", flaura)),
  comparison("flaura", EGFR_NON_SQUAMOUS, os, "mnsclc-flaura-os",
    "In EGFR-mutated adenocarcinoma, median overall survival with osimertinib was 38.6 months versus 31.8 with gefitinib or erlotinib (hazard ratio 0.80, 95.05% CI 0.64 to 1.00).",
    line("flaura-os-hr-final", flaura),
    line("flaura-os-hr-interim", { ...flaura, immature: "The early analysis did not meet its interim significance threshold.",
      superseded: "The final analysis replaces the larger early estimate of benefit." }, "Earlier deaths in the same randomized groups.")),
  comparison("flaura2", EGFR_NON_SQUAMOUS, pfs, "mnsclc-flaura2-pfs",
    "Adding platinum and pemetrexed to osimertinib delayed progression or death (hazard ratio 0.62).",
    line("flaura2-pfs-hr-primary", flaura2)),
  comparison("flaura2", EGFR_NON_SQUAMOUS, os, "mnsclc-flaura2-os",
    "Median overall survival was 47.5 months with osimertinib plus platinum and pemetrexed versus 37.6 with osimertinib alone (hazard ratio 0.77).",
    line("flaura2-os-hr-final", flaura2)),
  comparison("flaura2", EGFR_NON_SQUAMOUS, ae, "mnsclc-flaura2-harm",
    "Grade 3 or higher adverse events of any cause occurred in 70% with osimertinib plus chemotherapy versus 34% with osimertinib alone.",
    line("flaura2-grade-3-ae", flaura2)),
  comparison("mariposa", EGFR, pfs, "mnsclc-mariposa-pfs",
    "Amivantamab with lazertinib prolonged time alive without progression compared with osimertinib (hazard ratio 0.70).",
    line("mariposa-pfs-hr-primary", mariposa)),
  comparison("mariposa", EGFR, os, "mnsclc-mariposa-os",
    "Amivantamab with lazertinib improved overall survival compared with osimertinib (hazard ratio 0.75), with 60% versus 51% alive at three years.",
    line("mariposa-os-hr-final", mariposa),
    line("mariposa-os-hr-interim", { ...mariposa, immature: "Planned interim survival analysis.",
      imprecise: "The interim interval included no difference.", superseded: "The final analysis establishes a survival benefit." },
    "Earlier follow-up of the same two arms, excluding the lazertinib-only arm.")),
  comparison("mariposa", EGFR, ae, "mnsclc-mariposa-harm",
    "Grade 3 or higher adverse events occurred in 80% with amivantamab and lazertinib versus 52% with osimertinib.",
    line("mariposa-grade-3-ae", mariposa)),
  comparison("alex", ALK, pfs, "mnsclc-alex-pfs",
    "Alectinib prolonged time alive without progression compared with crizotinib (hazard ratio 0.43 at final analysis, initially 0.47).",
    line("alex-pfs-hr-final", alex),
    line("alex-pfs-hr-primary", { ...alex, superseded: "The final investigator analysis extends the original follow-up." }, "Same ALEX participants.")),
  comparison("alex", ALK, os, "mnsclc-alex-os",
    "The final ALEX analysis left the overall survival difference uncertain (hazard ratio 0.78, 95% CI 0.56 to 1.08), despite an earlier estimate of 0.67.",
    line("alex-os-hr-final", { ...alex, imprecise: "The final interval includes no difference and does not establish equivalence." }),
    line("alex-os-hr-immature", { ...alex, immature: "Only 37% of events at the earlier report.",
      superseded: "The final interval now includes no difference." }, "Shows why the early apparent survival advantage needs qualification.")),
  comparison("alex", ALK, ae, "mnsclc-alex-harm",
    "In the primary ALEX report, grade 3 to 5 adverse events occurred in 41% with alectinib versus 50% with crizotinib.",
    line("alex-grade-3-5-ae", alex)),
  comparison("crown", ALK, pfs, "mnsclc-crown-pfs",
    "Lorlatinib prolonged time alive without progression versus crizotinib (central review hazard ratio 0.28), with investigator estimates of 60% versus 8% progression-free at five years and 55% versus 3% at seven years.",
    line("crown-pfs-hr-7y", postHoc),
    line("crown-pfs-hr-5y", { ...postHoc, superseded: "Seven-year follow-up updates the hazard ratio and retains the same assessor." },
      "The five-year landmark describes the same patients earlier."),
    line("crown-pfs-hr-primary", { ...crown, immature: "Planned interim analysis of progression or death.",
      superseded: "Later cuts extend follow-up but cannot replace the original blinded assessment as the primary test." },
    "The original blinded review anchors the later investigator analyses.")),
  comparison("crown", ALK, ae, "mnsclc-crown-harm",
    "In the primary CROWN report, grade 3 or 4 adverse events occurred in 72% with lorlatinib versus 56% with crizotinib.",
    line("crown-grade-3-4-ae", crown)),

  // The inference here concerns what can be compared. Neither line estimates the head-to-head effect.
  {
    id: "mnsclc-egfr-comparison", kind: "effect", situation: EGFR_NON_SQUAMOUS,
    statement: "Both combinations improved survival against osimertinib alone, leaving their relative survival benefit uncertain.",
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
    statement: "Both ALK inhibitors improved progression-free survival against crizotinib, leaving the comparison between alectinib and lorlatinib uncertain.",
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
