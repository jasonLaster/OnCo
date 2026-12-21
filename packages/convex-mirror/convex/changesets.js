import { internalMutationGeneric as mutation, internalQueryGeneric as query, paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { canonical, decide, headRev, pick, sha256, utf8 } from "./lib/canonical.js";
import { KINDS } from "./kinds.js";
import { CONTENT_MARK, resultIdentity } from "./lib/resultIdentity.js";

// docs/CONVEX-DATA-PROPOSAL.md: a changeset is staged, sealed and promoted. Git stays authoritative.
const BODY_LIMIT = 512 * 1024;
const GROUP_LIMIT = 4000;
const CONFLICTS_KEPT = 100;
const ENVELOPE = ["kind", "key", "group", "ordinal", "graphId"];
const optional = {group: v.optional(v.string()), ordinal: v.optional(v.number()), graphId: v.optional(v.string())};
const expected = v.union(v.string(), v.null());
const tailValue = v.union(v.number(), v.null());

const byKey = (ctx, key) => ctx.db.query("changesets").withIndex("by_key", q => q.eq("key", key)).unique();
const headOf = (ctx, kind, key) =>
  ctx.db.query("heads").withIndex("by_kind_key", q => q.eq("kind", kind).eq("key", key)).unique();
export const sequence = (ctx, name) =>
  ctx.db.query("sequences").withIndex("by_name", q => q.eq("name", name)).unique();
const name = row => row.kind + " " + row.key;
const liveIn = (ctx, kind, group) => ctx.db.query("heads")
  .withIndex("by_kind_group", q => q.eq("kind", kind).eq("group", group)).filter(q => q.eq(q.field("status"), "live"));
// The last position a live record holds in a group, or null for a group with none.
const tailOf = async (ctx, kind, group) => (await liveIn(ctx, kind, group).order("desc").first())?.ordinal ?? null;

export const open = mutation({
  args: {
    key: v.string(), author: v.string(), schemaGitSha: v.string(), baseEdition: v.optional(v.number()),
    expectedSeq: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    if (!/^cs-[a-z0-9][a-z0-9.-]{0,95}$/.test(args.key)) throw Error("Invalid changeset key");
    const old = await byKey(ctx, args.key);
    if (!old) {
      await ctx.db.insert("changesets", {...args, state: "open", rows: 0, invalid: 0});
      return {created: true, state: "open"};
    }
    if (old.author !== args.author || old.schemaGitSha !== args.schemaGitSha || old.baseEdition !== args.baseEdition ||
      old.expectedSeq !== args.expectedSeq) {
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
      json: v.optional(v.string()), expectedHeadRev: expected, expectedTail: v.optional(tailValue), ...optional,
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
      // A row that appends names the last position its author saw in the group, and takes a later one.
      if (row.expectedTail !== undefined && !(row.op === "put" && row.group !== undefined && row.ordinal > (row.expectedTail ?? -1))) {
        refused.push({kind: row.kind, key: row.key, issues: ["expectedTail: only a put placed after that position in a group names one"]});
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
        const same = ["op", "rev", "expectedHeadRev", "expectedTail", "group", "ordinal", "graphId"].every(f => old[f] === row[f]);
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

// What promotion does with one staged row. On top of `decide`: a row that appends lands only while the group
// still ends where its author saw it end. Two changesets planned from one tail would otherwise both take the next
// position, and the order of the paper would fall back to the key. `tails` remembers a group within one call;
// it is read only before anything is written, so it never holds a position this promotion made.
async function judge(ctx, row, head, tails) {
  const found = decide(row, head);
  if (found.action === "conflict") return {action: "conflict", conflict: conflict(row, found.actual)};
  if (found.action !== "write" || row.expectedTail === undefined || !tails) return found;
  const group = JSON.stringify([row.kind, row.group]);
  if (!tails.has(group)) tails.set(group, await tailOf(ctx, row.kind, row.group));
  if (tails.get(group) === row.expectedTail) return found;
  return {action: "conflict", conflict: {...conflict(row, headRev(head)), expectedTail: row.expectedTail, actualTail: tails.get(group)}};
}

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
    // A plan that names the sequence it was made at lands only on that sequence. Every promotion moves it, so any other
    // change since planning (a position that moved, a key that came or went, in any paper) refuses the whole changeset
    // before a row is checked or written. This is the one check that does not depend on what the rows say.
    if (cs.state === "sealed" && cs.expectedSeq !== undefined && cs.expectedSeq !== counter.value) {
      const found = {
        conflicts: [{kind: "changeset", key: changeset, expected: String(cs.expectedSeq), actual: String(counter.value)}],
        conflictCount: 1,
      };
      await ctx.db.patch("changesets", cs._id, {state: "conflicted", ...found});
      return {done: true, ok: false, ...found};
    }
    const staged = ctx.db.query("staged").withIndex("by_changeset", q => q.eq("changeset", changeset));

    if (cs.state === "sealed" && cs.rows <= chunk) {
      const conflicts = [], plan = [], tails = new Map();
      for (const row of await staged.collect()) {
        const head = await headOf(ctx, row.kind, row.key);
        const found = await judge(ctx, row, head, tails);
        if (found.action === "conflict") conflicts.push(found.conflict);
        if (found.action === "write") plan.push([row, head]);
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
    // Tails are compared while checking, when no page has been applied. While applying they have moved, by this
    // promotion's own rows and no one else's: `inFlight` keeps every other promotion out.
    const tails = cs.state === "checking" ? new Map() : null;
    for (const row of page.page) {
      const head = await headOf(ctx, row.kind, row.key);
      const found = await judge(ctx, row, head, tails);
      const {action} = found;
      if (cs.state === "checking") {
        if (action !== "conflict") continue;
        conflictCount++;
        if (conflicts.length < CONFLICTS_KEPT) conflicts.push(found.conflict);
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
    return cs && pick(cs, ["key", "author", "schemaGitSha", "baseEdition", "expectedSeq", "state", "rows", "invalid", "reservedSeq",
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
    return found.map(r => pick(r, ["op", "rev", "createdSeq", "supersededSeq", "changeset", "author", "group", "ordinal", "graphId"]));
  },
});

// The last position a live record holds in a group, so a pool appends to a paper's rows instead of renumbering them.
export const tail = query({
  args: {kind: v.string(), group: v.string()},
  handler: (ctx, {kind, group}) => tailOf(ctx, kind, group),
});

// The live records of one group in order. A plan reads it to append after the last, and to recognise a row
// without an id that the group already holds: such a row has no key of its own to be found by.
export const group = query({
  args: {kind: v.string(), group: v.string()},
  handler: async (ctx, {kind, group}) => {
    const found = await liveIn(ctx, kind, group).take(GROUP_LIMIT + 1);
    if (found.length > GROUP_LIMIT) throw Error(`Group ${group} holds more than ${GROUP_LIMIT} records`);
    return found.map(head => ({key: head.key, rev: head.rev, ordinal: head.ordinal ?? null}));
  },
});

// What a plan needs to name a new unnamed result in a paper that still holds `@ordinal` heads, without reading a body:
// each live head in order, with the content id its identity gives it (null for a result that has an id of its own, which
// the key itself says). A content id is a 12-digit hash of what the row is about, never a figure. A stage-scoped author
// may read this; it may not read bodies (lib/auth.js).
export const identities = query({
  args: {kind: v.string(), group: v.string()},
  handler: async (ctx, {kind, group}) => {
    const found = await liveIn(ctx, kind, group).take(GROUP_LIMIT + 1);
    if (found.length > GROUP_LIMIT) throw Error(`Group ${group} holds more than ${GROUP_LIMIT} records`);
    const named = key => {
      const tail = key.slice(key.indexOf("/") + 1);
      return !tail.startsWith(CONTENT_MARK) && !/^@\d+$/.test(tail);
    };
    const rows = await Promise.all(found.map(async head => {
      let contentId = null;
      if (!named(head.key)) {
        const body = await ctx.db.query("bodies").withIndex("by_rev", q => q.eq("rev", head.rev)).unique();
        if (!body) throw Error("No body for " + head.key);
        contentId = CONTENT_MARK + (await sha256(canonical(resultIdentity(JSON.parse(body.json))))).slice(0, 12);
      }
      return {key: head.key, rev: head.rev, ordinal: head.ordinal ?? null, contentId};
    }));
    return rows.sort((a, b) => (a.ordinal ?? 0) - (b.ordinal ?? 0));
  },
});

// The revision each body would be stored under. A client never canonicalises: two languages print 1e-7 two ways.
export const revs = query({
  args: {rows: v.array(v.string())},
  handler: (_ctx, {rows}) => Promise.all(rows.map(json => sha256(canonical(JSON.parse(json))))),
});

// Every live record of a kind, a page a call: what a shadow sync compares a dump with, to stage only what changed
// and to retire what the dump no longer holds. Pages are not one snapshot. A plan made from them is still safe,
// because every row it stages names the revision it saw, and promotion rejects the row if that has moved.
export const live = query({
  args: {kind: v.string(), paginationOpts: paginationOptsValidator},
  handler: async (ctx, {kind, paginationOpts}) => {
    const {page, isDone, continueCursor} = await ctx.db.query("heads")
      .withIndex("by_kind_key", q => q.eq("kind", kind)).paginate(paginationOpts);
    const rows = page.filter(head => head.status === "live").map(head => pick(head, ["key", "rev", "group", "ordinal", "graphId"]));
    return {rows, isDone, continueCursor};
  },
});

const shown = revision => revision && {
  ...pick(revision, ["op", "rev", "group", "ordinal", "graphId", "changeset", "author"]), seq: revision.createdSeq,
};

// A changeset for review, a page a call: each staged row beside the revision it replaces, or replaced. Before
// promotion that is the record as it stands now; afterwards it is the revision that was live just before the
// changeset's sequence, so the diff of a landed changeset does not move when later ones land. `landedSeq` is
// null for a row that promotion skipped because the record already held it.
export const review = query({
  args: {changeset: v.string(), paginationOpts: paginationOptsValidator},
  handler: async (ctx, {changeset, paginationOpts}) => {
    const cs = await byKey(ctx, changeset);
    if (!cs) throw Error("Unknown changeset");
    const {page, isDone, continueCursor} = await ctx.db.query("staged")
      .withIndex("by_changeset", q => q.eq("changeset", changeset)).paginate(paginationOpts);
    const at = cs.state === "promoted" ? cs.promotedSeq : null;
    const latest = (row, bound) => ctx.db.query("revisions")
      .withIndex("by_kind_key_seq", q => bound(q.eq("kind", row.kind).eq("key", row.key))).order("desc").first();
    const rows = await Promise.all(page.map(async row => {
      let before = await latest(row, q => at === null ? q : q.lte("createdSeq", at));
      let landedSeq = null;
      if (before && before.changeset === changeset) {
        landedSeq = before.createdSeq;
        before = await latest(row, q => q.lt("createdSeq", landedSeq));
      }
      return {
        ...pick(row, ["kind", "key", "op", "rev", "bytes", "expectedHeadRev", "expectedTail", "group", "ordinal", "graphId"]),
        landedSeq, before: shown(before && before.op === "put" ? before : null),
      };
    }));
    return {rows, isDone, continueCursor};
  },
});
