/**
 * How to say what a trial's `enrolled` number counts. Registry figures can be estimates or actual totals; landmark papers often
 * report the randomised or analysed population instead, and `enrolledBasis` records which one a record uses.
 */
type Basis = "registry" | "randomised" | "analysed" | "treated" | "registered";

const WORD: Record<Basis, string> = { registry: "enrolled", randomised: "randomised", analysed: "analysed", treated: "treated", registered: "registered" };

export function enrolmentWord(basis?: string | null): string {
  return WORD[(basis as Basis) ?? "registry"] ?? "enrolled";
}

type RegistryRow = { nct?: string; enrolment?: number; enrolmentType?: string };

/** Match the displayed number to its registry entry, especially for multi-study records. */
export function enrolmentLabel(enrolled: number, basis?: string | null, participation?: readonly RegistryRow[], nct?: string): string {
  const value = enrolled.toLocaleString("en-GB");
  const registry = nct ? participation?.find(row => row.nct === nct) : participation?.length === 1 ? participation[0] : undefined;
  if ((!basis || basis === "registry") && registry?.enrolment === enrolled && registry.enrolmentType === "ESTIMATED") {
    return `${value} planned`;
  }
  return `${value} ${enrolmentWord(basis)}`;
}
