import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Systemic Peripheral and Cutaneous T-Cell Lymphomas.
 * Covers first-line PTCL (ECHELON-2, CHOP, Ro-CHOP, ACT-2, NLG-T-01), consolidation transplant (AATT),
 * relapsed PTCL, and cutaneous T-cell lymphomas (ALCANZA, MAVORIC, vorinostat).
 */
export const report: DecisionReportNarrative = {
  decisionId: "t-cell-lymphoma-decision",
  questionTitle: "Which systemic therapy fits peripheral or cutaneous T-cell lymphoma by subtype and CD30 status?",
  lede: {
    text: "Systemic T-cell lymphoma decisions split by nodal peripheral versus cutaneous subtype and CD30 expression: brentuximab vedotin plus CHP beat CHOP in untreated CD30-positive PTCL (70% ALCL), adding romidepsin or alemtuzumab to CHOP added toxicity without clear benefit, autologous beat allogeneic transplant on safety in AATT, and ALCANZA and MAVORIC anchor CD30-positive and relapsed cutaneous disease.",
    claims: ["tcl-echelon-pfs", "tcl-ro-pfs", "tcl-aatt-os", "tcl-alcanza-orr4", "tcl-mavoric-pfs"],
  },
  optionGroups: [
    {
      id: "ptcl-first-line",
      label: "Peripheral T-cell lymphoma: first-line induction",
      summary: "ECHELON-2 (BV-CHP vs CHOP) for CD30-positive disease, CHOP backbone for CD30-negative disease, negative CHOP add-on trials, and single-arm CHOEP/CHOP plus auto-transplant.",
      options: [
        "tcl-bv-chp",
        "tcl-chop",
        "tcl-chop-cd30-negative",
        "tcl-ro-chop",
        "tcl-act",
        "tcl-nlg",
      ],
    },
    {
      id: "ptcl-first-consolidation",
      label: "Peripheral T-cell lymphoma: first-remission transplant consolidation",
      summary: "Direct AATT randomized comparison of autologous versus allogeneic stem-cell transplant for younger adults.",
      options: ["tcl-auto", "tcl-allo"],
    },
    {
      id: "ptcl-relapsed-refractory",
      label: "Peripheral T-cell lymphoma: relapsed or refractory disease",
      summary: "Negative randomized trials of alisertib and oral azacitidine alongside single-arm cohorts of pralatrexate, belinostat, and FDA-withdrawn romidepsin.",
      options: [
        "tcl-alisertib",
        "tcl-azacitidine",
        "tcl-pralatrexate",
        "tcl-romidepsin",
        "tcl-belinostat",
      ],
    },
    {
      id: "ctcl-systemic",
      label: "Cutaneous T-cell lymphoma (MF, Sézary & primary cutaneous ALCL)",
      summary: "Direct ALCANZA (brentuximab vedotin vs methotrexate/bexarotene) and MAVORIC (mogamulizumab vs vorinostat) comparisons, plus single-arm vorinostat data.",
      options: [
        "tcl-bv-skin",
        "tcl-skin-choice",
        "tcl-mogamulizumab",
        "tcl-vorinostat-control",
        "tcl-vorinostat",
      ],
    },
  ],
  comparabilityHeadline: "Nine direct randomized comparisons anchor first-line PTCL, transplant consolidation, and cutaneous T-cell lymphoma, while relapsed PTCL single-arm agents lack RCTs.",
  comparabilityNarrative: {
    text: "Direct randomized trials compare BV-CHP vs CHOP (ECHELON-2: median PFS 48.2 vs 20.8 months, HR 0.71), Ro-CHOP and ACT-2 vs CHOP alone, allogeneic vs autologous transplant consolidation (AATT: 7-year OS 55% vs 61% with 31% vs 3% non-relapse mortality), brentuximab vedotin vs methotrexate or bexarotene in CD30-positive CTCL (ALCANZA: 4-month global response 56.3% vs 12.5%), and mogamulizumab vs vorinostat in MF/Sézary (MAVORIC: median PFS 7.7 vs 3.1 months, HR 0.53). Relapsed PTCL single-arm drugs (pralatrexate, belinostat, romidepsin) have no head-to-head trial.",
    claims: [
      "tcl-echelon-pfs",
      "tcl-ro-pfs",
      "tcl-aatt-os",
      "tcl-aatt-harm",
      "tcl-alcanza-orr4",
      "tcl-mavoric-pfs",
      "tcl-propel-orr",
      "tcl-belief-orr",
    ],
  },
  options: {
    "tcl-bv-chp": {
      shortName: "Brentuximab vedotin + CHP (CD30+ PTCL)",
      studyLabel: "ECHELON-2",
      comparisonLabel: "Head-to-head vs CHOP",
      cardSummary: {
        text: "Prolonged median PFS (48.2 vs 20.8 months, HR 0.71) and exploratory five-year OS (70.1% vs 61.0%, hazard ratio for death 0.72) over CHOP; 70% had systemic ALCL, so non-ALCL subtype certainty is lower.",
        claims: ["tcl-echelon-pfs", "tcl-echelon-os", "tcl-echelon-os-histology"],
      },
      detailNarrative: {
        text: "ECHELON-2 established BV-CHP over CHOP in untreated CD30-positive PTCL, with exploratory 5-year survival rates of 75.8% vs 68.7% in ALCL, 67.8% vs 62.5% in AITL, and 46.2% vs 35.9% in PTCL-NOS without a formal histology interaction test.",
        claims: ["tcl-echelon-pfs", "tcl-echelon-os", "tcl-echelon-os-histology"],
      },
    },
    "tcl-chop": {
      shortName: "CHOP (CD30+ PTCL comparator)",
      studyLabel: "ECHELON-2, Ro-CHOP & NICE",
      comparisonLabel: "Head-to-head vs BV-CHP, Ro-CHOP & ACT-2",
      cardSummary: {
        text: "Advised by NICE as a first-line PTCL option and caused less severe thrombocytopenia than Ro-CHOP (10% vs 50%) and fewer severe infections than ACT-2 (21% vs 40%), but had shorter PFS and five-year OS than BV-CHP in CD30+ disease.",
        claims: ["tcl-reg-nice-ptcl-chop", "tcl-ro-platelets", "tcl-act-infection", "tcl-echelon-pfs", "tcl-echelon-os"],
      },
      detailNarrative: {
        text: "CHOP remains the reference backbone that outperformed romidepsin and alemtuzumab additions on safety, though BV-CHP beat CHOP on overall PFS and five-year survival in CD30-positive PTCL.",
        claims: ["tcl-reg-nice-ptcl-chop", "tcl-ro-platelets", "tcl-act-infection", "tcl-echelon-pfs", "tcl-echelon-os"],
      },
    },
    "tcl-chop-cd30-negative": {
      shortName: "CHOP (CD30-negative PTCL)",
      studyLabel: "NICE, Ro-CHOP & ACT-2",
      comparisonLabel: "Head-to-head vs Ro-CHOP & Alemtuzumab-CHOP",
      cardSummary: {
        text: "Recommended for consideration by NICE as first-line PTCL therapy; adding romidepsin or alemtuzumab failed to improve disease control while sharply increasing severe thrombocytopenia (50% vs 10%) or infections (40% vs 21%).",
        claims: ["tcl-reg-nice-ptcl-chop", "tcl-ro-platelets", "tcl-act-infection"],
      },
      detailNarrative: {
        text: "In CD30-negative peripheral T-cell lymphoma where ECHELON-2 does not apply, CHOP remains the guideline standard after randomized add-on trials with romidepsin and alemtuzumab failed to show efficacy gains.",
        claims: ["tcl-reg-nice-ptcl-chop", "tcl-ro-pfs", "tcl-act-efs", "tcl-ro-platelets", "tcl-act-infection"],
      },
    },
    "tcl-ro-chop": {
      shortName: "Romidepsin + CHOP (1L PTCL)",
      studyLabel: "Ro-CHOP",
      comparisonLabel: "Head-to-head vs CHOP alone",
      cardSummary: {
        text: "Did not clearly delay progression or death over CHOP (median 12.0 vs 10.2 months, HR 0.81, P = 0.096) while raising grade 3–4 thrombocytopenia from 10% to 50%.",
        claims: ["tcl-ro-pfs", "tcl-ro-platelets"],
      },
      detailNarrative: {
        text: "Adding romidepsin to first-line CHOP failed to improve progression-free survival significantly while causing five times as much severe thrombocytopenia.",
        claims: ["tcl-ro-pfs", "tcl-ro-platelets"],
      },
    },
    "tcl-act": {
      shortName: "Alemtuzumab + CHOP (ages 61–80)",
      studyLabel: "ACT-2",
      comparisonLabel: "Head-to-head vs CHOP alone",
      cardSummary: {
        text: "Showed no significant 3-year EFS (27% vs 24%) or 3-year OS gain (37% vs 56%) over CHOP alone while doubling grade 3+ infections (40% vs 21%, 4 vs 1 infection deaths).",
        claims: ["tcl-act-efs", "tcl-act-os", "tcl-act-infection"],
      },
      detailNarrative: {
        text: "In older adults with PTCL, ACT-2 demonstrated added severe and fatal infections without event-free or overall survival benefit from adding alemtuzumab to CHOP.",
        claims: ["tcl-act-efs", "tcl-act-os", "tcl-act-infection"],
      },
    },
    "tcl-nlg": {
      shortName: "CHOEP/CHOP + autologous transplant",
      studyLabel: "NLG-T-01",
      comparisonLabel: "Single-arm (no control arm)",
      cardSummary: {
        text: "Achieved 51% five-year overall survival in a single-arm study of CHOEP (up to age 60) or CHOP (ages 61–67) followed by autologous transplant for responders.",
        claims: ["tcl-nlg-os"],
      },
      detailNarrative: {
        text: "NLG-T-01 supports discussing dose-intensified induction plus upfront autologous transplant consolidation in transplant-eligible non-ALK-positive PTCL, while lacking a randomized non-transplant arm.",
        claims: ["tcl-nlg-os"],
      },
    },
    "tcl-auto": {
      shortName: "Autologous transplant (1st consolidation)",
      studyLabel: "AATT",
      comparisonLabel: "Head-to-head vs Allogeneic transplant",
      cardSummary: {
        text: "Matched allogeneic transplant on 7-year overall survival in younger adults (61% vs 55%) with far lower non-relapse mortality (3% vs 31%).",
        claims: ["tcl-aatt-os", "tcl-aatt-harm"],
      },
      detailNarrative: {
        text: "In AATT for adults aged 18–60, upfront autologous consolidation delivered comparable 7-year survival to donor transplantation while avoiding the 31% non-relapse mortality seen with allogeneic grafts.",
        claims: ["tcl-aatt-os", "tcl-aatt-harm"],
      },
    },
    "tcl-allo": {
      shortName: "Allogeneic transplant (1st consolidation)",
      studyLabel: "AATT",
      comparisonLabel: "Head-to-head vs Autologous transplant",
      cardSummary: {
        text: "Showed no 7-year overall survival advantage over autologous transplant (55% vs 61%) and carried 31% non-relapse mortality versus 3% with autologous stem cells.",
        claims: ["tcl-aatt-os", "tcl-aatt-harm"],
      },
      detailNarrative: {
        text: "AATT demonstrated that upfront donor stem-cell consolidation in first remission did not improve 7-year survival over autologous transplant because of high treatment-related mortality.",
        claims: ["tcl-aatt-os", "tcl-aatt-harm"],
      },
    },
    "tcl-alisertib": {
      shortName: "Alisertib (relapsed / refractory PTCL)",
      studyLabel: "LUMIERE",
      comparisonLabel: "vs Investigator's choice",
      cardSummary: {
        text: "Did not improve progression-free survival (median 115 vs 104 days, HR 0.87) or central-review response rate (33% vs 45%) over investigator's choice in LUMIERE.",
        claims: ["tcl-lumiere-pfs", "tcl-lumiere-orr"],
      },
      detailNarrative: {
        text: "In randomized LUMIERE for relapsed or refractory PTCL, alisertib failed to beat investigator's-choice therapy on response or progression-free survival.",
        claims: ["tcl-lumiere-pfs", "tcl-lumiere-orr"],
      },
    },
    "tcl-azacitidine": {
      shortName: "Oral azacitidine (relapsed TFH PTCL)",
      studyLabel: "ORACLE",
      comparisonLabel: "vs Investigator's choice",
      cardSummary: {
        text: "Missed its prespecified primary progression-free survival endpoint despite a numerical median difference (5.6 vs 2.8 months, HR 0.63, 95% CI 0.38 to 1.07).",
        claims: ["tcl-oracle-pfs"],
      },
      detailNarrative: {
        text: "In relapsed or refractory follicular helper T-cell lymphoma, ORACLE did not meet its primary endpoint, leaving oral azacitidine's benefit statistically unestablished.",
        claims: ["tcl-oracle-pfs"],
      },
    },
    "tcl-pralatrexate": {
      shortName: "Pralatrexate (relapsed / refractory PTCL)",
      studyLabel: "PROPEL",
      comparisonLabel: "Single-arm (no control arm)",
      cardSummary: {
        text: "Achieved a 29% objective response rate (11% complete responses; median duration 10.1 months) in single-arm PROPEL without a comparator group.",
        claims: ["tcl-propel-orr"],
      },
      detailNarrative: {
        text: "Pralatrexate offers single-agent activity in previously treated PTCL based on uncontrolled phase 2 response data.",
        claims: ["tcl-propel-orr"],
      },
    },
    "tcl-romidepsin": {
      shortName: "Romidepsin (withdrawn US PTCL indication)",
      studyLabel: "Coiffier Phase 2 & FDA notice",
      comparisonLabel: "Single-arm (US PTCL approval withdrawn)",
      cardSummary: {
        text: "Produced a 25% objective response rate (15% complete responses) in a single-arm trial, and the FDA withdrew its accelerated US PTCL approval on 30 July 2021.",
        claims: ["tcl-romidepsin-orr", "tcl-reg-fda-romidepsin-ptcl-withdrawn"],
      },
      detailNarrative: {
        text: "Although single-arm phase 2 responses were 25%, the confirmatory Ro-CHOP trial was negative and romidepsin's US accelerated approval for relapsed PTCL was withdrawn.",
        claims: ["tcl-romidepsin-orr", "tcl-reg-fda-romidepsin-ptcl-withdrawn"],
      },
    },
    "tcl-belinostat": {
      shortName: "Belinostat (relapsed / refractory PTCL)",
      studyLabel: "BELIEF",
      comparisonLabel: "Single-arm (no control arm)",
      cardSummary: {
        text: "Produced a 25.8% objective response rate (10.8% complete responses) in single-arm BELIEF without a comparison arm.",
        claims: ["tcl-belief-orr"],
      },
      detailNarrative: {
        text: "Belinostat provides single-agent HDAC-inhibitor activity in relapsed PTCL supported by single-arm response data.",
        claims: ["tcl-belief-orr"],
      },
    },
    "tcl-bv-skin": {
      shortName: "Brentuximab vedotin (CD30+ CTCL)",
      studyLabel: "ALCANZA",
      comparisonLabel: "Head-to-head vs Methotrexate or bexarotene",
      cardSummary: {
        text: "Produced far more durable 4-month global responses than methotrexate or bexarotene (56.3% vs 12.5%), with peripheral neuropathy occurring in 67% vs 6%.",
        claims: ["tcl-alcanza-orr4", "tcl-alcanza-neuropathy"],
      },
      detailNarrative: {
        text: "In previously treated CD30-positive mycosis fungoides or primary cutaneous ALCL, ALCANZA directly demonstrated large durable response gains for brentuximab vedotin at the cost of frequent peripheral neuropathy.",
        claims: ["tcl-alcanza-orr4", "tcl-alcanza-neuropathy"],
      },
      watchFor: {
        text: "Peripheral neuropathy occurred in 67% of patients on brentuximab vedotin versus 6% on physician's choice.",
        claims: ["tcl-alcanza-neuropathy"],
      },
    },
    "tcl-skin-choice": {
      shortName: "Methotrexate or bexarotene (CD30+ CTCL)",
      studyLabel: "ALCANZA",
      comparisonLabel: "Head-to-head vs Brentuximab vedotin",
      cardSummary: {
        text: "Caused far less peripheral neuropathy than brentuximab vedotin (6% vs 67%) but achieved substantially fewer durable 4-month responses (12.5% vs 56.3%).",
        claims: ["tcl-alcanza-neuropathy", "tcl-alcanza-orr4"],
      },
      detailNarrative: {
        text: "Physician's-choice methotrexate or bexarotene spares patients from brentuximab vedotin's high neuropathy rate while yielding much lower durable response rates in CD30-positive cutaneous disease.",
        claims: ["tcl-alcanza-neuropathy", "tcl-alcanza-orr4"],
      },
    },
    "tcl-mogamulizumab": {
      shortName: "Mogamulizumab (MF / Sézary)",
      studyLabel: "MAVORIC",
      comparisonLabel: "Head-to-head vs Vorinostat",
      cardSummary: {
        text: "More than doubled investigator-assessed median progression-free survival over vorinostat (7.7 vs 3.1 months, HR 0.53) in previously treated mycosis fungoides or Sézary syndrome.",
        claims: ["tcl-mavoric-pfs"],
      },
      detailNarrative: {
        text: "MAVORIC directly established mogamulizumab over vorinostat for delaying progression or death after at least one prior systemic therapy in mycosis fungoides and Sézary syndrome.",
        claims: ["tcl-mavoric-pfs"],
      },
    },
    "tcl-vorinostat-control": {
      shortName: "Vorinostat (MAVORIC comparator)",
      studyLabel: "MAVORIC",
      comparisonLabel: "Head-to-head vs Mogamulizumab",
      cardSummary: {
        text: "Had shorter median progression-free survival than mogamulizumab in MAVORIC (median 7.7 vs 3.1 months favouring mogamulizumab, HR 0.53).",
        claims: ["tcl-mavoric-pfs"],
      },
      detailNarrative: {
        text: "In the direct MAVORIC comparison for previously treated mycosis fungoides or Sézary syndrome, progression or death occurred sooner on vorinostat than on mogamulizumab.",
        claims: ["tcl-mavoric-pfs"],
      },
    },
    "tcl-vorinostat": {
      shortName: "Vorinostat (later-line CTCL cohort)",
      studyLabel: "Single-arm CTCL study & MAVORIC",
      comparisonLabel: "Single-arm skin-response cohort",
      cardSummary: {
        text: "Produced a 29.7% skin response rate in a single-arm study after at least two systemic therapies, though MAVORIC showed shorter PFS than mogamulizumab (median 7.7 vs 3.1 months).",
        claims: ["tcl-vorinostat-orr", "tcl-mavoric-pfs"],
      },
      detailNarrative: {
        text: "Oral vorinostat showed single-arm skin responses in heavily pretreated cutaneous T-cell lymphoma after bexarotene, while being outperformed on progression-free survival by mogamulizumab in MAVORIC.",
        claims: ["tcl-vorinostat-orr", "tcl-mavoric-pfs"],
      },
    },
  },
  visitPrompt: "“What is my exact T-cell lymphoma subtype and CD30 status, and how do we weigh the direct randomized options against nerve, infection, or transplant risks?”",
  reviewedOn: "2026-12-20",
};
