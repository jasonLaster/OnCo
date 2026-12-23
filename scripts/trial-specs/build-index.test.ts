import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildTrialSpecsIndex,
  collectWithheldDimensions,
  dimensionForSpecPath,
} from "./build-index";
import { valueKey, type SpecFile } from "./export";
import type { Value } from "./assemble";
import type { Input } from "./inputs";

describe("trial-specs build-index", () => {
  it("maps spec paths and passage topics to filterable dimensions", () => {
    expect(dimensionForSpecPath("fitness.ageMin")).toBe("age");
    expect(dimensionForSpecPath("fitness.ecogMax")).toBe("ecog");
    expect(dimensionForSpecPath("renal.minCrCl")).toBe("renal");
    expect(dimensionForSpecPath("cardiac.lvefMin")).toBe("cardiac");
    expect(dimensionForSpecPath("hepatic.childPugh")).toBe("hepatic");
    expect(dimensionForSpecPath("pulmonary.priorIldPneumonitis")).toBe("pulmonary");
    expect(dimensionForSpecPath("cns.policy")).toBe("cns");
    expect(dimensionForSpecPath("diseaseGates.operability")).toBe("operability");
    expect(dimensionForSpecPath("biomarkerGates[0]")).toBe("biomarker");
    expect(dimensionForSpecPath("", "cns")).toBe("cns");
    expect(dimensionForSpecPath("", "surgery")).toBe("operability");
    expect(dimensionForSpecPath("", "testing")).toBe("biomarker");
    expect(dimensionForSpecPath("", "schedule")).toBe("schedule");
  });

  it("collects withheld dimensions from both held paper-quoted values and withheld passage classes", () => {
    const vPaperEcog: Value = {
      trialId: "t1",
      path: "fitness.ecogMax",
      value: 1,
      quote: "ECOG 0-1",
      src: "paper",
      code: false,
    };
    const vCondCns: Value = {
      trialId: "t1",
      path: "cns.policy",
      value: "treated-stable-only",
      quote: "Stable treated brain metastases allowed",
      src: "registry",
      code: false,
    };
    const grades = new Map<string, string>([
      [valueKey(vPaperEcog), "OK"],
      [valueKey(vCondCns), "OK"],
    ]);
    expect(collectWithheldDimensions([vPaperEcog, vCondCns], grades, [])).toEqual(["cns", "ecog"]);
  });

  it("builds a compact index from synthetic wave fixtures without leaking held paper values", () => {
    const root = mkdtempSync(join(tmpdir(), "ts-index-test-"));
    try {
      const waveDir = join(root, "waves", "wave01");
      const editionDir = join(root, "edition");
      mkdirSync(join(waveDir, "in"), { recursive: true });
      mkdirSync(join(waveDir, "spec"), { recursive: true });
      mkdirSync(editionDir, { recursive: true });

      writeFileSync(
        join(editionDir, "entities.json"),
        JSON.stringify([
          { id: "nsclc", kind: "cancer", name: "Non-small-cell lung cancer" },
          {
            id: "trial-alpha",
            kind: "trial",
            name: "Alpha Phase 3 Trial in NSCLC",
            cancers: ["nsclc"],
            phase: "3",
            status: "recruiting",
          },
        ]),
      );

      const input: Input = {
        trialId: "trial-alpha",
        name: "Alpha",
        stratum: "registry+open",
        checkedOn: "2026-12-23",
        registry: {
          nct: "NCT01234567",
          type: "INTERVENTIONAL",
          allocation: "RANDOMIZED",
          minimumAge: "18 Years",
          arms: [],
          protocolPosted: false,
          text: "Inclusion Criteria:\n* Age >= 18 years\n* ECOG 0-1\n* Treated stable brain metastases allowed",
        },
      };
      writeFileSync(join(waveDir, "in", "trial-alpha.json"), JSON.stringify(input));

      const specFile: SpecFile = {
        spec: {
          specId: "spec-trial-alpha",
          origin: "authored",
          trialId: "trial-alpha",
          nctId: "NCT01234567",
          studyLabel: "ALPHA-1",
          authorityKind: "randomized-protocol",
          gateStrength: "trial-eligibility",
          fitness: { ageMin: 18, ecogMax: 1 },
          renal: { minCrCl: 45 },
          cns: { policy: "treated-stable-only" },
          sources: [
            {
              label: "NCT01234567",
              url: "https://clinicaltrials.gov/study/NCT01234567",
              text: "Age >= 18 years",
              supports: ["fitness.ageMin"],
              checkedOn: "2026-12-23",
            },
            {
              label: "NCT01234567",
              url: "https://clinicaltrials.gov/study/NCT01234567",
              text: "ECOG 0-1",
              supports: ["fitness.ecogMax"],
              checkedOn: "2026-12-23",
            },
            {
              label: "Paper",
              url: "https://pubmed.ncbi.nlm.nih.gov/99999999/",
              text: "CrCl >= 45 mL/min",
              supports: ["renal.minCrCl"],
              checkedOn: "2026-12-23",
            },
            {
              label: "NCT01234567",
              url: "https://clinicaltrials.gov/study/NCT01234567",
              text: "Treated stable brain metastases allowed",
              supports: ["cns.policy"],
              checkedOn: "2026-12-23",
            },
          ],
        },
      };
      writeFileSync(join(waveDir, "spec", "trial-alpha.json"), JSON.stringify(specFile));

      const items: Value[] = [
        { trialId: "trial-alpha", path: "fitness.ageMin", value: 18, quote: "Age >= 18 years", src: "registry", code: true },
        { trialId: "trial-alpha", path: "fitness.ecogMax", value: 1, quote: "ECOG 0-1", src: "registry", code: false },
        { trialId: "trial-alpha", path: "renal.minCrCl", value: 45, quote: "CrCl >= 45 mL/min", src: "paper", code: false },
        { trialId: "trial-alpha", path: "enrolled.medianAge", value: 99, quote: "Bad P1 quote", src: "paper", code: false },
        {
          trialId: "trial-alpha",
          path: "cns.policy",
          value: "treated-stable-only",
          quote: "Treated stable brain metastases allowed",
          src: "registry",
          code: false,
        },
      ];
      writeFileSync(join(waveDir, "items.json"), JSON.stringify(items));
      writeFileSync(
        join(waveDir, "audit.json"),
        JSON.stringify({
          items: items.map(i => ({ ...i, grade: i.path === "enrolled.medianAge" ? "P1" : "OK" })),
        }),
      );
      // Add a second trial with no spec to verify all corpus trials are indexed
      writeFileSync(
        join(waveDir, "in", "trial-nospec.json"),
        JSON.stringify({ trialId: "trial-nospec", name: "No Spec Trial", stratum: "no-registry", checkedOn: "2026-12-23" }),
      );

      const { index, heldPaper } = buildTrialSpecsIndex({
        wavesDir: join(root, "waves"),
        auditRoots: [root],
        editionDir,
        generatedAt: "2026-12-23",
      });

      expect(index.totalTrialsInCorpus).toBe(2);
      expect(index.releasableCount).toBe(1);
      expect(index.noSpecCount).toBe(1);
      expect(index.entries).toHaveLength(2);
      expect(index.cancerLabels).toEqual({ nsclc: "Non-small-cell lung cancer" });
      const row = index.entries.find(e => e.id === "trial-alpha")!;
      expect(row.amin).toBe(18);
      expect(row.ecog).toBe(1);
      // Held paper-quoted renal value MUST NOT leak into crcl, and MUST be recorded in wh
      expect(row.crcl).toBeUndefined();
      // Withheld conditional CNS policy MUST NOT leak into cns, and MUST be recorded in wh
      expect(row.cns).toBeUndefined();
      expect(row.wh).toEqual(["cns", "renal"]);
      // Only the OK paper-quoted value survives into heldPaper preview; the P1-rejected one is strictly excluded
      expect(row.hv).toBe(1);
      expect(heldPaper.totalValues).toBe(1);
      expect(heldPaper.excludedP1Count).toBe(1);
      expect(heldPaper.byTrial["trial-alpha"]?.map(v => v.path)).toEqual(["renal.minCrCl"]);
      // No-spec trial is present with explicit ss: "no-spec"
      const noSpec = index.entries.find(e => e.id === "trial-nospec")!;
      expect(noSpec.ss).toBe("no-spec");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
