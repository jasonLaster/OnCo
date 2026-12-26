// Keep main local while deferring graph imports until after argument validation.
import { assertLocalCorpusScriptAllowed } from "../local-worker-guard";

async function main() {
  const [flag, list, ...extra] = process.argv.slice(2);
  // With ONCO_POOL_OVERLAY set and no arguments, check the PMIDs the overlaid pool bundles add results for.
  const { poolOverlayPaths, loadPoolBundles } = await import("../../src/lib/pool-bundle");
  const overlay = poolOverlayPaths();
  const fromBundles = !flag && overlay.length
    ? [...new Set(loadPoolBundles(overlay).flatMap(b => Object.keys(b.paperResults ?? {})))].sort() : [];
  if (!fromBundles.length && (flag !== "--pmids" || !list || !/^\d+(,\d+)*$/.test(list) || extra.length)) {
    console.error("Usage: npx tsx scripts/reasoning/pool-precheck.ts --pmids <a,b,c>\n"
      + "       ONCO_POOL_OVERLAY=src/data/pool-bundles/pool-<N>.json npx tsx scripts/reasoning/pool-precheck.ts");
    return 2;
  }
  assertLocalCorpusScriptAllowed("tsx scripts/reasoning/pool-precheck.ts");
  const pmids = new Set(fromBundles.length ? fromBundles : list.split(","));
  const { poolFindings, ratioReview, unreadableNotes } = await import("./gate-diagnostics");
  const { argumentGraph, decisionModels } = await import("@/data/reasoning");
  const { assertEditionEvidence } = await import("../../src/lib/reasoning/evidence-gates");
  assertEditionEvidence();
  const g = argumentGraph();
  const { results, matched, strata, numbers, surrogates, stale, superseded, doubts } = poolFindings(g, decisionModels, pmids);
  console.log(`PMIDs ${[...pmids].join(", ")} (${results.size} results)`);
  for (const id of pmids) if (!matched.has(id)) console.log(`No results for PMID ${id}`);

  console.log(`citeClosure (${strata.length})`);
  if (strata.length) {
    console.log("Review population, endpoint and applicability before citing. In null-strata-2026-12.ts, merge into an existing claim entry if present.");
    // additions permits one tuple per claim. Each supporting result is shown even if they differ.
    const groups = new Map<string, typeof strata>();
    for (const row of strata) groups.set(row.claim, [...(groups.get(row.claim) ?? []), row]);
    for (const [claim, rows] of groups) {
      console.log(`  [${JSON.stringify(claim)}, ${JSON.stringify(rows[0].cited)}, [`);
      for (const { stratum, cited } of rows) {
        const r = g.results.get(stratum)?.result;
        const group = r && "subgroup" in r && r.subgroup ? r.subgroup.definition : "<group>";
        console.log(`    stratum(${JSON.stringify(stratum)}, ${JSON.stringify(group)}, { /* review applicability */ }), // supporting result ${cited}`);
      }
      console.log("  ]],");
    }
  }
  console.log(`Unsourced numbers (${numbers.length})`);
  for (const row of numbers) console.log(`  ${row}`);
  console.log(`surrogateClosure (${surrogates.length})`);
  for (const row of surrogates) console.log(" ", JSON.stringify(row));
  console.log(`staleNotes (${stale.length})`);
  for (const row of stale) console.log(" ", JSON.stringify(row));
  console.log(`Superseded support (${superseded.length})`);
  for (const row of superseded) console.log(" ", JSON.stringify(row));
  console.log(`Open randomized doubts (${doubts.length})`);
  for (const key of doubts) console.log(`  ${key}`);
  const { comparable, flagged } = ratioReview(g.results, pmids);
  console.log(`Adjusted or sensitivity ratios — re-read these (${flagged.length} of ${comparable.length} comparable, advisory only)`);
  for (const { pmid, id, estimate, interval, main } of flagged) {
    const references = main.map(r => `${r.id} ${r.estimate}`).join(", ");
    console.log(`  PMID ${pmid} ${id} ${estimate} CI [${interval.lower}, ${interval.upper}] excludes main ${references}`);
  }
  const { ALL_INPUTS } = await import("@/data");
  const papers = ALL_INPUTS.filter(e => e.kind === "paper" && e.pmid && pmids.has(e.pmid));
  const paperIds = new Set(papers.map(p => p.id));
  const trials = ALL_INPUTS.filter(e => e.kind === "trial" && e.keyPapers?.some(id => paperIds.has(id)));
  const claims = [...g.claims.values()].filter(c => c.evidence.some(l => l.result && results.has(l.result)));
  const unread = unreadableNotes([...papers, ...trials, ...claims, ...claims.flatMap(c => g.defeatersOn(c))]);
  console.log(`Open these before handover. If you opened it, say what it shows. If you couldn't, say what you tried. (${unread.length}, advisory only)`);
  for (const { ids, sentence } of unread) console.log(`  ${ids[0]}${ids.length > 1 ? ` and ${ids.length - 1} more` : ""}: ${sentence}`);
  return [strata, numbers, surrogates, stale, superseded, doubts].some(rows => rows.length) ? 1 : 0;
}

main().then(code => { process.exitCode = code; });
