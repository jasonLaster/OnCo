/**
 * Stable keys for paper results (schema v3, backfill slice C2: content-ID keys replacing `@ordinal`).
 *
 * A paper result with an `id` is keyed `<pmid>/<id>`. Most of the corpus has no id yet (about one row in eight), and
 * those rows used to be keyed `<pmid>/@<position>`. A position is not an identity: inserting or removing one result
 * moves every later row to a new key, so Convex retired and re-created documents (and lost their revision history)
 * for rows whose content had not changed. A content key names the row by what it is about instead.
 *
 *   named    `123/os-hr`            the row's own id, as before
 *   content  `123/~3fa9c01b77d2`    hash of the row's identity fields (what is measured, in whom, and where printed)
 *   legacy   `123/@4`               position in the paper. Still read, never written for a new row.
 *
 * Identity deliberately leaves out every figure (`value`, `estimate`, `confidenceInterval`, `n`, ...) and every
 * review annotation (`analysis`, `scale`, `maturity`, ...), so correcting a number or enriching a row updates the
 * same document in place and keeps its history. Rows that share an identity (a table printed twice, two arms of one
 * line) are told apart by their order among those siblings: the first keeps the bare key, later ones add `.2`, `.3`.
 * Counting siblings rather than hashing their content keeps the key through an enrichment. It changes only when an
 * earlier row of the same identity is added or removed. The position in the paper is still stored as `ordinal` for
 * order. It is just no longer part of the key.
 */
import { canonical } from "../convex/lib/canonical.js";
import { CONTENT_MARK, IDENTITY_FIELDS, resultIdentity } from "../convex/lib/resultIdentity.js";
import { sha256Hex } from "./client";

export const ORDINAL_MARK = "@";

export { CONTENT_MARK, IDENTITY_FIELDS, resultIdentity };

const hex = (value: unknown, length: number) => sha256Hex(canonical(value)).slice(0, length);

export const contentId = (row: Record<string, unknown>) => CONTENT_MARK + hex(resultIdentity(row), 12);
export const ordinalKey = (group: string, ordinal: number) => `${group}/${ORDINAL_MARK}${ordinal}`;

export type ResultKeyKind = "named" | "content" | "ordinal";
/** How a stored key was made. `group` may itself contain a slash only for raw custody rows, which have their own keys. */
export function resultKeyKind(key: string): ResultKeyKind {
  const tail = key.slice(key.indexOf("/") + 1);
  if (tail.startsWith(CONTENT_MARK)) return "content";
  if (/^@\d+$/.test(tail)) return "ordinal";
  return "named";
}

type Keyed = Record<string, unknown>;

/**
 * Keys for a paper's rows in order, one per row. `taken` holds keys that already exist in the paper (live heads in an
 * append) so a new row never lands on one of them. Deterministic: the same rows in the same order give the same keys,
 * and a row's key does not depend on how many unrelated rows precede it.
 */
export function contentResultKeys(group: string, rows: readonly Keyed[], taken: Iterable<string> = []): string[] {
  return assignKeys(
    group,
    rows.map(row => ({ id: typeof row.id === "string" && row.id ? row.id : undefined, contentId: () => contentId(row) })),
    taken,
  );
}

/** One row of a paper as the key allocator sees it: its own id, or the content id (`~<12 hex>`) of its identity. */
export type KeyEntry = { id?: string; contentId: () => string };
/**
 * The same allocation from ids alone, for a paper whose bodies the caller may not read: the deployment reports each
 * unnamed head's content id (`identities` in changesets.js) and the siblings are numbered from those.
 */
export const contentKeysFromIds = assignKeys;

function assignKeys(group: string, entries: readonly KeyEntry[], taken: Iterable<string> = []): string[] {
  const used = new Set<string>(taken);
  const out: string[] = Array(entries.length);
  // Named rows first: an id is the key, and a content key must never collide with one.
  const named = new Map<string, number>();
  entries.forEach(({ id }, i) => {
    if (!id) return;
    if (id.startsWith(CONTENT_MARK) || id.startsWith(ORDINAL_MARK)) throw Error(`Result id ${id} looks like a generated key`);
    // Two rows with one id would share a document and one would silently overwrite the other.
    const first = named.get(id);
    if (first !== undefined) throw Error(`Duplicate result id ${id} in ${group} (rows ${first} and ${i})`);
    named.set(id, i);
    out[i] = `${group}/${id}`;
    used.add(out[i]);
  });
  entries.forEach((entry, i) => {
    if (out[i] !== undefined) return;
    const base = `${group}/${entry.contentId()}`;
    let key = base;
    for (let n = 2; used.has(key); n++) key = `${base}.${n}`;
    used.add(key);
    out[i] = key;
  });
  return out;
}

