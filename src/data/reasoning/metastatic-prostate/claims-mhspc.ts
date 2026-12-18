import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import { lowVolumeRegimen, stopcap } from "./bindings";
import { DE_NOVO, HIGH_VOLUME, LATITUDE, LOW_VOLUME, MHSPC } from "./situations";

// Hormone-sensitive metastatic disease. Every comparison adds a drug to ADT; triplets add it to ADT and docetaxel.
// Harms and PSA response are counted during treatment, so they carry no clock.
const outcome = (endpoint: Endpoint) => ({ endpoint, timeOrigin: "randomization" as const });
const assigned = (result: string, applicability: Record<string, string> = {}, overlapNote?: string) =>
  ({ result, direction: "supports" as const, inference: "randomized-comparison" as const, applicability, overlapNote });
const subgroup = (result: string, applicability: Record<string, string> = {}, overlapNote?: string) =>
  ({ ...assigned(result, applicability, overlapNote), inference: "randomized-subgroup" as const });
const earlier = (result: string, note = "A later analysis of the same randomised groups with longer follow-up.") =>
  assigned(result, { superseded: note }, "An earlier cut of the same assignments, kept so the drift in the estimate stays visible.");
const triplet = { intervention: ["darolutamide", "docetaxel"], comparator: ["docetaxel"] };
const peace = { intervention: ["abiraterone", "docetaxel"], comparator: ["docetaxel"] };

