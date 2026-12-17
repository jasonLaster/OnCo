import type { ClaimInput, EvidenceLine } from "@/lib/reasoning/argument";
import { RESIDUAL_AFTER_IO, RESIDUAL_AFTER_IO_BRCA } from "../tnbc-residual/situations";
import { PEMBRO } from "./situations";
import { absenceClaims } from "./claims-absence";
import { bindings } from "./bindings";

// Each statement reports one analysis in its own population. The decision keeps the
// evidence separate where the field, endpoint, treatment or study design changes.
function report(id: string, kind: ClaimInput["kind"], statement: string,
  inference: EvidenceLine["inference"] = "randomized-comparison", applicability?: Record<string, string>): ClaimInput {
  const result = "brt-" + id;
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing breast radiotherapy result binding for " + result);
  return {
    id: result, kind, statement, situation: binding.population, outcome: { endpoint: binding.endpoint },
    regimen: binding.regimen, intervention: binding.intervention,
    evidence: [{ result, direction: "supports", inference, applicability }],
  };
}

const primeAge = { ageBand: "PRIME II began at 65. The shared under-70 band also contains younger patients who were excluded." };

// Earlier cuts document the original treatment schedule and primary analysis.
// They share participants with the updates and are not independent replications.
function withInitialReport(update: ClaimInput, initial: string, overlapNote: string): ClaimInput {
  return { ...update, evidence: [
    ...(update.evidence ?? []),
    { result: initial, direction: "supports", inference: "randomized-comparison", overlapNote,
      applicability: { superseded: "The later report supplies the longer follow-up of the same trial." } },
  ] };
}

