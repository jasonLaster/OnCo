import type { Defeater } from "@/lib/reasoning/argument";

function limit(id: string, claim: string, result: string, statement: string, status: "open" | "residual" = "residual"): Defeater {
  return { id: "mcrc-" + id, target: { claim: "mcrc-" + claim }, kind: "undercutting", status, statement, basis: { result: "mcrc-" + result } };
}

export const defeaters: Defeater[] = [
  limit("kn-changing-hazards", "kn-pfs", "kn-pfs-mean", "The curves crossed early. A single hazard ratio cannot show when the groups began to differ."),
  limit("kn-crossover", "kn-os", "kn-switch", "Many people who started chemotherapy later received checkpoint inhibition. Survival compares starting strategies and includes this switching."),
  limit("kn-test", "kn-os", "kn-os-final", "The planned survival test missed its threshold. The later estimate provides longer observation of the same people."),
  { id: "mcrc-kn-later-immunotherapy", target: { claim: "mcrc-kn-os" }, kind: "undercutting", status: "residual", basis: { result: "35427471-subseq-pd1" },
    statement: "Later treatment differed between the two starting groups: far more of those who started on chemotherapy went on to receive a checkpoint inhibitor. The survival figures include that later treatment." },
  limit("cm-population", "cm-all-pfs", "cm-all-pfs", "The comparison with nivolumab alone pooled several lines in people new to immunotherapy. It cannot establish an effect after prior checkpoint inhibition."),
  limit("side-selection", "side-interaction", "side-interaction", "The pooled analysis was retrospective and included only participants with both tumour side and RAS status available."),
  limit("right-uncertain", "right-pfs", "right-os", "This exploratory subgroup does not establish a survival advantage for either antibody."),
  limit("left-timing", "left-os", "left-landmark", "The survival difference changed over time. A single hazard ratio hides that variation."),
  limit("tribe-sequence", "tribe-pfs", "tribe-pfs", "The trial compared complete strategies. It cannot separate the contribution of the initial triplet from its planned reintroduction."),
  {
    id: "mcrc-breakwater-repair", kind: "undercutting", status: "residual", target: { claim: "mcrc-breakwater-os" },
    statement: "People with deficient mismatch repair could join only if they could not receive checkpoint inhibitors. The trial cannot compare this combination with first-line immunotherapy.",
    basis: { quote: { label: "BREAKWATER eligibility", checkedOn: "2026-12-11", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12197837/",
      text: "Exclusion criteria included prior systemic treatment for metastatic disease, prior BRAF or EGFR inhibitor, symptomatic brain metastases, microsatellite instability-high/mismatch repair deficient tumors (MSI-H/dMMR) (unless ineligible to receive immune checkpoint inhibitors), or a RAS mutation." } },
  },
  {
    id: "mcrc-beacon-retreatment", kind: "undercutting", status: "residual", target: { claim: "mcrc-beacon-os" },
    statement: "The trial excluded prior pathway inhibitors. Reusing encorafenib and cetuximab after progression on the first-line combination remains untested here.",
    basis: { quote: { label: "BEACON eligibility", checkedOn: "2026-12-11", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8078423/",
      text: "Prior BRAF, MEK, or EGFR inhibitors were not permitted." } },
  },
  limit("code-comparator", "code-pfs", "code-pfs", "The control options did not include bevacizumab with trifluridine-tipiracil. The result cannot rank that combination against sotorasib and panitumumab."),
  limit("mount-no-control", "mount-orr", "mount-orr", "The pooled combination cohorts had no concurrent control for the response estimate. Tumour shrinkage cannot establish longer survival than another treatment.", "open"),
  limit("fresco-control", "fresco-os", "fresco-os", "The comparison with placebo cannot rank fruquintinib against another active drug or establish the best treatment order."),
];
