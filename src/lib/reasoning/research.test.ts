import { describe, expect, it } from "vitest";
import { COLLECTIONS, GRAPH_SCHEMAS } from "../../../packages/convex-mirror/convex/graphSchema.js";
import { KINDS } from "../../../packages/convex-mirror/convex/kinds.js";
import { sandbox } from "../../../packages/convex-mirror/src/research-sandbox";
import { checkResearchBook, researchByEntity, researchDigest, validateResearch, verifyResearchCapture } from "./research-admission";
import {
  DIMENSIONS, endOfPeriod, ResearchNodeSchema, ResearchSourceSchema, type Bet, type Hypothesis,
  type Observation, type ResearchNode, type ResearchRow, type ResearchSource, type Update,
} from "./research-schema";
import { researchAsOf } from "./research";

// Synthetic sources only. The editorial book lives in a private Convex deployment.
const date = "2025-06-05";
const time = date + "T11:00:00Z";
function source(key: string, medium: ResearchSource["medium"] = "paper"): ResearchSource {
  return {
    title: key, medium, url: "https://original.example/" + key, published: "2025-01-02", fetchedAt: time,
    publisher: "Test editor", verifier: "Reader", location: "Line 2", access: "full-primary", method: "verbatim",
    span: "A primary observation", artifactSha256: key.length.toString(16).padStart(64, "0"), spanSha256: "0".repeat(64),
  };
}
const row = (node: ResearchNode, knownAt = time): ResearchRow => ({ node, knownAt });
function bet(): Bet {
  return {
    kind: "bet", id: "research:bet", title: "Two routes", scope: "One product", refs: [], question: "Does it work?",
    indication: "intended", watch: ["A result"], owner: { role: "editorial", name: "Editors" },
    routes: ["first", "second"].map(name => ({ id: "research:" + name, name })),
    gates: DIMENSIONS.map(dimension => ({ id: "research:" + dimension, dimension, test: dimension })),
  };
}
function gate(i: number, product: string, route = "first"): Observation {
  const key = product + "-" + i;
  const design: Observation["design"] = i === 4 ? { kind: "capital", parties: "Two firms", status: "closed" } :
    i === 3 ? { kind: "manufacturing", population: "Same group", method: "Head to head" } :
    { kind: "clinical", phase: "Comparative", design: "randomized", comparator: "Control", population: "Same group",
      endpoint: "Test", analysis: "Specified", timeOrigin: "Entry", followUp: "Fixed" };
  const s = source(key, i === 4 ? "filing" : i === 3 ? "register" : "paper");
  s.artifactSha256 = Buffer.from(key).toString("hex").padStart(64,"0");
  return { kind: "observation", id: "research:" + key, product, indication: "intended", subject: "intended", group: key,
    source: s, design, finding: "Fact", limitation: "One study",
    lines: [{ target: "research:" + DIMENSIONS[i], route: "research:" + route, relation: "supports", reason: "Direct test" }] };
}
function hypothesis(): Hypothesis {
  return {
    kind: "hypothesis", id: "research:statement", caseId: "research:topic", title: "A claim", scope: "One dataset", refs: [],
    speechAct: "directional-forecast", modality: "hedged", scorability: "unscorable-unbounded",
    attribution: { speaker: { id: "iris", name: "Iris" }, source: source("claim", "essay") },
    statement: "It could improve", test: "Check", trigger: "A comparison",
    claims: [{ id: "research:premise", role: "premise", test: "benchmark", statement: "Metric improves", subject: "set" },
      { id: "research:inference", role: "attributed", test: "benchmark", statement: "Transfers", subject: "set",
        premises: ["research:premise"] }],
  };
}
function observation(): Observation {
  return { kind: "observation", id: "research:study", subject: "set", group: "one-study", source: source("test-study"),
    design: { kind: "benchmark", evaluation: "Held out", comparator: "Old system", metric: "Accuracy" },
    finding: "Better", limitation: "One test", lines: [{ target: "research:premise", relation: "supports", reason: "Measured" },
      { target: "research:inference", relation: "indirect", reason: "Different tasks",
        bridge: { carries: "direction-only", gaps: ["dataset"], warrant: "Shared task" } }] };
}
const validated = (...nodes: ResearchNode[]) => {
  const rows = nodes.map(n => row(n));
  validateResearch(rows);
  return researchAsOf(rows, date, "edition");
};

