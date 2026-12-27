import { createHash } from "node:crypto";
import { z } from "zod";
import type { ArgumentData, ArgumentGraph, Claim, Defeater, ModelInput } from "./argument";
export type ToolLike = {
  id: string;
  asOf: string;
  cards: readonly { id: string; quotes: readonly { text: string; source: { label: string; url: string } }[] }[];
};
import type { RegulatoryRecord } from "@/data/reasoning/regulatory";

/**
 * THE STATEMENT RECORD LAYER.
 *
 * Every quotation the reasoning layer rests on, once: a claim's evidence line, a defeater's basis or resolution, a
 * decision-tool card. Today each of them stores its own copy of the words, with a label and a `checkedOn` date; a
 * guideline that is quoted by forty claims is forty strings, and nothing says whether the forty agree. A page that
 * says "updated March 2024" is also a poor witness: NICE rewrites a chapter without moving that header, and a
 * DailyMed label changes under a fixed URL. What does not lie is the text. So a statement here is identified by the
 * SHA-256 of its whitespace- and NFC-normalised text, and the back-pointers say who rests on it.
 *
 * Three things are built on that:
 *
 *   buildStatementRegistry   every quote in the argument graph and the decision tools, deduplicated by content, with
 *                            the claims, defeaters, cards and model inputs that cite each, and diagnostics for the
 *                            ways a quote can be a weaker witness than its label says.
 *   diffStatementSnapshots   given new text for some stored statements, the exact set of claims, cards and inputs
 *                            that no longer rest on what they quoted. Nothing else.
 *   replayRegulatoryAsOf     over the typed appraisal and label chain in src/data/reasoning/regulatory.ts, every
 *                            status change between a snapshot date and today, with what each one touches.
 *
 * Nothing here fetches a page or invents a field: it reads the data the slices and tools already hold.
 */

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const hex64 = z.string().regex(/^[0-9a-f]{64}$/);

export const SOURCE_KINDS = ["guideline", "regulatory-label", "appraisal", "patient-charity", "other"] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];
export const JURISDICTIONS = ["UK", "US", "EU", "unspecified"] as const;
export type Jurisdiction = (typeof JURISDICTIONS)[number];

