// No imports: scripts/trial-specs runs under the root typecheck, which has no Convex packages.
export function passageSectionLine(section?: string | null): string | null {
  if (section === "inclusion") return "Listed under inclusion criteria";
  if (section === "exclusion") return "Listed under exclusion criteria";
  return null;
}
