import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  computeTestInputManifest,
  discoverRootTestFiles,
  HASHER_VERSION,
  type RuntimeInputDeclaration,
} from "./ci-test-inputs";

const tempDirs: string[] = [];

function makeFixtureRepo(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "onco-ci-test-inputs-"));
  tempDirs.push(dir);
  const defaults: Record<string, string> = {
    "package.json": JSON.stringify({ name: "fixture", private: true }),
    "package-lock.json": JSON.stringify({ name: "fixture", lockfileVersion: 3 }),
    "vitest.config.ts": `export default {};\n`,
    "tsconfig.json": JSON.stringify({
      compilerOptions: {
        paths: { "@/*": ["./src/*"] },
      },
    }),
    "convex-edition.lock.json": JSON.stringify({
      format: "onco-edition-v1",
      seq: 1,
      manifestSha256: "a".repeat(64),
      contentSha256: "b".repeat(64),
    }),
    "convex-site.lock.json": JSON.stringify({
      format: "onco-site-v1",
      manifestSha256: "c".repeat(64),
    }),
  };
  for (const [rel, content] of Object.entries({ ...defaults, ...files })) {
    const abs = join(dir, rel);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content, "utf8");
  }
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()!;
    rmSync(d, { recursive: true, force: true });
  }
});

