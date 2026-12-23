/** node_modules/.bin/tsx scripts/trial-specs/extract.ts --work DIR [--effort high]
 * One Mistral Batch API request per prepared trial (half price): the first run submits, later runs collect into
 * DIR/out/<trialId>.json and DIR/read/<trialId>.json (tokens, cost). A trial that failed is submitted again. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { replyObject } from "../v3-backfill/gateway";
import { batch } from "../v3-backfill/read";
import type { Input } from "./inputs";
import { codeCopy } from "./limits";
import { arg } from "./shared";

export const sourcesOf = (i: Input) =>
  (i.registry ? `<registry nct="${i.registry.nct}">\n${i.registry.text}\n</registry>\n` : "") +
  (i.paper ? `<paper kind="${i.paper.kind}" pmid="${i.paper.pmid}">\n${i.paper.text}\n</paper>\n` : "");

/** Where code copies the eligibility lists, the reader is not asked to repeat them. */
const copiedNote = (i: Input) => i.registry && codeCopy(i.registry.text).items.some(x => x.field === "criterion")
  ? '\nFor this trial give NO "criterion" items: code has copied the eligibility lists already.\n' : "";

async function main() {
  const work = resolve(arg("work")), model = arg("model", "mistral-5-flash"), effort = arg("effort", "high");
  const brief = readFileSync("scripts/trial-specs/BRIEF.md", "utf8");
  for (const dir of ["out", "read"]) mkdirSync(join(work, dir), { recursive: true });
  const inputOf = (id: string) => JSON.parse(readFileSync(join(work, "in", id + ".json"), "utf8")) as Input;
  // The batch helper names each request by its input file without the ".json".
  const todo = readdirSync(join(work, "in")).filter(f => !existsSync(join(work, "out", f)) && (inputOf(f.slice(0, -5)).registry || inputOf(f.slice(0, -5)).paper));
  const requestOf = (file: string, id = file.slice(0, -5)) => ({ max_tokens: 32_000, response_format: { type: "json_object" }, messages: [
    { role: "system", content: "You extract a trial's protocol and reply with a single JSON object." },
    { role: "user", content: `${brief}${copiedNote(inputOf(id))}\n## Trial: ${inputOf(id).name}\n${sourcesOf(inputOf(id))}\nReply with the JSON object now.` }] });
  const keep = (id: string, content: string, meta: object) => {
    writeFileSync(join(work, "read", id + ".json"), JSON.stringify({ model, effort, ...meta }, null, 1));
    writeFileSync(join(work, "read", id + ".raw"), content);
    const out = replyObject(content);
    if (!Array.isArray(out.items)) throw Error("no items");
    writeFileSync(join(work, "out", id + ".json"), JSON.stringify(out, null, 1));
    console.log(id, out.items.length, "items");
  };
  const failed = (id: string, e: unknown) => console.log(id, "failed, left for a rerun:", String((e as Error).message ?? e).slice(0, 200));
  return batch(work, model, effort, todo, requestOf, keep, failed);
}
if (process.argv[1]?.endsWith("extract.ts")) main();
