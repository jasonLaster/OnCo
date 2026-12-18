/** Recover authoring inputs at a clean Modal checkout, workflow head or publication. The revision
 * snapshot is weaker evidence than a native receipt. It cannot recover command-line
 * overrides, live HTTP input, untracked changes or the graph as it was in memory. */
import { execFileSync } from "node:child_process";
import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { byId } from "./catalog";
import { digest, pack, root, type BlobData, type Run } from "./model";
import { upload, type Send } from "./store";

export type Revision = { suite: string; commit: string; version: string; files: string[]; key?: string };
export type Source = { file: string; content: string };
type Sources = Map<string, string>;

// Resolve the parent first. No overwrite, and no implicit creation within a checkout
// (including a destination reached through a symlink). Archived code is never run.
export function destination(out: string) {
  const path = resolve(out);
  const parent = realpathSync(dirname(path));
  const dir = join(parent, basename(path));
  const rel = relative(realpathSync(root), dir);
  if (rel !== ".." && !rel.startsWith(".." + sep)) throw Error("Keep exports outside the checkout");
  return dir;
}

export function writeSources(id: string, data: unknown, out: string) {
  const suite = byId.get(id);
  if (!suite || !Array.isArray(data) || !data.length ||
    data.some(row => !row || !suite.files.includes(row.file) || typeof row.content !== "string") ||
    new Set(data.map(r => r.file)).size !== data.length || !data.some(row => row.file === suite.entry)) {
    throw Error("Archive contains unexpected eval source files");
  }
  const dir = destination(out);
  mkdirSync(dir, { mode: 0o700 });
  for (const { file, content } of data) {
    const path = join(dir, file);
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    writeFileSync(path, content, { flag: "wx", mode: 0o600 });
  }
  return data.length;
}

function readGit(names: string[]): Sources {
  const git = (mode: string, input: string[]) => execFileSync("git", ["cat-file", mode], {
    cwd: root, input: input.join("\n") + "\n", stdio: ["pipe", "pipe", "ignore"], maxBuffer: 96000000,
    env: { ...process.env, GIT_NO_LAZY_FETCH: "1", GIT_NO_REPLACE_OBJECTS: "1" },
  });
  const namesToShas = new Map<string, string>();
  if (!names.length) return new Map();
  const rows = git("--batch-check", names).toString().trimEnd().split("\n");
  if (rows.length !== names.length) throw Error("Git returned an incomplete object list");
  rows.forEach((row, i) => {
    const match = row.match(/^([a-f0-9]{40}) blob (\d+)$/);
    if (match && +match[2] <= 2000000) namesToShas.set(names[i], match[1]);
  });
  const unique = [...new Set(namesToShas.values())];
  if (!unique.length) return new Map();
  const data = git("--batch", unique);
  const text = new Map<string, string>();
  let offset = 0;
  for (const sha of unique) {
    const lf = data.indexOf(10, offset);
    const header = data.toString("utf8", offset, lf).split(" ");
    const size = Number(header[2]);
    if (header[0] !== sha || header[1] !== "blob" || !Number.isSafeInteger(size) || data[lf + size + 1] !== 10) {
      throw Error("Cannot verify Git source boundaries");
    }
    text.set(sha, data.toString("utf8", lf + 1, lf + size + 1));
    offset = lf + size + 2;
  }
  return new Map(Array.from(namesToShas, ([name, sha]) => [name, text.get(sha)!]));
}

export function recoverSources(runs: Run[], read = readGit) {
  const wanted = new Map<string, Omit<Revision, "version">>();
  const refs = new Set<string>();
  for (const run of runs) {
    if (run.inputs) continue;
    const { suite } = run;
    const key = run.source === "public" ? run.key : undefined;
    let commit = (run.source === "modal" && run.dirty === false) || run.source === "github" ? run.commit : undefined;
    if (key && run.reference) {
      commit = run.reference.match(/\.(?:json|md) · ([a-f0-9]{9})$/)?.[1];
      if (!commit && /^public\/eval\/(?:ask|onco)-\d{4}-\d\d-\d\d\.json$/.test(run.reference)) {
        commit = execFileSync("git", ["log", "-1", "--format=%H", "--", run.reference], { cwd: root, encoding: "utf8" }).trim();
      }
    }
    if (!commit || !/^[a-f0-9]{7,40}$/.test(commit)) continue;
    const files = byId.get(suite)?.files;
    if (!files) continue;
    wanted.set(key ?? suite + ":" + commit, { suite, commit, files, key });
    for (const file of files) refs.add(commit + ":" + file);
  }
  const data = read(Array.from(refs));
  const revisions: Revision[] = [];
  const blobs = new Map<string, BlobData>();
  const versions = new Map<string, string>();
  for (const { suite, commit, files, key } of wanted.values()) {
    const sources = files.map(file => ({ file, content: data.get(commit + ":" + file) }))
      .filter(row => row.content !== undefined);
    // Helpers and tests can be newer than the evaluator. Preserve exactly what was
    // present, with an explicit file list. Never substitute a current file for a gap.
    if (sources[0]?.file !== byId.get(suite)?.entry) continue;
    const signature = digest(JSON.stringify(sources));
    let version = versions.get(signature);
    if (!version) {
      const archive = pack(sources);
      blobs.set(archive.hash, archive);
      versions.set(signature, archive.hash);
      version = archive.hash;
    }
    revisions.push({ suite, commit, version, files: sources.map(s => s.file), key });
  }
  return { revisions, blobs: [...blobs.values()], unavailable: wanted.size - revisions.length };
}

export async function saveSources(send: Send, records: ReturnType<typeof recoverSources>) {
  await upload(send, records.blobs);
  let inserted = 0;
  for (let i = 0; i < records.revisions.length; i += 80) {
    inserted += await send<number>("sources", { items: records.revisions.slice(i, i + 80) });
  }
  return { inserted, unchanged: records.revisions.length - inserted };
}
