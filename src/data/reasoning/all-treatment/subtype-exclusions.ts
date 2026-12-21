/**
 * Thin Convex-backed facade for ALL subtype exclusion rules (`enrolmentEnvelopes` row `all-subtype-exclusions/all-leukemia`).
 */
import { siteEnrolmentEnvelopes } from "@/lib/convex-site";

type Values = string | readonly string[] | undefined;
type Branch = {
  readonly cancer: string;
  readonly allAge?: Values;
  readonly allLineage?: Values;
  readonly allPhStatus?: Values;
};

type SubtypeRule = {
  subtype: string;
  requiresAny: Partial<Record<"allAge" | "allLineage" | "allPhStatus", readonly string[]>>;
};

type AllSubtypePayload = {
  cancer: string;
  rules: readonly SubtypeRule[];
};

const rulePayload = siteEnrolmentEnvelopes().find(
  (row) => row.key === "all-subtype-exclusions/all-leukemia",
)?.payload as AllSubtypePayload | undefined;

if (!rulePayload) {
  throw new Error("Missing all-subtype-exclusions/all-leukemia row in Convex site cache");
}

const TARGET_CANCER = rulePayload.cancer;
const RULES_BY_SUBTYPE = new Map(rulePayload.rules.map((r) => [r.subtype, r]));

function disjoint(values: Values, allowed: readonly string[]): boolean {
  if (!values) return false;
  return typeof values === "string" ? !allowed.includes(values) : !values.some((v) => allowed.includes(v));
}

export function excludesAllSubtype(branch: Branch, cancer: string): boolean {
  if (branch.cancer !== TARGET_CANCER) return false;
  const rule = RULES_BY_SUBTYPE.get(cancer);
  if (!rule) return false;
  for (const [field, allowed] of Object.entries(rule.requiresAny) as Array<[keyof SubtypeRule["requiresAny"], readonly string[] | undefined]>) {
    if (allowed && disjoint(branch[field], allowed)) return true;
  }
  return false;
}