export const StatementRecordSchema = z.strictObject({
  /** `<issuer>:<documentId>[:<section>]:<first 12 hex of sha256>`. Stable while the stored snapshot is unchanged. */
  id: z.string().regex(/^[a-z0-9][a-z0-9._#-]*(:[a-z0-9][a-z0-9._#-]*)*$/),
  issuer: z.string().min(1),
  jurisdiction: z.enum(JURISDICTIONS),
  /** The document inside the issuer: `ng131`, `ta886`, a DailyMed set id, `pmid-26172135`, a host and path. */
  documentId: z.string().min(1),
  /** Recommendation number, label section or table, read from the quote's label when it names one. */
  section: z.string().min(1).optional(),
  url: z.httpUrl(),
  /** The latest date a citing quote was read from the source: a quote's `checkedOn`, or a tool's `asOf`. */
  checkedOn: isoDate,
  text: z.string().min(1),
  /** SHA-256 of the text in Unicode NFC with runs of whitespace collapsed to one space and the ends trimmed. The identity. */
  sha256: hex64,
  /** SHA-256 of the text's UTF-8 bytes as stored, so a whitespace-only edit can be told from none. */
  rawSha256: hex64,
  sourceKind: z.enum(SOURCE_KINDS),
  /** The id of the earlier statement this one replaces, when a regulatory chain says so. Never guessed. */
  supersedes: z.string().optional(),
});
export type StatementRecord = z.infer<typeof StatementRecordSchema>;

// ---------------------------------------------------------------------------------------------------------------- hashing

/**
 * Whitespace and Unicode composition are the only things normalised: wording, punctuation and case are the authors'.
 * "é" typed as one character and as "e" plus a combining accent (NFC and NFD) are the same letters; a copy that went
 * through another system must not make a quote look edited.
 */
export const normalizeStatement = (text: string): string => text.normalize("NFC").replace(/\s+/g, " ").trim();
const sha = (s: string): string => createHash("sha256").update(s, "utf8").digest("hex");
/** SHA-256 of the whitespace-normalised text. */
export const hashStatement = (text: string): string => sha(normalizeStatement(text));
/** SHA-256 of the text exactly as stored. */
export const rawSha256 = (text: string): string => sha(text);

// ------------------------------------------------------------------------------------------------------ issuer and kind

export type IssuerInfo = { issuer: string; jurisdiction: Jurisdiction; sourceKind: SourceKind };

/** Patient-facing organisations: a reader may trust them, but they are not the clinical guideline their text restates. */
const CHARITY_HOSTS: [RegExp, string][] = [
  [/(^|\.)cancerresearchuk\.org$/, "cruk"],
  [/(^|\.)pancreaticcancer\.org\.uk$/, "pancreatic-cancer-uk"],
  [/(^|\.)macmillan\.org\.uk$/, "macmillan"],
  [/(^|\.)breastcancernow\.org$/, "breast-cancer-now"],
  [/(^|\.)lbbc\.org$/, "lbbc"],
];

/** Guideline bodies named in a label, for sources whose host is a repository (doi.org, PubMed, PMC). */
const LABEL_ISSUERS: [RegExp, string][] = [
  [/\bESGAR\b/, "esgar"], [/\bESMO\b/, "esmo"], [/\bASCO\b/, "asco"], [/\bNCCN\b/, "nccn"], [/\bAHPBA\b/, "ahpba"],
  [/\bBAD\b/, "bad"], [/\bBrazilian consensus\b/i, "brazilian-consensus"],
];
const GUIDELINE_ISSUERS = new Set(["esgar", "esmo", "asco", "nccn", "ahpba", "bad", "brazilian-consensus"]);
/** Documents whose label does not name their issuer; the identifier is in the URL. */
const KNOWN_DOCUMENTS: [RegExp, string][] = [[/PMC9038818|s00330-021-08384-w/i, "esgar"]];

function hostOf(url: string): string {
  try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; }
}

/**
 * Who issued a statement, from its URL first and its label second, and what kind of source that makes it. A patient
 * charity is never a `guideline`, even when a claim cites it as one: that is a diagnostic, not a classification.
 */
export function extractIssuer(url: string, label: string): IssuerInfo {
  const host = hostOf(url);
  const path = (() => { try { return new URL(url).pathname; } catch { return ""; } })();
  if (host === "nice.org.uk") {
    const kind = /\/guidance\/ta\d+/i.test(path) ? "appraisal" : "guideline";
    return { issuer: "nice", jurisdiction: "UK", sourceKind: kind };
  }
  if (host === "dailymed.nlm.nih.gov") return { issuer: "dailymed", jurisdiction: "US", sourceKind: "regulatory-label" };
  if (host === "fda.gov" || host.endsWith(".fda.gov")) return { issuer: "fda", jurisdiction: "US", sourceKind: "regulatory-label" };
  // The Federal Register publishes notices for many agencies. An NDA withdrawal identifies the FDA.
  if (host === "federalregister.gov" && path.startsWith("/documents/")
    && /\bwithdrawal-of-approval-of-(?:\d+-)?(?:abbreviated-)?new-drug-applications?\b/i.test(path)) {
    return { issuer: "fda", jurisdiction: "US", sourceKind: "regulatory-label" };
  }
  if (host === "ema.europa.eu") return { issuer: "ema", jurisdiction: "EU", sourceKind: "regulatory-label" };
  if (host === "nccn.org") return { issuer: "nccn", jurisdiction: "US", sourceKind: "guideline" };
  for (const [re, issuer] of CHARITY_HOSTS) if (re.test(host)) return { issuer, jurisdiction: "UK", sourceKind: "patient-charity" };
  // Patient information from a health service or a professional body is not a charity and not a guideline.
  if (host === "nhs.uk") return { issuer: "nhs", jurisdiction: "UK", sourceKind: "other" };
  if (host === "skinhealthinfo.org.uk") return { issuer: "bad", jurisdiction: "UK", sourceKind: "other" };
  const known = KNOWN_DOCUMENTS.find(([re]) => re.test(url));
  const fromLabel = known?.[1] ?? LABEL_ISSUERS.find(([re]) => re.test(label))?.[1];
  const jurisdiction: Jurisdiction = fromLabel === "bad" ? "UK" : fromLabel === "nccn" || fromLabel === "asco" ? "US" : fromLabel === "esmo" || fromLabel === "esgar" ? "EU" : "unspecified";
  if (fromLabel) return { issuer: fromLabel, jurisdiction, sourceKind: GUIDELINE_ISSUERS.has(fromLabel) ? "guideline" : "other" };
  if (host === "clinicaltrials.gov") return { issuer: "clinicaltrials-gov", jurisdiction: "US", sourceKind: "other" };
  return { issuer: "journal", jurisdiction: "unspecified", sourceKind: "other" };
}

const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** The document a URL names inside its issuer. */
export function extractDocumentId(url: string): string {
  let u: URL;
  try { u = new URL(url); } catch { return slug(url); }
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const path = u.pathname;
  const nice = /\/guidance\/((?:ta|ng|csg|ipg|ht|dg|qs|cg)\d+)/i.exec(path);
  if (host === "nice.org.uk" && nice) return nice[1]!.toLowerCase();
  if (host === "dailymed.nlm.nih.gov") return `setid-${u.searchParams.get("setid") ?? slug(path)}`;
  if (host === "doi.org") return `doi-${slug(decodeURIComponent(path))}`;
  if (host === "pubmed.ncbi.nlm.nih.gov") return `pmid-${slug(path)}`;
  const pmc = /(PMC\d+)/i.exec(path);
  if ((host === "pmc.ncbi.nlm.nih.gov" || host === "europepmc.org") && pmc) return pmc[1]!.toLowerCase();
  const med = /\/article\/MED\/(\d+)/i.exec(path);
  if (host === "europepmc.org" && med) return `pmid-${med[1]}`;
  const nct = /\/study\/(NCT\d{8})/i.exec(path);
  if (host === "clinicaltrials.gov" && nct) return nct[1]!.toLowerCase();
  const nccn = host === "nccn.org" ? u.searchParams.get("id") : null;
  if (nccn) return `nccn-${nccn}`;
  return slug(`${host}${path}`);
}

/** The recommendation number, box or table a label points at, when it names one. Years and dates are not sections. */
export function extractSection(label: string): string | undefined {
  const bare = label.replace(/\([^)]*\)/g, " ");
  const boxed = /(?:^|[,:]\s*)((?:box|table)\s+\d+[a-z]?)\b/i.exec(bare);
  if (boxed) return slug(boxed[1]!);
  const m = /(?:^|[,:]\s*)(?:(?:recommendation|section|rec\.?)\s+)?(\d{1,2}(?:\.\d+)+|\d{1,2})(?=[\s,]|$)/i.exec(bare);
  return m ? m[1] : undefined;
}

/**
 * Pages whose content changes under the same URL. A DOI, a PubMed record, a PMC article or a versioned PDF is a fixed
 * text; everything else is a live page, and the date in its label vouches for it no better than its owner keeps it.
 */