export const claims: ClaimInput[] = [
  withInitialReport(report("boost-20y", "effect", "In the EORTC breast-conserving boost trial, adding a 16 Gy boost after conventional whole-breast irradiation reduced recurrence in the treated breast at 20 years from 16.4% to 12.0%."),
    "brt-boost-5y", "The original analysis documents the conventional whole-breast dose before boost allocation."),
  report("boost-os", "effect", "In the EORTC breast-conserving boost trial, adding a boost showed no significant overall survival benefit at 20 years (59.7% with a boost versus 61.1% without; HR 1.05, 99% CI 0.92 to 1.19)."),
  report("fibrosis", "safety", "In the EORTC breast-conserving boost trial, severe fibrosis at 20 years rose from 1.8% without a boost to 5.2% with one."),
  report("import", "effect", "In IMPORT HIGH the 48 Gy integrated boost met the non-inferiority criterion for breast recurrence at five years (2.0% versus 1.9% with a sequential boost)."),
  report("rtog", "effect", "RTOG 1005 met its non-inferiority criterion with a boost during 15 whole-breast treatments, with seven-year recurrence of 2.6% versus 2.2% after a sequential boost."),
  report("fast-10y", "effect", "In FAST-Forward, ten-year ipsilateral breast recurrence was 2.1% after 26 Gy in five fractions and 3.6% after 40 Gy in 15 fractions to the breast or chest wall."),
  report("fast-late", "safety", "In FAST-Forward, clinicians recorded moderate or marked breast or chest wall changes at ten years in 14.4% after 26 Gy, 19.3% after 27 Gy and 13.1% after 40 Gy among those assessed."),
  report("start", "effect", "START-B found no significant difference in ten-year locoregional relapse after 40 Gy in 15 fractions versus 50 Gy in 25 (4.3% versus 5.5%)."),
  report("hypog", "safety", "For regional nodal treatment, HypoG-01 found 40 Gy in 15 fractions non-inferior to 50 Gy in 25 for arm lymphoedema (23.4% versus 22.2% at three years)."),
  report("pmrt", "effect", "After mastectomy for high-risk disease, 43.5 Gy in 15 fractions to the chest wall and nodes met the non-inferiority criterion for five-year locoregional recurrence (8.3% versus 8.1% with 50 Gy in 25)."),
  report("charm", "safety", "RT CHARM reported reconstruction complications at 24 months in 12.3% after 16 fractions versus 10.2% after 25, within its non-inferiority margin."),
  report("fabrec", "effect", "After immediate implant-based reconstruction, FABREC found no significant difference in change in physical well-being at six months between 16 and 25 treatments."),
  report("heart", "safety", "In the Darby et al. historical case-control study of women irradiated for breast cancer, each additional gray of mean heart dose was linked to a 7.4% relative increase in major coronary events (95% confidence interval 2.9% to 14.5%).", "observational-comparison"),
  report("prime-local", "effect", "In PRIME II, women aged 65 or older with small node-negative hormone receptor-positive cancers receiving endocrine therapy had more local recurrence at ten years without radiotherapy (9.5% versus 0.9%).", "randomized-comparison", primeAge),
  report("prime-os", "effect", "PRIME II reported similar ten-year survival without and with radiotherapy (80.8% versus 80.7%) in its selected older population.", "randomized-comparison", primeAge),
  report("lumina", "rate", "In the prospective single-arm LUMINA cohort aged at least 55 with grade 1 or 2 T1N0 luminal A disease and endocrine therapy, five-year local recurrence without irradiation was 2.3%.", "single-arm",
    { ageBand: "Entry began at 55 and required central Ki67 assessment. The under-70 band cannot establish eligibility." }),
  report("calgb", "effect", "In CALGB-9343, women aged at least 70 with stage I ER-positive disease had ten-year freedom from local and regional recurrence of 90% on tamoxifen alone versus 98% with added radiation."),
  report("europa", "effect", "EUROPA’s interim comparison of radiotherapy alone versus endocrine therapy alone favoured radiotherapy by 6.39 points on global health status at 24 months.", "randomized-comparison",
    { immature: "Five-year breast recurrence was not reported in this interim quality-of-life analysis." }),
  report("pembro", "safety", "In the Institut Curie retrospective series of 89 patients with locally advanced triple-negative breast cancer, grade 1 radiation dermatitis occurred in 83.3% with concurrent pembrolizumab and 43.9% with radiotherapy alone.", "observational-comparison"),
  ...absenceClaims,
  {
    id: "brt-pembrolizumab-timing", kind: "translation", situation: PEMBRO, intervention: ["pembrolizumab"],
    premises: ["brt-no-randomized-timing-pembrolizumab", "brt-pembro"],
    statement: "For locally advanced triple-negative breast cancer after neoadjuvant chemo-immunotherapy, PubMed and ClinicalTrials.gov searches found no randomized trial comparing concurrent versus sequential pembrolizumab with postoperative breast radiotherapy; the retrospective Institut Curie series of 89 patients (grade 1 dermatitis in 83.3% with concurrent pembrolizumab versus 43.9% with radiotherapy alone) informs discussion of skin reactions, but cannot establish whether separating the treatments reduces toxicity.",
    assumptions: [{
      id: "radiotherapy-alone-stands-in-for-sequential", kind: "exposure-equivalence",
      statement: "Radiotherapy alone (41 patients) is not a randomized sequential pembrolizumab arm (48 concurrent), and 16 months of median follow-up cannot exclude late toxicity differences.",
      from: ["brt-pembro"],
      bridges: ["concurrentSystemicRt", "intervention"], carries: "absolute-risk", failsTo: "source-does-not-apply",
      untestedPer: "brt-no-randomized-timing-pembrolizumab",
    }],
  },
  {
    id: "brt-capecitabine-timing", kind: "translation", situation: { ...RESIDUAL_AFTER_IO, concurrentSystemicRt: ["capecitabine"] },
    intervention: ["capecitabine"], premises: ["brt-no-randomized-timing-capecitabine", "capecitabine-with-radiotherapy"],
    statement: "For residual stage II or III triple-negative breast cancer after neoadjuvant chemo-immunotherapy, PubMed and ClinicalTrials.gov searches found no randomized trial comparing concurrent versus sequential capecitabine with postoperative breast radiotherapy: the Turkish TROD cohort reported grade 3 dermatitis in 8 of 95 patients during concurrent treatment, while the Korean KROG retrospective cohort's higher 4-year disease-free survival with concurrent versus sequential therapy (74.6% versus 63.7%) is an observational association subject to unmeasured confounding.",
    assumptions: [{
      id: "cohort-toxicity-carries-after-immunotherapy", kind: "effect-homogeneity",
      statement: "Neither observational cohort establishes outcomes or dermatitis risk after neoadjuvant pembrolizumab; the Turkish TROD cohort excluded concurrent pembrolizumab and the Korean KROG cohort did not record neoadjuvant immunotherapy. Search-based absence holds only through the recorded search date (11 December 2026).",
      from: ["capecitabine-with-radiotherapy"],
      bridges: ["concurrentSystemicRt", "intervention", "neoadjuvantImmunotherapy"], carries: "absolute-risk", failsTo: "source-does-not-apply",
      untestedPer: "brt-no-randomized-timing-capecitabine",
    }],
  },
  {
    id: "brt-olaparib-timing", kind: "translation", situation: { ...RESIDUAL_AFTER_IO_BRCA, concurrentSystemicRt: ["olaparib"] },
    intervention: ["olaparib"], premises: ["brt-no-randomized-timing-olaparib", "olaparib-with-radiotherapy-skin"],
    statement: "For residual pathogenic germline BRCA triple-negative breast cancer, PubMed and ClinicalTrials.gov searches found no randomized trial comparing concurrent versus sequential olaparib with postoperative breast radiotherapy: adding olaparib to radiotherapy raised grade 3 radiation dermatitis in SWOG S1706 (18 of 73 versus 4 of 73 in inflammatory breast cancer), while the RadioPARP dose-finding study in residual triple-negative disease (acute grade 3 radiodermatitis in 2 of 24) cannot determine which schedule is safer.",
    assumptions: [{
      id: "subadjuvant-dose-toxicity-carries-to-standard-dose", kind: "effect-homogeneity",
      statement: "SWOG S1706 enrolled inflammatory breast cancer across receptor subtypes without BRCA selection and tested adding olaparib at 25 mg twice daily rather than comparing schedules; RadioPARP tested 50 to 200 mg twice daily (both well below standard 300 mg twice-daily adjuvant monotherapy) and carries a reporting conflict between its Key Points/Findings summary (stating no grade 3 or higher toxicity) and its Results body (reporting acute grade 3 radiodermatitis in 2 of 24 patients, while the abstract refers specifically to late toxicity). Neither study establishes safety after neoadjuvant pembrolizumab.",
      from: ["olaparib-with-radiotherapy-skin"],
      bridges: ["concurrentSystemicRt", "intervention", "receptorStatus", "germlineBrca", "neoadjuvantImmunotherapy"], carries: "absolute-risk", failsTo: "source-does-not-apply",
      untestedPer: "brt-no-randomized-timing-olaparib",
    }],
  },
];
