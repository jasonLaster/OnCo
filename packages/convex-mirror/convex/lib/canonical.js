// Pure helpers shared by the evidence functions and their tests. No Convex imports.

// RFC 8785 for values that came out of JSON.parse: keys sorted by UTF-16 code unit, numbers and strings as
// ECMAScript prints them. Strings are not normalised, so a quotation keeps its bytes.
export function canonical(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number" && Number.isFinite(value)) return JSON.stringify(value);
  if (typeof value !== "object") throw Error("Not a JSON value");
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  return "{" + Object.keys(value).sort().map(k => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
}

export const utf8 = text => new TextEncoder().encode(text);

// The named fields a document has, without Convex's own.
export const pick = (doc, names) => Object.fromEntries(names.filter(n => doc[n] !== undefined).map(n => [n, doc[n]]));

export async function sha256(bytes) {
  const buf = await crypto.subtle.digest("SHA-256", typeof bytes === "string" ? utf8(bytes) : bytes);
  return Array.from(new Uint8Array(buf), n => n.toString(16).padStart(2, "0")).join("");
}

// The revision a head must be at for a staged row to apply. A missing or retired head is null.
export const headRev = head => head && head.status === "live" ? head.rev : null;

// JSON, not a joined string: a missing field and "" differ, and no value can run into its neighbour.
const envelope = ({group, ordinal, graphId}) => JSON.stringify([group ?? null, ordinal ?? null, graphId ?? null]);

// What promotion does with one staged row, given the head it found.
export function decide(row, head) {
  const actual = headRev(head);
  if (actual !== row.expectedHeadRev) return {action: "conflict", actual};
  if (row.op === "retire") return {action: actual === null ? "skip" : "write"};
  return {action: actual === row.rev && envelope(row) === envelope(head) ? "skip" : "write"};
}

// A revision belongs to the edition at `seq` when it was created at or before it and not replaced by then.
// Later promotions only ever set supersededSeq to a larger number, so the set is fixed once `seq` commits.
export const liveAt = (revision, seq) => revision.op === "put" && revision.createdSeq <= seq &&
  (revision.supersededSeq === undefined || revision.supersededSeq > seq);
