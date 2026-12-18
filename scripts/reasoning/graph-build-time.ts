/**
 * How long the reasoning graph takes to build from cold, in one process, and how long converting every paper's results
 * to version 2 takes (src/data/paper-results-v2.ts). Run it a few times at two commits and compare.
 *
 *   npx tsx scripts/reasoning/graph-build-time.ts
 *
 * Prints one JSON line: `load` (importing src/data/reasoning), `graph` (the first `argumentGraph()`), `citableAgain`
 * (a second `citableResults()`), `conversion` (every paper to version 2, after the graph; absent at a commit without
 * the version 2 layer), the number of citable results and claims, and the process's resident memory in MB.
 */
async function main() {
  const ms = (t: number) => Math.round(performance.now() - t);
  let t = performance.now();
  const reasoning = await import("@/data/reasoning");
  const load = ms(t);
  t = performance.now();
  const g = reasoning.argumentGraph();
  const graph = ms(t);
  t = performance.now();
  const citable = reasoning.citableResults().size;
  const citableAgain = ms(t);
  let conversion: number | undefined;
  try {
    const v2 = await import("@/data/paper-results-v2");
    const { paperResults } = await import("@/data/paper-results");
    t = performance.now();
    v2.convertPaperResults(paperResults, v2.paperContexts());
    conversion = ms(t);
  } catch { /* a commit before the version 2 layer */ }
  const rssMb = Math.round(process.memoryUsage().rss / 1048576);
  console.log(JSON.stringify({ load, graph, citableAgain, conversion, citable, claims: g.claims.size, rssMb }));
}
main();
