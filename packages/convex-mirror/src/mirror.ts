/** Replay immutable Git snapshots into the optional Convex mirror. Git stays authoritative. */
import { dlopen } from "bun:ffi";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, realpathSync,
  renameSync, rmSync, writeFileSync,
} from "node:fs";
import { request as http } from "node:http";
import { request as https } from "node:https";
import { dirname, join, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { DEFAULT_LOCAL_CONFIG, mapPool, REPO_ROOT, sha256Hex as sha } from "./client";

const ARCHIVE = "research/paper-archive";
export const LEDGER = "docs/ingestion/ledger.jsonl";
export const MANIFEST = ARCHIVE + "/manifest.json";
const inputs = ["src/data", ARCHIVE, LEDGER];
const PREFIX = "onco-mirror-v1\n";
const loopback = /^http:\/\/127\.0\.0\.1:\d+$/;
const hosted = /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.convex\.site$/;
type Dict = Record<string, unknown>;

export function atomicJson(path: string, data: unknown) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const tmp = path + "." + randomUUID();
  try {
    writeFileSync(tmp, encode(data) + "\n", { flag: "wx", mode: 0o600 });
    renameSync(tmp, path);
  } finally {
    rmSync(tmp, { force: true });
  }
}

// Use the same advisory lock as existing queue workers. The kernel releases it on exit.
export async function withLock<T>(dir: string, work: () => Promise<T>) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const lib = dlopen(process.platform === "darwin" ? "libSystem.B.dylib" : "libc.so.6",
    { flock: { args: ["i32", "i32"], returns: "i32" } });
  const fd = openSync(join(dir, "lock"), "a", 0o600);
  try {
    if (lib.symbols.flock(fd, 2) !== 0) throw Error("Cannot lock queue");
    return await work();
  } finally {
    closeSync(fd);
    lib.close();
  }
}

export function pending(dir: string) {
  return existsSync(dir) ? readdirSync(dir).filter(name => name.endsWith(".pending")).sort() : [];
}

export function* batches<T>(items: Iterable<T>, limit = 128, size: (item: T) => number = () => 1, budget = 320 * 1024) {
  let group: T[] = [], total = 0;
  for (const item of items) {
    const n = size(item);
    if (n > budget) throw Error("Single item exceeds batch budget");
    if (group.length && (group.length === limit || total + n > budget)) {
      yield group;
      group = [];
      total = 0;
    }
    group.push(item);
    total += n;
  }
  if (group.length) yield group;
}

// v1 is UTF-8, sorted by code point, including numeric-looking object keys.
// Source payloads retain Python's distinction between e.g. 1 and 1.0.
class JsonNumber {
  constructor(readonly text: string) {}
  toString() { return this.text; }
}
function sourceJson(text: string) {
  return JSON.parse(text, (_key, value, context?: { source: string }) => {
    if (typeof value !== "number") return value;
    if (!context) throw Error("JSON source context required");
    if (!/[.eE]/.test(context.source)) return new JsonNumber(context.source === "-0" ? "0" : context.source);
    if (!Number.isFinite(value)) throw Error("Non-finite source number");
    const abs = Math.abs(value);
    if (abs && (abs < 1e-4 || abs >= 1e16)) {
      return new JsonNumber(value.toExponential().replace(/e([+-])(\d)$/, "e$10$2"));
    }
    return new JsonNumber(Object.is(value, -0) ? "-0.0" : String(value) + (Number.isInteger(value) ? ".0" : ""));
  });
}
function compare(a: string, b: string) {
  return /[\uD800-\uDBFF]/.test(a + b) ? Buffer.compare(Buffer.from(a), Buffer.from(b)) : a < b ? -1 : a > b ? 1 : 0;
}
export function encode(value: unknown): string {
  if (value instanceof JsonNumber) return value.text;
  if (Array.isArray(value)) return "[" + value.map(encode).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort(compare).map(k => JSON.stringify(k) + ":" + encode((value as Dict)[k])).join(",") + "}";
  }
  if (value === undefined || (typeof value === "number" && !Number.isFinite(value))) throw Error("Invalid JSON value");
  return JSON.stringify(value);
}

type Collection = "ledger" | "archive" | "result";
type Row = { collection: Collection; pmid: string; ordinal: number; payload: string };

