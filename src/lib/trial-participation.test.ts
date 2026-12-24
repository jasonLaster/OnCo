import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { TRIAL_PARTICIPATION } from "@/data/trial-participation";

/**
 * Pure data invariants for src/data/trial-participation.ts (migrated from the deleted
 * src/components/TrialParticipation.test.ts when the old static Next.js site was removed).
 *
 * What the repository keeps is the parsed fields and the hash; these tests hold that line:
 * no snapshot paths, no eligibility text, and a SHA-256 hash on every reference.
 */
describe("what the corpus keeps about taking part", () => {
  const refs = Object.values(TRIAL_PARTICIPATION).flat();

  it("carries a dated, hashed reference for every registry id and no eligibility payload", () => {
    expect(refs.length).toBeGreaterThan(5000);
    for (const r of refs) {
      expect(r.studySha256, r.nct).toMatch(/^[0-9a-f]{64}$/);
      expect(r.source, r.nct).toBe(`https://clinicaltrials.gov/study/${r.nct}`);
      expect(r.fetchedAt, r.nct).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    }
  });

  it("does not republish the capture: no snapshot paths and no criteria text in the data file", () => {
    const file = readFileSync("src/data/trial-participation.ts", "utf8");
    expect(file).not.toContain("/trial-participation/studies/");
    expect(file).not.toMatch(/eligibilityCriteria|Inclusion Criteria/i);
    expect(Buffer.byteLength(file), `${Math.round(Buffer.byteLength(file) / 1048576)} MB`).toBeLessThan(8 * 1024 * 1024);
  });
});
