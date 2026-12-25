import { describe, expect, it } from "vitest";
import { answerText } from "./ask";
import { askHarness } from "./ask-harness";
import { extrasFor } from "./ask-index-build";
import { graph } from "./graph";

/**
 * Ask on withdrawn products (audit 07, S1): verify withdrawn products are never presented as approved
 * and regions whose only approval was withdrawn are excluded from the Ask index.
 */
describe("Ask on products whose approval ended", () => {
  it("never says a wholly withdrawn product is approved for its withdrawn use", async () => {
    const h = askHarness();
    for (const name of ["mobocertinib", "copanlisib", "umbralisib"]) {
      const text = answerText(await h.ask(`What is ${name} used for?`));
      expect(text, name).toMatch(/withdrawn|withdrew/i);
      expect(text, name).not.toMatch(/is approved for/);
    }
    const lurbinectedin = answerText(await h.ask("What is lurbinectedin used for?"));
    expect(lurbinectedin).toMatch(/Metastatic SCLC after platinum chemotherapy \(accelerated\)\. That approval has since ended\. No longer an approved use/);
    expect(lurbinectedin).toMatch(/is approved for: Maintenance with atezolizumab/);
  });

  it("the index does not count a region whose only approval was withdrawn", () => {
    const g = graph();
    expect(extrasFor(g.must("mobocertinib")).regions ?? []).not.toContain("US");
    expect(extrasFor(g.must("umbralisib")).regions ?? []).not.toContain("US");
    expect(extrasFor(g.must("rucaparib")).regions).toContain("US");
    // US approval withdrawn, EU authorisation standing.
    expect(extrasFor(g.must("panobinostat")).regions).toEqual(["EU"]);
  });
});