export function isMutableSource(url: string): boolean {
  const host = hostOf(url);
  if (host === "doi.org" || host === "pubmed.ncbi.nlm.nih.gov" || host === "pmc.ncbi.nlm.nih.gov") return false;
  if (host === "europepmc.org" && /\/article\/(PMC|MED)\//i.test(url)) return false;
  if (/\.pdf($|\?)/i.test(url) && host !== "nice.org.uk") return false;
  return true;
}

/**
 * The key that joins a statement to a regulatory record: the NICE guidance number, the DailyMed set id, or the URL
 * without its fragment. A NICE chapter and the guidance's landing page are the same document.
 */
export function regulatoryKey(url: string): string {
  const host = hostOf(url);
  if (host === "nice.org.uk" || host === "dailymed.nlm.nih.gov") return `${host === "nice.org.uk" ? "nice" : "dailymed"}:${extractDocumentId(url).replace(/^setid-/, "")}`;
  try { const u = new URL(url); return `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}`; } catch { return url; }
}

// ---------------------------------------------------------------------------------------------------------------- registry

export type Inference = Claim["evidence"][number]["inference"];

/** Who rests on a statement. */
export type StatementLinks = {
  citedByClaims: string[];
  citedByDefeaters: string[];
  /** `tool#card` ids. */
  citedByToolCards: string[];
  /** Model inputs resting on a claim that quotes the statement. */
  citedByInputs: string[];
  /** The inference each citing claim's line makes of it (`guideline`, `regulatory`, ...). */
  inferences: { claim: string; inference: Inference }[];
  /** Every label the statement was quoted under, first first. */
  labels: string[];
  /** Other URLs the same words were read from (a DOI and its PMC copy). */
  mirrors: string[];
};

export type StatementDiagnostics = {
  /**
   * A tool card quotes words that no claim or defeater of the same document cites, whole or as an excerpt: the card
   * is not backed by the argument graph.
   */
  unlinkedToolQuotes: { statementId: string; cards: string[]; url: string }[];
  /** A tool quote that is part of a longer claim or defeater quote of the same document. Linked by excerpt, not by hash. */
  excerptLinkedToolQuotes: { statementId: string; containedIn: string[] }[];
  /**
   * One numbered recommendation held as two texts that overlap heavily without either being an excerpt of the other:
   * the same words, edited. Different clauses of one recommendation are not a conflict.
   */
  conflictingSectionTexts: { documentId: string; section: string; statementIds: string[]; similarity: number }[];
  /** Text that stops mid-thought: a colon, no closing punctuation, or the 700-character cap. */
  possibleTruncations: { statementId: string; reasons: string[] }[];
  /** A patient charity cited in a line that claims to be a guideline or a regulator. */
  charityTypedAsGuideline: { statementId: string; issuer: string; claims: string[] }[];
  /** Live pages: the same URL may say something else next year. Counted per URL. */
  mutableLabelUrls: { url: string; statements: number; labelDates: string[] }[];
  /** The corpus's own rows quoted as a source (`OnCo standard-of-care row ...`): not an independent witness. */
  selfCited: { statementId: string; label: string }[];
};

export type StatementRegistry = {
  records: StatementRecord[];
  byId: Map<string, StatementRecord>;
  links: Map<string, StatementLinks>;
  /** Quotes read from the data, before deduplication, by where they sit. */
  quoteCounts: { claimLines: number; defeaterBases: number; defeaterResolutions: number; toolCardQuotes: number; total: number };
  diagnostics: StatementDiagnostics;
  /** Every `tool#card` id of the tools the registry was built from. */
  toolCardIds: Set<string>;
  /** For a graph query that does not want the whole data again. */
  claimsById: Map<string, Claim>;
  defeaters: Defeater[];
  inputs: ModelInput[];
  consumers: ArgumentData["consumers"];
};

type GraphLike = Pick<ArgumentData, "defeaters" | "consumers"> & { claims: Claim[] | ReadonlyMap<string, Claim>; inputs?: ModelInput[] };

const claimsOf = (g: GraphLike | ArgumentGraph): Claim[] => (g.claims instanceof Map ? [...g.claims.values()] : (g.claims as Claim[]));

const LABEL_DATE = /\((?:[^)]*\b)?(?:updated|last updated|effective)\b[^)]*\)|last updated [^)]*|\b(?:updated|effective) [A-Z][a-z]+ \d{4}/i;

type RawQuote = {
  where: "claim" | "defeater-basis" | "defeater-resolution" | "tool";
  owner: string;
  label: string;
  url: string;
  text: string;
  checkedOn: string;
  inference?: Inference;
};

/** Every quote in the argument graph and the decision tools, in a fixed order: claims, defeaters, tools. */
export function collectQuotes(graph: GraphLike | ArgumentGraph, tools: readonly ToolLike[] = []): RawQuote[] {
  const out: RawQuote[] = [];
  for (const c of claimsOf(graph)) {
    for (const l of c.evidence) if (l.quote) out.push({ where: "claim", owner: c.id, ...l.quote, inference: l.inference });
  }
  for (const d of graph.defeaters) {
    if ("quote" in d.basis) out.push({ where: "defeater-basis", owner: d.id, ...d.basis.quote });
    if (d.resolution && "quote" in d.resolution.basis) out.push({ where: "defeater-resolution", owner: d.id, ...d.resolution.basis.quote });
  }
  for (const t of tools) {
    for (const card of t.cards) {
      for (const q of card.quotes) out.push({ where: "tool", owner: `${t.id}#${card.id}`, label: q.source.label, url: q.source.url, text: q.text, checkedOn: t.asOf });
    }
  }
  return out;
}

/** Word 3-gram overlap (Jaccard) of two normalised texts: near 1 for the same sentence edited, near 0 for different clauses. */
export function shingleSimilarity(a: string, b: string): number {
  const grams = (t: string) => { const w = t.toLowerCase().split(/\s+/); const out = new Set<string>(); for (let i = 0; i + 3 <= w.length; i++) out.add(w.slice(i, i + 3).join(" ")); return out; };
  const [ga, gb] = [grams(a), grams(b)];
  if (!ga.size || !gb.size) return 0;
  let both = 0;
  for (const g of ga) if (gb.has(g)) both++;
  return both / (ga.size + gb.size - both);
}
/** Two texts of one recommendation this alike, and neither an excerpt of the other, are one sentence read twice. */
export const CONFLICT_SIMILARITY = 0.5;

const pushUnique = (xs: string[], x: string) => { if (!xs.includes(x)) xs.push(x); };

