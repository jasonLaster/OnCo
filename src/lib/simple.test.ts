import { describe, expect, it } from "vitest";
import { graph } from "./graph";
import { simple } from "@/data/simple";

/**
 * The "simple" reading layer (`siteSimpleSummaries` via src/data/simple.ts) is one plain sentence per record.
 * Every sentence must be a finished sentence, free of em-dashes, and keyed by a record that exists.
 * Over-long legacy sentences are ratcheted so their count can only fall.
 */
const LEGACY_OVERLONG_CEILING = 691;

describe("simple layer", () => {
  const g = graph();
  const entries = Object.entries(simple);

  it("every sentence ends with a full stop", () => {
    const bad = entries.filter(([, s]) => !/[.!?]$/.test(s.trim())).map(([id]) => id);
    expect(bad, `sentences without a closing full stop: ${bad.slice(0, 10).join(", ")}`).toEqual([]);
  });

  it("no sentence contains an em-dash or en-dash", () => {
    const bad = entries.filter(([, s]) => /[—–]/.test(s)).map(([id]) => id);
    expect(bad, `sentences with dashes: ${bad.slice(0, 10).join(", ")}`).toEqual([]);
  });

  it("every key names an existing record", () => {
    const bad = entries.filter(([id]) => !g.byId.has(id)).map(([id]) => id);
    expect(bad, `simple text for unknown ids: ${bad.slice(0, 10).join(", ")}`).toEqual([]);
  });

  it("the count of over-long sentences does not grow", () => {
    const overlong = entries.filter(([, s]) => s.length >= 200).length;
    expect(overlong).toBeLessThanOrEqual(LEGACY_OVERLONG_CEILING);
  });

  it("holds at least 11,000 sentences", () => {
    expect(entries.length).toBeGreaterThanOrEqual(11_000);
  });
});
