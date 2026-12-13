/** Trace one public change through the argument graph and print each affected card's current v2 root. */
import { argumentGraph } from "../../src/data/reasoning";
import { DECISION_TOOLS } from "../../src/lib/decision-tools";
import { impactOfClaimChange, impactOfRegulatoryChange, impactOfResultChange, traceRegulatoryWithdrawal } from "../../src/lib/reasoning/impact";

const usage = "Usage: npx tsx scripts/reasoning/impact.ts (--pmid <pmid> | --result <resultId> | --regulatory <recordId> [--withdrawn] | --claim <claimId>) [--json]";

function impact(args: string[]) {
  const [flag, id, ...extra] = args.filter(arg => arg !== "--json");
  const withdrawal = flag === "--regulatory" && extra.length === 1 && extra[0] === "--withdrawn";
  if (!id || id.startsWith("-") || (extra.length && !withdrawal) || args.filter(a => a === "--json").length > 1)
    throw new Error(usage);
  const g = argumentGraph();
  switch (flag) {
    case "--pmid":
      if (!/^\d+$/.test(id) || g.results.has(id)) throw new Error(`Invalid or ambiguous PMID: ${id}`);
      return impactOfResultChange(g, DECISION_TOOLS, id);
    case "--result":
      if (!g.results.has(id)) throw new Error(`Unknown result: ${id}`);
      return impactOfResultChange(g, DECISION_TOOLS, id);
    case "--regulatory": return withdrawal ? traceRegulatoryWithdrawal(id, g, DECISION_TOOLS)
      : impactOfRegulatoryChange(g, DECISION_TOOLS, id);
    case "--claim": return impactOfClaimChange(g, DECISION_TOOLS, id);
    default: throw new Error(usage);
  }
}

try {
  const args = process.argv.slice(2);
  const report = impact(args);
  if (args.includes("--json")) console.log(JSON.stringify(report, null, 2));
  else {
    const { contentRoots, ...groups } = report;
    for (const [key, ids] of Object.entries(groups)) console.log(`${key} (${ids.length})  ${ids.join(", ")}`);
    console.log("contentRoots");
    for (const id of report.cardIds) console.log(`  ${id}  ${contentRoots[id]}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
