import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { API_STAGE_REL, stageApiPost, stageApiPre } from "./stage-api-out";

const dirs: string[] = [];
function tmp(): string {
  const dir = mkdtempSync(join(tmpdir(), "stage-api-out-"));
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("stage-api-out", () => {
  it("is a no-op unless ONCO_STAGE_API_OUT=1", () => {
    const root = tmp();
    expect(stageApiPre(root, {})).toBe(false);
    expect(stageApiPost(root, {})).toBe(false);
  });

  it("moves public/api/v1 out before next build and into out/api/v1 afterwards", () => {
    const root = tmp();
    const apiDir = join(root, "public", "api", "v1");
    mkdirSync(join(apiDir, "reasoning", "proofs"), { recursive: true });
    writeFileSync(join(apiDir, "meta.json"), '{"total":1}');
    writeFileSync(join(apiDir, "similar.json"), '{"similar":{}}');
    writeFileSync(join(apiDir, "reasoning", "proofs", "manifest.json"), '{"graphSha256":"abc","index":{"claims":{}}}');

    expect(stageApiPre(root, { ONCO_STAGE_API_OUT: "1" })).toBe(true);
    expect(existsSync(apiDir)).toBe(false);
    expect(existsSync(join(root, API_STAGE_REL, "similar.json"))).toBe(true);

    // Simulate `next build` creating out/index.html and out/api/index.html.
    mkdirSync(join(root, "out", "api"), { recursive: true });
    writeFileSync(join(root, "out", "index.html"), "<html></html>");
    writeFileSync(join(root, "out", "api", "index.html"), "<html>api</html>");

    expect(stageApiPost(root, { ONCO_STAGE_API_OUT: "1" })).toBe(true);
    expect(existsSync(join(root, ".next-api-stage"))).toBe(false);
    expect(readFileSync(join(root, "out", "api", "v1", "meta.json"), "utf8")).toBe('{"total":1}');
    expect(readFileSync(join(root, "out", "api", "index.html"), "utf8")).toBe("<html>api</html>");
  });

  it("throws if required generated files are missing", () => {
    const root = tmp();
    const apiDir = join(root, "public", "api", "v1");
    mkdirSync(apiDir, { recursive: true });
    stageApiPre(root, { ONCO_STAGE_API_OUT: "1" });
    mkdirSync(join(root, "out"), { recursive: true });
    writeFileSync(join(root, "out", "index.html"), "<html></html>");
    expect(() => stageApiPost(root, { ONCO_STAGE_API_OUT: "1" })).toThrow(/missing expected API artifact/);
  });
});
