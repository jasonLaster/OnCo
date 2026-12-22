/** node_modules/.bin/tsx scripts/trial-specs/inputs.ts --work DIR [--ids DIR/pilot.json]
 * One DIR/in/<trialId>.json per trial with everything a reader may quote: the registry record, and one linked paper's
 * open full text (else its abstract). The fetched text is untrusted data: it is only ever read. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { cachedXml } from "../v3-backfill/cache";
import { download } from "../v3-backfill/prepare";
import { renderArticle } from "../v3-backfill/render";
import type { Row } from "./census";
import { arg, getJson, trialsWithPapers } from "./shared";

export type Arm = { key: string; label: string; type?: string; description?: string };
export type Input = {
  trialId: string; name: string; stratum: string; checkedOn: string;
  registry?: { nct: string; type?: string; allocation?: string; minimumAge?: string; maximumAge?: string; arms: Arm[]; protocolPosted: boolean; text: string };
  paper?: { pmid: string; pmcid?: string; kind: "paper" | "abstract"; title: string; namesTrial: boolean; text: string };
};

/** The registry escapes markdown characters ("\>"), which no reader sees. */
export const unescaped = (s: string) => s.replace(/\\([^A-Za-z0-9\s])/g, "$1");

type Study = {
  protocolSection: {
    identificationModule: { nctId: string; briefTitle?: string; officialTitle?: string; acronym?: string };
    descriptionModule?: { briefSummary?: string; detailedDescription?: string };
    designModule?: { studyType?: string; phases?: string[]; designInfo?: { allocation?: string }; enrollmentInfo?: { count?: number; type?: string } };
    armsInterventionsModule?: { armGroups?: { label: string; type?: string; description?: string; interventionNames?: string[] }[] };
    eligibilityModule?: { eligibilityCriteria?: string; minimumAge?: string; maximumAge?: string; sex?: string };
  };
  documentSection?: { largeDocumentModule?: { largeDocs?: { hasProtocol?: boolean }[] } };
};

export function registryOf(s: Study): NonNullable<Input["registry"]> {
  const p = s.protocolSection, id = p.identificationModule, design = p.designModule, e = p.eligibilityModule;
  const arms = (p.armsInterventionsModule?.armGroups ?? []).map((a, i) => ({ key: `arm${i + 1}`, label: a.label, type: a.type,
    description: a.description && unescaped(a.description) }));
  const text = unescaped([
    `Title: ${id.briefTitle}`, `Official title: ${id.officialTitle}`, id.acronym && `Acronym: ${id.acronym}`,
    `Study type: ${design?.studyType}; phases: ${design?.phases?.join(", ")}; allocation: ${design?.designInfo?.allocation}`,
    "## Summary", p.descriptionModule?.briefSummary, p.descriptionModule?.detailedDescription,
    "## Arms", ...arms.map(a => `${a.key} [${a.type}] ${a.label}: ${a.description ?? ""}`),
    `## Ages\nMinimum age: ${e?.minimumAge}; maximum age: ${e?.maximumAge}; sex: ${e?.sex}`,
    "## Eligibility criteria", e?.eligibilityCriteria,
  ].filter(Boolean).join("\n"));
  return { nct: id.nctId, type: design?.studyType, allocation: design?.designInfo?.allocation, minimumAge: e?.minimumAge,
    maximumAge: e?.maximumAge, arms, protocolPosted: !!s.documentSection?.largeDocumentModule?.largeDocs?.some(d => d.hasProtocol), text };
}

type Core = { pmid: string; title?: string; abstractText?: string };

async function main() {
  const work = resolve(arg("work"));
  if (work.startsWith(process.cwd())) throw Error("--work must be outside the repository");
  mkdirSync(join(work, "in"), { recursive: true });
  const ids: string[] = JSON.parse(readFileSync(arg("ids", join(work, "pilot.json")), "utf8"));
  const rows = new Map((JSON.parse(readFileSync(join(work, "census.json"), "utf8")) as Row[]).map(r => [r.id, r]));
  const trials = new Map(trialsWithPapers().map(t => [t.trial.id, t.trial]));
  for (const trialId of ids) {
    const file = join(work, "in", trialId + ".json");
    if (existsSync(file)) continue;
    const row = rows.get(trialId)!, trial = trials.get(trialId)!;
    const input: Input = { trialId, name: trial.name, stratum: row.stratum, checkedOn: new Date().toISOString().slice(0, 10) };
    if (row.nct) input.registry = registryOf(await getJson(`https://clinicaltrials.gov/api/v2/studies/${row.nct}`) as Study);
    // One paper: the open one that names the registry number, else the earliest (the lowest PubMed id).
    const names = (text: string) => (!!row.nct && text.includes(row.nct)) || (trial.name.length > 3 && text.toLowerCase().includes(trial.name.toLowerCase()));
    const papers: NonNullable<Input["paper"]>[] = [];
    for (const { pmid, pmcid } of [...row.open].sort((a, b) => +a.pmid - +b.pmid)) {
      const xml = await cachedXml(pmcid, download);
      if (!xml) continue;
      const text = renderArticle(xml);
      papers.push({ pmid, pmcid, kind: "paper", title: text.split("\n")[1].replace(/^# /, ""), namesTrial: names(text), text });
    }
    if (!papers.length) for (const pmid of [...row.pmids].sort((a, b) => +a - +b)) {
      const found = await getJson(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&resultType=core&query=${encodeURIComponent(`EXT_ID:${pmid} AND SRC:MED`)}`) as
        { resultList: { result: Core[] } };
      const r = found.resultList.result[0];
      if (!r?.abstractText) continue;
      const text = `# ${r.title}\n${r.abstractText.replace(/<[^>]+>/g, " ")}\n`;
      papers.push({ pmid, kind: "abstract", title: r.title ?? "", namesTrial: names(text), text });
    }
    input.paper = papers.find(p => p.namesTrial) ?? papers[0];
    writeFileSync(file, JSON.stringify(input, null, 1));
    console.log(trialId, input.stratum, input.registry?.text.length, input.paper?.kind, input.paper?.pmid, input.paper?.text.length, input.paper?.namesTrial);
  }
}
if (process.argv[1]?.endsWith("inputs.ts")) main();