export type KeyedHead = { key: string; rev: string; group?: string };
/**
 * Old `@ordinal` heads that a content key replaces without any change of content (same revision). A planner can report
 * these as a rekey instead of an unrelated retirement and creation. Pure: nothing is written.
 */
export function legacyRekeys(liveHeads: Iterable<KeyedHead>, desired: readonly { key: string; rev?: string; group?: string }[]) {
  const live = [...liveHeads];
  const byRev = new Map<string, string[]>();
  for (const head of live) {
    if (resultKeyKind(head.key) !== "ordinal") continue;
    const id = `${head.group ?? ""}\t${head.rev}`;
    (byRev.get(id) ?? byRev.set(id, []).get(id)!).push(head.key);
  }
  const pairs: { from: string; to: string }[] = [];
  const liveKeys = new Set<string>();
  for (const head of live) liveKeys.add(head.key);
  for (const row of desired) {
    // A content head that already exists is the row's document. Nothing legacy needs to stand in for it.
    if (resultKeyKind(row.key) !== "content" || !row.rev || liveKeys.has(row.key)) continue;
    const from = byRev.get(`${row.group ?? ""}\t${row.rev}`)?.shift();
    if (from) pairs.push({ from, to: row.key });
  }
  return pairs;
}

export type IndexRow = { kind: string; key: string; rev: string; group?: string };
export type HeadReconciliation<T extends IndexRow> = {
  /** The index with each unchanged legacy head's row moved onto the head's own key. */
  index: T[];
  /** How many rows were moved onto a legacy key. */
  aliased: number;
  /** Desired paper results whose revision no live head carries (a changed or absent head). */
  missing: string[];
  /** Live heads that no desired row describes (an old revision, a removed result, a head the checkout lacks). */
  extra: string[];
  /** Live heads under a desired key but at another revision. These are also reported in `missing` and `extra`. */
  changed: string[];
  /** The heads and the desired rows describe the same documents: nothing to refuse. */
  consistent: boolean;
};

/**
 * Reconcile the paper-result index with the heads that are live, for a sync that leaves the heads alone
 * (`--skip-evidence`). The index must describe the live documents exactly, so this pairs every desired row with a head
 * and every head with a desired row, by key and revision:
 *
 *  - a live head under the row's own key and revision matches it;
 *  - an unchanged `@ordinal` head (same group and revision) matches the row that replaces it, and the row is written
 *    under the head's key until the heads themselves are migrated (`aliased`);
 *  - anything else is a mismatch. A row left under its content key would describe a document that does not exist
 *    (`missing`), and a head left without a row would lose its index entry to the prune (`extra`).
 *
 * The caller refuses to write when `consistent` is false, so live index entries stay as they are until the heads and
 * the checkout agree. Pure: nothing is read or written here.
 */
export function reconcileIndexWithHeads<T extends IndexRow>(index: readonly T[], liveHeads: Iterable<KeyedHead>): HeadReconciliation<T> {
  const heads = [...liveHeads];
  const rows = index.filter(row => row.kind === "paper-result");
  const claimed = new Set<string>();
  const byKey = new Map(heads.map(h => [h.key, h]));
  const direct = new Set<T>();
  const changed: string[] = [];
  for (const row of rows) {
    const head = byKey.get(row.key);
    if (head && head.rev === row.rev && (head.group ?? row.group) === row.group) {
      direct.add(row);
      claimed.add(head.key);
    } else if (head) {
      changed.push(row.key);
    }
  }
  // Only rows without a live head of their own look for a legacy one: a row already live is never aliased away.
  const pending = rows.filter(row => !direct.has(row) && !byKey.has(row.key));
  const to = new Map<T, string>();
  for (const { from, to: target } of legacyRekeys(heads.filter(h => !claimed.has(h.key)), pending)) {
    const row = pending.find(r => r.key === target && !to.has(r));
    if (row) {
      to.set(row, from);
      claimed.add(from);
    }
  }
  const missing = rows.filter(row => !direct.has(row) && !to.has(row)).map(row => row.key);
  const extra = heads.filter(h => !claimed.has(h.key)).map(h => h.key);
  return {
    index: index.map(row => (to.has(row) ? { ...row, key: to.get(row)! } : row)),
    aliased: to.size,
    missing,
    extra,
    changed,
    consistent: !missing.length && !extra.length,
  };
}

/** Compatibility wrapper: the rows to write and how many were aliased, without the verdict. */
export function indexKeysFollowHeads<T extends IndexRow>(index: readonly T[], liveHeads: Iterable<KeyedHead>) {
  const { index: rows, aliased } = reconcileIndexWithHeads(index, liveHeads);
  return { index: rows, aliased };
}
