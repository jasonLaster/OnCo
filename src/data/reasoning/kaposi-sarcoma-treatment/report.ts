import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Kaposi Sarcoma across Epidemiologic Subtypes.
 * Covers HIV-associated (limited and extensive), transplant-related, and classic/endemic Kaposi sarcoma.
 */
export const report: DecisionReportNarrative = {
  decisionId: "kaposi-sarcoma-decision",
  questionTitle: "Which Kaposi sarcoma treatment fits your subtype, stage, and immune status?",
  lede: {
    text: "Kaposi sarcoma care starts with the underlying clinical subtype: antiretroviral therapy anchors limited HIV-associated disease while liposomal doxorubicin or paclitaxel lead extensive HIV disease; transplant-related disease centres on reducing or switching immunosuppression; and classic or endemic disease relies on local care, guideline chemotherapy, or single-arm immune agents.",
    claims: ["ks-edf-aids", "ks-cianfrocca-os", "ks-edf-transplant-taper", "ks-edf-local"],
  },
  optionGroups: [
    {
      id: "hiv-limited-t0",
      label: "HIV-associated limited (T0) disease starting ART",
      summary: "Comparing antiretroviral therapy alone against adding immediate oral etoposide.",
      options: ["ks-art-alone", "ks-art-immediate-etoposide"],
    },
    {
      id: "hiv-extensive-systemic",
      label: "HIV-associated extensive (T1) or persisting disease",
      summary: "Direct randomized trials comparing liposomal doxorubicin, paclitaxel, liposomal daunorubicin, bleomycin-vincristine, and oral etoposide alongside ART.",
      options: [
        "ks-art-pld",
        "ks-art-paclitaxel",
        "ks-art-liposomal-daunorubicin",
        "ks-art-bleomycin-vincristine",
        "ks-art-oral-etoposide",
      ],
    },
    {
      id: "transplant-related",
      label: "Transplant-related Kaposi sarcoma",
      summary: "Carefully reducing anti-rejection therapy or switching kidney-transplant recipients to sirolimus under transplant-team guidance.",
      options: ["ks-immunosuppression-reduction", "ks-sirolimus-switch"],
    },
    {
      id: "classic-endemic-and-immune",
      label: "Classic, endemic, and immune-modulating options",
      summary: "Local therapy for limited lesions, guideline liposomal doxorubicin or paclitaxel for extensive disease, and single-arm trials of pomalidomide or checkpoint inhibitors.",
      options: [
        "ks-local-therapy",
        "ks-classic-pld",
        "ks-classic-paclitaxel",
        "ks-pomalidomide",
        "ks-pembrolizumab",
        "ks-nivolumab-ipilimumab",
      ],
    },
  ],
  comparabilityHeadline: "Five randomized comparisons exist in HIV-associated Kaposi sarcoma; transplant-related, classic, endemic, and immune-agent pathways have no randomized head-to-head trials.",
  comparabilityNarrative: {
    text: "In HIV-associated Kaposi sarcoma, randomized trials compared ART alone vs immediate oral etoposide (ACTG A5264), liposomal doxorubicin vs paclitaxel (E1D96: 2-year OS 78% vs 79%) and vs bleomycin-vincristine, and paclitaxel vs bleomycin-vincristine or oral etoposide (ACTG A5263). By contrast, searches found no randomized trials for switching transplant immunosuppression, no randomized chemotherapy trials in classic or endemic disease, and no randomized comparisons of pomalidomide, pembrolizumab, or nivolumab plus ipilimumab.",
    claims: [
      "ks-a5264-response",
      "ks-cianfrocca-os",
      "ks-a5263-bv-pfs",
      "ks-no-transplant-rct",
      "ks-no-classic-systemic-rct",
      "ks-no-immune-drug-rct",
    ],
  },
  options: {
    "ks-art-alone": {
      shortName: "ART alone (limited T0 HIV-KS)",
      studyLabel: "ACTG A5264 & KAART",
      comparisonLabel: "Head-to-head vs ART + immediate etoposide",
      cardSummary: {
        text: "European guidelines put antiretroviral therapy first; in ACTG A5264, response at week 48 did not differ with ART alone versus immediate etoposide (30% vs 32.5%), and 12-month survival in KAART was 77% with no gap.",
        claims: ["ks-edf-aids", "ks-a5264-response", "ks-kaart-os"],
      },
      detailNarrative: {
        text: "Starting antiretroviral therapy alone avoids early chemotherapy toxicity in limited T0 disease without sacrificing week 48 response or 12-month overall survival, though adding chemotherapy produced more responses at 12 months in KAART (66% vs 39%) and immediate etoposide gave a nondurable early delay in progression.",
        claims: ["ks-edf-aids", "ks-a5264-response", "ks-kaart-os", "ks-kaart-response", "ks-a5264-progression"],
      },
    },
    "ks-art-immediate-etoposide": {
      shortName: "ART + immediate oral etoposide (T0)",
      studyLabel: "ACTG A5264",
      comparisonLabel: "Head-to-head vs ART alone",
      cardSummary: {
        text: "Delayed early progression in ACTG A5264, but authors described the benefit as nondurable and response at week 48 did not differ from waiting (32.5% vs 30%).",
        claims: ["ks-a5264-progression", "ks-a5264-response"],
      },
      detailNarrative: {
        text: "Immediate oral etoposide alongside antiretroviral therapy did not outperform deferred etoposide by week 48 in limited HIV-associated Kaposi sarcoma.",
        claims: ["ks-a5264-progression", "ks-a5264-response"],
      },
    },
    "ks-art-pld": {
      shortName: "ART + liposomal doxorubicin",
      studyLabel: "E1D96, Northfelt & Stewart",
      comparisonLabel: "Head-to-head vs Paclitaxel & BV",
      cardSummary: {
        text: "Guideline first-line drug for extensive disease; beat BV on response (58.7% vs 23.3%) and matched paclitaxel on 2-year OS (78% vs 79%) with lower grade 3–5 toxicity (66% vs 84%).",
        claims: ["ks-edf-systemic-pld", "ks-stewart-orr", "ks-cianfrocca-os", "ks-cianfrocca-toxicity"],
      },
      detailNarrative: {
        text: "Pegylated liposomal doxorubicin outperformed older multi-drug combinations (ABV 45.9% vs 24.8%; BV 58.7% vs 23.3%) and ART alone (76% vs 20% at 48 weeks) in HIV-associated Kaposi sarcoma, and showed comparable 2-year survival to paclitaxel in E1D96. US labelling covers use after prior chemotherapy failure or intolerance.",
        claims: ["ks-northfelt-orr", "ks-stewart-orr", "ks-martin-response", "ks-cianfrocca-os", "ks-us-doxil-indication"],
      },
      watchFor: {
        text: "Carries boxed warnings for heart damage (cardiotoxicity) and serious infusion reactions.",
        claims: ["ks-doxil-cardiac-infusion"],
      },
    },
    "ks-art-paclitaxel": {
      shortName: "ART + paclitaxel",
      studyLabel: "E1D96 & ACTG A5263",
      comparisonLabel: "Head-to-head vs PLD, BV & etoposide",
      cardSummary: {
        text: "Guideline first-line alternative with comparable response (56% vs 46%), PFS (17.5 vs 12.2 months), and 2-year OS (79% vs 78%) to liposomal doxorubicin, and higher 48-week PFS than BV (64% vs 44%) or oral etoposide (50% vs 20%).",
        claims: ["ks-edf-systemic-paclitaxel", "ks-cianfrocca-orr", "ks-cianfrocca-pfs", "ks-cianfrocca-os", "ks-a5263-bv-pfs", "ks-a5263-etop-pfs"],
      },
      detailNarrative: {
        text: "Paclitaxel is an established first-line systemic option for extensive HIV-associated Kaposi sarcoma and proved clearly more effective than bleomycin-vincristine and oral etoposide in resource-limited ACTG A5263, while matching liposomal doxorubicin on efficacy in E1D96.",
        claims: ["ks-edf-systemic-paclitaxel", "ks-cianfrocca-os", "ks-a5263-bv-pfs", "ks-a5263-etop-pfs"],
      },
      watchFor: {
        text: "Grade 3–5 toxicity reached 84% vs 66% on liposomal doxorubicin in E1D96, and the label contraindicates starting paclitaxel when baseline neutrophils are below 1000.",
        claims: ["ks-cianfrocca-toxicity", "ks-paclitaxel-neutrophil"],
      },
    },
    "ks-art-liposomal-daunorubicin": {
      shortName: "ART + liposomal daunorubicin",
      studyLabel: "Gill et al. RCT",
      comparisonLabel: "vs ABV chemotherapy",
      cardSummary: {
        text: "Matched ABV on response (25% vs 28%) and median survival (369 vs 342 days) with more grade 4 neutropenia; US FDA approval of DaunoXome was withdrawn in December 2021.",
        claims: ["ks-gill-orr", "ks-gill-os", "ks-gill-neutropenia", "ks-daunoxome-us-withdrawn"],
      },
      detailNarrative: {
        text: "Liposomal daunorubicin showed similar efficacy to doxorubicin, bleomycin, and vincristine with more severe neutropenia, and the tested product DaunoXome is no longer marketed or approved in the United States.",
        claims: ["ks-gill-orr", "ks-gill-os", "ks-gill-neutropenia", "ks-daunoxome-us-withdrawn"],
      },
    },
    "ks-art-bleomycin-vincristine": {
      shortName: "ART + bleomycin and vincristine",
      studyLabel: "Stewart & ACTG A5263",
      comparisonLabel: "Head-to-head vs PLD & Paclitaxel",
      cardSummary: {
        text: "Had lower 48-week progression-free survival than paclitaxel (44% vs 64%), fewer responses than liposomal doxorubicin (23.3% vs 58.7%), more adverse-event discontinuations (26.7% vs 10.7%), and pulmonary fibrosis risk.",
        claims: ["ks-a5263-bv-pfs", "ks-stewart-orr", "ks-stewart-discontinuation", "ks-bleomycin-lung"],
      },
      detailNarrative: {
        text: "Direct randomized trials showed bleomycin plus vincristine was less effective and harder to tolerate than liposomal doxorubicin or paclitaxel, and bleomycin carries a risk of lung scarring.",
        claims: ["ks-a5263-bv-pfs", "ks-stewart-orr", "ks-stewart-discontinuation", "ks-bleomycin-lung"],
      },
    },
    "ks-art-oral-etoposide": {
      shortName: "ART + oral etoposide (advanced T1)",
      studyLabel: "ACTG A5263",
      comparisonLabel: "Head-to-head vs ART + Paclitaxel",
      cardSummary: {
        text: "Achieved far lower 48-week progression-free survival than paclitaxel in advanced HIV-associated Kaposi sarcoma (20% vs 50%).",
        claims: ["ks-a5263-etop-pfs"],
      },
      detailNarrative: {
        text: "In ACTG A5263 for advanced T1 disease, oral etoposide was substantially less effective than intravenous paclitaxel alongside antiretroviral therapy.",
        claims: ["ks-a5263-etop-pfs"],
      },
    },
    "ks-pomalidomide": {
      shortName: "Oral pomalidomide",
      studyLabel: "NCI Phase 2 cohort",
      comparisonLabel: "Single-arm (no control arm)",
      cardSummary: {
        text: "Produced a 71% response rate and 10.2 months median PFS across HIV-positive and HIV-negative patients in a single-arm study, with US approval (accelerated without HIV); grade 3 neutropenia occurred in 50%.",
        claims: ["ks-pom-orr", "ks-pom-pfs", "ks-us-pomalidomide-indication", "ks-pom-neutropenia"],
      },
      detailNarrative: {
        text: "Pomalidomide offers an oral immune-modulating option for persisting HIV-associated or extensive classic/endemic Kaposi sarcoma, though evidence comes from a single-arm trial with no randomized comparison against other systemic drugs.",
        claims: ["ks-pom-orr", "ks-pom-pfs", "ks-us-pomalidomide-indication", "ks-no-immune-drug-rct"],
      },
      watchFor: {
        text: "Grade 3 neutropenia affected 50% of participants, and pomalidomide must never be taken during pregnancy.",
        claims: ["ks-pom-neutropenia", "ks-pomalidomide-pregnancy"],
      },
    },
    "ks-immunosuppression-reduction": {
      shortName: "Reduce anti-rejection medicines",
      studyLabel: "EDF European guideline",
      comparisonLabel: "Guideline pathway (no RCT)",
      cardSummary: {
        text: "European guidelines describe gradually tapering immunosuppression after transplantation under transplant-team supervision; no randomized trial tests immunosuppression switching for established post-transplant KS.",
        claims: ["ks-edf-transplant-taper", "ks-no-transplant-rct"],
      },
      detailNarrative: {
        text: "Lowering immune suppression addresses the root driver of transplant-related Kaposi sarcoma while balancing graft rejection risk, based on guideline consensus rather than randomized trials.",
        claims: ["ks-edf-transplant-taper", "ks-no-transplant-rct"],
      },
    },
    "ks-sirolimus-switch": {
      shortName: "Switch to sirolimus (kidney transplant)",
      studyLabel: "Stallone series & EDF guideline",
      comparisonLabel: "Small single-arm series",
      cardSummary: {
        text: "European guidelines describe switching to an mTOR inhibitor, and skin lesions cleared by 3 months in 15 of 15 kidney transplant recipients in an uncontrolled series; not recommended after liver or lung transplant.",
        claims: ["ks-edf-transplant-mtor", "ks-stallone-remission", "ks-sirolimus-graft"],
      },
      detailNarrative: {
        text: "Replacing calcineurin inhibitors with sirolimus after kidney transplantation achieved complete cutaneous clearing in a small series without a control group, while carrying an immunosuppression boxed warning and no randomized proof.",
        claims: ["ks-edf-transplant-mtor", "ks-stallone-remission", "ks-sirolimus-immunosuppression", "ks-no-transplant-rct"],
      },
      watchFor: {
        text: "Carries a boxed warning for infection and malignancies and is not recommended after liver or lung transplant.",
        claims: ["ks-sirolimus-immunosuppression", "ks-sirolimus-graft"],
      },
    },
    "ks-local-therapy": {
      shortName: "Local lesion-directed therapy",
      studyLabel: "EDF European guideline",
      comparisonLabel: "Guideline pathway (no RCT)",
      cardSummary: {
        text: "Listed by the European guideline for localised classic or endemic lesions, noting that local options have not been compared in randomized trials.",
        claims: ["ks-edf-local"],
      },
      detailNarrative: {
        text: "When classic or endemic Kaposi sarcoma involves only a few localised lesions, guideline practice supports targeted local therapies despite the absence of randomized comparative trials.",
        claims: ["ks-edf-local"],
      },
    },
    "ks-classic-pld": {
      shortName: "Liposomal doxorubicin (classic/endemic)",
      studyLabel: "EDF European guideline",
      comparisonLabel: "Guideline pathway (no RCT)",
      cardSummary: {
        text: "Named by European guidelines as a first-line systemic drug for extensive classic or endemic disease (and recommended first in younger classic patients), though no randomized trial exists in classic or endemic KS.",
        claims: ["ks-edf-systemic-pld", "ks-edf-classic-pld", "ks-no-classic-systemic-rct"],
      },
      detailNarrative: {
        text: "Guideline support for liposomal doxorubicin in extensive classic or endemic Kaposi sarcoma extrapolates from HIV-associated trials and clinical series, alongside boxed warnings for heart damage and infusion reactions.",
        claims: ["ks-edf-systemic-pld", "ks-edf-classic-pld", "ks-doxil-cardiac-infusion", "ks-no-classic-systemic-rct"],
      },
      watchFor: {
        text: "Boxed warnings cover heart damage and serious infusion reactions.",
        claims: ["ks-doxil-cardiac-infusion"],
      },
    },
    "ks-classic-paclitaxel": {
      shortName: "Paclitaxel (classic/endemic)",
      studyLabel: "EDF European guideline",
      comparisonLabel: "Guideline pathway (no RCT)",
      cardSummary: {
        text: "Named alongside liposomal doxorubicin by European guidelines for extensive classic or endemic disease, with no randomized trial in classic or endemic KS.",
        claims: ["ks-edf-systemic-paclitaxel", "ks-no-classic-systemic-rct"],
      },
      detailNarrative: {
        text: "Paclitaxel serves as a guideline first-line systemic option for extensive classic or endemic Kaposi sarcoma despite the lack of randomized trials specific to non-HIV subtypes.",
        claims: ["ks-edf-systemic-paclitaxel", "ks-no-classic-systemic-rct"],
      },
    },
    "ks-pembrolizumab": {
      shortName: "Pembrolizumab (classic/endemic)",
      studyLabel: "KAPKEY Phase 2",
      comparisonLabel: "Single-arm (no control arm)",
      cardSummary: {
        text: "Achieved a 71% response rate in classic or endemic disease in a single-arm study, with treatment-related adverse events in 13 of 17 participants and organ-rejection risk in transplant recipients.",
        claims: ["ks-delyon-orr", "ks-delyon-ae", "ks-pembrolizumab-transplant"],
      },
      detailNarrative: {
        text: "In extensive classic or endemic Kaposi sarcoma, single-arm pembrolizumab showed high activity without a randomized comparator, and checkpoint inhibition carries graft-rejection warnings if a patient has a transplanted organ.",
        claims: ["ks-delyon-orr", "ks-delyon-ae", "ks-pembrolizumab-transplant", "ks-no-immune-drug-rct"],
      },
      watchFor: {
        text: "Treatment-related side effects affected 13 of 17 patients, and pembrolizumab can trigger rejection of a transplanted organ.",
        claims: ["ks-delyon-ae", "ks-pembrolizumab-transplant"],
      },
    },
    "ks-nivolumab-ipilimumab": {
      shortName: "Nivolumab + ipilimumab (pretreated classic)",
      studyLabel: "Zer et al. Phase 2",
      comparisonLabel: "Single-arm (no control arm)",
      cardSummary: {
        text: "Reported an 87% response rate and 76.5% 6-month progression-free survival (58.8% at 12 months) in previously treated classic KS, with grade 3–4 adverse events in 22% and organ-rejection risk.",
        claims: ["ks-zer-orr", "ks-zer-pfs6", "ks-zer-ae", "ks-nivolumab-transplant"],
      },
      detailNarrative: {
        text: "Dual checkpoint blockade achieved high response rates in a small single-arm cohort of progressive previously treated classic Kaposi sarcoma, with no randomized comparison against chemotherapy or single-agent immune therapy.",
        claims: ["ks-zer-orr", "ks-zer-pfs6", "ks-zer-ae", "ks-no-immune-drug-rct"],
      },
      watchFor: {
        text: "Grade 3–4 adverse events occurred in 22% (4 patients), and nivolumab carries an organ/graft rejection warning.",
        claims: ["ks-zer-ae", "ks-nivolumab-transplant"],
      },
    },
  },
  visitPrompt: "“Which Kaposi sarcoma subtype and extent do I have—and how do we balance antiretroviral or transplant-medicine adjustments against systemic chemotherapy or immune therapy risks?”",
  reviewedOn: "2026-12-20",
};
