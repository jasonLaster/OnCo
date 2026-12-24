// node --test packages/convex-mirror/test/reader-feedback.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import {
  CLIENT_MAX_PER_WINDOW,
  FIELD_LIMITS,
  GLOBAL_MAX_PER_WINDOW,
  NOTE_MAX_LEN,
  RATE_LIMIT_WINDOW_MS,
  handleSubmitFeedback,
  prepareFeedbackSubmission,
} from "../convex/lib/readerFeedback.js";

function createFakeDb() {
  const rows = [];
  let reads = 0;
  let seq = 1;
  return {
    rows,
    get reads() {
      return reads;
    },
    resetReads() {
      reads = 0;
    },
    async insert(table, doc) {
      assert.equal(table, "readerFeedback");
      const id = `rf_${seq++}`;
      rows.push({ _id: id, ...doc });
      return id;
    },
    query(table) {
      assert.equal(table, "readerFeedback");
      return {
        withIndex(indexName, rangeFn) {
          const filters = {};
          const builder = {
            eq(field, val) {
              filters.eq = [field, val];
              return builder;
            },
            gte(field, val) {
              filters.gte = [field, val];
              return builder;
            },
          };
          if (rangeFn) rangeFn(builder);
          return {
            async take(n) {
              let matched = rows.slice();
              if (filters.eq) {
                const [f, v] = filters.eq;
                matched = matched.filter(r => r[f] === v);
              }
              if (filters.gte) {
                const [f, v] = filters.gte;
                matched = matched.filter(r => r[f] >= v);
              }
              matched.sort((a, b) => a.createdAt - b.createdAt);
              const sliced = matched.slice(0, n);
              reads += sliced.length;
              return sliced;
            },
          };
        },
      };
    },
  };
}

test("honeypot silently returns { ok: true, accepted: false } with 0 DB reads and 0 writes", async () => {
  const db = createFakeDb();
  const res = await handleSubmitFeedback(
    { db },
    {
      category: "wrong-figure",
      note: "This looks like a bot filling out the hidden website field.",
      website: "https://spam.example",
      clientKey: "bot-1",
    },
    1_700_000_000_000,
  );
  assert.deepEqual(res, { ok: true, accepted: false });
  assert.equal(db.rows.length, 0);
  assert.equal(db.reads, 0);
});

test("validates note length limits and category allowlist before touching the DB", async () => {
  const db = createFakeDb();
  const tooShort = await handleSubmitFeedback({ db }, { category: "other", note: "  hi " });
  assert.equal(tooShort.ok, false);
  assert.equal(tooShort.code, "validation");

  const tooLong = await handleSubmitFeedback({ db }, { category: "other", note: "a".repeat(NOTE_MAX_LEN + 1) });
  assert.equal(tooLong.ok, false);
  assert.equal(tooLong.code, "validation");

  const badCategory = await handleSubmitFeedback({ db }, { category: "not-a-category", note: "Valid length note" });
  assert.equal(badCategory.ok, false);
  assert.equal(badCategory.code, "validation");

  assert.equal(db.rows.length, 0);
  assert.equal(db.reads, 0);
});

test("truncates context fields to server caps and never stores PII/contact fields", () => {
  const prepared = prepareFeedbackSubmission(
    {
      category: "missing-source",
      note: "  Source link is missing for this row.  ",
      clientKey: "client_abc-123!@#",
      pageUrl: "https://onco.jlast.io/trials/impower110?" + "x".repeat(600),
      displayedValue: "v".repeat(700),
      quote: "q".repeat(1200),
      // Extra fields that must never be stored
      name: "Jane Doe",
      email: "jane@example.com",
      phone: "555-1234",
      ip: "1.2.3.4",
      userAgent: "Mozilla/5.0",
    },
    1_700_000_000_000,
  );
  assert.equal(prepared.kind, "valid");
  assert.equal(prepared.doc.note, "Source link is missing for this row.");
  assert.equal(prepared.doc.clientBucket, "client_abc-123");
  assert.equal(prepared.doc.pageUrl.length, FIELD_LIMITS.pageUrl);
  assert.equal(prepared.doc.displayedValue.length, FIELD_LIMITS.displayedValue);
  assert.equal(prepared.doc.quote.length, FIELD_LIMITS.quote);
  for (const forbidden of ["name", "email", "phone", "ip", "userAgent"]) {
    assert.equal(forbidden in prepared.doc, false, `must not persist ${forbidden}`);
  }
});

test("enforces per-client hourly rate limit (5/hr) and allows after window expires", async () => {
  const db = createFakeDb();
  const t0 = 1_700_000_000_000;
  for (let i = 0; i < CLIENT_MAX_PER_WINDOW; i++) {
    const res = await handleSubmitFeedback(
      { db },
      { category: "wrong-figure", note: `Feedback note #${i + 1}`, clientKey: "reader-A" },
      t0 + i * 1000,
    );
    assert.equal(res.ok, true);
    assert.equal(res.accepted, true);
  }

  const blocked = await handleSubmitFeedback(
    { db },
    { category: "wrong-figure", note: "6th note inside window", clientKey: "reader-A" },
    t0 + 10_000,
  );
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, "rate_limited");
  assert.ok(blocked.retryAfterSec >= 60);

  // Different client can still submit
  const otherClient = await handleSubmitFeedback(
    { db },
    { category: "other", note: "Note from another reader", clientKey: "reader-B" },
    t0 + 10_000,
  );
  assert.equal(otherClient.ok, true);
  assert.equal(otherClient.accepted, true);

  // Original client allowed once window elapses
  const afterWindow = await handleSubmitFeedback(
    { db },
    { category: "wrong-figure", note: "Note after window expired", clientKey: "reader-A" },
    t0 + RATE_LIMIT_WINDOW_MS + 1,
  );
  assert.equal(afterWindow.ok, true);
  assert.equal(afterWindow.accepted, true);
});

test("enforces global hourly safety cap (60/hr) with bounded reads", async () => {
  const db = createFakeDb();
  const t0 = 1_700_000_000_000;
  for (let i = 0; i < GLOBAL_MAX_PER_WINDOW; i++) {
    const res = await handleSubmitFeedback(
      { db },
      { category: "confusing-wording", note: `Global note #${i + 1}`, clientKey: `reader-${i}` },
      t0 + i * 100,
    );
    assert.equal(res.ok, true);
    assert.equal(res.accepted, true);
  }

  db.resetReads();
  const blocked = await handleSubmitFeedback(
    { db },
    { category: "other", note: "Global cap exceeded note", clientKey: "fresh-reader" },
    t0 + 10_000,
  );
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, "rate_limited");
  assert.ok(db.reads <= GLOBAL_MAX_PER_WINDOW);
});
