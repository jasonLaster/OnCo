/** node_modules/.bin/tsx scripts/v3-backfill/prepare.ts --n 20 --work ~/onco-evals/backfill-1 [--map pmc-map.json] [--rank rank.json]
 * With --pmids list.json it prepares exactly those papers again, sidecar or not, for a top-up of the stored extras.
 * With --rank (from rank.ts) the richest papers come first and near-empty ones wait.
 * Picks open-access clinical studies with results that have no sidecar yet, writes one input per paper and downloads its
 * full text. The XML is untrusted data: it is only ever read. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { CANONICAL_ENDPOINT_TABLE } from "../../src/lib/canonical-endpoints";
import { graph } from "../../src/lib/graph";
import { BACKFILL_FIELDS, isEmpty } from "../../src/lib/v3-backfill";
import { sha256 } from "./archive";
import { cachedXml } from "./cache";
import type { PaperRow } from "./checks";
import { parseArticle } from "./checks";
import { RENDER_VERSION, renderArticle } from "./render";
import { arg, documentFor, paperRows, SIDECARS } from "./shared";

const NOT_A_STUDY = /case report|a case of|\breview\b|meta-analys|guideline|consensus|registry|registries|\bSEER\b|surveillance|epidemiolog|population-based|global burden|incidence and mortality|mortality trends/i;
const NOT_TYPES = /review|case report|meta-analysis|guideline|editorial|comment|letter/i;

const get = async (url: string) => {
  try {
    const r = await fetch(url, { headers: { "User-Agent": "research-backfill" }, signal: AbortSignal.timeout(60_000) });
    return { status: r.status, text: r.ok ? await r.text() : undefined };
  } catch { return { status: 0, text: undefined }; }
};

/** The newest version in the PMC open-access bucket (under a second), else Europe PMC (often 30 seconds or more). */
export async function download(pmcid: string) {
  const bucket = "https://pmc-oa-opendata.s3.amazonaws.com";
  const listing = (await get(`${bucket}/?list-type=2&prefix=${pmcid}.&delimiter=/`)).text ?? "";
  const version = Math.max(0, ...[...listing.matchAll(new RegExp(`<Prefix>${pmcid}\\.(\\d+)/</Prefix>`, "g"))].map(m => Number(m[1])));
  if (version) {
    const { text } = await get(`${bucket}/${pmcid}.${version}/${pmcid}.${version}.xml`);
    if (text) return text;
  }
  for (let i = 0; i < 4; i++) {
    const { status, text } = await get(`https://www.ebi.ac.uk/europepmc/webservices/rest/${pmcid}/fullTextXML`);
    if (text || status === 404) return text;
    await new Promise(done => setTimeout(done, 3000 * (i + 1)));
  }
}

