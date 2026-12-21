import { expect, test } from "bun:test";
import { sha256Hex } from "./client";
import { resultKey } from "./evidence";
import {
  contentId,
  contentResultKeys,
  indexKeysFollowHeads,
  legacyRekeys,
  ordinalKey,
  resultIdentity,
  resultKeyKind,
} from "./result-key";

const hr = (endpoint: string, value: number, extra: Record<string, unknown> = {}) => ({
  kind: "relative-effect",
  endpoint,
  population: "ITT",
  estimate: value,
  source: { location: "Table 2", text: "HR " + value },
  ...extra,
});

test("named rows keep their id; unnamed rows get a content key; the legacy key still reads", () => {
  const rows = [{ id: "os-hr", ...hr("Overall survival", 0.7) }, hr("PFS", 0.5)];
  const keys = contentResultKeys("123", rows);
  expect(keys[0]).toBe("123/os-hr");
  expect(keys[1]).toMatch(/^123\/~[0-9a-f]{12}$/);
  expect(keys.map(resultKeyKind)).toEqual(["named", "content"]);
  expect(resultKeyKind(ordinalKey("123", 4))).toBe("ordinal");
  expect(ordinalKey("123", 4)).toBe(resultKey("123", 4, ""));
});

test("identity ignores figures and annotations, so a correction updates the row in place", () => {
  const before = hr("PFS", 0.5);
  const corrected = hr("PFS", 0.52, { analysis: "ITT", scale: "log", confidenceInterval: { lower: 0.3, upper: 0.9 } });
  expect(contentId(corrected)).toBe(contentId(before));
  expect(contentResultKeys("1", [corrected])).toEqual(contentResultKeys("1", [before]));
  expect(contentId(hr("OS", 0.5))).not.toBe(contentId(before));
  expect(contentId({ ...before, source: { location: "Table 3" } })).not.toBe(contentId(before));
  expect(resultIdentity({ ...before, subgroup: { definition: "Stage III", prespecified: true } }).subgroup).toBe("Stage III");
});

test("an array shift does not move other rows' keys", () => {
  const rows = [hr("OS", 0.7), hr("PFS", 0.5), hr("DFS", 0.4), hr("EFS", 0.9)];
  const keys = contentResultKeys("9", rows);
  expect(contentResultKeys("9", rows.slice(1))).toEqual(keys.slice(1));
  expect(contentResultKeys("9", [hr("RFS", 0.3), ...rows]).slice(1)).toEqual(keys);
  // The old scheme moved every later row.
  expect(rows.map((_, i) => ordinalKey("9", i)).slice(1)).not.toEqual(rows.slice(1).map((_, i) => ordinalKey("9", i)));
});

test("siblings of one identity are numbered in order, even when identical", () => {
  const a = hr("PFS", 0.5);
  const keys = contentResultKeys("5", [a, hr("PFS", 0.6), { ...a }]);
  const base = keys[0];
  expect(keys).toEqual([base, base + ".2", base + ".3"]);
  expect(new Set(keys).size).toBe(3);
  // Enriching the second sibling does not rename it.
  expect(contentResultKeys("5", [a, hr("PFS", 0.6, { analysis: "ITT" }), a])).toEqual(keys);
});

test("an append never lands on a key the paper already holds", () => {
  const row = hr("PFS", 0.5);
  const [held] = contentResultKeys("5", [row]);
  expect(contentResultKeys("5", [row], [held])).toEqual([held + ".2"]);
  expect(contentResultKeys("5", [row, row], [held, held + ".2"])).toEqual([held + ".3", held + ".4"]);
});

test("a result id that looks like a generated key is refused", () => {
  expect(() => contentResultKeys("1", [{ id: "~abc", kind: "x" }])).toThrow("generated key");
  expect(() => contentResultKeys("1", [{ id: "@3", kind: "x" }])).toThrow("generated key");
});

test("a content key cannot collide with a named row of the same paper", () => {
  const unnamed = hr("PFS", 0.5);
  const id = contentId(unnamed);
  // An id can never start with the content mark, so equal tails are impossible. A named row simply keeps its own key.
  expect(contentResultKeys("1", [{ id: id.slice(1), ...unnamed }, unnamed])).toEqual(["1/" + id.slice(1), "1/" + id]);
});

test("legacy ordinal heads are paired with the unchanged content keys that replace them", () => {
  const rows = [hr("OS", 0.7), hr("PFS", 0.5), hr("DFS", 0.4)];
  const keys = contentResultKeys("9", rows);
  const rev = (r: unknown) => sha256Hex(JSON.stringify(r));
  const live = rows.map((r, i) => ({ key: ordinalKey("9", i), rev: rev(r), group: "9" }));
  // The middle row was edited, so only the unchanged two pair up.
  const desired = rows.map((r, i) => ({ key: keys[i], rev: i === 1 ? "edited" : rev(r), group: "9" }));
  expect(legacyRekeys(live, desired)).toEqual([
    { from: "9/@0", to: keys[0] },
    { from: "9/@2", to: keys[2] },
  ]);
  // A named head and an already-migrated content head are never rekeyed.
  expect(legacyRekeys([{ key: "9/os-hr", rev: rev(rows[0]), group: "9" }], desired)).toEqual([]);
  expect(legacyRekeys([{ key: keys[0], rev: rev(rows[0]), group: "9" }], desired)).toEqual([]);
});

const proportion = (groups: Record<string, unknown>[], extra: Record<string, unknown> = {}) => ({
  kind: "observed-proportion",
  endpoint: "Response",
  population: "ITT",
  groups,
  source: { location: "Table 3", text: "A 1/3, B 2/4" },
  ...extra,
});

