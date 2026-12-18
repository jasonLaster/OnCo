/**
 * The research journal deliberately has no dependency on the patient graph or catalogue.
 * A colon in every research ID also makes it invalid as a clinical ID. Only refs point out.
 */
import { z } from "zod";
import { KINDS } from "../kinds";
import { endOfPeriod } from "./research-events";
export { endOfPeriod, sourceOf } from "./research-events";

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(120);
const id = z.string().regex(/^research:[a-z0-9]+(-[a-z0-9]+)*$/).max(130);
const text = z.string().max(2000).refine(s => s.trim().length > 0);
const sha = z.string().regex(/^[a-f0-9]{64}$/);
export const ResearchClock = z.iso.datetime().refine(s => Number.isFinite(Date.parse(s)) && s.endsWith("Z"));
const day = z.iso.date();
// Retain the source precision. Coarse dates become visible only at the end of the period.
const ResearchDate = z.string().refine(s => Number.isFinite(endOfPeriod(s)), "Invalid source date");

const url = z.url({ protocol: /^https$/, hostname: z.regexes.domain }).refine(s => {
  try {
    const u = new URL(s);
    return !u.username && !u.password && !u.port;
  } catch {
    return false;
  }
}, "Public HTTPS address required");
const Person = z.strictObject({ id: slug, name: text });
export const ResearchSourceSchema = z.strictObject({
  url, title: text, publisher: text, published: ResearchDate.nullable(), localDay: day.optional(),
  fetchedAt: ResearchClock, location: text, verifier: text, artifactSha256: sha, spanSha256: sha,
  // Includes authored words only. Never trim, normalise punctuation or add ellipses.
  span: z.string().max(1200).refine(s => s.trim().length > 0),
  method: z.enum(["verbatim", "visual-transcription"]),
  // Public publisher API responses include recommendations, comments and several bylines.
  // Keep older raw HTML captures readable without assuming they use the same format.
  format: z.literal("substack-post").optional(),
  access: z.enum(["full-primary", "abstract-only", "preview-excerpt", "secondary-summary"]),
  medium: z.enum(["post", "essay", "slide", "paper", "filing", "release", "register", "catalogue", "search"]),
}).superRefine((s, ctx) => {
  if (s.published && (s.published.length > 10 ? endOfPeriod(s.published) > Date.parse(s.fetchedAt)
    : s.published > s.fetchedAt.slice(0, s.published.length))) {
    ctx.addIssue({ code: "custom", message: "Capture predates publication" });
  }
  if (s.localDay && (!s.published || s.published.length <= 10 ||
    Math.abs(Date.parse(s.localDay) - Date.parse(s.published.slice(0, 10))) > 86400000)) {
    ctx.addIssue({ code: "custom", message: "Local day needs a compatible UTC timestamp" });
  }
  if (s.method === "visual-transcription" && s.medium !== "slide") {
    ctx.addIssue({ code: "custom", message: "Only slides can carry a visual transcription" });
  }
  if (s.format && (!["essay", "release"].includes(s.medium) || s.method !== "verbatim" || s.access !== "full-primary")) {
    ctx.addIssue({ code: "custom", message: "A publisher export must be a full original essay or announcement" });
  }
});
export type ResearchSource = z.infer<typeof ResearchSourceSchema>;

const Attribution = z.strictObject({
  speaker: Person, reportedBy: Person.optional(), source: ResearchSourceSchema,
});
export const ResearchRefSchema = z.strictObject({ id: slug, kind: z.enum(KINDS), name: text });
const refs = z.array(ResearchRefSchema).refine(xs => new Set(xs.map(r => r.id)).size === xs.length);
const base = { id, title: text, scope: text, refs };
export const DIMENSIONS = ["technical", "clinical-efficacy", "clinical-safety", "manufacturing-access", "commercial-adoption"] as const;
const Gate = z.strictObject({ id, dimension: z.enum(DIMENSIONS), test: text });
export const BetSchema = z.strictObject({
  ...base, kind: z.literal("bet"), question: text, indication: slug, watch: z.array(text).min(1),
  // Curated questions must not be presented as anyone else's prediction.
  owner: z.discriminatedUnion("role", [
    z.strictObject({ role: z.literal("editorial"), name: text }),
    z.strictObject({ role: z.literal("attributed"), attribution: Attribution }),
  ]),
  routes: z.array(z.strictObject({ id, name: text })).min(1),
  gates: z.array(Gate).length(DIMENSIONS.length),
});