describe("research admission and the clinical boundary", () => {
  it("keeps research nodes, observations and citations out of every clinical registry", async () => {
    const kinds = new Set([...Object.keys(GRAPH_SCHEMAS), ...Object.keys(KINDS), ...Object.values(COLLECTIONS)]);
    for (const n of [bet(), hypothesis(), observation(), gate(4, "sample"), ...(await sandbox()).rows.map(r => r.node)]) {
      expect(kinds.has(n.kind)).toBe(false);
      for (const schema of Object.values(GRAPH_SCHEMAS)) expect(schema.safeParse(n).success).toBe(false);
      for (const kind of Object.values(KINDS)) expect(kind.normal(n)).toBeNull();
    }
    expect(ResearchNodeSchema.safeParse({ ...hypothesis(), id: "clinical-id" }).success).toBe(false);
    expect(ResearchNodeSchema.safeParse({ ...observation(), grade: "high" }).success).toBe(false);
  });

  it("requires an exact external identity without adding a backlink", () => {
    const b = bet();
    const entity = { id: "one", name: "Subject", kind: "technology" as const };
    b.refs.push({ ...entity });
    expect(researchByEntity([b], () => entity).get("one")).toEqual([b.id]);
    expect(Object.keys(entity)).toHaveLength(3);
    expect(() => researchByEntity([b], () => undefined)).toThrow("Unknown catalogue");
    expect(() => researchByEntity([b], () => ({ ...entity, kind: "drug" }))).toThrow("Unknown catalogue");
    expect(() => researchByEntity([b], () => ({ ...entity, name: "Other" }))).toThrow("Unknown catalogue");
  });

  it("pins bytes and exact text separately, including punctuation and whitespace", async () => {
    const bytes = new TextEncoder().encode("A…\n B");
    const s = { ...source("a"), span: "A…", spanSha256: await researchDigest("A…"), artifactSha256: await researchDigest(bytes) };
    await verifyResearchCapture(s, bytes);
    await expect(verifyResearchCapture(s, bytes.slice(1))).rejects.toThrow("bytes");
    await expect(verifyResearchCapture({ ...s, span: "A..." }, bytes)).rejects.toThrow("span");
    await expect(verifyResearchCapture({ ...s, span: "A...", spanSha256: await researchDigest("A...") }, bytes)).rejects.toThrow("not present");
    await expect(verifyResearchCapture({ ...s, method: "visual-transcription", medium: "slide" }, bytes)).rejects.toThrow("slide image");
  });

  it("cannot borrow a nested quotation or another abstract in a response", async () => {
    const url = "https://x.com/sample/status/1", published = "2025-01-02T03:00:00Z", span = "Nested statement";
    const tweet = { url, text: "Different", created_at: published, quote: { text: span } };
    const bytes = new TextEncoder().encode(JSON.stringify({ tweet }));
    const s: ResearchSource = { ...source("post", "post"), url, published, span,
      spanSha256: await researchDigest(span), artifactSha256: await researchDigest(bytes) };
    await expect(verifyResearchCapture(s, bytes)).rejects.toThrow("author text");
    await expect(verifyResearchCapture({ ...s, medium: "paper", url: "https://pubmed.ncbi.nlm.nih.gov/1/",
      access: "abstract-only" }, bytes)).rejects.toThrow("abstract");
  });

  it("binds an essay to the public byline, date, URL and exact text inside a paragraph", async () => {
    const base = source("A title", "essay");
    const post = { title: base.title, canonical_url: base.url, post_date: base.published, audience: "everyone",
      publishedBylines: [{ name: "Iris" }], description: "Preview only",
      body_html: '<p>Keep <em>these</em> words.</p><p>Next.</p><a href="private">Link</a><script>secret</script>' };
    async function check(span: string, name = "Iris", changes = {}) {
      const bytes = new TextEncoder().encode(JSON.stringify({ ...post, ...changes }));
      return verifyResearchCapture({ ...base, format: "substack-post", span, spanSha256: await researchDigest(span),
        artifactSha256: await researchDigest(bytes) }, bytes, name);
    }
    await check("Keep these words.");
    for (const span of ["Keep those words.", "Preview only", "words.Next.", "private", "secret"]) {
      await expect(check(span)).rejects.toThrow("body text");
    }
    await expect(check("Keep", "Another author")).rejects.toThrow("byline");
    for (const changes of [{ audience: "only_paid" }, { canonical_url: "https://other.example" }, { post_date: date }]) {
      await expect(check("Keep", "Iris", changes)).rejects.toThrow("publisher post");
    }
  });

  it("does not mix editorial and fictional books or allow insecure sources", () => {
    expect(() => checkResearchBook(hypothesis(), "editorial")).toThrow("separate");
    const h = hypothesis();
    h.attribution.source.url = "https://example.org/statement";
    expect(() => checkResearchBook(h, "sandbox")).toThrow("separate");
    for (const url of ["", "not a URL", "http://example.org", "javascript:void(0)", "https://user@example.org", "https://localhost"]) {
      expect(ResearchSourceSchema.safeParse({ ...source("bad"), url }).success).toBe(false);
    }
  });

  it("rejects cycles, duplicate keys, forward references and commentary promoted to evidence", () => {
    const h = hypothesis(), o = observation();
    expect(() => validated(h, h)).toThrow("Duplicate");
    expect(() => validated(o, h)).toThrow("forward");
    expect(() => validated(h, { ...o, source: source("opinion", "post") })).toThrow("Commentary");
    expect(() => validated(h, { ...o, source: { ...o.source, access: "preview-excerpt" } })).toThrow("Commentary");
    expect(() => validated(h, { ...o, source: h.attribution.source })).toThrow("Commentary");
    o.lines[0].target = "research:absent";
    expect(() => validated(h, o)).toThrow("Unknown research");
    h.claims[0].premises = ["research:inference"];
    expect(() => validated(h)).toThrow("Premises");
  });

  it("distinguishes a reporter from the author and a conditional from a hypothetical scenario", () => {
    const h = hypothesis();
    h.attribution.source.access = "secondary-summary";
    expect(() => validated(h)).toThrow("reporter");
    h.attribution.reportedBy = { id: "reed", name: "Reed" };
    expect(validated(h).leaderboard[0]).toMatchObject({ name: "Iris", total: 0, rank: null });
    h.speechAct = "hypothetical-scenario";
    expect(() => validated(h)).toThrow("hypothetical scope");
    h.modality = "hypothetical";
    expect(validated(h).statements[0].forecast).toBe("unscored");
    const o = observation();
    o.lines = [{ target: "research:inference", relation: "supports", reason: "Treat it as observed" }];
    expect(() => validated(h, o)).toThrow("hypothetical");
  });

  it("keeps a scoped search from deciding a claim", () => {
    const h = hypothesis(), o = observation();
    o.design = { kind: "search", query: "Topic", coverage: "partial", hits: 0, pages: 1 };
    o.source.medium = "search";
    o.lines = [o.lines[0]];
    expect(() => validated(h, o)).toThrow("context");
    o.lines[0].relation = "context";
    expect(validated(h, o).statements[0].atoms[0].status).toBe("untested");
  });
});

