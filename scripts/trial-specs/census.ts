/** node_modules/.bin/tsx scripts/trial-specs/census.ts --work DIR
 * What every trial record has to read, into DIR/census.json: a ClinicalTrials.gov record (and a posted protocol), a
 * linked paper, open full text. Then the pilot: a fixed number per stratum, in the order of a hash of the trial id, so
 * nothing about how well a trial is documented picks it. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { arg, getJson, sha, trialsWithPapers } from "./shared";

export const PILOT = { "registry+open": 3, "registry+closed": 2, "registry-only": 4, "no-registry": 1 };
export type Registry = { type?: string; allocation?: string; arms: number; eligibilityChars: number; protocol: boolean };
export type Row = { id: string; nct?: string; registry?: Registry; pmids: string[]; open: { pmid: string; pmcid: string }[]; stratum: keyof typeof PILOT };

type Study = {
  protocolSection: { identificationModule: { nctId: string; nctIdAliases?: string[] }; designModule?: { studyType?: string; designInfo?: { allocation?: string } };
    armsInterventionsModule?: { armGroups?: unknown[] }; eligibilityModule?: { eligibilityCriteria?: string } };
  documentSection?: { largeDocumentModule?: { largeDocs?: { hasProtocol?: boolean }[] } };
};

async function main() {
  const work = resolve(arg("work"));
  mkdirSync(work, { recursive: true });
  const trials = trialsWithPapers();
  const ncts = [...new Set(trials.map(t => t.trial.nct).filter((n): n is string => /^NCT\d{8}$/.test(n ?? "")))];
  const registry: Record<string, Registry> = {};
  const fields = "NCTId,NCTIdAlias,StudyType,DesignAllocation,ArmGroupLabel,EligibilityCriteria,LargeDocHasProtocol";
  for (let i = 0; i < ncts.length; i += 400) {
    const { studies } = await getJson(`https://clinicaltrials.gov/api/v2/studies?pageSize=1000&fields=${fields}&filter.ids=${ncts.slice(i, i + 400).join(",")}`) as { studies: Study[] };
    for (const s of studies) {
      const p = s.protocolSection, value = { type: p.designModule?.studyType, allocation: p.designModule?.designInfo?.allocation,
        arms: p.armsInterventionsModule?.armGroups?.length ?? 0, eligibilityChars: p.eligibilityModule?.eligibilityCriteria?.length ?? 0,
        protocol: !!s.documentSection?.largeDocumentModule?.largeDocs?.some(d => d.hasProtocol) };
      for (const id of [p.identificationModule.nctId, ...(p.identificationModule.nctIdAliases ?? [])]) registry[id] = value;
    }
  }
  // Open full text: the backfill's PMC map, and Europe PMC for the papers it never looked up.
  const map: Record<string, { pmcid: string | null; oa: boolean }> =
    JSON.parse(readFileSync(arg("map", join(homedir(), "onco-evals/schema-v3-sync/backfill/pmc-map.json")), "utf8"));
  const extraFile = join(work, "pmc-extra.json");
  const extra: typeof map = existsSync(extraFile) ? JSON.parse(readFileSync(extraFile, "utf8")) : {};
  const missing = [...new Set(trials.flatMap(t => t.pmids))].filter(p => !map[p] && !extra[p]);
  for (let i = 0; i < missing.length; i += 50) {
    const part = missing.slice(i, i + 50);
    const query = encodeURIComponent(`SRC:MED AND (${part.map(p => "EXT_ID:" + p).join(" OR ")})`);
    const found = await getJson(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=100&query=${query}`) as
      { resultList: { result: { pmid?: string; pmcid?: string; isOpenAccess?: string }[] } };
    for (const p of part) {
      const r = found.resultList.result.find(x => x.pmid === p);
      extra[p] = { pmcid: r?.pmcid ?? null, oa: r?.isOpenAccess === "Y" };
    }
    writeFileSync(extraFile, JSON.stringify(extra));
  }
  const rows: Row[] = trials.map(({ trial, pmids }) => {
    const nct = registry[trial.nct ?? ""] ? trial.nct : undefined;
    const open = pmids.flatMap(pmid => {
      const m = map[pmid] ?? extra[pmid];
      return m?.oa && m.pmcid ? [{ pmid, pmcid: m.pmcid }] : [];
    });
    const stratum = !nct ? "no-registry" : open.length ? "registry+open" : pmids.length ? "registry+closed" : "registry-only";
    return { id: trial.id, nct, registry: nct ? registry[nct] : undefined, pmids, open, stratum };
  });
  writeFileSync(join(work, "census.json"), JSON.stringify(rows));
  const pilot = Object.entries(PILOT).flatMap(([stratum, n]) =>
    rows.filter(r => r.stratum === stratum).sort((a, b) => sha(a.id).localeCompare(sha(b.id))).slice(0, n));
  writeFileSync(join(work, "pilot.json"), JSON.stringify(pilot.map(r => r.id), null, 1));
  const count = (f: (r: Row) => unknown) => rows.filter(f).length;
  const summary = {
    trials: rows.length, registry: count(r => r.nct), linkedPaper: count(r => r.pmids.length), openFullText: count(r => r.open.length),
    postedProtocol: count(r => r.registry?.protocol), nctNotOnRegistry: trials.filter(t => t.trial.nct && !registry[t.trial.nct]).length,
    observational: count(r => r.registry?.type === "OBSERVATIONAL"),
    nonRandomizedMultiArm: count(r => r.registry?.type === "INTERVENTIONAL" && r.registry.allocation === "NON_RANDOMIZED" && r.registry.arms > 1),
    strata: Object.fromEntries(Object.keys(PILOT).map(s => [s, {
      n: count(r => r.stratum === s), meanEligibilityChars: Math.round(rows.filter(r => r.stratum === s)
        .reduce((a, r) => a + (r.registry?.eligibilityChars ?? 0), 0) / count(r => r.stratum === s)) }])),
  };
  writeFileSync(join(work, "census-summary.json"), JSON.stringify(summary, null, 1));
  console.log(summary, pilot.map(r => [r.id, r.stratum, r.registry?.type, r.registry?.eligibilityChars, r.open[0]?.pmcid]));
}
if (process.argv[1]?.endsWith("census.ts")) main();
