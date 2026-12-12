import extracted from "../../paper-results-colorectal.json";
import type { PaperResult } from "@/lib/paper-result";

// Attach graph metadata to the original full-text rows without mutating the shared JSON.
// Match by the published span and estimate, so a reordered table cannot redirect a claim.
type Metadata = Partial<Pick<Extract<PaperResult, { kind: "relative-effect" }>, "timeOrigin" | "hazards" | "analysis">>;
export const colorectal: Record<string, unknown[]> = { ...extracted };
function identify(pmid: keyof typeof extracted, prefix: string, estimate: number | undefined, id: string, cohort: string, metadata: Metadata, landmark?: { year: number; population: string }) {
  let matches = 0;
  colorectal[pmid] = colorectal[pmid].map(raw => {
    const row = raw as { id?: string; source: { text: string }; estimate?: number; population?: string; landmark?: { value: number } };
    if (!row.source.text.startsWith(prefix) || row.estimate !== estimate) return raw;
    if (landmark && (row.landmark?.value !== landmark.year || row.population !== landmark.population)) return raw;
    if (row.id) throw new Error("Already identified: " + row.id);
    matches++;
    return { ...row, id: "mcrc-" + id, cohort: "mcrc-" + cohort, ...metadata };
  });
  if (matches !== 1) throw new Error("Ambiguous colorectal result: " + id);
}

const randomized = { timeOrigin: "randomization" } as const;
const changing = { ...randomized, hazards: "non-proportional" } as const;
identify("35427471", "At final analysis, overall survival", 0.74, "kn-os-final", "kn", changing);
identify("35427471", "The estimated restricted mean survival time for overall", undefined, "kn-rmst", "kn", randomized);
identify("35427471", "Grade ≥3 treatment-related adverse events", undefined, "kn-safety", "kn-treated", {});
identify("35427471", "Discontinuation of pembrolizumab", undefined, "kn-stop", "kn-treated", {});
identify("37071094", "At the cutoff date, January 14", 0.82, "left-os", "left", changing);
identify("37071094", "Overall survival probabilities at 3", undefined, "left-landmark", "left", randomized, { year: 5, population: "Left-sided primary tumour (604 patients)" });
identify("37071094", "Median progression-free survival was 13.1", 1, "left-pfs", "left", randomized);
identify("37071094", "Median overall survival was 20.2", 1.09, "right-os", "right", { ...randomized, analysis: "exploratory" });
identify("37071094", "Median overall survival was 20.2", 1.43, "right-pfs", "right", { ...randomized, analysis: "exploratory" });
identify("40444708", "The median progression-free survival", 0.53, "breakwater-pfs", "breakwater", randomized);
identify("40444708", "The median overall survival", 0.49, "breakwater-os", "breakwater", randomized);
// NCT02928224 specifies randomisation for survival and first dose for progression.
identify("33503393", "The triplet combination resulted", 0.61, "beacon-os", "beacon", randomized);
identify("33503393", "median PFS was 4.5", 0.44, "beacon-pfs", "beacon", { timeOrigin: "start-of-treatment" });
identify("33503393", "Grade 3 or greater adverse events", undefined, "beacon-safety", "beacon-treated", {});
