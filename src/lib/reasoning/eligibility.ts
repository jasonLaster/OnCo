/** Only pass validated branches and the small parent map needed by this decision. */
type SituationLite = {
  readonly cancer: string;
  readonly [key: string]: string | readonly string[] | undefined;
};

type EligibilityLite = {
  eligibility: "applies" | "ineligible" | "undetermined";
  missingDimensions: string[];
};

// The union of open branches must follow schema order, even for differently ordered
// projections. Mirror only the names here. A parity test guards the ordering.
const dimensions = [
  "receptorStatus", "clinicalStage", "phase", "pathologicResponse", "neoadjuvantImmunotherapy",
  "neoadjuvantPlatinum", "neoadjuvantAnthracyclineTaxane", "germlineBrca", "intrinsicSubtype", "residualLvi",
  "residualNodes", "ctdna", "adjuvantImmunotherapy", "adjuvantCapecitabine", "disease",
  "hormoneReceptor", "neoadjuvantHer2Therapy", "adjuvantHer2Therapy", "driverAlteration", "pdl1TumourCells",
  "lungStage", "stagingEdition", "adjuvantChemotherapy", "axillaryNodes", "ki67",
  "histologicGrade", "primarySite", "stageIIIRiskGroup", "stageIIRisk", "mismatchRepair",
  "rectalRapidoRisk", "rectalProdige23", "rectalProspect", "rectalResponse", "rectalStageIIIPreop",
  "ageBand", "breastProcedure", "conservationWithRt", "axillaryFinding", "breastRtOmission",
  "postMastectomyRisk", "wholeBreastRtWithSystemic", "bccRisk", "bccSubtype", "bccPresentation",
  "bccSite", "bccExcision", "prostateCpg", "radicalTreatment", "resectability",
  "performanceStatus", "treatmentFitness", "obstructiveJaundice", "polypSizeBand", "polypRiskFactors",
  "polypGrowth", "polypSymptoms", "polypSurgery", "hrdStatus", "tumourBrca",
  "platinumResponse", "firstLineBevacizumab", "ovarianGrade", "ovarianSurgery", "gallbladderT",
  "cysticDuctMargin", "gallbladderOperation", "gallbladderInvasion", "esr1Mutation", "pi3kAktPten",
  "her2LowStatus", "gallbladderSpill", "pdl1Cps", "checkpointEligibility", "her2Expression",
  "nsclcHistology", "mgmtMethylation", "gbmAgeGroup", "gbmSetting", "cnsMetastasisStatus",
];

function hasAncestor(id: string, ancestor: string, parents?: ReadonlyMap<string, string>) {
  const seen = new Set([id]);
  for (let p = parents?.get(id); p && !seen.has(p); p = parents?.get(p)) {
    if (p === ancestor) return true;
    seen.add(p);
  }
  return false;
}

/** Mirror eligibilityOf. Each branch is a conjunction. One complete branch settles the union. */
export function evaluateEligibilityLite(
  optionBranches: readonly SituationLite[],
  patient: SituationLite,
  cancerParents?: ReadonlyMap<string, string>,
): EligibilityLite {
  const missing = new Set<string>();
  branch: for (const rule of optionBranches) {
    if (patient.cancer !== rule.cancer && (hasAncestor(rule.cancer, patient.cancer, cancerParents)
      || !hasAncestor(patient.cancer, rule.cancer, cancerParents))) continue;

    const open: string[] = [];
    for (const d of dimensions) {
      const allowed = rule[d];
      if (!Array.isArray(allowed)) continue;
      const known = patient[d];
      if (!Array.isArray(known)) {
        open.push(d);
        continue;
      }
      if (!known.some(v => allowed.includes(v))) continue branch;
      if (!known.every(v => allowed.includes(v))) open.push(d);
    }
    if (open.length === 0) return { eligibility: "applies", missingDimensions: [] };
    for (const d of open) missing.add(d);
  }
  return missing.size
    ? { eligibility: "undetermined", missingDimensions: dimensions.filter(d => missing.has(d)) }
    : { eligibility: "ineligible", missingDimensions: [] };
}

/** Build once per aid. Each key encodes a complete answer tuple in input order.
 * The browser needs only the ordered card ids for each key. */
export function compileLookupTable<Key extends string>(
  answerKeys: readonly Key[],
  decideFn: (key: Key) => readonly string[],
): Record<string, string[]> {
  const table: Record<string, string[]> = Object.create(null);
  for (const key of answerKeys) {
    if (Object.hasOwn(table, key)) throw new Error("Duplicate answer key: " + key);
    table[key] = [...decideFn(key)];
  }
  return table;
}
