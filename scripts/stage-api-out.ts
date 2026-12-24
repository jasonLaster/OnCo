/**
 * Stages `public/api/v1` out of `public/` during `next build` when `ONCO_STAGE_API_OUT=1`, then moves it into
 * `out/api/v1` via O(1) POSIX rename after static export completes.
 *
 * Why: `build:api` generates 150,000+ small JSON/Markdown/Turtle/proof files under `public/api/v1/`. During
 * `Finalizing page optimization`, Next's `recursiveCopy(public/, out/)` copies every file individually across cold
 * disk (2.5–6 minutes on CI). Only two files in `api/v1` are read by export workers (`similar.json` and
 * `reasoning/proofs/manifest.json`), and both honor `ONCO_STAGE_API_OUT=1` to read from `.next-api-stage/v1`.
 * The resulting `out/` directory is byte-for-byte identical, with real files under `out/api/v1/`.
 *
 * Local `npm run build` leaves `ONCO_STAGE_API_OUT` unset so `public/api/v1/` stays intact for tests/dev.
 */
import { existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";

export const API_STAGE_REL = join(".next-api-stage", "v1");

export function stageApiPre(root = process.cwd(), env: Readonly<Record<string, string | undefined>> = process.env): boolean {
  if (env.ONCO_STAGE_API_OUT !== "1") return false;
  const src = join(root, "public", "api", "v1");
  const stage = join(root, API_STAGE_REL);
  if (!existsSync(src)) {
    throw new Error(`stage-api-out pre: expected ${src} to exist (run npm run build:api first)`);
  }
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(dirname(stage), { recursive: true });
  renameSync(src, stage);
  return true;
}

export function stageApiPost(root = process.cwd(), env: Readonly<Record<string, string | undefined>> = process.env): boolean {
  if (env.ONCO_STAGE_API_OUT !== "1") return false;
  const stage = join(root, API_STAGE_REL);
  const outDir = join(root, "out");
  const dest = join(outDir, "api", "v1");
  if (!existsSync(stage)) {
    throw new Error(`stage-api-out post: expected staged API directory ${stage} to exist`);
  }
  if (!existsSync(join(outDir, "index.html"))) {
    throw new Error(`stage-api-out post: expected static export ${join(outDir, "index.html")} to exist`);
  }
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dirname(dest), { recursive: true });
  renameSync(stage, dest);
  rmSync(join(root, ".next-api-stage"), { recursive: true, force: true });
  for (const required of ["meta.json", "similar.json", join("reasoning", "proofs", "manifest.json")]) {
    const p = join(dest, required);
    if (!existsSync(p)) {
      throw new Error(`stage-api-out post: missing expected API artifact ${p}`);
    }
  }
  return true;
}

const isMain = process.argv[1]?.endsWith("stage-api-out.ts");
if (isMain) {
  const mode = process.argv[2];
  if (mode === "pre") {
    if (stageApiPre()) console.log("stage-api-out: moved public/api/v1 -> .next-api-stage/v1 before next build");
  } else if (mode === "post") {
    if (stageApiPost()) console.log("stage-api-out: moved .next-api-stage/v1 -> out/api/v1 (O(1) rename)");
  } else {
    console.error("Usage: tsx scripts/stage-api-out.ts <pre|post>");
    process.exit(2);
  }
}