test("a correction inside a nested measurement does not rename the row", () => {
  const before = proportion([
    { group: "A", numerator: 1, denominator: 3, percent: 33.3 },
    { group: "B", numerator: 2, denominator: 4, confidenceInterval: { lower: 1, upper: 9 } },
  ]);
  const key = contentId(before);
  // The numerator of the first arm was misread: 1 → 2. Every other nested figure changes too.
  const corrected = proportion([
    { group: "A", numerator: 2, denominator: 3, percent: 66.7, counts: { events: 2 }, summary: "2/3" },
    { group: "B", numerator: 2, denominator: 5, rate: 0.4, n: 5 },
  ]);
  expect(contentId(corrected)).toBe(key);
  expect(contentResultKeys("1", [corrected])).toEqual(contentResultKeys("1", [before]));
  // Only the arm labels remain in the identity.
  expect(resultIdentity(corrected).groups).toEqual(["A", "B"]);
  // The label of an arm, the arms present and their order are what the row is about.
  expect(contentId(proportion([{ group: "A" }, { group: "C" }]))).not.toBe(key);
  expect(contentId(proportion([{ group: "B" }, { group: "A" }]))).not.toBe(key);
  expect(contentId(proportion([{ group: "A" }]))).not.toBe(key);
  // Plain string arms (277 corpus rows) are labels already.
  expect(resultIdentity(proportion(["A", "B"]) as Record<string, unknown>).groups).toEqual(["A", "B"]);
});

test("a landmark is identified by its value and unit, and a subgroup by its definition alone", () => {
  const landmark = (value: number, extra: Record<string, unknown> = {}) =>
    hr("OS", 0.7, { landmark: { value, unit: "months", ...extra } });
  expect(contentId(landmark(24, { rate: 0.5 }))).toBe(contentId(landmark(24)));
  expect(contentId(landmark(36))).not.toBe(contentId(landmark(24)));
  const sub = (extra: Record<string, unknown>) => hr("OS", 0.7, { subgroup: { definition: "Stage III", ...extra } });
  expect(contentId(sub({ prespecified: true, n: 120, formedAt: "baseline" }))).toBe(contentId(sub({})));
  expect(contentId(hr("OS", 0.7, { subgroup: { definition: "Stage IV" } }))).not.toBe(contentId(sub({})));
});

test("a missing subgroup definition, or a field of the wrong type, never reaches the hash as undefined", () => {
  const plain = hr("OS", 0.7);
  for (const subgroup of [{}, { prespecified: true }, { definition: undefined }, { definition: "" }, { definition: 3 }, null, "", []]) {
    const row = { ...plain, subgroup } as Record<string, unknown>;
    expect(() => contentId(row)).not.toThrow();
    expect(resultIdentity(row)).not.toHaveProperty("subgroup");
    expect(contentId(row)).toBe(contentId(plain));
  }
  // A subgroup written as a bare string still names itself.
  expect(resultIdentity({ ...plain, subgroup: "Stage III" }).subgroup).toBe("Stage III");
  // A measurement leaking into a label field is left out, not hashed whole.
  expect(contentId({ ...plain, timepoint: { weeks: 12 }, dose: 5 } as Record<string, unknown>)).toBe(contentId(plain));
  // No identity value is ever undefined, so canonical() accepts every one of them.
  for (const value of Object.values(resultIdentity({ ...plain, groups: [{}, { group: "A" }], landmark: {} }))) {
    expect(value).not.toBeUndefined();
  }
});

test("two named rows with one id in a paper are refused, not silently merged", () => {
  const rows = [{ id: "os-hr", ...hr("OS", 0.7) }, hr("PFS", 0.5), { id: "os-hr", ...hr("OS", 0.8) }];
  expect(() => contentResultKeys("77", rows)).toThrow(/Duplicate result id os-hr in 77 \(rows 0 and 2\)/);
  // The same id in different papers is fine.
  expect(contentResultKeys("78", [rows[0]])).toEqual(["78/os-hr"]);
});

test("an index that skipped the evidence sync follows the unchanged legacy heads, and only those", () => {
  const rows = [hr("OS", 0.7), hr("PFS", 0.5), hr("DFS", 0.4)];
  const keys = contentResultKeys("9", rows);
  const rev = (r: unknown) => sha256Hex(JSON.stringify(r));
  const index = rows.map((r, i) => ({ kind: "paper-result", key: keys[i], group: "9", rev: rev(r), endpointCodeFrom: "review" }));
  const live = rows.map((r, i) => ({ key: ordinalKey("9", i), rev: i === 1 ? "older-body" : rev(r), group: "9" }));
  const { index: followed, aliased } = indexKeysFollowHeads(index, live);
  // The first and last rows still match their legacy heads. The middle head holds an older body, so its index row waits.
  expect(followed.map(r => r.key)).toEqual(["9/@0", keys[1], "9/@2"]);
  expect(aliased).toBe(2);
  expect(followed.every(r => r.endpointCodeFrom === "review")).toBe(true);
  // A named row, a non-result row, and a content key that already has a live head are untouched.
  const mixed = [{ kind: "entity", key: keys[0], rev: rev(rows[0]), group: "9" }, ...index];
  expect(indexKeysFollowHeads(mixed, live).index[0].key).toBe(keys[0]);
  expect(indexKeysFollowHeads(index, [{ key: keys[0], rev: rev(rows[0]), group: "9" }, ...live]).index[0].key).toBe(keys[0]);
  // With nothing live (the first sync after a clean start) every key is its own content key.
  expect(indexKeysFollowHeads(index, []).index).toEqual(index);
});
