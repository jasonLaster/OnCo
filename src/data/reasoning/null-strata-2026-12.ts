import type { ClaimInput, EvidenceLine } from "@/lib/reasoning/argument";

/**
 * Reviewed subgroups within the cited comparison. A crossing interval limits how far the headline can be
 * generalised. It does not establish absence of benefit or a difference in effect between groups.
 * Keep the pairs explicit: a shared trial and matching structured fields can also join disjoint populations
 * (e.g. node-positive and node-negative APHINITY), different endpoints or two records of one estimate.
 */
const subgroup = "The record does not establish that this subgroup was specified in advance.";
const exploratory = "This exploratory analysis cannot establish that the treatment effect differs between groups.";
const postHoc = "The researchers chose this analysis after the fact. A difference between groups remains uncertain.";
const immature = "This estimate comes from an interim analysis or a group with limited follow-up. Further events could change it.";
const keynoteStage = "KEYNOTE-355 included unresectable local disease as well as metastatic disease.";
const keynoteAssay = "The regional analysis uses the same 22C3 test and the same combined positive score threshold of 10.";
const impassionAssay = "The same 22C3 test was read at a combined positive score of 10 here, within the group scoring at least 1.";
const lotus = "The same paclitaxel comparison is restricted here to tumours with low PTEN.";
const timeOrigin = "The subgroup record does not specify when follow-up began. The main analysis counts from randomisation.";
const driverAlteration = "The stage subgroup does not separately report patients without EGFR or ALK alterations.";
const recurrentStage = "CheckMate 9LA included recurrent as well as stage IV disease.";
const intervention = "This estimate concerns abemaciclib alone among the three drugs in the claim.";
const monarchSchedule = "The subgroup report describes the same addition of abemaciclib to endocrine therapy without specifying duration in the regimen label.";
const monarchCohort = "This cohort comes from the same monarchE comparison. Its record does not specify the treatment schedule.";
const advancedStage = "The advanced disease subgroup does not isolate stage IV disease.";
const phase = "MONARCH 2 also included patients who relapsed during or soon after adjuvant endocrine therapy, before receiving endocrine therapy for advanced disease.";
const acis = "Both descriptions refer to adding apalutamide or placebo to abiraterone and prednisone during androgen deprivation.";
const melanomaPrimary = "The trial also enrolled people with mucosal melanoma.";
const cancer = "This is the marginal zone lymphoma component of the pooled AUGMENT result. It gives no separate estimate for follicular lymphoma.";
const flSetting = "The prior treatment categories for follicular lymphoma do not describe this marginal zone subgroup.";
const flRituximab = "AUGMENT excluded rituximab-refractory disease in both lymphomas. This estimate is for marginal zone lymphoma only.";
const response = "Surgery showed how much cancer remained after treatment. Treatment can affect that grouping, so the groups may differ even after randomisation.";
const cycles = "The number of cycles received was determined after randomisation. Health and treatment tolerance can affect how many cycles a person completes.";
const laterTherapy = "Who received later therapy depended on what happened after randomisation. These groups can differ in prognosis.";
const hormones = "Hormone use during follow-up was not randomly assigned. Comparing patients selected this way can introduce bias.";

const alpineChina = "Only 30 people were in this subgroup. Its estimate points the same way as the main result, so the wide interval reflects the small number and does not contradict it.";
const alpineReader = "This line uses a different reader of scans from the claim.";
const alpineCovid = "The Chinese report did not repeat the analysis that set aside deaths from COVID-19.";
const cm76kStage = "This group includes both stage IIB and stage IIC disease. No separate estimate for each stage is recorded here.";
const gistExon11 = "Only 31 people were in this subgroup. Its estimate also favours three years, so the interval reflects the small number and does not contradict the main result.";

function stratum(result: string, group: string, applicability: Record<string, string>, detail?: string): EvidenceLine {
  return {
    result, direction: "disputes", inference: "randomized-subgroup", applicability,
    overlapNote: [group + ".", "These patients also contribute to the trial comparison. The interval includes no difference.", detail].filter(Boolean).join(" "),
  };
}

