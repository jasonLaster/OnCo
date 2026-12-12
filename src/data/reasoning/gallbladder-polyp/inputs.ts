import type { ModelInputInput } from "@/lib/reasoning/argument";

const row = (card: string, id: string, label: string, values: number[], claim: string, derivation?: string): ModelInputInput =>
  ({ id: `gbpolyp-card-${id}`, use: `gallbladder-polyp#${card}`, label, values, basis: "claim", claim: `gbpolyp-${claim}`, derivation });
const factors = "Count the four listed factors. One suffices. Age and focal thickness both use strict greater-than thresholds.";
const schedule = "Count the three specified scans. The first time is in months and the other two are in years.";

export const inputs: ModelInputInput[] = [
  row("gone", "gone", "Panel agreement on ending monitoring, percent", [89], "gone"),
  row("surgery-10mm", "size", "Minimum size in mm and panel agreement in percent", [10, 100], "operate"),
  row("surgery-10mm", "half", "Share of sized surgical specimens meeting the threshold, percent and mm", [50, 10], "pathology",
    "The paper says fifty percent among specimens with size recorded. Its 1 cm threshold equals 10 mm."),
  row("reached-10", "reached", "Threshold reached in mm and panel agreement in percent", [10, 78], "reached"),
  row("surgery-6-9-risk", "band", "Size range in mm and panel agreement in percent", [6, 9, 100], "operate-risk"),
  row("surgery-6-9-risk", "factors", "Minimum factors, total factors, age in years and focal thickening in mm", [1, 4, 60, 4], "operate-risk", factors),
  row("surgery-6-9-risk", "age", "Age review year and threshold in years", [2016, 60], "age"),
  row("surgery-6-9-risk", "ethnicity", "Year attributed to the ethnicity review on the card and in the hint", [2020], "ethnicity"),
  row("follow-up", "mid", "No risk factors, mm range and panel agreement in percent", [6, 9, 89], "watch-mid"),
  row("follow-up", "small", "With risk factors, maximum mm and panel agreement in percent", [5, 89], "watch-small"),
  row("follow-up", "visits", "Scans, first month, subsequent years and stable stopping year", [3, 6, 1, 2, 2], "watch-mid", schedule),
  row("follow-up", "growth", "Growth in mm in the measurement question", [2], "review"),
  row("no-follow-up", "discharge", "Maximum size in mm and panel agreement in percent", [5, 100], "discharge"),
  row("no-follow-up", "check", "Number of risk factors to exclude", [4], "operate-risk", factors),
  row("no-follow-up", "cohort", "More than this many adults scanned", [600000], "crude",
    "The cohort included 622,227 adults, exceeding the rounded lower bound of 600,000."),
  row("no-follow-up", "yield", "Tens of thousands of scans for one cancer, underlying estimate", [95624, 1], "yield"),
  row("grew-2mm", "review", "Minimum increase in mm, interval in years and panel agreement in percent", [2, 2, 78], "review"),
  row("symptoms", "symptoms", "Panel agreement on counselling and surgery, percent", [100], "symptoms"),
  row("symptoms", "pain", "Approximate number in ten with persistent pain as described by the guideline", [6, 10], "pain",
    "The guideline reports 85 of 140, or 60.7%. Rounding to the nearest tenth gives six in ten."),
  row("clarify-shape", "shape", "One open risk factor, focal wall thickening threshold in mm and panel agreement in percent", [1, 4, 100], "operate-risk", factors),
  row("ultrasound", "imaging", "Panel agreement on initial ultrasound, percent", [100], "ultrasound"),
  // The always-present ultrasound card carries the version and comparison notes for the whole aid.
  row("ultrasound", "version", "Guideline issue year and number of recommendations", [2022, 8], "ultrasound",
    "The linked European Radiology publication appeared in the 2022 issue. Its abstract numbers the main recommendations from 1 through 8."),
  row("ultrasound", "revision", "Conditional revision target year", [2025], "revision"),
  row("ultrasound", "comparison", "Historical North American no-follow-up limit, strictly below this many mm", [7], "other-guidance"),
];
