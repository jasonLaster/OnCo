/** node_modules/.bin/tsx scripts/v3-backfill/prepare.ts --n 20 --work ~/onco-evals/backfill-1 [--map pmc-map.json]
 * Picks open-access clinical studies with results that have no sidecar yet, writes one input per paper and downloads its
 * full text. The XML is untrusted data: it is only ever read. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { graph } from "../../src/lib/graph";
import { BACKFILL_FIELDS, isEmpty } from "../../src/lib/v3-backfill";
import { parseArticle } from "./checks";
import { arg, documentFor, paperRows, SIDECARS } from "./shared";

const NOT_A_STUDY = /case report|a case of|\breview\b|meta-analys|guideline|consensus|registry|registries|\bSEER\b|surveillance|epidemiolog|population-based|global burden|incidence and mortality|mortality trends/i;
const NOT_TYPES = /review|case report|meta-analysis|guideline|editorial|comment|letter/i;

async function download(pmcid: string) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(`https://www.ebi.ac.uk/europepmc/webservices/rest/${pmcid}/fullTextXML`,
        { headers: { "User-Agent": "research-backfill" }, signal: AbortSignal.timeout(60_000) });
      if (r.ok) return await r.text();
      if (r.status === 404) return;
    } catch { /* retried */ }
    await new Promise(done => setTimeout(done, 3000 * (i + 1)));
  }
}

async function main() {
  const work = resolve(arg("work")), n = Number(arg("n"));
  if (!work.startsWith("/") || work.startsWith(process.cwd())) throw Error("--work must be outside the repository");
  for (const dir of ["in", "xml", "out"]) mkdirSync(join(work, dir), { recursive: true });
  const map: Record<string, { pmcid: string | null; oa: boolean }> =
    JSON.parse(readFileSync(arg("map", join(homedir(), "onco-evals/schema-v3-sync/backfill/pmc-map.json")), "utf8"));
  type Paper = { pmid?: string; name?: string; title?: string; pubmedIndex?: { pmid: string; publicationTypes?: string[] } };
  const papers = new Map((graph().kind("paper") as unknown as Paper[]).map(p => [p.pmid ?? p.pubmedIndex?.pmid, p]));
  const order = (pmid: string) => createHash("sha256").update(pmid).digest("hex");
  const pool = Object.keys(paperRows()).filter(pmid => map[pmid]?.oa && map[pmid].pmcid).sort((a, b) => order(a).localeCompare(order(b)));
  let picked = 0;
  for (const pmid of pool) {
    if (picked >= n) break;
    if (existsSync(join(SIDECARS, pmid + ".json")) || existsSync(join(work, "in", pmid + ".json"))) continue;
    const p = papers.get(pmid);
    if (NOT_A_STUDY.test(`${p?.title ?? ""} ${p?.name ?? ""}`) || p?.pubmedIndex?.publicationTypes?.some(t => NOT_TYPES.test(t))) continue;
    // Patients compared or counted, not mice or cells.
    const rows = paperRows()[pmid] as { kind?: string; unit?: string }[];
    if (rows.every(r => r.kind === "claim" || (r.unit && !/patient|participant|wom[ae]n|men\b/i.test(r.unit)))) continue;
    const pmcid = map[pmid].pmcid!;
    const xml = await download(pmcid);
    if (!xml) continue;
    const article = parseArticle(xml);
    if (article.type && !["research-article", "brief-report", "rapid-communication", "other"].includes(article.type)) continue;
    const d = documentFor(pmid);
    const empty = (target: keyof typeof BACKFILL_FIELDS, entry: object) => Object.keys(BACKFILL_FIELDS[target])
      .filter(f => isEmpty(f.split(".").reduce<unknown>((x, k) => (x as Record<string, unknown> | undefined)?.[k], entry)));
    const arms = (keys: string[]) => keys.map(k => d.groups[k].label);
    writeFileSync(join(work, "xml", pmcid + ".xml"), xml);
    writeFileSync(join(work, "in", pmid + ".json"), JSON.stringify({ pmid, pmcid,
      analyses: Object.entries(d.analyses).filter(([id]) => !d.inventory?.analyses.includes(id)).map(([id, a]) => ({
        id, endpoint: a.endpoint && d.endpoints[a.endpoint].label, arms: arms(a.arms), empty: empty("analysis", a) })),
      families: Object.entries(d.subgroupFamilies).filter(([id]) => !d.inventory?.families.includes(id)).map(([id, f]) => ({
        id, modifier: f.modifier, levels: f.levels.map(l => l.definition), empty: empty("subgroupFamily", f) })),
      baselineArms: Object.keys(d.baselines).length ? [] : arms([...new Set(Object.values(d.analyses).flatMap(a => a.arms))]),
    }, null, 1));
    console.log(++picked, pmid, pmcid);
  }
  console.log({ picked, openAccessWithResults: pool.length });
}
main();