// Each entry names the supporting result so a change to the claim cannot silently orphan its subgroup lines.
const additions: [claim: string, supporting: string, lines: EvidenceLine[]][] = [
  ["31785830-hr-0-claim", "31785830-hr-0", [
    stratum("31785830-hr-3", "SECRAB participants receiving CMF", { subgroup },
      "The trial found no evidence that the local recurrence effect varied by chemotherapy regimen."),
  ]],
  ["41115255-os-claim", "41115255-os", [
    stratum("41115255-os-postmenopausal", "Postmenopausal women", { subgroup },
      "The overall survival hazard ratio in this group does not clearly favour carboplatin. The primary event-free survival comparison was inconclusive and subgroup tests were nominal."),
  ]],

  ["41365333-dfs-claim", "41365333-dfs", [
    stratum("41365333-dfs-young", "Age at most 50 years", { subgroup, analysis: exploratory }, "The disease-free survival hazard ratio points in the opposite direction from the overall estimate."),
    stratum("41365333-dfs-zero", "HER2-zero disease", { subgroup, analysis: exploratory }, "The disease-free survival hazard ratio is nearer to one than the overall estimate."),
  ]],
  ["41173494-til-claim", "41173494-til", [
    stratum("41173494-ec", "Higher endothelial cell density in the cancer area after resistance", { subgroup, analysis: postHoc },
      "ATTLAS examined a different marker in the same tissue cohort. The two groups may overlap, and this comparison cannot show whether the markers predict different treatment effects."),
  ]],

  // IKEMA compared drugs within each relapse group. The sibling strata limit generalisation
  // and do not test whether the treatment effect changes with the timing of relapse.
  ["37584290-early-last-pfs-claim", "37584290-early-last-pfs", [
    stratum("37584290-late-last-pfs", "Late relapse with disease refractory to the last regimen", { subgroup, analysis: postHoc }, "These patients are separate from the early relapse group."),
  ]],
  ["37584290-late-pfs-claim", "37584290-late-pfs", [
    stratum("37584290-early-pfs", "Early relapse", { subgroup, analysis: postHoc }, "These patients are separate from the late relapse group."),
    stratum("37584290-early-drug-pfs", "Early relapse with disease refractory to an immunomodulatory agent or a proteasome inhibitor", { subgroup, analysis: postHoc }, "This subset also contributes to the early relapse estimate."),
    stratum("37584290-late-last-pfs", "Late relapse with disease refractory to the last regimen", { subgroup, analysis: postHoc }, "This subset also contributes to the late relapse estimate."),
    stratum("37584290-late-drug-pfs", "Late relapse with disease refractory to an immunomodulatory agent or a proteasome inhibitor", { subgroup, analysis: postHoc }, "This subset also contributes to the late relapse estimate."),
  ]],
  ["37156782-pfs-hr-claim", "37156782-pfs-hr", [
    stratum("37584290-early-pfs", "Early relapse", { subgroup, analysis: postHoc, timeOrigin: "The subgroup paper does not state the progression-free survival time origin." }, "Post hoc relapse-timing subset of the IKEMA ITT population; the interval crosses no difference."),
    stratum("37584290-early-drug-pfs", "Early relapse with disease refractory to an immunomodulatory agent or a proteasome inhibitor", { subgroup, analysis: postHoc, timeOrigin: "The subgroup paper does not state the progression-free survival time origin." }, "Post hoc subset of the IKEMA ITT population; the interval crosses no difference."),
    stratum("37584290-late-last-pfs", "Late relapse with disease refractory to the last regimen", { subgroup, analysis: postHoc, timeOrigin: "The subgroup paper does not state the progression-free survival time origin." }, "Post hoc subset of the IKEMA ITT population; the interval crosses no difference."),
    stratum("37584290-late-drug-pfs", "Late relapse with disease refractory to an immunomodulatory agent or a proteasome inhibitor", { subgroup, analysis: postHoc, timeOrigin: "The subgroup paper does not state the progression-free survival time origin." }, "Post hoc subset of the IKEMA ITT population; the interval crosses no difference."),
  ]],

  ["p524-liver-pfs-claim", "p524-liver-pfs", [
    stratum("p524-b7-pfs", "Child-Pugh score of seven", { subgroup }, "The estimate is imprecise and the paper gives no interaction test."),
  ]],
  ["p524-liver-os-claim", "p524-liver-os", [
    stratum("p524-b7-os", "Child-Pugh score of seven", { subgroup, immature }, "The overall survival analysis was interim. The paper gives no interaction test."),
  ]],

  // PORTEC-3 at ten years. Molecular groups limit generalisation from the trial and
  // from the classified subset. Neither is a test of interaction between classes.
  ["ft25-portec-os-claim", "40921169-all-os-hr", [
    stratum("40921169-mmrd-os-hr", "Mismatch repair deficiency", { subgroup, analysis: postHoc }),
    stratum("40921169-nsmp-os-hr", "No specific molecular profile", { subgroup, analysis: postHoc }),
    stratum("40921169-classified-0", "Molecularly classified tumours", { subgroup, analysis: postHoc }, "The model also adjusts for molecular class and other prognostic factors."),
  ]],
  ["40921169-all-rfs-hr-claim", "40921169-all-rfs-hr", [
    stratum("40921169-mmrd-rfs-hr", "Mismatch repair deficiency", { subgroup, analysis: postHoc }),
    stratum("40921169-nsmp-rfs-hr", "No specific molecular profile", { subgroup, analysis: postHoc }),
  ]],
  ["40921169-classified-1-claim", "40921169-classified-1", [
    stratum("40921169-mmrd-rfs-hr", "Mismatch repair deficiency", { subgroup, analysis: postHoc }),
    stratum("40921169-nsmp-rfs-hr", "No specific molecular profile", { subgroup, analysis: postHoc }),
  ]],

  // RATIONALE-302, overlapping post hoc subsets of the same survival comparison.
  ["40179324-itt-os-claim", "40179324-itt-os", [
    stratum("40179324-wt-os", "Wild-type NOTCH1", { subgroup, analysis: postHoc }),
    stratum("40179324-tmb-low-os", "NOTCH1 mutation and low tumour mutational burden", { subgroup, analysis: postHoc }),
    stratum("40179324-tap-low-os", "NOTCH1 mutation and PD-L1 tumour area positivity below 10%", { subgroup, analysis: postHoc }),
    stratum("40179324-neither-os", "Wild-type NOTCH1 and PD-L1 tumour area positivity below 10%", { subgroup, analysis: postHoc }),
  ]],

  // tnbc-residual
  ["report-keynote-522-efs-hr-itt-2022", "keynote-522-efs-hr-itt-2022", [
    stratum("keynote-522-efs-hr-rcb0", "Residual cancer burden category 0 at surgery", { "post-randomization": response, analysis: exploratory }),
    stratum("keynote-522-efs-hr-rcb1", "Residual cancer burden category 1 at surgery", { "post-randomization": response, analysis: exploratory }),
    stratum("keynote-522-efs-hr-rcb3", "Residual cancer burden category 3 at surgery", { "post-randomization": response, analysis: exploratory }),
  ]],
  ["p127-kn-efs-claim", "p127-kn-efs", [
    stratum("keynote-522-efs-hr-rcb0", "Residual cancer burden category 0 at surgery", { "post-randomization": response, analysis: exploratory }),
    stratum("keynote-522-efs-hr-rcb1", "Residual cancer burden category 1 at surgery", { "post-randomization": response, analysis: exploratory }),
    stratum("keynote-522-efs-hr-rcb3", "Residual cancer burden category 3 at surgery", { "post-randomization": response, analysis: exploratory }),
  ]],

  // metastatic-tnbc
  ["mtnbc-keynote-os", "mtnbc-keynote-355-os", [
    stratum("kn355-asia-os-hr-cps10-2024", "Enrolled in Asia (Hong Kong, Japan, Korea, Malaysia, Taiwan), a regional subgroup of the global trial, PD-L1 CPS of 10 or higher", { clinicalStage: keynoteStage, assay: keynoteAssay, analysis: exploratory }),
  ]],
  ["p56-i-bep-pfs-hr-claim", "p56-i-bep-pfs-hr", [
    stratum("p56-i-sp142-below-pfs-hr", "VENTANA SP142 immune cell staining below 1%", { subgroup, analysis: exploratory }),
    stratum("p56-i-sp263-below-pfs-hr", "VENTANA SP263 immune cell staining below 1%", { subgroup, analysis: exploratory }),
    stratum("p56-i-ic-below-pfs-hr", "Dako 22C3 immune cell staining below 1%", { subgroup, analysis: exploratory }),
    stratum("p56-i-cps-below-pfs-hr", "Dako 22C3 combined positive score below 1", { subgroup, analysis: exploratory }),
    stratum("p56-i-sp263high-below-pfs-hr", "VENTANA SP263 immune cell staining below 4%", { subgroup, analysis: exploratory }),
    stratum("p56-i-ichigh-below-pfs-hr", "Dako 22C3 immune cell staining below 4%", { subgroup, analysis: exploratory }),
  ]],
  ["p56-i-cps-above-os-hr-claim", "p56-i-cps-above-os-hr", [
    stratum("p56-i-cpshigh-above-os-hr", "Dako 22C3 combined positive score of at least 10", { assay: impassionAssay, subgroup, analysis: exploratory }),
  ]],
  ["p88-adv-global-os", "p88-adv-global-os", [
    stratum("p88-adv-cps10-os-cox", "PD-L1 CPS of at least 10 at sites in Asia", { analysis: exploratory }),
  ]],
  ["p88-adv-cps1-os-cox", "p88-adv-cps1-os-cox", [
    stratum("p88-adv-cps10-os-cox", "PD-L1 CPS of at least 10 at sites in Asia", { analysis: exploratory }),
  ]],
  ["p88-adv-itt-os-cox", "p88-adv-itt-os-cox", [
    stratum("p88-adv-cps10-os-cox", "PD-L1 CPS of at least 10 at sites in Asia", { analysis: exploratory }),
  ]],
  ["p146-lotus-pfs-claim", "p146-lotus-pfs", [
    stratum("p146-lotus-pten", "PTEN-low by immunohistochemistry", { regimen: lotus }),
  ]],

  // metastatic-her2
  ["mher2-thp-os", "mher2-cleo-os-2020", [
    stratum("p155-cleo-prior", "Prior neoadjuvant or adjuvant trastuzumab", { subgroup, analysis: exploratory }),
  ]],
  ["mher2-climb-os", "mher2-climb-os-final", [
    stratum("p17-br-climb-stable-os", "Stable brain metastases", { timeOrigin, subgroup, analysis: exploratory }, "Reports at different times or with different methods can count the same participants."),
  ]],
  ["p17-br-climb-brain-os-claim", "p17-br-climb-brain-os", [
    stratum("p17-br-climb-stable-os", "Stable brain metastases", { subgroup, analysis: exploratory }, "Reports at different times or with different methods can count the same participants."),
    stratum("mher2-climb-stable-os", "Brain metastases stable after prior local treatment", { subgroup, analysis: exploratory }, "Reports at different times or with different methods can count the same participants."),
  ]],
  ["p56-h-brain-os-hr-claim", "p56-h-brain-os-hr", [
    stratum("p17-br-climb-stable-os", "Stable brain metastases", { timeOrigin, subgroup, analysis: exploratory }, "Reports at different times or with different methods can count the same participants."),
    stratum("mher2-climb-stable-os", "Brain metastases stable after prior local treatment", { subgroup, analysis: exploratory }, "Reports at different times or with different methods can count the same participants."),
  ]],
  ["p155-cleo-pfs-claim", "p155-cleo-pfs", [
    stratum("cleopatra-pfs-hr-prior-trastuzumab-2012", "Prior adjuvant or neoadjuvant chemotherapy with trastuzumab (88 patients)", { subgroup }, "Here an independent review assessed progression. Investigators assessed it in the overall estimate."),
  ]],

  // nsclc-resected
  ["nsclc-perioperative-pembrolizumab-os", "keynote-671-os-hr-itt-2026", [
    stratum("p158-k671-ii", "Stage II", { driverAlteration, analysis: exploratory, immature }),
    stratum("p158-k671-n2", "Stage III N2", { driverAlteration, subgroup, analysis: postHoc, immature }),
  ]],

  // metastatic-nsclc
  ["mnsclc-checkmate-9la-os", "checkmate-9la-os-hr-final", [
    stratum("ftp02-cm9la-os-hr-keap1mt", "KEAP1-mutant tumour", { clinicalStage: recurrentStage, subgroup, analysis: postHoc }),
  ]],
  ["ft26-exalt3-pfs-claim", "ft26-exalt3-pfs", [
    stratum("ft26-exalt3-pfs-brain", "Brain metastases at baseline", { subgroup, analysis: exploratory }),
  ]],
  ["p71-p-doublet-tissue", "p71-p-doublet-tissue", [
    stratum("p71-p-doublet-tissue-10-low", "Tissue tumour mutational burden below 10 mutations per megabase", { subgroup }),
    stratum("p71-p-doublet-tissue-13-high", "Tissue tumour mutational burden of at least 13 mutations per megabase", { subgroup }),
    stratum("p71-p-doublet-tissue-13-low", "Tissue tumour mutational burden below 13 mutations per megabase", { subgroup }),
    stratum("p71-p-doublet-tissue-16-high", "Tissue tumour mutational burden of at least 16 mutations per megabase", { subgroup }),
    stratum("p71-p-doublet-tissue-16-low", "Tissue tumour mutational burden below 16 mutations per megabase", { subgroup }),
  ]],
  ["p71-p-doublet-tissue-10-high", "p71-p-doublet-tissue-10-high", [
    stratum("p71-p-doublet-tissue-13-high", "Tissue tumour mutational burden of at least 13 mutations per megabase", { subgroup }),
    stratum("p71-p-doublet-tissue-16-high", "Tissue tumour mutational burden of at least 16 mutations per megabase", { subgroup }),
  ]],
  ["p120-oak-os-claim", "p120-oak-os", [
    stratum("p195-oak-tc", "PD-L1 detected on tumour cells only (TC1/2/3 and IC0)", { subgroup, analysis: exploratory }),
    stratum("p195-oak-ic", "PD-L1 detected on immune cells only (TC0 and IC1/2/3)", { subgroup, analysis: exploratory }),
    stratum("p195-oak-never", "Never smokers", { analysis: exploratory }),
    stratum("p195-oak-egfr", "EGFR mutation-positive disease", { analysis: exploratory }),
  ]],
  ["p120-oak-os-positive-claim", "p120-oak-os-positive", [
    stratum("p195-oak-tc", "PD-L1 detected on tumour cells only (TC1/2/3 and IC0)", { subgroup, analysis: exploratory }),
    stratum("p195-oak-ic", "PD-L1 detected on immune cells only (TC0 and IC1/2/3)", { subgroup, analysis: exploratory }),
  ]],

  // hr-positive-cdk46
  ["hrpos-abemaciclib-idfs-node-positive", "monarche-idfs-hr-itt-2026", [
    stratum("p163-me-cohort", "Cohort 2, central Ki-67 of at least 20% without cohort 1 risk features", { subgroup, analysis: exploratory, immature }, "Reports at different times or with different methods can count the same participants."),
  ]],
  ["hrpos-abemaciclib-os-node-positive", "monarche-os-hr-itt-2026", [
    stratum("p76-me-os-one-hr", "Cohort 1", { subgroup, immature }),
    stratum("p76-me-os-low-hr", "Cohort 1 with low Ki-67", { subgroup, immature }),
    stratum("p76-me-os-two-hr", "Cohort 2", { subgroup, immature }),
  ]],
  ["hrpos-cdk46-class-idfs", "monarche-idfs-hr-itt-2026", [
    stratum("p163-me-cohort", "Cohort 2, central Ki-67 of at least 20% without cohort 1 risk features", { intervention, subgroup, analysis: exploratory, immature }, "Reports at different times or with different methods can count the same participants."),
  ]],
  ["report-monarche-idfs-hr-itt-2026", "monarche-idfs-hr-itt-2026", [
    stratum("monarche-idfs-hr-nac-ypn-1-3-2022", "One to three positive axillary nodes at surgery after neoadjuvant chemotherapy", { subgroup, analysis: exploratory }),
    stratum("p163-me-cohort", "Cohort 2, central Ki-67 of at least 20% without cohort 1 risk features", { subgroup, analysis: exploratory, immature }, "Reports at different times or with different methods can count the same participants."),
    stratum("monarche-idfs-hr-cohort2-2024", "Cohort 2 (enrolment cohort defined by central Ki-67)", {}, "Reports at different times or with different methods can count the same participants."),
  ]],
  ["p56-m-distant-hr-claim", "p56-m-distant-hr", [
    stratum("p56-m-few-drfs-hr", "One to three positive nodes at surgery after neoadjuvant chemotherapy", { subgroup, analysis: exploratory }),
  ]],
  ["p76-me-drfs-all-hr", "p76-me-drfs-all-hr", [
    stratum("p56-m-few-drfs-hr", "One to three positive nodes at surgery after neoadjuvant chemotherapy", { subgroup, analysis: exploratory }),
    stratum("p76-me-drfs-two-hr", "Cohort 2", { subgroup, immature }),
  ]],
  ["p163-me-drfs-claim", "p163-me-drfs", [
    stratum("p56-m-few-drfs-hr", "One to three positive nodes at surgery after neoadjuvant chemotherapy", { regimen: monarchSchedule, timeOrigin, subgroup, analysis: exploratory }),
    stratum("p76-me-drfs-two-hr", "Cohort 2", { regimen: monarchCohort, timeOrigin, subgroup, immature }),
  ]],

  // metastatic-hrpos
  ["mhrpos-switch-pfs", "mhrpos-post-pfs", [
    stratum("b26-pm-esr1-detected", "ESR1 mutation detected in baseline ctDNA", { clinicalStage: advancedStage, subgroup, analysis: exploratory }),
    stratum("b26-pm-esr1-not-detected", "ESR1 mutation not detected in baseline ctDNA", { clinicalStage: advancedStage, subgroup, analysis: exploratory }),
    stratum("b26-pm-pik3ca-detected", "PIK3CA mutation detected in baseline ctDNA", { clinicalStage: advancedStage, subgroup, analysis: exploratory }),
    stratum("b26-pm-pik3ca-not-detected", "PIK3CA mutation not detected in baseline ctDNA", { clinicalStage: advancedStage, subgroup, analysis: exploratory }),
  ]],
  ["b26-m2-os-hr-claim", "b26-m2-os-hr", [
    stratum("b26-m2-os-bone", "Bone-only disease", { phase, immature }),
    stratum("b26-m2-os-other-site", "Other sites of metastasis", { phase, immature }),
    stratum("b26-m2-os-primary-resistance", "Primary endocrine resistance", { phase, immature }),
    stratum("b26-m2-os-secondary-resistance", "Secondary endocrine resistance", { phase, immature }),
    stratum("b26-m2-os-premenopausal", "Premenopausal or perimenopausal", { phase, subgroup, immature }),
  ]],
  ["b26-pm-bicr-pfs-claim", "b26-pm-bicr-pfs", [
    stratum("b26-pm-esr1-detected", "ESR1 mutation detected in baseline ctDNA", { subgroup, analysis: exploratory }, "The biomarker analysis does not give a separate blinded central review estimate here."),
    stratum("b26-pm-esr1-not-detected", "ESR1 mutation not detected in baseline ctDNA", { subgroup, analysis: exploratory }, "The biomarker analysis does not give a separate blinded central review estimate here."),
    stratum("b26-pm-pik3ca-detected", "PIK3CA mutation detected in baseline ctDNA", { subgroup, analysis: exploratory }, "The biomarker analysis does not give a separate blinded central review estimate here."),
    stratum("b26-pm-pik3ca-not-detected", "PIK3CA mutation not detected in baseline ctDNA", { subgroup, analysis: exploratory }, "The biomarker analysis does not give a separate blinded central review estimate here."),
  ]],
  ["p155-cap-pfs-claim", "p155-cap-pfs", [
    stratum("p155-cap-unaltered", "Confirmed absence of a qualifying AKT pathway alteration", { subgroup, analysis: exploratory }),
  ]],
  ["p155-cap-central-claim", "p155-cap-central", [
    stratum("p155-cap-unaltered", "Confirmed absence of a qualifying AKT pathway alteration", { subgroup, analysis: exploratory }, "This subgroup result does not establish the effect on blinded central review."),
  ]],
  ["p155-cap-os-claim", "p155-cap-os", [
    stratum("p155-cap-altered-os", "PIK3CA, AKT1 or PTEN alteration", { immature }),
  ]],

  // colon-adjuvant
  ["colon-dmmr-stage3-atomic-dfs", "atomic-dfs-hr-itt", [
    stratum("atomic-dfs-cycles-short", "Six or fewer cycles of mFOLFOX6 received", { "post-randomization": cycles }),
  ]],
  ["report-foxtrot-rfs", "foxtrot-rfs", [
    stratum("p119-fox-dmmr", "Mismatch repair deficient", { subgroup }),
  ]],

  // prostate-localised
  ["p83-can-specific", "p83-can-specific", [
    stratum("p83-can-intermediate-adt-hr", "Androgen deprivation therapy, intermediate risk overall", { subgroup, analysis: postHoc }),
    stratum("p83-can-unfavourable-no-adt-hr", "No androgen deprivation therapy, unfavourable intermediate risk", { subgroup, analysis: postHoc }),
    stratum("p83-can-favourable-adt-hr", "Androgen deprivation therapy, favourable intermediate risk", { subgroup, analysis: postHoc }),
    stratum("p83-can-unfavourable-adt-hr", "Androgen deprivation therapy, unfavourable intermediate risk", { subgroup, analysis: postHoc }),
    stratum("p83-can-high-adt-hr", "Androgen deprivation therapy, high risk", { subgroup, analysis: postHoc }),
  ]],
  ["p83-can-intermediate-no-adt-hr", "p83-can-intermediate-no-adt-hr", [
    stratum("p83-can-unfavourable-no-adt-hr", "No androgen deprivation therapy, unfavourable intermediate risk", { subgroup, analysis: postHoc }),
  ]],
  ["p100-rt-met-hr-claim", "p100-rt-met-hr", [
    stratum("p100-rt-met-low-hr", "Gleason scores two to six", { subgroup, analysis: postHoc }),
    stratum("p100-rt-met-seven-hr", "Gleason score seven", { subgroup, analysis: postHoc }),
    stratum("p100-rt-met-psa-low-hr", "Entry PSA below 0.7 ng/mL", { subgroup, analysis: postHoc }),
    stratum("p100-rt-met-psa-mid-hr", "Entry PSA from 0.7 to 1.5 ng/mL", { subgroup, analysis: postHoc }),
    stratum("p100-rt-met-negative-hr", "Negative surgical margins", { subgroup, analysis: postHoc }),
  ]],

  // metastatic-prostate
  ["p22-gu-triton-itt-hr-claim", "p22-gu-triton-itt-hr", [
    stratum("p22-gu-triton-atm-hr", "ATM alteration", { analysis: exploratory }),
  ]],
  ["p109-st-pc-shr-claim", "p109-st-pc-shr", [
    stratum("p109-st-pc-age-1", "70 years or older", { subgroup, analysis: exploratory }),
  ]],
  ["p120-acis-rpfs-updated-claim", "p120-acis-rpfs-updated", [
    stratum("p196-acis-visceral-rpfs", "Visceral metastases at baseline", { regimen: acis }),
  ]],
  ["40683290-os-hr-claim", "40683290-os-hr", [
    stratum("40683290-os-other-hr", "Non-deficient or unknown HRR status", {
      subgroup, regimen: "The same initial enzalutamide comparison with talazoparib or placebo was reported within this repair stratum.",
    }, "The abstract gives no test of whether the survival effect differed by repair status."),
  ]],

  // pancreatic-first
  ["p10-gi-act-itt-os-claim", "p10-gi-act-itt-os-hr", [
    stratum("p10-gi-act-later-hr", "Received subsequent therapy", { subgroup, "post-randomization": laterTherapy, analysis: exploratory }),
    stratum("p10-gi-act-no-later-hr", "No subsequent therapy", { subgroup, "post-randomization": laterTherapy, analysis: exploratory }),
  ]],

  // ovarian-maintenance
  ["report-paola-pfs-itt-2023", "paola-pfs-itt-2023", [
    stratum("paola-pfs-negative-2023", "PAOLA-1, HRD-negative by MyChoice. Unknown results excluded", { analysis: exploratory }),
    stratum("36716415-pfs-hr-predefined", "Non-BRCA HRR gene mutation on the predefined 13-gene panel", { analysis: exploratory }, "Small exploratory non-BRCA homologous recombination repair gene panel subgroup from the primary PAOLA-1 data cutoff; its wide progression-free survival hazard ratio interval crosses no effect and cannot rule out benefit or harm."),
    stratum("36716415-pfs-hr-expanded", "Non-BRCA HRR gene mutation on the expanded 18-gene panel", { subgroup, analysis: exploratory }, "Small exploratory non-BRCA homologous recombination repair gene panel subgroup from the primary PAOLA-1 data cutoff; its wide progression-free survival hazard ratio interval crosses no effect and cannot rule out benefit or harm."),
    stratum("36716415-pfs-hr-study19", "Non-BRCA HRR gene mutation on the Study 19 gene panel", { subgroup, analysis: postHoc }, "Small exploratory post hoc non-BRCA homologous recombination repair gene panel subgroup from the primary PAOLA-1 data cutoff; its wide progression-free survival hazard ratio interval crosses no effect and cannot rule out benefit or harm."),
    stratum("36716415-pfs-hr-nova", "Non-BRCA HRR gene mutation on the NOVA gene panel", { subgroup, analysis: postHoc }, "Small exploratory post hoc non-BRCA homologous recombination repair gene panel subgroup from the primary PAOLA-1 data cutoff; its wide progression-free survival hazard ratio interval crosses no effect and cannot rule out benefit or harm."),
    stratum("36716415-pfs-hr-ariel3", "Non-BRCA HRR gene mutation on the ARIEL3 gene panel", { subgroup, analysis: postHoc }, "Small exploratory post hoc non-BRCA homologous recombination repair gene panel subgroup from the primary PAOLA-1 data cutoff; its wide progression-free survival hazard ratio interval crosses no effect and cannot rule out benefit or harm."),
    stratum("34378365-pfs-bicr-hr", "Prespecified Japan subset (7 centers in Japan), blinded independent central review", { subgroup }, "Small regional subgroup from the primary PAOLA-1 data cutoff not powered for formal hypothesis testing; its blinded central review progression-free survival hazard ratio confidence interval crosses no effect."),
    stratum("34378365-pfs-hrd-hr", "HRD-positive tumours within the PAOLA-1 Japan subset", { subgroup, analysis: exploratory }, "Small exploratory HRD-positive regional subgroup from the primary PAOLA-1 data cutoff not powered for formal hypothesis testing; its progression-free survival hazard ratio confidence interval crosses no effect."),
  ]],
  ["ovarian-paola-pfs", "paola-pfs-itt-2023", [
    stratum("36716415-pfs-hr-predefined", "Non-BRCA HRR gene mutation on the predefined 13-gene panel", { platinumResponse: "Patients with no evidence of disease after surgery and chemotherapy were also eligible.", analysis: exploratory }, "Small exploratory non-BRCA homologous recombination repair gene panel subgroup from the primary PAOLA-1 data cutoff; its wide progression-free survival hazard ratio interval crosses no effect and cannot rule out benefit or harm."),
    stratum("36716415-pfs-hr-expanded", "Non-BRCA HRR gene mutation on the expanded 18-gene panel", { platinumResponse: "Patients with no evidence of disease after surgery and chemotherapy were also eligible.", subgroup, analysis: exploratory }, "Small exploratory non-BRCA homologous recombination repair gene panel subgroup from the primary PAOLA-1 data cutoff; its wide progression-free survival hazard ratio interval crosses no effect and cannot rule out benefit or harm."),
    stratum("36716415-pfs-hr-study19", "Non-BRCA HRR gene mutation on the Study 19 gene panel", { platinumResponse: "Patients with no evidence of disease after surgery and chemotherapy were also eligible.", subgroup, analysis: postHoc }, "Small exploratory post hoc non-BRCA homologous recombination repair gene panel subgroup from the primary PAOLA-1 data cutoff; its wide progression-free survival hazard ratio interval crosses no effect and cannot rule out benefit or harm."),
    stratum("36716415-pfs-hr-nova", "Non-BRCA HRR gene mutation on the NOVA gene panel", { platinumResponse: "Patients with no evidence of disease after surgery and chemotherapy were also eligible.", subgroup, analysis: postHoc }, "Small exploratory post hoc non-BRCA homologous recombination repair gene panel subgroup from the primary PAOLA-1 data cutoff; its wide progression-free survival hazard ratio interval crosses no effect and cannot rule out benefit or harm."),
    stratum("36716415-pfs-hr-ariel3", "Non-BRCA HRR gene mutation on the ARIEL3 gene panel", { platinumResponse: "Patients with no evidence of disease after surgery and chemotherapy were also eligible.", subgroup, analysis: postHoc }, "Small exploratory post hoc non-BRCA homologous recombination repair gene panel subgroup from the primary PAOLA-1 data cutoff; its wide progression-free survival hazard ratio interval crosses no effect and cannot rule out benefit or harm."),
    stratum("34378365-pfs-bicr-hr", "Prespecified Japan subset (7 centers in Japan), blinded independent central review", { platinumResponse: "Patients with no evidence of disease after surgery and chemotherapy were also eligible.", subgroup }, "Small regional subgroup from the primary PAOLA-1 data cutoff not powered for formal hypothesis testing; its blinded central review progression-free survival hazard ratio confidence interval crosses no effect."),
    stratum("34378365-pfs-hrd-hr", "HRD-positive tumours within the PAOLA-1 Japan subset", { platinumResponse: "Patients with no evidence of disease after surgery and chemotherapy were also eligible.", subgroup, analysis: exploratory }, "Small exploratory HRD-positive regional subgroup from the primary PAOLA-1 data cutoff not powered for formal hypothesis testing; its progression-free survival hazard ratio confidence interval crosses no effect."),
  ]],
  ["ovarian-paola-pfs-hrd", "paola-pfs-hrd-2023", [
    stratum("34378365-pfs-hrd-hr", "HRD-positive tumours within the PAOLA-1 Japan subset", { platinumResponse: "Patients with no evidence of disease after surgery and chemotherapy were also eligible.", subgroup, analysis: exploratory }, "Small exploratory HRD-positive regional subgroup from the primary PAOLA-1 data cutoff not powered for formal hypothesis testing; its progression-free survival hazard ratio confidence interval crosses no effect."),
  ]],
  ["ovarian-paola-os-hrd", "paola-os-hrd", [
    stratum("37945748-os-hr-brcawt-hrd-shrd", "BRCA1/2 wild-type, HRD-positive by shallowHRDv2", { platinumResponse: "Patients with no evidence of disease after surgery and chemotherapy were also eligible.", subgroup, timeOrigin }, "Biomarker substudy of PAOLA-1 restricted to available tumour DNA samples; the overall survival hazard ratio confidence interval in BRCA wild-type HRD-positive tumours crosses no effect."),
  ]],

  // melanoma-io
  ["mel-relatlimab-pfs", "relativity-047-pfs-hr-5y", [
    stratum("p109-rel-pd-high-hr", "PD-L1 expression of at least 1%", { melanomaPrimary, analysis: exploratory }),
    stratum("p109-rel-braf-mut-hr", "BRAF mutation", { melanomaPrimary, analysis: exploratory }),
  ]],
  ["cm76k-rfs-claim", "cm76k-rfs", [
    stratum("cm76k-rfs-mutant", "BRAF V600 mutation", { immature }),
    stratum("cm76k-rfs-unknown", "BRAF V600 status not evaluable or not reported", { immature }),
  ]],
  // The stage claim covers stage IIB and IIC together, which is every randomised patient, so these groups lie within it.
  ["cm76k-rfs-stage-claim", "cm76k-rfs-iib", [
    stratum("cm76k-rfs-mutant", "BRAF V600 mutation", { immature }, cm76kStage),
    stratum("cm76k-rfs-unknown", "BRAF V600 status not evaluable or not reported", { immature }, cm76kStage),
  ]],
  ["p04-gu-pivotal-efs-claim", "p04-gu-pivotal-efs", [
    stratum("p04-gu-pivotal-efs-systemic", "Recurrent disease after surgery and systemic therapy", { subgroup, analysis: postHoc }),
    stratum("p04-gu-pivotal-efs-local", "Recurrent disease after surgery with or without radiation and no systemic therapy", { subgroup, analysis: postHoc }),
  ]],
  ["followup-relativity-047-pfs-hr-5y", "relativity-047-pfs-hr-5y", [
    stratum("p109-rel-pd-high-hr", "PD-L1 expression of at least 1%", { analysis: exploratory }),
    stratum("p109-rel-braf-mut-hr", "BRAF mutation", { analysis: exploratory }),
  ]],

  // rcc-treatment
  // The regional estimate qualifies the whole-trial comparisons. It does not
  // isolate patients within either gene-expression subgroup.
  ["rcc-1l-pembrolizumab-axitinib-os-trend", "kn426-os-hr-itt-2025", [
    stratum("39815637-os", "KEYNOTE-426 participants enrolled in Japan, South Korea or Taiwan", { subgroup, analysis: postHoc },
      "The regional analysis had an earlier cutoff and few deaths."),
  ]],
  ["followup-kn426-os-hr-itt-2025", "kn426-os-hr-itt-2025", [
    stratum("39815637-os", "KEYNOTE-426 participants enrolled in Japan, South Korea or Taiwan", { subgroup, analysis: postHoc },
      "The regional estimate covers only part of the trial and cannot establish a change in effect over time."),
  ]],
  ["p168-9er-pfs-hr-claim", "p168-9er-pfs-hr", [
    stratum("cm9er-pfs-hr-fav-2024", "IMDC favourable risk, an additional subgroup analysis", { timeOrigin, subgroup },
      "The subgroup report follows the same trial for longer."),
  ]],
  ["p22-gu-cm-pfs-hr-claim", "p22-gu-cm-pfs-hr", [
    stratum("cm9er-pfs-hr-fav-2024", "IMDC favourable risk, an additional subgroup analysis", { subgroup }),
  ]],
  ["p52-renal-pfs-hr-claim", "p180-renal-pfs", [
    stratum("cm9er-pfs-hr-fav-2024", "IMDC favourable risk, an additional subgroup analysis", { timeOrigin, subgroup }),
  ]],
  ["p150-cm214-os-itt-claim", "p150-cm214-os-itt", [
    stratum("p150-cm214-os-favourable", "Favourable IMDC risk at entry", { analysis: exploratory, immature }, "Reports at different times or with different methods can count the same participants."),
    stratum("cm214-os-hr-fav-2026", "IMDC favorable risk, reported as an exploratory population", { timeOrigin, subgroup, analysis: exploratory }, "Reports at different times or with different methods can count the same participants."),
    stratum("31633185-ip-os-hr", "Japanese patients with IMDC intermediate/poor-risk advanced RCC", { timeOrigin, subgroup, analysis: exploratory }, "Small exploratory Japanese regional subgroup from CheckMate 214 extended follow-up."),
    stratum("31633185-itt-os-hr", "Japanese intent-to-treat patients", { timeOrigin, subgroup, analysis: exploratory }, "Small exploratory Japanese regional subgroup from CheckMate 214 extended follow-up."),
  ]],
  ["p194-cm-inv-itt-claim", "p194-cm-inv-itt", [
    stratum("p194-cm-inv-fav", "Favourable IMDC risk", { subgroup, analysis: exploratory }),
    stratum("31633185-ip-pfs-hr", "Japanese patients with IMDC intermediate/poor-risk advanced RCC", { subgroup, analysis: exploratory }, "Small exploratory Japanese regional subgroup with investigator-assessed progression."),
    stratum("31633185-itt-pfs-hr", "Japanese intent-to-treat patients", { subgroup, analysis: exploratory }, "Small exploratory Japanese regional subgroup with investigator-assessed progression."),
  ]],
  ["rcc-1l-nivolumab-ipilimumab-os-intermediate-poor", "cm214-os-hr-ip-2026", [
    stratum("31633185-ip-os-hr", "Japanese patients with IMDC intermediate/poor-risk advanced RCC", { subgroup, analysis: exploratory }, "Small exploratory Japanese regional subgroup from CheckMate 214 extended follow-up."),
  ]],
  ["p194-cm-pfs-ip-claim", "p194-cm-pfs-ip", [
    stratum("31633185-ip-pfs-hr", "Japanese patients with IMDC intermediate/poor-risk advanced RCC", { subgroup, analysis: exploratory }, "Small exploratory Japanese regional subgroup with investigator-assessed progression."),
  ]],
  ["p194-cm-inv-ip-claim", "p194-cm-inv-ip", [
    stratum("31633185-ip-pfs-hr", "Japanese patients with IMDC intermediate/poor-risk advanced RCC", { subgroup, analysis: exploratory }, "Small exploratory Japanese regional subgroup with investigator-assessed progression."),
  ]],
  ["35383908-ip-os-claim", "35383908-ip-os", [
    stratum("31633185-ip-os-hr", "Japanese patients with IMDC intermediate/poor-risk advanced RCC", { timeOrigin, subgroup, analysis: exploratory }, "Small exploratory Japanese regional subgroup from CheckMate 214 extended follow-up."),
  ]],
  ["35383908-ip-pfs-claim", "35383908-ip-pfs", [
    stratum("31633185-ip-pfs-hr", "Japanese patients with IMDC intermediate/poor-risk advanced RCC", { timeOrigin, subgroup, analysis: exploratory }, "Small exploratory Japanese regional subgroup with investigator-assessed progression."),
  ]],

  // dlbcl-treatment
  ["dlbcl-polarix-pfs", "polarix-pfs-hr-itt-5y", [
    stratum("36626583-asia-pfs-hr", "Asia subpopulation (global Asia plus China extension cohort)", {}, "Combines global Asia patients with a separate China extension cohort and uses a regulatory consistency threshold without formal hypothesis testing."),
    stratum("36626583-china-pfs-hr", "Mainland China and Taiwan cohort", { analysis: exploratory }, "Includes mainland China and Taiwan patients from both the global trial and the China extension cohort, with no formal hypothesis test."),
  ]],
  ["p74-p-expanded-pfs", "p74-p-expanded-pfs", [
    stratum("polarix-pfs-hr-dhl-central-5y", "Double-hit or triple-hit lymphoma by central fluorescence in situ hybridization", { subgroup, analysis: exploratory }, "The subgroup comes from the global trial, without the Chinese extension."),
    stratum("polarix-pfs-hr-dhl-investigator-5y", "Investigator-assessed double-hit or triple-hit lymphoma", { subgroup, analysis: exploratory }, "The subgroup comes from the global trial, without the Chinese extension."),
    stratum("36626583-asia-pfs-hr", "Asia subpopulation (global Asia plus China extension cohort)", {}, "Combines global Asia patients with the China extension cohort and uses a regulatory consistency threshold without formal hypothesis testing."),
    stratum("36626583-china-pfs-hr", "Mainland China and Taiwan cohort", { analysis: exploratory }, "Includes mainland China and Taiwan patients from both the global trial and the China extension cohort, with no formal hypothesis test."),
  ]],
  ["p161-pola-pfs-claim", "p161-pola-pfs", [
    stratum("polarix-pfs-hr-dhl-central-5y", "Double-hit or triple-hit lymphoma by central fluorescence in situ hybridization", { subgroup, analysis: exploratory }),
    stratum("polarix-pfs-hr-dhl-investigator-5y", "Investigator-assessed double-hit or triple-hit lymphoma", { subgroup, analysis: exploratory }),
    stratum("36626583-asia-pfs-hr", "Asia subpopulation (global Asia plus China extension cohort)", {}, "Combines global Asia patients with a separate China extension cohort and uses a regulatory consistency threshold without formal hypothesis testing."),
    stratum("36626583-china-pfs-hr", "Mainland China and Taiwan cohort", { analysis: exploratory }, "Includes mainland China and Taiwan patients from both the global trial and the China extension cohort, with no formal hypothesis test."),
  ]],
  ["p161-pola-efs-claim", "p161-pola-efs", [
    stratum("36626583-china-efs-hr", "Mainland China and Taiwan cohort", { analysis: exploratory }, "Includes mainland China and Taiwan patients from both the global trial and the China extension cohort, with no formal hypothesis test."),
  ]],

  // gynae-endometrial-cervical
  ["ft25-portec-ffs-claim", "ft25-portec-ffs", [
    stratum("ft25-portec-ffs-early", "FIGO stage I–II", { subgroup }),
  ]],

  // urothelial-treatment
  ["uro-cm901-os", "uro-cm901-os", [
    stratum("p150-cm901-os-positive", "Tumour PD-L1 expression of at least 1%", {}),
  ]],

  // breast-survivorship
  ["bsurv-soft-recurrence", "bsurv-soft-bcfi", [
    stratum("p147-soft-chemo", "Prior chemotherapy with persistent premenopausal status", {}),
  ]],
  ["p37-ibis-incidence", "p37-ibis-incidence", [
    stratum("p37-ibis-hormones", "Women using menopausal hormone therapy during the study", { subgroup, "post-randomization": hormones }),
  ]],

  // gastric-gej-treatment
  ["gge-k811-pfs", "gge-k811-pfs", [
    stratum("p473-gas-low", "PD-L1 combined positive score below 1", { analysis: exploratory, immature },
      "The subgroup estimate comes from the second interim analysis. The overall estimate includes later follow-up."),
  ]],
  ["gge-toga-os", "gge-toga-os", [
    stratum("p43-toga-low-os-hr", "Lower HER2 expression (IHC 0/FISH-positive or IHC 1+/FISH-positive)", { subgroup, analysis: postHoc }),
  ]],

  // hnscc-treatment
  ["hn-cm141-os", "hn-cm141-os-2018", [
    stratum("p164-hn-neg", "Tumour PD-L1 expression below 1%", { analysis: exploratory }, "Reports at different times or with different methods can count the same participants."),
  ]],
  ["p164-hn-os-claim", "p164-hn-os", [
    stratum("p164-hn-neg", "Tumour PD-L1 expression below 1%", { analysis: exploratory }, "Reports at different times or with different methods can count the same participants."),
    stratum("hn-cm141-os-pdl1-neg", "Tumour PD-L1 expression below 1%", { subgroup }, "Reports at different times or with different methods can count the same participants."),
  ]],

  // oesophageal-treatment
  ["p489-ji-os-claim", "p489-ji-os", [
    stratum("p489-ji-lower", "Patients with lower thoracic tumours", { subgroup, analysis: postHoc }, "The study did not establish that tumour location changed the effect of adding S-1."),
  ]],
  ["p489-ji-os-adjusted-claim", "p489-ji-os-adjusted", [
    stratum("p489-ji-lower", "Patients with lower thoracic tumours", { subgroup, analysis: postHoc }, "The paper does not give a separately adjusted estimate for this subgroup."),
  ]],
  ["oes-key-os", "oes-key-os", [
    stratum("p75-k-highadeno-os-hr", "EAC PD-L1 CPS ≥10", { subgroup, analysis: postHoc }),
    stratum("p75-k-adlow-os-hr", "EAC PD-L1 CPS <1", { subgroup, analysis: postHoc }),
    stratum("p75-k-squnderten-os-hr", "ESCC PD-L1 CPS <10", { subgroup, analysis: postHoc }),
    stratum("35668304-os-all-hr", "Patients enrolled at Japanese sites", { immature }),
    stratum("35668304-os-escc-hr", "Japanese patients with esophageal squamous cell carcinoma", { immature }),
  ]],
  ["oes-key-pfs", "oes-key-pfs", [
    stratum("p75-k-lowsq-pfs-hr", "ESCC PD-L1 CPS <1", { subgroup, analysis: postHoc }),
    stratum("p75-k-adlow-pfs-hr", "EAC PD-L1 CPS <1", { subgroup, analysis: postHoc }),
    stratum("p75-k-squnderten-pfs-hr", "ESCC PD-L1 CPS <10", { subgroup, analysis: postHoc }),
    stratum("p75-k-adunderten-pfs-hr", "EAC PD-L1 CPS <10", { subgroup, analysis: postHoc }),
  ]],
  ["oes-key-sq-os", "oes-key-sq-os", [
    stratum("p75-k-squnderten-os-hr", "ESCC PD-L1 CPS <10", { subgroup, analysis: postHoc }),
    stratum("35668304-os-escc-hr", "Japanese patients with esophageal squamous cell carcinoma", { immature }),
  ]],
  ["oes-key-sq-pfs", "oes-key-sq-pfs", [
    stratum("p75-k-lowsq-pfs-hr", "ESCC PD-L1 CPS <1", { subgroup, analysis: postHoc }),
    stratum("p75-k-squnderten-pfs-hr", "ESCC PD-L1 CPS <10", { subgroup, analysis: postHoc }),
  ]],
  ["oes-key-high-os", "oes-key-high-os", [
    stratum("p75-k-highadeno-os-hr", "EAC PD-L1 CPS ≥10", { subgroup, analysis: postHoc }),
  ]],
  ["p75-k-all-os-hr-claim", "p75-k-all-os-hr", [
    stratum("oes-key-low-os", "KEYNOTE-590, squamous cell carcinoma with combined positive score below one", { subgroup }),
    stratum("p75-k-highadeno-os-hr", "EAC PD-L1 CPS ≥10", { subgroup, analysis: postHoc }),
    stratum("p75-k-adlow-os-hr", "EAC PD-L1 CPS <1", { subgroup, analysis: postHoc }),
    stratum("p75-k-squnderten-os-hr", "ESCC PD-L1 CPS <10", { subgroup, analysis: postHoc }),
    stratum("35668304-os-all-hr", "Patients enrolled at Japanese sites", { immature }),
    stratum("35668304-os-escc-hr", "Japanese patients with esophageal squamous cell carcinoma", { immature }),
  ]],
  ["p75-k-all-pfs-hr-claim", "p75-k-all-pfs-hr", [
    stratum("p75-k-lowsq-pfs-hr", "ESCC PD-L1 CPS <1", { subgroup, analysis: postHoc }),
    stratum("p75-k-adlow-pfs-hr", "EAC PD-L1 CPS <1", { subgroup, analysis: postHoc }),
    stratum("p75-k-squnderten-pfs-hr", "ESCC PD-L1 CPS <10", { subgroup, analysis: postHoc }),
    stratum("p75-k-adunderten-pfs-hr", "EAC PD-L1 CPS <10", { subgroup, analysis: postHoc }),
  ]],
  ["p75-k-one-os-hr-claim", "p75-k-one-os-hr", [
    stratum("p75-k-highadeno-os-hr", "EAC PD-L1 CPS ≥10", { subgroup, analysis: postHoc }),
  ]],
  ["p75-k-adunderten-os-hr-claim", "p75-k-adunderten-os-hr", [
    stratum("p75-k-adlow-os-hr", "EAC PD-L1 CPS <1", { subgroup, analysis: postHoc }),
  ]],

  // cll-treatment
  ["cll-alpine-pfs", "cll-alpine-pfs-hr-2024", [
    stratum("p84-al-intact", "Without del(17p) or TP53 mutation", { subgroup, analysis: postHoc }),
    stratum("p546-38888616-tp53-pfs-inv-hr", "Chinese patients in ALPINE with del(17p) or TP53 mutation (investigator-assessed)", { analysis: exploratory, timeOrigin }, alpineChina),
    stratum("p546-38888616-tp53-pfs-irc-hr", "Chinese patients in ALPINE with del(17p) or TP53 mutation (independent review)", { analysis: exploratory, timeOrigin }, alpineChina),
  ]],
  ["cll-alpine-tp53", "cll-alpine-pfs-hr-tp53-2024", [
    stratum("p546-38888616-tp53-pfs-inv-hr", "Chinese patients in ALPINE with del(17p) or TP53 mutation (investigator-assessed)", { analysis: exploratory, timeOrigin }, alpineChina),
    stratum("p546-38888616-tp53-pfs-irc-hr", "Chinese patients in ALPINE with del(17p) or TP53 mutation (independent review)", { analysis: exploratory, timeOrigin }, alpineChina),
  ]],
  ["p84-al-covid-hr", "p84-al-covid-hr", [
    stratum("p546-38888616-tp53-pfs-inv-hr", "Chinese patients in ALPINE with del(17p) or TP53 mutation (investigator-assessed)", { analysis: exploratory }, `${alpineChina} ${alpineCovid}`),
    stratum("p546-38888616-tp53-pfs-irc-hr", "Chinese patients in ALPINE with del(17p) or TP53 mutation (independent review)", { analysis: exploratory }, `${alpineChina} ${alpineCovid}`),
  ]],
  ["p91-zan-irc-hr", "p91-zan-irc-hr", [
    stratum("p546-38888616-tp53-pfs-inv-hr", "Chinese patients in ALPINE with del(17p) or TP53 mutation (investigator-assessed)", { analysis: exploratory }, `${alpineChina} ${alpineReader}`),
    stratum("p546-38888616-tp53-pfs-irc-hr", "Chinese patients in ALPINE with del(17p) or TP53 mutation (independent review)", { analysis: exploratory }, alpineChina),
  ]],
  ["p91-zan-investigator-hr", "p91-zan-investigator-hr", [
    stratum("p546-38888616-tp53-pfs-inv-hr", "Chinese patients in ALPINE with del(17p) or TP53 mutation (investigator-assessed)", { analysis: exploratory }, alpineChina),
    stratum("p546-38888616-tp53-pfs-irc-hr", "Chinese patients in ALPINE with del(17p) or TP53 mutation (independent review)", { analysis: exploratory }, `${alpineChina} ${alpineReader}`),
  ]],
  ["gist-ssg-rfs", "gist-ssg-rfs", [
    stratum("p546-38862742-kit11-rfs-3y-vs-1y", "Ruptured GIST with KIT exon 11 deletion/indel mutation", { subgroup, analysis: postHoc }, gistExon11),
  ]],
  ["followup-gist-ssg-rfs", "gist-ssg-rfs", [
    stratum("p546-38862742-kit11-rfs-3y-vs-1y", "Ruptured GIST with KIT exon 11 deletion/indel mutation", { subgroup, analysis: postHoc }, gistExon11),
  ]],
  ["cll-bruin-322-pfs", "cll-bruin-322-pfs-hr-2026", [
    stratum("p196-bruin-naive", "No previous covalent BTK inhibitor", {}),
  ]],
  ["p91-et-pfs-combo", "p91-et-pfs-combo", [
    stratum("p91-et-pfs-nodes", "Lymph nodes at least 5 cm", { subgroup, analysis: postHoc }),
  ]],
  ["p91-zan-irc-intact-hr", "p91-zan-irc-intact-hr", [
    stratum("p84-al-intact", "Without del(17p) or TP53 mutation", { subgroup, analysis: postHoc }, "The separate ALPINE report covers the same genetic group. Its estimate should not be counted as another independent review."),
  ]],
  ["p196-bruin-investigator-claim", "p196-bruin-investigator", [
    stratum("p196-bruin-naive", "No previous covalent BTK inhibitor", {}, "This estimate uses independent review, while the overall figure here uses investigator assessment."),
  ]],

  // metastatic-colorectal
  ["focus4c-pfs-pp-claim", "focus4c-pfs-pp", [
    stratum("focus4c-pfs-right", "Right primary tumor location", {}, "The subgroup report does not isolate the per-protocol population."),
  ]],
  ["report-velo-rechallenge-pfs", "velo-rechallenge-pfs", [
    stratum("p82-velo-variant", "RAS variant plasma ctDNA before rechallenge", {}),
  ]],
  ["p197-crystal-all-pfs-claim", "p197-crystal-all-pfs", [
    stratum("p197-crystal-right-pfs", "Right-sided primary", { subgroup, analysis: postHoc }),
  ]],
  ["p197-crystal-all-os-claim", "p197-crystal-all-os", [
    stratum("p197-crystal-right-os", "Right-sided primary", { subgroup, analysis: postHoc }),
  ]],
  ["p197-fire-all-os-claim", "p197-fire-all-os", [
    stratum("p197-fire-right-os", "Right-sided primary", { subgroup, analysis: postHoc }),
    stratum("35637412-ge65-all-os-hr", "Age ≥65 years", { subgroup, analysis: postHoc }, "Post hoc age subgroup in FIRE-3 RAS wild-type; the confidence interval crosses no difference and no interaction test is reported."),
    stratum("35637412-lt65-right-os-hr", "Right-sided primary tumour, age <65 years", { subgroup, analysis: postHoc }, "Post hoc age and sidedness subgroup in FIRE-3 RAS wild-type; the confidence interval crosses no difference."),
    stratum("35637412-ge65-left-os-hr", "Left-sided primary tumour, age ≥65 years", { subgroup, analysis: postHoc }, "Post hoc age and sidedness subgroup in FIRE-3 RAS wild-type; the confidence interval crosses no difference."),
    stratum("35637412-ge65-right-os-hr", "Right-sided primary tumour, age ≥65 years", { subgroup, analysis: postHoc }, "Post hoc age and sidedness subgroup in FIRE-3 RAS wild-type; the confidence interval crosses no difference."),
    stratum("33154570-pp-right-os-hr", "Right-sided primary (per-protocol final analysis)", { subgroup, analysis: postHoc }),
  ]],

  ["41130252-os-hr-claim", "41130252-os-hr", [
    stratum("41130252-os-noliver-hr", "Without liver metastases, a co-primary group in STELLAR-303", { immature }, "The abstract reports this co-primary estimate from an interim analysis."),
  ]],

  // sclc-treatment
  ["sclc-impower-os", "sclc-impower-update-os", [
    stratum("ft25-impower-os-positive", "PD-L1 SP263 ≥ 1% for tumour cell staining or immune cell area", { subgroup, analysis: exploratory }),
    stratum("ft25-impower-os-high", "PD-L1 SP263 ≥ 5% for tumour cell staining or immune cell area", { subgroup, analysis: exploratory }),
  ]],

  // nsclc-stage3
  ["siii-five-pfs", "siii-five-pfs", [
    stratum("siii-five-sequential", "Sequential chemoradiotherapy before randomisation", {}),
  ]],
  ["p81-pacific-earlier-pfs-claim", "p81-pacific-earlier-pfs", [
    stratum("p158-pacific-low-pfs", "Tumour cell PD-L1 below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("siii-low-pfs", "PD-L1 tumour cell expression below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("siii-egfr-pfs", "Locally confirmed EGFR mutation", { subgroup, analysis: postHoc }),
  ]],
  ["p81-pacific-earlier-os-claim", "p81-pacific-earlier-os", [
    stratum("p81-pacific-low", "Tumour PD-L1 below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("p81-pacific-low-initial", "Tumour PD-L1 below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("p158-pacific-low-os", "Tumour cell PD-L1 below 1% after imputation", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("siii-low-os", "PD-L1 tumour cell expression below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("siii-egfr-os", "Locally confirmed EGFR mutation", { subgroup, analysis: postHoc }),
  ]],
  ["p81-pacific-os-claim", "p81-pacific-os", [
    stratum("p81-pacific-low", "Tumour PD-L1 below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("p81-pacific-low-initial", "Tumour PD-L1 below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("p158-pacific-low-os", "Tumour cell PD-L1 below 1% after imputation", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("siii-low-os", "PD-L1 tumour cell expression below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("siii-egfr-os", "Locally confirmed EGFR mutation", { subgroup, analysis: postHoc }),
  ]],
  ["p158-pacific-pfs-claim", "p158-pacific-pfs", [
    stratum("p158-pacific-low-pfs", "Tumour cell PD-L1 below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("siii-low-pfs", "PD-L1 tumour cell expression below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("siii-egfr-pfs", "Locally confirmed EGFR mutation", { subgroup, analysis: postHoc }),
  ]],
  ["p158-pacific-os-claim", "p158-pacific-os", [
    stratum("p81-pacific-low", "Tumour PD-L1 below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("p81-pacific-low-initial", "Tumour PD-L1 below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("p158-pacific-low-os", "Tumour cell PD-L1 below 1% after imputation", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("siii-low-os", "PD-L1 tumour cell expression below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("siii-egfr-os", "Locally confirmed EGFR mutation", { subgroup, analysis: postHoc }),
  ]],
  ["p157-pacific-itt-claim", "p157-pacific-itt", [
    stratum("p81-pacific-low", "Tumour PD-L1 below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("p81-pacific-low-initial", "Tumour PD-L1 below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("p158-pacific-low-os", "Tumour cell PD-L1 below 1% after imputation", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("siii-low-os", "PD-L1 tumour cell expression below 1%", { subgroup, analysis: postHoc }, "Reports at different times or with different methods can count the same participants."),
    stratum("siii-egfr-os", "Locally confirmed EGFR mutation", { subgroup, analysis: postHoc }),
  ]],

  // ovarian-recurrent
  ["ovrec-mirasol-os", "ovrec-mirasol-os-hr", [
    stratum("ovrec-mirasol-prior-bev-os", "Previous bevacizumab", { subgroup, analysis: exploratory }),
  ]],

  // indolent-mantle-lymphoma
  ["iml-gallium-pfs", "iml-gallium-pfs", [
    stratum("p184-gallium-low", "Low baseline FLIPI score (0–1)", {}),
    stratum("35194005-inv-pfs-hr", "Patients enrolled at study sites in China", { subgroup, analysis: exploratory }, "Exploratory unpowered Chinese subgroup in GALLIUM; the 95% confidence interval crosses no effect."),
    stratum("35194005-irc-pfs-hr", "Patients enrolled at study sites in China", { subgroup, analysis: exploratory }, "Exploratory unpowered Chinese subgroup in GALLIUM (IRC-assessed); the 95% confidence interval crosses no effect."),
  ]],
  ["iml-augment-pfs", "iml-augment-pfs", [
    stratum("iml-augment-mzl-pfs", "Marginal zone lymphoma", { cancer, flSetting, flRituximab }, "This limits interpretation of the pooled result across both lymphomas."),
  ]],
  ["iml-augment-os", "iml-augment-os", [
    stratum("iml-augment-mzl-os-early", "Marginal zone lymphoma", { cancer, flSetting, flRituximab, subgroup, immature }, "This limits interpretation of the pooled result across both lymphomas."),
  ]],
  ["followup-iml-gallium-pfs", "iml-gallium-pfs", [
    stratum("p184-gallium-low", "Low baseline FLIPI score (0–1)", {}),
    stratum("35194005-inv-pfs-hr", "Patients enrolled at study sites in China", { subgroup, analysis: exploratory }, "Exploratory unpowered Chinese subgroup in GALLIUM; the 95% confidence interval crosses no effect."),
    stratum("35194005-irc-pfs-hr", "Patients enrolled at study sites in China", { subgroup, analysis: exploratory }, "Exploratory unpowered Chinese subgroup in GALLIUM (IRC-assessed); the 95% confidence interval crosses no effect."),
  ]],
  ["p184-gallium-higher-claim", "p184-gallium-higher", [
    stratum("35194005-inv-pfs-hr", "Patients enrolled at study sites in China", { subgroup, analysis: exploratory }, "Exploratory unpowered Chinese subgroup in GALLIUM; the 95% confidence interval crosses no effect."),
    stratum("35194005-irc-pfs-hr", "Patients enrolled at study sites in China", { subgroup, analysis: exploratory }, "Exploratory unpowered Chinese subgroup in GALLIUM (IRC-assessed); the 95% confidence interval crosses no effect."),
  ]],

  // thyroid-treatment
  ["thy-exam-pfs", "thy-exam-pfs-hr", [
    stratum("p28-exam-negative-pfs", "RET M918T-negative tumours", { subgroup, analysis: postHoc }),
    stratum("p28-exam-ras-pfs", "RAS-mutant tumours", { subgroup, analysis: postHoc }),
  ]],

  // pleural-mesothelioma
  ["meso-cm-os", "meso-cm-os", [
    stratum("meso-cm-epi", "Epithelioid histology", { subgroup }),
  ]],
  ["meso-kn-os", "meso-kn-os", [
    stratum("meso-kn-epi", "Epithelioid histology", { analysis: exploratory }),
  ]],

  // all-treatment
  ["all-inovate-os", "all-inovate-os", [
    stratum("p51-ino-translocation", "t(4;11) at baseline", { subgroup }),
  ]],

  // soft-tissue-sarcoma
  ["sts-eri-os", "sts-eri-os", [
    stratum("sts-eri-lms-os", "Leiomyosarcoma", { subgroup }),
    stratum("p13-rare-lms-uterine-os", "Patients with uterine leiomyosarcoma", { subgroup }),
    stratum("p13-rare-lms-nonuterine-os", "Patients with nonuterine leiomyosarcoma", { subgroup }),
  ]],

  // nasopharyngeal-carcinoma
  // Xie et al. split the randomised groups by nodal stage in a post hoc analysis.
  ["40233976-dmfs-hr-claim", "40233976-dmfs-hr", [
    stratum("40233976-n2-dmfs-hr", "N2 disease at enrolment", { subgroup, analysis: postHoc }),
    stratum("40233976-n3-dmfs-hr", "N3 disease at enrolment", { subgroup, analysis: postHoc }),
  ]],
  ["40233976-os-hr-claim", "40233976-os-hr", [
    stratum("40233976-n2-os-hr", "N2 disease at enrolment", { subgroup, analysis: postHoc }),
    stratum("40233976-n3-os-hr", "N3 disease at enrolment", { subgroup, analysis: postHoc }),
  ]],
  ["40233976-lrrfs-hr-claim", "40233976-lrrfs-hr", [
    stratum("40233976-n3-lrrfs-hr", "N3 disease at enrolment", { subgroup, analysis: postHoc }),
  ]],
  ["40233976-dfs-hr-claim", "40233976-dfs-hr", [
    stratum("40233976-n3-dfs-hr", "N3 disease at enrolment", { subgroup, analysis: postHoc }),
  ]],
  ["npc-cap-os-hr", "npc-cap-os-hr", [
    stratum("p14-gu-cap-negative", "Negative baseline plasma EBV DNA", { subgroup }),
  ]],
  ["npc-r309-pfs-hr", "npc-r309-pfs-hr", [
    stratum("p45-r309-cold-pfs", "A cold tumour microenvironment", { subgroup, analysis: exploratory }),
  ]],
  ["p14-gu-cap-age-claim", "p14-gu-cap-age", [
    stratum("p14-gu-cap-negative", "Negative baseline plasma EBV DNA", { subgroup }, "The subgroup report does not give a separate age-adjusted estimate here."),
  ]],
  ["followup-npc-r309-pfs-hr", "npc-r309-pfs-hr", [
    stratum("p45-r309-cold-pfs", "A cold tumour microenvironment", { subgroup, analysis: exploratory }),
  ]],
  // KEYNOTE-775 East Asia exploratory regional subgroup (PMID 38302725).
  ["gyn-k775-os", "gyn-k775-os", [
    stratum("38302725-os-pmmr-hr", "Patients enrolled in East Asia (Japan, Republic of Korea, and Taiwan) with pMMR tumors", { subgroup, analysis: exploratory }),
    stratum("38302725-os-dmmr-hr", "Patients enrolled in East Asia (Japan, Republic of Korea, and Taiwan) with dMMR tumors", { subgroup, analysis: exploratory }),
  ]],
  ["gyn-k775-p-os", "gyn-k775-p-os", [
    stratum("38302725-os-pmmr-hr", "Patients enrolled in East Asia (Japan, Republic of Korea, and Taiwan) with pMMR tumors", { subgroup, analysis: exploratory }),
  ]],
  ["gyn-k775-pfs", "gyn-k775-pfs", [
    stratum("38302725-pfs-pmmr-hr", "Patients enrolled in East Asia (Japan, Republic of Korea, and Taiwan) with pMMR tumors", { subgroup, analysis: exploratory }),
  ]],
  ["gyn-k775-p-pfs", "gyn-k775-p-pfs", [
    stratum("38302725-pfs-pmmr-hr", "Patients enrolled in East Asia (Japan, Republic of Korea, and Taiwan) with pMMR tumors", { subgroup, analysis: exploratory }),
  ]],
  ["39134529-pfs-hr-claim", "39134529-pfs-hr", [
    stratum("39134529-bm-no-pfs-hr", "No baseline brain metastasis", {}, "No formal interaction test between patients with and without brain metastases was printed."),
  ]],
  ["mprost-arasens-os", "arasens-os", [
    stratum("39527466-jp-os-hr", "Japanese patients", { subgroup, analysis: exploratory }, "This exploratory regional subgroup was underpowered with imbalanced arm sizes and high subsequent life-prolonging therapy in the placebo arm."),
  ]],
  // Pool 553: EMPOWER-Cervical 1 Japanese subgroup (post hoc) and KEYNOTE-048 Japanese five-year subgroup (exploratory)
  ["39325020-overall-os-hr-claim", "39325020-overall-os-hr", [
    stratum("39325020-jp-os-hr", "Patients enrolled in Japan (13 sites)", { subgroup, analysis: postHoc }),
  ]],
  ["39325020-overall-pfs-hr-claim", "39325020-overall-pfs-hr", [
    stratum("39325020-jp-pfs-hr", "Patients enrolled in Japan (13 sites)", { subgroup, analysis: postHoc }),
  ]],
  ["hn-k048-mono-cps20", "hn-k048-mono-os-cps20-2025", [
    stratum("39382718-pembro-cps20-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 20", { subgroup, analysis: exploratory }),
  ]],
  ["hn-k048-mono-cps1", "hn-k048-mono-os-cps1-2025", [
    stratum("39382718-pembro-cps20-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 20", { subgroup, analysis: exploratory }),
    stratum("39382718-pembro-cps1-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 1", { subgroup, analysis: exploratory }),
    stratum("36264378-pembro-cps1-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 1 (2019 cut)", { subgroup, analysis: exploratory }),
  ]],
  ["hn-k048-mono-total", "hn-k048-mono-os-total-2025", [
    stratum("39382718-pembro-cps20-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 20", { subgroup, analysis: exploratory }),
    stratum("39382718-pembro-cps1-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 1", { subgroup, analysis: exploratory }),
    stratum("39382718-pembro-total-os-hr", "Japanese patients in KEYNOTE-048, total Japanese population", { subgroup, analysis: exploratory }),
    stratum("36264378-pembro-cps1-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 1 (2019 cut)", { subgroup, analysis: exploratory }),
    stratum("36264378-pembro-total-os-hr", "Japanese patients in KEYNOTE-048, total Japanese population (2019 cut)", { subgroup, analysis: exploratory }),
  ]],
  ["hn-k048-combo-total", "hn-k048-combo-os-total-2025", [
    stratum("39382718-pembrochemo-cps20-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 20", { subgroup, analysis: exploratory }),
    stratum("39382718-pembrochemo-cps1-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 1", { subgroup, analysis: exploratory }),
    stratum("39382718-pembrochemo-total-os-hr", "Japanese patients in KEYNOTE-048, total Japanese population", { subgroup, analysis: exploratory }),
    stratum("36264378-pembrochemo-cps20-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 20 (2019 cut)", { subgroup, analysis: exploratory }),
    stratum("36264378-pembrochemo-cps1-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 1 (2019 cut)", { subgroup, analysis: exploratory }),
    stratum("36264378-pembrochemo-total-os-hr", "Japanese patients in KEYNOTE-048, total Japanese population (2019 cut)", { subgroup, analysis: exploratory }),
  ]],
  ["hn-k048-combo-cps20", "hn-k048-combo-os-cps20-2025", [
    stratum("39382718-pembrochemo-cps20-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 20", { subgroup, analysis: exploratory }),
    stratum("36264378-pembrochemo-cps20-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 20 (2019 cut)", { subgroup, analysis: exploratory }),
  ]],
  ["hn-k048-combo-cps1", "hn-k048-combo-os-cps1-2025", [
    stratum("39382718-pembrochemo-cps20-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 20", { subgroup, analysis: exploratory }),
    stratum("39382718-pembrochemo-cps1-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 1", { subgroup, analysis: exploratory }),
    stratum("36264378-pembrochemo-cps20-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 20 (2019 cut)", { subgroup, analysis: exploratory }),
    stratum("36264378-pembrochemo-cps1-os-hr", "Japanese patients in KEYNOTE-048, PD-L1 CPS >= 1 (2019 cut)", { subgroup, analysis: exploratory }),
  ]],
  // Pool 559: KEYNOTE-177 post hoc Asian subgroup
  ["mcrc-kn-pfs", "mcrc-kn-pfs", [
    stratum("36369901-pfs-hr", "Patients enrolled in Asia (Japan, Korea, Singapore, and Taiwan)", { timeOrigin, subgroup, analysis: postHoc }, "This unplanned post hoc regional subgroup was small and underpowered; its hazard ratio interval crosses no effect while pointing in the same direction as the global progression-free survival result."),
  ]],
  ["mcrc-kn-os", "mcrc-kn-os", [
    stratum("36369901-os-hr", "Patients enrolled in Asia (Japan, Korea, Singapore, and Taiwan)", { timeOrigin, subgroup, analysis: postHoc }, "This unplanned post hoc regional subgroup was small and underpowered with high effective crossover from chemotherapy; its hazard ratio interval crosses no effect while pointing in the same direction as the global overall survival result."),
  ]],

  ["mnsclc-checkmate-227-positive", "checkmate-227-os-hr-positive", [
    stratum(
      "36223558-os-hr-pdl1-1to49",
      "Tumour PD-L1 1% to 49%",
      { analysis: exploratory },
      "Exploratory five-year CheckMate 227 unstratified subgroup analysis; the study was not powered for subgroups, and the head claim reports all PD-L1 at least 1% at final follow-up.",
    ),
  ]],
  ["oes-nc-all", "oes-nc-all", [
    stratum("36401133-nivo-chemo-pdl1neg-os-hr", "Japanese subpopulation with tumour-cell PD-L1 < 1%", { timeOrigin, subgroup, analysis: exploratory }),
  ]],
  ["oes-ni-all", "oes-ni-all", [
    stratum("36401133-nivo-ipi-pdl1neg-os-hr", "Japanese subpopulation with tumour-cell PD-L1 < 1%", { timeOrigin, subgroup, analysis: exploratory }),
  ]],
  ["p75-nc-all-os-hr-claim", "p75-nc-all-os-hr", [
    stratum("36401133-nivo-chemo-pdl1neg-os-hr", "Japanese subpopulation with tumour-cell PD-L1 < 1%", { timeOrigin, subgroup, analysis: exploratory }),
  ]],
  ["p75-ni-all-os-hr-claim", "p75-ni-all-os-hr", [
    stratum("36401133-nivo-ipi-pdl1neg-os-hr", "Japanese subpopulation with tumour-cell PD-L1 < 1%", { timeOrigin, subgroup, analysis: exploratory }),
  ]],

  // Pool 567: ASTRUM-007 PD-L1 CPS 1 to <10 subgroup (interim OS)
  ["36732627-os-interim-hr-claim", "36732627-os-interim-hr", [
    stratum(
      "36732627-os-hr-cps-1-9",
      "PD-L1 expression 1 <= CPS < 10",
      { immature },
      "Prespecified lower PD-L1 subgroup in ASTRUM-007; the interim overall survival hazard ratio interval crosses no effect while pointing in the same direction as the overall intention-to-treat result.",
    ),
  ]],

  // Pool 566: CSNO2012001 prespecified MGMT promoter-methylated subgroup
  ["p566-hgg-os-hr-claim", "p566-hgg-os-hr", [
    stratum(
      "p566-hgg-mgmt-meth-os-hr",
      "MGMT promoter methylated",
      {},
      "Prespecified biomarker subgroup in CSNO2012001 with no formal interaction test reported; its hazard ratio points in the same direction as the overall survival result while its confidence interval crosses no difference.",
    ),
  ]],
  ["41611341-os-hr-claim", "41611341-os-hr", [
    stratum(
      "37641544-os-pdl1-low-hr",
      "PD-L1 below 1% or indeterminate",
      { subgroup, analysis: "Exploratory unstratified subgroup hazard ratio from the earlier TASUKI-52 overall survival cut without formal interaction testing." },
      "Unstratified subgroup hazard ratio in the earlier TASUKI-52 overall survival cut; its point estimate points in the same direction as the overall result while its confidence interval crosses no effect and no interaction test was reported.",
    ),
    stratum(
      "37641544-os-pdl1-high-hr",
      "PD-L1 50% or higher",
      { subgroup, analysis: "Exploratory unstratified subgroup hazard ratio from the earlier TASUKI-52 overall survival cut without formal interaction testing." },
      "Unstratified subgroup hazard ratio in the earlier TASUKI-52 overall survival cut; its point estimate points in the same direction as the overall result while its confidence interval crosses no effect and no interaction test was reported.",
    ),
  ]],
  ["aml-admiral-os", "aml-admiral-os-hr-2019", [
    stratum("35081255-os-flt3-tkd-hr", "FLT3-TKD mutation", { subgroup, analysis: exploratory },
      "Exploratory subgroup in the 2-year ADMIRAL follow-up without multiplicity adjustment; its confidence interval crosses no difference.",
    ),
    stratum("35081255-os-low-ar-hr", "Low FLT3-ITD allelic ratio", { subgroup, analysis: exploratory },
      "Exploratory subgroup in the 2-year ADMIRAL follow-up without multiplicity adjustment; its confidence interval crosses no difference.",
    ),
  ]],
  ["35081255-os-hr-claim", "35081255-os-hr", [
    stratum("35081255-os-flt3-tkd-hr", "FLT3-TKD mutation", { subgroup, analysis: exploratory },
      "Exploratory subgroup in the ADMIRAL extended follow-up without multiplicity adjustment; its confidence interval crosses no difference.",
    ),
    stratum("35081255-os-low-ar-hr", "Low FLT3-ITD allelic ratio", { subgroup, analysis: exploratory },
      "Exploratory subgroup in the ADMIRAL extended follow-up without multiplicity adjustment; its confidence interval crosses no difference.",
    ),
  ]],
  ["p197-fire-left-os-claim", "p197-fire-left-os", [
    stratum("35637412-ge65-left-os-hr", "Left-sided primary tumour, age ≥65 years", { subgroup, analysis: postHoc }, "Post hoc age subgroup within left-sided FIRE-3 RAS wild-type; the confidence interval crosses no difference and no interaction test is reported."),
  ]],
  ["36008722-os-hr-claim", "36008722-os-hr", [
    stratum("36008722-os-nonsquamous-hr", "Non-squamous histology", { analysis: exploratory },
      "Exploratory non-squamous histology subgroup in EMPOWER-Lung-3 with shorter follow-up; its confidence interval crosses no effect.",
    ),
  ]],
  ["33154570-raswt-os-hr-claim", "33154570-raswt-os-hr", [
    stratum("33154570-pp-right-os-hr", "Right-sided primary (per-protocol final analysis)", { subgroup, analysis: postHoc },
      "Retrospective right-sided primary subgroup in the FIRE-3 per-protocol final analysis without multiplicity adjustment; its confidence interval crosses no effect.",
    ),
    stratum("p197-fire-right-os", "Right-sided primary (retrospective analysis)", { subgroup, analysis: postHoc }),
    stratum("35637412-ge65-all-os-hr", "Age ≥65 years", { subgroup, analysis: postHoc }, "Post hoc age subgroup in FIRE-3 RAS wild-type; the confidence interval crosses no difference and no interaction test is reported."),
    stratum("35637412-lt65-right-os-hr", "Right-sided primary tumour, age <65 years", { subgroup, analysis: postHoc }, "Post hoc age and sidedness subgroup in FIRE-3 RAS wild-type; the confidence interval crosses no difference."),
    stratum("35637412-ge65-left-os-hr", "Left-sided primary tumour, age ≥65 years", { subgroup, analysis: postHoc }, "Post hoc age and sidedness subgroup in FIRE-3 RAS wild-type; the confidence interval crosses no difference."),
    stratum("35637412-ge65-right-os-hr", "Right-sided primary tumour, age ≥65 years", { subgroup, analysis: postHoc }, "Post hoc age and sidedness subgroup in FIRE-3 RAS wild-type; the confidence interval crosses no difference."),
  ]],
];

/** Run on source slices after the last pool. A restored Convex edition already includes these lines. */
export function appendNullStrata(slices: readonly (readonly [string, { claims: readonly ClaimInput[] }])[]) {
  const pending = new Map(additions.map(([id, supporting, lines]) => [id, { supporting, lines }] as const));
  if (pending.size !== additions.length) throw new Error("Duplicate claim in subgroup additions");
  for (const [, slice] of slices) {
    if (!slice.claims.some(c => pending.has(c.id))) continue;
    const claims = slice.claims.map(claim => {
      const entry = pending.get(claim.id);
      if (!entry) return claim;
      const { supporting, lines } = entry;
      if (!claim.evidence?.some(l => l.direction === "supports" && l.result === supporting)) {
        throw new Error(`Missing supporting line ${claim.id}/${supporting}`);
      }
      const seen = new Set(claim.evidence.map(l => l.result));
      for (const line of lines) {
        if (seen.has(line.result)) throw new Error(`Duplicate subgroup ${claim.id}/${line.result}`);
        seen.add(line.result);
      }
      pending.delete(claim.id);
      return { ...claim, evidence: [...claim.evidence, ...lines] };
    });
    Object.assign(slice, { claims });
  }
  if (pending.size) throw new Error(`Missing subgroup claims: ${[...pending.keys()].join(", ")}`);
}
