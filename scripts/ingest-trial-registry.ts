/** Offline join of fetch-trial-registry.py's complete projection to the current Git graph.
 * Run on Modal. Only the generated shard files come back. See docs/TRIAL-REGISTRY.md. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { graph } from "../src/lib/graph";
import { norm } from "../src/lib/completeness";
import { isNotAProductKey } from "./drug-key-guard";
import { acceptedCrossReferences, assertNoContacts, ownRegistryIds, unexpectedSharedRegistrations,
  type ParticipationStudy } from "./trial-participation";
import { registryTable, type Measure } from "./registry-measures";
import type { CtgovStudy } from "./wave6-shared";

type Study = ParticipationStudy & CtgovStudy & {
  resultsSection?: { outcomeMeasuresModule?: { outcomeMeasures?: Measure[] } };
};
type Capture = { study: Study; checkedOn: string };
type Input = { phaseIds?: string[]; scope: string; ids: string[]; withdrawn: string[]; records: Capture[] };
const dir = "src/data/trial-registry";
export const shard = (nct: string) => String(Math.min(31, Math.floor(Number(nct.slice(3)) / 250000)));
const file = (key: string) => `${dir}/${key.padStart(2, "0")}.jsonl`;

/** A search alias can denote a broader disease, a drug class or a past acquisition.
 * Use only whole canonical names. Shared keys stay ambiguous after a third occurrence. */
export function dictionary(entities: { id: string; name: string }[]) {
  const keys = new Map<string, string | null>();
  for (const e of entities) {
    const key = norm(e.name);
    if (key.length < 4) continue;
    keys.set(key, keys.has(key) && keys.get(key) !== e.id ? null : e.id);
  }
  return (name: string) => keys.get(norm(name)) ?? undefined;
}

export function catalogue() {
  const g = graph();
  const trials = g.kind("trial");
  const own = ownRegistryIds(trials);
  const alt: Record<string, { crossReferences?: { nct: string }[] }> =
    JSON.parse(readFileSync("public/trial-participation/alternate-registries.json", "utf8")).trials;
  const registrations = trials.map(({ id }) => ({ id, ncts: [...new Set([
    ...(own.get(id) ?? []), ...acceptedCrossReferences(id, alt[id]?.crossReferences).map(ref => ref.nct),
  ])] }));
  const shared = unexpectedSharedRegistrations(registrations);
  if (shared.length) throw new Error(`Review shared registrations: ${JSON.stringify(shared)}`);
  const owners = new Map<string, string[]>();
  for (const { id, ncts } of registrations) for (const nct of ncts)
    owners.set(nct, [...(owners.get(nct) ?? []), id].sort());
  return {
    owners,
    cancer: dictionary(g.kind("cancer").map(({ id, name }) => ({ id, name: name.replace(/ \(all types\)$/i, "") }))),
    sponsor: dictionary([...g.kind("institution"), ...g.kind("company")]),
    drug: dictionary(g.kind("drug")),
  };
}

export function project({ study, checkedOn }: Capture, index: ReturnType<typeof catalogue>) {
  assertNoContacts(study);
  const p = study.protocolSection;
  const { nctId: nct, briefTitle } = p.identificationModule;
  const status = p.statusModule;
  const design = p.designModule;
  if (!/^NCT\d{8}$/.test(nct) || !/^\d{4}-\d\d-\d\d$/.test(checkedOn) || !briefTitle ||
      !status?.overallStatus || status.overallStatus === "WITHDRAWN" || design?.studyType !== "INTERVENTIONAL" ||
      typeof study.hasResults !== "boolean") throw new Error(`Invalid study ${nct}`);
  const conditions = p.conditionsModule?.conditions ?? [];
  const interventions = p.armsInterventionsModule?.interventions ?? [];
  const sponsor = p.sponsorCollaboratorsModule?.leadSponsor;
  const outcomes = study.hasResults ? study.resultsSection?.outcomeMeasuresModule?.outcomeMeasures?.map(registryTable)
    .filter(x => x !== undefined) : undefined;
  const supplements = index.owners.get(nct);
  return {
    nct, source: `https://clinicaltrials.gov/study/${nct}`, checkedOn, supplements,
    briefTitle, ...status, phases: design.phases, enrollmentInfo: design.enrollmentInfo,
    siteCount: p.contactsLocationsModule?.locations?.length,
    leadSponsor: sponsor, conditions, armGroups: p.armsInterventionsModule?.armGroups, interventions,
    hasResults: study.hasResults, outcomes: outcomes?.length ? outcomes : undefined,
    // Local identifiers are joins, never registry claims. Pairs preserve the term that matched.
    links: {
      conditions: conditions.map(term => ({ term, cancer: index.cancer(term) ?? "unmapped" })),
      sponsor: sponsor?.name ? index.sponsor(sponsor.name) : undefined,
      drugs: interventions.flatMap(({ name, type }) => {
        if (!name || !["DRUG", "BIOLOGICAL"].includes(type ?? "") || isNotAProductKey(norm(name))) return [];
        const drug = index.drug(name);
        return drug ? [{ name, drug }] : [];
      }),
    },
  };
}

export type RegistryRow = ReturnType<typeof project>;
export function readRows(path: string): RegistryRow[] {
  return readFileSync(path, "utf8").split("\n").filter(Boolean).map(line => JSON.parse(line));
}

export function assemble(input: Input, index: ReturnType<typeof catalogue>) {
  const pilot = input.scope === "pilot";
  const expected = new Set(input.ids);
  if (expected.size !== input.ids.length || !expected.size) throw new Error("Invalid manifest");
  const byShard = new Map<string, RegistryRow[]>();
  for (const capture of input.records) {
    const row = project(capture, index);
    const key = shard(row.nct);
    if (!expected.delete(row.nct) || (pilot ? !row.phases?.includes("PHASE3") || !row.hasResults : key !== input.scope))
      throw new Error(`Unexpected study ${row.nct}`);
    if (pilot && row.supplements) continue;
    if (!byShard.has(key)) byShard.set(key, []);
    byShard.get(key)!.push(row);
  }
  if (expected.size) throw new Error(`Missing ${expected.size} studies`);
  const withdrawn = new Set(input.withdrawn);
  for (const [key, rows] of byShard) {
    rows.sort((a, b) => a.nct.localeCompare(b.nct));
    const included = new Set(rows.map(r => r.nct));
    if (existsSync(file(key))) for (const old of readRows(file(key))) {
      if (!included.has(old.nct) && !withdrawn.has(old.nct))
        throw new Error(`Registry scope lost ${old.nct}, review before replacing shard ${key}`);
    }
  }
  return byShard;
}

if (require.main === module) {
  const input: Input = JSON.parse(gunzipSync(readFileSync("scripts/registry-input.json.gz")).toString());
  const index = catalogue();
  const byShard = assemble(input, index);
  mkdirSync("registry-output", { recursive: true });
  for (const [key, rows] of byShard)
    writeFileSync(file(key).replace(dir, "registry-output"), rows.map(r => JSON.stringify(r) + "\n").join(""));
  const rows = [...byShard.values()].flat();
  console.log({ registered: index.owners.size, phase3Owned: input.phaseIds?.filter(id => index.owners.has(id)).length, selected: input.ids.length, written: rows.length,
    supplements: rows.filter(r => r.supplements).length, outcomes: rows.filter(r => r.outcomes).length });
}
