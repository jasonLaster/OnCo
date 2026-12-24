import type { Drug, Entity, Target, Trial } from "@/lib/schema";
import { PHASE_ORDER, routeFor } from "@/lib/kinds";
import { graph } from "@/lib/graph";
import { hotspotsFor } from "@/data/hotspots";
import { questionsFor } from "@/data/open-questions";
import { assaysForTarget } from "@/data/assays";
import { modelsFor } from "@/data/preclinical-models";
import { resistance, type Mechanism } from "@/data/resistance";
import { targetXrefs, type GeneXref } from "@/data/target-xrefs";
import { GENE_ID_URL } from "@/lib/gene-ids";

/** External resource links derived from a gene's identifiers. */
export function xrefLinks(g: GeneXref): Array<{ label: string; url: string; tip: string; id: string }> {
  const out: Array<{ label: string; url: string; tip: string; id: string }> = [];
  out.push({ label: "HGNC", id: g.hgnc, url: GENE_ID_URL.hgnc(g.hgnc), tip: "HUGO Gene Nomenclature Committee: the authoritative gene symbol and name." });
  if (g.ensembl) out.push({ label: "Ensembl", id: g.ensembl, url: GENE_ID_URL.ensembl(g.ensembl), tip: "Gene model, transcripts and variation." });
  if (g.uniprot) out.push({ label: "UniProt", id: g.uniprot, url: GENE_ID_URL.uniprot(g.uniprot), tip: "Protein sequence, domains, isoforms and function." });
  if (g.uniprot) out.push({ label: "AlphaFold DB", id: g.uniprot, url: `https://alphafold.ebi.ac.uk/entry/${g.uniprot}`, tip: "Predicted protein structure." });
  if (g.chembl) out.push({ label: "ChEMBL", id: g.chembl, url: `https://www.ebi.ac.uk/chembl/explore/target/${g.chembl}`, tip: "Bioactivity data: every compound measured against this target." });
  if (g.ensembl) out.push({ label: "Open Targets", id: g.ensembl, url: `https://platform.opentargets.org/target/${g.ensembl}`, tip: "Target-disease evidence, tractability and safety." });
  if (g.entrez) out.push({ label: "CIViC", id: g.entrez, url: `https://civicdb.org/genes/${g.entrez}/summary`, tip: "Clinical interpretations of variants in cancer (open, curated)." });
  out.push({ label: "OncoKB", id: g.symbol, url: `https://www.oncokb.org/gene/${g.symbol}`, tip: "Levels of evidence for alterations and drugs (MSK)." });
  out.push({ label: "COSMIC", id: g.cosmic ?? g.symbol, url: `https://cancer.sanger.ac.uk/cosmic/gene/analysis?ln=${g.cosmic ?? g.symbol}`, tip: "Catalogue of somatic mutations in cancer." });
  out.push({ label: "cBioPortal", id: g.symbol, url: `https://www.cbioportal.org/results/mutations?cancer_study_list=msk_impact_2017&gene_list=${g.symbol}`, tip: "Mutations and copy number across clinical sequencing cohorts (opens MSK-IMPACT)." });
  out.push({ label: "DepMap", id: g.symbol, url: `https://depmap.org/portal/gene/${g.symbol}?tab=overview`, tip: "CRISPR dependency and expression across cancer cell lines." });
  if (g.ensembl) out.push({ label: "Human Protein Atlas", id: g.ensembl, url: `https://www.proteinatlas.org/${g.ensembl}-${g.symbol}`, tip: "Protein expression in normal tissue, cancer and single cells." });
  if (g.entrez) out.push({ label: "NCBI Gene", id: g.entrez, url: GENE_ID_URL.entrez(g.entrez), tip: "Gene summary, RefSeq and literature." });
  if (g.omim) out.push({ label: "OMIM", id: g.omim, url: `https://www.omim.org/entry/${g.omim}`, tip: "Mendelian phenotypes linked to the gene." });
  return out;
}

/** Plain JSON view of a target's cross-references, for merging into the entity export. */
export function xrefJson(targetId: string): Array<Record<string, string>> {
  const x = targetXrefs[targetId];
  if (!x) return [];
  return x.genes.map((g) => Object.fromEntries(xrefLinks(g).map((l) => [l.label.toLowerCase().replace(/\s+/g, "-"), l.url])));
}

