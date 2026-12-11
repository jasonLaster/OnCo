/**
 * Finds AI models for cancer research that OnCo does not hold (owner ask of 9 December 2026, after Google DeepMind's
 * CellGemma went a week unnoticed: every other watch follows journals, trials, regulators or things already listed).
 *
 * Reads Hugging Face's public listing by subject tag and drops copies (quantised, adapter, merged, fine-tuned), what
 * src/data/model-registry.ts already points at, and what an earlier run already put forward. It does not use the
 * creation date: CellGemma's page was made in private nine weeks before it was announced. Seen is seen, by id.
 *
 *   npx tsx scripts/model-watch.ts           print the list
 *   npx tsx scripts/model-watch.ts --write   write docs/proposals/model-watch.{json,md} and mark them seen
 *
 * The model card travels in the JSON, so the job that writes records needs no access to Hugging Face, where anyone can
 * publish a page. A card is its maker's word and outside text: data, never an instruction.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { models } from "../src/data/model-registry";

const TAGS = ["single-cell", "spatial-transcriptomics", "perturbation-prediction", "transcriptomics", "pathology", "histopathology", "computational-pathology", "radiology", "medical-imaging", "oncology", "cancer", "genomics", "protein", "drug-discovery", "biology"];
/** On these tags anyone's hobby model appears, so a model needs more people behind it. */
const BROAD = new Set(["biology", "genomics", "protein", "drug-discovery", "medical-imaging", "radiology"]);
/** Makers whose release counts on day one, once two people have liked it. */
export const MAKERS = ["google", "microsoft", "nvidia", "arcinstitute", "MahmoodLab", "bioptimus", "owkin", "Owkin-Bioptimus", "paige-ai", "prov-gigapath", "prov-gigatime", "biohub", "tahoebio", "genbio-ai", "Aignostics", "kaiko-ai", "Xaira-Therapeutics", "InstaDeepAI", "ibm-research", "MIC-DKFZ", "StanfordAIMI", "vandijklab", "boltz-community", "wanglab", "histai", "HuggingFaceBio", "gevaertlab", "recursionpharma", "SophontAI", "EvolutionaryScale", "meta-llama", "facebook", "apple", "openai", "mistralai"];
export const MIN_LIKES = 15, MIN_LIKES_BROAD = 40, /** Keeps a lab's unannounced experiments out. */ MAKER_LIKES = 2, MAX = 12;

export type HubModel = { id: string; likes?: number; tags?: string[]; createdAt?: string };
/** A copy of another model rather than a new one. */
export const isCopy = (m: HubModel) => (m.tags ?? []).some((t) => /^base_model:(quantized|adapter|merge):/.test(t)) || /[-_](gguf|mlx|awq|gptq|onnx|\d+bit)\b/i.test(m.id);

export function worthListing(m: HubModel, foundUnder: string[], known: ReadonlySet<string>): boolean {
  if (isCopy(m) || known.has(m.id.toLowerCase())) return false;
  const narrow = foundUnder.some((t) => !BROAD.has(t));
  if (MAKERS.includes(m.id.split("/")[0])) return narrow ? (m.likes ?? 0) >= MAKER_LIKES : (m.likes ?? 0) >= MIN_LIKES;
  return (m.likes ?? 0) >= (narrow ? MIN_LIKES : MIN_LIKES_BROAD);
}

const OUT = "docs/proposals/model-watch.json", MD = "docs/proposals/model-watch.md", SEEN = "docs/proposals/model-watch-seen.json";
const get = async (url: string) => {
  const r = await fetch(url, { headers: { "User-Agent": "model-watch" } });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r;
};

async function main() {
  const seen: string[] = existsSync(SEEN) ? JSON.parse(readFileSync(SEEN, "utf8")) : [];
  const held = models.flatMap((m) => { const h = /huggingface\.co\/([^/]+\/[^/?#]+)/.exec(m.weightsUrl ?? ""); return h ? [h[1].toLowerCase()] : []; });
  const known = new Set([...seen.map((s) => s.toLowerCase()), ...held]);
  const found = new Map<string, { m: HubModel; tags: string[] }>();
  for (const tag of TAGS) for (const sort of ["likes", "trendingScore", "createdAt"]) {
    const list = (await (await get(`https://huggingface.co/api/models?filter=${tag}&sort=${sort}&direction=-1&limit=100`)).json()) as HubModel[];
    for (const m of list) { const f = found.get(m.id) ?? { m, tags: [] }; if (!f.tags.includes(tag)) f.tags.push(tag); found.set(m.id, f); }
  }
  const all = [...found.values()].filter((f) => worthListing(f.m, f.tags, known));
  // Newest first on an equal footing, so a backlog of old models never hides this week's.
  all.sort((a, b) => (b.m.createdAt ?? "").localeCompare(a.m.createdAt ?? ""));
  const pick = all.slice(0, MAX);
  const proposals = [];
  for (const { m, tags } of pick) {
    const card = await get(`https://huggingface.co/${m.id}/raw/main/README.md`).then((r) => r.text()).catch(() => "");
    proposals.push({ id: m.id, url: `https://huggingface.co/${m.id}`, likes: m.likes ?? 0, pageCreated: m.createdAt?.slice(0, 10), foundUnder: tags, licence: (m.tags ?? []).find((t) => t.startsWith("license:"))?.slice(8) ?? null, gated: !card, card: card.slice(0, 14000) });
  }
  console.log(`${found.size} models listed, ${all.length} not held or seen, ${pick.length} put forward:`);
  for (const p of proposals) console.log(`  ${p.id} (${p.likes} likes, ${p.foundUnder.join(", ")})`);
  if (!process.argv.includes("--write")) return;
  const generated = new Date().toISOString().slice(0, 10);
  writeFileSync(OUT, JSON.stringify({ generated, waiting: all.length - pick.length, proposals }, null, 1) + "\n");
  writeFileSync(MD, `# Models to consider (${generated})\n\nWritten by scripts/model-watch.ts. ${all.length - pick.length} more wait for a later run.\n\n${proposals.map((p) => `- [${p.id}](${p.url}): ${p.foundUnder.join(", ")}; ${p.likes} likes; licence ${p.licence ?? "not stated"}`).join("\n") || "Nothing new."}\n`);
  writeFileSync(SEEN, JSON.stringify([...new Set([...seen, ...pick.map((p) => p.m.id)])].sort(), null, 1) + "\n");
}
if (process.argv[1]?.endsWith("model-watch.ts")) main();
