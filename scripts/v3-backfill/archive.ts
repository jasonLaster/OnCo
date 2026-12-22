/** Keeps everything a reader returned, shown or not, so a later sweep need not read the paper again. Written outside the
 * repository: it holds quotes from the papers. Also a command for earlier batches:
 * node_modules/.bin/tsx scripts/v3-backfill/archive.ts --work DIR --model M --effort E [--brief-sha SHA] */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { norm, parseArticle } from "./checks";

const ARCHIVE = process.env.ONCO_BACKFILL_ARCHIVE ?? join(homedir(), "onco-evals/backfill-archive");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const read = (file: string) => existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined;

export function archive(work: string, model: string, effort: string, out = "out", briefSha?: string) {
  const brief = briefSha ?? read(join(work, "meta.json"))?.briefSha256 ?? null;
  const gates = read(join(work, "check.json")) ?? {};
  let kept = 0;
  for (const file of readdirSync(join(work, out)).filter(f => /^\d+\.json$/.test(f))) {
    const pmid = file.slice(0, -5), raw = readFileSync(join(work, out, file), "utf8");
    const { pmcid } = read(join(work, "in", file)) as { pmcid: string };
    const xml = join(work, "xml", pmcid + ".xml");
    mkdirSync(join(ARCHIVE, pmid), { recursive: true });
    let leads: Record<string, unknown> | undefined;
    try { leads = (JSON.parse(raw) as { leads?: Record<string, unknown> }).leads; } catch { /* Kept as raw text anyway. */ }
    const text = leads && existsSync(xml) ? parseArticle(readFileSync(xml, "utf8")).text : "";
    const leadsWithoutQuote = leads ? Object.values(leads).flatMap(v => Array.isArray(v) ? v as { quote?: unknown }[] : [])
      .filter(l => typeof l?.quote !== "string" || !text.includes(norm(l.quote))).length : undefined;
    // Named by what the reader wrote, so a second run replaces its own file and a new reading adds one.
    writeFileSync(join(ARCHIVE, pmid, `${model.replace(/\//g, "-")}-${sha256(raw).slice(0, 12)}.json`), JSON.stringify({ pmid, pmcid, model, effort,
      briefSha256: brief, xmlSha256: existsSync(xml) ? sha256(readFileSync(xml, "utf8")) : null,
      leadsWithoutQuote, dropped: gates[pmid]?.dropped, review: gates[pmid]?.review, output: raw }, null, 1));
    kept++;
  }
  return kept;
}

if (process.argv[1]?.endsWith("archive.ts")) {
  const value = (name: string) => { const i = process.argv.indexOf("--" + name); return i < 0 ? undefined : process.argv[i + 1]; };
  console.log({ kept: archive(resolve(value("work")!), value("model")!, value("effort")!, value("out"), value("brief-sha")) });
}
