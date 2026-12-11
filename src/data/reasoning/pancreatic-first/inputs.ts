import type { ModelInputInput as Input } from "@/lib/reasoning/argument";

const cardUse = (card: string) => "pancreatic-first-treatment#" + card;
const sourced = (card: string, id: string, label: string, values: number[], claim: string, derivation?: string): Input =>
  ({ id: "panc-card-" + id, use: cardUse(card), label, values, basis: "claim", claim, derivation });
const gap = (card: string, id: string, label: string, values: number[], note: string): Input =>
  ({ id: "panc-card-" + id, use: cardUse(card), label, values, basis: "unsourced", note });
const couple = (card: string) => sourced(card, card + "-relief", "Typical days to start feeling better after a stent", [2], "panc-drain-time",
  "Pancreatic Cancer UK says a couple of days. This is approximate.");
const clears = (card: string) => sourced(card, card + "-clear", "Approximate weeks for jaundice to clear after a stent", [2, 3], "panc-drain-time",
  "The patient page spells out two to three weeks. It gives no fixed date for starting chemotherapy.");
// Trial and drug names, CA 19-9, guideline identifiers and the First 60 days navigation title are identifiers.
// The card prints no survival percentages or medians. These belong to the trial claims, not to the cards.
export const inputs: Input[] = [
  ...["surgery-first", "borderline-chemo-first", "after-surgery-chemo"].map(card =>
    sourced(card, card + "-total", "Quoted row, approximate total months of modified FOLFIRINOX", [6], "panc-adjuvant-os",
      "The trial planned 24 weeks after surgery, approximately six four-week blocks. Splitting this total around surgery is an extrapolation (panc-perioperative-extrapolation).")),
  sourced("surgery-first", "postop-months", "Months of chemotherapy after surgery", [6], "panc-adjuvant-time"),
  couple("resectable-jaundice-stent"), clears("resectable-jaundice-stent"), clears("jaundice-before-chemo-stent"), couple("unresectable-jaundice-stent"),
  gap("borderline-chemo-first", "preop-months", "Usual UK months of modified FOLFIRINOX before restaging", [2, 4],
    "Alliance used eight fortnightly cycles. ESPAC5 used four cycles of conventional FOLFIRINOX. Neither establishes this usual UK range for the modified regimen."),
  sourced("borderline-chemo-first", "surgery-weeks", "Approximate weeks from chemotherapy completion to surgery", [6, 8], "panc-surgery-interval"),
  sourced("after-surgery-chemo", "cycles", "Headline cycles after surgery", [6], "panc-nice-adjuvant"),
  sourced("after-surgery-chemo", "start-weeks", "Weeks after surgery to begin chemotherapy if recovered", [12], "panc-adjuvant-time"),
  sourced("after-surgery-chemo", "prodige-year", "Publication year of the original PRODIGE report", [2018], "panc-adjuvant-os",
    "Publication year from the Europe PMC metadata for the early report (PMID 30575490)."),
  gap("locally-advanced-chemo", "consolidation", "Months before considering consolidation radiation", [6],
    "The current linked Cancer Research UK section does not reproduce the quoted six-month timing. See panc-consolidation-clock."),
  sourced("locally-advanced-chemo", "sbrt", "Radiation alone, treatment days", [5], "panc-local-radiation"),
  sourced("locally-advanced-chemo", "fields-year", "US device approval year", [2026], "panc-fields-access"),
  sourced("la-not-fit", "weekly", "Gemcitabine infusions per treatment week", [1], "panc-nice-local-single",
    "Once a week for three weeks followed by a week off, per Pancreatic Cancer UK."),
  sourced("metastatic-fit", "ecog", "ECOG scores for the NICE FOLFIRINOX offer and fit input", [0, 1], "panc-nice-met"),
  sourced("metastatic-fit", "interval", "Weeks between FOLFIRINOX cycles", [2], "panc-folfirinox-os"),
  sourced("metastatic-fit", "platinum", "Minimum weeks of first-line platinum before maintenance", [16], "panc-maintenance"),
  sourced("metastatic-fit", "appraisal", "Year NICE terminated the NALIRIFOX appraisal", [2025], "panc-nalirifox-access"),
  sourced("metastatic-less-fit", "nab-schedule", "Weekly doses of nab-paclitaxel plus gemcitabine and cycle length in weeks", [3, 4], "panc-mpact-os",
    "MPACT gave the combination on days 1, 8 and 15 every four weeks, three weekly doses per cycle."),
  sourced("team", "emergency-contact", "Hours of daily chemotherapy emergency contact coverage to ask about", [24], "panc-contact"),
];