// JS enumerates integer keys numerically. The v1 rows follow PMID order in the file.
function resultKeys(text: string) {
  const keys = new Set<string>();
  let depth = 0;
  for (const [token] of text.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\]]/g)) {
    if (token === "{" || token === "[") depth++;
    else if (token === "}" || token === "]") depth--;
    else if (depth === 1) keys.add(JSON.parse(token));
  }
  return keys;
}

function* rows(path: string, data: Buffer): Generator<Row> {
  if (path === LEDGER) {
    const lines = data.toString().split(/\r\n?|\n/);
    if (lines.at(-1) === "") lines.pop();
    for (const [ordinal, line] of lines.entries()) {
      const event = sourceJson(line);
      const pmid = event.pmid instanceof JsonNumber ? event.pmid.text : String(event.pmid ?? "");
      yield { collection: "ledger", pmid, ordinal, payload: encode(event) };
    }
  } else if (path === MANIFEST) {
    const entries = sourceJson(data.toString());
    for (const [ordinal, key] of Object.keys(entries).sort(compare).entries()) {
      const entry = entries[key];
      yield { collection: "archive", pmid: String(entry.pmid), ordinal, payload: encode({ key, entry }) };
    }
  } else if (/^src\/data\/[^/]*paper-results[^/]*\.json$/.test(path)) {
    const text = data.toString(), groups = sourceJson(text);
    if (!groups || Array.isArray(groups) || typeof groups !== "object") throw Error("Invalid results");
    for (const pmid of resultKeys(text)) {
      const group = groups[pmid];
      if (!Array.isArray(group)) throw Error("Unexpected results shape");
      for (const [ordinal, item] of group.entries()) yield { collection: "result", pmid, ordinal, payload: encode(item) };
    }
  }
}

export function* parts(path: string, data: Buffer): Generator<["raw", string] | ["rows", Row[]]> {
  const size = 192 * 1024;
  for (let i = 0; i < (data.length || 1); i += size) yield ["raw", data.subarray(i, i + size).toString("base64")];
  for (const group of batches(rows(path, data), 256, row => Buffer.byteLength(encode(row)) + 1)) yield ["rows", group];
}

function git(...args: string[]) {
  return execFileSync("git", args, { cwd: REPO_ROOT, maxBuffer: 256 << 20, stdio: ["ignore", "pipe", "pipe"] });
}
function revision(name: string) {
  return git("rev-parse", "--verify", "--end-of-options", name + "^{commit}").toString().trim();
}
function index(commit: string) {
  const paths = new Map<string, string>();
  for (const row of git("ls-tree", "-rz", commit, "--", ...inputs).toString().split("\0").filter(Boolean)) {
    const match = /^100(?:644|755) blob ([0-9a-f]+)\t([\s\S]+)$/.exec(row);
    if (!match) throw Error("Unexpected file type");
    paths.set(match[2], match[1]);
  }
  return paths;
}

// Bound each cat-file invocation, verify framing, and never evaluate code from Git.
function* blobs(oids: Iterable<string>) {
  for (const group of batches(oids, 32)) {
    const buf = execFileSync("git", ["cat-file", "--batch"], {
      cwd: REPO_ROOT, input: group.join("\n") + "\n", maxBuffer: 256 << 20, stdio: "pipe",
    });
    let offset = 0;
    for (const oid of group) {
      const start = buf.indexOf(10, offset) + 1;
      const [name, kind, length] = buf.toString("ascii", offset, start - 1).split(" ");
      const end = start + Number(length);
      if (name !== oid || kind !== "blob" || buf[end] !== 10) throw Error("Git read failed");
      yield buf.subarray(start, end);
      offset = end + 1;
    }
  }
}

type Manifest = Record<string, { license: string; files: Record<string, { tracked: boolean; sha256: string; bytes: number }> }>;
type Ref = { kind: string; digest: string; path?: string; bytes?: number; part?: number; oid?: string };
type FileBlob = { ref: Ref; source: string; tracked: boolean };
export function archive(entries: Manifest, paths: Map<string, string>, local: boolean) {
  const files: FileBlob[] = [];
  const remaining = new Set([...paths.keys()].filter(path => path.startsWith(ARCHIVE + "/files/")));
  for (const key of Object.keys(entries).sort(compare)) {
    const { license, files: meta } = entries[key];
    const xml = meta["article.xml"].sha256;
    for (const name of Object.keys(meta).sort(compare)) {
      const { tracked, sha256: digest, bytes } = meta[name];
      const path = ARCHIVE + "/files/" + key + "/" + name;
      let source;
      if (tracked) {
        if (!["CC BY", "CC0"].includes(license)) throw Error("Unexpected portable rights");
        if (!remaining.delete(path)) throw Error("Missing tracked file");
        source = paths.get(path)!;
      } else if (local) {
        const cache = join(REPO_ROOT, ".cache/paper-archive");
        source = resolve(cache, key, xml, name);
        if (!source.startsWith(cache + sep)) throw Error("Unsafe archive path");
      } else continue;
      files.push({ ref: { path, kind: "blob", digest, bytes }, source, tracked });
    }
  }
  if (remaining.size) throw Error("Archive files and manifest differ");
  return files;
}

