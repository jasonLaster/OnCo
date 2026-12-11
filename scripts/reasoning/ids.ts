/** Print the kind of each corpus id given, or "missing": a quick check before an argument names one. */
import { graph } from "../../src/lib/graph";
const g = graph();
for (const id of process.argv.slice(2)) console.log(id, g.get(id)?.kind ?? "missing");