const Measure = z.strictObject({
  metric: slug, value: z.number().finite(), unit: slug, analysis: slug,
  // Keep an estimate, its unit and the analysis that produced it together.
  population: text, timeOrigin: text, interval: text.optional(),
});
const Claim = z.strictObject({
  id, statement: text, subject: slug, role: z.enum(["attributed", "editorial-test", "premise"]),
  test: z.enum(["descriptive", "causal", "mechanism", "inventory", "benchmark", "commercial", "access", "forecast"]),
  premises: z.array(id).optional(), expected: Measure.optional(),
});
const Contract = z.strictObject({
  // The original horizon must appear in the source. No editorial dates for vague horizons.
  deadline: day, criterion: text, resolver: url, metric: slug, unit: slug,
  comparison: z.enum(["at-least", "at-most", "exactly"]), threshold: z.number().finite(),
});
export const HypothesisSchema = z.strictObject({
  ...base, kind: z.literal("hypothesis"), caseId: id, attribution: Attribution,
  speechAct: z.enum(["factual-snapshot", "directional-forecast", "quantified-forecast", "causal-claim",
    "mechanism-extrapolation", "negation-limit", "marketing-superlative", "hypothetical-scenario", "policy-counterfactual"]),
  modality: z.enum(["asserted", "hedged", "conditional", "hypothetical"]),
  scorability: z.enum(["scorable-forecast", "factual-check-only", "unscorable-missing-parameters", "unscorable-unbounded"]),
  statement: text, claims: z.array(Claim).min(1), test: text, trigger: text,
  contract: Contract.optional(), horizon: text.optional(), supersedes: id.optional(),
}).superRefine((h, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: "custom", message });
  if ((h.speechAct === "factual-snapshot") !== (h.scorability === "factual-check-only")) fail("Snapshots receive factual checks only");
  if ((h.speechAct === "hypothetical-scenario") !== (h.modality === "hypothetical")) fail("Preserve hypothetical scope");
  if ((h.scorability === "scorable-forecast") !== Boolean(h.contract)) fail("Only scorable forecasts have contracts");
  const c = h.contract;
  if (!c) return;
  const { source: s, reportedBy } = h.attribution;
  if (!["directional-forecast", "quantified-forecast"].includes(h.speechAct) ||
      h.modality !== "asserted" || reportedBy || s.access !== "full-primary" || h.supersedes ||
      h.claims.filter(a => a.test === "forecast" && a.role === "attributed").length !== 1) {
    fail("Scoring needs a single original, explicit first-person forecast");
  }
  // Require an explicit comparison and unit. A threshold of 1 cannot be inferred from "10".
  const bound = c.comparison.replaceAll("-", " ") + " " + String(c.threshold).replace(/[.+]/g, "\\$&");
  const unit = c.unit.replaceAll("-", " ");
  const suffix = unit === "percent" ? "(?:%| percent\\b)" : "(?: [a-z]+)* " + unit + "\\b";
  const explicit = new RegExp("\\b" + bound + suffix, "i");
  if (!s.published || s.published.length < 10 || s.published.slice(0, 10) >= c.deadline ||
      !new RegExp("\\b" + c.deadline + "\\b").test(s.span) || !s.span.includes(c.criterion) ||
      !explicit.test(c.criterion) || !url.safeParse(c.resolver).success || !url.safeParse(s.url).success ||
      new URL(c.resolver).hostname === new URL(s.url).hostname) {
    fail("Specify a future deadline, verbatim criterion and independent resolver");
  }
});

