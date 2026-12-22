/** npx tsx scripts/migrate-paper-results-v3.ts [--report file] [--out file]
 * No writes by default. The CLI and the corpus test run the same proof on serialized documents.
 */
import { writeFileSync } from "node:fs";
import { z } from "zod";
import { PaperResultSchema, resultNumbers, type PaperResult } from "../src/lib/paper-result";
import { resultNumbersV2, type PaperResultV2 } from "../src/lib/paper-result-v2";
import { canonicalJson, migratePaper, misplaced, uncovered, type PaperContext } from "../src/lib/paper-result-v2-migrate";
import { PaperResultsV3Schema, type PaperResultsV3 } from "../src/lib/paper-result-v3";
import { migratePaperV3, publicationFromV3 } from "../src/lib/paper-result-v3-migrate";
import { applyRefutationRules } from "../src/lib/v3-refutation-rules";
import { reviewedInventories } from "../src/lib/paper-results-v3";
import { compileDepth } from "../src/lib/reasoning/cohort-depth";
import { paperContexts, readAllResults, readReviews } from "./migrate-paper-results-v2";

/** The reviewed inventories the reasoner's reader uses, without the site row's own fields. */
function loadPilotPublications() {
  return [...reviewedInventories().values()];
}

/** Compare every normalized field against a fresh v2 conversion. Only the temporary proof
 * projection uses v2 group keys for subgroup labels. Values and number placement are also
 * checked against v1, independently of equality with v2. */
export function verifyResults(original: PaperResult[], d: PaperResultsV3, context: PaperContext = {}) {
  if (original.length !== d.results.length) throw Error("Result count changed");
  // Project away derived facts and replay them after checking every source value.
  // The stripped document must still equal v2, so tagging a stored value cannot hide its loss.
  const source = structuredClone(d);
  for (const g of Object.values(source.groups)) if (g.linkedFrom) {
    delete g.arm;
    delete g.drugIds;
    delete g.linkedFrom;
  }
  for (const r of source.results) {
    if (r.derived?.roleFrom) delete r.analysisRole;
    if (r.derived?.parentFrom && r.reportedSubgroup) delete r.reportedSubgroup.parent;
    delete r.derived;
  }
  const enriched = d;
  d = source;
  const expected = migratePaper(original, context);
  const byLabel = new Map(Object.entries(expected.groups).map(([k, g]) => [g.label, k]));
  function bind(label: string) {
    const id = byLabel.get(label);
    if (!id) throw Error("Unrecognized source label " + label);
    return id;
  }
  for (const [k, g] of Object.entries(d.groups)) {
    if (expected.groups[k] && g.label !== expected.groups[k].label) throw Error("Changed group " + k);
  }
  const registries = { groups: { ...expected.groups, ...d.groups }, endpoints: d.endpoints, biomarkers: d.biomarkers, populations: d.populations };
  const counts = { droppedRecords: original.length - d.results.length, uncoveredValues: 0, misplacedNumbers: 0, changedRows: 0,
    armLinks: 0, sameAsLinks: 0, drugLinks: 0, reviewQuestions: 0 };
  // Registry preservation: every arm, same-as and drug link survives under its key, and every review question.
  for (const [k, g] of Object.entries(expected.groups)) {
    if (!g.arm && !g.sameAs && !g.drugIds) continue;
    const kept = d.groups[k];
    if (!kept || canonicalJson(kept.arm) !== canonicalJson(g.arm) || kept.sameAs !== g.sameAs ||
        canonicalJson(kept.drugIds) !== canonicalJson(g.drugIds)) throw Error("Lost registry link " + k);
    if (g.arm) counts.armLinks++;
    if (g.sameAs) counts.sameAsLinks++;
    if (g.drugIds) counts.drugLinks++;
  }
  if (canonicalJson(d.review ?? []) !== canonicalJson(expected.review ?? [])) throw Error("Changed review questions");
  counts.reviewQuestions = expected.review?.length ?? 0;
  for (const [i, r] of d.results.entries()) {
    const { analysisRole, reportedSubgroup, reportedLevels, ...body } = r;
    for (const k of ["analysis", "strata", "jointSource", "family", "levels", "appliesTo"] as const) delete body[k];
    const { definition, parent, ...details } = reportedSubgroup ?? {};
    const containedIn = parent?.kind === "cohort" ? parent.id : parent?.kind === "population"
      ? d.populations[parent.id].label : parent?.label;
    const row: PaperResultV2 = { ...body, analysis: analysisRole,
      subgroup: definition && reportedSubgroup ? { ...details, basis: reportedSubgroup.basis, group: bind(definition),
        containedIn: containedIn && bind(containedIn) } : undefined };
    if ("interaction" in row && row.interaction) row.interaction = { ...row.interaction, strata: reportedLevels?.map(bind) };
    const before = original[i];
    if (expected.results[i].id !== row.id) throw Error("Changed id or order " + row.id);
    const missing = uncovered(before, row, registries);
    counts.uncoveredValues += missing.length;
    if (missing.length) throw Error(row.id + " missing " + JSON.stringify(missing));
    const moved = misplaced(before, row, registries);
    counts.misplacedNumbers += moved.length;
    if (moved.length) throw Error(row.id + " misplaced " + JSON.stringify(moved));
    if (resultNumbers(before).sort().join() !== resultNumbersV2(row).sort().join()) throw Error(row.id + " changed numbers");
    if (canonicalJson(row) !== canonicalJson(expected.results[i])) {
      counts.changedRows++;
      throw Error(row.id + " changed normalized fields");
    }
  }
  applyRefutationRules(source);
  if (canonicalJson(source) !== canonicalJson(enriched)) throw Error("Changed derived facts");
  return counts;
}

