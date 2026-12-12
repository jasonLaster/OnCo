// Shared by the full and browser eligibility paths. Only rule out disjoint
// branches. A compatible diagnosis cannot establish age or trial eligibility.
type Values = string | readonly string[] | undefined;
type Branch = {
  readonly cancer: string;
  readonly allAge?: Values;
  readonly allLineage?: Values;
  readonly allPhStatus?: Values;
};

function disjoint(values: Values, allowed: readonly string[]): boolean {
  if (!values) return false;
  return typeof values === "string" ? !allowed.includes(values) : !values.some(v => allowed.includes(v));
}

export function excludesAllSubtype(branch: Branch, cancer: string): boolean {
  if (branch.cancer !== "all-leukemia") return false;
  switch (cancer) {
    case "all-infant":
      return disjoint(branch.allAge, ["under-1"]);
    case "all-paediatric-standard-risk":
      // NCI standard risk is age 1–9. The model groups ages 3–17 together.
      return disjoint(branch.allAge, ["1-to-2", "3-to-17"]) || disjoint(branch.allLineage, ["b-cell"]);
    case "all-paediatric-ph-positive":
      return disjoint(branch.allAge, ["under-1", "1-to-2", "3-to-17"]) || disjoint(branch.allPhStatus, ["ph-positive"]);
    default:
      return false;
  }
}