const Design = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("preclinical"), host: text, model: text, readout: text }),
  z.strictObject({
    kind: z.literal("clinical"), phase: text, design: z.enum(["single-arm", "pooled", "randomized", "observational"]),
    population: text, endpoint: text, analysis: text, timeOrigin: text, followUp: text, comparator: text.optional(),
  }),
  z.strictObject({ kind: z.literal("benchmark"), evaluation: text, comparator: text, metric: text }),
  z.strictObject({ kind: z.literal("inventory"), universe: text, unit: text }),
  z.strictObject({ kind: z.literal("capital"), parties: text, status: z.enum(["announced", "closed"]),
    upfrontUsdBn: z.number().nonnegative().optional(), maximumUsdBn: z.number().nonnegative().optional() }),
  z.strictObject({ kind: z.literal("manufacturing"), method: text, population: text }),
  z.strictObject({ kind: z.literal("regulatory"), authority: text, decision: text }),
  z.strictObject({ kind: z.literal("search"), query: text, hits: z.int().nonnegative(),
    coverage: z.enum(["complete", "partial", "inaccessible"]), pages: z.int().nonnegative() }),
]);
const Line = z.strictObject({
  target: id, route: id.optional(), relation: z.enum(["supports", "disputes", "indirect", "context", "stop"]),
  reason: text, bridge: z.strictObject({
    gaps: z.array(z.enum(["host", "model", "indication", "product", "delivery", "target", "comparator",
      "endpoint", "analysis", "time", "dataset", "deployment"])).min(1),
    carries: z.enum(["mechanism", "direction-only"]), warrant: text,
  }).optional(),
});
export const ObservationSchema = z.strictObject({
  kind: z.literal("observation"), id, group: slug, source: ResearchSourceSchema, effective: ResearchDate.optional(),
  design: Design, finding: text, limitation: text, lines: z.array(Line).min(1),
  // A gate can close only within one product and indication. Adjacent evidence needs an explicit gap.
  subject: slug, product: slug.optional(), indication: slug.optional(), measure: Measure.optional(), supersedes: id.optional(),
});
const event = { kind: z.literal("update"), id, target: id, note: text };
export const UpdateSchema = z.discriminatedUnion("action", [
  z.strictObject({ ...event, action: z.literal("author-qualified"), actor: z.literal("primary-author"), attribution: Attribution }),
  z.strictObject({ ...event, action: z.literal("author-retracted"), actor: z.literal("primary-author"), attribution: Attribution }),
  z.strictObject({ ...event, action: z.literal("editorial-qualification"), actor: z.literal("editor"), basis: id,
    issue: z.enum(["omitted-qualifier", "scope-shift", "causal-leap", "unit-change", "version-difference"]) }),
  z.strictObject({ ...event, action: z.literal("defeater-opened"), actor: z.literal("editor"), basis: id,
    attack: z.enum(["rebutting", "undermining", "undercutting"]) }),
  z.strictObject({ ...event, action: z.literal("defeater-resolved"), actor: z.literal("editor"), basis: id }),
  z.strictObject({ ...event, action: z.literal("evidence-withdrawn"), actor: z.enum(["editor", "publisher"]), source: ResearchSourceSchema }),
  z.strictObject({ ...event, action: z.literal("adjudicated"), actor: z.literal("editor"), reviewer: Person,
    basis: id, result: z.enum(["met", "missed", "expired-unresolved"]) }),
]);
export const ResearchNodeSchema = z.discriminatedUnion("kind", [BetSchema, HypothesisSchema, ObservationSchema, UpdateSchema]);
export type Bet = z.infer<typeof BetSchema>;
export type Hypothesis = z.infer<typeof HypothesisSchema>;
export type Observation = z.infer<typeof ObservationSchema>;
export type Update = z.infer<typeof UpdateSchema>;
export type ResearchNode = z.infer<typeof ResearchNodeSchema>;
export type ResearchRow = { node: ResearchNode; knownAt: string };
export type ResearchClaim = Hypothesis["claims"][number];
export type ResearchGate = Bet["gates"][number];
