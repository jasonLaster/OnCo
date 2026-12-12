import type { ModelInputInput } from "@/lib/reasoning/argument";
import { PaperResultSchema } from "@/lib/paper-result";

// Preserve the full-text extraction and its source-conflict note. The factorial dose
// comparison pools across cetuximab allocation. Do not annotate the cetuximab comparison.
export function bindLegacyResults(byPmid: Record<string, unknown[]>) {
  const dose = byPmid["25601342"];
  const [median, hr] = dose.slice(0, 2).map(row => PaperResultSchema.parse(row));
  if (median.kind !== "median-time-to-event" || median.groups[0].group !== "60 Gy" ||
      hr.kind !== "relative-effect" || hr.group !== "74 Gy" || hr.referenceGroup !== "60 Gy" ||
      median.endpoint !== "Overall survival" || hr.endpoint !== median.endpoint || median.id || hr.id) {
    throw new Error("Check RTOG dose comparison against the original extraction");
  }
  const clock = { cohort: "siii-dose", timeOrigin: "randomization" };
  dose[0] = { ...median, ...clock, id: "siii-dose-median" };
  // The Lancet Oncology abstract gives p=0.004; the full text (PMC4419359) states that this is the one-sided
  // log-rank value and that the two-sided value is 0.008. Checked 11 December 2026.
  dose[1] = { ...hr, ...clock, id: "siii-dose-os",
    hypothesisTest: { sidedness: "two-sided", pValue: 0.008, relation: "equal" } };

  // Insert the intermediate HR between the existing primary and five-year cuts.
  // Survival probabilities at different landmarks are distinct estimands.
  const pacific = byPmid["35108059"];
  const head = PaperResultSchema.parse(pacific[0]);
  if (head.kind !== "relative-effect" || head.id !== "wave9h-pacific-os-hr" || head.supersedes !== "wave9h-pacific-os-primary") {
    throw new Error("Check PACIFIC overall survival lineage");
  }
  pacific[0] = { ...head, supersedes: "siii-pacific-update" };

  // The five-year report also updates the earlier post hoc subgroup analysis.
  for (const [index, id, endpoint] of [[6, "siii-low-os", "Overall survival"], [7, "siii-low-pfs", "Progression-free survival"]] as const) {
    const row = PaperResultSchema.parse(pacific[index]);
    if (row.kind !== "relative-effect" || row.id || row.endpoint !== endpoint ||
        row.subgroup?.definition !== "PD-L1 tumour cell expression below 1%") {
      throw new Error("Check PACIFIC tumour staining subgroup");
    }
    pacific[index] = { ...row, id, cohort: "siii-low", timeOrigin: "randomization",
      ...(id === "siii-low-os" && { supersedes: "siii-low-os-intermediate" }) };
  }
}

export const inputs: ModelInputInput[] = [
  { id: "siii-pacific-survival", use: "nsclc-stage3-decision", label: "Five-year survival percentages with durvalumab and placebo after concurrent chemoradiotherapy",
    basis: "claim", claim: "wave9h-pacific-os-hr-claim", values: [42.9, 33.4] },
  { id: "siii-laura-median", use: "nsclc-stage3-decision", label: "Median months without progression with osimertinib and placebo after chemoradiotherapy",
    basis: "claim", claim: "wave9h-laura-pfs-hr-claim", values: [39.1, 5.6] },
];