describe("a route must meet all five tests in one product and indication", () => {
  const whole = (product = "one") => DIMENSIONS.map((_, i) => gate(i, product));

  it("keeps proposals open until a single product clears the route", () => {
    const b = bet();
    expect(validated(b).bets[0].status).toBe("open");
    expect(validated(b, ...whole()).bets[0].routes[0].demonstrated).toEqual(["one"]);
    const split = [...whole().slice(0, 3), ...whole("two").slice(3)];
    expect(validated(b, ...split).bets[0].status).toBe("open");
    const routes = [...whole().slice(0, 3), gate(3, "two", "second"), gate(4, "two", "second")];
    expect(validated(b, ...routes).bets[0].status).toBe("open");
    expect(() => validated(b, gate(0, "one"), gate(1, "one", "second"))).toThrow("across routes");
    expect(() => validated({ ...b, gates: b.gates.slice(1) })).toThrow();
  });

  it("keeps a safety stop on its own product and never closes the other route", () => {
    const stop = gate(2, "one");
    stop.lines[0].relation = "stop";
    const result = validated(bet(), ...whole().filter((_, i) => i !== 2), stop).bets[0];
    expect(result.routes.map(r => r.status)).toEqual(["stopped", "open"]);
    expect(result.status).toBe("open");
    const sibling = validated(bet(), stop, ...whole("two")).bets[0];
    expect(sibling.routes[0].demonstrated).toEqual(["two"]);
    expect(sibling.routes[0].gates[2].status).toBe("varies");
    expect(sibling.routes[0].gates[2].byProduct.map(p => p.status)).toEqual(["stopped", "cleared"]);
    stop.lines[0].target = "research:technical";
    expect(() => validated(bet(), stop)).toThrow("safety only");
  });

  it("never treats an animal observation, a deal or a single-arm result as comparative benefit", () => {
    const o = gate(1, "one");
    o.design = { kind: "preclinical", host: "Animal", model: "Model", readout: "Endpoint" };
    expect(() => validated(bet(), o)).toThrow("Design");
    const deal = gate(4, "two");
    deal.lines[0].target = "research:clinical-safety";
    expect(() => validated(bet(), deal)).toThrow("Capital");
    const single = gate(1, "one");
    if (single.design.kind === "clinical") single.design.design = "single-arm";
    expect(() => validated(bet(), single)).toThrow("randomized comparator");
  });

  it("exposes the exact missing inference and can remove it without removing the source", () => {
    const o = gate(0, "one");
    o.indication = "adjacent";
    expect(() => validated(bet(), o)).toThrow("indication");
    o.lines[0].relation = "indirect";
    expect(() => validated(bet(), o)).toThrow("bridge");
    o.lines[0].bridge = { gaps: ["target"], carries: "mechanism", warrant: "Same route" };
    expect(() => validated(bet(), o)).toThrow("indication gap");
    o.lines[0].bridge.gaps.push("indication");
    expect(validated(bet(), o).bets[0].routes[0].gates[0].status).toBe("indirect");
    const without = researchAsOf([row(bet()), row(o)], date, "edition", { omitBridgeFrom: o.id });
    expect(without.bets[0].routes[0].gates[0].status).toBe("open");
    expect(without.observations[0]).toEqual(o);
    expect(o.lines[0].bridge).toBeDefined();
  });

  it("cannot swap the payment at signing with the maximum", () => {
    const deal = gate(4, "sample");
    deal.source.span = "Up to $5.00 billion, with an upfront payment of $1.00 billion.";
    deal.design = { kind: "capital", status: "announced", parties: "Buyer and seller", upfrontUsdBn: 1, maximumUsdBn: 5 };
    deal.lines[0].relation = "context";
    expect(validated(bet(), deal).bets[0].routes[0].gates[4].status).toBe("open");
    deal.design.upfrontUsdBn = 5;
    expect(() => validated(bet(), deal)).toThrow("contingent");
  });
});