export async function migrateCorpus(emit?: (doc: PaperResultsV3) => void) {
  const raw = await readAllResults();
  const reviews = readReviews();
  const contexts = await paperContexts(reviews);
  const { argumentGraph } = await import("../src/data/reasoning");
  const graph = argumentGraph();
  const cohorts = new Set(graph.cohorts.keys());
  const pilotPublications = loadPilotPublications();
  const pilots = new Map(pilotPublications.map(p => [p.pmid, p]));
  const recovered = [];
  const report = {
    papers: 0, results: 0, reviews: 0, pilots: 0, inventoryRows: 0, verifiedRows: 0, baselines: 0, analyses: 0,
    families: 0, subgroups: 0, linkedBiomarkerRows: 0, parentCohorts: 0, parentPopulations: 0, unresolvedParents: 0,
    joint: 0, interactions: 0, claims: 0, targets: 0, changedRows: 0, droppedRecords: 0, uncoveredValues: 0, misplacedNumbers: 0,
    armLinks: 0, sameAsLinks: 0, drugLinks: 0, reviewQuestions: 0,
  };
  for (const [pmid, input] of Object.entries(raw)) {
    try {
      const results = z.array(PaperResultSchema).parse(input);
      const pilot = pilots.get(pmid);
      const document = migratePaperV3(pmid, results, contexts[pmid], pilot, cohorts);
      const d = PaperResultsV3Schema.parse(JSON.parse(JSON.stringify(document)));
      const audit = verifyResults(results, d, contexts[pmid]);
      report.droppedRecords += audit.droppedRecords;
      report.changedRows += audit.changedRows;
      report.uncoveredValues += audit.uncoveredValues;
      report.misplacedNumbers += audit.misplacedNumbers;
      report.armLinks += audit.armLinks;
      report.sameAsLinks += audit.sameAsLinks;
      report.drugLinks += audit.drugLinks;
      report.reviewQuestions += audit.reviewQuestions;
      if (canonicalJson(d.decisions) !== canonicalJson(reviews[pmid])) throw Error("Review changed");
      if (d.decisions) report.reviews++;
      const restored = publicationFromV3(d);
      if (canonicalJson(restored) !== canonicalJson(pilot)) throw Error("Inventory changed");
      if (restored) {
        recovered.push(restored);
        report.pilots++;
        report.inventoryRows += restored.rows.length;
        report.verifiedRows += restored.rows.filter(r => r.status === "verified").length;
      }
      report.papers++;
      report.results += d.results.length;
      report.analyses += Object.keys(d.analyses).length;
      report.families += Object.keys(d.subgroupFamilies).length;
      report.baselines += Object.keys(d.baselines).length;
      const byLevel = new Map(Object.values(d.subgroupFamilies).flatMap(f => f.levels.map(l => [l.key, f] as const)));
      for (const r of d.results) {
        if (r.reportedSubgroup) {
          report.subgroups++;
          if (r.strata?.some(k => byLevel.get(k)?.biomarker)) report.linkedBiomarkerRows++;
          const parent = r.reportedSubgroup.parent;
          if (parent) {
            if (parent.kind === "cohort") report.parentCohorts++;
            else if (parent.kind === "unresolved") report.unresolvedParents++;
            else report.parentPopulations++;
          }
        }
        if (r.jointSource) report.joint++;
        if (r.statistic === "interaction") report.interactions++;
        if (r.statistic === "effect-modification") report.claims++;
        report.targets += r.appliesTo?.length ?? 0;
      }
      emit?.(d);
    } catch (error) {
      throw Error(pmid + ": " + (error as Error).message);
    }
  }
  if (report.reviews !== Object.keys(reviews).length) throw Error("Orphaned review");
  if (report.pilots !== pilotPublications.length) throw Error("Missing pilot publication");
  compileDepth(graph, recovered);
  return report;
}

async function main() {
  const arg = (name: string) => {
    const i = process.argv.indexOf(name);
    if (i < 0) return;
    const path = process.argv[i + 1];
    if (!path || path.startsWith("--")) throw Error("Expected file after " + name);
    return path;
  };
  const out = arg("--out"), summary = arg("--report");
  const docs: Record<string, PaperResultsV3> = {};
  const report = await migrateCorpus(out ? d => { docs[d.pmid] = d; } : undefined);
  if (out) writeFileSync(out, JSON.stringify(docs) + "\n");
  if (summary) writeFileSync(summary, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report));
}

if (process.argv[1]?.endsWith("migrate-paper-results-v3.ts")) main().catch(error => { console.error(error); process.exitCode = 1; });