/** A terminal mark, a closing quote or bracket, or a number or table cell that ends a statement as it stands. */
const ENDS_CLEANLY = /[.!?"”’)\]%]$|[0-9]$|\b(?:NR|NE)\)?$/;

export function truncationReasons(text: string): string[] {
  const t = normalizeStatement(text);
  const reasons: string[] = [];
  if (/[:;,]$/.test(t)) reasons.push(`ends with "${t.slice(-1)}"`);
  else if (!ENDS_CLEANLY.test(t)) reasons.push("no closing punctuation");
  if (t.length >= 650) reasons.push(`${t.length} characters, near the 700 cap`);
  return reasons;
}

/**
 * Build the registry. A statement is its normalised text: the same words quoted under two labels, or read from a DOI
 * and its PMC copy, are one statement with two labels or a mirror.
 */
export function buildStatementRegistry(graph: GraphLike | ArgumentGraph, tools: readonly ToolLike[] = []): StatementRegistry {
  const quotes = collectQuotes(graph, tools);
  // A statement's id, URL, section and checked date come from its quotes. Read in the order the data lists them, the
  // first quote of a statement decided, so reading the claims in another order moved ids. Read in this order, which no
  // listing order can change, they come out the same.
  const keyed = quotes.map(q => ({ q, key: [hashStatement(q.text), q.url, q.label, q.where, q.owner, q.checkedOn, q.text, q.inference ?? ""] }));
  keyed.sort((a, b) => {
    for (let i = 0; i < a.key.length; i++) if (a.key[i] !== b.key[i]) return a.key[i]! < b.key[i]! ? -1 : 1;
    return 0;
  });
  const ordered = keyed.map(k => k.q);
  const claims = claimsOf(graph);
  const inputs = (graph.inputs ?? []) as ModelInput[];
  const bySha = new Map<string, { q: RawQuote; id: string; checkedOn: string }>();
  const records: StatementRecord[] = [];
  const links = new Map<string, StatementLinks>();
  const recById = new Map<string, StatementRecord>();

  // The same words can be quoted under a label that names the recommendation and one that does not; the first label
  // that names a section decides it, so the id does not depend on which quote came first.
  const sectionOf = new Map<string, string>();
  for (const q of ordered) {
    const sec = extractSection(q.label), key = hashStatement(q.text);
    if (sec && !sectionOf.has(key)) sectionOf.set(key, sec);
  }
  for (const q of ordered) {
    const sha256 = hashStatement(q.text);
    let hit = bySha.get(sha256);
    if (!hit) {
      const { issuer, jurisdiction, sourceKind } = extractIssuer(q.url, q.label);
      const documentId = extractDocumentId(q.url);
      const section = sectionOf.get(sha256);
      const id = [issuer, documentId, ...(section ? [slug(section)] : []), sha256.slice(0, 12)].join(":");
      const record = StatementRecordSchema.parse({
        id, issuer, jurisdiction, documentId, ...(section ? { section } : {}), url: q.url, checkedOn: q.checkedOn,
        text: q.text, sha256, rawSha256: rawSha256(q.text), sourceKind,
      });
      records.push(record);
      recById.set(id, record);
      links.set(id, { citedByClaims: [], citedByDefeaters: [], citedByToolCards: [], citedByInputs: [], inferences: [], labels: [], mirrors: [] });
      hit = { q, id, checkedOn: q.checkedOn };
      bySha.set(sha256, hit);
    }
    const record = recById.get(hit.id)!;
    const l = links.get(hit.id)!;
    if (q.checkedOn > record.checkedOn) (record as { checkedOn: string }).checkedOn = q.checkedOn;
    pushUnique(l.labels, q.label);
    if (q.url !== record.url) pushUnique(l.mirrors, q.url);
    if (q.where === "claim") { pushUnique(l.citedByClaims, q.owner); l.inferences.push({ claim: q.owner, inference: q.inference! }); }
    else if (q.where === "tool") pushUnique(l.citedByToolCards, q.owner);
    else pushUnique(l.citedByDefeaters, q.owner);
  }

  // Inputs rest on a claim; a statement is cited by the inputs of the claims that quote it.
  const inputsByClaim = new Map<string, string[]>();
  for (const i of inputs) if (i.claim) (inputsByClaim.get(i.claim) ?? inputsByClaim.set(i.claim, []).get(i.claim)!).push(i.id);
  for (const l of links.values()) for (const c of l.citedByClaims) for (const i of inputsByClaim.get(c) ?? []) pushUnique(l.citedByInputs, i);

  const byId = new Map(records.map(r => [r.id, r]));
  const sorted = [...records].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  const diagnostics: StatementDiagnostics = {
    unlinkedToolQuotes: [], excerptLinkedToolQuotes: [], conflictingSectionTexts: [], possibleTruncations: [], charityTypedAsGuideline: [], mutableLabelUrls: [], selfCited: [],
  };
  const argumentBacked = sorted.filter(r => { const l = links.get(r.id)!; return l.citedByClaims.length > 0 || l.citedByDefeaters.length > 0; });
  for (const r of sorted) {
    const l = links.get(r.id)!;
    if (l.citedByToolCards.length && !l.citedByClaims.length && !l.citedByDefeaters.length) {
      const mine = normalizeStatement(r.text);
      const containers = argumentBacked.filter(o => o.documentId === r.documentId && normalizeStatement(o.text).includes(mine));
      if (containers.length) diagnostics.excerptLinkedToolQuotes.push({ statementId: r.id, containedIn: containers.map(o => o.id) });
      else diagnostics.unlinkedToolQuotes.push({ statementId: r.id, cards: l.citedByToolCards, url: r.url });
    }
    const reasons = truncationReasons(r.text);
    if (reasons.length) diagnostics.possibleTruncations.push({ statementId: r.id, reasons });
    if (r.sourceKind === "patient-charity") {
      const claimsAsGuideline = l.inferences.filter(i => i.inference === "guideline" || i.inference === "regulatory").map(i => i.claim);
      if (claimsAsGuideline.length) diagnostics.charityTypedAsGuideline.push({ statementId: r.id, issuer: r.issuer, claims: [...new Set(claimsAsGuideline)] });
    }
    if (l.labels.some(x => /^OnCo\b/.test(x))) diagnostics.selfCited.push({ statementId: r.id, label: l.labels.find(x => /^OnCo\b/.test(x))! });
  }

  // One numbered recommendation held as two near-identical texts: the words were edited between two readings.
  const groups = new Map<string, StatementRecord[]>();
  for (const r of sorted) {
    if (!r.section || !/^\d+(\.\d+)+$/.test(r.section)) continue;
    const k = `${r.issuer}|${r.documentId}|${r.section}`;
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(r);
  }
  for (const [k, rs] of groups) {
    for (let i = 0; i < rs.length; i++) {
      for (let j = i + 1; j < rs.length; j++) {
        const a = normalizeStatement(rs[i]!.text), b = normalizeStatement(rs[j]!.text);
        if (a.includes(b) || b.includes(a)) continue;
        const similarity = shingleSimilarity(a, b);
        if (similarity >= CONFLICT_SIMILARITY) {
          const [, documentId, section] = k.split("|") as [string, string, string];
          diagnostics.conflictingSectionTexts.push({ documentId, section, statementIds: [rs[i]!.id, rs[j]!.id], similarity });
        }
      }
    }
  }

  const byUrl = new Map<string, { statements: number; labelDates: Set<string> }>();
  for (const r of sorted) {
    if (!isMutableSource(r.url)) continue;
    const e = byUrl.get(r.url) ?? { statements: 0, labelDates: new Set<string>() };
    e.statements++;
    for (const label of links.get(r.id)!.labels) { const m = LABEL_DATE.exec(label); if (m) e.labelDates.add(m[0]!.replace(/^\(|\)$/g, "")); }
    byUrl.set(r.url, e);
  }
  diagnostics.mutableLabelUrls = [...byUrl].sort((a, b) => b[1].statements - a[1].statements || (a[0] < b[0] ? -1 : 1))
    .map(([url, e]) => ({ url, statements: e.statements, labelDates: [...e.labelDates] }));

  const count = (w: RawQuote["where"]) => quotes.filter(q => q.where === w).length;
  return {
    records: sorted, byId, links, diagnostics,
    quoteCounts: { claimLines: count("claim"), defeaterBases: count("defeater-basis"), defeaterResolutions: count("defeater-resolution"), toolCardQuotes: count("tool"), total: quotes.length },
    toolCardIds: new Set(tools.flatMap(t => t.cards.map(c => `${t.id}#${c.id}`))),
    claimsById: new Map(claims.map(c => [c.id, c])), defeaters: graph.defeaters, inputs, consumers: graph.consumers,
  };
}

// -------------------------------------------------------------------------------------------------------- snapshot diff

export type SnapshotDiff = {
  /** Statements whose normalised text differs from the stored snapshot. */
  changed: { id: string; before: string; after: string }[];
  /** Named statements whose text is the same once whitespace is normalised: nothing goes stale. */
  unchanged: string[];
  /** Ids the registry does not hold. */
  unknown: string[];
  /** Claims that quote a changed statement, and those that rest on one through `premises`. */
  staleClaims: string[];
  /** The part of `staleClaims` that does not quote a changed statement itself. */
  staleViaPremises: string[];
  /** Defeaters whose basis or resolution quotes a changed statement. */
  staleDefeaters: string[];
  /** `tool#card` ids that quote a changed statement, or rest on a stale claim as a consumer. */
  staleCards: string[];
  /** Model inputs resting on a stale claim. */
  staleInputs: string[];
};

/**
 * What goes stale when stored statements change. A claim is stale when it quotes a changed statement, when a
 * defeater aimed at it does, or when a premise of it is stale. A card is stale when it quotes one or when a claim it
 * consumes is. An input is stale when the claim it rests on is. Whitespace-only edits are not changes.
 */
type DiffIndex = {
  defeaterClaim: Map<string, string>;
  dependentsByPremise: Map<string, string[]>;
  cardsByClaim: Map<string, string[]>;
  inputsByClaim: Map<string, string[]>;
};

const diffIndexCache = new WeakMap<StatementRegistry, DiffIndex>();

function diffIndexOf(registry: StatementRegistry): DiffIndex {
  const cached = diffIndexCache.get(registry);
  if (cached) return cached;
  const defeaterClaim = new Map<string, string>();
  for (const d of registry.defeaters) if ("claim" in d.target) defeaterClaim.set(d.id, d.target.claim);
  const dependentsByPremise = new Map<string, string[]>();
  for (const c of registry.claimsById.values()) {
    for (const p of c.premises) {
      let list = dependentsByPremise.get(p);
      if (!list) dependentsByPremise.set(p, (list = []));
      list.push(c.id);
    }
  }
  const cardsByClaim = new Map<string, string[]>();
  for (const k of registry.consumers) {
    const card = `${k.tool}#${k.card}`;
    for (const c of k.claims) {
      let list = cardsByClaim.get(c);
      if (!list) cardsByClaim.set(c, (list = []));
      list.push(card);
    }
  }
  const inputsByClaim = new Map<string, string[]>();
  for (const i of registry.inputs) {
    if (i.claim === undefined) continue;
    let list = inputsByClaim.get(i.claim);
    if (!list) inputsByClaim.set(i.claim, (list = []));
    list.push(i.id);
  }
  const idx: DiffIndex = { defeaterClaim, dependentsByPremise, cardsByClaim, inputsByClaim };
  diffIndexCache.set(registry, idx);
  return idx;
}

export function diffStatementSnapshots(registry: StatementRegistry, modified: Record<string, string> | ReadonlyMap<string, string>): SnapshotDiff {
  const entries = modified instanceof Map ? [...modified] : Object.entries(modified);
  const changed: SnapshotDiff["changed"] = [];
  const unchanged: string[] = [];
  const unknown: string[] = [];
  for (const [id, after] of entries) {
    const rec = registry.byId.get(id);
    if (!rec) { unknown.push(id); continue; }
    if (hashStatement(after) === rec.sha256) unchanged.push(id);
    else changed.push({ id, before: rec.text, after });
  }
  const idx = diffIndexOf(registry);
  const direct = new Set<string>(), defeaters = new Set<string>(), cards = new Set<string>();
  for (const { id } of changed) {
    const l = registry.links.get(id)!;
    l.citedByClaims.forEach(c => direct.add(c));
    l.citedByDefeaters.forEach(d => defeaters.add(d));
    l.citedByToolCards.forEach(c => cards.add(c));
  }
  // A defeater aimed at a claim puts that claim's standing in question.
  for (const d of defeaters) {
    const target = idx.defeaterClaim.get(d);
    if (target) direct.add(target);
  }
  const stale = new Set(direct);
  const queue = [...direct];
  for (let i = 0; i < queue.length; i++) {
    for (const dep of idx.dependentsByPremise.get(queue[i]) ?? []) {
      if (!stale.has(dep)) { stale.add(dep); queue.push(dep); }
    }
  }
  const inputSet = new Set<string>();
  for (const c of stale) {
    for (const card of idx.cardsByClaim.get(c) ?? []) cards.add(card);
    for (const inp of idx.inputsByClaim.get(c) ?? []) inputSet.add(inp);
  }
  const sort = (s: Iterable<string>) => [...s].sort();
  return {
    changed, unchanged, unknown,
    staleClaims: sort(stale), staleViaPremises: sort([...stale].filter(c => !direct.has(c))),
    staleDefeaters: sort(defeaters), staleCards: sort(cards), staleInputs: sort(inputSet),
  };
}

// ----------------------------------------------------------------------------------------------- regulatory replay

/** The span of days a possibly partial date (`2023`, `2023-05`, `2023-05-02`) can mean. */
export function dateSpan(date: string): { first: string; last: string; precision: "year" | "month" | "day" } {
  const [y, m, d] = date.split("-");
  if (d) return { first: date, last: date, precision: "day" };
  if (m) {
    const last = new Date(Date.UTC(Number(y), Number(m), 0)).getUTCDate();
    return { first: `${y}-${m}-01`, last: `${y}-${m}-${String(last).padStart(2, "0")}`, precision: "month" };
  }
  return { first: `${y}-01-01`, last: `${y}-12-31`, precision: "year" };
}

export type RegulatoryTransition = {
  recordId: string;
  authority: RegulatoryRecord["authority"];
  identifier: string;
  /** published: the record's status began. supersession: it replaced `supersedes`. */
  kind: "published" | "supersession" | "terminated" | "withdrawn";
  date: string;
  precision: "year" | "month" | "day";
  /** `certain` when every day the date can mean falls inside the window; `possible` when it straddles an end. */
  certainty: "certain" | "possible";
  to: RegulatoryRecord["status"];
  supersedes?: string;
  affectedClaims: string[];
  affectedToolCards: string[];
};

export type RegulatoryReplay = {
  asOf: string;
  current: string;
  transitions: RegulatoryTransition[];
  /**
   * Changes in confirmed status. `not-recorded` means no record was definitely in force yet. A partial
   * publication date can still yield a possible transition before the status is confirmed.
   */
  statusChanges: { recordId: string; asOf: RegulatoryRecord["status"] | "not-recorded"; current: RegulatoryRecord["status"] }[];
  affectedClaims: string[];
  affectedToolCards: string[];
  /** Records with no date in any source we hold: they cannot be replayed, and are named rather than guessed. */
  undated: string[];
};

/** The status a record held while it was in force: `inForceStatus` for a record that has since been superseded. */
const inForce = (r: RegulatoryRecord): RegulatoryRecord["status"] => (r.status === "superseded" ? (r.inForceStatus ?? "superseded") : r.status);

/** Status of a record at a date, given what supersedes it. */
function statusAt(rec: RegulatoryRecord, date: string, successors: RegulatoryRecord[]): RegulatoryRecord["status"] | "not-recorded" {
  if (!rec.effectiveDate) return inForce(rec);
  // Use the same inclusive end of the span for publication and supersession.
  if (dateSpan(rec.effectiveDate).last > date) return "not-recorded";
  for (const s of successors) if (s.effectiveDate && dateSpan(s.effectiveDate).last <= date) return "superseded";
  // A record stored as superseded was in force, under its own status, until its successor arrived.
  return inForce(rec);
}

/**
 * Every regulatory change in the window (asOf, current]: what became effective, what was terminated or withdrawn,
 * what superseded what, with the claims and cards each touches. A date that is only a month or a year is
 * `certain` only when the whole month or year lies in the window; a straddling one is `possible`. Undated records
 * are listed, not replayed.
 */
export function replayRegulatoryAsOf(records: readonly RegulatoryRecord[], asOfDate: string, currentDate: string): RegulatoryReplay {
  if (asOfDate > currentDate) throw new Error(`as-of date ${asOfDate} is after the current date ${currentDate}`);
  const byId = new Map(records.map(r => [r.id, r]));
  const successorsOf = (r: RegulatoryRecord) => records.filter(o => o.supersedes === r.id);
  const transitions: RegulatoryTransition[] = [];
  for (const r of records) {
    if (!r.effectiveDate) continue;
    const span = dateSpan(r.effectiveDate);
    // An empty window holds no day, so it holds no transition, not even a possible one of a partial date that straddles it.
    if (asOfDate === currentDate || span.last <= asOfDate || span.first > currentDate) continue;
    const certainty = span.first > asOfDate && span.last <= currentDate ? "certain" : "possible";
    const kind: RegulatoryTransition["kind"] = r.status === "terminated" ? "terminated" : r.status === "withdrawn" ? "withdrawn" : r.supersedes ? "supersession" : "published";
    const prior = r.supersedes ? byId.get(r.supersedes) : undefined;
    transitions.push({
      recordId: r.id, authority: r.authority, identifier: r.identifier, kind, date: r.effectiveDate, precision: span.precision, certainty, to: inForce(r),
      ...(r.supersedes ? { supersedes: r.supersedes } : {}),
      affectedClaims: [...new Set([...r.affectedClaims, ...(prior?.affectedClaims ?? [])])].sort(),
      affectedToolCards: [...new Set([...r.affectedToolCards, ...(prior?.affectedToolCards ?? [])])].sort(),
    });
  }
  transitions.sort((a, b) => dateSpan(a.date).first.localeCompare(dateSpan(b.date).first) || a.recordId.localeCompare(b.recordId));
  const statusChanges = records.flatMap(r => {
    const before = statusAt(r, asOfDate, successorsOf(r)), after = statusAt(r, currentDate, successorsOf(r));
    return before === after || after === "not-recorded" ? [] : [{ recordId: r.id, asOf: before, current: after }];
  }).sort((x, y) => x.recordId.localeCompare(y.recordId));
  return {
    asOf: asOfDate, current: currentDate, transitions, statusChanges,
    affectedClaims: [...new Set(transitions.flatMap(t => t.affectedClaims))].sort(),
    affectedToolCards: [...new Set(transitions.flatMap(t => t.affectedToolCards))].sort(),
    undated: records.filter(r => !r.effectiveDate).map(r => r.id).sort(),
  };
}

const registryIndexCache = new WeakMap<StatementRegistry, {
  byKey: Map<string, StatementRecord[]>;
  defeaterById: Map<string, StatementRegistry["defeaters"][number]>;
}>();

function registryIndex(registry: StatementRegistry) {
  let cached = registryIndexCache.get(registry);
  if (cached) return cached;
  const byKey = new Map<string, StatementRecord[]>();
  const add = (key: string, st: StatementRecord) => {
    const list = byKey.get(key);
    if (!list) byKey.set(key, [st]);
    else if (list[list.length - 1] !== st) list.push(st);
  };
  for (const r of registry.records) {
    add(regulatoryKey(r.url), r);
    for (const m of registry.links.get(r.id)?.mirrors ?? []) add(regulatoryKey(m), r);
  }
  const defeaterById = new Map<string, StatementRegistry["defeaters"][number]>();
  for (const d of registry.defeaters) defeaterById.set(d.id, d);
  cached = { byKey, defeaterById };
  registryIndexCache.set(registry, cached);
  return cached;
}

/**
 * The FDA's withdrawn-approvals table is one document holding independent decisions, so its URL says nothing about
 * which decision a quote supports. Each record of a row names the typed practice claim that quotes the row; the row's
 * statements, claims and cards are those of that passage alone.
 */
export const WITHDRAWAL_TABLE = "fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals";
export const WITHDRAWAL_ROWS: Record<string, { claim: string; drug: string; cancer: string }> = {
  "fda-adagrasib-cetuximab-2024-06-21": { claim: "mcrc-reg-fda-adagrasib-cetuximab", drug: "adagrasib", cancer: "colorectal" },
  "fda-ibrutinib-2023-05-18": { claim: "iml-fda-ibrutinib-withdrawal-date", drug: "ibrutinib", cancer: "mantle-cell-lymphoma" },
  "fda-ibrutinib-mzl-2023-05-18": { claim: "iml-fda-ibrutinib-mzl-withdrawal", drug: "ibrutinib", cancer: "marginal-zone-lymphoma" },
  "fda-opdivo-sclc-withdrawn-2020-12-29": { claim: "sclc-reg-fda-nivolumab-withdrawn", drug: "nivolumab", cancer: "sclc" },
  "fda-romidepsin-ptcl-withdrawn-2021-07-30": { claim: "tcl-reg-fda-romidepsin-ptcl-withdrawn", drug: "romidepsin", cancer: "peripheral-t-cell-lymphoma" },
  "fda-tecentriq-tnbc-withdrawn-2021-10-06": { claim: "mtnbc-reg-fda-atezolizumab-withdrawn", drug: "atezolizumab", cancer: "tnbc-metastatic" },
  "fda-zepzelca-relapse-withdrawn-2026-09-30": { claim: "sclc-us-relapse-withdrawn", drug: "lurbinectedin", cancer: "sclc" },
};

/**
 * The statements of a registry that a regulatory record owns: those of its document, by NICE number, DailyMed set id
 * or URL; for a row of a shared table, only the passage its row claim quotes (none for a row not named above).
 */
export function statementsOfRecord(registry: StatementRegistry, record: Pick<RegulatoryRecord, "id" | "url">): StatementRecord[] {
  const key = regulatoryKey(record.url);
  const statements = registryIndex(registry).byKey.get(key) ?? [];
  if (key !== WITHDRAWAL_TABLE) return [...statements];
  const row = WITHDRAWAL_ROWS[record.id];
  const quoted = new Set((row ? registry.claimsById.get(row.claim)?.evidence ?? [] : [])
    .flatMap(({ quote }) => (quote && regulatoryKey(quote.url) === key ? [hashStatement(quote.text)] : [])));
  return statements.filter(s => quoted.has(hashStatement(s.text)));
}

// ------------------------------------------------------------------------------------------------ regulatory audit

export type RegulatoryAudit = {
  problems: string[];
  /** Records with a successor / no successor; those with no date; statements owned by a record. */
  counts: { records: number; heads: number; superseded: number; undated: number; statementsOwned: number; statementsRegulatory: number };
};

/** The claims and cards the registry says rest on what a record owns, derived the way `affectedClaims` is declared. */
export function derivedImpact(registry: StatementRegistry, record: Pick<RegulatoryRecord, "id" | "url">): { claims: string[]; cards: string[]; checkedOn: string | undefined } {
  const key = regulatoryKey(record.url);
  const claims = new Set<string>(), cards = new Set<string>();
  let checkedOn: string | undefined;
  const { defeaterById } = registryIndex(registry);
  for (const st of statementsOfRecord(registry, record)) {
    const l = registry.links.get(st.id)!;
    // Shared verbatim class boilerplate across distinct regulatory documents (e.g. FDA PD-1/PD-L1 labels
    // with different DailyMed setids) merges into one StatementRecord; attribute a claim or defeater to this
    // record only when it actually quotes this record's document key.
    const multiDoc = l.mirrors.some(m => regulatoryKey(m) !== regulatoryKey(st.url));
    const stHash = multiDoc ? hashStatement(st.text) : undefined;
    for (const c of l.citedByClaims) {
      if (!multiDoc || (registry.claimsById.get(c)?.evidence ?? []).some(e => e.quote && regulatoryKey(e.quote.url) === key && hashStatement(e.quote.text) === stHash)) {
        claims.add(c);
      }
    }
    l.citedByToolCards.forEach(c => cards.add(c));
    for (const d of l.citedByDefeaters) {
      const def = defeaterById.get(d);
      if (!def) continue;
      if (multiDoc && (!("quote" in def.basis) || regulatoryKey(def.basis.quote.url) !== key || hashStatement(def.basis.quote.text) !== stHash)) continue;
      const t = def.target;
      if (t && "claim" in t) claims.add(t.claim);
    }
    if (!checkedOn || st.checkedOn > checkedOn) checkedOn = st.checkedOn;
  }
  return { claims: [...claims].sort(), cards: [...cards].sort(), checkedOn };
}

/**
 * Hold the regulatory chain to the registry: ids resolve, `supersedes` is acyclic and moves forward in time, each
 * document's declared claims and cards are the ones that quote it, every NICE, FDA, DailyMed or EMA statement belongs
 * to a record, and no record is dated after the day it was read.
 */
export function auditRegulatoryRecords(records: readonly RegulatoryRecord[], registry: StatementRegistry): RegulatoryAudit {
  const problems: string[] = [];
  const byId = new Map<string, RegulatoryRecord>();
  for (const r of records) {
    if (byId.has(r.id)) problems.push(`${r.id}: duplicate id`);
    byId.set(r.id, r);
  }
  const successors = new Map<string, string[]>();
  for (const r of records) {
    if (!r.supersedes) continue;
    const prior = byId.get(r.supersedes);
    if (!prior) { problems.push(`${r.id}: supersedes unknown record ${r.supersedes}`); continue; }
    (successors.get(prior.id) ?? successors.set(prior.id, []).get(prior.id)!).push(r.id);
    if (prior.authority !== r.authority || prior.identifier !== r.identifier) problems.push(`${r.id}: supersedes ${prior.id}, which is another document (${prior.authority} ${prior.identifier})`);
    if (r.effectiveDate && prior.effectiveDate && dateSpan(r.effectiveDate).first <= dateSpan(prior.effectiveDate).first) problems.push(`${r.id}: effective ${r.effectiveDate}, not after ${prior.id} (${prior.effectiveDate})`);
    if (prior.status !== "superseded") problems.push(`${prior.id}: replaced by ${r.id} but its status is ${prior.status}, not superseded`);
  }
  for (const r of records) {
    const seen = new Set<string>([r.id]);
    for (let cur = r.supersedes ? byId.get(r.supersedes) : undefined; cur; cur = cur.supersedes ? byId.get(cur.supersedes) : undefined) {
      if (seen.has(cur.id)) { problems.push(`${r.id}: supersedes chain returns to ${cur.id}`); break; }
      seen.add(cur.id);
    }
    if (r.status === "superseded" && !successors.has(r.id)) problems.push(`${r.id}: superseded, but no record supersedes it`);
    if (r.effectiveDate && dateSpan(r.effectiveDate).first > r.checkedOn) problems.push(`${r.id}: effective ${r.effectiveDate}, after it was read (${r.checkedOn})`);
    for (const c of r.affectedClaims) if (!registry.claimsById.has(c)) problems.push(`${r.id}: affected claim ${c} does not exist`);
    if (registry.toolCardIds.size) {
      for (const c of r.affectedToolCards) if (!registry.toolCardIds.has(c)) problems.push(`${r.id}: affected card ${c} does not exist`);
    }
  }
  const heads = records.filter(r => r.status !== "superseded");
  for (const r of records) {
    if (r.status === "superseded") {
      if (r.affectedClaims.length || r.affectedToolCards.length) problems.push(`${r.id}: a superseded record lists no claims or cards; they sit on its successor`);
      const succ = (successors.get(r.id) ?? []).map(i => byId.get(i)!).find(Boolean);
      if (succ && succ.checkedOn !== r.checkedOn) problems.push(`${r.id}: checkedOn ${r.checkedOn} differs from its successor's ${succ.checkedOn}`);
      continue;
    }
    const d = derivedImpact(registry, r);
    const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && [...a].sort().every((x, i) => x === [...b].sort()[i]);
    if (!d.claims.length && !d.cards.length) problems.push(`${r.id}: no statement in the registry quotes ${r.url}`);
    if (!same(r.affectedClaims, d.claims)) problems.push(`${r.id}: affectedClaims differ from the registry (missing ${d.claims.filter(c => !r.affectedClaims.includes(c)).join(", ") || "none"}; extra ${r.affectedClaims.filter(c => !d.claims.includes(c)).join(", ") || "none"})`);
    if (registry.toolCardIds.size && !same(r.affectedToolCards, d.cards)) problems.push(`${r.id}: affectedToolCards differ from the registry (missing ${d.cards.filter(c => !r.affectedToolCards.includes(c)).join(", ") || "none"}; extra ${r.affectedToolCards.filter(c => !d.cards.includes(c)).join(", ") || "none"})`);
    if (d.checkedOn && r.checkedOn !== d.checkedOn) problems.push(`${r.id}: checkedOn ${r.checkedOn}, but its latest quote was read ${d.checkedOn}`);
  }
  const owned = new Set(heads.flatMap(r => statementsOfRecord(registry, r).map(st => st.id)));
  const regulatory = registry.records.filter(r => ["nice", "fda", "dailymed", "ema"].includes(r.issuer));
  for (const st of regulatory) if (!owned.has(st.id)) problems.push(`statement ${st.id} (${st.url}) belongs to no regulatory record`);
  return {
    problems,
    counts: { records: records.length, heads: heads.length, superseded: records.length - heads.length, undated: records.filter(r => !r.effectiveDate).length, statementsOwned: owned.size, statementsRegulatory: regulatory.length },
  };
}