export class HttpError extends Error {
  constructor(readonly status: number, readonly busy: boolean) { super("HTTP " + status); }
}

// Direct requests only. No environment proxies, redirects, or response bodies in logs.
export function post(url: string, data: string | Buffer, timeout: number, token?: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const request = url.startsWith("https:") ? https : http;
    const req = request(url, {
      method: "POST", agent: false, headers: {
        "Content-Type": typeof data === "string" ? "application/json" : "application/octet-stream",
        "Content-Length": Buffer.byteLength(data),
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
    }, res => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", chunk => { body += chunk; });
      res.on("error", reject);
      res.on("end", () => {
        const status = res.statusCode ?? 0;
        if (status < 200 || status >= 300) return reject(new HttpError(status, body.includes("Too many writes")));
        try { resolve(JSON.parse(body)); } catch (error) { reject(error); }
      });
    });
    req.on("error", reject);
    req.setTimeout(timeout, () => req.destroy(Error("Timeout")));
    req.end(data);
  });
}
export type Call = (op: string, args?: Dict) => Promise<unknown>;
export type Client = { site: string; call: Call; blob?: (file: FileBlob) => Promise<void> };

export function client(site: string, token: string, local: boolean, timeout = 125_000, attempts = 6): Client {
  if (!loopback.test(site) && (local || !hosted.test(site))) throw Error("Expected a Convex site URL");
  if (typeof token !== "string" || token.length < 32) throw Error("Set a private mirror token");
  const call: Call = async (op, args = {}) => {
    const body = encode({ op, args });
    for (let i = 0; ; i++) {
      try { return await post(site + "/mirror", body, timeout, token); }
      catch (error) {
        if (!(error instanceof HttpError) || i + 1 >= attempts ||
          !([429, 502, 503, 504].includes(error.status) || (error.status === 500 && error.busy))) throw error;
        await Bun.sleep(Math.min(8, 2 ** i) * 1000);
      }
    }
  };
  return { site, call, async blob({ ref, source, tracked }) {
    if (!tracked && (!loopback.test(site) || !realpathSync(source).startsWith(realpathSync(join(REPO_ROOT, ".cache/paper-archive")) + sep))) {
      throw Error("Unsafe archive path");
    }
    const data = tracked ? git("cat-file", "blob", source) : readFileSync(source);
    if (data.length !== ref.bytes || sha(data) !== ref.digest) throw Error("Source mismatch");
    const url = await call("upload") as string;
    const match = /^(.*)\/api\/storage\/upload\?.+$/.exec(url);
    if (!match || !(loopback.test(site) ? loopback.test(match[1]) : match[1] === site.slice(0, -4) + "cloud")) {
      throw Error("Unexpected upload destination");
    }
    // Never retry direct uploads. Each POST allocates a new storage ID.
    const { storageId } = await post(url, data, timeout) as { storageId: string };
    await call("attach", { storage: storageId, digest: ref.digest, bytes: data.length });
  } };
}
export function config(path = DEFAULT_LOCAL_CONFIG, env = process.env) {
  const site = env.ONCO_MIRROR_SITE ?? "";
  if (!site && existsSync(path)) {
    const saved = JSON.parse(readFileSync(path, "utf8"));
    if (typeof saved.site !== "string" || !loopback.test(saved.site)) throw Error("Saved credentials are only for loopback");
    return { site: saved.site as string, token: saved.token as string, local: saved.local === true };
  }
  return { site, token: env.ONCO_MIRROR_TOKEN ?? "", local: env.ONCO_MIRROR_LOCAL_ARCHIVE === "1" };
}

