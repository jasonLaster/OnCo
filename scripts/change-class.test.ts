import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { classify } from "./change-class";

// Releases report these classes. Scheduled data jobs must reject every product path.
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

  it("classifies tool routing and model rules as product, including new slices", () => {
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
  // src/lib must still be classified as product.
  it("classifies the generated star count as data", () => {
    expect(classify("src/lib/github-stars.json")).toBe("data");
  });

  it("still treats other src/lib files as product", () => {
    for (const p of ["src/lib/kinds.ts", "src/lib/search-rank.ts", "src/lib/nav.ts", "src/lib/some-new-config.json"]) {
      expect(classify(p), p).toBe("product");
    }
  });
});

// The CLI, run against a real repository. These cases lived in ship.test.ts until the static release script
// was retired; the classifier still gates the scheduled data workflows (fill-gaps, weekly-recheck).
describe("change-class CLI", () => {
  const fixtures: string[] = [];
  afterEach(() => {
    for (const dir of fixtures.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  function repo() {
    const cwd = mkdtempSync(join(tmpdir(), "onco-change-class-"));
    fixtures.push(cwd);
    const env = { ...process.env, HOME: cwd, GIT_CONFIG_NOSYSTEM: "1" };
    const git = (...args: string[]) => execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: "pipe" }).trim();
    const write = (file: string, text: string) => {
      mkdirSync(dirname(join(cwd, file)), { recursive: true });
      writeFileSync(join(cwd, file), text);
    };
    write("package.json", "{}");
    mkdirSync(join(cwd, "scripts"));
    copyFileSync(join("scripts", "change-class.ts"), join(cwd, "scripts", "change-class.ts"));
    git("init", "-b", "main");
    git("config", "user.name", "Classifier fixture");
    git("config", "user.email", "fixture@example.invalid");
    git("add", ".");
    git("commit", "-m", "base");
    const run = (...args: string[]) =>
      spawnSync(resolve("node_modules/.bin/tsx"), ["scripts/change-class.ts", ...args], { cwd, env, encoding: "utf8", timeout: 30000 });
    return { git, write, run };
  }

  it("compares package.json at the requested endpoints, including commits behind HEAD", () => {
    const f = repo();
    for (const pkg of [{ scripts: { check: "check" } }, { dependencies: { example: "1" } }]) {
      f.write("package.json", JSON.stringify(pkg));
      f.git("commit", "-am", "package change");
    }
    expect(f.run("HEAD~2..HEAD~1").status).toBe(0);
    expect(f.run("HEAD~1..HEAD").status).toBe(2);
  }, 60_000);

  it("rejects product changes in data-only jobs and reports errors in report mode", () => {
    const f = repo();
    f.write("src/data/decision-tools/rule.ts", "product");
    f.git("add", "src");
    f.git("commit", "-m", "rule");
    expect(f.run("HEAD~1..HEAD").status).toBe(2);
    expect(f.run("missing..HEAD", "--report").status).toBe(1);
  }, 60_000);
});
