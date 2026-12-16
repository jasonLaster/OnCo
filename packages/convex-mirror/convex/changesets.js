import { internalMutationGeneric as mutation, internalQueryGeneric as query } from "convex/server";
import { v } from "convex/values";
import { canonical, decide, headRev, pick, sha256, utf8 } from "./lib/canonical.js";
import { KINDS } from "./resultSchema.js";

// Phase 0 of docs/CONVEX-DATA-PROPOSAL.md: a changeset is staged, sealed and promoted. Git stays authoritative.
const BODY_LIMIT = 512 * 1024;
const CONFLICTS_KEPT = 100;
const ENVELOPE = ["kind", "key", "group", "ordinal", "graphId"];
const optional = {group: v.optional(v.string()), ordinal: v.optional(v.number()), graphId: v.optional(v.string())};
const expected = v.union(v.string(), v.null());

const byKey = (ctx, key) => ctx.db.query("changesets").withIndex("by_key", q => q.eq("key", key)).unique();
const headOf = (ctx, kind, key) =>
  ctx.db.query("heads").withIndex("by_kind_key", q => q.eq("kind", kind).eq("key", key)).unique();
export const sequence = (ctx, name) =>
  ctx.db.query("sequences").withIndex("by_name", q => q.eq("name", name)).unique();
const name = row => row.kind + " " + row.key;

export const open = mutation({
  args: {key: v.string(), author: v.string(), schemaGitSha: v.string(), baseEdition: v.optional(v.number())},
  handler: async (ctx, args) => {
    if (!/^cs-[a-z0-9][a-z0-9.-]{0,95}$/.test(args.key)) throw Error("Invalid changeset key");
    const old = await byKey(ctx, args.key);
    if (!old) {
      await ctx.db.insert("changesets", {...args, state: "open", rows: 0, invalid: 0});
      return {created: true, state: "open"};
    }
    if (old.author !== args.author || old.schemaGitSha !== args.schemaGitSha || old.baseEdition !== args.baseEdition) {
      throw Error("Changeset exists with other metadata");
    }
    return {created: false, state: old.state};
  },
});

// Idempotent: a row already staged with the same content is counted and left alone, so a retry after a dropped
// connection writes nothing. The server canonicalises and hashes each body; a client never names a revision.
export const stage = mutation({
  args: {
    changeset: v.string(),
    rows: v.array(v.object({
      kind: v.string(), key: v.string(), op: v.union(v.literal("put"), v.literal("retire")),
      json: v.optional(v.string()), expectedHeadRev: expected, ...optional,
    })),
  },
  handler: async (ctx, {changeset, rows}) => {
    const cs = await byKey(ctx, changeset);
    if (!cs) throw Error("Unknown changeset");
    const started = performance.now();
    const prepared = [], refused = [], reported = new Set(), seen = new Set();
    let checkMs = 0;
    for (const {json, ...row} of rows) {
      const gate = Object.hasOwn(KINDS, row.kind) && KINDS[row.kind];
      if (!gate) throw Error("Unknown kind " + row.kind);
      if (seen.has(name(row))) throw Error("Row repeated in one call: " + name(row));
      seen.add(name(row));
      if ((row.op === "retire") !== (json === undefined)) throw Error("A put carries a body and a retirement none: " + name(row));
      // An ordinal is stored as a float. Only a whole number prints the same in an edition from every language.
      if (row.ordinal !== undefined && !(Number.isSafeInteger(row.ordinal) && row.ordinal >= 0 && !Object.is(row.ordinal, -0))) {
        refused.push({kind: row.kind, key: row.key, issues: ["ordinal: not a non-negative safe integer"]});
        continue;
      }
      if (row.op === "retire") {
        prepared.push({...row, bytes: 0});
        continue;
      }
      const value = JSON.parse(json);
      const text = canonical(value);
      const bytes = utf8(text).length;
      if (bytes > BODY_LIMIT) throw Error(`Body over ${BODY_LIMIT} bytes: ${name(row)}`);
      const before = performance.now();
      const issues = gate.check(value);
      checkMs += performance.now() - before;
      if (issues && gate.enforce) refused.push({kind: row.kind, key: row.key, issues});
      if (issues && !gate.enforce) reported.add(name(row));
      prepared.push({...row, bytes, rev: await sha256(text), text});
    }
    const cpuMs = performance.now() - started;
    // One refused row refuses the call, before anything is written.
    if (refused.length) return {ok: false, refused: refused.slice(0, 50), refusedCount: refused.length, checkMs, cpuMs};
    let inserted = 0, existing = 0, bodies = 0, invalid = 0;
    for (const {text, ...row} of prepared) {
      const old = await ctx.db.query("staged")
        .withIndex("by_changeset", q => q.eq("changeset", changeset).eq("kind", row.kind).eq("key", row.key)).unique();
      if (old) {
        const same = ["op", "rev", "expectedHeadRev", "group", "ordinal", "graphId"].every(f => old[f] === row[f]);
        if (!same) throw Error("Already staged with other content: " + name(row));
        existing++;
        continue;
      }
      if (cs.state !== "open") throw Error(`Changeset is ${cs.state} and takes no new rows`);
      if (text !== undefined && !await ctx.db.query("bodies").withIndex("by_rev", q => q.eq("rev", row.rev)).unique()) {
        await ctx.db.insert("bodies", {rev: row.rev, json: text, bytes: row.bytes});
        bodies++;
      }
      await ctx.db.insert("staged", {...row, changeset});
      inserted++;
      if (reported.has(name(row))) invalid++;
    }
    if (inserted) await ctx.db.patch("changesets", cs._id, {rows: cs.rows + inserted, invalid: cs.invalid + invalid});
    return {ok: true, inserted, existing, bodies, reported: reported.size, checkMs, cpuMs, revs: prepared.map(r => r.rev ?? null)};
  },
});

