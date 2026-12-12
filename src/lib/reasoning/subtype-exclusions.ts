// Parent links describe the disease family. A more specific diagnosis can
// contradict a treatment branch even if its stage or numerical grade fits.
// Keep this dependency-free so the browser eligibility check can use it too.
type Branch = {
  readonly cancer: string;
  readonly chlSetting?: string | readonly string[];
  readonly netGrade?: string | readonly string[];
};

export function excludesSubtype(branch: Branch, cancer: string, parents?: ReadonlyMap<string, string>): boolean {
  const excluded = branch.cancer === "hodgkin-lymphoma" && branch.chlSetting
    ? "nodular-lymphocyte-predominant-hodgkin-lymphoma"
    : branch.cancer === "neuroendocrine" && branch.netGrade && !branch.netGrade.includes("poorly-differentiated")
      ? "extrapulmonary-nec"
      : undefined;
  if (!excluded || cancer === branch.cancer) return false;
  const seen = new Set<string>();
  for (let id: string | undefined = cancer; id && !seen.has(id); id = parents?.get(id)) {
    if (id === excluded) return true;
    seen.add(id);
  }
  return false;
}
