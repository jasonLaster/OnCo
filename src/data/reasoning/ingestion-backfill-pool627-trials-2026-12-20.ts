import batch from "../paper-results-fulltext-pool627-trials-2026-12-20.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const designs = {
  finxxAll: {
    slice: "tnbc-residual",
    population: { cancer: "breast-cancer", phase: ["adjuvant-after-primary-surgery"] },
    intervention: ["capecitabine", "docetaxel", "cyclophosphamide", "epirubicin"],
    comparator: ["docetaxel", "cyclophosphamide", "epirubicin", "fluorouracil"],
    comparatorKind: "active",
    regimen: "Adjuvant TX-CEX versus T-CEF for six cycles in early breast cancer",
  },
  finxxTnbc: {
    slice: "tnbc-residual",
    population: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["adjuvant-after-primary-surgery"] },
    intervention: ["capecitabine", "docetaxel", "cyclophosphamide", "epirubicin"],
    comparator: ["docetaxel", "cyclophosphamide", "epirubicin", "fluorouracil"],
    comparatorKind: "active",
    regimen: "Adjuvant TX-CEX versus T-CEF in the triple-negative early breast cancer subgroup",
  },
  illuminateAll: {
    slice: "cll-treatment",
    population: { cancer: "cll", cllLine: ["first-line"], cllFitness: ["older-or-comorbid"] },
    intervention: ["ibrutinib", "obinutuzumab"],
    comparator: ["chlorambucil", "obinutuzumab"],
    comparatorKind: "active",
    regimen: "Continuous ibrutinib plus six cycles of obinutuzumab versus six cycles of chlorambucil plus obinutuzumab",
  },
  illuminateUnmut: {
    slice: "cll-treatment",
    population: { cancer: "cll", cllLine: ["first-line"], cllFitness: ["older-or-comorbid"], cllIghvStatus: ["unmutated"] },
    intervention: ["ibrutinib", "obinutuzumab"],
    comparator: ["chlorambucil", "obinutuzumab"],
    comparatorKind: "active",
    regimen: "Continuous ibrutinib plus obinutuzumab versus chlorambucil plus obinutuzumab in unmutated IGHV CLL",
  },
  illuminateMut: {
    slice: "cll-treatment",
    population: { cancer: "cll", cllLine: ["first-line"], cllFitness: ["older-or-comorbid"], cllIghvStatus: ["mutated"] },
    intervention: ["ibrutinib", "obinutuzumab"],
    comparator: ["chlorambucil", "obinutuzumab"],
    comparatorKind: "active",
    regimen: "Continuous ibrutinib plus obinutuzumab versus chlorambucil plus obinutuzumab in mutated IGHV CLL",
  },
  illuminateIbrSingle: {
    slice: "cll-treatment",
    population: { cancer: "cll", cllLine: ["first-line"], cllFitness: ["older-or-comorbid"] },
    intervention: ["ibrutinib", "obinutuzumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Continuous ibrutinib plus six cycles of obinutuzumab (ibrutinib arm safety follow-up)",
  },
  combiPrimary: {
    slice: "melanoma-io",
    population: { cancer: "melanoma", melanomaPrimary: ["cutaneous"], brafV600: ["mutant"], clinicalStage: ["III", "IV"], phase: ["metastatic-first-line"] },
    intervention: ["spartalizumab", "dabrafenib", "trametinib"],
    comparator: ["dabrafenib", "trametinib"],
    comparatorKind: "active",
    regimen: "Spartalizumab or placebo alongside dabrafenib and trametinib for unresectable or metastatic disease",
  },
  admiralAll: {
    slice: "aml-mds-treatment",
    population: { cancer: "aml", amlSetting: ["relapsed-refractory"], flt3Status: ["itd-positive", "tkd-only"] },
    intervention: ["gilteritinib"],
    comparator: [{ kind: "strategy", id: "salvage-chemotherapy" }],
    comparatorKind: "active",
    regimen: "Oral gilteritinib 120 mg daily versus preselected salvage chemotherapy",
  },
  admiralItd: {
    slice: "aml-mds-treatment",
    population: { cancer: "aml", amlSetting: ["relapsed-refractory"], flt3Status: ["itd-positive"] },
    intervention: ["gilteritinib"],
    comparator: [{ kind: "strategy", id: "salvage-chemotherapy" }],
    comparatorKind: "active",
    regimen: "Oral gilteritinib 120 mg daily versus preselected salvage chemotherapy",
  },
  admiralTkd: {
    slice: "aml-mds-treatment",
    population: { cancer: "aml", amlSetting: ["relapsed-refractory"], flt3Status: ["tkd-only"] },
    intervention: ["gilteritinib"],
    comparator: [{ kind: "strategy", id: "salvage-chemotherapy" }],
    comparatorKind: "active",
    regimen: "Oral gilteritinib 120 mg daily versus preselected salvage chemotherapy",
  },
  admiralGiltSingle: {
    slice: "aml-mds-treatment",
    population: { cancer: "aml", amlSetting: ["relapsed-refractory"], flt3Status: ["itd-positive", "tkd-only"] },
    intervention: ["gilteritinib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Oral gilteritinib 120 mg daily (safety analysis set)",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "tnbc-residual": {
    cohorts: [
      { id: "p627-finxx-itt", trial: "finxx", n: 1495, description: "FinXX intention-to-treat population after excluding five patients (two withdrew consent, three had overt distant metastases at entry)." },
      { id: "p627-finxx-tnbc", trial: "finxx", n: 202, containedIn: "p627-finxx-itt", description: "FinXX triple-negative breast cancer subgroup (ER-negative and PR-negative at 10% cutoff, HER2-negative)." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "cll-treatment": {
    cohorts: [
      { id: "p627-illuminate-itt", trial: "illuminate", n: 229, description: "iLLUMINATE intention-to-treat population (113 ibrutinib plus obinutuzumab, 116 chlorambucil plus obinutuzumab)." },
      { id: "p627-illuminate-highrisk", trial: "illuminate", n: 148, containedIn: "p627-illuminate-itt", description: "iLLUMINATE high-risk subgroup with del(17p), TP53 mutation, del(11q), or unmutated IGHV." },
      { id: "p627-illuminate-ighv-unmut", trial: "illuminate", containedIn: "p627-illuminate-highrisk", description: "iLLUMINATE subgroup: Unmutated IGHV." },
      { id: "p627-illuminate-ighv-mut", trial: "illuminate", containedIn: "p627-illuminate-itt", description: "iLLUMINATE subgroup: Mutated IGHV." },
      { id: "p627-illuminate-ibr", trial: "illuminate", n: 113, containedIn: "p627-illuminate-itt", description: "iLLUMINATE ibrutinib plus obinutuzumab arm." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "melanoma-io": {
    cohorts: [],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "aml-mds-treatment": {
    cohorts: [
      { id: "p627-admiral-flt3-itd", trial: "admiral", containedIn: "aml-admiral", description: "ADMIRAL subgroup: FLT3-ITD mutation." },
      { id: "p627-admiral-flt3-tkd", trial: "admiral", containedIn: "aml-admiral", description: "ADMIRAL subgroup: FLT3-TKD mutation." },
      { id: "p627-admiral-high-int", trial: "admiral", containedIn: "aml-admiral", description: "ADMIRAL subgroup: Preselected for high-intensity salvage chemotherapy." },
      { id: "p627-admiral-low-int", trial: "admiral", containedIn: "aml-admiral", description: "ADMIRAL subgroup: Preselected for low-intensity salvage chemotherapy." },
      { id: "p627-admiral-gilt-safety", trial: "admiral", n: 246, containedIn: "aml-admiral", description: "ADMIRAL gilteritinib safety analysis set (patients who received at least one dose of gilteritinib)." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  finxxOs: "Overall survival was a protocol-scheduled secondary analysis in an open-label trial powered for recurrence-free survival, with no multiplicity adjustment and a lower docetaxel dose in the capecitabine arm.",
  finxxTnbc: "This was an exploratory subgroup analysis without multiplicity adjustment, using a 10% hormone-receptor negativity cutoff, and subgroup interaction tests were not statistically significant.",
  illuminatePfs: "Final analysis used investigator-assessed progression-free survival in an open-label trial without blinded independent review.",
  illuminateSubgroup: "This genomic subgroup comparison is a secondary or exploratory analysis from an open-label trial without multiplicity adjustment.",
  illuminateOs: "Overall survival was immature with medians not reached in either arm, and 43% of chlorambucil-arm participants subsequently received ibrutinib.",
  illuminateResp: "Response and minimal residual disease outcomes were secondary endpoints in an open-label trial.",
  illuminateSafetySingle: "Extended adverse event reporting beyond the primary analysis covered only the ibrutinib plus obinutuzumab arm because control treatment was fixed-duration.",
  illuminateSafetyDeaths: "Adverse event reporting duration was substantially longer in the continuous ibrutinib arm than in the fixed-duration chlorambucil arm.",
  combiPfs: "The trial did not meet its primary progression-free survival endpoint at the prespecified one-sided alpha of 0.025, and the 95% confidence interval crosses no effect.",
  combiSecondary: "Because COMBI-i missed its primary progression-free survival endpoint, overall survival and response endpoints could not be formally tested and are descriptive; a later survival update was subsequently published.",
  combiSafety: "Safety comparisons come from the primary analysis cutoff; dose modifications were more frequent in the spartalizumab arm, reducing dabrafenib and trametinib relative dose intensity.",
  admiralOs: "This 2-year follow-up updated overall survival from the open-label ADMIRAL trial without formal alpha re-allocation.",
  admiralSubgroup: "Subgroup hazard ratios were exploratory without multiplicity adjustment, with small subgroup sizes and no reported subgroup sample counts in the main text.",
  admiralSafetySingle: "Extended adverse-event-of-interest reporting covers only the gilteritinib safety set because most salvage chemotherapy patients discontinued within two cycles.",
} as const;

export const pool627 = definePool({
  pool: 627,
  results: batch,
  designs,
  additions,
  limits,
  rules: {
    applicability(r) {
      const notes: Record<string, string> = {};
      if (r.subgroup && !r.subgroup.prespecified) {
        notes.subgroup = "The report does not state whether this subgroup analysis was prespecified.";
      }
      if ("analysis" in r && r.analysis === "exploratory") {
        notes.analysis = "Exploratory subgroup estimate from a randomised trial without multiplicity adjustment.";
      }
      if ("analysis" in r && r.analysis === "interim") {
        notes.immature = "Interim analysis with immature survival follow-up; further events could change the estimate.";
      }
      if (r.id === "35030011-pfs-hr" || r.id === "35030011-os-hr" || r.id === "35021599-os-hr" || r.id === "35081255-os-flt3-tkd-hr" || r.id === "35081255-os-low-ar-hr") {
        notes.imprecise = "The 95% confidence interval crosses no effect.";
      }
      return notes;
    },
    kind(r) {
      if (r.endpointType === "safety") return "safety";
      if (descriptiveAnalysis(r) || r.groupBasis === "single-group") return "rate";
      if (r.id.startsWith("35030011-") && !r.id.startsWith("35030011-pfs")) return "rate";
      return "effect";
    },
    inference(r) {
      if (r.groupBasis === "single-group") return "rate-description";
      if (r.endpointType === "safety") return "rate-description";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (r) => r.groupBasis === "single-group",
      note: "Single-arm descriptive follow-up without a concurrent control comparison.",
    },
  },
  readings: [
    // FinXX (35020465)
    ["35020465-os-hr", "finxxAll", "overall-survival", "finxxOs",
      "In FinXX for early breast cancer (1,495 intention-to-treat participants), adjuvant TX-CEX versus T-CEF gave a hazard ratio for death of 0.81 (95% confidence interval 0.66 to 0.99; log-rank P = 0.037) at a median follow-up of 15.3 years."],
    ["35020465-os-15yr", "finxxAll", "overall-survival", "finxxOs",
      "In FinXX for early breast cancer (1,495 intention-to-treat participants), estimated 15-year overall survival was 77.6% with TX-CEX and 73.3% with T-CEF."],
    ["35020465-tnbc-os-hr", "finxxTnbc", "overall-survival", "finxxTnbc",
      "In the exploratory FinXX triple-negative early breast cancer subgroup, TX-CEX versus T-CEF gave a hazard ratio for death of 0.59 (95% confidence interval 0.36 to 0.97; log-rank P = 0.051)."],
    ["35020465-tnbc-os-15yr", "finxxTnbc", "overall-survival", "finxxTnbc",
      "In the exploratory FinXX triple-negative early breast cancer subgroup, estimated 15-year overall survival was 74.5% among 93 participants assigned TX-CEX and 64.2% among 109 assigned T-CEF."],
    ["35020465-tnbc-deaths", "finxxTnbc", "overall-survival", "finxxTnbc",
      "In the exploratory FinXX triple-negative early breast cancer subgroup, 24 of 93 (25.8%) participants assigned TX-CEX and 41 of 109 (37.6%) assigned T-CEF died over 15-year follow-up."],

    // iLLUMINATE (35021599)
    ["35021599-pfs-hr", "illuminateAll", "progression-free-survival", "illuminatePfs",
      "In iLLUMINATE for first-line CLL or SLL in older or comorbid patients, ibrutinib plus obinutuzumab reduced progression or death versus chlorambucil plus obinutuzumab (hazard ratio 0.25, 95% confidence interval 0.16 to 0.39; P < 0.0001) at 45 months median follow-up."],
    ["35021599-pfs-median", "illuminateAll", "progression-free-survival", "illuminatePfs",
      "In iLLUMINATE for first-line CLL or SLL, median progression-free survival was not reached (95% confidence interval 49 months to not estimable) among 113 patients on ibrutinib plus obinutuzumab versus 22 months (95% confidence interval 18 to 27) among 116 on chlorambucil plus obinutuzumab."],
    ["35021599-pfs-42m", "illuminateAll", "progression-free-survival", "illuminatePfs",
      "In iLLUMINATE for first-line CLL or SLL, estimated 42-month progression-free survival was 74% among 113 patients assigned ibrutinib plus obinutuzumab and 33% among 116 assigned chlorambucil plus obinutuzumab."],
    ["35021599-pfs-highrisk-hr", "illuminateAll", "progression-free-survival", "illuminateSubgroup",
      "In the iLLUMINATE high-risk CLL subgroup (148 patients with del(17p), TP53 mutation, del(11q), or unmutated IGHV), the progression-free survival hazard ratio for ibrutinib plus obinutuzumab versus chlorambucil plus obinutuzumab was 0.17 (95% confidence interval 0.10 to 0.28; P < 0.0001)."],
    ["35021599-pfs-ighv-unmut-hr", "illuminateUnmut", "progression-free-survival", "illuminateSubgroup",
      "In the iLLUMINATE unmutated IGHV first-line CLL subgroup, the progression-free survival hazard ratio for ibrutinib plus obinutuzumab versus chlorambucil plus obinutuzumab was 0.17 (95% confidence interval 0.10 to 0.29)."],
    ["35021599-pfs-ighv-mut-hr", "illuminateMut", "progression-free-survival", "illuminateSubgroup",
      "In the iLLUMINATE mutated IGHV first-line CLL subgroup, the progression-free survival hazard ratio for ibrutinib plus obinutuzumab versus chlorambucil plus obinutuzumab was 0.20 (95% confidence interval 0.07 to 0.59)."],
    ["35021599-os-hr", "illuminateAll", "overall-survival", "illuminateOs",
      "In iLLUMINATE for first-line CLL or SLL at 45 months median follow-up, overall survival did not differ between ibrutinib plus obinutuzumab and chlorambucil plus obinutuzumab (hazard ratio 1.08, 95% confidence interval 0.60 to 1.97; P = 0.793; interval crosses no effect)."],
    ["35021599-orr", "illuminateAll", "objective-response", "illuminateResp",
      "In iLLUMINATE for first-line CLL or SLL, investigator-assessed overall response occurred in 103 of 113 (91%) patients assigned ibrutinib plus obinutuzumab and 94 of 116 (81%) assigned chlorambucil plus obinutuzumab."],
    ["35021599-cr", "illuminateAll", "complete-response", "illuminateResp",
      "In iLLUMINATE for first-line CLL or SLL, complete response or complete response with incomplete bone marrow recovery occurred in 47 of 113 (42%) patients on ibrutinib plus obinutuzumab versus 20 of 116 (17%) on chlorambucil plus obinutuzumab (P < 0.0001)."],
    ["35021599-umrd", "illuminateAll", "mrd-negativity", "illuminateResp",
      "In iLLUMINATE for first-line CLL or SLL, undetectable minimal residual disease (<0.01% in bone marrow or peripheral blood) occurred in 43 of 113 (38%) patients on ibrutinib plus obinutuzumab versus 29 of 116 (25%) on chlorambucil plus obinutuzumab (P = 0.033)."],
    ["35021599-ae-disc-ibr", "illuminateIbrSingle", "treatment-discontinuation", "illuminateSafetySingle",
      "In iLLUMINATE for first-line CLL or SLL, 26 of 113 (23%) patients treated in the ibrutinib plus obinutuzumab arm discontinued ibrutinib because of adverse events over a median exposure of 42 months."],
    ["35021599-ae-deaths", "illuminateAll", "adverse-event", "illuminateSafetyDeaths",
      "In iLLUMINATE for first-line CLL or SLL, deaths from treatment-emergent adverse events occurred in 14 of 113 patients in the ibrutinib plus obinutuzumab arm and 3 of 116 in the chlorambucil plus obinutuzumab arm."],
    ["35021599-ae-g3-neutropenia", "illuminateIbrSingle", "adverse-event", "illuminateSafetySingle",
      "In iLLUMINATE for first-line CLL or SLL, grade 3 or higher neutropenia occurred in 36% of patients in the ibrutinib plus obinutuzumab arm."],

    // COMBI-i part 3 primary analysis (35030011)
    ["35030011-pfs-hr", "combiPrimary", "progression-free-survival", "combiPfs",
      "In COMBI-i part 3 for first-line BRAF V600-mutant advanced melanoma (532 patients), spartalizumab plus dabrafenib and trametinib versus placebo plus dabrafenib and trametinib gave a progression-free survival hazard ratio of 0.82 (95% confidence interval 0.66 to 1.03; one-sided P = 0.042, nonsignificant)."],
    ["35030011-pfs-median", "combiPrimary", "progression-free-survival", "combiPfs",
      "In COMBI-i part 3 for first-line BRAF V600-mutant advanced melanoma, median progression-free survival was 16.2 months (95% confidence interval 12.7 to 23.9) among 267 patients on spartalizumab versus 12.0 months (95% confidence interval 10.2 to 15.4) among 265 on placebo alongside dabrafenib and trametinib."],
    ["35030011-pfs-24m", "combiPrimary", "progression-free-survival", "combiPfs",
      "In COMBI-i part 3 for first-line BRAF V600-mutant advanced melanoma, estimated 24-month progression-free survival was 44% (95% confidence interval 37 to 50) among 267 patients on spartalizumab versus 36% (95% confidence interval 30 to 42) among 265 on placebo alongside dabrafenib and trametinib."],
    ["35030011-os-hr", "combiPrimary", "overall-survival", "combiSecondary",
      "In the COMBI-i part 3 interim analysis for first-line BRAF V600-mutant advanced melanoma (532 patients), spartalizumab versus placebo alongside dabrafenib and trametinib gave an overall survival hazard ratio of 0.79 (95% confidence interval 0.59 to 1.05; interval crosses no effect)."],
    ["35030011-os-24m", "combiPrimary", "overall-survival", "combiSecondary",
      "In the COMBI-i part 3 interim analysis for first-line BRAF V600-mutant advanced melanoma, estimated 24-month overall survival was 68% (95% confidence interval 61 to 73) among 267 patients on spartalizumab and 62% (95% confidence interval 55 to 67) among 265 on placebo alongside dabrafenib and trametinib."],
    ["35030011-orr", "combiPrimary", "objective-response", "combiSecondary",
      "In COMBI-i part 3 for first-line BRAF V600-mutant advanced melanoma, objective response occurred in 183 of 267 (69%; 95% confidence interval 62.6 to 74.1) patients on spartalizumab and 170 of 265 (64%; 95% confidence interval 58.1 to 69.9) on placebo alongside dabrafenib and trametinib."],
    ["35030011-cr", "combiPrimary", "complete-response", "combiSecondary",
      "In COMBI-i part 3 for first-line BRAF V600-mutant advanced melanoma, complete response occurred in 53 of 267 (20%; 95% confidence interval 15.2 to 25.1) patients on spartalizumab and 47 of 265 (18%; 95% confidence interval 13.3 to 22.9) on placebo alongside dabrafenib and trametinib."],
    ["35030011-ae-g3-any", "combiPrimary", "adverse-event", "combiSafety",
      "In COMBI-i part 3 for first-line BRAF V600-mutant advanced melanoma, grade 3 or higher adverse events of any causality occurred in 188 of 267 (70%) patients on spartalizumab and 151 of 264 (57%) on placebo alongside dabrafenib and trametinib."],
    ["35030011-trae-g3", "combiPrimary", "adverse-event", "combiSafety",
      "In COMBI-i part 3 for first-line BRAF V600-mutant advanced melanoma, grade 3 or higher treatment-related adverse events occurred in 146 of 267 (55%) patients on spartalizumab and 88 of 264 (33%) on placebo alongside dabrafenib and trametinib."],
    ["35030011-trae-disc-all", "combiPrimary", "treatment-discontinuation", "combiSafety",
      "In COMBI-i part 3 for first-line BRAF V600-mutant advanced melanoma, permanent discontinuation of all three study drugs due to treatment-related adverse events occurred in 33 of 267 (12%) patients on spartalizumab and 21 of 264 (8%) on placebo alongside dabrafenib and trametinib."],
    ["35030011-ae-disc-any", "combiPrimary", "treatment-discontinuation", "combiSafety",
      "In COMBI-i part 3 for first-line BRAF V600-mutant advanced melanoma, discontinuation because of adverse events occurred in 51 of 267 (19%) patients on spartalizumab and 23 of 265 (9%) on placebo alongside dabrafenib and trametinib."],

    // ADMIRAL 2-year follow-up (35081255)
    ["35081255-os-hr", "admiralAll", "overall-survival", "admiralOs",
      "In the 2-year ADMIRAL follow-up for relapsed or refractory FLT3-mutated AML (37.1 months median follow-up), gilteritinib versus salvage chemotherapy gave a hazard ratio for death of 0.665 (95% confidence interval 0.518 to 0.853; two-sided P = 0.0013)."],
    ["35081255-os-median", "admiralAll", "overall-survival", "admiralOs",
      "In the 2-year ADMIRAL follow-up for relapsed or refractory FLT3-mutated AML, median overall survival remained 9.3 months with gilteritinib and 5.6 months with salvage chemotherapy."],
    ["35081255-os-2yr", "admiralAll", "overall-survival", "admiralOs",
      "In the 2-year ADMIRAL follow-up for relapsed or refractory FLT3-mutated AML, estimated 2-year overall survival was 20.6% (95% confidence interval 15.8 to 26.0) among 247 patients assigned gilteritinib and 14.2% (95% confidence interval 8.3 to 21.6) among 124 assigned salvage chemotherapy."],
    ["35081255-os-flt3-itd-hr", "admiralItd", "overall-survival", "admiralSubgroup",
      "In the ADMIRAL extended follow-up FLT3-ITD subgroup, gilteritinib versus salvage chemotherapy gave a hazard ratio for death of 0.662 (95% confidence interval 0.511 to 0.858)."],
    ["35081255-os-flt3-tkd-hr", "admiralTkd", "overall-survival", "admiralSubgroup",
      "In the ADMIRAL extended follow-up FLT3-TKD subgroup, gilteritinib versus salvage chemotherapy gave a hazard ratio for death of 0.684 (95% confidence interval 0.301 to 1.552; interval crosses no effect)."],
    ["35081255-os-high-ar-hr", "admiralItd", "overall-survival", "admiralSubgroup",
      "In the ADMIRAL extended follow-up high FLT3-ITD allelic ratio subgroup, gilteritinib versus salvage chemotherapy gave a hazard ratio for death of 0.519 (95% confidence interval 0.363 to 0.742)."],
    ["35081255-os-low-ar-hr", "admiralItd", "overall-survival", "admiralSubgroup",
      "In the ADMIRAL extended follow-up low FLT3-ITD allelic ratio subgroup, gilteritinib versus salvage chemotherapy gave a hazard ratio for death of 0.821 (95% confidence interval 0.563 to 1.197; interval crosses no effect)."],
    ["35081255-os-high-int-hr", "admiralAll", "overall-survival", "admiralSubgroup",
      "In the ADMIRAL extended follow-up subgroup preselected for high-intensity chemotherapy, gilteritinib versus salvage chemotherapy gave a hazard ratio for death of 0.697 (95% confidence interval 0.507 to 0.958)."],
    ["35081255-os-low-int-hr", "admiralAll", "overall-survival", "admiralSubgroup",
      "In the ADMIRAL extended follow-up subgroup preselected for low-intensity chemotherapy, gilteritinib versus salvage chemotherapy gave a hazard ratio for death of 0.584 (95% confidence interval 0.399 to 0.857)."],
    ["35081255-ae-disc-all", "admiralGiltSingle", "treatment-discontinuation", "admiralSafetySingle",
      "In the ADMIRAL extended follow-up for relapsed or refractory FLT3-mutated AML, 31 of 246 (13%) patients in the gilteritinib safety set discontinued gilteritinib because of adverse events."],
    ["35081255-ae-interest-serious", "admiralGiltSingle", "adverse-event", "admiralSafetySingle",
      "In the ADMIRAL extended follow-up for relapsed or refractory FLT3-mutated AML, serious adverse events of interest occurred in 50 of 246 (20.3%) patients in the gilteritinib safety set."],
    ["35081255-ae-interest-disc", "admiralGiltSingle", "treatment-discontinuation", "admiralSafetySingle",
      "In the ADMIRAL extended follow-up for relapsed or refractory FLT3-mutated AML, 13 of 246 (5.3%) patients in the gilteritinib safety set discontinued gilteritinib because of adverse events of interest."],
  ],
});
