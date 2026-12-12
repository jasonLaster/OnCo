/** Read-only PubMed notice check. npx tsx scripts/recheck/pubmed.ts [--limit N] [--json] */
import { pathToFileURL } from "node:url";
import { Net } from "./lib";

const relations = {
  erratumin: "ErratumIn", retractionin: "RetractionIn", commentin: "CommentIn", updatein: "UpdateIn",
  expressionofconcernin: "ExpressionOfConcernIn", correctedandrepublishedin: "CorrectedAndRepublishedIn",
  retractedpublication: "RetractedPublication", publishederratum: "PublishedErratum",
  retractionofpublication: "RetractionOfPublication",
} as const;
export type PubMedNotice = {
  pmid: string;
  relation: typeof relations[keyof typeof relations];
  linkedPmid?: string;
};

type Summary = { error?: string; pubtype?: string[]; references?: { reftype: string; pmid?: number | string }[] };
type LinkSet = { ids: string[]; error?: string; linksetdbs?: { linkname: string; links: string[] }[] };
type ESummary = { result?: Record<string, Summary | string[]>; error?: string };
type ELink = { linksets?: LinkSet[]; error?: string };

/** ESummary references carry direction ("Comment in" vs "Comment on"). Ordinary ELink
 * neighbors and citations have no such semantics. Only accept explicitly typed links. */
export function parsePubMedNotices(summary: ESummary, links: ELink = {}): PubMedNotice[] {
  if (summary.error || links.error) throw new Error(summary.error || links.error);
  const notices = new Map<string, PubMedNotice>();
  function add(pmid: string, label: string, linked?: string | number) {
    const key = label.toLowerCase().replace(/^pubmed_pubmed_/, "").replace(/[ _-]/g, "");
    if (!Object.hasOwn(relations, key)) return;
    const relation = relations[key as keyof typeof relations];
    const linkedPmid = linked && /^[1-9]\d*$/.test(String(linked)) ? String(linked) : undefined;
    notices.set([pmid, relation, linkedPmid].join("/"), { pmid, relation, ...(linkedPmid ? { linkedPmid } : {}) });
  }
  for (const [id, item] of Object.entries(summary.result ?? {})) {
    if (!/^\d+$/.test(id) || Array.isArray(item)) continue;
    if (item.error) throw new Error(`${id}: ${item.error}`);
    for (const type of item.pubtype ?? []) add(id, type);
    for (const ref of item.references ?? []) add(id, ref.reftype, ref.pmid);
  }
  for (const set of links.linksets ?? []) {
    if (set.error) throw new Error(set.error);
    if (set.ids.length !== 1) continue; // A pooled response cannot attribute a notice to one PMID.
    for (const group of set.linksetdbs ?? []) {
      if (!/^pubmed_pubmed_/i.test(group.linkname)) continue;
      for (const link of group.links) add(set.ids[0], group.linkname, link);
    }
  }
  return [...notices.values()];
}

export async function recheckPubMed(pmids: string[], net = new Net({ perHostDelayMs: 400 })) {
  const notices: PubMedNotice[] = [];
  const errors: string[] = [];
  const ids = [...new Set(pmids)];
  let checked = 0;
  async function read(method: "esummary" | "elink", batch: string[]) {
    const params = new URLSearchParams({ db: "pubmed", retmode: "json", tool: "onco_recheck" });
    if (method === "elink") {
      params.set("dbfrom", "pubmed");
      for (const id of batch) params.append("id", id);
    } else params.set("id", batch.join(","));
    const r = await net.get(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/${method}.fcgi?${params}`, { accept: "application/json" });
    if (!r.ok || r.blocked || !r.text) throw new Error(r.blocked ?? r.error ?? `${method} HTTP ${r.status}`);
    return JSON.parse(r.text);
  }
  for (let i = 0; i < ids.length; i += 25) {
    const batch = ids.slice(i, i + 25);
    try {
      const summary: ESummary = await read("esummary", batch);
      const links: ELink = await read("elink", batch);
      notices.push(...parsePubMedNotices(summary, links));
      for (const id of batch) {
        if (summary.result?.[id] && links.linksets?.some(s => s.ids.length === 1 && s.ids[0] === id)) checked++;
        else errors.push(`Incomplete response for PMID ${id}`);
      }
    } catch (e) {
      errors.push(`PMIDs ${batch.join(",")}: ${String(e)}`);
    }
  }
  return { requested: ids.length, checked, notices, errors };
}

async function main() {
  const at = process.argv.indexOf("--limit");
  const limit = at < 0 ? undefined : Number(process.argv[at + 1]);
  if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 1)) throw new Error("Expected --limit N with N >= 1");
  const { graph } = await import("@/lib/graph");
  const pmids = graph().kind("paper").map(p => p.pmid ?? p.pubmedIndex?.pmid).filter((id): id is string => !!id);
  const report = await recheckPubMed([...new Set(pmids)].sort().slice(0, limit));
  if (process.argv.includes("--json")) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`PubMed: checked ${report.checked}/${report.requested}, ${report.notices.length} notices`);
    console.table(report.notices);
    for (const error of report.errors) console.error(error);
  }
  if (report.errors.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(e => { console.error(e); process.exitCode = 1; });
}