describe("ci-test-inputs", () => {
  it("changes inputHash when an imported source file changes and resolves @/* aliases", async () => {
    const root = makeFixtureRepo({
      "src/lib/math.ts": `export const add = (a: number, b: number) => a + b;\n`,
      "src/lib/math.test.ts": `import { add } from "@/lib/math";\nexport const x = add(1, 2);\n`,
      "src/lib/other.test.ts": `export const y = 42;\n`,
    });

    const m1 = await computeTestInputManifest({ root, declarations: [] });
    const math1 = m1.entries.find((e) => e.file === "src/lib/math.test.ts")!;
    const other1 = m1.entries.find((e) => e.file === "src/lib/other.test.ts")!;

    expect(math1.mode).toBe("hashed");
    expect(math1.staticFilesCount).toBe(2);
    expect(other1.mode).toBe("hashed");
    expect(other1.staticFilesCount).toBe(1);

    // Mutate imported source file
    writeFileSync(join(root, "src/lib/math.ts"), `export const add = (a: number, b: number) => a + b + 1;\n`, "utf8");

    const m2 = await computeTestInputManifest({ root, declarations: [] });
    const math2 = m2.entries.find((e) => e.file === "src/lib/math.test.ts")!;
    const other2 = m2.entries.find((e) => e.file === "src/lib/other.test.ts")!;

    expect(math2.inputHash).not.toBe(math1.inputHash);
    expect(other2.inputHash).toBe(other1.inputHash);
  });

  it("changes inputHash when a declared runtime file changes OR when files are added/removed in a declared glob", async () => {
    const root = makeFixtureRepo({
      "docs/audits/a.csv": "id,val\n1,foo\n",
      "src/lib/reader.ts": `import { readdirSync, readFileSync } from "node:fs";\nexport const read = () => readdirSync("docs/audits").map(f => readFileSync("docs/audits/" + f, "utf8"));\n`,
      "src/lib/reader.test.ts": `import { read } from "./reader";\nexport const r = read();\n`,
    });

    const declarations: RuntimeInputDeclaration[] = [
      {
        module: "src/lib/reader.ts",
        globs: ["docs/audits/*.csv"],
        rationale: "Reads docs/audits/*.csv",
      },
    ];

    const m1 = await computeTestInputManifest({ root, declarations });
    const e1 = m1.entries[0]!;
    expect(e1.mode).toBe("hashed");
    expect(e1.runtimeGlobs).toEqual(["docs/audits/*.csv"]);

    // 1. Modify content of matched file
    writeFileSync(join(root, "docs/audits/a.csv"), "id,val\n1,bar\n", "utf8");
    const m2 = await computeTestInputManifest({ root, declarations });
    expect(m2.entries[0]!.inputHash).not.toBe(e1.inputHash);

    // 2. Add an empty file to the glob (tests sorted directory listing sensitivity)
    writeFileSync(join(root, "docs/audits/b.csv"), "", "utf8");
    const m3 = await computeTestInputManifest({ root, declarations });
    expect(m3.entries[0]!.inputHash).not.toBe(m2.entries[0]!.inputHash);

    // 3. Remove the added file -> hash returns to m2
    rmSync(join(root, "docs/audits/b.csv"));
    const m4 = await computeTestInputManifest({ root, declarations });
    expect(m4.entries[0]!.inputHash).toBe(m2.entries[0]!.inputHash);
  });

  it("changes inputHash for Edition-reading tests when convex-edition.lock.json changes, and NOT for pure unit tests", async () => {
    const root = makeFixtureRepo({
      "src/lib/convex-edition.ts": `import { readFileSync } from "node:fs";\nexport const load = () => readFileSync("convex-edition.lock.json", "utf8");\n`,
      "src/lib/uses-edition.test.ts": `import { load } from "./convex-edition";\nexport const ed = load();\n`,
      "src/lib/pure.test.ts": `export const pure = 1 + 1;\n`,
    });

    const declarations: RuntimeInputDeclaration[] = [
      {
        module: "src/lib/convex-edition.ts",
        globs: [],
        locks: ["edition"],
        rationale: "Reads convex-edition.lock.json",
      },
    ];

    const m1 = await computeTestInputManifest({ root, declarations });
    const ed1 = m1.entries.find((e) => e.file === "src/lib/uses-edition.test.ts")!;
    const pure1 = m1.entries.find((e) => e.file === "src/lib/pure.test.ts")!;

    expect(ed1.mode).toBe("hashed");
    expect(ed1.locksIncluded).toEqual(["edition"]);
    expect(pure1.mode).toBe("hashed");
    expect(pure1.locksIncluded).toEqual([]);

    // Update convex-edition.lock.json
    writeFileSync(
      join(root, "convex-edition.lock.json"),
      JSON.stringify({
        format: "onco-edition-v1",
        seq: 2,
        manifestSha256: "d".repeat(64),
        contentSha256: "e".repeat(64),
      }),
      "utf8",
    );

    const m2 = await computeTestInputManifest({ root, declarations });
    const ed2 = m2.entries.find((e) => e.file === "src/lib/uses-edition.test.ts")!;
    const pure2 = m2.entries.find((e) => e.file === "src/lib/pure.test.ts")!;

    expect(ed2.inputHash).not.toBe(ed1.inputHash);
    expect(pure2.inputHash).toBe(pure1.inputHash);
  });

  it("forces always-run for any undeclared fs.readFileSync, child_process, fetch, or computed dynamic import (direct or transitive)", async () => {
    const root = makeFixtureRepo({
      "src/lib/direct-fs.test.ts": `import { readFileSync } from "node:fs";\nexport const x = readFileSync("package.json", "utf8");\n`,
      "src/lib/helper-exec.ts": `import { execFileSync } from "node:child_process";\nexport const run = () => execFileSync("git", ["status"]);\n`,
      "src/lib/transitive-exec.test.ts": `import { run } from "./helper-exec";\nexport const x = run;\n`,
      "src/lib/computed-import.test.ts": `export const load = (name: string) => import(name);\n`,
      "src/lib/comment-only.test.ts": `// readFileSync("foo") and fetch("bar") in a comment must not trigger always-run\nexport const ok = 1;\n`,
    });

    const m = await computeTestInputManifest({ root, declarations: [] });
    const byFile = new Map(m.entries.map((e) => [e.file, e]));

    expect(byFile.get("src/lib/direct-fs.test.ts")!.mode).toBe("always-run");
    expect(byFile.get("src/lib/direct-fs.test.ts")!.reason).toContain("src/lib/direct-fs.test.ts");

    expect(byFile.get("src/lib/transitive-exec.test.ts")!.mode).toBe("always-run");
    expect(byFile.get("src/lib/transitive-exec.test.ts")!.reason).toContain("src/lib/helper-exec.ts");
    expect(byFile.get("src/lib/transitive-exec.test.ts")!.reason).toContain("child_process");

    expect(byFile.get("src/lib/computed-import.test.ts")!.mode).toBe("always-run");
    expect(byFile.get("src/lib/computed-import.test.ts")!.reason).toContain("dynamic_import_computed");

    expect(byFile.get("src/lib/comment-only.test.ts")!.mode).toBe("hashed");
  });

  it("changes inputHash when shared config, Node major.minor, or hasherVersion changes", async () => {
    const root = makeFixtureRepo({
      "src/lib/unit.test.ts": `export const v = 1;\n`,
    });

    const m1 = await computeTestInputManifest({ root, declarations: [], nodeVersion: "22.14.0", hasherVersion: HASHER_VERSION });
    const m2 = await computeTestInputManifest({ root, declarations: [], nodeVersion: "22.14.9", hasherVersion: HASHER_VERSION });
    const m3 = await computeTestInputManifest({ root, declarations: [], nodeVersion: "22.15.0", hasherVersion: HASHER_VERSION });
    const m4 = await computeTestInputManifest({ root, declarations: [], nodeVersion: "22.14.0", hasherVersion: "b1-v2" });

    // Patch version change does not invalidate; major.minor and hasherVersion do
    expect(m2.entries[0]!.inputHash).toBe(m1.entries[0]!.inputHash);
    expect(m3.entries[0]!.inputHash).not.toBe(m1.entries[0]!.inputHash);
    expect(m4.entries[0]!.inputHash).not.toBe(m1.entries[0]!.inputHash);

    writeFileSync(join(root, "vitest.config.ts"), `export default { test: { testTimeout: 60000 } };\n`, "utf8");
    const m5 = await computeTestInputManifest({ root, declarations: [], nodeVersion: "22.14.0", hasherVersion: HASHER_VERSION });
    expect(m5.entries[0]!.inputHash).not.toBe(m1.entries[0]!.inputHash);
  });

  it("discovers root test files matching vitest.config.ts and excludes packages/convex-mirror", () => {
    const root = makeFixtureRepo({
      "src/a.test.ts": "export {};\n",
      "scripts/b.test.ts": "export {};\n",
      "packages/onco-cli/src/c.test.ts": "export {};\n",
      "packages/convex-mirror/src/ignored.test.ts": "export {};\n",
      "packages/convex-explorer/build-id.test.ts": "export {};\n",
    });

    expect(discoverRootTestFiles(root)).toEqual([
      "packages/onco-cli/src/c.test.ts",
      "scripts/b.test.ts",
      "src/a.test.ts",
    ]);
  });
});
