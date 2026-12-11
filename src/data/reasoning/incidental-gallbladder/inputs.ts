import type { ModelInputInput } from "@/lib/reasoning/argument";

const row = (card: string, id: string, label: string, values: number[], claim: string, derivation?: string): ModelInputInput =>
  ({ id: `igbc-card-${id}`, use: `incidental-gallbladder-cancer#${card}`, label, values, basis: "claim", claim: `igbc-${claim}`, derivation });
const sections = (card: string) => row(card, `${card}-sections`, "Minimum routine sections in high-incidence areas", [3], "sample",
  "The AHPBA abstract spells out three sections in addition to the cystic duct margin.");

// Classification labels, anatomical segments and protocol names are identifiers. For repeated figures
// retain a separate use on each card so that a correction reaches every occurrence.
export const inputs: ModelInputInput[] = [
  row("no-further-surgery", "mucosa", "Mucosal cancer survival horizon in years and upper end in percent", [5, 100], "mucosa"),
  sections("early-margin-involved"), sections("early-margin-unknown"), sections("margin-unknown"),
  ...["margin-involved", "margin-clear"].map(card => row(card, card, "Duct management at the second operation", [2], "duct",
    "The index cholecystectomy is the first operation. Re-resection is the second, whether or not duct resection is needed.")),
  row("re-resection", "ideal", "Quoted care row target interval in weeks", [4, 8], "window"),
  row("re-resection", "segments", "Liver segments IVb and V", [4, 5], "extent", "Roman numerals IV and V identify liver segments, with IVb the specified part of IV."),
  row("t1b-debate", "kim", "Years, simple and extended disease-specific survival percentages, P value and analysed patients", [5, 93.7, 95.5, 0.496, 237], "t1b-dss"),
  row("timing", "ethun", "US reoperations, window in weeks, median survival months inside, before and after the window and log-rank P", [207, 4, 8, 40.4, 17.4, 22.4, 0.03], "window"),
  row("timing", "ipd", "Timing hazard ratio, confidence level and bounds", [1.29, 95, 0.79, 2.10], "pool"),
  row("timing", "review", "Review population described on the card as the pooled patient count", [2067], "pool"),
  row("timing", "review-year", "Publication year of the timing review", [2026], "pool", "Europe PMC indexes the Selvakumar paper in HPB in 2026. This is the journal year, not the search year."),
  row("staging", "nodes", "Minimum target node yield", [6], "nodes", "The AHPBA consensus spells out at least six nodes."),
  ...["lvi-present", "lvi-absent", "lvi-unknown"].map(card => row(card, card, "Advanced T categories in the CAPBIL prognostic analysis", [3, 4], "pni",
    "The HPB abstract groups T3 and T4 together. This is a stage grouping in that cohort, not an extension of the aid to T4.")),
  row("spill-unknown", "index", "Perforation history at the first operation", [1], "spill-history",
    "The operation being reviewed for spillage is the index cholecystectomy, before any re-resection."),
  row("perforated", "ports", "Approximate port-site incidence in percent across the review", [10], "port-rate"),
  row("intact", "ports-intact", "The same overall incidence, with no intact-specific denominator", [10], "port-rate"),
  row("adjuvant", "dose", "BILCAP dose in mg per square metre, doses per day, first and last dosing days, cycle days and cycles", [1250, 2, 1, 14, 21, 8], "schedule",
    "Primrose's methods give 1250 mg per square metre twice daily, days 1–14 of 21 for eight cycles. Twice means two doses daily."),
  row("adjuvant", "duration", "Guideline duration in months", [6], "offer"),
  row("adjuvant", "ahpba", "T range and nodal category in the quoted recommendation after R0 resection", [2, 4, 1], "radiation",
    "AHPBA specifies T2 through T4 with N1 disease. These are categories in the source, not measurements."),
  row("adjuvant", "phase", "SWOG S0809 study phase", [2], "radiation", "The indexed study title gives phase II."),
  row("adjuvant", "acticca-share", "ACTICCA-1 gallbladder fraction in percent", [16], "acticca", "Round the 16.2% in the published comparison to a whole percentage."),
  row("adjuvant", "acticca-year", "ACTICCA-1 publication year", [2026], "acticca", "Europe PMC gives first publication on 24 October 2026 for the Stein paper."),
  row("adjuvant", "completion-dfs", "CAPBIL disease-free months by completion and P", [35, 15, 0.021], "completed-dfs"),
  row("adjuvant", "completion-os", "CAPBIL overall survival months by completion and P", [47, 26, 0.009], "completed-os"),
  row("adjuvant", "reports", "UK CAPBIL reports compared", [2], "matched", "Count the incidental BJS analysis and the HPB surgical analysis once each. They are not independent replications."),
  row("uk-pathway", "centres", "UK centres", [24], "uk-rate"),
  row("uk-pathway", "liver", "Liver resections, percentage of incidental cancers and segment IVb/V percentage of liver resections", [193, 67.7, 97.9], "uk-rate"),
  row("uk-pathway", "fraction", "Approximate fraction having liver surgery", [2, 3], "uk-rate", "The card describes 67.7% as roughly two thirds."),
  row("uk-pathway", "segments-uk", "Anatomical labels in segment 4B/5", [4, 5], "uk-rate", "CAPBIL calls the operation segment 4B/5 resection."),
  row("uk-pathway", "liver-dfs", "Disease-free months with and without liver surgery and upper P bound", [51, 15, 0.001], "uk-dfs"),
  row("uk-pathway", "liver-os", "Overall survival months with and without liver surgery and upper P bound", [72, 26, 0.001], "uk-os"),
  row("uk-pathway", "nodal-dfs", "Nodal disease and DFS, adjusted HR, confidence level, bounds and P", [2.04, 95, 1.30, 3.20, 0.002], "nodal-dfs"),
  row("uk-pathway", "stage-os", "T3–T4 and OS, adjusted HR, confidence level, bounds and P", [1.70, 95, 1.04, 2.77, 0.034], "prognosis-os"),
  row("uk-pathway", "nodal-os", "Nodal disease and OS, adjusted HR, confidence level, bounds and P", [2.15, 95, 1.33, 3.48, 0.002], "prognosis-os"),
];