async function main() {
  const work = resolve(arg("work")), listFile = arg("pmids", "");
  const only: string[] | undefined = listFile ? JSON.parse(readFileSync(listFile, "utf8")) : undefined;
  const n = only ? only.length : Number(arg("n"));
  if (!work.startsWith("/") || work.startsWith(process.cwd())) throw Error("--work must be outside the repository");
  for (const dir of ["in", "xml", "text", "out"]) mkdirSync(join(work, dir), { recursive: true });
  const map: Record<string, { pmcid: string | null; oa: boolean }> =
    JSON.parse(readFileSync(arg("map", join(homedir(), "onco-evals/schema-v3-sync/backfill/pmc-map.json")), "utf8"));
  type Paper = { pmid?: string; name?: string; title?: string; pubmedIndex?: { pmid: string; publicationTypes?: string[] } };
  const papers = new Map((graph().kind("paper") as unknown as Paper[]).map(p => [p.pmid ?? p.pubmedIndex?.pmid, p]));
  const order = (pmid: string) => createHash("sha256").update(pmid).digest("hex");
  const pool = only ?? Object.keys(paperRows()).filter(pmid => map[pmid]?.oa && map[pmid].pmcid).sort((a, b) => order(a).localeCompare(order(b)));
  const rankFile = arg("rank", "");
  const rank: Record<string, { matched: number; unmatched: number; empty: number }> = rankFile ? JSON.parse(readFileSync(rankFile, "utf8")) : {};
  // Arm-named table cells are what passes the checks most; other fields are mostly stated too loosely to show.
  const score = (pmid: string) => rank[pmid] ? rank[pmid].matched + rank[pmid].unmatched / 3 + rank[pmid].empty / 10 : 0;
  if (rankFile) pool.sort((a, b) => score(b) - score(a));
  // The brief the readers of this batch are given, kept with what they return.
  writeFileSync(join(work, "meta.json"), JSON.stringify({ briefSha256: sha256(readFileSync("scripts/v3-backfill/WORKER-BRIEF.md", "utf8")) }));
  // The codes a reader may give an endpoint the script could not code.
  writeFileSync(join(work, "endpoint-codes.json"), JSON.stringify(
    CANONICAL_ENDPOINT_TABLE.map(r => ({ code: r.code, definition: r.definition, excludes: r.excludes })), null, 1));
  let picked = 0;
  for (const pmid of pool) {
    if (picked >= n || (rankFile && score(pmid) < 5)) break;
    if (existsSync(join(work, "in", pmid + ".json")) || (!only && existsSync(join(SIDECARS, pmid + ".json")))) continue;
    const p = papers.get(pmid);
    if (!only && (NOT_A_STUDY.test(`${p?.title ?? ""} ${p?.name ?? ""}`) || p?.pubmedIndex?.publicationTypes?.some(t => NOT_TYPES.test(t)))) continue;
    // Patients compared or counted, not mice or cells.
    const rows = paperRows()[pmid] as { kind?: string; unit?: string }[];
    if (!only && rows.every(r => r.kind === "claim" || (r.unit && !/patient|participant|wom[ae]n|men\b/i.test(r.unit)))) continue;
    const pmcid = map[pmid].pmcid!;
    const xml = await cachedXml(pmcid, download);
    if (!xml) continue;
    const article = parseArticle(xml);
    if (!only && article.type && !["research-article", "brief-report", "rapid-communication", "other"].includes(article.type)) continue;
    const d = documentFor(pmid);
    const empty = (target: keyof typeof BACKFILL_FIELDS, entry: object) => Object.keys(BACKFILL_FIELDS[target])
      .filter(f => isEmpty(f.split(".").reduce<unknown>((x, k) => (x as Record<string, unknown> | undefined)?.[k], entry)));
    const arms = (keys: string[]) => keys.map(k => d.groups[k].label);
    // An analysis's population is its cohort's; the part it is about is only on the paper's own rows.
    const byId = new Map((rows as PaperRow[]).map(r => [r.id, r]));
    const partOf = (id: string) => [...new Set((d.results as { id?: string; analysis?: string }[]).filter(r => r.analysis === id)
      .map(r => byId.get(r.id)?.subgroup?.definition).filter(Boolean))].join("; ");
    writeFileSync(join(work, "xml", pmcid + ".xml"), xml);
    writeFileSync(join(work, "text", `${pmcid}.r${RENDER_VERSION}.txt`), renderArticle(xml)); // What the reader reads.
    writeFileSync(join(work, "in", pmid + ".json"), JSON.stringify({ pmid, pmcid,
      analyses: Object.entries(d.analyses).filter(([id]) => !d.inventory?.analyses.includes(id)).map(([id, a]) => ({
        id, endpoint: a.endpoint && d.endpoints[a.endpoint].label, population: a.population && d.populations[a.population].label,
        arms: arms(a.arms), empty: empty("analysis", a), ...(partOf(id) && { subgroup: partOf(id) }), ...(a.endpoint && !d.endpoints[a.endpoint].code && { needsCode: true }) })),
      families: Object.entries(d.subgroupFamilies).filter(([id]) => !d.inventory?.families.includes(id)).map(([id, f]) => ({
        id, modifier: f.modifier, levels: f.levels.map(l => l.definition), empty: empty("subgroupFamily", f) })),
      baselineArms: Object.keys(d.baselines).length ? [] : arms([...new Set(Object.values(d.analyses).flatMap(a => a.arms))]),
    }, null, 1));
    console.log(++picked, pmid, pmcid);
  }
  console.log({ picked, openAccessWithResults: pool.length });
}
if (process.argv[1]?.endsWith("prepare.ts")) main();
