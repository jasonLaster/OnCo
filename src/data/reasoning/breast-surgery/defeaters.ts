import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "bsurg-denominator", target: { claim: "bsurg-b06" }, kind: "undercutting", status: "open",
    statement: "The survival card calls 1,851 the number randomised. It is the analysis cohort with follow-up and known nodal status. The earlier B-06 reanalysis explicitly distinguishes it from the larger intention-to-treat cohort.",
    basis: { quote: { label: "Fisher et al., B-06 reanalysis, Methods", url: "https://pubmed.ncbi.nlm.nih.gov/7477145/", checkedOn: "2026-12-11",
      text: "The second cohort consisted of 1851 eligible patients in the first cohort with known nodal status who agreed to be followed and who accepted their assigned therapy (among those excluded were 6 patients from St. Luc Hospital who were declared ineligible because of falsified biopsy dates)." } },
  },
  {
    id: "bsurg-equality", target: { claim: "bsurg-survival" }, kind: "undercutting", status: "residual",
    statement: "The card title says the operations were the same. The B-06 interval allows some survival difference, and local control differed in Milan I.",
    basis: { result: "bsurg-b06-death-rt" },
  },
  {
    id: "bsurg-size-limit", target: { claim: "bsurg-milan" }, kind: "undercutting", status: "residual",
    statement: "The tool notes say under 2 cm. Milan allowed 2 cm exactly, as the survival card correctly says.",
    basis: { result: "bsurg-milan-all" },
  },
  {
    id: "bsurg-multiple-sites", target: { claim: "bsurg-extent" }, kind: "rebutting", status: "open",
    statement: "The mastectomy card treats multiple sites as ruling out conservation. Selected women with multiple ipsilateral foci had conservation and irradiation in a prospective single-arm study. This does not establish equivalence or cover widespread DCIS.",
    basis: { quote: { label: "ACOSOG Z11102, abstract, eligibility and treatment", url: "https://pubmed.ncbi.nlm.nih.gov/36977292/", checkedOn: "2026-12-11",
      text: "Women age 40 years and older with two to three foci of biopsy-proven cN0-1 BC were eligible. Patients underwent lumpectomies with negative margins followed by whole breast radiation with boost to all lumpectomy beds." } },
  },
  {
    id: "bsurg-source-wording", target: { claim: "bsurg-rt-death" }, kind: "undermining", status: "residual",
    statement: "The card ends the EBCTCG quotation with a full stop where the abstract continues after a comma. The full sentence in the result preserves the qualification about prediction categories.",
    basis: { result: "bsurg-ebct-death" },
  },
  {
    id: "bsurg-macmillan-wording", target: { claim: "bsurg-prior-rt" }, kind: "undermining", status: "residual",
    statement: "The prior-radiotherapy card joins the introduction to a later bullet as a continuous quote. The mastectomy card also turns the list into prose and changes punctuation. The practice lines keep separate excerpts.",
    basis: { claim: "bsurg-extent" },
  },
  {
    id: "bsurg-rt-routing", target: { claim: "bsurg-whole" }, kind: "undercutting", status: "open",
    statement: "The tool routes inability to have radiation straight to mastectomy even when the low-risk answer is yes. NICE allows discussion of omission when all criteria including clear margins are met.",
    basis: { claim: "bsurg-omit" },
  },
  {
    id: "bsurg-axillary-option", target: { claim: "bsurg-further" }, kind: "undercutting", status: "open",
    statement: "The sentinel card stops at clearance or axillary radiation. NG101 also calls for discussing no further treatment in a defined group after primary breast conservation.",
    basis: { claim: "bsurg-discuss" },
  },
  {
    id: "bsurg-z0011-analysis", target: { claim: "bsurg-z0011" }, kind: "undermining", status: "residual",
    statement: "The Z0011 record lists the randomised arm sizes. The report analysed smaller groups of 436 and 420 patients by intention to treat. The structured rates here carry no randomised arm denominators.",
    basis: { quote: { label: "Z0011, JAMA, Statistical Analysis", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5672806/", checkedOn: "2026-12-11",
      text: "Analyses were performed on the intent-to-treat sample (436 patients in the SLND alone group and 420 patients in the ALND group) as well as on the patients who actually received treatment." } },
  },
  {
    id: "bsurg-arm-denominator", target: { claim: "bsurg-arm" }, kind: "undermining", status: "residual",
    statement: "The AMAROS trial record lists assigned arm sizes beside its five-year morbidity rates. The abstract does not give the numbers assessed for swelling, so those arm sizes cannot be assumed to be the denominators.",
    basis: { result: "bsurg-amaros-arm" },
  },
  {
    id: "bsurg-risk-context", target: { claim: "bsurg-arm-incidence" }, kind: "undercutting", status: "residual",
    statement: "The quoted one-in-five interpretation reflects prospective cohorts. It exceeds the pooled point estimate across all studies and cannot be read as a personal risk for every operation.",
    basis: { result: "bsurg-disipio-all" },
  },
];
