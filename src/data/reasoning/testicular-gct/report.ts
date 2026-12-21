import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Testicular Germ Cell Tumours.
 * Covers stage I seminoma and non-seminoma (surveillance, single-dose carboplatin, RT, 1xBEP),
 * stage IIA/IIB seminoma de-escalation (SEMS, SAKK 01/10), first-line metastatic IGCCCG risk regimens
 * (3xBEP, 4xEP, 4xBEP, GETUG-13 dose-dense), and relapsed second-line TIP.
 */
export const report: DecisionReportNarrative = {
  decisionId: "testicular-gct-decision",
  questionTitle: "How do histology, stage, and IGCCCG risk guide testicular germ cell tumour treatment?",
  lede: {
    text: "Testicular germ cell tumours carry very high cure rates, so decisions focus on matching intensity to histology (seminoma vs non-seminoma), stage, and IGCCCG prognosis—weighing active surveillance against adjuvant therapy in stage I, de-escalation in stage II seminoma, and bleomycin lung safety or marker-guided intensification in metastatic disease.",
    claims: [
      "tgct-surv-dss-5y",
      "tgct-te19-rfr-hr",
      "tgct-culine-efs-4y",
      "tgct-getug13-pfs-5y-hr",
    ],
  },
  optionGroups: [
    {
      id: "stage-i-management",
      label: "Stage I after orchidectomy (seminoma & non-seminoma)",
      summary: "Active surveillance versus adjuvant carboplatin, radiotherapy, or one cycle of BEP.",
      options: [
        "tgct-surveillance-seminoma",
        "tgct-carboplatin-seminoma",
        "tgct-radiotherapy-seminoma",
        "tgct-surveillance-non-seminoma",
        "tgct-bep-one-cycle",
      ],
    },
    {
      id: "stage-ii-seminoma",
      label: "Stage IIA–IIB seminoma de-escalation cohorts",
      summary: "Single-arm trials of primary lymph node surgery (SEMS) or carboplatin plus involved-node RT (SAKK 01/10).",
      options: [
        "tgct-rplnd-seminoma",
        "tgct-carboplatin-node-radiotherapy",
      ],
    },
    {
      id: "metastatic-first-line",
      label: "First-line metastatic chemotherapy by IGCCCG risk",
      summary: "3xBEP vs 4xEP for good risk, 4xBEP for intermediate/poor risk, and dose-dense escalation for slow marker decline.",
      options: [
        "tgct-bep-three-cycles",
        "tgct-ep-four-cycles",
        "tgct-bep-four-cycles",
        "tgct-bep-four-cycles-seminoma",
        "tgct-dose-dense",
      ],
    },
    {
      id: "relapsed-second-line",
      label: "First relapse after a complete response",
      summary: "Second-line TIP single-arm evidence while the randomized TIGER comparison against high-dose therapy remains unpublished.",
      options: ["tgct-tip-second-line"],
    },
  ],
  comparabilityHeadline: "Three head-to-head trials anchor stage I seminoma, good-risk BEP vs EP, and poor-risk dose-dense switching; surveillance and de-escalation rest on single-arm cohorts.",
  comparabilityNarrative: {
    text: "Direct randomized trials compared single-dose carboplatin against radiotherapy in stage I seminoma (MRC TE19: five-year relapse-free 94.7% vs 96.0%; fewer contralateral tumours, HR 0.22), 3xBEP against 4xEP in good-risk metastatic non-seminoma (GETUG T93BP: 4-year EFS 91% vs 86%, P = 0.135), and dose-dense switching against continuing BEP in poor-risk non-seminoma with slowly falling markers (GETUG-13: five-year PFS 58.9% vs 46.7%). No reported randomized trial directly compares surveillance against carboplatin in stage I seminoma, primary lymph node surgery against carboplatin-radiotherapy in stage II seminoma, or second-line TIP against high-dose chemotherapy (TIGER pending).",
    claims: [
      "tgct-te19-rfr-hr",
      "tgct-te19-contralateral-hr",
      "tgct-culine-efs-4y",
      "tgct-getug13-pfs-5y-hr",
      "tgct-no-surveillance-vs-carboplatin",
      "tgct-no-stage-ii-deescalation-comparison",
      "tgct-no-reported-tip-vs-high-dose",
    ],
  },
  options: {
    "tgct-surveillance-seminoma": {
      shortName: "Active surveillance (stage I seminoma)",
      studyLabel: "Kollmannsberger pooled series",
      comparisonLabel: "No RCT vs single-dose carboplatin",
      cardSummary: {
        text: "Achieved 99.7% five-year disease-specific survival across stage I surveillance series, with 13% (173 of 1,344) relapsing and needing delayed treatment; no RCT compares it with carboplatin.",
        claims: [
          "tgct-surv-dss-5y",
          "tgct-surv-seminoma-relapse",
          "tgct-no-surveillance-vs-carboplatin",
        ],
      },
      detailNarrative: {
        text: "Active surveillance avoids upfront chemotherapy or radiation for the large majority who never relapse: in pooled retrospective cohorts, 13% of stage I seminoma patients relapsed while five-year disease-specific survival across stage I surveillance reached 99.7%.",
        claims: [
          "tgct-surv-dss-5y",
          "tgct-surv-seminoma-relapse",
          "tgct-no-surveillance-vs-carboplatin",
        ],
      },
    },
    "tgct-carboplatin-seminoma": {
      shortName: "Single-dose carboplatin (stage I seminoma)",
      studyLabel: "MRC TE19 / EORTC 30982",
      comparisonLabel: "Head-to-head vs Radiotherapy (no RCT vs surveillance)",
      cardSummary: {
        text: "Non-inferior to radiotherapy for five-year relapse-free survival (94.7% vs 96.0%), with fewer contralateral tumours (HR 0.22) and less lethargy or time off work.",
        claims: [
          "tgct-te19-rfr-hr",
          "tgct-te19-contralateral-hr",
          "tgct-te19-wellbeing",
        ],
      },
      detailNarrative: {
        text: "In MRC TE19, one dose of carboplatin matched abdominal radiotherapy on five-year relapse-free rate (94.7% vs 96.0%), lowered contralateral germ cell tumours (2 vs 15 events; HR 0.22), and caused less lethargy and time off work. No randomized trial directly compares carboplatin against active surveillance.",
        claims: [
          "tgct-te19-rfr-hr",
          "tgct-te19-contralateral-hr",
          "tgct-te19-wellbeing",
          "tgct-no-surveillance-vs-carboplatin",
        ],
      },
    },
    "tgct-radiotherapy-seminoma": {
      shortName: "Abdominal node radiotherapy (stage I seminoma)",
      studyLabel: "MRC TE19 / EORTC 30982",
      comparisonLabel: "Head-to-head vs Single-dose carboplatin",
      cardSummary: {
        text: "Achieved 96.0% five-year relapse-free survival in MRC TE19, but caused more contralateral tumours (15 vs 2; HR 0.22 favouring carboplatin), more lethargy, and more time off work.",
        claims: ["tgct-te19-rfr-hr", "tgct-te19-contralateral-hr", "tgct-te19-wellbeing"],
      },
      detailNarrative: {
        text: "While five-year relapse-free survival was 96.0% with abdominal radiotherapy in MRC TE19, participants had more contralateral germ cell tumours, greater lethargy, and more time off work than with single-dose carboplatin.",
        claims: ["tgct-te19-rfr-hr", "tgct-te19-contralateral-hr", "tgct-te19-wellbeing"],
      },
    },
    "tgct-surveillance-non-seminoma": {
      shortName: "Active surveillance (stage I non-seminoma)",
      studyLabel: "Kollmannsberger pooled series",
      comparisonLabel: "Observational surveillance series",
      cardSummary: {
        text: "Five-year disease-specific survival was 99.7% across stage I surveillance cohorts, with 19% (221 of 1,139) of stage I non-seminoma patients relapsing and then receiving curative therapy.",
        claims: ["tgct-surv-dss-5y", "tgct-surv-nsgct-relapse"],
      },
      detailNarrative: {
        text: "In Kollmannsberger and colleagues' pooled stage I non-seminoma series (1,139 patients), 19% relapsed on surveillance while five-year disease-specific survival across stage I surveillance reached 99.7%.",
        claims: ["tgct-surv-dss-5y", "tgct-surv-nsgct-relapse"],
      },
    },
    "tgct-bep-one-cycle": {
      shortName: "One cycle of BEP (high-risk stage I non-seminoma)",
      studyLabel: "111 Study (Cullen et al.)",
      comparisonLabel: "Single-arm cohort (LVI present)",
      cardSummary: {
        text: "2-year malignant recurrence was 1.3% in a single-arm trial for vascular-invasion stage I non-seminoma, alongside 6.8% grade 3–4 febrile neutropenia and bleomycin lung risk.",
        claims: ["tgct-111-recurrence-2y", "tgct-111-febrile-neutropenia", "tgct-bleomycin-lung"],
      },
      detailNarrative: {
        text: "In the single-arm 111 Study (49 months median follow-up), one cycle of BEP for stage I non-seminoma with lymphovascular invasion produced a 1.3% 2-year malignant recurrence rate, with 6.8% (16 of 233) experiencing grade 3–4 febrile neutropenia.",
        claims: ["tgct-111-recurrence-2y", "tgct-111-febrile-neutropenia", "tgct-bleomycin-lung"],
      },
      watchFor: {
        text: "Grade 3–4 febrile neutropenia occurred in 6.8%, and bleomycin carries lung toxicity risk (6.8% in a broader 835-patient series, higher with poor kidney function or age over 40).",
        claims: ["tgct-111-febrile-neutropenia", "tgct-bleomycin-lung"],
      },
    },
    "tgct-rplnd-seminoma": {
      shortName: "Primary RPLND surgery (stage IIA/IIB seminoma)",
      studyLabel: "SEMS",
      comparisonLabel: "Single-arm cohort (no RCT vs carboplatin + RT)",
      cardSummary: {
        text: "2-year recurrence-free survival was 81% (12 recurrences, 22%) for 1–3 cm nodes in a single-arm study, with 7% short-term surgical complications and no direct trial against carboplatin-radiotherapy.",
        claims: [
          "tgct-sems-rfs-2y",
          "tgct-sems-short-complications",
          "tgct-no-stage-ii-deescalation-comparison",
        ],
      },
      detailNarrative: {
        text: "SEMS evaluated primary retroperitoneal lymph node dissection without upfront chemotherapy or radiation in early metastatic seminoma (33 months median follow-up), finding 81% 2-year recurrence-free survival and 7% short-term surgical complications.",
        claims: [
          "tgct-sems-rfs-2y",
          "tgct-sems-short-complications",
          "tgct-no-stage-ii-deescalation-comparison",
        ],
      },
    },
    "tgct-carboplatin-node-radiotherapy": {
      shortName: "Carboplatin + involved-node RT (stage II seminoma)",
      studyLabel: "SAKK 01/10",
      comparisonLabel: "Single-arm cohort (no RCT vs RPLND)",
      cardSummary: {
        text: "Three-year progression-free survival was 93.7% in 116 patients, with 4% (5 of 116) grade 3–4 neutropenia and no randomized comparison against primary lymph node surgery.",
        claims: [
          "tgct-sakk-pfs-3y",
          "tgct-sakk-neutropenia",
          "tgct-no-stage-ii-deescalation-comparison",
        ],
      },
      detailNarrative: {
        text: "In SAKK 01/10 (116 patients with stage IIA or IIB seminoma), single-dose carboplatin followed by involved-node radiotherapy achieved 93.7% three-year progression-free survival with 4% grade 3–4 neutropenia.",
        claims: [
          "tgct-sakk-pfs-3y",
          "tgct-sakk-neutropenia",
          "tgct-no-stage-ii-deescalation-comparison",
        ],
      },
    },
    "tgct-bep-three-cycles": {
      shortName: "3 cycles of BEP (good-risk metastatic)",
      studyLabel: "EORTC/MRC · GETUG T93BP",
      comparisonLabel: "Head-to-head vs 4 cycles of EP",
      cardSummary: {
        text: "Matched 4 cycles of BEP on 2-year PFS (90.4% vs 89.4%) with better quality of life, and had 91% vs 86% 4-year EFS against 4xEP in GETUG T93BP; screen for bleomycin lung risk.",
        claims: [
          "tgct-dewit-pfs-2y",
          "tgct-dewit-quality-of-life",
          "tgct-culine-efs-4y",
          "tgct-bleomycin-lung",
        ],
      },
      detailNarrative: {
        text: "In good-prognosis metastatic germ cell tumours, 3 cycles of BEP achieved equivalent 2-year progression-free survival to 4 cycles (90.4% vs 89.4%) while preserving quality of life better, and compared closely with 4 cycles of EP in GETUG T93BP.",
        claims: [
          "tgct-dewit-pfs-2y",
          "tgct-dewit-quality-of-life",
          "tgct-culine-efs-4y",
          "tgct-bleomycin-lung",
        ],
      },
      watchFor: {
        text: "Bleomycin lung toxicity occurred in 6.8% of an 835-patient series (with eight deaths), rising with reduced kidney function, age over 40, stage IV disease, or cumulative dose above 300,000 IU.",
        claims: ["tgct-bleomycin-lung"],
      },
    },
    "tgct-ep-four-cycles": {
      shortName: "4 cycles of EP without bleomycin (good-risk)",
      studyLabel: "GETUG T93BP",
      comparisonLabel: "Head-to-head vs 3 cycles of BEP",
      cardSummary: {
        text: "Avoids bleomycin lung toxicity with 86% vs 91% 4-year EFS (P = 0.135) against 3xBEP in good-risk non-seminoma, though numerically more deaths occurred (12 vs 5, P = 0.096).",
        claims: ["tgct-culine-efs-4y", "tgct-culine-os"],
      },
      detailNarrative: {
        text: "In GETUG T93BP (53 months median follow-up), four cycles of etoposide and cisplatin omitted bleomycin and had 86% versus 91% 4-year event-free survival compared with 3xBEP (P = 0.135) and 12 versus 5 deaths (P = 0.096).",
        claims: ["tgct-culine-efs-4y", "tgct-culine-os"],
      },
    },
    "tgct-bep-four-cycles": {
      shortName: "4 cycles of BEP (int/poor-risk non-seminoma)",
      studyLabel: "IGCCCG Update · GETUG-13",
      comparisonLabel: "Head-to-head vs Dose-dense switch (poor-risk)",
      cardSummary: {
        text: "Modern IGCCCG 5-year survival is 89% in intermediate-risk and 67% in poor-risk non-seminoma; when poor-risk markers fall slowly, GETUG-13 showed higher five-year PFS with dose-dense switching (58.9% vs 46.7%).",
        claims: [
          "tgct-igcccg-ns-int-os",
          "tgct-igcccg-ns-poor-os",
          "tgct-getug13-pfs-5y-hr",
          "tgct-bleomycin-lung",
        ],
      },
      detailNarrative: {
        text: "Four cycles of BEP remain the benchmark backbone for intermediate-risk (5-year OS 89%, PFS 78%) and poor-risk non-seminoma (5-year OS 67%, PFS 54%). In poor-risk disease with unfavourable marker decline after cycle 1, continuing BEP had lower five-year PFS than switching to dose-dense therapy in GETUG-13 (46.7% vs 58.9%).",
        claims: [
          "tgct-igcccg-ns-int-os",
          "tgct-igcccg-ns-poor-os",
          "tgct-getug13-pfs-5y-hr",
          "tgct-bleomycin-lung",
        ],
      },
    },
    "tgct-bep-four-cycles-seminoma": {
      shortName: "4 cycles of BEP (intermediate-risk seminoma)",
      studyLabel: "IGCCCG Update Consortium",
      comparisonLabel: "Observational prognosis series",
      cardSummary: {
        text: "Modern IGCCCG intermediate-risk metastatic seminoma series (2,451 men across chemotherapy regimens) reported 88% 5-year OS and 79% 5-year PFS; check bleomycin lung suitability.",
        claims: ["tgct-igcccg-sem-int-os", "tgct-bleomycin-lung"],
      },
      detailNarrative: {
        text: "In the IGCCCG Update Consortium cohort for intermediate-prognosis metastatic seminoma, 5-year overall survival reached 88% and 5-year progression-free survival 79% across modern chemotherapy regimens, requiring baseline bleomycin lung assessment.",
        claims: ["tgct-igcccg-sem-int-os", "tgct-bleomycin-lung"],
      },
    },
    "tgct-dose-dense": {
      shortName: "Dose-dense switch (poor-risk, slow markers)",
      studyLabel: "GETUG-13",
      comparisonLabel: "Head-to-head vs Continuing 4xBEP",
      cardSummary: {
        text: "Improved five-year PFS (58.9% vs 46.7%) and halved later salvage high-dose chemotherapy (8% vs 17%), while five-year OS (70.9% vs 61.3%) remained uncertain and grade 3–4 neurotoxicity rose (7% vs 1%).",
        claims: [
          "tgct-getug13-pfs-5y-hr",
          "tgct-getug13-salvage-hdct",
          "tgct-getug13-os-hr",
          "tgct-getug13-neurotoxicity",
        ],
      },
      detailNarrative: {
        text: "In poor-prognosis non-seminoma with unfavourable marker decline after cycle 1, switching to dose-dense chemotherapy in GETUG-13 improved five-year PFS (58.9% vs 46.7%) and lowered subsequent high-dose salvage need (8% vs 17%), with uncertain five-year OS separation (70.9% vs 61.3%) and higher severe neurotoxicity.",
        claims: [
          "tgct-getug13-pfs-5y-hr",
          "tgct-getug13-salvage-hdct",
          "tgct-getug13-os-hr",
          "tgct-getug13-neurotoxicity",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 nerve toxicity occurred in 7% with dose-dense chemotherapy versus 1% with BEP.",
        claims: ["tgct-getug13-neurotoxicity"],
      },
    },
    "tgct-tip-second-line": {
      shortName: "TIP second-line chemotherapy (first relapse)",
      studyLabel: "Single-arm TIP cohort · TIGER pending",
      comparisonLabel: "No published RCT vs high-dose chemotherapy",
      cardSummary: {
        text: "Cleared all signs of cancer in 32 of 46 selected patients with 65% two-year PFS in an uncontrolled series; TIGER's randomized comparison against high-dose chemotherapy has not posted results.",
        claims: ["tgct-tip-cr", "tgct-tip-pfs-2y", "tgct-no-reported-tip-vs-high-dose"],
      },
      detailNarrative: {
        text: "For first relapse after a prior complete response, paclitaxel, ifosfamide, and cisplatin (TIP) produced 32 complete responses among 46 selected patients and 65% two-year PFS without a control group, while the randomized TIGER trial against high-dose chemotherapy remains unreported.",
        claims: ["tgct-tip-cr", "tgct-tip-pfs-2y", "tgct-no-reported-tip-vs-high-dose"],
      },
    },
  },
  visitPrompt: "“Based on my histology (seminoma vs non-seminoma), stage, vascular invasion or IGCCCG risk, kidney/lung health, and fertility plans, how do we balance cure rates against avoiding unnecessary chemotherapy or bleomycin lung risk?”",
  reviewedOn: "2026-12-20",
};