// Only a sealed changeset can be promoted, so a half-uploaded one never lands.
export const seal = mutation({
  args: {changeset: v.string(), rows: v.number()},
  handler: async (ctx, {changeset, rows}) => {
    const cs = await byKey(ctx, changeset);
    if (!cs) throw Error("Unknown changeset");
    if (!rows || cs.rows !== rows) throw Error(`Changeset holds ${cs.rows} rows, not ${rows}`);
    if (cs.state === "open") await ctx.db.patch("changesets", cs._id, {state: "sealed"});
    return {state: cs.state === "open" ? "sealed" : cs.state};
  },
});

async function write(ctx, staged, head, seq, author) {
  const revision = await ctx.db.insert("revisions", {
    ...pick(staged, [...ENVELOPE, "op", "rev", "bytes", "changeset"]), createdSeq: seq, author,
  });
  if (head) await ctx.db.patch("revisions", head.revision, {supersededSeq: seq});
  const next = {...pick(staged, [...ENVELOPE, "rev"]), seq, revision, status: staged.op === "put" ? "live" : "retired"};
  if (head) await ctx.db.replace("heads", head._id, next);
  else await ctx.db.insert("heads", next);
}

const conflict = (row, actual) => ({kind: row.kind, key: row.key, expected: row.expectedHeadRev, actual});

