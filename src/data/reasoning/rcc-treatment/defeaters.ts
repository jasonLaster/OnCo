import type { Defeater } from "@/lib/reasoning/argument";

/**
 * Reasons to doubt a claim or a result in the renal cell carcinoma slice that the program cannot compute from result
 * metadata alone: why one adjuvant checkpoint trial succeeded where three did not, an overall survival estimate that
 * has not matured, later treatment that can narrow a first-line survival difference, and risk subgroups that were not
 * built to be compared.
 */
const ON = "2026-12-11";

export const defeaters: Defeater[] = [
  {
    id: "rcc-cm214-after-adjuvant-pd1", target: { claim: "rcc-1l-nivolumab-ipilimumab-os-intermediate-poor" }, kind: "undercutting", status: "residual",
    statement: "CheckMate 214 estimates first-line survival in advanced disease. Applying that estimate after recurrence on or following adjuvant pembrolizumab is uncertain because prospective evidence after prior PD-1 blockade is limited.",
    basis: { quote: { label: "SITC renal cell carcinoma guideline, version 3.0, recurrence after adjuvant pembrolizumab", checkedOn: ON, url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13034276/",
      text: "Unfortunately, at the time of guideline publication, there are limited prospective data to inform subsequent treatment options for these patients," } },
  },
  {
    id: "rcc-adjuvant-split-eligibility-and-regimen",
    target: { claim: "rcc-adj-checkpoint-class-dfs" },
    kind: "undercutting",
    statement: "IMmotion010 admitted renal cell carcinoma with either a clear cell or a sarcomatoid component, where KEYNOTE-564 required a clear cell component, and the regimens differ in drug, target and length. Does eligibility or regimen explain why one trial found a disease-free survival benefit and three did not? None of the four compares the drugs with one another, so the reports leave the reason open.",
    basis: {
      quote: {
        label: "Bex et al., IMmotion010, Lancet 2022 (PMID 36099926), abstract",
        url: "https://pubmed.ncbi.nlm.nih.gov/36099926/",
        text: "Eligible patients were patients aged 18 years or older with renal cell carcinoma with a clear cell or sarcomatoid component and increased risk of recurrence.",
        checkedOn: ON,
      },
    },
    status: "open",
  },
  {
    id: "rcc-kn564-overall-survival-not-mature",
    target: { claim: "rcc-adj-pembrolizumab-os" },
    kind: "undermining",
    statement: "Overall survival is the key secondary end point of KEYNOTE-564 and median overall survival was not reached in either arm at the fourth interim analysis, so the hazard ratio of 0.66 is an interim estimate that may move with longer follow-up.",
    basis: { result: "kn564-os-hr-itt-2026" },
    status: "residual",
  },
  {
    id: "rcc-kn564-disease-free-survival-as-surrogate",
    target: { claim: "rcc-adj-pembrolizumab-dfs" },
    kind: "undercutting",
    statement: "Disease-free survival after nephrectomy stands in for the outcome that matters, living longer. Does a longer time without recurrence mean longer survival?",
    basis: { claim: "rcc-adj-pembrolizumab-os" },
    status: "residual",
  },
  {
    id: "rcc-cm214-favorable-risk-response-lower",
    target: { claim: "rcc-1l-nivolumab-ipilimumab-os-favorable" },
    kind: "undercutting",
    statement: "In favourable-risk disease the objective response rate at 8 years was 29.6% with nivolumab plus ipilimumab and 51.6% with sunitinib. Does a survival estimate that includes no effect hide early disease control that favoured sunitinib?",
    basis: { result: "cm214-orr-fav-2024" },
    status: "residual",
  },
  {
    id: "rcc-cm9er-later-treatment-narrows-difference",
    target: { claim: "rcc-1l-nivolumab-cabozantinib-os-narrowing" },
    kind: "undercutting",
    statement: "More patients given sunitinib than nivolumab plus cabozantinib went on to later systemic treatment (40.5% against 25.1% at the 44-month analysis). Could later treatment, including checkpoint inhibitors given after sunitinib, account for part of the narrowing of the hazard ratio?",
    basis: {
      quote: {
        label: "CheckMate 9ER extended follow-up, ESMO Open 2024 (PMID 38642472), Results",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11046044/",
        text: "Among the ITT population, a higher proportion of patients in the SUN arm (133/328, 40.5%) received any subsequent systemic anticancer therapy compared with the NIVO + CABO arm (81/323, 25.1%; Table 2).",
        checkedOn: ON,
      },
    },
    status: "open",
  },
  {
    id: "rcc-clear-imdc-not-a-stratification-factor",
    target: { claim: "rcc-1l-lenvatinib-pembrolizumab-os-intermediate-poor" },
    kind: "undercutting",
    statement: "CLEAR stratified randomization by MSKCC risk and region, not by IMDC risk, so the arms were not balanced on IMDC group by design and the intermediate- plus poor-risk hazard ratio comes from a grouping made after the fact.",
    basis: {
      quote: {
        label: "CLEAR final prespecified overall survival analysis, J Clin Oncol 2024 (PMID 38227898), Figure 2 legend",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11095851/",
        text: "The IMDC risk group was not a stratification factor, and relevant data were derived programmatically.",
        checkedOn: ON,
      },
    },
    status: "residual",
  },
  {
    id: "rcc-favorable-risk-subgroups-hold-few-events",
    target: { claim: "rcc-1l-favorable-risk-os-benefit-not-shown" },
    kind: "undermining",
    statement: "Favourable-risk disease is the smallest IMDC group and its subgroups hold few deaths, so an interval that includes no effect does not show that no difference exists; the trial investigators describe these analyses as not powered to detect one.",
    basis: {
      quote: {
        label: "CLEAR final prespecified overall survival analysis, J Clin Oncol 2024 (PMID 38227898), Results",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11095851/",
        text: "OS was similar in the favorable-risk group; however, there were a low number of events in this subgroup and these analyses were not powered to detect such differences",
        checkedOn: ON,
      },
    },
    status: "residual",
  },
];
