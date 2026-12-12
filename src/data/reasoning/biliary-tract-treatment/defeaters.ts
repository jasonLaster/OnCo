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
];