type CachedFile = { refs: Ref[]; counts: Record<Collection, number> };
export class Session {
  files = new Map<string, CachedFile>();
  known = new Set<string>();
}
const format = (local: boolean) => local ? "v1-local" : "v1-portable";

export async function mirror(remote: Client | null, commit: string,
  { local = false, verify = false, session, tree = index }: {
    local?: boolean; verify?: boolean; session?: Session; tree?: typeof index;
  } = {}) {
  if (verify) session = undefined;
  const rev = { commit, format: format(local) };
  const call = remote?.call;
  const existing = await call?.("status", rev) as string | null;
  if (existing && !verify) return { ...rev, root: existing, alreadyPresent: true };
  if (call && !verify) {
    const parents = git("rev-list", "--parents", "-n1", commit).toString().trim().split(/\s+/).slice(1);
    for (const parent of parents) {
      if (git("diff", "--name-only", parent, commit, "--", ...inputs).length) continue;
      const root = await call("status", { commit: parent, format: rev.format }) as string | null;
      if (root) {
        if (await call("seal", { ...rev, root }) !== root) throw Error("Parent edition mismatch");
        return { ...rev, root, reusedParent: parent, uploaded: 0 };
      }
    }
  }
  const paths = tree(commit);
  const manifest = paths.get(MANIFEST);
  const files = archive(manifest ? JSON.parse(git("cat-file", "blob", manifest).toString()) : {}, paths, local);
  let refs = files.map(file => file.ref);
  const stats = { ...rev, files: 0, blobs: files.length, result: 0, ledger: 0, archive: 0, uploaded: 0 };
  if (remote) {
    const unique = new Map(files.map(file => [file.ref.digest, file]));
    for (const digests of batches([...unique.keys()].filter(d => !session?.known.has(d)))) {
      if (verify) {
        await mapPool(digests, 4, async digest => {
          const value = await remote.call("read", { digest });
          if (encode(value) !== encode({ sha256: digest, bytes: unique.get(digest)!.ref.bytes })) throw Error("Blob metadata mismatch");
        });
      } else {
        const missing = await remote.call("missing", { digests }) as string[];
        await mapPool(missing, 4, d => remote.blob!(unique.get(d)!));
        stats.uploaded += missing.length;
        for (const d of digests) session?.known.add(d);
      }
    }
  }

  const waiting = new Map<string, string>();
  async function transfer() {
    if (!call || !waiting.size) return;
    const digests = [...waiting.keys()];
    if (verify) {
      await mapPool(digests, 4, async digest => {
        if (sha(PREFIX + encode(await call!("read", { digest }))) !== digest) throw Error("Readback mismatch");
      });
    } else {
      const missing = await call("missing", { digests }) as string[];
      const entries = missing.map(digest => ({ digest, body: waiting.get(digest)! }));
      for (const group of batches(entries, 8, entry => Buffer.byteLength(entry.body), 1024 * 1024)) {
        await call("put", { entries: group });
        stats.uploaded += group.length;
      }
      for (const d of digests) session?.known.add(d);
    }
    waiting.clear();
  }
  async function add(kind: string, data: unknown) {
    const body = encode({ kind, data }), digest = sha(PREFIX + body);
    if (call && !session?.known.has(digest)) {
      waiting.set(digest, body);
      if (waiting.size >= 128) await transfer();
    }
    return { kind, digest };
  }

  const sources = [...paths].filter(([path]) => !path.startsWith(ARCHIVE + "/files/"))
    .sort(([a], [b]) => compare(a, b)).map(([path, oid]) => ({ path, oid, key: oid + ":" + path }));
  const stream = blobs(sources.filter(({ key }) => !session?.files.has(key)).map(f => f.oid));
  const staged = new Map<string, CachedFile>();
  for (const { path, oid, key } of sources) {
    stats.files++;
    let file = session?.files.get(key);
    if (!file) {
      const data = stream.next().value;
      if (!data) throw Error("Git read failed");
      file = { refs: [], counts: { ledger: 0, archive: 0, result: 0 } };
      for (const [kind, content] of parts(path, data)) {
        if (kind === "rows") for (const { collection } of content) file.counts[collection]++;
        file.refs.push({ ...await add(kind, content), path, part: file.refs.length, oid });
      }
      if (session) staged.set(key, file);
    }
    refs.push(...file.refs);
    stats.result += file.counts.result;
    stats.archive += file.counts.archive;
    stats.ledger += file.counts.ledger;
  }
  await transfer();
  // A failed transfer must never leave a cache hit for a file with missing children.
  for (const [key, file] of staged) session!.files.set(key, file);
  if (!refs.length) throw Error("No data to mirror");
  do {
    const pages = [];
    for (const group of batches(refs)) pages.push(await add("page", group));
    await transfer();
    refs = pages;
  } while (refs.length > 1);
  const root = refs[0].digest;
  if (verify && existing !== root) throw Error("Edition digest mismatch");
  if (call && !verify && await call("seal", { ...rev, root }) !== root) throw Error("Failed to seal");
  return { ...stats, root };
}

