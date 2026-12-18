import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "bcc-failure-is-not-retreatment", target: { claim: "bcc-retreatment", assumption: "clinical-failure-stands-for-further-treatment" }, kind: "undercutting", status: "open",
    statement: "The card and the SINS trial summary turn failure into a need for another treatment. The reported endpoint counts initial failures and recurrences without measuring that need.",
    basis: { result: "bcc-sins-success-5y" },
  },
  {
    id: "bcc-sins-margin-crossed", target: { claim: "bcc-sins-control" }, kind: "undermining", status: "residual",
    statement: "The corpus SINS summary says the entire interval lies below the non-inferiority margin. The interval from 0.78 to 0.91 crosses 0.87. It excludes equal success but does not lie wholly below the margin.",
    basis: { result: "bcc-sins-rr-3y" },
  },
  {
    id: "bcc-failure-timing", target: { claim: "bcc-sins-control" }, kind: "undercutting", status: "residual",
    statement: "The five-year abstract says most imiquimod failures occurred in the first year. The cream card says nearly all without giving the count.",
    basis: { result: "bcc-sins-rr-5y" },
  },
  {
    id: "bcc-schedule-omission", target: { claim: "bcc-cream-schedule", assumption: "sins-course-applies-to-superficial-creams" }, kind: "undercutting", status: "open",
    statement: "The superficial card omits the two weekly days off imiquimod in the Dutch study. The time card also generalises the SINS course to creams despite the shorter fluorouracil course.",
    basis: { result: "bcc-dutch-1y" },
  },
  {
    id: "bcc-ranking-uncertain", target: { claim: "bcc-dutch-ranking", assumption: "ordered-estimates-read-as-ranking" }, kind: "undercutting", status: "open",
    statement: "The superficial card calls the order clear. The point estimates are ordered, but the comparison of fluorouracil with light treatment includes no difference.",
    basis: { result: "bcc-dutch-fu-pdt" },
  },
  {
    id: "bcc-risk-routing", target: { claim: "bcc-alternatives" }, kind: "undercutting", status: "open",
    statement: "The card logic uses subtype alone to exclude high risk from the superficial and cream cards. It can still show these options for a high-risk site or immunosuppression. A leg location alone also cannot establish low risk for curettage.",
    basis: { claim: "bcc-avoid-topicals" },
  },
  {
    id: "bcc-subtype-restriction", target: { claim: "bcc-pdt-nodular" }, kind: "undercutting", status: "residual",
    statement: "The nodular card describes a superficial-only BAD restriction. The leaflet says mostly superficial for PDT and the guideline recommendation is framed by risk and suitability for surgery. The nodular comparison has low certainty.",
    basis: { claim: "bcc-alternatives" },
  },
  {
    id: "bcc-cosmetic-rater", target: { claim: "bcc-imi-appearance" }, kind: "undercutting", status: "residual",
    statement: "The cosmetic headline generalises observer ratings to patients. Patient ratings for imiquimod were inconclusive, and both comparisons were graded low certainty.",
    basis: { result: "bcc-cosmetic-imi-participant" },
  },
  {
    id: "bcc-eyelid-scope", target: { claim: "bcc-mohs-selection" }, kind: "undercutting", status: "residual",
    statement: "The patient leaflet mentions eyelids as a site where preserving skin matters. The adult guideline excludes eyelid BCC from its risk table and treatment recommendations.",
    basis: { quote: { label: "BAD adult BCC guideline, scope", checkedOn: "2026-12-11",
      url: "https://www.baoms.org.uk/_userfiles/pages/files/standards__guidance/bad_guideline_basal_cell_carcinoma_2021.pdf",
      text: "BCC involving the eyelid has been excluded from this guideline (see section 6.3)." } },
  },
  {
    id: "bcc-mohs-primary-attrition", target: { claim: "bcc-mohs-primary" }, kind: "undermining", status: "residual",
    statement: "Mosterd reports loss to follow-up for 127 of 397 treated primary tumours. The review's available-case rates and the surgical paper's estimates should remain separate.",
    basis: { result: "bcc-mohs-primary-5y" },
  },
  {
    id: "bcc-transplant-scope", target: { claim: "bcc-transplant" }, kind: "undercutting", status: "open",
    statement: "The immune card reaches people taking immunosuppressants for other conditions. The leaflet's incidence multiples and sunscreen recommendation specifically concern transplant recipients.",
    basis: { claim: "bcc-immune" },
  },
  {
    id: "bcc-second-event-order", target: { claim: "bcc-new-primary" }, kind: "undercutting", status: "residual",
    statement: "Subsequent cancer incidence does not rank the next event for each treatment or compare new primaries and local recurrence in the same population.",
    basis: { result: "bcc-second-primary-3y" },
  },
];