// One call is one transaction. A changeset of at most `chunk` rows is checked and applied in it. A larger one
// reserves the next sequence and holds `inFlight`: every row is checked, then every row is applied, a page a
// call, and no other promotion can start in between. Call again until `done`.
export const promote = mutation({
  args: {changeset: v.string(), chunk: v.optional(v.number())},
  handler: async (ctx, {changeset, chunk = 2000}) => {
    if (!Number.isInteger(chunk) || chunk < 1 || chunk > 4000) throw Error("Invalid chunk");
    const started = performance.now();
    let cs = await byKey(ctx, changeset);
    if (!cs) throw Error("Unknown changeset");
    if (cs.state === "promoted") return {done: true, ok: true, seq: cs.promotedSeq, written: cs.written, repeated: true};
    if (cs.state === "conflicted") return {done: true, ok: false, conflicts: cs.conflicts, conflictCount: cs.conflictCount};
    if (cs.state === "open") throw Error("Seal the changeset first");
    // Every promotion reads and writes this document, so Convex runs them one after another.
    let counter = await sequence(ctx, "promotion");
    if (!counter) counter = await ctx.db.get("sequences", await ctx.db.insert("sequences", {name: "promotion", value: 0}));
    if (counter.inFlight && counter.inFlight !== changeset) return {done: false, ok: false, blockedBy: counter.inFlight};
    const staged = ctx.db.query("staged").withIndex("by_changeset", q => q.eq("changeset", changeset));

    if (cs.state === "sealed" && cs.rows <= chunk) {
      const conflicts = [], plan = [];
      for (const row of await staged.collect()) {
        const head = await headOf(ctx, row.kind, row.key);
        const {action, actual} = decide(row, head);
        if (action === "conflict") conflicts.push(conflict(row, actual));
        if (action === "write") plan.push([row, head]);
      }
      if (conflicts.length) {
        const found = {conflicts: conflicts.slice(0, CONFLICTS_KEPT), conflictCount: conflicts.length};
        await ctx.db.patch("changesets", cs._id, {state: "conflicted", ...found});
        return {done: true, ok: false, ...found};
      }
      // A changeset that changes nothing takes no sequence number, so an identical re-import is a no-op.
      const seq = counter.value + (plan.length ? 1 : 0);
      for (const [row, head] of plan) await write(ctx, row, head, seq, cs.author);
      if (plan.length) await ctx.db.patch("sequences", counter._id, {value: seq});
      await ctx.db.patch("changesets", cs._id, {state: "promoted", promotedSeq: seq, written: plan.length});
      return {done: true, ok: true, seq, written: plan.length, ms: performance.now() - started};
    }

    if (cs.state === "sealed") {
      await ctx.db.patch("sequences", counter._id, {inFlight: changeset});
      cs = {...cs, state: "checking", reservedSeq: counter.value + 1, conflicts: [], conflictCount: 0, written: 0};
    }
    const page = await staged.paginate({numItems: chunk, cursor: cs.cursor ?? null});
    const conflicts = [...cs.conflicts];
    let {conflictCount, written} = cs;
    for (const row of page.page) {
      const head = await headOf(ctx, row.kind, row.key);
      const {action, actual} = decide(row, head);
      if (cs.state === "checking") {
        if (action !== "conflict") continue;
        conflictCount++;
        if (conflicts.length < CONFLICTS_KEPT) conflicts.push(conflict(row, actual));
      } else {
        if (action === "conflict") throw Error("A head moved during an in-flight promotion: " + name(row));
        if (action === "write") {
          await write(ctx, row, head, cs.reservedSeq, cs.author);
          written++;
        }
      }
    }
    let state = cs.state;
    if (page.isDone) state = cs.state === "applying" ? "promoted" : conflictCount ? "conflicted" : "applying";
    const done = state === "promoted" || state === "conflicted";
    const promotedSeq = state === "promoted" ? (written ? cs.reservedSeq : counter.value) : undefined;
    if (done) await ctx.db.patch("sequences", counter._id, {inFlight: undefined, value: promotedSeq ?? counter.value});
    await ctx.db.patch("changesets", cs._id, {
      state, reservedSeq: cs.reservedSeq, conflicts, conflictCount, written, promotedSeq,
      cursor: page.isDone ? undefined : page.continueCursor,
    });
    if (state === "conflicted") return {done, ok: false, conflicts, conflictCount};
    return {done, ok: true, state, seq: promotedSeq, written, page: page.page.length, ms: performance.now() - started};
  },
});

export const get = query({
  args: {key: v.string()},
  handler: async (ctx, {key}) => {
    const cs = await byKey(ctx, key);
    return cs && pick(cs, ["key", "author", "schemaGitSha", "baseEdition", "state", "rows", "invalid", "reservedSeq",
      "promotedSeq", "written", "conflictCount", "conflicts"]);
  },
});

// What an author reads before staging a revision: the revision each record is at now.
export const heads = query({
  args: {kind: v.string(), keys: v.array(v.string())},
  handler: async (ctx, {kind, keys}) => {
    if (keys.length > 1000) throw Error("Too many keys");
    const found = await Promise.all(keys.map(key => headOf(ctx, kind, key)));
    return found.map(head => head && {rev: headRev(head), seq: head.seq, ordinal: head.ordinal ?? null});
  },
});

// Every revision a record has had, oldest first: who changed it, in which changeset, and what replaced it.
export const history = query({
  args: {kind: v.string(), key: v.string()},
  handler: async (ctx, {kind, key}) => {
    const found = await ctx.db.query("revisions")
      .withIndex("by_kind_key_seq", q => q.eq("kind", kind).eq("key", key)).take(200);
    return found.map(r => pick(r, ["op", "rev", "createdSeq", "supersededSeq", "changeset", "author"]));
  },
});

// The last ordinal in a group, so a pool appends to a paper's rows instead of renumbering them.
export const tail = query({
  args: {kind: v.string(), group: v.string()},
  handler: async (ctx, {kind, group}) => {
    const last = await ctx.db.query("heads")
      .withIndex("by_kind_group", q => q.eq("kind", kind).eq("group", group)).order("desc").first();
    return last?.ordinal ?? null;
  },
});