const print = (value: unknown) => console.log(JSON.stringify(value));
export async function drain(remote: Client, queue: string, local: boolean, tree = index) {
  return withLock(queue, async () => {
    const session = new Session();
    let failed = false;
    for (const name of pending(queue)) {
      const commit = name.slice(0, -8);
      try {
        if (!/^(?:[a-f0-9]{40,64}|HEAD)$/.test(commit)) throw Error("Invalid queued commit");
        print(await mirror(remote, commit, { local, session, tree }));
        rmSync(join(queue, name));
      } catch (error) {
        failed = true;
        console.error("Mirror job pending", error instanceof HttpError ? error.status : "");
        if (error instanceof HttpError || (error instanceof Error && ("code" in error || error.message === "Timeout"))) break;
      }
    }
    return Number(failed);
  });
}

async function main() {
  const { values, positionals: [action, name = "HEAD", extra] } = parseArgs({
    args: process.argv.slice(2), allowPositionals: true,
    options: { since: { type: "string" }, help: { type: "boolean", short: "h" } },
  });
  const actions = ["enable-local", "disable-local", "plan", "sync", "verify", "enqueue", "drain", "status"];
  if (values.help || !actions.includes(action) || extra !== undefined) {
    console.log("mirror <" + actions.join("|") + "> [revision] [--since ancestor]");
    return values.help ? 0 : 2;
  }
  if (action === "disable-local") {
    rmSync(DEFAULT_LOCAL_CONFIG, { force: true });
    return 0;
  }
  if (action === "enable-local") {
    const site = process.env.ONCO_MIRROR_SITE ?? "", token = readFileSync(0, "utf8").trim();
    await client(site, token, true).call("missing", { digests: [] });
    atomicJson(DEFAULT_LOCAL_CONFIG, { site, token, local: process.env.ONCO_MIRROR_LOCAL_ARCHIVE === "1" });
    return 0;
  }
  const { site, token, local } = config(), commit = revision(name);
  if (action === "plan") {
    print(await mirror(null, commit, { local }));
    return 0;
  }
  if (!site) throw Error("Set ONCO_MIRROR_SITE");
  const state = git("rev-parse", "--git-path", "onco-mirror").toString().trim();
  const queue = resolve(REPO_ROOT, state, sha(encode([site, local])).slice(0, 24));
  if (action === "enqueue") {
    mkdirSync(queue, { recursive: true, mode: 0o700 });
    closeSync(openSync(join(queue, commit + ".pending"), "a", 0o600));
    const log = openSync(join(queue, "sync.log"), "a", 0o600);
    try {
      spawn(process.execPath, [import.meta.path, "drain"], {
        cwd: REPO_ROOT, detached: true, stdio: ["ignore", log, log],
      }).unref();
    } finally { closeSync(log); }
    return 0;
  }
  const remote = client(site, token, local);
  if (action === "status") {
    print({ pending: pending(queue).map(name => name.slice(0, -8)), root: await remote.call("status", { commit, format: format(local) }) });
    return 0;
  }
  if (action === "drain") return drain(remote, queue, local);
  const verify = action === "verify", session = values.since && !verify ? new Session() : undefined;
  if (values.since) {
    const start = revision(values.since);
    git("merge-base", "--is-ancestor", start, commit);
    const history = git("rev-list", "--reverse", "--full-history", start + ".." + commit, "--", ...inputs);
    for (const oid of history.toString().split("\n").filter(Boolean)) print(await mirror(remote, oid, { local, verify, session }));
  }
  print(await mirror(remote, commit, { local, verify, session }));
  return 0;
}

if (import.meta.main) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    console.error("Mirror unavailable. Check configuration and retry.", error instanceof HttpError ? error.status : "");
    process.exitCode = 1;
  });
}
