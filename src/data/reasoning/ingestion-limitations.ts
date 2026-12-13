import type { Defeater } from "@/lib/reasoning/argument";

// A result table supports the claim. When the limitation comes from a different
// passage (for example the safety window in Methods), cite that passage directly.
export type Limitation = string | Pick<Defeater, "statement" | "basis">;

export function limitationBasis(result: string, limitation: Limitation) {
  return typeof limitation === "string" ? { statement: limitation, basis: { result } } : limitation;
}
