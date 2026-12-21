import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Extragonadal Germ Cell Tumours.
 * Maps site- and IGCCCG risk-specific first-line chemotherapy, bleomycin lung-safety alternatives, residual mass surgery, and salvage pathways.
 */
export const report: DecisionReportNarrative = {
  decisionId: "extragonadal-germ-cell-decision",
  questionTitle: "How do primary site, histology, and lung safety shape extragonadal germ cell tumour treatment?",
  lede: {
    text: "Treating extragonadal germ cell tumours starts by ruling out a hidden testicular primary and then tailoring chemotherapy, bleomycin avoidance, residual mass surgery, and salvage therapy to tumour location (mediastinal vs retroperitoneal), histology (seminoma vs non-seminoma), and IGCCCG risk group.",
    claims: ["egct-workup", "egct-bep", "egct-risk", "egct-lung", "egct-thoracic"],
  },
  optionGroups: [
    {
      id: "initial-workup",
      label: "Diagnostic workup & primary site check",
      summary: "Testicular examination and ultrasound to exclude an occult or burned-out testicular primary before classifying the tumour as extragonadal.",
      options: ["egct-workup"],
    },
    {
      id: "good-risk-first-line",
      label: "Good-risk first-line options",
      summary: "Three cycles of BEP, four cycles of EP when avoiding bleomycin, or radiotherapy for selected small localised retroperitoneal seminomas.",
      options: ["egct-bep-three", "egct-ep", "egct-radiation"],
    },
    {
      id: "intermediate-poor-and-mediastinal",
      label: "Intermediate, poor-risk & mediastinal non-seminoma first-line",
      summary: "Four cycles of BEP or VIP, with special attention to bleomycin lung injury before major chest surgery in primary mediastinal non-seminoma.",
      options: ["egct-bep-four", "egct-vip", "egct-mediastinal-vip", "egct-mediastinal-bep"],
    },
    {
      id: "residual-mass-management",
      label: "Post-chemotherapy residual mass management",
      summary: "Observation and delayed PET assessment for seminoma versus surgical resection of residual non-seminoma masses.",
      options: ["egct-observe", "egct-nodes", "egct-thoracic"],
    },
    {
      id: "salvage-options",
      label: "Salvage therapy after relapse",
      summary: "Conventional-dose TIP or VeIP versus high-dose chemotherapy with autologous stem cell support while TIGER comparative results remain unposted.",
      options: ["egct-tip", "egct-veip", "egct-transplant", "egct-mediastinal-transplant"],
    },
  ],
  comparabilityHeadline: "These pathways reflect guideline risk stratification and lung-safety criteria rather than direct extragonadal randomized trials.",
  comparabilityNarrative: {
    text: "Across advanced germ cell tumours overall, a randomized trial comparing VIP and BEP showed similar two-year overall survival (74% vs 71%, not statistically significant) with more blood and urinary toxicity on VIP, while surgical series in primary mediastinal non-seminoma reported more postoperative acute respiratory distress syndrome after bleomycin (14.8% vs 2.6%). At first salvage, the TIGER registry had no posted results comparing conventional-dose TIP with high-dose TI-CE.",
    claims: ["egct-vip-os", "egct-vip-harm", "egct-respiratory", "egct-tiger"],
  },
  options: {
    "egct-workup": {
      shortName: "Confirm primary site & markers",
      studyLabel: "NCI PDQ",
      comparisonLabel: "Required initial workup",
      cardSummary: {
        text: "Examination and scrotal ultrasound check for a hidden or burned-out testicular primary before treating a retroperitoneal mass as extragonadal.",
        claims: ["egct-workup", "egct-origin"],
      },
      detailNarrative: {
        text: "Guidelines advise physical examination and ultrasound of both testicles even when they feel normal, because a retroperitoneal mass can arise from a testicular tumour that regressed and left only a scar.",
        claims: ["egct-workup", "egct-origin"],
      },
    },
    "egct-bep-three": {
      shortName: "3 cycles of BEP (good risk)",
      studyLabel: "SEOM-GG guideline",
      comparisonLabel: "Guideline good-risk standard",
      cardSummary: {
        text: "Standard three-cycle bleomycin, etoposide, and cisplatin regimen for IGCCCG good-risk extragonadal seminoma when bleomycin is suitable.",
        claims: ["egct-bep", "egct-lung"],
      },
      detailNarrative: {
        text: "IGCCCG good-risk classification calls for three cycles of BEP when the patient has no contraindication to bleomycin.",
        claims: ["egct-bep", "egct-lung"],
      },
      watchFor: {
        text: "Age, underlying lung disease, and planned chest surgery can weigh against bleomycin because of pulmonary toxicity risk.",
        claims: ["egct-lung"],
      },
    },
    "egct-ep": {
      shortName: "4 cycles of EP (good risk, no bleomycin)",
      studyLabel: "SEOM-GG guideline",
      comparisonLabel: "Bleomycin-free good-risk alternative",
      cardSummary: {
        text: "Four cycles of etoposide and cisplatin substitute for BEP in good-risk disease when bleomycin lung toxicity is a concern.",
        claims: ["egct-ep"],
      },
      detailNarrative: {
        text: "For good-risk disease where age, lung function, or planned chest surgery argues against bleomycin, four cycles of EP provide a guideline-endorsed alternative.",
        claims: ["egct-ep", "egct-lung"],
      },
    },
    "egct-radiation": {
      shortName: "Radiotherapy (small retroperitoneal seminoma)",
      studyLabel: "NCI PDQ / Bokemeyer series",
      comparisonLabel: "Selected localised alternative",
      cardSummary: {
        text: "An option for selected small localised retroperitoneal seminomas, though a retrospective series observed lower progression-free survival than with chemotherapy.",
        claims: ["egct-radiation", "egct-progression"],
      },
      detailNarrative: {
        text: "NCI lists radiotherapy as an option for selected small localised retroperitoneal seminomas, while a retrospective extragonadal seminoma series reported lower progression-free survival after radiotherapy alone than after chemotherapy.",
        claims: ["egct-radiation", "egct-progression"],
      },
      watchFor: {
        text: "Progression-free survival was lower after radiotherapy alone than after chemotherapy in retrospective extragonadal seminoma data.",
        claims: ["egct-progression"],
      },
    },
    "egct-bep-four": {
      shortName: "4 cycles of BEP (intermediate/poor risk)",
      studyLabel: "SEOM-GG guideline",
      comparisonLabel: "Guideline standard (bleomycin suitable)",
      cardSummary: {
        text: "Four cycles of BEP cover intermediate-risk seminoma and intermediate- or poor-risk retroperitoneal non-seminoma when bleomycin is appropriate.",
        claims: ["egct-bep", "egct-lung"],
      },
      detailNarrative: {
        text: "Under IGCCCG risk grouping, intermediate- or poor-risk disease calls for four cycles of BEP when lung function, age, and surgical plans permit bleomycin.",
        claims: ["egct-bep", "egct-lung"],
      },
      watchFor: {
        text: "Age, lung disease, and anticipated chest surgery weigh against bleomycin.",
        claims: ["egct-lung"],
      },
    },
    "egct-vip": {
      shortName: "4 cycles of VIP (bleomycin unsuitable)",
      studyLabel: "Randomized trial / SEOM-GG",
      comparisonLabel: "vs BEP across germ cell sites",
      cardSummary: {
        text: "Bleomycin-free alternative for intermediate- or poor-risk disease; a randomized trial found similar two-year survival (74% vs 71%) with more blood and urinary side effects.",
        claims: ["egct-vip", "egct-vip-os", "egct-vip-harm"],
      },
      detailNarrative: {
        text: "VIP replaces bleomycin with ifosfamide for intermediate- or poor-risk patients when bleomycin carries unacceptable lung risk. Across advanced germ cell tumours, randomized two-year overall survival was 74% with VIP versus 71% with BEP (not statistically significant).",
        claims: ["egct-vip", "egct-vip-os", "egct-vip-harm"],
      },
      watchFor: {
        text: "Severe blood and urinary side effects were more common with VIP than with BEP in the randomized trial.",
        claims: ["egct-vip-harm"],
      },
    },
    "egct-mediastinal-vip": {
      shortName: "4 cycles of VIP (mediastinal non-seminoma)",
      studyLabel: "Indiana surgical series / SEOM-GG",
      comparisonLabel: "Single-centre surgical cohort",
      cardSummary: {
        text: "Favoured by Indiana specialists when major chest surgery is expected; postoperative ARDS was 2.6% without bleomycin versus 14.8% after bleomycin.",
        claims: ["egct-risk", "egct-thoracic-plan", "egct-respiratory", "egct-thoracic"],
      },
      detailNarrative: {
        text: "Primary mediastinal non-seminoma is always IGCCCG poor risk regardless of blood markers and carries a known association with haematological malignancies (all 17 blood disorders in an international series occurred among 287 mediastinal non-seminoma patients). Indiana specialists favour VIP before expected chest surgery after observing lower postoperative ARDS without bleomycin (2.6% vs 14.8%).",
        claims: ["egct-risk", "egct-thoracic-plan", "egct-respiratory", "egct-thoracic", "egct-blood"],
      },
      watchFor: {
        text: "VIP carries higher severe blood and urinary toxicity than BEP, and teams should also monitor for associated blood disorders.",
        claims: ["egct-vip-harm", "egct-blood"],
      },
    },
    "egct-mediastinal-bep": {
      shortName: "4 cycles of BEP (mediastinal non-seminoma)",
      studyLabel: "Indiana series / SEOM-GG",
      comparisonLabel: "Requires chest-surgery lung review",
      cardSummary: {
        text: "Always poor risk under IGCCCG; discuss BEP only after specialist review of lung and surgical risks because bleomycin is linked to higher postoperative ARDS.",
        claims: ["egct-risk", "egct-bep", "egct-lung", "egct-thoracic-plan"],
      },
      detailNarrative: {
        text: "Because primary mediastinal non-seminoma frequently requires post-chemotherapy thoracic resection and carries an association with blood disorders, specialist review of lung safety and whether VIP should replace bleomycin is essential before starting BEP.",
        claims: ["egct-risk", "egct-bep", "egct-thoracic", "egct-blood", "egct-lung", "egct-thoracic-plan"],
      },
      watchFor: {
        text: "Bleomycin lung injury poses heightened risk before major chest surgery; ask about VIP before treatment begins.",
        claims: ["egct-lung", "egct-thoracic-plan"],
      },
    },
    "egct-observe": {
      shortName: "Assess residual seminoma mass",
      studyLabel: "SEOM-GG guideline",
      comparisonLabel: "Guideline post-chemo pathway",
      cardSummary: {
        text: "Mass size after chemotherapy guides observation versus delayed PET assessment for residual extragonadal seminoma.",
        claims: ["egct-observe"],
      },
      detailNarrative: {
        text: "After chemotherapy for extragonadal seminoma, residual mass size guides whether to observe closely or schedule a delayed PET scan.",
        claims: ["egct-observe"],
      },
    },
    "egct-nodes": {
      shortName: "Resect residual retroperitoneal nodes",
      studyLabel: "SEOM-GG guideline",
      comparisonLabel: "Guideline post-chemo pathway",
      cardSummary: {
        text: "After tumour markers normalise in retroperitoneal non-seminoma, discuss surgical removal of residual nodes at least one centimetre across.",
        claims: ["egct-nodes"],
      },
      detailNarrative: {
        text: "Once serum tumour markers return to normal following chemotherapy for retroperitoneal non-seminoma, guidelines recommend discussing surgical removal of residual lymph nodes measuring at least one centimetre.",
        claims: ["egct-nodes"],
      },
    },
    "egct-thoracic": {
      shortName: "Resect residual mediastinal non-seminoma",
      studyLabel: "Indiana surgical series",
      comparisonLabel: "Single-centre surgical cohort",
      cardSummary: {
        text: "Discuss complete removal of remaining mediastinal non-seminoma masses with an experienced chest surgery team once markers normalise, checking prior bleomycin exposure.",
        claims: ["egct-thoracic", "egct-respiratory", "egct-blood"],
      },
      detailNarrative: {
        text: "Complete surgical removal of residual mediastinal non-seminoma is discussed with experienced thoracic surgeons after chemotherapy. Prior bleomycin exposure was associated with higher postoperative ARDS (14.8% vs 2.6%) in the Indiana series.",
        claims: ["egct-thoracic", "egct-respiratory", "egct-blood"],
      },
      watchFor: {
        text: "Postoperative acute respiratory distress syndrome occurred in 14.8% after bleomycin-containing chemotherapy versus 2.6% after non-bleomycin regimens.",
        claims: ["egct-respiratory"],
      },
    },
    "egct-tip": {
      shortName: "Salvage TIP chemotherapy",
      studyLabel: "SEOM-GG guideline",
      comparisonLabel: "Conventional-dose salvage (TIGER pending)",
      cardSummary: {
        text: "Conventional-dose salvage option after cisplatin therapy; TIGER registry results comparing TIP against high-dose TI-CE are not yet posted.",
        claims: ["egct-tip", "egct-tiger"],
      },
      detailNarrative: {
        text: "TIP is a standard conventional-dose salvage option after prior cisplatin treatment. The TIGER registry had no posted comparative results between TIP and high-dose TI-CE at first salvage.",
        claims: ["egct-tip", "egct-tiger"],
      },
    },
    "egct-veip": {
      shortName: "Salvage VeIP chemotherapy",
      studyLabel: "SEOM-GG guideline",
      comparisonLabel: "Conventional-dose salvage alternative",
      cardSummary: {
        text: "Conventional-dose vinblastine, ifosfamide, and cisplatin salvage alternative for selected patients after cisplatin therapy.",
        claims: ["egct-veip"],
      },
      detailNarrative: {
        text: "VeIP offers a conventional-dose salvage alternative for selected patients depending on prior chemotherapy exposure and side-effect profile.",
        claims: ["egct-veip"],
      },
    },
    "egct-transplant": {
      shortName: "High-dose salvage + stem cell support",
      studyLabel: "SEOM-GG guideline",
      comparisonLabel: "Transplant salvage (TIGER pending)",
      cardSummary: {
        text: "High-dose carboplatin and etoposide with autologous stem cell support is a specialist salvage option; direct TIGER results versus TIP remain unposted.",
        claims: ["egct-transplant", "egct-tiger"],
      },
      detailNarrative: {
        text: "Specialist transplant centres offer high-dose carboplatin and etoposide with autologous stem cell rescue as a salvage pathway, while randomized TIGER results comparing high-dose therapy against TIP remain unposted.",
        claims: ["egct-transplant", "egct-tiger"],
      },
    },
    "egct-mediastinal-transplant": {
      shortName: "High-dose salvage (mediastinal non-seminoma)",
      studyLabel: "Indiana salvage series",
      comparisonLabel: "Single-centre cohort (no control)",
      cardSummary: {
        text: "Two-year overall survival was 35% in the single-centre Indiana salvage series for primary mediastinal non-seminoma, with treatment-related deaths and no control arm.",
        claims: ["egct-transplant", "egct-salvage-os", "egct-salvage-harm", "egct-tiger"],
      },
      detailNarrative: {
        text: "In the Indiana single-centre salvage experience for relapsed primary mediastinal non-seminoma, high-dose carboplatin and etoposide with stem cell support achieved 35% two-year overall survival without a conventional-dose control arm, while TIGER comparative results remain unposted.",
        claims: ["egct-transplant", "egct-salvage-os", "egct-salvage-harm", "egct-tiger"],
      },
      watchFor: {
        text: "Treatment-related deaths occurred in the Indiana high-dose salvage series.",
        claims: ["egct-salvage-harm"],
      },
    },
  },
  visitPrompt: "“Has scrotal ultrasound ruled out a testicular primary, what is my IGCCCG risk group, and should we avoid bleomycin if chest surgery or lung risk is involved?”",
  reviewedOn: "2026-12-20",
};