describe("measurements, independence and replay", () => {
  it("preserves versions and units, never synthesizing a numerator or blending estimates", () => {
    const h = hypothesis(), o = observation();
    const measure = { metric: "control", unit: "percent", value: 48, analysis: "primary", population: "Group", timeOrigin: "Entry" };
    h.claims = [{ ...h.claims[0], test: "descriptive", expected: measure }];
    o.source.span = "48% using the primary assessment and 71% using the post hoc method.";
    o.lines = [o.lines[0]];
    o.design = { kind: "clinical", phase: "Pilot", design: "single-arm", population: "Group", timeOrigin: "Entry",
      endpoint: "Control", analysis: "primary", followUp: "One year" };
    o.measure = { ...measure };
    expect(validated(h, o).statements[0].atoms[0].status).toBe("supported");
    for (const edit of [{ analysis: "post-hoc" }, { value: 71 }, { value: 8 }, { population: "Subset" },
      { unit: "days" }, { timeOrigin: "Other" }, { numerator: 12 }]) {
      expect(() => validated(h, { ...o, measure: { ...measure, ...edit } })).toThrow();
    }
    o.lines[0].relation = "disputes";
    expect(() => validated(h, o)).toThrow("Numeric direction");
  });

  it("counts a study once and preserves the earlier cut until its replacement is public", () => {
    const h = hypothesis(), o = observation();
    const other = { ...o, id: "research:other" };
    expect(validated(h, o, other).groups).toEqual([o.group]);
    expect(() => validated(h, o, { ...other, group: "claimed-replication" })).toThrow("twice");
    const later: Observation = { ...other, supersedes: o.id, source: { ...o.source, published: "2025-03-02" } };
    const rows = [row(h), row(o), row(later)];
    validateResearch(rows);
    const then = researchAsOf(rows, "2025-03-01", "public");
    expect(then.observations.map(n => n.id)).toEqual([o.id]);
    expect(then.inactive.size).toBe(0);
    const now = researchAsOf(rows, "2025-03-02", "public");
    expect(now.inactive.has(o.id)).toBe(true);
    expect(now.statements[0].atoms[0].links.map(e => e.observation.id)).toEqual([later.id]);
    later.source.published = "2024";
    expect(() => validateResearch(rows)).toThrow("Backdated");
  });

  it("withdraws all readings of one capture while retaining a separate study update", () => {
    const h = hypothesis(), o = observation(), other = { ...o, id: "research:second-reading" };
    const later: Observation = { ...o, id: "research:follow-up", source: source("new-follow-up") };
    const withdrawal: Update = { kind: "update", action: "evidence-withdrawn", id: "research:erratum", actor: "publisher",
      target: o.id, note: "Erratum", source: { ...source("notice"), published: "2025-04-01" } };
    const view = validated(h, o, other, later, withdrawal);
    expect(view.inactive).toEqual(new Set([o.id, other.id]));
    expect(view.statements[0].atoms[0].links.map(l => l.observation.id)).toEqual([later.id]);
    expect(() => validated(h, o, withdrawal, other)).toThrow("withdrawn");
    const earlier = researchAsOf([row(h), row(o), row(other), row(later), row(withdrawal)], "2025-03-30", "public");
    expect(earlier.inactive.size).toBe(0);
  });

  it("distinguishes publication, capture, review and the date of the event", () => {
    const h = hypothesis(), o = observation();
    h.attribution.source.published = "2024";
    o.effective = "2024";
    o.source.published = "2025-02";
    const rows = [row(h), row(o)];
    validateResearch(rows);
    expect(researchAsOf(rows, "2024-01-01", "public").statements).toHaveLength(0);
    expect(researchAsOf(rows, "2024-12-31", "public").statements).toHaveLength(1);
    expect(researchAsOf(rows, "2025-02-27", "public").observations).toHaveLength(0);
    expect(researchAsOf(rows, "2025-02-28", "public").observations).toHaveLength(1);
    expect(researchAsOf(rows, "2025-06-05T10:59:59Z", "edition").statements).toHaveLength(0);
    expect(researchAsOf(rows, time, "edition").observations).toHaveLength(1);
    expect(endOfPeriod("2024-02")).toBe(endOfPeriod("2024-02-29"));
    expect(() => researchAsOf(rows, "2025-02-29", "public")).toThrow("Invalid replay");
    expect(() => validateResearch([row(h, "2026-02-31T12:00:00Z")])).toThrow("clock");
    expect(() => validateResearch([row(h, "2025-05-01T11:00:00Z")])).toThrow("clock");
    h.attribution.source.published = null;
    expect(researchAsOf(rows, date, "public").statements).toHaveLength(0);
    expect(researchAsOf(rows, date, "edition").statements).toHaveLength(1);
    o.effective = "2025-03";
    expect(() => validated(h, o)).toThrow("Event follows");
  });

  it("keeps the speaker's later qualification separate from a reviewer objection", () => {
    const h = hypothesis(), o = observation();
    const revision: Update = { kind: "update", action: "author-qualified", actor: "primary-author", note: "Qualification",
      id: "research:later", target: h.id, attribution: { speaker: h.attribution.speaker,
        source: { ...source("preview", "essay"), published: "2025-05-01", access: "preview-excerpt" } } };
    const doubt: Update = { kind: "update", id: "research:doubt", target: "research:inference", note: "Concern",
      action: "defeater-opened", actor: "editor", basis: o.id, attack: "undercutting" };
    const rows = [row(h), row(o), row(revision), row(doubt)];
    validateResearch(rows);
    expect(researchAsOf(rows, "2025-04-30", "public").updates).toHaveLength(0);
    expect(researchAsOf(rows, "2025-05-01", "public").updates).toEqual([revision]);
    expect(researchAsOf(rows, date, "edition").statements[0].atoms[1].status).toBe("contested");
    expect(researchAsOf(rows, date, "edition", { resolveDoubt: doubt.id }).statements[0].atoms[1].status).toBe("indirect");
    revision.attribution.speaker = { id: "other", name: "Other" };
    expect(() => validateResearch(rows)).toThrow("original speaker");
  });
});

