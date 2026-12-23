/**
 * Thin Convex-backed facade for Wave 15 enrolment envelopes (`enrolmentEnvelopes` table, `wave === "wave15"`).
 * Keeps the Zod schemas and exported types intact while loading the 18 cohort rows from `.convex-edition/site/`.
 */
import { siteEnrolmentEnvelopes } from "@/lib/convex-site";
import { z } from "zod";
import { AgeConditionalSchema } from "@/lib/reasoning/age-conditional";

export const CNS_POLICIES = ["excluded", "treated-stable-only", "asymptomatic-allowed", "active-allowed", "required"] as const;

const percent = z.number().min(0).max(100);

export const EnvelopeSourceSchema = z.strictObject({
  /** The fields this quotation carries; a value inside `enrolled` is written `enrolled.<name>`. */
  supports: z.array(z.string().min(1)).min(1),
  text: z.string().min(1).max(700),
  label: z.string().min(1),
  url: z.httpUrl(),
  checkedOn: z.iso.date(),
  /** For a registry eligibility line: the list it stands in. An exclusion line read alone looks like a requirement. */
  section: z.enum(["inclusion", "exclusion"]).optional(),
  /** A share worked out from counts in the quotations: 100 * (sum of numerator - sum of subtract) / sum of denominator. */
  derivation: z.strictObject({
    numerator: z.array(z.number()).min(1),
    subtract: z.array(z.number()).min(1).optional(),
    denominator: z.array(z.number()).min(1),
    /** Said when the counts cover only part of the cohort. */
    population: z.string().min(1).optional(),
  }).optional(),
});

export const EnrolmentEnvelopeSchema = z.strictObject({
  cohortId: z.string().min(1),
  nctId: z.string().regex(/^NCT\d{8}$/),
  /** Highest ECOG or WHO performance status that could enter. */
  ecogMax: z.number().int().min(0).max(4).optional(),
  ageMin: z.number().int().positive(),
  ageMax: z.number().int().positive().optional(),
  ageConditional: AgeConditionalSchema.optional(),
  cns: z.enum(CNS_POLICIES),
  /** Creatinine clearance floor in mL/min; `renalMinCrClFemale` where the protocol sets a lower one for women. */
  renalMinCrCl: z.number().positive().optional(),
  renalMinCrClFemale: z.number().positive().optional(),
  /** The other route the protocol allows, when clearance is not the only way to qualify. */
  renalSerumCreatinineAlternative: z.string().min(1).optional(),
  lvefMin: z.number().positive().optional(),
  /** True when the floor itself is excluded. */
  lvefMinExclusive: z.boolean().optional(),
  /** Who actually entered, only where a paper says. */
  enrolled: z.strictObject({
    ecog2Percent: percent.optional(),
    age75PlusPercent: percent.optional(),
    medianAge: z.number().positive().optional(),
    cnsPercent: percent.optional(),
  }),
  sources: z.array(EnvelopeSourceSchema).min(1),
  notes: z.record(z.string(), z.string().min(1)).optional(),
  unverified: z.record(z.string(), z.string().min(1)).optional(),
});
export type EnrolmentEnvelope = z.infer<typeof EnrolmentEnvelopeSchema>;

export const enrolmentEnvelopesWave15: EnrolmentEnvelope[] = siteEnrolmentEnvelopes()
  .filter((row) => row.wave === "wave15")
  .map((row) => {
    const { kind: _kind, sourceFile: _sourceFile, ...envelope } = row.payload as Record<string, unknown>;
    return envelope as EnrolmentEnvelope;
  });
