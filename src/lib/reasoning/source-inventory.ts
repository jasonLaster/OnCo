/** One publication per PMID (or DOI / corpus id when absent), one vote per decision trial.
 * Read evidence is a lower bound. A PMCID, publication type or link alone proves no read.
 * A full-text span proves extraction from a section, never review of the entire article.
 */
export const samplingGroups = ["Thoracic", "GI", "GU", "Haematology", "Gynaecology", "CNS", "Rare", "Breast"] as const;
export type Specialty = typeof samplingGroups[number];
type Owner = Specialty | "Unassigned";

const groups: Record<string, Specialty> = {
  lung: "Thoracic", thoracic: "Thoracic", gastrointestinal: "GI", genitourinary: "GU",
  haematologic: "Haematology", gynaecologic: "Gynaecology", "central nervous system": "CNS",
  breast: "Breast", endocrine: "Rare", sarcoma: "Rare", skin: "Rare", "head and neck": "Rare",
};
const exceptions = new Map<string, Specialty>([
  ["gist", "Rare"], ["medulloblastoma", "CNS"], ["dipg-dmg", "CNS"], ["atrt", "CNS"],
  ["ependymoma", "CNS"], ["craniopharyngioma", "CNS"], ["paediatric-low-grade-glioma", "CNS"],
  ["paediatric-high-grade-glioma", "CNS"], ["pleuropulmonary-blastoma", "Thoracic"],
  ["paediatric-germ-cell-tumours", "GU"], ["aml-paediatric", "Haematology"], ["cancer-of-unknown-primary", "Rare"],
]);

type Cancer = { id: string; group: string; parent?: string };
export function cancerSpecialties(cancers: readonly Cancer[]) {
  const records = new Map(cancers.map(c => [c.id, c]));
  function resolve(start: Cancer): Owner {
    const seen = new Set<string>();
    let c: Cancer | undefined = start;
    while (c && !seen.has(c.id)) {
      seen.add(c.id);
      const group = exceptions.get(c.id) ?? groups[c.group];
      if (group) return group;
      c = c.parent ? records.get(c.parent) : undefined;
    }
    return start.group === "paediatric" ? "Rare" : "Unassigned";
  }
  return new Map(cancers.map(c => [c.id, resolve(c)]));
}

export const criteria = ["age", "ecog", "kps", "cns", "renal", "cardiac"] as const;
type Criterion = typeof criteria[number];
export type InventoryEnvelope = {
  ageMin?: number; ageMax?: number; ecogMax?: number; kpsMin?: number; cns?: string;
  leptomeningeal?: string; renalMinCrCl?: number; lvefMin?: number;
  sources: readonly { text: string; checkedOn: string; url: string; supports?: readonly string[] }[];
};
const fields = {
  age: ["ageMin", "ageMax"], ecog: ["ecogMax"], kps: ["kpsMin"],
  cns: ["cns", "leptomeningeal"], renal: ["renalMinCrCl"], cardiac: ["lvefMin"],
} as const;

/** Standalone protocol rows name the fields each quote supports. Direct cohort
 * quotes have no supports list. Never substitute enrolled percentages for bounds. */
export function supportedCriteria(e: InventoryEnvelope): Criterion[] {
  return criteria.filter(key => fields[key].some(field => {
    const value = e[field];
    return value !== undefined && e.sources.some(s =>
      s.checkedOn && s.url && s.text.trim() && (!s.supports || s.supports.includes(field)) &&
      (typeof value !== "number" || s.text.match(/\d+(?:\.\d+)?/g)?.includes(String(value))));
  }));
}

type Trial = { id: string; cancers: readonly string[]; decisionPhase3?: boolean; envelopes?: readonly InventoryEnvelope[] };
type Paper = {
  id: string; name: string; pmid?: string; doi?: string; trials: readonly string[]; cancers: readonly string[];
  paperType: string; abstractRead?: boolean; fullTextRead?: boolean; pmcid?: string;
};
type Result = { id?: string; source: { section: "abstract" | "full-text"; text: string } };
export type InventoryInput = {
  cancers: readonly Cancer[];
  trials: readonly Trial[];
  papers: readonly Paper[];
  paperResults: Record<string, readonly Result[]>;
  resultTrials?: ReadonlyMap<string, readonly string[]>;
  bindings: readonly { result: string }[];
  claims: readonly { evidence: readonly { result?: string }[] }[];
};

function empty(specialty: Owner) {
  return {
    specialty, papersIdentified: 0, abstractsRead: 0, documentedFullReads: 0,
    papersWithFullTextExtraction: 0, fullTextResults: 0, resultsExtracted: 0,
    resultsIdentified: 0, resultsBound: 0, resultsCited: 0, unreadTrialPapers: 0,
    decisionTrials: 0, trialsWithEnvelope: 0,
    criteria: { age: 0, ecog: 0, kps: 0, cns: 0, renal: 0, cardiac: 0 },
  };
}
export type InventoryRow = ReturnType<typeof empty>;
export type UnreadPaper = {
  specialty: Owner; id: string; pmid?: string; doi?: string; pmcid?: string; name: string;
  trials: string[]; abstractRead: boolean;
};

