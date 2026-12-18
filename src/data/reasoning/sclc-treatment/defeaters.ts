import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "sclc-adriatic-population", kind: "undercutting", status: "residual", target: { claim: "sclc-adriatic-os" },
    statement: "Randomisation followed concurrent platinum chemoradiotherapy in people without progression. The trial leaves benefit after sequential chemoradiotherapy or progression uncertain.",
    basis: { result: "sclc-adriatic-os" },
  },
  {
    id: "sclc-convert-equivalence", kind: "undercutting", status: "residual", target: { claim: "sclc-convert-os" },
    statement: "CONVERT was designed to show that once-daily radiotherapy was superior. The result leaves equivalence and non-inferiority unresolved.",
    basis: { result: "sclc-convert-os" },
  },
  {
    id: "sclc-first-line-indirect", kind: "undercutting", status: "residual", target: { claim: "sclc-indirect-first-line", assumption: "separate-trials-read-side-by-side" },
    statement: "A comparison of the published survival estimates cannot separate the effects of checkpoint choice, platinum choice, chemotherapy duration and patient selection.",
    basis: { claim: "sclc-no-head-to-head" },
  },
  {
    id: "sclc-caspian-treme-nominal", kind: "undercutting", status: "residual", target: { claim: "sclc-caspian-treme-os", result: "sclc-caspian-treme-update-os" },
    statement: "A nominal test at longer follow-up cannot overturn the failed prespecified comparison. The trial did not test the incremental effect of tremelimumab in a formal comparison against durvalumab plus chemotherapy.",
    basis: { result: "sclc-caspian-treme-os" },
  },
  {
    id: "sclc-imforte-selection", kind: "undercutting", status: "residual", target: { claim: "sclc-imforte-os" },
    statement: "Only participants eligible for maintenance after atezolizumab induction entered the randomised comparison. The survival clock starts at maintenance, and these results do not establish benefit after a different induction regimen.",
    basis: { result: "sclc-imforte-os" },
  },
  {
    id: "sclc-slotman-mri", kind: "undercutting", status: "residual", target: { claim: "sclc-slotman-os" },
    statement: "The earlier trial used symptom-triggered imaging and did not require a negative baseline brain MRI. Its survival result cannot establish a benefit when regular MRI surveillance is available.",
    basis: { result: "sclc-takahashi-os" },
  },
  {
    id: "sclc-takahashi-futility", kind: "undermining", status: "residual", target: { claim: "sclc-takahashi-os" },
    statement: "The trial stopped for futility. Its survival comparison did not establish equivalence. It enrolled people with extensive-stage disease and relied on regular MRI follow-up.",
    basis: { result: "sclc-takahashi-os" },
  },
  {
    id: "sclc-limited-pci-follow-up", kind: "undercutting", status: "open", target: { claim: "sclc-limited-pci-survival-gap" },
    statement: "MAVERICK reported a cognitive benefit with MRI surveillance alone. Final survival analysis is still needed to assess survival non-inferiority.",
    basis: { quote: { label: "SWOG MAVERICK conference summary", checkedOn: "2026-12-11",
      url: "https://www.swog.org/news-events/news/2026/09/18/brain-mri-surveillance-without-pci-improves-sclc-cognitive-outcomes",
      text: "without an apparent difference in overall survival" } },
  },
  {
    id: "sclc-dellphi301-no-control", kind: "undercutting", status: "resolved", target: { claim: "sclc-dellphi301-response" },
    statement: "The early dose cohorts had no chemotherapy control, leaving a comparative survival question.",
    basis: { result: "sclc-dellphi301-response" },
    resolution: { statement: "A subsequent randomised trial answered the survival question after first-line platinum. The earlier response estimate still describes its own previously treated cohort.",
      basis: { claim: "sclc-dellphi304-os" } },
  },
  {
    id: "sclc-dellphi304-control", kind: "undercutting", status: "residual", target: { claim: "sclc-dellphi304-os" },
    statement: "The survival comparison used the pooled investigator-choice chemotherapy arm. Its result does not establish the same survival difference against each chemotherapy individually or against platinum rechallenge.",
    basis: { result: "sclc-dellphi304-os" },
  },
  {
    id: "sclc-basket-us-withdrawal", kind: "undercutting", status: "residual", target: { claim: "sclc-basket-response" },
    statement: "The historical response rate does not establish current US approval for single-agent treatment after progression on platinum.",
    basis: { claim: "sclc-us-relapse-withdrawn" },
  },
  {
    id: "sclc-basket-atlantis-context", kind: "undercutting", status: "residual", target: { claim: "sclc-basket-response" },
    statement: "ATLANTIS tested lurbinectedin with doxorubicin. It cannot answer the survival question for the single agent.",
    basis: { claim: "sclc-atlantis-os" },
  },
  {
    id: "sclc-basket-no-control", kind: "undercutting", status: "residual", target: { claim: "sclc-basket-response" },
    statement: "Tumour responses in a single-arm cohort cannot establish a survival benefit over another treatment.",
    basis: { result: "sclc-basket-response" },
  },
  {
    id: "sclc-atlantis-different-regimen", kind: "undercutting", status: "residual", target: { claim: "sclc-atlantis-os" },
    statement: "ATLANTIS tested a different dose of lurbinectedin with doxorubicin. Its negative result leaves the comparative survival effect of single-agent lurbinectedin unresolved.",
    basis: { result: "sclc-atlantis-os" },
  },
  {
    id: "sclc-dellphi301-rate-no-control", kind: "undercutting", status: "open", target: { claim: "sclc-dellphi301-response" },
    statement: "The later randomised trial answered the survival question. The response rate of this dose cohort still has no concurrent comparison.",
    basis: { result: "sclc-dellphi301-response" },
  },
];
