/** Print the corpus paper records as tab-separated id, pmid, doi, year, name, for looking up what exists. */
import { graph } from "../../src/lib/graph";
for (const p of graph().kind("paper")) {
  const pmid = p.pmid ?? p.pubmedIndex?.pmid ?? "";
  console.log([p.id, pmid, (p.doi ?? "").toLowerCase(), p.year, p.name.replace(/\s+/g, " ").slice(0, 120), (p.trials ?? []).join(",")].join("\t"));
}
