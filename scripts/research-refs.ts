// Run on the corpus runner with public catalogue IDs only. No private research input leaves the editor.
import { graph } from "../src/lib/graph";
import { ResearchRefSchema } from "../src/lib/reasoning/research-schema";

const ids = process.argv.slice(2);
if (!ids.length) throw Error("Pass one or more catalogue IDs");
const catalogue = graph();
const refs = Array.from(new Set(ids), key => {
  const { id, kind, name } = catalogue.must(key);
  return ResearchRefSchema.parse({ id, kind, name });
});
console.log(JSON.stringify(refs, null, 2));