const doiKey = (doi?: string) => doi?.trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, "").replace(/[.,;]$/, "");
const trialTypes = new Set(["rct", "nonrandomized-trial", "meta-analysis"]);

export function sourceInventory(input: InventoryInput) {
  const rows = samplingGroups.map(empty);
  const unassigned = empty("Unassigned");
  const byOwner = new Map([...rows, unassigned].map(row => [row.specialty, row]));
  const specialties = cancerSpecialties(input.cancers);
  const firstOwner = (ids: readonly string[]) => ids.map(id => specialties.get(id))
    .find((s): s is Specialty => s !== undefined && s !== "Unassigned");
  const trialOwner = new Map<string, Specialty>();
  const protocols = new Map<string, Set<Criterion>>();
  for (const trial of input.trials) {
    const group = firstOwner(trial.cancers);
    if (group) trialOwner.set(trial.id, group);
    if (!trial.decisionPhase3) continue;
    const stated = protocols.get(trial.id) ?? new Set<Criterion>();
    for (const e of trial.envelopes ?? []) for (const k of supportedCriteria(e)) stated.add(k);
    protocols.set(trial.id, stated);
  }
  for (const [id, stated] of protocols) {
    const row = byOwner.get(trialOwner.get(id) ?? "Unassigned")!;
    row.decisionTrials++;
    if (stated.size) row.trialsWithEnvelope++;
    for (const key of stated) row.criteria[key]++;
  }

  const bound = new Set(input.bindings.map(b => b.result));
  const cited = new Set(input.claims.flatMap(c => c.evidence.map(e => e.result)));
  const doiPmids = new Map<string, string>();
  for (const p of input.papers) {
    const doi = doiKey(p.doi);
    if (doi && p.pmid) doiPmids.set(doi, p.pmid);
  }
  const papers = new Map<string, Paper[]>();
  for (const p of input.papers) {
    const doi = doiKey(p.doi);
    const key = p.pmid || (doi ? doiPmids.get(doi) ?? "doi:" + doi : "id:" + p.id);
    const records = papers.get(key) ?? [];
    records.push(p);
    papers.set(key, records);
  }
  // Extraction batches can precede a corresponding graph record.
  for (const pmid of Object.keys(input.paperResults)) if (!papers.has(pmid)) papers.set(pmid, []);

  const unreadQueue: UnreadPaper[] = [];
  const seenResults = new Set<string>();
  for (const key of [...papers.keys()].sort()) {
    const records = papers.get(key)!.sort((a, b) => a.id.localeCompare(b.id));
    const results = input.paperResults[key] ?? [];
    // Trial ownership precedes the paper's own cancer list. Break pooled ties
    // by stable trial id, independent of batch or slice order.
    const trials = [...new Set([...records.flatMap(p => p.trials),
      ...results.flatMap(r => r.id ? input.resultTrials?.get(r.id) ?? [] : [])])].sort();
    const specialty = trials.map(id => trialOwner.get(id)).find(Boolean)
      ?? firstOwner(records.flatMap(p => p.cancers)) ?? "Unassigned";
    const row = byOwner.get(specialty)!;
    row.papersIdentified++;
    const abstractRead = records.some(p => p.abstractRead) || results.some(r => r.source.section === "abstract" && r.source.text.trim());
    const fullRead = records.some(p => p.fullTextRead);
    const extracted = results.some(r => r.source.section === "full-text" && r.source.text.trim());
    if (abstractRead) row.abstractsRead++;
    if (fullRead) row.documentedFullReads++;
    if (extracted) row.papersWithFullTextExtraction++;
    for (const r of results) {
      if (r.id && seenResults.has(r.id)) continue;
      row.resultsExtracted++;
      if (r.source.section === "full-text" && r.source.text.trim()) row.fullTextResults++;
      if (!r.id) continue;
      seenResults.add(r.id);
      row.resultsIdentified++;
      if (!bound.has(r.id)) continue;
      row.resultsBound++;
      if (cited.has(r.id)) row.resultsCited++;
    }
    // Full-text backlog includes abstract-only trial reports. Lack of a PMCID
    // is not evidence of a failed access attempt.
    if (!extracted && !fullRead && records.some(p => trialTypes.has(p.paperType))) {
      row.unreadTrialPapers++;
      const { id, name } = records[0];
      unreadQueue.push({ specialty, id, name, trials, abstractRead, pmid: records.find(p => p.pmid)?.pmid,
        doi: records.find(p => p.doi)?.doi, pmcid: records.find(p => p.pmcid)?.pmcid });
    }
  }
  return { rows, unassigned, unreadQueue };
}