describe("forecast scoring", () => {
  async function firstRound() {
    const { rows } = await sandbox();
    return { rows, h: rows[0].node as Hypothesis, o: rows[3].node as Observation, u: rows[4].node as Extract<Update, { action: "adjudicated" }> };
  }

  it("ties share rank and unreviewed, overdue and undated calls never change the denominator", async () => {
    const { rows } = await firstRound();
    validateResearch(rows);
    const scores = (day: string) => researchAsOf(rows, day, "edition").leaderboard;
    expect(scores("2026-01-19")[0]).toMatchObject({ rank: null, pending: 1, total: 0 });
    expect(scores("2026-01-21T12:00:00Z")[0]).toMatchObject({ rank: null, unresolved: 1, total: 0 });
    expect(scores("2026-01-21").map(r => r.rank)).toEqual([1, 1, 3]);
    expect(scores("2026-05-06").map(r => [r.met, r.total, r.pending, r.unresolved])).toEqual([
      [3, 3, 1, 1], [2, 3, 1, 1], [1, 3, 1, 1],
    ]);
    expect(validated(hypothesis()).leaderboard[0]).toMatchObject({ rank: null, unscored: 1, total: 0 });
  });

  it("won't rank a factual check or a forecast with a manufactured deadline, criterion, source or speaker", async () => {
    const { h } = await firstRound();
    const c = h.contract!;
    for (const contract of [{ ...c, deadline: "2026-01-19" }, { ...c, threshold: 1 }, { ...c, unit: "files" },
      { ...c, comparison: "at-most" }, { ...c, resolver: h.attribution.source.url }, undefined]) {
      expect(ResearchNodeSchema.safeParse({ ...h, contract }).success).toBe(false);
    }
    for (const edit of [{ speechAct: "factual-snapshot" }, { modality: "conditional" }, { supersedes: "research:yesterday" },
      { attribution: { ...h.attribution, reportedBy: { id: "oak", name: "Oak" } } },
      { attribution: { ...h.attribution, source: { ...h.attribution.source, access: "preview-excerpt" } } }]) {
      expect(ResearchNodeSchema.safeParse({ ...h, ...edit }).success).toBe(false);
    }
  });

  it("rejects repeated forecasts, changed names and retroactive admission", async () => {
    const { rows, h } = await firstRound();
    const copy: Hypothesis = { ...h, id: "research:copy", claims: [{ ...h.claims[0], id: "research:second-call" }] };
    expect(() => validateResearch([rows[0], row(copy, rows[0].knownAt)])).toThrow("repeated forecast");
    copy.attribution = { ...h.attribution, speaker: { id: h.attribution.speaker.id, name: "A different person" } };
    expect(() => validateResearch([rows[0], row(copy, rows[0].knownAt)])).toThrow("Ambiguous speaker");
    expect(() => validateResearch([row(h, "2026-02-01T00:00:00Z")])).toThrow("backfill");
  });

  it("verifies the outcome against the specified window, resolver, unit and threshold", async () => {
    const { rows, h, o, u } = await firstRound();
    const measure = o.measure!;
    o.measure = { ...measure, metric: "other" };
    expect(() => validateResearch(rows)).toThrow("metric or window");
    o.measure = { ...measure, unit: "files" };
    expect(() => validateResearch(rows)).toThrow("inventory unit");
    o.measure = measure;
    o.effective = "2026-01-19";
    expect(() => validateResearch(rows)).toThrow("metric or window");
    o.effective = h.contract!.deadline;
    const url = o.source.url;
    o.source.url += "/another";
    expect(() => validateResearch(rows)).toThrow("frozen independent");
    o.source.url = url;
    u.result = "missed";
    o.lines[0].relation = "disputes";
    expect(() => validateResearch(rows)).toThrow("Verdict");
    u.reviewer = h.attribution.speaker;
    expect(() => validateResearch(rows)).toThrow("independent, unique");
  });

  it("records an unresolved review without a miss", async () => {
    const { rows, o, u } = await firstRound();
    u.result = "expired-unresolved";
    o.lines[0].relation = "context";
    validateResearch(rows);
    expect(researchAsOf(rows, "2026-01-21", "edition").leaderboard.find(s => s.name === "Finch")).toMatchObject({
      rank: null, unresolved: 1, total: 0, missed: 0,
    });
  });

  it("reopens a withdrawn result for all speakers and retains the earlier edition", async () => {
    const { rows, o } = await firstRound();
    const correction = "2026-06-01";
    const withdrawal: Update = { kind: "update", action: "evidence-withdrawn", id: "research:withdrawal", actor: "publisher",
      target: o.id, note: "Wrong count", source: { ...source("erratum"), published: correction, fetchedAt: correction + "T14:00:00Z" } };
    rows.push(row(withdrawal, correction + "T15:00:00Z"));
    validateResearch(rows);
    expect(researchAsOf(rows, "2026-05-31", "edition").leaderboard.map(r => r.total)).toEqual([3, 3, 3]);
    expect(researchAsOf(rows, correction, "edition").leaderboard.map(r => r.total)).toEqual([2, 2, 2]);
  });

  it("only replaces a reviewed outcome after retiring its original basis", async () => {
    const { rows, o, u } = await firstRound();
    const date = "2026-06-07T13:00:00Z";
    const revised: Observation = { ...o, id: "research:recount", supersedes: o.id,
      source: { ...o.source, published: "2026-06-06", fetchedAt: date, artifactSha256: "9".repeat(64) } };
    const review = { ...u, id: "research:revised-review", basis: revised.id };
    expect(() => validateResearch([...rows, row({ ...revised, supersedes: undefined }, date), row(review, date)])).toThrow("unique adjudication");
    const next = [...rows, row(revised, date), row(review, date)];
    validateResearch(next);
    const old = researchAsOf(next, "2026-06-05", "edition"), current = researchAsOf(next, date, "edition");
    expect(old.statements[0].changes).toEqual([u]);
    expect(current.statements[0].changes).toEqual([review]);
    expect(current.leaderboard.map(s => s.total)).toEqual([3, 2, 2]);
  });
});
