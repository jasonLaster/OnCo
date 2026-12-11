import type { ClaimInput } from "@/lib/reasoning/argument";
import { ae, comparison, line, os, pfs } from "./evidence";
import { HIGH, NEGATIVE, NEITHER, NON_SQUAMOUS, POSITIVE, SQUAMOUS } from "./situations";

const persee = { clinicalStage: "PERSEE also enrolled stage III disease unsuitable for surgery or definitive radiation." };
const checkmate = { clinicalStage: "The study pooled stage IV and recurrent disease." };
const squamous = { driverAlteration: "KEYNOTE-407 enrolled by squamous histology without requiring negative EGFR and ALK tests." };

function survivalCuts(trial: string, notes: Record<string, string> = {}) {
  return [
    line(trial + "-os-hr-5y", notes),
    line(trial + "-os-rate-5y", notes, "Absolute survival at five years in the same randomized groups."),
    line(trial + "-os-hr-initial", { ...notes, superseded: "The five-year analysis updates the initial hazard ratio." },
      "Earlier follow-up of the same trial, showing the change in the estimate."),
  ];
}

export const immunotherapyClaims: ClaimInput[] = [
  comparison("kn024", HIGH, pfs, "mnsclc-keynote-024-pfs",
    "In high PD-L1 disease pembrolizumab prolonged time alive without progression compared with platinum chemotherapy (hazard ratio 0.50 by both central review and later investigator assessment).",
    line("keynote-024-pfs-hr-5y", { analysis: "Investigator review continued after central review stopped." }),
    line("keynote-024-pfs-hr-primary", { superseded: "The later follow-up used different readers and retained the same point estimate." },
      "The primary blinded central review of the same participants.")),
  comparison("kn024", HIGH, os, "mnsclc-keynote-024-os",
    "With high PD-L1, five-year survival was 31.9% with pembrolizumab alone versus 16.3% with chemotherapy (hazard ratio 0.62, initially 0.60).",
    ...survivalCuts("keynote-024")),
  comparison("kn189", NON_SQUAMOUS, os, "mnsclc-keynote-189-os",
    "In non-squamous disease five-year survival was 19.4% with pembrolizumab plus platinum and pemetrexed versus 11.3% with chemotherapy alone (hazard ratio 0.60, initially 0.49).",
    ...survivalCuts("keynote-189")),
  comparison("kn407", SQUAMOUS, os, "mnsclc-keynote-407-os",
    "In squamous disease five-year survival was 18.4% with pembrolizumab plus carboplatin and a taxane versus 9.7% with chemotherapy alone (hazard ratio 0.71, initially 0.64).",
    ...survivalCuts("keynote-407", squamous)),
  comparison("persee", HIGH, pfs, "mnsclc-persee-pfs",
    "In high PD-L1 disease, adding chemotherapy to pembrolizumab prolonged median time alive without progression from 6.9 to 16.1 months (hazard ratio 0.56).",
    line("persee-pfs-hr-primary", persee)),
  comparison("persee", HIGH, os, "mnsclc-persee-os",
    "The overall survival advantage of adding chemotherapy to pembrolizumab in high PD-L1 disease remains uncertain (hazard ratio 0.77, 95% CI 0.56 to 1.05).",
    line("persee-os-hr-secondary", { ...persee, imprecise: "The interval includes no difference. Progression-free survival was the primary endpoint." })),
  comparison("persee", HIGH, ae, "mnsclc-persee-harm",
    "In high PD-L1 disease, grade 3 or higher treatment-related events occurred in 54% with pembrolizumab plus chemotherapy versus 19% with pembrolizumab alone.",
    line("persee-grade-3-trae", persee)),
  comparison("cm227", POSITIVE, os, "mnsclc-checkmate-227-positive",
    "With PD-L1 of at least 1%, seven-year survival was 19% with nivolumab plus ipilimumab versus 10% with chemotherapy (hazard ratio 0.78).",
    line("checkmate-227-os-hr-positive", checkmate)),
  comparison("cm227", NEGATIVE, os, "mnsclc-checkmate-227-negative",
    "In the separate PD-L1 below 1% group, seven-year survival was 14% with nivolumab plus ipilimumab versus 4% with chemotherapy (hazard ratio 0.64).",
    line("checkmate-227-os-hr-negative", checkmate)),
  comparison("cm9la", NEITHER, os, "mnsclc-checkmate-9la-os",
    "Six-year survival was 16% with nivolumab and ipilimumab plus two cycles of chemotherapy versus 10% with four cycles of chemotherapy alone (hazard ratio 0.74).",
    line("checkmate-9la-os-hr-final", checkmate)),
];
