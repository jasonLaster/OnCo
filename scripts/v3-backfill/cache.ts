/** One place for downloaded full text, so no paper is fetched twice. The XML is untrusted data: only ever read. */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const XML_CACHE = process.env.ONCO_XML_CACHE ?? join(homedir(), "onco-evals/schema-v3-sync/backfill/xml-cache");
const ALSO_READ = join(homedir(), ".cache/onco-jats");

export async function cachedXml(pmcid: string, download: (pmcid: string) => Promise<string | undefined>) {
  if (!/^PMC\d+$/.test(pmcid)) throw Error("Bad PMCID " + pmcid);
  for (const dir of [XML_CACHE, ALSO_READ]) {
    const file = join(dir, pmcid + ".xml");
    if (!existsSync(file)) continue;
    const xml = readFileSync(file, "utf8");
    if (/<article[\s>]/.test(xml) && /<\/article>\s*$/.test(xml)) return xml; // A cut-off or error page is fetched again.
  }
  const xml = await download(pmcid);
  if (!xml) return;
  mkdirSync(XML_CACHE, { recursive: true });
  writeFileSync(join(XML_CACHE, pmcid + ".part"), xml);
  renameSync(join(XML_CACHE, pmcid + ".part"), join(XML_CACHE, pmcid + ".xml"));
  return xml;
}
