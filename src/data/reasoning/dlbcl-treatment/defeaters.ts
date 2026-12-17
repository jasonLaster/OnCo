import type { Defeater } from "@/lib/reasoning/argument";

/**
 * Reasons to doubt a claim or a result in the DLBCL slice that the program cannot compute from result metadata:
 * why one CAR T-cell product failed where two succeeded, what crossover does to an overall survival comparison, the
 * cell-of-origin measurement problem, and what a bispecific trial's control arm went on to receive. Each quotation is a
 * span of the source read on the date below, never reworded.
 */
const ON = "2026-12-11";
const POLARIX_5Y = "https://pmc.ncbi.nlm.nih.gov/articles/PMC12680271/";
const TRANSFORM_PRIMARY = "https://pmc.ncbi.nlm.nih.gov/articles/PMC10646768/";
const STARGLO_3Y = "https://pmc.ncbi.nlm.nih.gov/articles/PMC13452341/";
const EPCORE = "https://pmc.ncbi.nlm.nih.gov/articles/PMC10115554/";

export const defeaters: Defeater[] = [
  {
    id: "dlbcl-belinda-delay-unexplained",
    target: { claim: "dlbcl-second-line-car-t-class-efs" },
    kind: "undercutting",
    statement: "In BELINDA, the median time from leukapheresis to infusion was 52 days, and more patients on tisagenlecleucel had progression at week 6 (25.9% against 13.8%). The abstract reports no comparison of prompt and late infusions, so delay remains a possible explanation for the null result.",
    basis: { result: "belinda-manufacturing-interval-2022" },
    status: "open",
  },
  {
    id: "dlbcl-car-t-trial-design-differences",
    target: { claim: "dlbcl-second-line-car-t-class-efs" },
    kind: "undercutting",
    statement: "TRANSFORM's authors set out how the trials differed: one cycle of bridging chemoimmunotherapy was allowed in TRANSFORM but only glucocorticoids in ZUMA-7, and TRANSFORM built in crossover for immediate treatment. The three trials therefore did not give the CAR T-cell arm the same wait or the same bridge, and none compared the products with each other.",
    basis: {
      quote: {
        label: "Abramson et al., TRANSFORM primary analysis, Blood 2023 (PMID 36542826), Discussion",
        url: TRANSFORM_PRIMARY,
        text: "The main differences were that 1 cycle of bridging therapy with 1 of the protocol-defined SOC regimens was allowed in TRANSFORM, whereas bridging therapy was limited to glucocorticoids in ZUMA-7; moreover, TRANSFORM included a built-in crossover, enabling immediate treatment with liso-cel (median, 15 days), which would not be achievable in a real-world setting.",
        checkedOn: ON,
      },
    },
    status: "open",
  },
  {
    id: "dlbcl-belinda-delivery-resolved",
    target: { claim: "dlbcl-belinda-efs" },
    kind: "undercutting",
    statement: "Could the null result reflect a trial in which few patients were given tisagenlecleucel?",
    basis: { result: "belinda-efs-hr-itt-2022" },
    status: "resolved",
    resolution: {
      statement: "In BELINDA 95.7% of the tisagenlecleucel group received it, against 32.5% of the standard-care group who reached transplant, so non-delivery does not account for the null result; late infusion and early progression remain unexplained.",
      basis: { result: "belinda-treatment-received-2022" },
    },
  },
  {
    id: "dlbcl-belinda-baseline-imbalance",
    target: { claim: "dlbcl-belinda-efs" },
    kind: "undermining",
    statement: "At baseline BELINDA's tisagenlecleucel group had more high-grade lymphoma (24.1% against 16.9%) and more patients with an International Prognostic Index score of 2 or higher (65.4% against 57.5%). The abstract does not say whether adjusting for them changes the hazard ratio.",
    basis: { result: "belinda-baseline-high-grade-2022" },
    status: "open",
  },
  {
    id: "dlbcl-zuma7-crossover-control-arm",
    target: { claim: "dlbcl-zuma7-os" },
    kind: "undercutting",
    statement: "More than half of ZUMA-7's control arm went on to receive CAR T-cell therapy off protocol, so the overall survival comparison sets CAR T-cell therapy in the second line against CAR T-cell therapy later for many control patients; the hazard ratio of 0.73 measures that sequence, not CAR T-cell therapy against none.",
    basis: {
      quote: {
        label: "Abramson et al., TRANSFORM primary analysis, Blood 2023 (PMID 36542826), Discussion",
        url: TRANSFORM_PRIMARY,
        text: "and in ZUMA-7, 56% of patients in the SOC arm received commercial CAR T-cell therapy as the third-line therapy.",
        checkedOn: ON,
      },
    },
    status: "residual",
  },
  {
    id: "dlbcl-transform-crossover-adjustment-model",
    target: { claim: "dlbcl-transform-os" },
    kind: "undermining",
    statement: "The crossover-adjusted hazard ratio of 0.566 comes from a model of survival without crossover on the same patients; it is not a randomized comparison, and the unadjusted hazard ratio of 0.757 includes 1 as its interval does.",
    basis: { result: "transform-os-hr-crossover-adjusted-3y-2025" },
    status: "residual",
  },
  {
    id: "dlbcl-polarix-coo-measurement",
    target: { claim: "dlbcl-polarix-abc-subgroup" },
    kind: "undercutting",
    statement: "The activated B-cell hazard ratios use gene-expression profiling, which the POLARIX authors say is hard to apply in routine care; immunohistochemistry, the test most laboratories run, misclassifies a fifth to a third of patients, so a reader's result by immunohistochemistry may not carry the subgroup's numbers.",
    basis: {
      quote: {
        label: "Morschhauser et al., POLARIX 5-year outcomes, J Clin Oncol 2025 (PMID 40991874), Discussion",
        url: POLARIX_5Y,
        text: "Using IHC as a surrogate for gene expression profiling to define a nongerminal center B-cell subset would result in misclassification of approximately 20%-30% of patients.",
        checkedOn: ON,
      },
    },
    status: "open",
  },
  {
    id: "dlbcl-polarix-subgroup-exploratory",
    target: { claim: "dlbcl-polarix-abc-subgroup" },
    kind: "undermining",
    statement: "The 5-year report calls the cell-of-origin analysis exploratory and cautions about sample size and baseline imbalance; it prints the hazard ratio for the activated B-cell subtype in its text but not for germinal-centre disease, which appears only in a forest plot this extraction did not read.",
    basis: {
      quote: {
        label: "Morschhauser et al., POLARIX 5-year outcomes, J Clin Oncol 2025 (PMID 40991874), Discussion",
        url: POLARIX_5Y,
        text: "Limitations of this 5-year analysis include interpretation of the subgroup analysis, which requires caution because of limited sample size and potential imbalances in baseline characteristics.",
        checkedOn: ON,
      },
    },
    status: "open",
  },
  {
    id: "dlbcl-polarix-5y-erratum",
    target: { claim: "dlbcl-polarix-pfs" },
    kind: "undermining",
    statement: "A published erratum to the 5-year report exists. This extraction used the open full text indexed in Europe PMC and did not read the erratum's content, so a correction to a number cited here cannot be ruled out.",
    basis: {
      quote: {
        label: "PubMed record of the erratum (PMID 41264903), title",
        url: "https://pubmed.ncbi.nlm.nih.gov/41264903/",
        text: "Erratum: Five-Year Outcomes of the POLARIX Study Comparing Pola-R-CHP and R-CHOP in Patients With Diffuse Large B-Cell Lymphoma.",
        checkedOn: ON,
      },
    },
    status: "open",
  },
  {
    id: "dlbcl-polarix-2y-os-interval-differs",
    target: { claim: "dlbcl-polarix-os" },
    kind: "undermining",
    statement: "The 2-year overall survival hazard ratio is printed with two intervals: 0.94 (95% CI 0.65 to 1.37) in the primary report and 0.94 (95% CI 0.67 to 1.33) in the 5-year report. Neither includes a benefit that excludes no effect, so the reading holds, but the two papers disagree on the interval and neither says why.",
    basis: {
      quote: {
        label: "Morschhauser et al., POLARIX 5-year outcomes, J Clin Oncol 2025 (PMID 40991874), abstract",
        url: "https://pubmed.ncbi.nlm.nih.gov/40991874/",
        text: "Although not statistically significant, overall survival analysis showed a HR of 0.85 (95% CI, 0.63 to 1.15) at the 5-year data cut compared with 0.94 (95% CI, 0.67 to 1.33) at the 2-year data cut.",
        checkedOn: ON,
      },
    },
    status: "residual",
  },
  {
    id: "dlbcl-starglo-regional-subgroups",
    target: { claim: "dlbcl-starglo-os" },
    kind: "undermining",
    statement: "STARGLO’s authors attribute regional differences in the subgroup analyses to small samples, differences at baseline and the treatments patients received next. The text reviewed from the 3-year report gives no regional hazard ratios, so whether the survival benefit holds in every region remains unclear.",
    basis: {
      quote: {
        label: "Abramson et al., STARGLO 3-year follow-up, Blood Adv 2026 (PMID 42269085), Results",
        url: STARGLO_3Y,
        text: "This finding was expected, considering the small sample sizes within these regional subgroups, the marked imbalances in baseline characteristics, and the reported differences in the type and use of next anti-lymphoma therapy across these distinct subgroups by arm and regions.",
        checkedOn: ON,
      },
    },
    status: "open",
  },
  {
    id: "dlbcl-starglo-control-arm-next-therapy",
    target: { claim: "dlbcl-starglo-os" },
    kind: "undercutting",
    statement: "After study treatment 13.2% of the rituximab arm received CAR T-cell therapy and 17.6% a bispecific antibody (4.4% and 1.1% in the glofitamab arm), so the comparison is with a chemotherapy-first pathway, not with the pathway a transplant-ineligible patient with access to a CAR T-cell product or bispecific would follow.",
    basis: { result: "starglo-subsequent-cart-3y-2026" },
    status: "residual",
  },
  {
    id: "dlbcl-epcore-regional-car-t-exposure",
    target: { claim: "dlbcl-epcoritamab-single-arm" },
    kind: "undermining",
    statement: "EPCORE NHL-1 saw regional differences in response rates and attributes them to more prior CAR T-cell exposure in North America; with no comparator arm, the response rates cannot be read against any control.",
    basis: {
      quote: {
        label: "Thieblemont et al., EPCORE NHL-1 dose expansion, J Clin Oncol 2023 (PMID 36548927), Results",
        url: EPCORE,
        text: "Of note, regional differences in ORRs and CR rates were observed, likely because of a higher proportion of patients with prior CAR T-cell exposure in North America.",
        checkedOn: ON,
      },
    },
    status: "open",
  },
  {
    id: "dlbcl-bispecific-cross-trial-caveat",
    target: { claim: "dlbcl-bispecific-versus-car-t-indirect", assumption: "second-line-car-t-as-context" },
    kind: "undercutting",
    statement: "The epcoritamab authors themselves caution that comparisons with CAR T-cell therapy depend on differences in patient populations and study designs, which is why no hazard ratio between the two is stated.",
    basis: {
      quote: {
        label: "Thieblemont et al., EPCORE NHL-1 dose expansion, J Clin Oncol 2023 (PMID 36548927), Discussion",
        url: EPCORE,
        text: "Results observed with epcoritamab in patients with relapsed or refractory LBCL favorably compare with those observed in approved antilymphoma immunotherapies, although differences in patient populations and study designs should be considered.",
        checkedOn: ON,
      },
    },
    status: "residual",
  },
  {
    id: "dlbcl-glofitamab-no-control", kind: "undercutting", status: "open", target: { claim: "dlbcl-glofitamab-single-arm" },
    statement: "Every participant received glofitamab. The complete response rate and the progression-free survival have no concurrent comparison, so they cannot rank it against a CAR T-cell product or another drug.",
    basis: { result: "np30179-cr-2022" },
  },
  {
    id: "dlbcl-after-car-t-no-control", kind: "undercutting", status: "open", target: { claim: "dlbcl-bispecific-after-car-t" },
    statement: "The rates come from subgroups of two single-arm trials. Nobody was assigned at random to a bispecific antibody or to another treatment after CAR T-cell therapy, so what either drug changed is unknown.",
    basis: { result: "epcore-cr-prior-cart-2023" },
  },
];