export const mhspcClaims: ClaimInput[] = [
  {
    id: "mprost-stopcap-arpi-os", kind: "effect", situation: MHSPC, outcome: outcome("overall-survival"), ...stopcap,
    statement: "In STOPCAP, adding an androgen receptor pathway inhibitor to standard care improved overall survival (pooled hazard ratio 0.66). This estimate combines trials of different drugs and cannot rank them.",
    evidence: [assigned("stopcap-arpi-os", {
      analysis: "Individual participant data were available for only part of the eligible population. The pooled analysis includes trials also reported separately.",
    })],
  },
  {
    id: "mprost-chaarted-os", kind: "effect", situation: MHSPC, outcome: outcome("overall-survival"), intervention: ["docetaxel"],
    statement: "In CHAARTED, adding docetaxel to ADT lengthened overall survival in the trial population as a whole: the hazard ratio was 0.61 at the first report, 0.72 at a median 53.7 months and 0.78 (95% CI 0.66 to 0.93) at ten years.",
    evidence: [
      assigned("chaarted-os-10y"), earlier("chaarted-os-2018"), earlier("chaarted-os-2015"),
      { result: "chaarted-os-low-volume-2018", direction: "disputes", inference: "randomized-subgroup",
        overlapNote: "The low-volume group is part of the original randomised population. In low-volume disease the interval includes both a survival gain and harm." },
      { result: "chaarted-os-synchronous-low-volume-10y", direction: "disputes", inference: "randomized-subgroup",
        overlapNote: "The ten-year analysis divides the same low-volume group by when metastases appeared. The interval includes no benefit when low-volume metastases were present at diagnosis." },
      { result: "chaarted-os-metachronous-low-volume-10y", direction: "disputes", inference: "randomized-subgroup",
        overlapNote: "The other part of the same low-volume group at ten years. For low-volume metastases after earlier treatment the estimate favours the control arm, but the interval includes no difference." },
    ],
  },
  {
    id: "mprost-chaarted-high-volume", kind: "effect", situation: HIGH_VOLUME, outcome: outcome("overall-survival"), intervention: ["docetaxel"],
    statement: "In high-volume disease, CHAARTED found longer survival with docetaxel (hazard ratio 0.67, 95% CI 0.55 to 0.82, at ten years, when 20.9% versus 11.4% were alive).",
    evidence: [subgroup("chaarted-os-high-volume-10y")],
  },
  {
    id: "mprost-chaarted-low-volume", kind: "effect", regimen: lowVolumeRegimen, situation: LOW_VOLUME, outcome: outcome("overall-survival"), intervention: ["docetaxel"],
    statement: "CHAARTED showed no survival benefit from docetaxel in low-volume disease (hazard ratio 1.04, 95% CI 0.70 to 1.55); at ten years the estimate was 0.78 (0.51 to 1.18) when metastases were present at diagnosis and 1.72 (0.997 to 2.98) when they followed earlier local treatment.",
    evidence: [
      subgroup("chaarted-os-low-volume-2018", { imprecise: "The interval spans benefit and harm, so it neither shows nor excludes a modest effect." }),
      subgroup("chaarted-os-synchronous-low-volume-10y", { imprecise: "The interval spans benefit and harm." },
        "Splits the same low-volume men by when metastases appeared, at the final analysis."),
      subgroup("chaarted-os-metachronous-low-volume-10y", { imprecise: "The interval reaches just below 1 while its estimate leans towards harm." },
        "Splits the same low-volume men by when metastases appeared, at the final analysis."),
    ],
  },
  {
    id: "mprost-latitude-os", kind: "effect", situation: LATITUDE, outcome: outcome("overall-survival"), intervention: ["abiraterone"],
    statement: "In newly diagnosed high-risk disease, LATITUDE's final analysis found longer survival with abiraterone plus prednisone added to ADT (median 53.3 versus 36.5 months; hazard ratio 0.66, 95% CI 0.56 to 0.78).",
    evidence: [assigned("latitude-os-final")],
  },
  {
    id: "mprost-stampede-abiraterone-os", kind: "effect", situation: MHSPC, outcome: outcome("overall-survival"), intervention: ["abiraterone"],
    statement: "STAMPEDE found fewer deaths when abiraterone and prednisolone were added to ADT for men starting long-term hormone therapy (184 versus 262; hazard ratio 0.63, 95% CI 0.52 to 0.76), with a hazard ratio of 0.61 in those with metastatic disease.",
    evidence: [assigned("stampede-abiraterone-os-2017", {
      prostateDiseaseState: "STAMPEDE randomised high-risk nonmetastatic and metastatic hormone-naive disease together. The metastatic hazard ratio is quoted without its interval.",
    })],
  },
  {
    id: "mprost-enzamet-os", kind: "effect", situation: MHSPC, outcome: outcome("overall-survival"), intervention: ["enzalutamide"],
    statement: "ENZAMET found longer survival when enzalutamide rather than an older nonsteroidal antiandrogen was added to testosterone suppression (median 7.9 versus 5.8 years; 50% versus 40% alive at 8 years; hazard ratio 0.73, 95% CI 0.63 to 0.86).",
    evidence: [assigned("enzamet-os-2026")],
  },
  {
    id: "mprost-arches-os", kind: "effect", situation: MHSPC, outcome: outcome("overall-survival"), intervention: ["enzalutamide"],
    statement: "In a post hoc analysis of ARCHES, survival was longer with enzalutamide plus androgen deprivation than with placebo plus androgen deprivation. After a median 61.4 months, 66% versus 53% were alive at five years (hazard ratio 0.70).",
    evidence: [
      assigned("arches-os-5y", { analysis: "The five-year update is a post hoc analysis of the same randomised groups, after the primary result was already significant." }),
    ],
  },
  {
    id: "mprost-titan-os", kind: "effect", situation: MHSPC, outcome: outcome("overall-survival"), intervention: ["apalutamide"],
    statement: "TITAN's final analysis found longer survival with apalutamide than placebo added to ADT (hazard ratio 0.65, 95% CI 0.53 to 0.79; 0.52 after adjustment for crossover).",
    evidence: [assigned("titan-os-final")],
  },
  {
    id: "mprost-peace1-os", kind: "effect", situation: DE_NOVO, outcome: outcome("overall-survival"), ...peace,
    statement: "In de novo metastatic disease treated with ADT and docetaxel, PEACE-1 found longer survival when abiraterone was added (hazard ratio 0.75, 95.1% CI 0.59 to 0.95).",
    evidence: [assigned("peace1-os-docetaxel")],
  },
  {
    id: "mprost-peace1-rpfs", kind: "effect", situation: DE_NOVO, outcome: outcome("radiographic-progression-free-survival"), ...peace,
    statement: "In the same PEACE-1 population, adding abiraterone delayed radiographic progression or death (hazard ratio 0.50, 99.9% CI 0.34 to 0.71).",
    evidence: [assigned("peace1-rpfs-docetaxel")],
  },
  {
    id: "mprost-peace1-harms", kind: "safety", situation: DE_NOVO, outcome: { endpoint: "adverse-event" }, ...peace,
    statement: "In PEACE-1 with ADT and docetaxel, grade 3 or worse adverse events occurred in 63% (217 of 347) given abiraterone and 52% (181 of 350) not given it; hypertension showed the largest difference (22% versus 13%).",
    evidence: [assigned("peace1-grade3-ae-docetaxel")],
  },
  {
    id: "mprost-arasens-os", kind: "effect", situation: MHSPC, outcome: outcome("overall-survival"), ...triplet,
    statement: "ARASENS found longer survival when darolutamide rather than placebo was added to ADT and docetaxel (hazard ratio 0.68, 95% CI 0.57 to 0.80).",
    evidence: [
      assigned("arasens-os"),
      { result: "arasens-os-low-volume", direction: "disputes", inference: "randomized-subgroup",
        applicability: {
          subgroup: "The report does not establish whether the volume analysis was prespecified.",
        },
        overlapNote: "These men are included in the full trial estimate. The low-volume estimate favours darolutamide, but its interval also allows no benefit or harm." },
    ],
  },
  {
    id: "mprost-arasens-high-volume", kind: "effect", situation: HIGH_VOLUME, outcome: outcome("overall-survival"), ...triplet,
    statement: "In ARASENS's high-volume group, darolutamide added to ADT and docetaxel lengthened survival (hazard ratio 0.69, 95% CI 0.57 to 0.82).",
    evidence: [subgroup("arasens-os-high-volume", { subgroup: "The abstract does not say whether the volume analysis was prespecified; volume was defined by the CHAARTED criteria." })],
  },
  {
    id: "mprost-arasens-low-volume", kind: "effect", situation: LOW_VOLUME, outcome: outcome("overall-survival"), ...triplet,
    statement: "In ARASENS's smaller low-volume group the survival estimate favoured darolutamide but its interval included no effect (hazard ratio 0.68, 95% CI 0.41 to 1.13).",
    evidence: [subgroup("arasens-os-low-volume", {
      subgroup: "The abstract does not say whether the volume analysis was prespecified.",
      imprecise: "Too few low-volume patients to separate a real benefit from none.",
    })],
  },
  {
    id: "mprost-arasens-harms", kind: "safety", situation: MHSPC, outcome: { endpoint: "adverse-event" }, ...triplet,
    statement: "Grade 3 or 4 adverse events occurred in 66.1% with darolutamide and 63.5% with placebo, both alongside docetaxel; neutropenia was the most common (33.7% and 34.2%).",
    evidence: [assigned("arasens-grade3-4-ae")],
  },
];
