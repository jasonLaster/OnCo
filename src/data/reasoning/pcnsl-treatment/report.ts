import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Primary Central Nervous System Lymphoma (PCNSL).
 * Covers first-line induction (IELSG32, IELSG20, HOVON), consolidation strategies (IELSG43, IELSG32, PRECIS,
 * Alliance 51101, RTOG 1114, G-PCNSL-SG-1), older-adult options (ANOCEF-GOELAMS, MARTA), and relapsed ibrutinib (iLOC).
 */
export const report: DecisionReportNarrative = {
  decisionId: "pcnsl-treatment-decision",
  questionTitle: "Which induction, consolidation, or relapse strategy fits primary CNS lymphoma?",
  lede: {
    text: "Primary CNS lymphoma care unfolds in two main stages—high-dose methotrexate-based induction followed by consolidation—where age, transplant fitness, and protecting long-term thinking skills shape the trade-off between intensive regimens (MATRix and autologous stem cell transplant), whole-brain radiotherapy, and gentler older-adult or relapse options.",
    claims: [
      "pcnsl-matrix-doublet-os",
      "pcnsl-ielsg43-pfs",
      "pcnsl-precis-cognition",
      "pcnsl-anocef-pfs",
    ],
  },
  optionGroups: [
    {
      id: "first-line-induction-fit",
      label: "First-line induction (transplant-fit adults)",
      summary: "Randomized comparisons of MATRix, three-drug, two-drug, and single-agent methotrexate backbones.",
      options: [
        "pcnsl-matrix",
        "pcnsl-triplet",
        "pcnsl-doublet",
        "pcnsl-mtx",
        "pcnsl-r-mbvp",
      ],
    },
    {
      id: "consolidation-transplant-vs-chemo",
      label: "Consolidation: autologous transplant vs chemotherapy",
      summary: "Head-to-head trials comparing myeloablative transplant against non-transplant chemotherapy consolidation.",
      options: [
        "pcnsl-asct",
        "pcnsl-r-devic",
        "pcnsl-alliance-asct",
        "pcnsl-ea",
      ],
    },
    {
      id: "consolidation-wbrt-comparisons",
      label: "Consolidation: radiotherapy, low-dose RT & omission",
      summary: "Transplant versus whole-brain radiotherapy (IELSG32, PRECIS), low-dose RT (RTOG 1114), and omitting radiation.",
      options: [
        "pcnsl-other-asct",
        "pcnsl-wbrt",
        "pcnsl-precis-asct",
        "pcnsl-precis-wbrt",
        "pcnsl-low-dose",
        "pcnsl-omit-wbrt",
      ],
    },
    {
      id: "older-or-relapsed",
      label: "Older adults & relapsed or refractory disease",
      summary: "Non-radiation older-adult induction regimens, MARTA transplant feasibility, and single-arm ibrutinib at relapse.",
      options: [
        "pcnsl-mpva",
        "pcnsl-mtx-tmz",
        "pcnsl-marta",
        "pcnsl-ibrutinib",
      ],
    },
  ],
  comparabilityHeadline: "Seven direct randomized comparisons anchor induction and consolidation for transplant-fit adults, while older-adult and relapse cohorts are mostly non-comparative.",
  comparabilityNarrative: {
    text: "In transplant-fit induction, IELSG32 directly compared MATRix against both the three-drug (7-year OS 56% vs 37%) and two-drug regimens (56% vs 21%), building on IELSG20's doublet-versus-methotrexate trial. In consolidation, IELSG43 compared autologous transplant directly against R-DeVIC (three-year PFS 78% vs 51%), Alliance 51101 compared planned transplant against etoposide-cytarabine (2-year PFS 73% vs 51%), and IELSG32 compared transplant against whole-brain radiotherapy (showing divergent cognitive trajectories). PRECIS and ANOCEF-GOELAMS assessed their arms separately without formal head-to-head tests, and MARTA and iLOC are single-arm cohorts.",
    claims: [
      "pcnsl-matrix-doublet-os",
      "pcnsl-matrix-triplet-os",
      "pcnsl-cytarabine-cr",
      "pcnsl-ielsg43-pfs",
      "pcnsl-alliance-pfs",
      "pcnsl-ielsg32-cognition",
      "pcnsl-anocef-pfs",
      "pcnsl-iloc-cr",
    ],
  },
  options: {
    "pcnsl-matrix": {
      shortName: "MATRix induction (MTX, Ara-C, thiotepa, rituximab)",
      studyLabel: "IELSG32",
      comparisonLabel: "Head-to-head vs 2-drug & 3-drug induction",
      cardSummary: {
        text: "Achieved 49% complete remission (vs 23% doublet and 30% triplet) and 56% 7-year overall survival (vs 21% and 37%) in IELSG32, at the cost of higher severe blood-cell toxicity.",
        claims: [
          "pcnsl-matrix-doublet",
          "pcnsl-matrix-triplet",
          "pcnsl-matrix-doublet-os",
          "pcnsl-matrix-triplet-os",
          "pcnsl-matrix-toxicity",
        ],
      },
      detailNarrative: {
        text: "In IELSG32's first randomisation for untreated transplant-fit patients, four-drug MATRix delivered higher complete remission (49% vs 23% doublet, HR 0.46; vs 30% triplet, HR 0.61) and superior 7-year overall survival (56% vs 21% doublet and 37% triplet), with more frequent severe haematologic toxicity.",
        claims: [
          "pcnsl-matrix-doublet",
          "pcnsl-matrix-triplet",
          "pcnsl-matrix-doublet-os",
          "pcnsl-matrix-triplet-os",
          "pcnsl-matrix-toxicity",
        ],
      },
      watchFor: {
        text: "Severe blood-cell toxicity was more frequent with all four drugs in MATRix.",
        claims: ["pcnsl-matrix-toxicity"],
      },
    },
    "pcnsl-doublet": {
      shortName: "High-dose methotrexate + cytarabine",
      studyLabel: "IELSG20 · IELSG32",
      comparisonLabel: "Head-to-head vs MTX alone & MATRix",
      cardSummary: {
        text: "Beat methotrexate alone on complete remission in IELSG20 (46% vs 18%) with 92% grade 3–4 blood toxicity, but trailed MATRix on complete remission (23% vs 49%) and 7-year OS (21% vs 56%) in IELSG32.",
        claims: [
          "pcnsl-cytarabine-cr",
          "pcnsl-cytarabine-toxicity",
          "pcnsl-matrix-doublet",
          "pcnsl-matrix-doublet-os",
        ],
      },
      detailNarrative: {
        text: "IELSG20 showed adding cytarabine to high-dose methotrexate raised complete remission from 18% to 46% (with grade 3–4 haematologic toxicity rising from 15% to 92%), but IELSG32 subsequently showed lower remission and 7-year survival than four-drug MATRix.",
        claims: [
          "pcnsl-cytarabine-cr",
          "pcnsl-cytarabine-toxicity",
          "pcnsl-matrix-doublet",
          "pcnsl-matrix-doublet-os",
        ],
      },
    },
    "pcnsl-mtx": {
      shortName: "High-dose methotrexate alone",
      studyLabel: "IELSG20",
      comparisonLabel: "Head-to-head vs MTX + cytarabine",
      cardSummary: {
        text: "Caused far less grade 3 or 4 haematologic toxicity (15% vs 92%), but achieved substantially fewer complete remissions than adding cytarabine (18% vs 46%).",
        claims: ["pcnsl-cytarabine-toxicity", "pcnsl-cytarabine-cr"],
      },
      detailNarrative: {
        text: "In IELSG20, single-agent high-dose methotrexate had lower severe blood toxicity (15% vs 92%) than the cytarabine doublet, at the cost of a much lower complete remission rate (18% vs 46%).",
        claims: ["pcnsl-cytarabine-toxicity", "pcnsl-cytarabine-cr"],
      },
    },
    "pcnsl-triplet": {
      shortName: "Rituximab + methotrexate + cytarabine",
      studyLabel: "IELSG32",
      comparisonLabel: "Head-to-head vs MATRix",
      cardSummary: {
        text: "Had less severe blood toxicity than four-drug MATRix, but lower complete remission (30% vs 49%) and 7-year overall survival (37% vs 56%) without thiotepa.",
        claims: ["pcnsl-matrix-toxicity", "pcnsl-matrix-triplet", "pcnsl-matrix-triplet-os"],
      },
      detailNarrative: {
        text: "Omitting thiotepa from MATRix reduced severe haematologic toxicity in IELSG32, yet yielded fewer complete remissions (30% vs 49%; HR 0.61) and lower 7-year survival (37% vs 56%).",
        claims: ["pcnsl-matrix-toxicity", "pcnsl-matrix-triplet", "pcnsl-matrix-triplet-os"],
      },
    },
    "pcnsl-r-mbvp": {
      shortName: "Adding rituximab to MBVP induction",
      studyLabel: "HOVON 105 / ALLG NHL 24",
      comparisonLabel: "No clear EFS benefit in MBVP",
      cardSummary: {
        text: "Adding rituximab to MBVP did not clearly improve 1-year event-free survival (52% vs 49%), and did not test removing rituximab from MATRix.",
        claims: ["pcnsl-hovon-efs"],
      },
      detailNarrative: {
        text: "In HOVON, adding rituximab to methotrexate, carmustine, teniposide, and prednisone showed no clear event-free survival gain (52% vs 49% at one year); this result does not test omitting rituximab from MATRix.",
        claims: ["pcnsl-hovon-efs"],
      },
    },
    "pcnsl-asct": {
      shortName: "Autologous transplant after MATRix (BCNU/thiotepa)",
      studyLabel: "IELSG43 · IELSG32",
      comparisonLabel: "Head-to-head vs R-DeVIC & WBRT",
      cardSummary: {
        text: "Improved three-year PFS (78% vs 51%) and overall survival over R-DeVIC in IELSG43 and preserved cognition better than WBRT in IELSG32, with more fatal serious events than R-DeVIC (five vs two).",
        claims: [
          "pcnsl-ielsg43-pfs",
          "pcnsl-ielsg43-os",
          "pcnsl-ielsg32-cognition",
          "pcnsl-ielsg43-harm",
        ],
      },
      detailNarrative: {
        text: "After responding to MATRix, carmustine-thiotepa myeloablative conditioning with autologous stem cell transplant beat non-transplant R-DeVIC on three-year PFS (78% vs 51%) and overall survival in IELSG43, and showed cognitive improvement where whole-brain radiation declined in IELSG32 (2-year PFS 69% vs 80%, P = 0.17).",
        claims: [
          "pcnsl-ielsg43-pfs",
          "pcnsl-ielsg43-os",
          "pcnsl-ielsg32-cognition",
          "pcnsl-ielsg32-pfs",
          "pcnsl-ielsg43-harm",
        ],
      },
      watchFor: {
        text: "Fatal serious adverse events after consolidation occurred in five people after transplant versus two after R-DeVIC in IELSG43.",
        claims: ["pcnsl-ielsg43-harm"],
      },
    },
    "pcnsl-r-devic": {
      shortName: "R-DeVIC consolidation (no transplant)",
      studyLabel: "IELSG43",
      comparisonLabel: "Head-to-head vs Autologous transplant",
      cardSummary: {
        text: "Had fewer fatal serious events (two vs five), but inferior three-year PFS (51% vs 78%) and overall survival compared with autologous transplant.",
        claims: ["pcnsl-ielsg43-harm", "pcnsl-ielsg43-pfs", "pcnsl-ielsg43-os"],
      },
      detailNarrative: {
        text: "In IELSG43 after MATRix response, non-myeloablative R-DeVIC resulted in fewer fatal consolidation events than transplant (two vs five), but delivered worse three-year progression-free survival (51% vs 78%) and lower overall survival.",
        claims: ["pcnsl-ielsg43-harm", "pcnsl-ielsg43-pfs", "pcnsl-ielsg43-os"],
      },
    },
    "pcnsl-other-asct": {
      shortName: "Autologous transplant after other induction",
      studyLabel: "IELSG32",
      comparisonLabel: "Head-to-head vs Whole-brain RT",
      cardSummary: {
        text: "Showed cognitive improvement in attention and executive function where WBRT declined, with no statistically significant difference in 2-year PFS (69% vs 80%, P = 0.17).",
        claims: ["pcnsl-ielsg32-cognition", "pcnsl-ielsg32-pfs"],
      },
      detailNarrative: {
        text: "In IELSG32's second randomisation after initial disease control, autologous transplant improved attention and executive function while whole-brain radiation caused decline; 2-year PFS was 69% vs 80% (HR 1.50, P = 0.17, without proving equivalence).",
        claims: ["pcnsl-ielsg32-cognition", "pcnsl-ielsg32-pfs"],
      },
    },
    "pcnsl-wbrt": {
      shortName: "Whole-brain radiotherapy (IELSG32)",
      studyLabel: "IELSG32",
      comparisonLabel: "Head-to-head vs Autologous transplant",
      cardSummary: {
        text: "Achieved 80% 2-year PFS (vs 69% transplant; P = 0.17, not establishing equivalence), at the cost of cognitive decline in attention and executive function.",
        claims: ["pcnsl-ielsg32-pfs", "pcnsl-ielsg32-cognition"],
      },
      detailNarrative: {
        text: "In IELSG32, whole-brain radiotherapy produced 80% 2-year progression-free survival versus 69% with transplant (P = 0.17), but caused measurable decline in attention and executive function where transplant patients improved.",
        claims: ["pcnsl-ielsg32-pfs", "pcnsl-ielsg32-cognition"],
      },
      watchFor: {
        text: "Attention and executive function declined after whole-brain radiotherapy in IELSG32.",
        claims: ["pcnsl-ielsg32-cognition"],
      },
    },
    "pcnsl-precis-asct": {
      shortName: "TBC autologous transplant (age ≤ 60)",
      studyLabel: "PRECIS",
      comparisonLabel: "Separate arm targets vs WBRT",
      cardSummary: {
        text: "Met its 2-year PFS target (87%) with far less long-term cognitive decline than WBRT (13% vs 64%) and similar 8-year OS (69% vs 65%), though 5 of 44 died of treatment toxicity.",
        claims: [
          "pcnsl-precis-pfs",
          "pcnsl-precis-cognition",
          "pcnsl-precis-os",
          "pcnsl-precis-deaths",
        ],
      },
      detailNarrative: {
        text: "In PRECIS for younger adults (age ≤ 60), thiotepa-busulfan-cyclophosphamide transplant achieved 87% 2-year PFS and 69% 8-year survival (vs 65% with WBRT) while sparing most patients from cognitive decline (13% vs 64%), tempered by 5 treatment-related deaths among 44 patients.",
        claims: [
          "pcnsl-precis-pfs",
          "pcnsl-precis-cognition",
          "pcnsl-precis-os",
          "pcnsl-precis-deaths",
        ],
      },
      watchFor: {
        text: "Treatment toxicity caused 5 deaths among 44 patients receiving TBC transplant in PRECIS.",
        claims: ["pcnsl-precis-deaths"],
      },
    },
    "pcnsl-precis-wbrt": {
      shortName: "Whole-brain radiotherapy (PRECIS dose)",
      studyLabel: "PRECIS",
      comparisonLabel: "Separate arm targets vs TBC transplant",
      cardSummary: {
        text: "Met its 2-year PFS target (63%) with 65% 8-year OS, but caused long-term cognitive decline in 64% (vs 13% after transplant) and 4 treatment-related deaths among 53 patients.",
        claims: [
          "pcnsl-precis-pfs",
          "pcnsl-precis-os",
          "pcnsl-precis-cognition",
          "pcnsl-precis-deaths",
        ],
      },
      detailNarrative: {
        text: "PRECIS whole-brain radiotherapy reached 63% 2-year PFS and 65% 8-year overall survival (no significant OS gap vs transplant), yet impaired thinking skills in 64% of patients compared with 13% after transplant.",
        claims: [
          "pcnsl-precis-pfs",
          "pcnsl-precis-os",
          "pcnsl-precis-cognition",
          "pcnsl-precis-deaths",
        ],
      },
      watchFor: {
        text: "Long-term cognitive decline occurred in 64% after PRECIS whole-brain radiotherapy (vs 13% after transplant), with 4 of 53 dying of treatment toxicity.",
        claims: ["pcnsl-precis-cognition", "pcnsl-precis-deaths"],
      },
    },
    "pcnsl-alliance-asct": {
      shortName: "Planned transplant after MT-R (Alliance)",
      studyLabel: "Alliance 51101",
      comparisonLabel: "Head-to-head vs Etoposide + cytarabine",
      cardSummary: {
        text: "Improved 2-year PFS from upfront randomisation (73% vs 51%, P = 0.02); landmark PFS from consolidation start (86% vs 71%, P = 0.21) and OS at 4.1 years remained statistically uncertain.",
        claims: ["pcnsl-alliance-pfs", "pcnsl-alliance-landmark", "pcnsl-alliance-os"],
      },
      detailNarrative: {
        text: "In Alliance 51101, randomisation before MT-R induction favoured planned autologous transplant over etoposide-cytarabine on 2-year PFS (73% vs 51%, P = 0.02), though among the 70 patients completing consolidation the landmark PFS difference was uncertain (86% vs 71%, HR 0.58) and OS showed no clear difference at 4.1 years median follow-up.",
        claims: ["pcnsl-alliance-pfs", "pcnsl-alliance-landmark", "pcnsl-alliance-os"],
      },
    },
    "pcnsl-ea": {
      shortName: "Etoposide + cytarabine consolidation",
      studyLabel: "Alliance 51101",
      comparisonLabel: "Head-to-head vs Autologous transplant",
      cardSummary: {
        text: "Lower 2-year PFS from initial assignment (51% vs 73%, P = 0.02), though landmark PFS among patients completing consolidation (71% vs 86%) did not reach statistical significance.",
        claims: ["pcnsl-alliance-pfs", "pcnsl-alliance-landmark"],
      },
      detailNarrative: {
        text: "Patients assigned to non-transplant etoposide-cytarabine consolidation in Alliance 51101 had lower 2-year PFS from study entry (51% vs 73%), while landmark outcomes among those who reached and completed consolidation were closer (71% vs 86%, P = 0.21).",
        claims: ["pcnsl-alliance-pfs", "pcnsl-alliance-landmark"],
      },
    },
    "pcnsl-low-dose": {
      shortName: "Low-dose whole-brain RT + R-MPV-A",
      studyLabel: "RTOG 1114",
      comparisonLabel: "vs R-MPV-A chemotherapy alone",
      cardSummary: {
        text: "Improved 2-year PFS over R-MPV-A alone (78.7% vs 54%; HR 0.47), without establishing longer overall survival (HR 0.71, P = 0.33) or comparing against transplant.",
        claims: ["pcnsl-rtog-pfs", "pcnsl-rtog-os"],
      },
      detailNarrative: {
        text: "In RTOG 1114 at 4.6 years median follow-up, adding low-dose whole-brain radiation after R-MPV-A improved 2-year PFS from 54% to 78.7% (HR 0.47), without demonstrating a statistically significant overall survival gain (HR 0.71, P = 0.33).",
        claims: ["pcnsl-rtog-pfs", "pcnsl-rtog-os"],
      },
    },
    "pcnsl-omit-wbrt": {
      shortName: "Omit whole-brain RT after HD-MTX",
      studyLabel: "G-PCNSL-SG-1",
      comparisonLabel: "vs Immediate WBRT (non-inferiority not proven)",
      cardSummary: {
        text: "Reduced neurological toxicity in sustained complete remission, with final median OS of 37.1 vs 35.6 months (HR 1.03, 95% CI 0.79 to 1.35) that could not formally rule out survival loss.",
        claims: ["pcnsl-g-toxicity", "pcnsl-g-final-os"],
      },
      detailNarrative: {
        text: "In G-PCNSL-SG-1 (320 per-protocol patients), omitting immediate whole-brain radiation lowered neurological toxicity among patients in sustained remission, while final median survival was 37.1 versus 35.6 months (HR 1.03, 95% CI 0.79 to 1.35)—failing to formally exclude a survival loss.",
        claims: ["pcnsl-g-toxicity", "pcnsl-g-final-os"],
      },
    },
    "pcnsl-mpva": {
      shortName: "MPV-A without radiation (older adults)",
      studyLabel: "ANOCEF-GOELAMS",
      comparisonLabel: "Separate arm assessment vs MTX-TMZ",
      cardSummary: {
        text: "Reported 36% 1-year progression-free survival in older adults without radiation—identical to methotrexate-temozolomide in the same study, without proving equivalence.",
        claims: ["pcnsl-anocef-pfs"],
      },
      detailNarrative: {
        text: "In ANOCEF-GOELAMS for older adults not proceeding to transplant, MPV-A without radiation achieved 36% 1-year progression-free survival, assessed separately alongside methotrexate plus temozolomide (also 36%).",
        claims: ["pcnsl-anocef-pfs"],
      },
    },
    "pcnsl-mtx-tmz": {
      shortName: "Methotrexate + temozolomide (older adults)",
      studyLabel: "ANOCEF-GOELAMS",
      comparisonLabel: "Separate arm assessment vs MPV-A",
      cardSummary: {
        text: "Achieved 36% 1-year progression-free survival in older adults without radiotherapy, matching MPV-A's point estimate without formal equivalence testing.",
        claims: ["pcnsl-anocef-pfs"],
      },
      detailNarrative: {
        text: "Methotrexate plus temozolomide without radiation yielded 36% 1-year progression-free survival in ANOCEF-GOELAMS, evaluated independently alongside MPV-A.",
        claims: ["pcnsl-anocef-pfs"],
      },
    },
    "pcnsl-marta": {
      shortName: "Short induction + transplant (fit older adults)",
      studyLabel: "MARTA",
      comparisonLabel: "Single-arm feasibility study",
      cardSummary: {
        text: "In fit older adults, 12-month PFS was 58.8% (missing its efficacy target), with 6% (3 of 54) dying from infectious complications and no control arm.",
        claims: ["pcnsl-marta-pfs", "pcnsl-marta-deaths"],
      },
      detailNarrative: {
        text: "MARTA explored shortened induction and autologous transplant in selected fit older adults without a control group, reporting 58.8% progression-free survival at twelve months and 6% infectious treatment-related mortality (3 of 54).",
        claims: ["pcnsl-marta-pfs", "pcnsl-marta-deaths"],
      },
      watchFor: {
        text: "Treatment-related deaths from infections occurred in 6% (3 of 54 patients) in MARTA.",
        claims: ["pcnsl-marta-deaths"],
      },
    },
    "pcnsl-ibrutinib": {
      shortName: "Ibrutinib alone (relapsed / refractory)",
      studyLabel: "iLOC",
      comparisonLabel: "Single-arm cohort (no control arm)",
      cardSummary: {
        text: "Produced 19% complete response at two months (62% disease control) in an uncontrolled cohort that included ocular lymphoma, with two fungal lung infections (one fatal).",
        claims: ["pcnsl-iloc-cr", "pcnsl-iloc-infection"],
      },
      detailNarrative: {
        text: "In the single-arm iLOC study of relapsed or refractory CNS and intraocular lymphoma, ibrutinib achieved 19% complete response and 62% disease control at two months, accompanied by two serious fungal lung infections (one fatal).",
        claims: ["pcnsl-iloc-cr", "pcnsl-iloc-infection"],
      },
      watchFor: {
        text: "Two participants developed serious fungal lung infections on ibrutinib, one of which was fatal.",
        claims: ["pcnsl-iloc-infection"],
      },
    },
  },
  visitPrompt: "“Based on my age, organ fitness, and cognitive priorities, am I a candidate for MATRix induction and autologous stem cell transplant—or which alternative consolidation or non-radiation regimen best balances disease control and brain safety?”",
  reviewedOn: "2026-12-20",
};
