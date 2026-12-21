import type { EnvelopeCriterion } from "@/lib/reasoning/enrolment-envelope";

// Wave 6E–6H review notes, keyed by premise and exclusion axis.
export const translationHotspotSkips: readonly {
  readonly premiseClaimId: string;
  readonly criterion: EnvelopeCriterion;
  readonly reason: string;
}[] = [
  {
    premiseClaimId: "mtnbc-ascent-03-pfs",
    criterion: "cns",
    reason: "The label combines CNS metastases and performance status without a separate protocol limit.",
  },
  {
    premiseClaimId: "nsclc-osimertinib-os-egfr",
    criterion: "cns",
    reason: "The criteria require brain imaging but give no separate CNS exclusion.",
  },
  {
    premiseClaimId: "nsclc-osimertinib-os-egfr-stage-ii-iiia",
    criterion: "cns",
    reason: "The criteria require brain imaging but give no separate CNS exclusion.",
  },
  {
    premiseClaimId: "nsclc-osimertinib-dfs-after-chemotherapy",
    criterion: "cns",
    reason: "The criteria require brain imaging but give no separate CNS exclusion.",
  },
  {
    premiseClaimId: "colon-duration-high-risk",
    criterion: "ecog",
    reason: "The pooled IDEA abstract states ECOG 0–1, but the envelope has no protocol quote.",
  },
  {
    premiseClaimId: "colon-duration-depends-on-regimen",
    criterion: "ecog",
    reason: "The pooled IDEA abstract states ECOG 0–1, but the envelope has no protocol quote.",
  },
  {
    premiseClaimId: "dlbcl-bispecific-after-car-t",
    criterion: "cns",
    reason: "The EPCORE criteria cover only epcoritamab and omit the pooled glofitamab evidence.",
  },
  {
    premiseClaimId: "sclc-takahashi-os",
    criterion: "cns",
    reason: "The envelope quotes only the abstract’s methods and has no protocol quote.",
  },
  {
    premiseClaimId: "siii-dose-os",
    criterion: "cns",
    reason: "The stage or distant disease restriction gives no separate CNS exclusion.",
  },
  {
    premiseClaimId: "ovrec-solo2-pfs",
    criterion: "ecog",
    reason: "The envelope quotes eligibility only from the abstract and has no protocol quote.",
  },
  {
    premiseClaimId: "sts-eortc-response",
    criterion: "ecog",
    reason: "The envelope quotes eligibility only from the abstract and has no protocol quote.",
  },
  {
    premiseClaimId: "sts-eortc-response",
    criterion: "age",
    reason: "The envelope quotes eligibility only from the abstract and has no protocol quote.",
  },
  {
    premiseClaimId: "sts-eortc-pfs",
    criterion: "ecog",
    reason: "The envelope quotes eligibility only from the abstract and has no protocol quote.",
  },
  {
    premiseClaimId: "sts-eortc-pfs",
    criterion: "age",
    reason: "The envelope quotes eligibility only from the abstract and has no protocol quote.",
  },
  {
    premiseClaimId: "sts-lms-pfs",
    criterion: "ecog",
    reason: "The envelope quotes eligibility only from the abstract and has no protocol quote.",
  },
];
