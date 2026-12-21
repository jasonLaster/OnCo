import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Incidental Gallbladder Cancer Found at Cholecystectomy.
 * Covers specialist pathology review, Tis/T1a observation, contested T1b re-resection vs surveillance,
 * T2/T3 completion surgery and timing, and adjuvant capecitabine (BILCAP).
 */
export const report: DecisionReportNarrative = {
  decisionId: "incidental-gallbladder-decision",
  questionTitle: "What are the next steps when gallbladder cancer is found unexpectedly after cholecystectomy?",
  lede: {
    text: "When gallbladder cancer is discovered on pathology after a routine gallbladder removal, every next step starts with verifying tumour depth (T stage), cystic duct margin, and operative bile spillage—splitting pathways into observation for Tis/T1a, a contested surgery-versus-surveillance choice for clear-margin T1b, and completion liver-and-node surgery plus capecitabine discussion for T2–T3 disease.",
    claims: ["igbc-sample", "igbc-observe", "igbc-t1b-choice", "igbc-completion"],
  },
  optionGroups: [
    {
      id: "pathology-and-staging",
      label: "Essential workup before deciding",
      summary: "Specialist pathology review, cystic duct margin assessment, and cross-sectional staging scans.",
      options: ["review", "duct", "stage"],
    },
    {
      id: "mucosal-and-t1b",
      label: "Tis/T1a observation and contested T1b pathways",
      summary: "Observation after clear mucosal disease, and weighing completion surgery against surveillance for T1b.",
      options: ["observe", "t1b-resection", "t1b-surveillance"],
    },
    {
      id: "t2-t3-completion-and-timing",
      label: "Completion surgery for T2–T3 & scheduling",
      summary: "Liver bed resection with portal lymphadenectomy and how to interpret observational timing windows.",
      options: ["completion", "timing"],
    },
    {
      id: "adjuvant-capecitabine",
      label: "Adjuvant capecitabine after definitive resection",
      summary: "BILCAP evidence for T2–T3 disease and guideline divergence for completely resected T1b.",
      options: ["capecitabine", "t1b-capecitabine"],
    },
  ],
  comparabilityHeadline: "Surgical and timing choices rest on expert consensus and observational registries—only adjuvant capecitabine comes from a randomized trial.",
  comparabilityNarrative: {
    text: "No randomized trial has compared completion surgery against observation for incidental T1b disease, tested the interval to re-operation, or reported OPT-IN overall survival for perioperative versus adjuvant chemotherapy. Instead, AHPBA and Brazilian consensus statements plus registry cohorts guide re-resection by T stage, while BILCAP randomized resected biliary cancers to adjuvant capecitabine versus observation with an inconclusive primary survival test (HR 0.81, P = 0.097).",
    claims: [
      "igbc-t1b-trial",
      "igbc-timing-trial",
      "igbc-opt-in",
      "igbc-completion",
      "igbc-bilcap",
    ],
  },
  options: {
    review: {
      shortName: "Specialist pathology & operative note review",
      studyLabel: "AHPBA Consensus",
      comparisonLabel: "Guideline workup gate",
      cardSummary: {
        text: "Confirm tumour depth, extensive gallbladder sampling, cystic duct margin, perineural invasion, and any bile spillage or retrieval-bag use from the first operation.",
        claims: ["igbc-sample", "igbc-spill-history", "igbc-pni"],
      },
      detailNarrative: {
        text: "Before planning any second operation, specialist review verifies adequate pathology sampling (minimum three sections plus the cystic duct margin in routine high-incidence specimens), checks for perineural invasion, and reviews the operative note for perforation, bile spillage, and retrieval-bag use.",
        claims: ["igbc-sample", "igbc-spill-history", "igbc-pni"],
      },
    },
    observe: {
      shortName: "Observe (confirmed Tis or T1a, clear margin)",
      studyLabel: "Brazilian Consensus",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "Consensus supports no further resection after complete removal of confirmed mucosal (Tis or T1a) disease, where reported 5-year survival reaches up to 100%.",
        claims: ["igbc-observe", "igbc-mucosa"],
      },
      detailNarrative: {
        text: "When specialist pathology confirms Tis or T1a mucosal disease with a clear cystic duct margin, cholecystectomy alone can be sufficient, with reported 5-year survival up to 100% in published series.",
        claims: ["igbc-observe", "igbc-mucosa"],
      },
    },
    duct: {
      shortName: "Assess involved cystic duct margin",
      studyLabel: "AHPBA Consensus",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "An involved cystic duct margin requires specialist assessment, performing bile duct resection only if needed to achieve clear margins.",
        claims: ["igbc-duct"],
      },
      detailNarrative: {
        text: "AHPBA consensus recommends reviewing any positive cystic duct margin for clearance and restricting formal common bile duct resection to cases where it is necessary to obtain negative margins.",
        claims: ["igbc-duct"],
      },
    },
    stage: {
      shortName: "Staging imaging before completion surgery",
      studyLabel: "AHPBA Consensus",
      comparisonLabel: "Guideline workup gate",
      cardSummary: {
        text: "Contrast staging scans (and discussing staging laparoscopy or PET) check for distant or N2 nodal spread that would rule out radical re-resection.",
        claims: ["igbc-stage", "igbc-nodes"],
      },
      detailNarrative: {
        text: "For T1b–T3 incidental cancers, contrast imaging reassesses disease extent before a second operation, alongside considering staging laparoscopy or PET and checking for N2 nodal stations where AHPBA advises against radical resection.",
        claims: ["igbc-stage", "igbc-nodes"],
      },
    },
    "t1b-resection": {
      shortName: "Completion surgery for T1b",
      studyLabel: "AHPBA Consensus · Registries",
      comparisonLabel: "No RCT vs surveillance",
      cardSummary: {
        text: "AHPBA consensus recommends liver-bed and portal-node re-resection for T1b, yet no RCT exists and observational cohorts showed similar 5-year disease-specific survival (95.5% vs 93.7%) and mixed overall survival.",
        claims: ["igbc-completion", "igbc-t1b-dss", "igbc-t1b-os", "igbc-t1b-trial"],
      },
      detailNarrative: {
        text: "AHPBA recommends completion surgery (portal lymphadenectomy plus liver bed or segments IVb/V) for T1b disease unless precluded by spread or fitness. However, no randomized trial exists, Kim's 237-patient series showed 95.5% vs 93.7% 5-year disease-specific survival (P = 0.496), and the Dutch registry found no significant overall survival gap (median 56.0 vs 60.0 months).",
        claims: [
          "igbc-completion",
          "igbc-extent",
          "igbc-t1b-dss",
          "igbc-t1b-os",
          "igbc-t1b-trial",
        ],
      },
    },
    "t1b-surveillance": {
      shortName: "Surveillance after clear-margin T1b",
      studyLabel: "Observational cohorts",
      comparisonLabel: "Contested vs completion surgery (no RCT)",
      cardSummary: {
        text: "Contested alternative when margins are clear: Kim's series saw similar 5-year disease-specific survival (93.7% vs 95.5%), whereas consensus and pooled observational meta-analysis favour extended surgery.",
        claims: ["igbc-t1b-choice", "igbc-t1b-dss", "igbc-completion", "igbc-t1b-os"],
      },
      detailNarrative: {
        text: "Because no randomized trial compares surveillance against re-resection for clear-margin T1b disease, teams weigh the similar 5-year disease-specific survival in Kim's series (93.7% vs 95.5%) against AHPBA consensus favouring re-resection and observational meta-analyses showing longer overall survival with extended surgery.",
        claims: [
          "igbc-t1b-choice",
          "igbc-t1b-dss",
          "igbc-completion",
          "igbc-t1b-os",
          "igbc-t1b-trial",
        ],
      },
    },
    completion: {
      shortName: "Completion liver & node surgery (T2–T3)",
      studyLabel: "AHPBA Consensus · Dutch Registry",
      comparisonLabel: "Consensus standard (OPT-IN OS pending)",
      cardSummary: {
        text: "Consensus recommends liver-bed resection and portal lymphadenectomy (aiming for ≥6 nodes); Dutch registry median survival was longer with re-resection for T2 (60.0 vs 18.1 months) and T3/Tx (23.1 vs 12.1 months).",
        claims: ["igbc-completion", "igbc-extent", "igbc-nodes", "igbc-deep-os"],
      },
      detailNarrative: {
        text: "For resectable T2 or T3 incidental gallbladder cancer in fit patients, AHPBA recommends re-resection of the liver bed (or segments IVb/V) with portal lymphadenectomy aiming to recover at least six nodes. Registry data show longer survival in selected re-resected patients, while OPT-IN overall survival on perioperative chemotherapy remains unreported.",
        claims: [
          "igbc-completion",
          "igbc-extent",
          "igbc-nodes",
          "igbc-deep-os",
          "igbc-opt-in",
        ],
      },
    },
    timing: {
      shortName: "Scheduling window for completion surgery",
      studyLabel: "US Biliary Consortium",
      comparisonLabel: "Observational only (no timing RCT)",
      cardSummary: {
        text: "A 207-patient US cohort saw longest survival at 4 to 8 weeks (median 40.4 vs 17.4 months under 4 weeks and 22.4 months over 8 weeks), but no randomized timing trial sets a strict deadline.",
        claims: ["igbc-window", "igbc-timing", "igbc-timing-trial"],
      },
      detailNarrative: {
        text: "In Ethun and colleagues' US consortium series (207 reoperations), reoperation at 4 to 8 weeks corresponded to the longest median overall survival (40.4 months). Because no trial randomized the surgical interval, this window informs planning while staging finishes rather than acting as a rigid cutoff.",
        claims: ["igbc-window", "igbc-timing", "igbc-timing-trial"],
      },
    },
    "t1b-capecitabine": {
      shortName: "Adjuvant capecitabine uncertainty (T1b)",
      studyLabel: "ASCO · Brazilian Consensus · BILCAP",
      comparisonLabel: "Guideline divergence (no T1b RCT)",
      cardSummary: {
        text: "Guidelines diverge for completely resected T1b disease: ASCO offers capecitabine across resected biliary cancers, while the Brazilian panel advises against it and BILCAP recorded 44% grade 3 toxicity.",
        claims: ["igbc-adjuvant", "igbc-t1b-adjuvant", "igbc-toxicity"],
      },
      detailNarrative: {
        text: "After complete resection of T1b disease, broad biliary-tract guidance allows discussing capecitabine, whereas the Brazilian consensus advises against chemotherapy. Weigh uncertain stage-specific gain against BILCAP's 44% grade 3 toxicity rate.",
        claims: ["igbc-adjuvant", "igbc-t1b-adjuvant", "igbc-toxicity"],
      },
      watchFor: {
        text: "In BILCAP, 44% (94 of 213) of patients receiving capecitabine had at least one grade 3 toxicity.",
        claims: ["igbc-toxicity"],
      },
    },
    capecitabine: {
      shortName: "Adjuvant capecitabine (after T2–T3 resection)",
      studyLabel: "BILCAP",
      comparisonLabel: "Randomized vs Observation",
      cardSummary: {
        text: "Eight 21-day cycles of oral capecitabine are commonly discussed after definitive T2–T3 surgery, though BILCAP's primary survival test missed significance (HR 0.81, P = 0.097) and grade 3 toxicity occurred in 44%.",
        claims: ["igbc-adjuvant", "igbc-schedule", "igbc-bilcap", "igbc-toxicity"],
      },
      detailNarrative: {
        text: "BILCAP assigned eight 21-day cycles of capecitabine (1,250 mg/m² twice daily, days 1–14) versus observation across resected biliary cancers. Primary intention-to-treat overall survival missed statistical significance (HR 0.81, P = 0.097; longer follow-up HR 0.84, 95% CI 0.67 to 1.06), and 44% experienced grade 3 toxicity.",
        claims: ["igbc-adjuvant", "igbc-schedule", "igbc-bilcap", "igbc-toxicity"],
      },
      watchFor: {
        text: "Grade 3 toxicity occurred in 44% (94 of 213) of patients treated with capecitabine in BILCAP.",
        claims: ["igbc-toxicity"],
      },
    },
  },
  visitPrompt: "“Has a hepatobiliary pathologist re-reviewed my T stage, cystic duct margin, and operative bile-spillage note—and if completion surgery or adjuvant capecitabine is recommended, what specific evidence applies to my stage?”",
  reviewedOn: "2026-12-20",
};
