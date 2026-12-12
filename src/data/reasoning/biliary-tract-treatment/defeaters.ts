import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "btc-folfox-after-io", kind: "undercutting", status: "residual", target: { claim: "btc-abc06-os" },
    statement: "The trial studied progression on cisplatin and gemcitabine. It cannot establish the same benefit after chemotherapy combined with immunotherapy.",
    basis: { quote: { label: "ABC-06 eligibility", url: "https://clinicaltrials.gov/study/NCT01926236", checkedOn: "2026-12-11",
      text: "Patients must have failed no more than one prior course of chemotherapy (gemcitabine and cisplatin) with clear evidence of disease progression." } },
  },
  {
    id: "btc-claridhy-switch", kind: "undercutting", status: "residual", target: { claim: "btc-claridhy-os" },
    statement: "Many patients on placebo switched to ivosidenib. The original comparison includes switching, and the model depends on assumptions about treatment timing.",
    basis: { result: "btc-claridhy-os" },
  },
  {
    id: "btc-fight-control", kind: "undercutting", status: "residual", target: { claim: "btc-fight-orr" },
    statement: "Without a control group, response to pemigatinib cannot establish a survival advantage over chemotherapy.",
    basis: { result: "btc-fight-orr" },
  },
  {
    id: "btc-herizon-selection", kind: "undercutting", status: "residual", target: { claim: "btc-herizon-high-orr" },
    statement: "The strongly staining subgroup belongs to the broader response cohort. Neither estimate establishes a survival gain over another treatment.",
    basis: { result: "btc-herizon-orr" },
  },
  ...[["claridhy-os", "claridhy-os"], ["claridhy-pfs", "claridhy-pfs"]].map(([id, target]): Defeater => ({
    id: "btc-" + id + "-pre-io", kind: "undercutting", status: "residual", target: { claim: "btc-" + target },
    statement: "Enrolment ran from February 2017 to January 2019, before the first-line immunotherapy trials began recruiting in 2019 (registry start dates for TOPAZ-1 and KEYNOTE-966). The trial cannot show the same benefit after chemotherapy combined with immunotherapy.",
    basis: { quote: { label: "ClarIDHy, abstract", url: "https://pubmed.ncbi.nlm.nih.gov/32416072/", checkedOn: "2026-12-11",
      text: "Between Feb 20, 2017, and Jan 31, 2019, 230 patients were assessed for eligibility, and as of the Jan 31, 2019 data cutoff date, 185 patients were randomly assigned to ivosidenib (n=124) or placebo (n=61)." } },
  })),
  {
    id: "btc-fight-pre-io", kind: "undercutting", status: "residual", target: { claim: "btc-fight-orr" },
    statement: "Enrolment ran from January 2017 to March 2019, before the first-line immunotherapy trials began recruiting in 2019 (registry start dates for TOPAZ-1 and KEYNOTE-966). The response rate cannot be assumed after chemotherapy combined with immunotherapy.",
    basis: { quote: { label: "FIGHT-202, abstract", url: "https://pubmed.ncbi.nlm.nih.gov/32203698/", checkedOn: "2026-12-11",
      text: "Between Jan 17, 2017, and March 22, 2019, 146 patients were enrolled: 107 with FGFR2 fusions or rearrangements, 20 with other FGF/FGFR alterations, 18 with no FGF/FGFR alterations, and one with an undetermined FGF/FGFR alteration." } },
  },
  {
    id: "btc-herizon-pre-io", kind: "undercutting", status: "residual", target: { claim: "btc-herizon-high-orr" },
    statement: "Enrolment ran from September 2020 to March 2022, after the first-line immunotherapy trials began recruiting. The abstract does not say whether participants had received a checkpoint inhibitor, so the response rate cannot be assumed after chemotherapy combined with immunotherapy.",
    basis: { quote: { label: "HERIZON-BTC-01, abstract", url: "https://pubmed.ncbi.nlm.nih.gov/37276871/", checkedOn: "2026-12-11",
      text: "Between Sept 15, 2020, and March 16, 2022, 87 patients were enrolled in HERIZON-BTC-01: 80 in cohort 1 (45 [56%] were female and 35 [44%] were male; 52 [65%] were Asian; median age was 64 years [IQR 58-70]) and seven in cohort 2 (five [71%] were male and two [29%] were female; five [71%] were Asian; median age was 62 years [IQR 58-77])." } },
  },
];
