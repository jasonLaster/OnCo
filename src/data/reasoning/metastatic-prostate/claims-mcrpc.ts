import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import { BRCA_ATM, CARD, PSMA_AFTER_TAXANE, PSMA_BEFORE_TAXANE, THERAP } from "./situations";

// Castration-resistant disease. CARD, PROfound and PSMAfore all used a switch to the other hormone-pathway drug
// (abiraterone or enzalutamide) as the control arm, which is what makes them evidence about cross-resistance.
// Harms and PSA response are counted during treatment, so they carry no clock.
const outcome = (endpoint: Endpoint) => ({ endpoint, timeOrigin: "randomization" as const });
const assigned = (result: string, applicability: Record<string, string> = {}, overlapNote?: string) =>
  ({ result, direction: "supports" as const, inference: "randomized-comparison" as const, applicability, overlapNote });
const switchArpi = ["abiraterone", "enzalutamide"];
const card = { intervention: ["cabazitaxel"], comparator: switchArpi };
const olaparib = { intervention: ["olaparib"], comparator: switchArpi };
const psmafore = { intervention: ["pluvicto"], comparator: switchArpi };
const therap = { intervention: ["pluvicto"], comparator: ["cabazitaxel"] };

export const mcrpcClaims: ClaimInput[] = [
  {
    id: "mprost-card-rpfs", kind: "effect", situation: CARD, outcome: outcome("radiographic-progression-free-survival"), ...card,
    statement: "After docetaxel and progression within 12 months on abiraterone or enzalutamide, CARD found cabazitaxel delayed imaging-based progression or death compared with switching to the other drug (73.6% versus 80.2% with an event at a median 9.2 months; hazard ratio 0.54, 95% CI 0.40 to 0.73).",
    evidence: [assigned("card-rpfs")],
  },
  {
    id: "mprost-card-os", kind: "effect", situation: CARD, outcome: outcome("overall-survival"), ...card,
    statement: "In CARD, overall survival was also longer with cabazitaxel than with the switched hormone-pathway drug (median 13.6 versus 11.0 months; hazard ratio 0.64, 95% CI 0.46 to 0.89).",
    evidence: [assigned("card-os")],
  },
  {
    id: "mprost-card-harms", kind: "safety", situation: CARD, outcome: { endpoint: "adverse-event" }, ...card,
    statement: "Grade 3 or higher adverse events occurred in 56.3% receiving cabazitaxel and 52.4% receiving the switched hormone-pathway drug.",
    evidence: [assigned("card-grade3-ae")],
  },
  {
    id: "mprost-profound-rpfs", kind: "effect", situation: BRCA_ATM, outcome: outcome("radiographic-progression-free-survival"), ...olaparib,
    statement: "With a BRCA1, BRCA2 or ATM alteration after progression on a hormone-pathway drug, PROfound found longer imaging-based progression-free survival with olaparib than with a switch to enzalutamide or abiraterone (median 7.4 versus 3.6 months; hazard ratio 0.34, 95% CI 0.25 to 0.47).",
    evidence: [assigned("profound-rpfs-cohort-a")],
  },
  {
    id: "mprost-profound-os", kind: "effect", situation: BRCA_ATM, outcome: outcome("overall-survival"), ...olaparib,
    statement: "In the same group, overall survival was longer with olaparib (median 19.1 versus 14.7 months; hazard ratio 0.69, 95% CI 0.50 to 0.97).",
    evidence: [assigned("profound-os-cohort-a")],
  },
  {
    id: "mprost-vision-os", kind: "effect", situation: PSMA_AFTER_TAXANE, outcome: outcome("overall-survival"), intervention: ["pluvicto"],
    statement: "After a hormone-pathway drug and a taxane, VISION found longer survival when Lu-PSMA-617 was added to standard care (median 15.3 versus 11.3 months; hazard ratio 0.62, 95% CI 0.52 to 0.74).",
    evidence: [assigned("vision-os")],
  },
  {
    id: "mprost-vision-rpfs", kind: "effect", situation: PSMA_AFTER_TAXANE, outcome: outcome("radiographic-progression-free-survival"), intervention: ["pluvicto"],
    statement: "VISION also found longer imaging-based progression-free survival with Lu-PSMA-617 (median 8.7 versus 3.4 months; hazard ratio 0.40, 99.2% CI 0.29 to 0.57).",
    evidence: [assigned("vision-rpfs")],
  },
  {
    id: "mprost-vision-harms", kind: "safety", situation: PSMA_AFTER_TAXANE, outcome: { endpoint: "adverse-event" }, intervention: ["pluvicto"],
    statement: "Adverse events of grade 3 or above occurred in 52.7% with Lu-PSMA-617 and 38.0% with standard care alone.",
    evidence: [assigned("vision-grade3-ae")],
  },
  {
    id: "mprost-psmafore-rpfs", kind: "effect", situation: PSMA_BEFORE_TAXANE, outcome: outcome("radiographic-progression-free-survival"), ...psmafore,
    statement: "Before any taxane, PSMAfore found Lu-PSMA-617 delayed radiographic progression or death compared with switching hormone-pathway drug (hazard ratio 0.41, 95% CI 0.29 to 0.56, at the primary analysis; 0.49, 0.39 to 0.61, at a later cut with medians of 11.60 versus 5.59 months).",
    evidence: [
      assigned("psmafore-rpfs-updated", { analysis: "The third data cut-off was reported after the primary analysis had already met its endpoint." }),
      assigned("psmafore-rpfs-primary", { superseded: "The third data cut-off updates the same comparison with more events." },
        "The primary analysis of the same randomised groups, which carried the formal test."),
    ],
  },
  {
    id: "mprost-psmafore-os", kind: "effect", situation: PSMA_BEFORE_TAXANE, outcome: outcome("overall-survival"), ...psmafore,
    statement: "PSMAfore's final analysis found no significant survival difference by intention to treat (median 24.48 versus 23.13 months; hazard ratio 0.91, 95% CI 0.72 to 1.14); adjusted for crossover the hazard ratio was 0.59 (0.38 to 0.91).",
    evidence: [
      assigned("psmafore-os-final", { imprecise: "The intention-to-treat interval includes no effect; most of the control arm later received Lu-PSMA-617." }),
      assigned("psmafore-os-crossover-adjusted", {}, "The same deaths reweighted to remove the effect of crossover. Its estimate depends on the model's assumptions."),
    ],
  },
  {
    id: "mprost-therap-psa", kind: "effect", situation: THERAP, outcome: { endpoint: "psa-response" }, ...therap,
    statement: "In TheraP, a randomised phase 2 trial, PSA fell by at least 50% in 66% assigned Lu-PSMA-617 and 37% assigned cabazitaxel (difference 29 percentage points, 95% CI 16 to 42).",
    evidence: [assigned("therap-psa-response")],
  },
  {
    id: "mprost-therap-os", kind: "effect", situation: THERAP, outcome: outcome("overall-survival"), ...therap,
    statement: "TheraP found similar survival with either treatment: over 36 months the restricted mean was 19.1 months with Lu-PSMA-617 and 19.6 with cabazitaxel (difference -0.5 months, 95% CI -3.7 to 2.7).",
    evidence: [assigned("therap-os-rmst")],
  },
  {
    id: "mprost-therap-harms", kind: "safety", situation: THERAP, outcome: { endpoint: "adverse-event" }, ...therap,
    statement: "Grade 3 or 4 adverse events occurred in 33% of 98 men given Lu-PSMA-617 and 53% of 85 given cabazitaxel.",
    evidence: [assigned("therap-grade3-4-ae")],
  },
];
