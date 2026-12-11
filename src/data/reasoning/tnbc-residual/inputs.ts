import type { ModelInputInput } from "@/lib/reasoning/argument";

/**
 * The numbers the decision tool for triple-negative disease after chemotherapy shows a reader
 * (src/data/decision-tools/tnbc-after-chemotherapy.ts), each traced to the claim that should carry it. Where a card
 * states a figure from a different population or analysis than the claim, the scorecard says so rather than this file.
 */
const card = (c: string) => `tnbc-after-chemotherapy#${c}`;

export const inputs: ModelInputInput[] = [
  { id: "tnbc-card-rcb-rfs-10y", use: card("rcb-class"), label: "10-year relapse-free survival by RCB class, triple-negative (pCR, RCB-I, RCB-II, RCB-III)",
    values: [81, 55, 23], basis: "claim", claim: "rcb-separates-outcome-without-io" },
  { id: "tnbc-card-pcr-rfs-10y", use: card("pcr"), label: "10-year relapse-free survival after a complete response, triple-negative",
    values: [86], basis: "claim", claim: "rcb-separates-outcome-without-io" },
  { id: "tnbc-card-olaparib-idfs-4y", use: card("olaparib"), label: "4-year invasive disease-free survival, olaparib against placebo",
    values: [82.7, 75.4], basis: "claim", claim: "olaparib-idfs-gbrca-residual-without-io" },
  { id: "tnbc-card-olaparib-os-4y", use: card("olaparib"), label: "4-year overall survival, olaparib against placebo",
    values: [89.8, 86.4], basis: "claim", claim: "olaparib-os-gbrca-residual-without-io" },
  { id: "tnbc-card-capecitabine-dfs", use: card("capecitabine"), label: "Disease-free survival with and without capecitabine, CREATE-X triple-negative subgroup",
    values: [69.8, 56.1, 0.58], basis: "claim", claim: "capecitabine-dfs-residual-tnbc-without-io" },
  { id: "tnbc-card-capecitabine-os", use: card("capecitabine"), label: "Overall survival with and without capecitabine, CREATE-X triple-negative subgroup (shown as 79 rather than 70 of 100 at 5 years)",
    values: [78.8, 70.3, 0.52, 79, 70], basis: "claim", claim: "capecitabine-os-residual-tnbc-without-io",
    derivation: "79 and 70 round 78.8% and 70.3%; the card's 5 years is the defeater create-x-subgroup-rates-have-no-time-point." },
  { id: "tnbc-card-capecitabine-hand-foot", use: card("capecitabine"), label: "Hand-foot syndrome with capecitabine, CREATE-X", values: [73.4], basis: "unsourced",
    note: "Quoted on the card from CREATE-X; no safety claim for capecitabine alone has been written yet." },
  { id: "tnbc-card-kn522-os-5y", use: card("pembro-continues"), label: "5-year overall survival, KEYNOTE-522 pembrolizumab against placebo (whole trial)",
    values: [86.6, 81.7], basis: "unsourced",
    note: "Quoted on the card for the whole trial; the graph's pembrolizumab claims are by RCB class and no whole-trial claim carries it." },
];
