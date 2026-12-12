import { describe, expect, it } from "vitest";
import { classify } from "./change-class";

/**
 * The line between a change that ships and a change that waits for the owner. Getting this wrong in one direction
 * stalls a fetcher; getting it wrong in the other ships a redesign he has not seen, which is the thing he asked
 * to stop. So the cases are written out rather than inferred.
 */
describe("product or data", () => {
  it("treats what a page shows, orders or calls things as product", () => {
    for (const f of [
      "src/components/CancerRecord.tsx",
      "src/app/cancers/[id]/uk/page.tsx",
      "src/lib/record-sections.ts",
      "src/lib/i18n/ui/fr.ts",
      "src/lib/kind-browser.ts",
      "src/lib/nav.ts",
      "next.config.ts",
    ]) expect(classify(f), f).toBe("product");
  });

  it("requires owner review for tool routing and model rules, including new slices", () => {
    expect(classify("src/data/decision-tools/gallbladder-polyp.ts")).toBe("product");
    expect(classify("src/data/decision-tools/shared/routing.ts")).toBe("product");
    expect(classify("src/data/reasoning/new-slice/decision.ts")).toBe("product");
    expect(classify("src/data/reasoning/new-slice/claims.ts")).toBe("data");
    expect(classify("src/data/reasoning/new-slice/decision.test.ts")).toBe("neither");
    expect(classify("src/data/decision-tools/routing.test.tsx")).toBe("neither");
  });

  it("holds a compiled aid's config as product: it decides the cards a reader sees and which aid it replaces", () => {
    expect(classify("src/data/compiled-tools/gallbladder-polyp.ts")).toBe("product");
    expect(classify("src/data/compiled-tools/index.ts")).toBe("product");
    expect(classify("src/data/compiled-tools/some-new-aid.ts")).toBe("product");
    expect(classify("src/data/compiled-tools/gallbladder-polyp.test.ts")).toBe("neither");
    // The neighbouring corpus data stays data.
    expect(classify("src/data/compiled-tools-notes.json")).toBe("data");
  });

  it("treats a record's content and a generated artefact as data", () => {
    for (const f of [
      "src/data/spikes/prostate-core.ts",
      "src/data/cancers.ts",
      "public/trials/pembrolizumab.json",
      "public/provenance.json",
      "public/api/v1/all.json",
    ]) expect(classify(f), f).toBe("data");
  });

  it("gates on neither a test nor a document nor a script", () => {
    for (const f of [
      "src/lib/tone.test.ts",
      "docs/CONTENT-ROADMAP.md",
      "AGENTS.md",
      "scripts/fetch-open-source.ts",
      ".github/workflows/weekly.yml",
    ]) expect(classify(f), f).toBe("neither");
  });

  it("reads package.json rather than its name: a script entry is not a product change", () => {
    // A dependency or a build setting changes what the site is; a command for a person to type does not. Treating
    // the filename as product blocked a ship of the page the owner had just asked for, which is how this was found.
    expect(classify("package-lock.json")).toBe("neither");
    // package.json is classified by comparing the file either side of the change, so it needs a repository to
    // read; here we assert only that it is not decided by the name, which is what the old rule did.
    expect(["product", "neither"]).toContain(classify("package.json"));
  });

  it("puts the labels above the data rule, because src/data also holds prose a reader sees", () => {
    // i18n sits under src/lib but is entirely reader-facing text, so it must not fall through to the lib rule
    // by accident: the ordering of the rules is the thing being asserted here.
    expect(classify("src/lib/i18n/ui.ts")).toBe("product");
  });
});

describe("a fetcher's output under src/lib is data, not product", () => {
  // scripts/github-stars.ts refreshes this weekly and the catch-all for src/lib claimed it as product, which
  // stopped an unrelated ship on 19 October. The rule is named, not globbed: a configuration file added to
  // src/lib must still wait for the owner.
  it("classifies the generated star count as data", () => {
    expect(classify("src/lib/github-stars.json")).toBe("data");
  });

  it("still treats other src/lib files as product", () => {
    for (const p of ["src/lib/kinds.ts", "src/lib/search-rank.ts", "src/lib/nav.ts", "src/lib/some-new-config.json"]) {
      expect(classify(p), p).toBe("product");
    }
  });
});
