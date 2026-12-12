import extracted from "../../paper-results-ovarian-2026-12.json";

// Attach graph ids and cohorts to the MIRASOL and SORAYA rows already extracted from the full texts,
// without mutating the shared JSON. Match on kind, endpoint and the published span, so a reordered
// file cannot send a claim to the wrong number.
type Row = { id?: string; kind: string; endpoint?: string; estimate?: number; source: { text: string } };
export const ovarian: Record<string, unknown[]> = { ...extracted };

function identify(pmid: keyof typeof extracted, match: { kind: string; endpoint: string; prefix: string; estimate?: number }, id: string, cohort: string, timed = false) {
  let matches = 0;
  ovarian[pmid] = ovarian[pmid].map(raw => {
    const row = raw as Row;
    if (row.kind !== match.kind || row.endpoint !== match.endpoint || row.estimate !== match.estimate || !row.source.text.startsWith(match.prefix)) return raw;
    if (row.id) throw new Error("Already identified: " + row.id);
    matches++;
    return { ...row, id: "ovrec-" + id, cohort: "ovrec-" + cohort, ...(timed ? { timeOrigin: "randomization" } : {}) };
  });
  if (matches !== 1) throw new Error("Ambiguous recurrent ovarian result: " + id);
}

const pfsPrefix = "Investigator-assessed progression-free survival was significantly longer";
const pfsEndpoint = "Progression-free survival by investigator";
const osPrefix = "The median overall survival was 16.46";
identify("38055253", { kind: "median-time-to-event", endpoint: pfsEndpoint, prefix: pfsPrefix }, "mirasol-pfs-median", "mirasol", true);
identify("38055253", { kind: "comparison-test", endpoint: pfsEndpoint, prefix: pfsPrefix }, "mirasol-pfs-test", "mirasol", true);
identify("38055253", { kind: "median-time-to-event", endpoint: "Overall survival", prefix: osPrefix }, "mirasol-os-median", "mirasol", true);
identify("38055253", { kind: "relative-effect", endpoint: "Overall survival", prefix: osPrefix, estimate: 0.67 }, "mirasol-os-hr", "mirasol", true);
identify("38055253", { kind: "reported-percentage", endpoint: "Objective response by investigator", prefix: "Participants with response" }, "mirasol-orr", "mirasol");
identify("38055253", { kind: "observed-proportion", endpoint: "Ocular adverse events, any grade", prefix: "In the MIRV group, ocular adverse events occurred in 122" }, "mirasol-ocular", "mirasol-safety");
identify("38055253", { kind: "reported-percentage", endpoint: "Discontinued because of ocular adverse events", prefix: "A total of 4 participants" }, "mirasol-ocular-stop", "mirasol-safety");
identify("38055253", { kind: "relative-effect", endpoint: pfsEndpoint, prefix: "Previous exposure to bevacizumab Yes", estimate: 0.64 }, "mirasol-prior-bev-pfs", "mirasol-prior-bev", true);
identify("38055253", { kind: "relative-effect", endpoint: "Overall survival", prefix: "Previous exposure to bevacizumab Yes", estimate: 0.74 }, "mirasol-prior-bev-os", "mirasol-prior-bev", true);

identify("36716407", { kind: "reported-percentage", endpoint: "Confirmed objective response by investigator", prefix: "The study met its primary end point" }, "soraya-orr", "soraya");
identify("36716407", { kind: "observed-proportion", endpoint: "Blurred vision or keratopathy, any grade", prefix: "55/106 patients" }, "soraya-ocular", "soraya");
identify("36716407", { kind: "reported-percentage", endpoint: "Discontinuation because of treatment-related adverse events", prefix: "Overall, 9% of patients" }, "soraya-stop", "soraya");
