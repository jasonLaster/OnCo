import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "mtnbc-ascent-04-os-immature", kind: "undercutting", status: "residual",
    target: { claim: "mtnbc-ascent-04-pfs" }, basis: { result: "ascent-04-pfs-hr-itt" },
    statement: "Survival follow-up was immature at this analysis. KEYNOTE-355 tested adding pembrolizumab, whereas ASCENT-04 changed its partner. Matching hazard ratios cannot be chained into a survival estimate.",
  },
  {
    id: "mtnbc-sequence-selection", kind: "undercutting", status: "open",
    target: { claim: "mtnbc-adc-orders" }, basis: { claim: "mtnbc-no-order-rct" },
    statement: "Receptor status and treatment history influenced order. Short benefit on a second topoisomerase I payload is compatible with cross-resistance but cannot establish it or identify the better order.",
  },
  {
    id: "mtnbc-second-adc-selection", kind: "undermining", status: "residual",
    target: { claim: "mtnbc-adc-sg-first" }, basis: { result: "mtnbc-adc-low-tnbc-sg-first-pfs" },
    statement: "Only patients who reached both drugs entered ADC-Low. The analysis excluded people alive without progression at cutoff, which could shorten the estimated time on the second drug.",
  },
  {
    id: "mtnbc-db04-after-sg", kind: "undercutting", status: "residual",
    target: { claim: "mtnbc-db04-pfs" }, basis: { claim: "mtnbc-no-order-rct" },
    statement: "DESTINY-Breast04 compared trastuzumab deruxtecan with chemotherapy. Its small exploratory estimate does not measure the effect of switching after sacituzumab.",
  },
];