/** Everything the graph and the side files know about a target, computed once for the JSON export and tables. */
export function dossierData(t: Target) {
  const g = graph();
  const inc = g.incoming(t.id);
  const drugs = (inc.get("drug") ?? []) as Drug[];
  const drugIds = new Set(drugs.map((d) => d.id));
  const trials = new Map<string, Trial>();
  for (const x of inc.get("trial") ?? []) trials.set(x.id, x as Trial);
  for (const d of drugs) for (const x of g.incoming(d.id).get("trial") ?? []) if ((x as Trial).targets.includes(t.id) || (x as Trial).drugs.some((id) => drugIds.has(id))) trials.set(x.id, x as Trial);
  const papers = new Map<string, Entity>();
  for (const x of inc.get("paper") ?? []) papers.set(x.id, x);
  const companies = new Map<string, Entity>();
  for (const x of inc.get("company") ?? []) companies.set(x.id, x);
  for (const d of drugs) for (const c of d.companies) { const e = g.get(c); if (e) companies.set(e.id, e); }
  const pathways = g.kind("pathway").filter((p) => p.nodes.some((n) => n.targetId === t.id));
  const ideas = inc.get("idea") ?? [];
  const technologies = inc.get("technology") ?? [];
  const cancers = new Map<string, Entity>();
  for (const c of t.cancers) { const e = g.get(c); if (e) cancers.set(e.id, e); }
  for (const p of t.prevalence) { const e = g.get(p.cancerId); if (e) cancers.set(e.id, e); }
  for (const x of inc.get("cancer") ?? []) cancers.set(x.id, x);
  const mechanisms: Array<{ classId: string; drugClass: string; m: Mechanism }> = [];
  for (const r of resistance) {
    const classTargets = new Set(r.exemplars.flatMap((id) => (g.get(id) as Drug | undefined)?.targets ?? []));
    for (const m of r.mechanisms) {
      const hits = m.refs.includes(t.id) || m.countermeasures.some((c) => c.refs.includes(t.id) || c.refs.some((id) => drugIds.has(id))) || (classTargets.has(t.id) && m.category !== "other");
      if (hits) mechanisms.push({ classId: r.id, drugClass: r.drugClass, m });
    }
  }
  const trialList = [...trials.values()].sort((a, b) => PHASE_ORDER.indexOf(a.phase) - PHASE_ORDER.indexOf(b.phase) || (b.yearReported ?? 0) - (a.yearReported ?? 0) || a.name.localeCompare(b.name));
  return {
    drugs, trials: trialList, papers: [...papers.values()].sort((a, b) => ((b as { year?: number }).year ?? 0) - ((a as { year?: number }).year ?? 0)),
    companies: [...companies.values()].sort((a, b) => a.name.localeCompare(b.name)), pathways, ideas, technologies, cancers: [...cancers.values()].sort((a, b) => a.name.localeCompare(b.name)),
    mechanisms, hotspots: hotspotsFor(t.id), questions: questionsFor(t.id), assays: assaysForTarget(t.id), models: modelsFor(t.id),
  };
}

/** The dossier as one machine-readable record, written to /api/v1/dossiers/<id>.json by scripts/build-api.ts. */
export function dossierJson(t: Target) {
  const d = dossierData(t);
  return {
    id: t.id, name: t.name, symbol: t.symbol, route: routeFor(t), asOf: t.asOf,
    xrefs: xrefJson(t.id),
    products: d.drugs.map((x) => ({ id: x.id, name: x.name, status: x.status, modality: x.modality, route: routeFor(x) })),
    trials: d.trials.map((x) => ({ id: x.id, name: x.name, nct: x.nct, phase: x.phase, status: x.status })),
    pathways: d.pathways.map((p) => p.id), companies: d.companies.map((c) => c.id), keyPapers: d.papers.map((p) => p.id),
    hotspots: d.hotspots?.hotspots.map((h) => ({ label: h.label, position: h.position, kind: h.kind, frequency: h.frequency, drugs: h.drugs })) ?? [],
    openQuestions: d.questions.map((q) => ({ id: q.id, question: q.question, stage: q.stage, actor: q.actor, source: q.source })),
    assays: d.assays.map((a) => ({ id: a.id, name: a.name, cutoff: a.cutoff })),
    resistance: d.mechanisms.map((m) => ({ class: m.classId, mechanism: m.m.name, category: m.m.category })),
    licence: "CC BY-NC 4.0, attribution to OnCo (https://onco.cc); commercial use needs a licence",
  };
}
