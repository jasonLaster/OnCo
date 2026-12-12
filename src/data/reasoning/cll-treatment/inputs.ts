import type { ModelInputInput } from "@/lib/reasoning/argument";

// Hazard ratios compare the first-named group with the second in the claim. Survival refers to randomisation.
function input(claim: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "cll-input-" + claim, use: "cll-treatment-decision", label, values, basis: "claim", claim: "cll-" + claim };
}

export const inputs: ModelInputInput[] = [
  input("cll14-pfs", "CLL14 six-year progression-free survival HR, venetoclax with obinutuzumab against chlorambucil with obinutuzumab", 0.40),
  input("cll14-os", "CLL14 six-year overall survival HR and survival (%), venetoclax with obinutuzumab against chlorambucil with obinutuzumab", 0.69, 78.7, 69.2),
  input("elevate-tn-ao-pfs", "ELEVATE-TN 72-month progression-free survival (%), acalabrutinib with obinutuzumab against obinutuzumab with chlorambucil", 78.0, 17.2),
  input("sequoia-pfs", "SEQUOIA five-year progression-free survival HR, zanubrutinib against bendamustine with rituximab", 0.29),
  input("glow-pfs", "GLOW four-year progression-free survival HR and 66-month progression-free survival (%), ibrutinib with venetoclax against chlorambucil with obinutuzumab", 0.214, 51.7, 18.1),
  input("flair-pfs", "FLAIR progression-free survival HR, MRD-guided ibrutinib with venetoclax against fludarabine, cyclophosphamide and rituximab", 0.13),
  input("cll13-gv-pfs", "CLL13 three-year progression-free survival HR, venetoclax with obinutuzumab against chemoimmunotherapy", 0.42),
  input("cll13-giv-pfs", "CLL13 three-year progression-free survival HR, venetoclax with obinutuzumab and ibrutinib against chemoimmunotherapy", 0.32),
  input("cll17-vo", "CLL17 three-year progression-free survival (%), venetoclax with obinutuzumab against continuous ibrutinib", 81.1, 81.0),
  input("alpine-pfs", "ALPINE final progression-free survival HR, zanubrutinib against ibrutinib", 0.68),
  input("alpine-cardiac", "ALPINE cardiac events (%) and atrial fibrillation or flutter (%), zanubrutinib against ibrutinib", 25.9, 35.5, 7.1, 17.0),
  input("elevate-rr-pfs", "ELEVATE-RR progression-free survival HR, acalabrutinib against ibrutinib", 1.00),
  input("murano-pfs", "MURANO two-year progression-free survival HR, venetoclax with rituximab against bendamustine with rituximab", 0.17),
  input("bruin-322-pfs", "BRUIN CLL-322 progression-free survival HR, pirtobrutinib added to venetoclax with rituximab", 0.547),
];
