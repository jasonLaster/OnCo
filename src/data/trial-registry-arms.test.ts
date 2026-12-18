import { describe, expect, it } from "vitest";
import { graph } from "@/lib/graph";
import { TRIAL_REGISTRY_ARMS } from "./trial-registry-arms";

describe("arms read from the registry", () => {
  const entries = Object.entries(TRIAL_REGISTRY_ARMS);

  it("belong to a trial record with the same registration", () => {
    for (const [id, entry] of entries) {
      const trial = graph().get(id) as { kind: string; nct?: string } | undefined;
      expect(trial?.kind, id).toBe("trial");
      expect(trial?.nct, id).toBe(entry.nct);
      expect(entry.source, id).toBe(`https://clinicaltrials.gov/study/${entry.nct}`);
    }
  });

  it("reach the trial record, each name once", () => {
    for (const [id, entry] of entries) {
      const names = ((graph().get(id) as { arms?: { name: string }[] }).arms ?? []).map(a => a.name);
      expect(new Set(names).size, id).toBe(names.length);
      for (const arm of entry.arms) expect(names, `${id}: ${arm.name}`).toContain(arm.name);
    }
  });

  it("link only drugs the corpus holds", () => {
    for (const [id, entry] of entries) {
      for (const arm of entry.arms) {
        for (const item of arm.regimen ?? []) {
          if (item.drugId) expect(graph().get(item.drugId)?.kind, `${id}: ${item.agent}`).toBe("drug");
        }
      }
    }
  });
});
