import type { ClaimInput } from "@/lib/reasoning/argument";
import { car, infusedCar, infusedKar, kar, mag, maj, prior } from "./bindings";

const pfs = { endpoint: "progression-free-survival", timeOrigin: "randomization" } as const;
const os = { endpoint: "overall-survival", timeOrigin: "randomization" } as const;
const fromDose = { ...pfs, timeOrigin: "start-of-treatment" } as const;
const response = { endpoint: "objective-response" } as const;
const safety = { kind: "safety", outcome: { endpoint: "adverse-event" } } as const;
const assigned = (result: string, applicability: Record<string, string> = {}) =>
  ({ result, direction: "supports", inference: "randomized-comparison", applicability } as const);
const single = (result: string, overlapNote?: string) =>
  ({ result, direction: "supports", inference: "single-arm", overlapNote } as const);
const infused = (result: string, overlapNote?: string) =>
  ({ result, direction: "supports", inference: "rate-description", overlapNote } as const);

export const relapseClaims: ClaimInput[] = [
  {
    id: "mm-cartitude-pfs", ...car, kind: "effect", outcome: pfs,
    statement: "In CARTITUDE-4, assignment to cilta-cel reduced progression or death versus standard care for lenalidomide-refractory myeloma (updated hazard ratio 0.29, 95% CI 0.22 to 0.39).",
    evidence: [assigned("mm-cartitude-pfs-updated")],
  },
  {
    id: "mm-cartitude-os", ...car, kind: "effect", outcome: os,
    statement: "In CARTITUDE-4, overall survival favoured cilta-cel at the second interim analysis (hazard ratio 0.55, 95% CI 0.39 to 0.79), with neither group reaching median survival.",
    evidence: [assigned("mm-cartitude-os-updated", { immature: "The second planned interim analysis showed a survival advantage while median survival remained unknown in both groups." })],
  },
  {
    id: "mm-cartitude-harms", ...infusedCar, ...safety,
    statement: "Among 176 people infused with cilta-cel in the initial CARTITUDE-4 report, 76.1% developed cytokine release syndrome and 4.5% developed immune effector cell-associated neurotoxicity syndrome (ICANS).",
    evidence: [infused("mm-cartitude-crs"), infused("mm-cartitude-icans", "A separate toxicity in the same infused group.")],
  },
  {
    id: "mm-cartitude-neurology", ...infusedCar, ...safety,
    statement: "In the initial CARTITUDE-4 analysis, 9.1% of the 176 cilta-cel recipients had cranial nerve palsy and one had movement and neurocognitive symptoms.",
    evidence: [infused("mm-cartitude-palsy"), infused("mm-cartitude-movement", "Another neurological event reported separately from ICANS in these recipients.")],
  },
  {
    id: "mm-karmma-pfs", ...kar, kind: "effect", outcome: pfs,
    statement: "In the final KarMMa-3 progression-free survival analysis, the median was 13.8 months with ide-cel and 4.4 months with standard regimens (hazard ratio 0.49, 95% CI 0.38 to 0.63).",
    evidence: [assigned("mm-karmma-pfs-final"), { result: "mm-karmma-pfs-median", direction: "supports", inference: "rate-description", overlapNote: "The same final analysis reports both medians." }],
  },
  {
    id: "mm-karmma-os", ...kar, kind: "effect", outcome: os,
    statement: "Interim overall survival in KarMMa-3 showed no clear difference by assignment (hazard ratio 1.01, 95% CI 0.73 to 1.40), with 56% of controls crossing over to ide-cel.",
    evidence: [assigned("mm-karmma-os-interim", {
      immature: "The report gives final progression-free survival and interim overall survival.",
      imprecise: "The interval includes both benefit and harm. Crossover allowed access to ide-cel in both groups.",
    })],
  },
  {
    id: "mm-karmma-harms", ...infusedKar, ...safety,
    statement: "In KarMMa-3, 88% of 225 people who received ide-cel developed cytokine release syndrome.",
    evidence: [infused("mm-karmma-crs")],
  },
  {
    id: "mm-majestec-response", ...maj, kind: "rate", outcome: response,
    statement: "In the single-arm phase 1–2 MajesTEC-1 report, 63.0% responded to teclistamab after exposure to three drug classes.",
    evidence: [single("mm-majestec-orr")],
  },
  {
    id: "mm-majestec-duration", ...maj, kind: "prognosis", outcome: fromDose,
    statement: "In the initial MajesTEC-1 cohort, median progression-free survival from the first teclistamab dose was 11.3 months (95% CI 8.8 to 17.1).",
    evidence: [single("mm-majestec-pfs")],
  },
  {
    id: "mm-majestec-harms", ...maj, ...safety,
    statement: "With teclistamab in the initial MajesTEC-1 cohort, 44.8% had grade 3 or 4 infections and 72.1% had cytokine release syndrome.",
    evidence: [single("mm-majestec-infection"), single("mm-majestec-crs", "Any-grade cytokine release in the same cohort.")],
  },
  {
    id: "mm-majestec-c-response", ...prior, kind: "rate", outcome: response,
    statement: "In MajesTEC-1 cohort C, 52.5% responded to teclistamab after BCMA-directed CAR-T, an antibody-drug conjugate or both.",
    evidence: [single("mm-majestec-c-orr")],
  },
  {
    id: "mm-majestec-c-duration", ...prior, kind: "prognosis", outcome: fromDose,
    statement: "Median progression-free survival from the first teclistamab dose was 4.5 months in MajesTEC-1 cohort C.",
    evidence: [single("mm-majestec-c-pfs")],
  },
  {
    id: "mm-majestec-c-harms", ...prior, ...safety,
    statement: "Fatal infections occurred in 10% of teclistamab recipients in MajesTEC-1 cohort C.",
    evidence: [single("mm-majestec-c-infection")],
  },
  {
    id: "mm-magnetismm-response", ...mag, kind: "rate", outcome: response,
    statement: "In the single-arm MagnetisMM-3 cohort A without previous BCMA therapy, 61.0% responded to elranatamab at extended follow-up.",
    evidence: [single("mm-magnetismm-orr-updated")],
  },
  {
    id: "mm-magnetismm-duration", ...mag, kind: "prognosis", outcome: fromDose,
    statement: "With longer follow-up, median progression-free survival from the first elranatamab dose in MagnetisMM-3 cohort A was 17.2 months.",
    evidence: [single("mm-magnetismm-pfs")],
  },
  {
    id: "mm-magnetismm-survival", ...mag, kind: "prognosis", outcome: { endpoint: "overall-survival", timeOrigin: "start-of-treatment" },
    statement: "Median survival from the first elranatamab dose was 24.6 months in MagnetisMM-3 cohort A, with no control group.",
    evidence: [single("mm-magnetismm-os")],
  },
  {
    id: "mm-magnetismm-harms", ...mag, ...safety,
    statement: "In MagnetisMM-3 cohort A, 42.3% had grade 3 or 4 infections and 57.7% had cytokine release syndrome with elranatamab.",
    evidence: [single("mm-magnetismm-infection-updated"), single("mm-magnetismm-crs-updated", "Any-grade cytokine release in the same cohort.")],
  },
];
