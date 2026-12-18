/**
 * Intervals a publication prints that do not contain the estimate printed beside them.
 *
 * A paper result keeps the publication's own figures, so where a table prints "5 (5.7–8.8)" the result stores a
 * median of 5 inside bounds of 5.7 and 8.8. `intervalProblems` (src/lib/paper-result-intervals.ts) reports every
 * such interval, and src/lib/paper-result-intervals.test.ts fails on any that is not listed here. An entry records
 * that the stored figures were compared with the article and match it: the disagreement is the publication's. It is
 * never a way to pass a transcription error, and it cannot excuse bounds stored on another scale from their estimate
 * (those take `scale` on the interval).
 *
 * An entry names the paper, the interval's path in the result, and the publication's words as the result quotes
 * them. The test requires those words in the result's quote, so an entry cannot outlive a re-read row, and requires
 * every entry to match a reported interval, so a corrected row drops its entry.
 *
 * Checked on 18 December 2026 against the PMC full text of each article, and for 38306898 against its supplement
 * (Supplemental Table 1, mmc1.docx).
 */
export type PrintedIntervalInconsistency = {
  pmid: string;
  /** Where the interval sits in the result, as `storedIntervals` names it: `groups[0].confidenceInterval`. */
  path: string;
  /** The estimate and interval as printed, exactly as the result's source or context quote holds them. */
  printed: string;
};

export const printedIntervalInconsistencies: PrintedIntervalInconsistency[] = [
  // Bournet 2016, Tables 2 and 4: several medians are printed below the lower limit of their own interval.
  { pmid: "27010960", path: "groups[0].confidenceInterval", printed: ">1 (96) 5 (5.7– 8.8)" },
  { pmid: "27010960", path: "groups[0].confidenceInterval", printed: ">n (123) 8 (9–12.3)" },
  { pmid: "27010960", path: "groups[0].confidenceInterval", printed: "Yes (116) 7 (8–10.8)" },
  { pmid: "27010960", path: "groups[0].confidenceInterval", printed: "Yes (147) 8 (8.7–12.3)" },
  { pmid: "27010960", path: "groups[1].confidenceInterval", printed: "No (146) 9 (10–12.9)" },
  { pmid: "27010960", path: "groups[0].confidenceInterval", printed: "Yes (53) 8 (8.7–11)" },
  { pmid: "27010960", path: "groups[0].confidenceInterval", printed: ">65 years (92) 9.5 (9.7–13.1)" },
  { pmid: "27010960", path: "groups[1].confidenceInterval", printed: "≤1 (122) 10.5 (11.2–14.2)" },
  { pmid: "27010960", path: "groups[0].confidenceInterval", printed: ">n (109) 9 (9.8–13.2)" },
  { pmid: "27010960", path: "groups[0].confidenceInterval", printed: "Yes (106) 9.5 (9.9–13.1)" },
  { pmid: "27010960", path: "groups[1].confidenceInterval", printed: "No (124) 9.5 (9.9–12.4)" },
  { pmid: "27010960", path: "groups[1].confidenceInterval", printed: "No (143) 9 (9.8–12.5)" },
  // The odds ratio lies below its whole interval.
  { pmid: "29378733", path: "confidenceInterval", printed: "0.14 (95% CI 0.32-0.64)" },
  // Accuracy is printed below both of its limits, in the validation set and in the training set.
  { pmid: "39559978", path: "measures[2].confidenceInterval", printed: "98.4% (98.46%, 98.52%)" },
  { pmid: "39559978", path: "measures[2].confidenceInterval", printed: "98.4% (98.84%, 98.89%)" },
  // Table 5 prints a negative coefficient with limits that contain it only with the sign reversed.
  { pmid: "42060621", path: "difference.confidenceInterval", printed: "−0.056 (−.015;.127)" },
  // Supplemental Table 1, average-onset rows: four coefficients fall outside their intervals.
  { pmid: "38306898", path: "confidenceInterval", printed: "Bacteroides -0.0614 0.7712 -0.0137 to 0.0577" },
  { pmid: "38306898", path: "confidenceInterval", printed: "Bacteroides -2.10E-03 0.6120 -0.0002 to 0.0001" },
  { pmid: "38306898", path: "confidenceInterval", printed: "Fusobacterium 0.0316 0.0031 0.0041 to 0.0261" },
  { pmid: "38306898", path: "confidenceInterval", printed: "Bacteroides 1.20E-03 0.0827 -0.0031 to 0.0005" },
];
