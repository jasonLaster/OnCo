import { describe, expect, it } from "vitest";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { argumentData } from "@/data/reasoning";
import { REGULATORY_RECORDS, RegulatoryRecordSchema, type RegulatoryRecord } from "@/data/reasoning/regulatory";
import type { ArgumentData } from "./argument";
import {
  auditRegulatoryRecords, buildStatementRegistry, dateSpan, derivedImpact, diffStatementSnapshots, extractDocumentId, extractIssuer,
  extractSection, hashStatement, isMutableSource, normalizeStatement, rawSha256, regulatoryKey, replayRegulatoryAsOf, shingleSimilarity,
  statementsOfRecord, StatementRecordSchema, truncationReasons,
} from "./statements";

/**
 * Eval v3, probes 9 and 10.
 *
 *   9  statement-record-roundtrip   every quote in the 13 slices and 9 decision tools is one hashed statement; change
 *                                   one character of a stored snapshot and exactly the claims, defeaters, cards and
 *                                   inputs that rest on it go stale, and no others.
 *   10 regulatory-chain-replay      every regulatory record names real claims and cards, its supersession chain is
 *                                   acyclic and moves forward, and a replay from a snapshot date lists every change since.
 *
 * The expected sets here are computed from the raw data by loops that do not touch the registry's indexes, so the
 * registry is checked against the data and not against itself.
 */
const registry = buildStatementRegistry(argumentData, DECISION_TOOLS);
const SNAPSHOT = "2026-09-24", TODAY = "2026-12-12";

/** Every quote in the raw data with where it sits, read without the registry. */
function rawQuotes(data: ArgumentData = argumentData) {
  const out: { text: string; claim?: string; defeater?: string; card?: string }[] = [];
  for (const c of data.claims) for (const l of c.evidence) if (l.quote) out.push({ text: l.quote.text, claim: c.id });
  for (const d of data.defeaters) {
    if ("quote" in d.basis) out.push({ text: d.basis.quote.text, defeater: d.id });
    if (d.resolution && "quote" in d.resolution.basis) out.push({ text: d.resolution.basis.quote.text, defeater: d.id });
  }
  for (const t of DECISION_TOOLS) for (const c of t.cards) for (const q of c.quotes) out.push({ text: q.text, card: `${t.id}#${c.id}` });
  return out;
}

/** `hashStatement` remembered by text: the brute force hashes every raw quote once per statement, and the texts repeat. */
const shaByText = new Map<string, string>();
function shaOf(text: string) {
  let sha = shaByText.get(text);
  if (sha === undefined) shaByText.set(text, (sha = hashStatement(text)));
  return sha;
}

/** Independent raw-data lookup built once from `argumentData` + `DECISION_TOOLS` without touching `registry`. */
const rawQuotesBySha = new Map<string, ReturnType<typeof rawQuotes>>();
for (const q of rawQuotes()) {
  const sha = shaOf(q.text);
  const list = rawQuotesBySha.get(sha);
  if (list) list.push(q);
  else rawQuotesBySha.set(sha, [q]);
}
const rawDefeaterTarget = new Map<string, string>();
for (const d of argumentData.defeaters) if ("claim" in d.target) rawDefeaterTarget.set(d.id, d.target.claim);
const rawClaimsWithPremises = argumentData.claims.filter(c => c.premises.length > 0);
const rawCardsByClaim = new Map<string, string[]>();
for (const k of argumentData.consumers) {
  const card = `${k.tool}#${k.card}`;
  for (const c of k.claims) {
    const list = rawCardsByClaim.get(c);
    if (list) list.push(card);
    else rawCardsByClaim.set(c, [card]);
  }
}
const rawInputsByClaim = new Map<string, string[]>();
for (const i of argumentData.inputs) {
  if (!i.claim) continue;
  const list = rawInputsByClaim.get(i.claim);
  if (list) list.push(i.id);
  else rawInputsByClaim.set(i.claim, [i.id]);
}

/** What goes stale when the statement with this hash changes, computed independently of the registry's indexes. */
function bruteForceStale(sha: string) {
  const quotes = rawQuotesBySha.get(sha) ?? [];
  const claims = new Set(quotes.flatMap(q => (q.claim ? [q.claim] : [])));
  const defeaters = new Set(quotes.flatMap(q => (q.defeater ? [q.defeater] : [])));
  const cards = new Set(quotes.flatMap(q => (q.card ? [q.card] : [])));
  for (const id of defeaters) {
    const target = rawDefeaterTarget.get(id);
    if (target) claims.add(target);
  }
  for (let grew = true; grew;) {
    grew = false;
    for (const c of rawClaimsWithPremises) if (!claims.has(c.id) && c.premises.some(p => claims.has(p))) { claims.add(c.id); grew = true; }
  }
  const inputSet = new Set<string>();
  for (const c of claims) {
    for (const card of rawCardsByClaim.get(c) ?? []) cards.add(card);
    for (const inp of rawInputsByClaim.get(c) ?? []) inputSet.add(inp);
  }
  const sort = (xs: Iterable<string>) => [...xs].sort();
  return { claims: sort(claims), defeaters: sort(defeaters), cards: sort(cards), inputs: sort(inputSet) };
}

/** One character of a snapshot changed: the last character is replaced, so the text can never normalise back. */
const edit = (text: string) => text.slice(0, -1) + (text.endsWith("X") ? "Y" : "X");

describe("hashing", () => {
  it("is SHA-256 of whitespace-normalised text, with a separate hash of the stored bytes", () => {
    expect(rawSha256("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(hashStatement("  a  b\n c\t")).toBe(hashStatement("a b c"));
    expect(rawSha256("  a  b\n c\t")).not.toBe(rawSha256("a b c"));
    expect(normalizeStatement("a b")).toBe("a b");
  });

  it("changes on one character, and only whitespace is normalised", () => {
    const text = "Offer capecitabine in combination with oxaliplatin (CAPOX) for 3 months.";
    expect(hashStatement(text)).not.toBe(hashStatement(text.replace("3", "6")));
    expect(hashStatement(text)).not.toBe(hashStatement(text.toLowerCase()));
    expect(hashStatement(text)).not.toBe(hashStatement(text.replace("(", "[")));
  });
});

describe("issuer and source kind", () => {
  const cases: [string, string, string, string][] = [
    ["https://www.nice.org.uk/guidance/ng131/chapter/Recommendations", "NICE NG131, 1.3.14", "nice", "guideline"],
    ["https://www.nice.org.uk/guidance/ta886/chapter/1-Recommendations", "NICE TA886", "nice", "appraisal"],
    ["https://www.nice.org.uk/guidance/ta1052", "NICE TA1052", "nice", "appraisal"],
    ["https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287", "KEYTRUDA", "dailymed", "regulatory-label"],
    ["https://www.fda.gov/drugs/cancer-approvals/x", "FDA, approval", "fda", "regulatory-label"],
    ["https://www.ema.europa.eu/en/medicines/human/EPAR/teysuno", "EMA, Teysuno", "ema", "regulatory-label"],
    ["https://www.cancerresearchuk.org/about-cancer/pancreatic-cancer/treatment/treatment-decisions", "Cancer Research UK, treatment options", "cruk", "patient-charity"],
    ["https://www.pancreaticcancer.org.uk/information-and-support/x/", "Pancreatic Cancer UK, chemotherapy", "pancreatic-cancer-uk", "patient-charity"],
    ["https://www.macmillan.org.uk/x", "Macmillan, removing the breast", "macmillan", "patient-charity"],
    ["https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1455", "NCCN Guidelines", "nccn", "guideline"],
    ["https://www.baoms.org.uk/_userfiles/x/bad_guideline_basal_cell_carcinoma_2021.pdf", "Nasr et al., BAD guideline for adults with BCC, 2021", "bad", "guideline"],
    ["https://www.skinhealthinfo.org.uk/condition/basal-cell-carcinoma/", "BAD patient leaflet", "bad", "other"],
    ["https://www.nhs.uk/conditions/pancreatic-cancer/treatment/", "NHS, pancreatic cancer treatment", "nhs", "other"],
    ["https://europepmc.org/article/PMC/PMC9038818", "Foley et al., recommendation 4", "esgar", "guideline"],
    ["https://doi.org/10.1007/s00330-021-08384-w", "Foley et al., updated joint guidelines", "esgar", "guideline"],
    ["https://pubmed.ncbi.nlm.nih.gov/30856044/", "ASCO adjuvant therapy guideline", "asco", "guideline"],
    ["https://pubmed.ncbi.nlm.nih.gov/36681415/", "ASCOT, interpretation", "journal", "other"],
    ["https://pubmed.ncbi.nlm.nih.gov/26172135/", "AHPBA expert consensus, abstract", "ahpba", "guideline"],
  ];
  it.each(cases)("%s -> %s", (url, label, issuer, kind) => {
    const r = extractIssuer(url, label);
    expect([r.issuer, r.sourceKind]).toEqual([issuer, kind]);
  });

  it("recognises FDA drug application withdrawals without attributing the whole Federal Register to FDA", () => {
    const url = "https://www.federalregister.gov/documents/2021/11/01/2021-23729/allergan-sales-llc-et-al-withdrawal-of-approval-of-18-new-drug-applications";
    expect(extractIssuer(url, "Federal Register")).toEqual({ issuer: "fda", jurisdiction: "US", sourceKind: "regulatory-label" });
    expect(extractIssuer(url.replace("federalregister.gov", "federalregister.gov.example.org"), "FDA").issuer).not.toBe("fda");
    expect(extractIssuer("https://www.federalregister.gov/documents/other-notice", "Federal Register").issuer).not.toBe("fda");
  });

  it("never types a patient charity as a guideline", () => {
    expect(registry.records.filter(r => r.sourceKind === "patient-charity").every(r => ["cruk", "pancreatic-cancer-uk", "macmillan", "breast-cancer-now", "lbbc"].includes(r.issuer))).toBe(true);
    expect(registry.records.filter(r => r.sourceKind === "guideline").some(r => ["cruk", "pancreatic-cancer-uk", "macmillan", "breast-cancer-now", "lbbc", "nhs"].includes(r.issuer))).toBe(false);
  });

  it("names the document and the section a label points at, and not a year", () => {
    expect(extractDocumentId("https://www.nice.org.uk/guidance/ng122/chapter/Management")).toBe("ng122");
    expect(extractDocumentId("https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=abc")).toBe("setid-abc");
    expect(extractDocumentId("https://pubmed.ncbi.nlm.nih.gov/26172135/")).toBe("pmid-26172135");
    expect(extractSection("NICE NG131, 1.3.14")).toBe("1.3.14");
    expect(extractSection("NICE TA886: olaparib for adjuvant treatment, recommendation 1.1 (May 2023)")).toBe("1.1");
    expect(extractSection("Enhertu US label (DailyMed), 14 DESTINY-Breast05")).toBe("14");
    expect(extractSection("KEYTRUDA US prescribing information, section 14 (DailyMed, effective 16 October 2026)")).toBe("14");
    expect(extractSection("NICE CSG8, Box 1, community excision by GPs under DES/LES")).toBe("box-1");
    expect(extractSection("NICE NG131: prostate cancer, diagnosis and management (May 2019, last updated 15 December 2021)")).toBeUndefined();
    expect(extractSection("Foley et al., recommendation 4")).toBe("4");
  });

  it("calls a page mutable unless it is a fixed text", () => {
    expect(isMutableSource("https://www.nice.org.uk/guidance/ng131/chapter/Recommendations")).toBe(true);
    expect(isMutableSource("https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=x")).toBe(true);
    expect(isMutableSource("https://doi.org/10.1007/s00330-021-08384-w")).toBe(false);
    expect(isMutableSource("https://pubmed.ncbi.nlm.nih.gov/26172135/")).toBe(false);
    expect(isMutableSource("https://europepmc.org/article/PMC/PMC9038818")).toBe(false);
  });
});

describe("probe 9: the statement registry over the 13 slices and 9 decision tools", () => {
  it("reads every quote once: 302 claim lines, 38 defeater bases, 314 card quotes at the time of writing, matching a raw recount", () => {
    const raw = rawQuotes();
    expect(registry.quoteCounts.total).toBe(raw.length);
    expect(registry.quoteCounts.claimLines + registry.quoteCounts.defeaterBases + registry.quoteCounts.defeaterResolutions).toBe(raw.filter(q => !q.card).length);
    expect(registry.quoteCounts.toolCardQuotes).toBe(raw.filter(q => q.card).length);
    // The corpus only grows: the brief's floor of 340 slice quotes and 314 tool quotes.
    expect(registry.quoteCounts.claimLines + registry.quoteCounts.defeaterBases).toBeGreaterThanOrEqual(340);
    expect(registry.quoteCounts.toolCardQuotes).toBeGreaterThanOrEqual(314);
  });

  it("holds each record to its schema, with a unique id and a hash that is its text's", () => {
    expect(new Set(registry.records.map(r => r.id)).size).toBe(registry.records.length);
    for (const r of registry.records) {
      expect(StatementRecordSchema.safeParse(r).success, r.id).toBe(true);
      expect(r.sha256, r.id).toBe(hashStatement(r.text));
      expect(r.rawSha256, r.id).toBe(rawSha256(r.text));
      expect(r.id.endsWith(r.sha256.slice(0, 12)), r.id).toBe(true);
    }
    expect(new Set(registry.records.map(r => r.sha256)).size).toBe(registry.records.length);
  });

  it("deduplicates by content: every quote in the data resolves to exactly the statement its text hashes to, and cites it back", () => {
    const idBySha = new Map(registry.records.map(r => [r.sha256, r.id]));
    for (const q of rawQuotes()) {
      const id = idBySha.get(hashStatement(q.text));
      expect(id, q.text.slice(0, 60)).toBeDefined();
      const l = registry.links.get(id!)!;
      if (q.claim) expect(l.citedByClaims).toContain(q.claim);
      if (q.defeater) expect(l.citedByDefeaters).toContain(q.defeater);
      if (q.card) expect(l.citedByToolCards).toContain(q.card);
    }
    expect(registry.records.length).toBeLessThan(registry.quoteCounts.total);
  });

  it("has no statement that nothing cites", () => {
    for (const r of registry.records) {
      const l = registry.links.get(r.id)!;
      expect(l.citedByClaims.length + l.citedByDefeaters.length + l.citedByToolCards.length, r.id).toBeGreaterThan(0);
    }
  });

  it("records a model input against a statement exactly when the input's claim quotes it", () => {
    for (const r of registry.records) {
      const l = registry.links.get(r.id)!;
      const expected = argumentData.inputs.filter(i => i.claim && l.citedByClaims.includes(i.claim)).map(i => i.id).sort();
      expect([...l.citedByInputs].sort(), r.id).toEqual(expected);
    }
    expect(registry.records.some(r => registry.links.get(r.id)!.citedByInputs.length > 0)).toBe(true);
  });

  it("changes one character of a shared statement and finds exactly the claims, defeaters, cards and inputs that rest on it", () => {
    // The statement quoted by the most claims and cards: the most places to go wrong.
    const shared = [...registry.records].sort((a, b) => {
      const n = (r: typeof a) => registry.links.get(r.id)!.citedByClaims.length + registry.links.get(r.id)!.citedByToolCards.length;
      return n(b) - n(a) || (a.id < b.id ? -1 : 1);
    })[0]!;
    const l = registry.links.get(shared.id)!;
    expect(l.citedByClaims.length + l.citedByToolCards.length).toBeGreaterThan(1);
    const diff = diffStatementSnapshots(registry, { [shared.id]: edit(shared.text) });
    const want = bruteForceStale(shared.sha256);
    expect(diff.changed.map(c => c.id)).toEqual([shared.id]);
    expect(diff.unknown).toEqual([]);
    expect(diff.staleClaims).toEqual(want.claims);
    expect(diff.staleDefeaters).toEqual(want.defeaters);
    expect(diff.staleCards).toEqual(want.cards);
    expect(diff.staleInputs).toEqual(want.inputs);
    // Zero unrelated: a claim that does not quote it, is not aimed at by a defeater that does, and has no stale premise.
    const unrelated = argumentData.claims.filter(c => !want.claims.includes(c.id));
    expect(unrelated.length).toBeGreaterThan(0);
    expect(unrelated.some(c => diff.staleClaims.includes(c.id))).toBe(false);
    expect(DECISION_TOOLS.flatMap(t => t.cards.map(c => `${t.id}#${c.id}`)).filter(c => !want.cards.includes(c)).some(c => diff.staleCards.includes(c))).toBe(false);
  });

  it("is exact for every statement, not only a shared one", () => {
    for (const r of registry.records) {
      const diff = diffStatementSnapshots(registry, { [r.id]: edit(r.text) });
      const want = bruteForceStale(r.sha256);
      expect(diff.staleClaims, r.id).toEqual(want.claims);
      expect(diff.staleDefeaters, r.id).toEqual(want.defeaters);
      expect(diff.staleCards, r.id).toEqual(want.cards);
      expect(diff.staleInputs, r.id).toEqual(want.inputs);
      // The directly citing claims are always stale, and the rest are premises-dependants.
      const l = registry.links.get(r.id)!;
      for (const c of l.citedByClaims) expect(diff.staleClaims).toContain(c);
      for (const c of l.citedByToolCards) expect(diff.staleCards).toContain(c);
      for (const c of diff.staleViaPremises) expect(l.citedByClaims).not.toContain(c);
    }
  });

  it("marks a claim stale through the premises it rests on, and through a defeater aimed at it", () => {
    const withPremise = argumentData.claims.find(c => c.premises.length && argumentData.claims.some(p => c.premises.includes(p.id) && p.evidence.some(l => l.quote)));
    if (withPremise) {
      const premise = argumentData.claims.find(p => withPremise.premises.includes(p.id) && p.evidence.some(l => l.quote))!;
      const id = registry.records.find(r => registry.links.get(r.id)!.citedByClaims.includes(premise.id))!.id;
      const diff = diffStatementSnapshots(registry, { [id]: edit(registry.byId.get(id)!.text) });
      expect(diff.staleClaims).toContain(withPremise.id);
      expect(diff.staleViaPremises.length).toBeGreaterThanOrEqual(0);
    }
    const aimed = argumentData.defeaters.find(d => "quote" in d.basis && "claim" in d.target);
    expect(aimed).toBeDefined();
    const id = registry.records.find(r => registry.links.get(r.id)!.citedByDefeaters.includes(aimed!.id))!.id;
    const diff = diffStatementSnapshots(registry, { [id]: edit(registry.byId.get(id)!.text) });
    expect(diff.staleDefeaters).toContain(aimed!.id);
    expect(diff.staleClaims).toContain((aimed!.target as { claim: string }).claim);
  });

  it("round-trips: a stored snapshot, an edit and the edit undone leave nothing stale", () => {
    const r = registry.records[0]!;
    expect(diffStatementSnapshots(registry, { [r.id]: r.text })).toMatchObject({ changed: [], staleClaims: [], staleCards: [], staleInputs: [], staleDefeaters: [] });
    const edited = diffStatementSnapshots(registry, { [r.id]: edit(r.text) });
    expect(edited.changed).toHaveLength(1);
    expect(edited.changed[0]).toMatchObject({ before: r.text, after: edit(r.text) });
    expect(diffStatementSnapshots(registry, { [r.id]: edit(edit(r.text)) }).changed).toHaveLength(1);
    expect(diffStatementSnapshots(registry, { [r.id]: r.text.slice(0, -1) + r.text.slice(-1) }).changed).toEqual([]);
  });

  it("does not call a whitespace-only edit a change, and names an id it does not hold", () => {
    const r = registry.records.find(x => x.text.includes(" "))!;
    const diff = diffStatementSnapshots(registry, { [r.id]: `  ${r.text.replace(" ", "   ")}\n`, "nice:ng999:9.9.9:000000000000": "x" });
    expect(diff.changed).toEqual([]);
    expect(diff.unchanged).toEqual([r.id]);
    expect(diff.unknown).toEqual(["nice:ng999:9.9.9:000000000000"]);
    expect(diff.staleClaims).toEqual([]);
  });

  it("takes the union of two edits", () => {
    const [a, b] = [registry.records.find(r => registry.links.get(r.id)!.citedByClaims.length > 0)!, registry.records.filter(r => registry.links.get(r.id)!.citedByClaims.length > 0).at(-1)!];
    const both = diffStatementSnapshots(registry, { [a.id]: edit(a.text), [b.id]: edit(b.text) });
    const one = diffStatementSnapshots(registry, { [a.id]: edit(a.text) }), two = diffStatementSnapshots(registry, { [b.id]: edit(b.text) });
    expect(both.staleClaims).toEqual([...new Set([...one.staleClaims, ...two.staleClaims])].sort());
    expect(both.staleCards).toEqual([...new Set([...one.staleCards, ...two.staleCards])].sort());
  });
});

describe("probe 9: diagnostics", () => {
  const d = registry.diagnostics;

  it("finds a tool quote that no claim or defeater of its document backs, and only that", () => {
    expect(d.unlinkedToolQuotes.length).toBeGreaterThan(0);
    for (const u of d.unlinkedToolQuotes) {
      const l = registry.links.get(u.statementId)!;
      expect(l.citedByClaims).toEqual([]);
      expect(l.citedByDefeaters).toEqual([]);
      expect(l.citedByToolCards.length).toBeGreaterThan(0);
      const mine = normalizeStatement(registry.byId.get(u.statementId)!.text);
      const doc = registry.byId.get(u.statementId)!.documentId;
      expect(registry.records.some(o => o.documentId === doc && registry.links.get(o.id)!.citedByClaims.length + registry.links.get(o.id)!.citedByDefeaters.length > 0 && normalizeStatement(o.text).includes(mine))).toBe(false);
    }
    const linked = new Set([...d.unlinkedToolQuotes, ...d.excerptLinkedToolQuotes].map(u => u.statementId));
    const toolOnly = registry.records.filter(r => { const l = registry.links.get(r.id)!; return l.citedByToolCards.length && !l.citedByClaims.length && !l.citedByDefeaters.length; });
    expect(new Set(toolOnly.map(r => r.id))).toEqual(linked);
  });

  it("types a charity cited as a guideline from the lines that cite it", () => {
    expect(d.charityTypedAsGuideline.length).toBeGreaterThan(0);
    for (const c of d.charityTypedAsGuideline) {
      expect(registry.byId.get(c.statementId)!.sourceKind).toBe("patient-charity");
      for (const claim of c.claims) {
        const lines = argumentData.claims.find(x => x.id === claim)!.evidence.filter(l => l.quote && hashStatement(l.quote.text) === registry.byId.get(c.statementId)!.sha256);
        expect(lines.some(l => l.inference === "guideline" || l.inference === "regulatory")).toBe(true);
      }
    }
  });

  it("lists every live page once, and the label dates that vouch for it", () => {
    const urls = d.mutableLabelUrls.map(u => u.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain("https://www.nice.org.uk/guidance/ng131/chapter/Recommendations");
    expect(urls.some(u => u.includes("doi.org"))).toBe(false);
    expect(d.mutableLabelUrls.find(u => u.url.includes("ng131"))!.labelDates.length).toBeGreaterThan(0);
  });

  it("flags a quote that stops mid-thought", () => {
    expect(truncationReasons("Offer follow-up if any of the following apply:")).toEqual(['ends with ":"']);
    expect(truncationReasons("Offer follow-up.")).toEqual([]);
    expect(truncationReasons("Median 58.7 (39.2, NR)")).toEqual([]);
    expect(truncationReasons("Offer follow-up to people who")).toEqual(["no closing punctuation"]);
    expect(truncationReasons(`${"x ".repeat(330)}end.`)[0]).toMatch(/near the 700 cap/);
    for (const t of d.possibleTruncations) expect(truncationReasons(registry.byId.get(t.statementId)!.text)).toEqual(t.reasons);
  });

  it("finds one numbered recommendation held as two edited texts, and not two clauses of it", () => {
    expect(d.conflictingSectionTexts).toEqual([]);
    const claim = argumentData.claims.find(c => c.evidence.some(l => l.quote && /^NICE NG131, 1\.\d+\.\d+$/.test(l.quote.label) && l.quote.text.split(" ").length > 12))!;
    const line = claim.evidence.find(l => l.quote && /^NICE NG131, 1\.\d+\.\d+$/.test(l.quote.label) && l.quote.text.split(" ").length > 12)!;
    const edited = { ...claim, evidence: [...claim.evidence, { ...line, quote: { ...line.quote!, text: line.quote!.text.replace(/\b(\w{4,})\b/, "changed") } }] };
    const faulted = buildStatementRegistry({ ...argumentData, claims: argumentData.claims.map(c => (c.id === claim.id ? edited : c)) }, DECISION_TOOLS);
    expect(faulted.diagnostics.conflictingSectionTexts.length).toBeGreaterThan(0);
    expect(faulted.diagnostics.conflictingSectionTexts[0]!.similarity).toBeGreaterThanOrEqual(0.5);
    expect(shingleSimilarity("a b c d e f", "a b c d e f")).toBe(1);
    expect(shingleSimilarity("a b c d", "w x y z")).toBe(0);
  });

  it("keeps the live corpus free of self-cited rows and flags any synthetic one", () => {
    expect(d.selfCited).toEqual([]);
    const selfQuoted = {
      ...argumentData.claims[0]!,
      evidence: [...argumentData.claims[0]!.evidence, { direction: "supports" as const, inference: "guideline" as const, applicability: {}, quote: { label: "OnCo standard-of-care row: test", url: "https://onco.health/cancers/breast-cancer/", checkedOn: "2026-12-12", text: "Synthetic self-cited row." } }],
    };
    const faulted = buildStatementRegistry({ ...argumentData, claims: [selfQuoted, ...argumentData.claims.slice(1)] }, DECISION_TOOLS);
    expect(faulted.diagnostics.selfCited.length).toBeGreaterThan(0);
    for (const s of faulted.diagnostics.selfCited) expect(s.label).toMatch(/^OnCo/);
  });
});

describe("probe 10: the regulatory chain", () => {
  const audit = auditRegulatoryRecords(REGULATORY_RECORDS, registry);
  const byId = new Map(REGULATORY_RECORDS.map(r => [r.id, r]));

  it("passes the audit against the registry", () => {
    expect(audit.problems).toEqual([]);
    expect(audit.counts.statementsOwned).toBe(audit.counts.statementsRegulatory);
  });

  it("separates a terminated follicular lymphoma appraisal from a negative recommendation", () => {
    const carT = byId.get("nice-ta1186-2026-08-20")!;
    const combination = byId.get("nice-ta1206-2026-11-04")!;
    expect(carT.status).toBe("terminated");
    expect(statementsOfRecord(registry, carT)[0]!.text).toContain("did not provide an evidence submission");
    expect(registry.claimsById.get(carT.affectedClaims[0]!)!.situation.flSetting).toEqual(["relapsed-after-two-or-more-lines"]);
    expect(combination.status).toBe("not-recommended");
    expect(statementsOfRecord(registry, combination)[0]!.text).toContain("should not be used");
    expect(registry.claimsById.get(combination.affectedClaims[0]!)!.situation.flSetting).toEqual([
      "relapsed-after-one-line", "relapsed-after-two-or-more-lines",
    ]);
  });

  it("limits the commercial withdrawal of Grastofil to that filgrastim product", () => {
    const grastofil = byId.get("ema-grastofil-withdrawn-2025-01-13")!;
    const nivestim = byId.get("ema-nivestim-epar")!;
    const replay = replayRegulatoryAsOf([grastofil, nivestim], "2025-01-12", "2025-01-13");
    expect(replay.transitions).toMatchObject([
      { recordId: grastofil.id, kind: "withdrawn", affectedClaims: ["cup-reg-eu-grastofil-withdrawn"] },
    ]);
    expect(statementsOfRecord(registry, grastofil)[0]!.text).toContain("for commercial reasons");
    expect(nivestim.status).toBe("active-label");
    expect(statementsOfRecord(registry, nivestim)[0]!.text).toContain("mobilisation");
  });

  it("distinguishes the two HER2-low appraisals by prior treatment and outcome", () => {
    const endocrine = byId.get("nice-ta1112-2025-11-19")!;
    const chemotherapy = byId.get("nice-ta1197-2026-10-07")!;
    expect(endocrine.status).toBe("terminated");
    expect(statementsOfRecord(registry, endocrine)[0]!.text).toContain("2 or more endocrine treatments");
    expect(chemotherapy.status).toBe("optimized");
    expect(statementsOfRecord(registry, chemotherapy)[0]!.text).toContain("within 6 months");
  });

  it("keeps the two US penpulimab regimens separate within the same approval", () => {
    const first = registry.claimsById.get("npc-reg-fda-penpulimab-first")!;
    const later = registry.claimsById.get("npc-reg-fda-penpulimab-monotherapy")!;
    expect(first.situation.npcPriorSystemic).toEqual(["none"]);
    expect(first.evidence[0]!.quote!.text).toContain("cisplatin or carboplatin and gemcitabine");
    expect(later.situation.npcPriorSystemic).toEqual(["platinum"]);
    expect(later.evidence[0]!.quote!.text).toContain("at least one other prior line");
  });

  it("owns all three DaunoXome quotes and replays withdrawal on the effective date", () => {
    const record = byId.get("fda-daunoxome-withdrawn-2021-12-01")!;
    const statements = statementsOfRecord(registry, record);
    expect(statements.map(s => s.issuer)).toEqual(["fda", "fda", "fda"]);
    expect(replayRegulatoryAsOf([record], "2021-11-30", "2021-12-01").transitions).toMatchObject([
      { authority: "FDA", kind: "withdrawn", date: "2021-12-01", affectedClaims: ["ks-daunoxome-us-withdrawn"] },
    ]);
  });

  it("parses every record and gives each a distinct id", () => {
    expect(new Set(REGULATORY_RECORDS.map(r => r.id)).size).toBe(REGULATORY_RECORDS.length);
    for (const r of REGULATORY_RECORDS) expect(RegulatoryRecordSchema.safeParse(r).success, r.id).toBe(true);
  });

  it("keeps current source URLs distinct except for separate decisions in the FDA withdrawal table", () => {
    // Earlier versions of guidance can share the current chapter URL. The FDA lists multiple withdrawals on one page.
    const withdrawalTable = "https://www.fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals";
    const urls = REGULATORY_RECORDS
      .filter(r => r.status !== "superseded" && !(r.status === "withdrawn" && r.url === withdrawalTable))
      .map(r => r.url);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("names only real claims and real tool#card ids", () => {
    const cards = new Set(DECISION_TOOLS.flatMap(t => t.cards.map(c => `${t.id}#${c.id}`)));
    for (const r of REGULATORY_RECORDS) {
      for (const c of r.affectedClaims) expect(registry.claimsById.has(c), `${r.id} -> ${c}`).toBe(true);
      for (const c of r.affectedToolCards) expect(cards.has(c), `${r.id} -> ${c}`).toBe(true);
    }
  });

  it("covers each regulatory document's quotes, no more and no fewer", () => {
    for (const r of REGULATORY_RECORDS.filter(x => x.status !== "superseded")) {
      const d = derivedImpact(registry, r);
      expect([...r.affectedClaims].sort(), r.id).toEqual(d.claims);
      expect([...r.affectedToolCards].sort(), r.id).toEqual(d.cards);
      expect(statementsOfRecord(registry, r).length, r.id).toBeGreaterThan(0);
    }
  });

  it("has an acyclic supersedes chain that moves forward in time", () => {
    for (const r of REGULATORY_RECORDS) {
      const seen = new Set([r.id]);
      for (let cur = r.supersedes ? byId.get(r.supersedes) : undefined; cur; cur = cur.supersedes ? byId.get(cur.supersedes) : undefined) {
        expect(seen.has(cur.id), `${r.id} cycles at ${cur.id}`).toBe(false);
        seen.add(cur.id);
      }
      if (r.supersedes) {
        const prior = byId.get(r.supersedes)!;
        expect(dateSpan(r.effectiveDate!).first > dateSpan(prior.effectiveDate!).first).toBe(true);
        expect(prior.status).toBe("superseded");
      }
    }
    expect(REGULATORY_RECORDS.filter(r => r.supersedes).length).toBe(audit.counts.superseded);
  });

  it("catches a cycle, a dangling supersedes, an invented claim and a drifted list", () => {
    const base = REGULATORY_RECORDS.find(r => r.id === "nice-ng131-2021-12-15")!;
    const prior = byId.get("nice-ng131-2019-05")!;
    const swap = (edit: RegulatoryRecord[]) => auditRegulatoryRecords(edit, registry).problems;
    const rest = REGULATORY_RECORDS.filter(r => r.id !== prior.id && r.id !== base.id);
    expect(swap([...rest, base, { ...prior, supersedes: base.id }]).some(p => p.includes("returns to"))).toBe(true);
    expect(swap([...rest, { ...base, supersedes: "nice-ng131-1999" }, prior]).some(p => p.includes("unknown record"))).toBe(true);
    expect(swap([...rest, { ...base, affectedClaims: [...base.affectedClaims, "no-such-claim"] }, prior]).some(p => p.includes("does not exist"))).toBe(true);
    expect(swap([...rest, { ...base, affectedClaims: base.affectedClaims.slice(1) }, prior]).some(p => p.includes("affectedClaims differ"))).toBe(true);
    expect(swap(REGULATORY_RECORDS.filter(r => r.id !== "nice-ta1052-2025-04-02")).some(p => p.includes("belongs to no regulatory record"))).toBe(true);
    expect(swap([...rest, { ...base, effectiveDate: "2019-05" }, prior]).some(p => p.includes("not after"))).toBe(true);
    expect(swap([...rest, { ...base, effectiveDate: "2027-01-01" }, prior]).some(p => p.includes("after it was read"))).toBe(true);
  });

  it("replays 2026-09-24 against 2026-12-12: label revisions and the post-platinum withdrawal", () => {
    const replay = replayRegulatoryAsOf(REGULATORY_RECORDS, SNAPSHOT, TODAY);
    const revised = [
      "fda-nubeqa-label-2026-09-28", "fda-vinorelbine-label-2026-09-28", "fda-zepzelca-label-2026-09-30", "fda-zepzelca-relapse-withdrawn-2026-09-30", "nice-ta1195-2026-09-30", "fda-xospata-label-2026-10-01", "fda-jaypirca-label-2026-10-02",
      "fda-pirtobrutinib-first-2026-10-02", "fda-avastin-label-2026-10-06", "fda-ifex-label-2026-10-07", "fda-tucatinib-maintenance-2026-10-07", "nice-ta1197-2026-10-07", "fda-atezolizumab-colon-2026-10-08", "fda-orgovyx-label-2026-10-08", "fda-matulane-label-2026-10-09", "nice-ta1198-2026-10-13", "fda-busulfex-label-2026-10-14", "fda-nogapendekin-expanded-2026-10-14", "fda-tukysa-label-2026-10-14", "nice-ta1199-2026-10-14", "fda-kadcyla-label",
      "fda-keytruda-label-2026-10-16", "fda-keytruda-qlex-label-2026-10-16", "fda-pembrolizumab-tmb-high-2026-10-16", "fda-rucaparib-2026-10-16", "fda-sprycel-label-2026-10-16",
      "fda-tivdak-label-2026-10-16", "fda-cytarabine-label-2026-10-19", "fda-dostarlimab-2026-10-19", "fda-jemperli-label-2026-10-19",
      "fda-ayvakit-label-2026-10-20", "fda-inlexzo-label-2026-10-26", "fda-kymriah-label-2026-10-26", "fda-tabrecta-label-2026-10-26", "fda-talazoparib-enzalutamide-2026-10-26", "fda-anktiva-label-2026-10-27", "fda-carmustine-label-2026-10-27", "fda-piqray-label-2026-10-28", "fda-talzenna-label-2026-10-28", "fda-methotrexate-injection-label-2026-10-29",
      "fda-xalkori-label-2026-10-29", "fda-lumakras-label-2026-11-03", "nice-ta1206-2026-11-04", "fda-amivantamab-hyaluronidase-2026-11-05", "fda-welireg-label-2026-11-06", "fda-mimrylo-label-2026-11-07", "fda-darzalex-label-2026-11-10", "fda-pimicotinib-2026-11-10", "fda-fotivda-label-2026-11-11", "fda-orserdu-label-2026-11-11", "ema-ruxolitinib-zentiva-epar", "fda-axycis-label-2026-11-12", "nice-htg786-2026-11-12",
      "ema-pebrilzo-epar", "fda-durvalumab-enfortumab-bladder-2026-11-13", "fda-herceptin-label-2026-11-13", "fda-imfinzi-label-2026-11-13", "fda-phesgo-label-2026-11-13", "fda-rozlytrek-label-2026-11-13", "fda-tecentriq-hybreza-label-2026-11-13", "fda-tecentriq-label-2026-11-13",
      "ema-gevalka-epar", "ema-rasonque-epar", "fda-akynzeo-label-2026-11-16", "fda-giredestrant-everolimus-2026-11-16", "fda-breyanzi-label-2026-11-17", "fda-neladalkib-2026-11-17", "fda-gazyva-label-2026-11-18", "fda-lazcluze-label-2026-11-18", "fda-lonsurf-label-2026-11-18", "nice-ta1208-2026-11-18", "fda-gavreto-label-2026-11-19", "fda-doxorubicin-label-2026-11-20", "fda-votrient-label-2026-11-20", "fda-giredestrant-adjuvant-2026-11-23",
      "fda-bezuclastinib-sunitinib-2026-11-24", "fda-elahere-label-2026-11-24", "fda-thalomid-label-2026-11-24", "fda-oncaspar-label-2026-11-27", "fda-cabometyx-label-2026-11-30", "fda-columvi-label-2026-11-30", "fda-cometriq-label-2026-11-30", "fda-ibrance-label-2026-11-30", "fda-xeloda-label-2026-11-30",
      "fda-asparlas-label-2026-12-02", "fda-tirabrutinib-2026-12-03", "fda-velexbru-label-2026-12-03", "nice-ta1213-2026-12-03", "fda-turalio-label-2026-12-04", "fda-prednisone-label-2026-12-08", "fda-vykoura-label-2026-12-09",
      "fda-talquetamab-myeloma-2026-12-10",
      "fda-teclistamab-monotherapy-2026-12-10",
      "fda-pemetrexed-label-2026-12-11",
    ];
    expect(replay.transitions.map(t => t.recordId)).toEqual(revised);
    expect(replay.transitions.find(t => t.recordId === "fda-zepzelca-relapse-withdrawn-2026-09-30")).toMatchObject({ kind: "withdrawn", certainty: "certain", precision: "day", date: "2026-09-30", to: "withdrawn" });
    expect(replay.transitions.find(t => t.recordId === "fda-zepzelca-label-2026-09-30")).toMatchObject({ kind: "published", certainty: "certain", precision: "day", date: "2026-09-30", to: "active-label" });
    expect(replay.affectedClaims).toEqual([...new Set(revised.flatMap(id => byId.get(id)!.affectedClaims))].sort());
    expect(replay.affectedToolCards).toEqual([...new Set(revised.flatMap(id => byId.get(id)!.affectedToolCards))].sort());
    const exceptions: Record<string, RegulatoryRecord["status"]> = {
      "fda-zepzelca-relapse-withdrawn-2026-09-30": "withdrawn",
      "nice-ta1195-2026-09-30": "optimized",
      "nice-ta1206-2026-11-04": "not-recommended",
      "nice-ta1197-2026-10-07": "optimized",
      "nice-ta1198-2026-10-13": "terminated",
      "nice-ta1199-2026-10-14": "optimized",
      "nice-htg786-2026-11-12": "optimized",
      "nice-ta1208-2026-11-18": "not-recommended",
      "nice-ta1213-2026-12-03": "optimized",
    };
    expect(replay.statusChanges).toEqual(revised.map(recordId => ({
      recordId, asOf: "not-recorded", current: exceptions[recordId] ?? "active-label",
    })).sort((a, b) => a.recordId.localeCompare(b.recordId)));
    // The labels and approvals with no date are named, not guessed.
    expect(replay.undated.sort()).toEqual(REGULATORY_RECORDS.filter(r => !r.effectiveDate).map(r => r.id).sort());
    expect(replay.undated.length).toBeGreaterThan(0);
  });

  it("keeps the US and EU T-cell ALL indications and the asparaginase allergy criteria distinct", () => {
    for (const region of ["us", "eu"]) {
      const treatment = registry.claimsById.get(`all-reg-${region}-nelarabine`)!;
      expect(treatment.situation).toMatchObject({ allSetting: ["relapsed-refractory"], allLineage: ["t-cell"] });
      expect(treatment.evidence[0]!.quote!.text).toMatch(/at least (2|two) chemotherapy regimens/);
    }
    const allergy = registry.claimsById.get("all-reg-us-pegaspargase-allergy")!;
    expect(allergy.evidence[0]!.quote!.text).toContain("native forms of L-asparaginase");
    expect(registry.claimsById.get("all-reg-us-rylaze")!.evidence[0]!.quote!.text).toContain("E. coli -derived asparaginase");
    expect(byId.get("fda-oncaspar-label-2026-11-27")!.affectedClaims).toEqual([
      "all-pegaspargase-contra-thrombosis-pancreatitis-hepatic",
      "all-reg-us-pegaspargase-allergy",
      "all-reg-us-pegaspargase-first",
      "all-pegaspargase-warn-anaph-panc-vod",
    ]);
  });

  it("distinguishes a melanoma indication from evidence in uveal melanoma", () => {
    const claim = registry.claimsById.get("um-reg-us-relativity-exclusion")!;
    expect(claim.situation.cancer).toBe("uveal-melanoma");
    expect(claim.evidence.map(e => e.quote!.text)).toEqual([
      expect.stringContaining("unresectable or metastatic melanoma"),
      expect.stringContaining("RELATIVITY-047"),
      expect.stringMatching(/trial excluded .*uveal melanoma/),
    ]);
  });

  it("retains the different evidence limits on skin and parotid procedures", () => {
    const record = byId.get("nice-htg99-2006-02-22")!;
    expect(derivedImpact(registry, record).claims).toEqual(["bcc-reg-nice-photodynamic-therapy", "cscc-reg-nice-photodynamic-therapy"]);
    expect(registry.claimsById.get("bcc-reg-nice-photodynamic-therapy")!.evidence[0]!.quote!.text).toContain("normal arrangements");
    expect(registry.claimsById.get("cscc-reg-nice-photodynamic-therapy")!.evidence[0]!.quote!.text).toContain("risk of metastasis");
    expect(registry.claimsById.get("sg-reg-nice-parotid-photodynamic")!.evidence[0]!.quote!.text).toContain("special arrangements");
  });

  it("separates the European aflibercept indication, negative NICE advice and a terminated appraisal", () => {
    expect(byId.get("ema-zaltrap-epar")).toMatchObject({ status: "active-label", effectiveDate: "2013-02-01" });
    expect(byId.get("nice-ta307-2014-03-25")!.status).toBe("not-recommended");
    const record = byId.get("nice-ta608-2019-10-30")!;
    expect(record.status).toBe("terminated");
    expect(statementsOfRecord(registry, record)[0]!.text).toContain("Janssen did not provide an evidence submission");
  });

  it("keeps the elotuzumab partners tied to their own prior therapy requirements", () => {
    const earlier = registry.claimsById.get("mm-reg-us-elotuzumab-lenalidomide")!;
    const later = registry.claimsById.get("mm-reg-us-elotuzumab-pomalidomide")!;
    expect(earlier.situation.priorMyelomaLines).toEqual(["one", "two", "three"]);
    expect(later.situation.priorMyelomaLines).toEqual(["two", "three", "four", "five-or-more"]);
    expect(later.evidence[0]!.quote!.text).toContain("including lenalidomide and a proteasome inhibitor");
    expect(later.evidence[0]!.quote!.url).toBe(earlier.evidence[0]!.quote!.url);
  });

  it("keeps cisplatin supportive care separate from a tumour indication", () => {
    const claim = registry.claimsById.get("egct-reg-eu-cisplatin-antiemetic")!;
    expect(claim).toMatchObject({
      kind: "practice", situation: { cancer: "extragonadal-germ-cell-tumour" }, intervention: ["netupitant-palonosetron"],
    });
    expect(claim.evidence[0]!.quote!.text).toContain("highly emetogenic cisplatin based cancer chemotherapy");
    expect(claim.evidence[1]!.quote!.text).toContain("netupitant and palonosetron (capsules)");
  });

  it("links extragonadal germ cell safety claims to the same US labels as testicular treatment", () => {
    for (const [drug, claim, warning] of [
      ["cisplatin", "cisplatin-kidney", "monitor renal function and electrolytes"],
      ["bleomycin", "bleomycin-lung", "dyspnea"],
      ["etoposide", "etoposide-leukaemia", "leukemic syndrome is unclear"],
      ["ifosfamide", "ifosfamide-mesna", "hemorrhagic cystitis"],
    ]) {
      const safety = registry.claimsById.get("egct-reg-us-" + claim)!;
      const treatment = registry.claimsById.get("tgct-reg-us-" + drug)!;
      expect(safety.situation.cancer).toBe("extragonadal-germ-cell-tumour");
      expect(safety.evidence[0]!.quote).toMatchObject({
        url: treatment.evidence[0]!.quote!.url, checkedOn: "2026-12-12", text: expect.stringContaining(warning),
      });
    }
  });

  it("dates the regular prostate rucaparib approval separately from its accelerated history", () => {
    const record = byId.get("fda-rucaparib-prostate-2025-12-17")!;
    expect(record.identifier).toContain("regular approval");
    const lines = registry.claimsById.get("mpro-reg-fda-rucaparib-prostate")!.evidence;
    expect(lines[0]!.quote!.text).toContain("FDA grants regular approval");
    expect(lines[1]!.quote!.text).toContain("granted accelerated approval in 2020");
  });

  it("separates the Pluvicto decisions by taxane history and hormone sensitivity", () => {
    const terminated = byId.get("nice-ta1179-2026-07-16")!;
    expect(replayRegulatoryAsOf([terminated], "2026-07-15", "2026-07-16").transitions).toMatchObject([
      { kind: "terminated", affectedClaims: ["mpro-reg-nice-pluvicto-before-taxane"] },
    ]);
    expect(statementsOfRecord(registry, terminated)[0]!.text).toContain("did not provide an evidence submission");
    expect(byId.get("nice-ta930-2023-11-15")!.status).toBe("not-recommended");
    const delay = registry.claimsById.get("mpro-reg-fda-pluvicto-before-taxane")!;
    expect(delay.situation).toMatchObject({ prostateDiseaseState: ["mcrpc"], priorArpi: ["given"], psmaPet: ["positive"] });
    expect(delay.evidence[0]!.quote!.text).toContain("appropriate to delay taxane-based chemotherapy");
    expect(registry.claimsById.get("mpro-reg-fda-pluvicto-sensitive")!.situation).toMatchObject({
      prostateDiseaseState: ["mhspc"], psmaPet: ["positive"],
    });
  });

  it("keeps the two renal lenvatinib partners and their treatment lines distinct", () => {
    const first = registry.claimsById.get("rcc-reg-eu-lenvatinib-pembrolizumab")!;
    const later = registry.claimsById.get("rcc-reg-eu-lenvatinib-everolimus")!;
    expect(first).toMatchObject({ situation: { phase: ["metastatic-first-line"] }, intervention: ["lenvatinib", "pembrolizumab"] });
    expect(later).toMatchObject({ situation: { phase: ["metastatic-later-line"] }, intervention: ["lenvatinib", "everolimus"] });
    expect(later.evidence[0]!.quote!.text).toContain("following one prior vascular endothelial growth factor");
    expect(registry.claimsById.get("rcc-reg-nice-lenvatinib-everolimus")!.evidence[0]!.quote!.text).toContain("performance status score is 0 or 1");
  });

  it("preserves the indications and stopping rules for transplant-eligible myeloma", () => {
    for (const region of ["fda", "nice"]) {
      expect(registry.claimsById.get(`mm-reg-${region}-daratumumab-vrd`)!.situation.myelomaTransplant).toEqual(["ineligible"]);
      expect(registry.claimsById.get(`mm-reg-${region}-daratumumab-vrd-transplant`)!.situation.myelomaTransplant).toEqual(["eligible"]);
    }
    const lines = registry.claimsById.get("mm-reg-nice-daratumumab-vrd-transplant")!.evidence;
    expect(lines.map(l => l.quote!.text)).toEqual([
      expect.stringContaining("induction and consolidation treatment"),
      expect.stringContaining("at least 24 months of maintenance treatment if MRD has remained negative for 12 months"),
      expect.stringContaining("if the condition has progressed"),
    ]);
  });

  it("retains both the indication and the EMA overview restriction for imetelstat", () => {
    const record = byId.get("ema-rytelo-epar")!;
    expect(record).toMatchObject({ effectiveDate: "2025-03-07", affectedClaims: ["mds-reg-eu-imetelstat"] });
    expect(statementsOfRecord(registry, record).map(s => s.text)).toEqual(expect.arrayContaining([
      expect.stringContaining("ineligible for erythropoiesis-stimulating agents"),
      expect.stringContaining("does not have an isolated deletion 5q"),
    ]));
  });

  it("distinguishes negative NICE advice from a missing submission and EU authorisation", () => {
    expect(byId.get("nice-ta883-2023-05-03")).toMatchObject({ status: "not-recommended", affectedClaims: ["dlbcl-reg-nice-tafasitamab"] });
    expect(byId.get("ema-minjuvi-epar")!.status).toBe("active-label");
    expect(byId.get("nice-ta434-2017-03-22")!.status).toBe("terminated");
    expect(registry.claimsById.get("iml-reg-nice-epcoritamab-fl")!.evidence[0]!.quote!.text).toContain("stopped after 3 years");
    expect(registry.claimsById.get("mel-reg-nice-nivolumab-relatlimab")!.evidence[0]!.quote!.text).toContain("stopped after 2 years");
  });

  it("separates neuroblastoma relapse treatment from post-antibody relapse prevention", () => {
    const relapse = registry.claimsById.get("nb-reg-us-naxitamab")!;
    expect(relapse.situation.nblSetting).toEqual(["relapse"]);
    expect(relapse.evidence[0]!.quote).toMatchObject({ checkedOn: "2026-12-12", url: byId.get("fda-danyelza-label-2026-08-07")!.url });
    const passage = relapse.evidence[0]!.quote!.text;
    expect(passage).toContain("1 year of age and older");
    expect(passage).toContain("in the bone or bone marrow");
    expect(passage).toContain("partial response, minor response, or stable disease");
    expect(passage).toContain("accelerated approval");
    const prevention = registry.claimsById.get("nb-reg-us-eflornithine")!;
    expect(prevention.situation).toMatchObject({ nblPhase: ["after-antibody"], nblPostAntibodyResponse: ["partial-or-better"] });
    expect(prevention.evidence[0]!.quote!.text).toContain("including anti-GD2 immunotherapy");
    expect(byId.get("fda-iwilfin-label-2026-03-26")!.affectedClaims).toEqual([
      prevention.id,
      "nb-eflornithine-warn-myelo-hepato-hearing",
      "bsarc-eflornithine-warn-myelo-hepato-hearing",
    ]);
  });

  it("distinguishes managed access, previously treated disease and non-recommendation for RET fusion-positive NSCLC", () => {
    const first = registry.claimsById.get("mnsclc-reg-nice-selpercatinib-first")!;
    const later = registry.claimsById.get("mnsclc-reg-nice-selpercatinib-later")!;
    expect(first.situation.phase).toEqual(["metastatic-first-line"]);
    expect(first.evidence[0]!.quote!.text).toContain("managed access agreement");
    expect(later.situation.phase).toEqual(["metastatic-later-line"]);
    expect(later.evidence[0]!.quote!.text).toContain("has not been treated with a RET inhibitor");
    expect(byId.get("nice-ta812-2022-08-03")).toMatchObject({
      status: "not-recommended", affectedClaims: ["mnsclc-reg-nice-pralsetinib"],
    });
  });

  it("keeps KRAS G12C lung monotherapy distinct from the colorectal combinations", () => {
    const lung = registry.claimsById.get("mnsclc-reg-eu-adagrasib")!;
    expect(lung.intervention).toEqual(["adagrasib"]);
    expect(lung.situation.driverAlteration).toEqual(["kras-g12c"]);
    expect(lung.evidence[0]!.quote!.text).toContain("disease progression after at least one prior systemic therapy");
    for (const pair of [["adagrasib", "cetuximab"], ["sotorasib", "panitumumab"]]) {
      const claim = registry.claimsById.get("mcrc-reg-fda-" + pair.join("-"))!;
      expect(claim.intervention).toEqual(pair);
      expect(claim.situation).toMatchObject({ cancer: "colorectal", rasStatus: ["kras-g12c"] });
      expect(claim.evidence[0]!.quote!.text).toContain("fluoropyrimidine-, oxaliplatin-, and irinotecan-based chemotherapy");
    }
  });

  it("keeps the two early HER2-positive breast cancer approval passages on their own sides of surgery", () => {
    const before = registry.claimsById.get("her2-reg-fda-trastuzumab-deruxtecan-neoadjuvant")!;
    const after = registry.claimsById.get("her2-reg-fda-trastuzumab-deruxtecan-residual")!;
    expect(before.situation).toMatchObject({ phase: ["neoadjuvant"], clinicalStage: ["II", "III"] });
    expect(before.evidence[0]!.quote!.text).toContain("followed by a taxane, trastuzumab, and pertuzumab");
    expect(after.situation.phase).toEqual(["post-neoadjuvant"]);
    expect(after.situation.pathologicResponse).not.toContain("pcr");
    expect(after.evidence[1]!.quote!.text).toContain("residual invasive disease following neoadjuvant treatment");
    expect(byId.get("fda-trastuzumab-deruxtecan-early-2026-05-15")!.affectedClaims).toEqual([before.id, after.id]);
  });

  it("preserves both age thresholds for adjuvant atezolizumab in stage III dMMR colon cancer", () => {
    const claim = registry.claimsById.get("colon-reg-fda-atezolizumab-colon")!;
    expect(claim.situation).toMatchObject({
      primarySite: ["colon"], clinicalStage: ["III"], mismatchRepair: ["deficient"], phase: ["adjuvant-after-primary-surgery"],
    });
    const text = claim.evidence[0]!.quote!.text;
    expect(text).toContain("two years of age and older with Stage III mismatch repair deficient");
    expect(text).toContain("12 years of age and older who weigh 40 kg or greater");
  });

  it("replays the December myeloma approvals with separate prior treatment requirements", () => {
    const day = replayRegulatoryAsOf(REGULATORY_RECORDS, "2026-12-09", "2026-12-10");
    expect(day.affectedClaims).toEqual([
      "mm-reg-fda-talquetamab-daratumumab", "mm-reg-fda-talquetamab-traditional",
      "mm-reg-fda-teclistamab-one-line", "mm-reg-fda-teclistamab-two-or-more",
    ]);
    const one = registry.claimsById.get("mm-reg-fda-teclistamab-one-line")!;
    expect(one.situation.priorMyelomaLines).toEqual(["one"]);
    expect(one.evidence[0]!.quote!.text).toContain("one prior line of therapy including an immunomodulatory agent and an anti-CD38 monoclonal antibody");
    const later = registry.claimsById.get("mm-reg-fda-teclistamab-two-or-more")!;
    expect(later.situation.priorMyelomaLines).toEqual(["two", "three", "four", "five-or-more"]);
    expect(later.situation.myelomaExposure).toEqual(["triple-class", "triple-class-refractory"]);
    expect(registry.claimsById.get("mm-reg-fda-talquetamab-traditional")!.evidence[0]!.quote!.text).toContain("traditional approval");
  });

  it("keeps the US and EU myeloma treatment thresholds and NICE managed access distinct", () => {
    const lines = (id: string) => registry.claimsById.get(id)!.situation.priorMyelomaLines;
    expect(lines("mm-reg-us-linvoseltamab")).toEqual(["four", "five-or-more"]);
    expect(lines("mm-reg-eu-linvoseltamab")).toEqual(["three", "four", "five-or-more"]);
    expect(derivedImpact(registry, byId.get("ema-lynozyfic-epar")!).claims).toEqual(["mm-reg-eu-linvoseltamab"]);
    expect(lines("mm-reg-us-belantamab-vd")).toEqual(["two", "three", "four", "five-or-more"]);
    expect(lines("mm-reg-eu-belantamab-vd")).toContain("one");
    expect(registry.claimsById.get("mm-reg-nice-elranatamab")!.evidence[0]!.quote!.text).toContain("managed access agreement");
  });

  it("separates transplant suitability for second-line liso-cel from the later NICE appraisal", () => {
    expect(registry.claimsById.get("dlbcl-reg-us-liso-cel-transplant-ineligible")!.situation.transplantEligibility).toEqual(["ineligible"]);
    expect(registry.claimsById.get("dlbcl-reg-nice-liso-cel-early")!.situation.transplantEligibility).toEqual(["eligible"]);
    expect(registry.claimsById.get("dlbcl-reg-nice-liso-cel-later")!.situation.dlbclLine).toEqual(["third-line-or-later"]);
    expect(byId.get("nice-ta1159-2026-06-03")!.affectedClaims).toEqual(["dlbcl-reg-nice-liso-cel-later"]);
  });

  it("distinguishes prostate mutation testing, taxane history and the two negative NICE outcomes", () => {
    const claim = (id: string) => registry.claimsById.get("mpro-reg-" + id)!;
    expect(claim("us-talazoparib").situation.hrrAlteration).toEqual(["brca1-brca2-atm", "other-hrr"]);
    expect(claim("eu-talazoparib").evidence[1]!.quote!.text).toContain("no requirement for tumour mutation testing");
    expect(claim("nice-talazoparib").evidence[0]!.quote!.text).toContain("abiraterone plus prednisolone is not tolerated");
    expect(claim("us-pluvicto").evidence[0]!.quote!.text).toContain("appropriate to delay taxane-based chemotherapy");
    expect(claim("us-pluvicto").situation.priorTaxane).toBeUndefined();
    expect(claim("eu-pluvicto").situation.priorTaxane).toEqual(["given"]);
    expect(byId.get("nice-ta930-2023-11-15")!.status).toBe("not-recommended");
    expect(byId.get("nice-ta1032-2025-01-22")!.status).toBe("terminated");
  });

  it("replays the two NICE dostarlimab populations on their own publication dates", () => {
    const records = [byId.get("nice-ta1064-2025-05-22")!, byId.get("nice-ta1117-2025-12-16")!];
    expect(replayRegulatoryAsOf(records, "2025-05-21", "2025-12-16").transitions).toMatchObject([
      { date: "2025-05-22", affectedClaims: ["gyn-reg-nice-dostarlimab-dmmr"] },
      { date: "2025-12-16", affectedClaims: ["gyn-reg-nice-dostarlimab-pmmr"] },
    ]);
    expect(registry.claimsById.get("gyn-reg-nice-dostarlimab-dmmr")!.situation.mismatchRepair).toEqual(["deficient"]);
    expect(registry.claimsById.get("gyn-reg-nice-dostarlimab-pmmr")!.situation.mismatchRepair).toEqual(["proficient"]);
  });

  it("keeps elacestrant treatment history specific to each authority", () => {
    const claim = (region: string) => registry.claimsById.get(`mhrpos-reg-${region}-elacestrant`)!;
    for (const region of ["us", "eu", "nice"]) expect(claim(region).situation.esr1Mutation).toEqual(["mutated"]);
    expect(claim("us").evidence[0]!.quote!.text).toContain("at least one line of endocrine therapy");
    expect(claim("eu").evidence[0]!.quote!.text).toContain("including a CDK 4/6 inhibitor");
    expect(claim("nice").evidence[0]!.quote!.text).toContain("at least 12 months of endocrine treatment plus a CDK 4 and 6 inhibitor");
  });

  it("separates the sacituzumab indications and the two NICE appraisals", () => {
    expect(registry.claimsById.get("mtnbc-reg-us-sacituzumab-alone")!.situation.checkpointEligibility).toEqual(["ineligible"]);
    const combination = registry.claimsById.get("mtnbc-reg-us-sacituzumab-pembrolizumab")!;
    expect(combination.situation.pdl1Cps).toEqual(["10-or-more"]);
    expect(combination.evidence[0]!.quote!.text).toContain("CPS ≥ 10");
    expect(byId.get("nice-ta819-2022-08-17")).toMatchObject({ status: "optimized", affectedClaims: ["mtnbc-reg-nice-sacituzumab-later"] });
    expect(byId.get("nice-ta1089-2025-08-13")).toMatchObject({ status: "terminated", affectedClaims: ["mhrpos-reg-nice-sacituzumab-govitecan"] });
  });

  it("replays the discontinued ROS1 appraisal without changing the NTRK claims on the same labels", () => {
    const records = ["fda-augtyro-label-2024-06-13", "ema-augtyro-epar", "nice-gid-ta11302-2026-02-10"].map(id => byId.get(id)!);
    for (const region of ["us", "eu", "nice"]) {
      expect(registry.claimsById.get(`mnsclc-reg-${region}-repotrectinib`)!.situation.driverAlteration).toEqual(["ros1-rearranged"]);
    }
    const day = replayRegulatoryAsOf(records, "2026-02-09", "2026-02-10");
    expect(day.transitions).toMatchObject([{ authority: "NICE", kind: "terminated", date: "2026-02-10" }]);
    expect(day.affectedClaims).toEqual(["mnsclc-reg-nice-repotrectinib"]);
  });

  it("keeps the US CLDN18.2 staining threshold and NICE non-recommendation distinct", () => {
    const us = byId.get("fda-vyloy-label-2026-08-11")!;
    expect(statementsOfRecord(registry, us).some(s => s.text.includes("≥75% of tumor cells"))).toBe(true);
    expect(byId.get("ema-vyloy-epar")!.status).toBe("active-label");
    expect(byId.get("nice-ta1046-2025-03-12")).toMatchObject({ status: "not-recommended", affectedClaims: ["gge-reg-nice-zolbetuximab"] });
  });

  it("separates the withdrawn EU thyroid application and US medullary indication from the retained US RET fusion label", () => {
    const records = REGULATORY_RECORDS.filter(r => r.id.includes("-gavreto-"));
    expect(replayRegulatoryAsOf(records, "2022-11-02", TODAY).transitions).toMatchObject([
      { authority: "EMA", kind: "withdrawn", date: "2022-11-03", affectedClaims: ["thy-reg-eu-pralsetinib-withdrawn"] },
      { authority: "FDA", kind: "withdrawn", date: "2023-07-20", affectedClaims: ["thy-reg-us-pralsetinib-mtc-withdrawn"] },
      { authority: "FDA", kind: "published", date: "2026-11-19", to: "active-label", affectedClaims: ["mnsclc-pralsetinib-boxed-infections", "mnsclc-pralsetinib-warn-ild-htn-hepato", "thy-pralsetinib-boxed-infections", "thy-pralsetinib-warn-ild-htn-hepato", "thy-reg-us-pralsetinib-fusion"] },
    ]);
    const fusion = statementsOfRecord(registry, byId.get("fda-gavreto-label-2026-11-19")!);
    expect(fusion.some(s => s.text.includes("RET fusion-positive thyroid cancer") && s.text.includes("accelerated approval"))).toBe(true);
  });

  it("keeps the high-risk GTN indication for etoposide phosphate on the EU referral alone", () => {
    const eu = byId.get("ema-etopophos-referral-2017-06-26")!;
    const us = byId.get("fda-etopophos-label-2026-07-31")!;
    expect(derivedImpact(registry, eu).claims).toEqual(["gtn-reg-eu-etoposide-phosphate"]);
    expect(derivedImpact(registry, us).claims.filter(c => c.startsWith("gtn-"))).toEqual(["gtn-reg-us-etoposide-phosphate"]);
    expect(statementsOfRecord(registry, eu).some(s => s.text.includes("first line and second line therapy") && s.text.includes("high risk gestational trophoblastic neoplasia in adults"))).toBe(true);
  });

  it("keeps the withdrawn EU paclitaxel product separate from the US label quoted on the Kaposi card", () => {
    const paxene = byId.get("ema-paxene-withdrawn-2010-03-01")!;
    const us = byId.get("fda-paclitaxel-label-2026-09-09")!;
    expect(paxene.status).toBe("withdrawn");
    expect(us.status).toBe("active-label");
    expect(derivedImpact(registry, paxene)).toMatchObject({ claims: ["ks-reg-eu-paxene-withdrawn"], cards: [] });
    expect(derivedImpact(registry, us)).toMatchObject({
      claims: [
        "gastric-paclitaxel-boxed-anaph-neutro",
        "gyn-paclitaxel-boxed-anaph-neutro",
        "her2-paclitaxel-boxed-anaph-neutro",
        "ks-paclitaxel-neutrophil",
        "ks-reg-us-paclitaxel",
        "mher2-paclitaxel-boxed-anaph-neutro",
        "mnsclc-paclitaxel-boxed-anaph-neutro",
        "oesoph-paclitaxel-boxed-anaph-neutro",
        "ovmaint-paclitaxel-boxed-anaph-neutro",
        "ovrec-paclitaxel-boxed-anaph-neutro",
        "pscc-reg-us-paclitaxel",
        "tet-reg-us-paclitaxel",
        "tgct-reg-us-paclitaxel",
        "tnbc-paclitaxel-boxed-anaph-neutro",
        "vul-reg-us-paclitaxel",
      ],
      cards: ["kaposi-sarcoma-decision#ks-art-paclitaxel"],
    });
  });

  it("separates salivary fusion and HER2 indications from off-label use and a terminated appraisal", () => {
    const claim = (id: string) => registry.claimsById.get("sg-reg-" + id)!;
    expect(claim("eu-entrectinib").situation.salivaryNtrk).toEqual(["fusion"]);
    expect(claim("eu-entrectinib").evidence[0]!.quote!.text).toContain("older than 1 month");
    expect(byId.get("nice-ta1118-2026-01-07")).toMatchObject({ status: "terminated", affectedClaims: ["cup-reg-nice-entrectinib", "sg-reg-nice-entrectinib"] });
    for (const region of ["us", "eu"]) {
      expect(claim(region + "-tdxd").situation.salivaryHer2).toEqual(["ihc", "both"]);
      expect(claim(region + "-tdxd").statement).toContain("IHC 3+");
    }
    expect(claim("us-trastuzumab").statement).toContain("off-label");
    expect(claim("us-bicalutamide").situation.salivaryAr).toEqual(["positive"]);
    expect(claim("us-pembrolizumab-tmb-h").evidence[0]!.quote!.text).toContain("≥13 mutations/megabase");
  });

  it("distinguishes the two EU bladder authorisations from NICE termination and the broader US Anktiva label", () => {
    const records = ["ema-anktiva-epar", "ema-adstiladrin-epar", "nice-ta1163-2026-06-04"].map(id => byId.get(id)!);
    expect(replayRegulatoryAsOf(records, "2025-12-31", TODAY).transitions).toMatchObject([
      { date: "2026-02-16", to: "active-label", affectedClaims: ["nmibc-reg-eu-nogapendekin"] },
      { date: "2026-05-28", to: "active-label", affectedClaims: ["nmibc-reg-eu-nadofaragene"] },
      { date: "2026-06-04", to: "terminated", affectedClaims: ["nmibc-reg-nice-nogapendekin"] },
    ]);
    const bladder = (id: string) => registry.claimsById.get("nmibc-reg-" + id)!;
    expect(bladder("us-nogapendekin").evidence[0]!.quote!.text).not.toContain("carcinoma in situ");
    expect(bladder("eu-nogapendekin").evidence[0]!.quote!.text).toContain("carcinoma in situ");
    expect(bladder("us-pembrolizumab").statement).toContain("cystectomy");
    expect(registry.claimsById.get("uro-reg-nice-ev-pembrolizumab")!.situation.platinumFitness).toEqual(["cisplatin", "carboplatin-only"]);
  });

  it("preserves line and prior-treatment restrictions across blood cancer labels", () => {
    const scope = (id: string) => registry.claimsById.get(id)!.situation;
    expect(scope("mm-reg-us-teclistamab").priorMyelomaLines).toEqual(["two", "three", "four", "five-or-more"]);
    expect(scope("mm-reg-eu-teclistamab").priorMyelomaLines).toEqual(["three", "four", "five-or-more"]);
    for (const drug of ["elranatamab", "talquetamab"]) {
      expect(scope("mm-reg-us-" + drug).priorMyelomaLines).toEqual(["four", "five-or-more"]);
      expect(scope("mm-reg-eu-" + drug).priorMyelomaLines).toEqual(["three", "four", "five-or-more"]);
    }
    expect(scope("dlbcl-reg-eu-glofitamab").dlbclLine).toEqual(["third-line-or-later"]);
    expect(scope("dlbcl-reg-eu-glofitamab-gemox").dlbclLine).toContain("second-line");
    expect(scope("cll-reg-us-pirtobrutinib-first").cllLine).toEqual(["first-line"]);
    expect(scope("cll-reg-nice-pirtobrutinib").cllPriorTargeted).toContain("btk-inhibitor-exposed");
    expect(scope("iml-reg-us-brexucabtagene").mclPriorTargeted).toBeUndefined();
    expect(scope("iml-reg-eu-brexucabtagene").mclPriorTargeted).toContain("other-btk-inhibitor");
  });

  it("keeps thymic checkpoint safety, biomarker indications and NICE scope separately traceable", () => {
    const sources = [
      ["fda-keytruda-label-2026-10-16", ["tet-pembrolizumab-wp-immune-infusion", "tet-reg-us-pembrolizumab-immune", "tet-reg-us-pembrolizumab-msi-h", "tet-reg-us-pembrolizumab-tmb-h"]],
      ["ema-keytruda-epar", ["tet-reg-eu-pembrolizumab-msi-h"]],
      ["ema-keytruda-product-information", ["tet-reg-eu-pembrolizumab-immune"]],
      ["fda-jemperli-label-2026-10-19", ["tet-reg-us-dostarlimab-dmmr"]],
      ["ema-jemperli-epar", ["tet-reg-eu-dostarlimab-dmmr"]],
      ["nice-ta914-2023-09-20", ["tet-reg-nice-pembrolizumab-msi-h"]],
    ] as const;
    for (const [id, claims] of sources) {
      const impact = derivedImpact(registry, byId.get(id)!);
      expect(impact.claims.filter(c => c.startsWith("tet-")), id).toEqual([...claims]);
      expect(impact.cards.some(c => c.startsWith("thymic-tumours-decision#"))).toBe(false);
    }
    for (const region of ["us", "eu"]) {
      const warning = registry.claimsById.get(`tet-reg-${region}-pembrolizumab-immune`)!;
      expect(warning.evidence.some(e => /myocarditis.*myasthenia gravis/i.test(e.quote?.text ?? ""))).toBe(true);
    }
  });

  it("keeps vulvar label scope off the decision cards: tumour-agnostic approvals apart from off-label drugs", () => {
    const vulvar = (id: string) => derivedImpact(registry, byId.get(id)!).claims.filter(c => c.startsWith("vul-reg-"));
    const sources = [
      ["fda-cisplatin-label-2026-06-24", ["us-cisplatin"]],
      ["fda-fluorouracil-label-2026-06-09", ["us-fluorouracil"]],
      ["fda-gemcitabine-label-2024-10-14", ["us-gemcitabine"]],
      ["fda-vinorelbine-label-2026-09-28", ["us-vinorelbine"]],
      ["fda-paclitaxel-label-2026-09-09", ["us-paclitaxel"]],
      ["fda-carboplatin-label-2024-08-21", ["us-carboplatin"]],
      ["fda-opdivo-label-2026-08-12", ["us-nivolumab"]],
      ["fda-keytruda-label-2026-10-16", ["us-pembrolizumab-msi-h", "us-pembrolizumab-tmb-h", "us-pembrolizumab-tmb-h-data"]],
      ["fda-jemperli-label-2026-10-19", ["us-dostarlimab-dmmr"]],
      ["ema-jemperli-epar", ["eu-dostarlimab-dmmr"]],
      ["ema-keytruda-epar", ["eu-pembrolizumab-msi-h"]],
      ["nice-ta914-2023-09-20", ["nice-pembrolizumab-msi-h"]],
    ] as const;
    for (const [id, claims] of sources) {
      expect(vulvar(id), id).toEqual(claims.map(c => "vul-reg-" + c));
      expect(derivedImpact(registry, byId.get(id)!).cards.some(c => c.startsWith("vulvar-cancer-decision#")), id).toBe(false);
    }
  });

  it("keeps penile MSI-H and TMB-H indications separate from each other and from site-specific European guidance", () => {
    const penile = (id: string) => derivedImpact(registry, byId.get(id)!).claims.filter(c => c.startsWith("pscc-"));
    const msi = "pscc-reg-us-pembrolizumab-msi-h", tmb = "pscc-reg-us-pembrolizumab-tmb-h";
    expect(penile("fda-keytruda-label-2026-10-16")).toEqual(["pscc-pembrolizumab-wp-immune-infusion", msi, tmb]);
    expect(registry.claimsById.get(msi)!.evidence[0]!.quote!.text).toContain("microsatellite instability-high");
    expect(registry.claimsById.get(tmb)!.evidence[0]!.quote!.text).toContain("≥13 mutations/megabase");
    expect(penile("ema-keytruda-epar")).toEqual(["pscc-reg-eu-pembrolizumab-msi-h"]);
    expect(penile("nice-ta914-2023-09-20")).toEqual(["pscc-reg-nice-pembrolizumab-msi-h"]);
  });

  it("replays the two NICE retifanlimab decisions independently by line of treatment", () => {
    const records = [byId.get("nice-gid-ta10698-2022-12-21")!, byId.get("nice-ta1213-2026-12-03")!];
    expect(replayRegulatoryAsOf(records, "2022-12-20", TODAY).transitions).toMatchObject([
      { date: "2022-12-21", kind: "terminated", affectedClaims: ["anal-reg-nice-retifanlimab-after-platinum"] },
      { date: "2026-12-03", kind: "published", to: "optimized", affectedClaims: ["anal-reg-nice-retifanlimab-first-line"] },
    ]);
  });

  it("links both grade 2 gliomas to TA1147 and keeps the osteosarcoma appraisal separate from denosumab", () => {
    expect(derivedImpact(registry, byId.get("nice-ta1147-2026-04-29")!).claims).toEqual([
      "idhg-reg-nice-vorasidenib-astrocytoma", "idhg-reg-nice-vorasidenib-oligodendroglioma",
    ]);
    expect(derivedImpact(registry, byId.get("nice-ta235-2011-10-26")!).claims).toEqual(["bone-reg-nice-mifamurtide"]);
    expect(derivedImpact(registry, byId.get("nice-ta265-2012-10-24")!).claims).toEqual(["bone-reg-nice-denosumab-metastases"]);
  });

  it("keeps the post-chemotherapy Merkel recommendation when TA691 replaces only TA517 section 1.2", () => {
    const records = REGULATORY_RECORDS.filter(r => r.identifier === "TA517" || r.identifier === "TA691");
    expect(replayRegulatoryAsOf(records, "2021-04-20", "2021-04-21").transitions).toMatchObject([
      { kind: "supersession", supersedes: "nice-ta517-2018-04-11", affectedClaims: ["mcc-reg-nice-avelumab-after-chemo"] },
      { kind: "published", identifier: "TA691", affectedClaims: ["mcc-reg-nice-avelumab-untreated"] },
    ]);
  });

  it("distinguishes the two skin cancers on the Qlex label and the two basal cell carcinoma criteria", () => {
    expect(derivedImpact(registry, byId.get("fda-keytruda-qlex-label-2026-10-16")!).claims).toEqual([
      "cscc-reg-us-pembrolizumab-qlex", "mcc-reg-us-pembrolizumab-qlex", "rcc-reg-us-pembrolizumab-adjuvant-risk",
    ]);
    const quote = (id: string) => registry.claimsById.get(id)!.evidence[0]!.quote!.text;
    expect(quote("mcc-reg-us-pembrolizumab-qlex")).toContain("12 years and older");
    expect(quote("cscc-reg-us-pembrolizumab-qlex")).toContain("adult patients");
    expect(quote("bcc-reg-us-cemiplimab")).toContain("a hedgehog pathway inhibitor is not appropriate");
    expect(quote("bcc-reg-eu-cemiplimab")).toContain("progressed on or are intolerant");
  });

  it("replays the EU pexidartinib refusal on the decision date, separately from the US label", () => {
    const records = [byId.get("ema-turalio-refused-2020-10-28")!, byId.get("fda-turalio-label-2026-12-04")!];
    expect(replayRegulatoryAsOf(records, "2020-06-25", TODAY).transitions).toMatchObject([
      { date: "2020-10-28", to: "not-recommended", affectedClaims: ["sts-reg-eu-pexidartinib-refusal"] },
      { date: "2026-12-04", to: "active-label", affectedClaims: ["sts-pexidartinib-boxed-hepato-rems", "sts-pexidartinib-wp-di-liver-food-cyp-ugt", "sts-reg-us-pexidartinib"] },
    ]);
  });

  it("replays the PCNSL approval and label separately without attributing either to an ibrutinib card", () => {
    const day = replayRegulatoryAsOf(REGULATORY_RECORDS, "2026-12-02", "2026-12-03");
    const tirabrutinib = day.transitions.filter(t => t.recordId === "fda-tirabrutinib-2026-12-03" || t.recordId === "fda-velexbru-label-2026-12-03");
    expect(tirabrutinib.map(t => t.affectedClaims)).toEqual([["pcnsl-reg-fda-tirabrutinib-approval"], ["pcnsl-reg-us-tirabrutinib"]]);
    expect(tirabrutinib.flatMap(t => t.affectedToolCards)).toEqual([]);
  });

  it("moves the CUP workup to the updated CG104 on the day NICE revised it", () => {
    const versions = REGULATORY_RECORDS.filter(r => r.identifier === "CG104");
    expect(replayRegulatoryAsOf(versions, "2023-04-25", "2023-04-26").transitions).toMatchObject([
      { kind: "supersession", precision: "day", supersedes: "nice-cg104-2010-07-26", affectedClaims: ["cup-reg-nice-axillary", "cup-reg-nice-investigations"] },
    ]);
  });

  it("distinguishes progression from lack of alternatives in tumour-agnostic CUP indications", () => {
    const claim = (id: string) => registry.claimsById.get("cup-reg-" + id)!;
    expect(claim("us-pembrolizumab-tmb-h").evidence[0]!.quote!.text).toContain("≥13 mutations/megabase");
    for (const id of ["us-pembrolizumab-msi-h", "us-pembrolizumab-tmb-h", "us-dabrafenib-trametinib"]) {
      expect(claim(id).situation.cupCourse).toEqual(["progression-no-alternative"]);
    }
    expect(claim("us-dabrafenib-trametinib").evidence[1]!.quote!.text).toContain("colorectal cancer");
    expect(claim("fda-selpercatinib").situation.cupCourse).toContain("progression");
    expect(claim("us-larotrectinib").situation.cupCourse).toContain("progression");
    expect(claim("eu-larotrectinib").situation.cupCourse).not.toContain("progression");
    expect(claim("eu-entrectinib").evidence[0]!.quote!.text).toContain("older than 1 month");
    expect(claim("fda-tdxd").situation.cupCourse).toEqual(["progression-no-alternative", "prior-no-alternative"]);
  });

  it("keeps BCG-naive, BCG-unresponsive CIS and recurrent low-grade bladder indications apart", () => {
    const scope = (id: string) => registry.claimsById.get("nmibc-reg-" + id)!.situation;
    expect(scope("fda-durvalumab-bcg")).toMatchObject({ nmibcRisk: ["high"], nmibcBcgStatus: ["naive"] });
    expect(scope("fda-zusduri").nmibcRisk).toEqual(["intermediate"]);
    expect(scope("us-inlexzo").nmibcBcgStatus).toEqual(["unresponsive-cis"]);
    const records = REGULATORY_RECORDS.filter(r => r.id.startsWith("fda-inlexzo-"));
    expect(replayRegulatoryAsOf(records, "2025-09-08", TODAY).transitions).toMatchObject([
      { date: "2025-09-09", affectedClaims: ["nmibc-reg-fda-inlexzo"] },
      { date: "2026-10-26", affectedClaims: ["nmibc-gemcitabine-intravesical-wp-bladder-surgery-mri", "nmibc-reg-us-inlexzo"] },
    ]);
  });

  it("keeps the US adult indication for obecabtagene separate from the European age threshold", () => {
    const ages = (region: string) => registry.claimsById.get("all-reg-" + region + "-obecabtagene")!.situation.allAge;
    expect(ages("fda")).toEqual(["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"]);
    expect(ages("eu")).toEqual(ages("fda")!.slice(2));
    expect(ages("nice")).toEqual(ages("eu"));
    expect(byId.get("nice-ta1116-2025-12-11")!.status).toBe("optimized");
  });

  it("keeps paediatric grade and prior treatment restrictions on their own claims", () => {
    const claim = (id: string) => registry.claimsById.get(id)!;
    expect(claim("plgg-reg-eu-tovorafenib").evidence[0]!.quote!.text).toContain("progressed after one or more prior systemic therapies");
    expect(claim("plgg-reg-eu-dabrafenib-trametinib").situation.cancer).toBe("paediatric-low-grade-glioma");
    expect(claim("phgg-reg-eu-dabrafenib-trametinib").evidence[0]!.quote!.text).toContain("at least one prior radiation");
    expect(claim("nb-reg-nice-dinutuximab-beta").evidence[0]!.quote!.text).toContain("not already had anti-GD2");
    expect(claim("nb-reg-fda-eflornithine").evidence[0]!.quote!.text).toContain("including anti-GD2");
  });

  it("separates NICE managed access, a negative recommendation and a discontinued lung appraisal", () => {
    expect(byId.get("nice-ta1158-2026-05-28")).toMatchObject({ status: "optimized", affectedClaims: ["mnsclc-reg-nice-amivantamab-exon20-first"] });
    expect(byId.get("nice-ta850-2022-12-14")).toMatchObject({ status: "not-recommended", affectedClaims: ["mnsclc-reg-nice-amivantamab-exon20-later"] });
    const discontinued = byId.get("nice-gid-ta11277-2026-02-20")!;
    expect(replayRegulatoryAsOf([discontinued], "2025-01-13", "2026-02-19").transitions).toEqual([]);
    expect(replayRegulatoryAsOf([discontinued], "2026-02-19", "2026-02-20").transitions).toMatchObject([
      { kind: "terminated", precision: "day", affectedClaims: ["mnsclc-reg-nice-datopotamab-deruxtecan"] },
    ]);
    expect(byId.get("fda-datopotamab-deruxtecan-nsclc-2025-06-23")!.status).toBe("active-label");
  });

  it("dates the two NRG1 approvals separately from the three-indication US label", () => {
    const records = REGULATORY_RECORDS.filter(r => /^fda-(zenocutuzumab|bizengri)-/.test(r.id));
    expect(replayRegulatoryAsOf(records, "2024-12-03", TODAY).transitions).toMatchObject([
      { date: "2024-12-04", affectedClaims: ["mnsclc-reg-fda-zenocutuzumab", "panc-nrg-sequence"] },
      { date: "2026-05-08", affectedClaims: ["btc-reg-fda-zenocutuzumab"] },
      { date: "2026-05-19", affectedClaims: ["btc-reg-us-zenocutuzumab", "btc-zenocutuzumab-boxed-embryo-fetal", "btc-zenocutuzumab-wp-irr-ild-lvef", "mnsclc-reg-us-zenocutuzumab", "mnsclc-zenocutuzumab-boxed-embryo-fetal", "mnsclc-zenocutuzumab-wp-irr-ild-lvef", "panc-reg-us-zenocutuzumab", "panc-zenocutuzumab-boxed-embryo-fetal", "panc-zenocutuzumab-wp-irr-ild-lvef"] },
    ]);
  });

  it("keeps the NICE restrictions on myelofibrosis treatments specific to each drug", () => {
    const eu = registry.claimsById.get("mpn-reg-eu-fedratinib")!;
    const nice = registry.claimsById.get("mpn-reg-nice-fedratinib")!;
    expect(eu.evidence[0]!.quote!.text).toContain("inhibitor naïve or have been treated with ruxolitinib");
    expect(nice.situation.mfPriorJak).toEqual(["exposed"]);
    expect(nice.evidence[0]!.quote!.text).toContain("they have had ruxolitinib, and momelotinib is unsuitable");
    expect(registry.claimsById.get("mpn-reg-nice-momelotinib")!.situation).toMatchObject({
      mfRisk: ["intermediate-2", "high"], mfAnaemia: ["anaemic"],
    });
  });

  it("distinguishes a terminated AML appraisal from a negative recommendation and EU authorisation", () => {
    const terminated = byId.get("nice-ta646-2020-09-02")!;
    expect(replayRegulatoryAsOf([terminated], "2020-09-01", "2020-09-02").transitions).toMatchObject([
      { kind: "terminated", precision: "day", affectedClaims: ["aml-reg-nice-glasdegib"] },
    ]);
    expect(statementsOfRecord(registry, terminated)[0]!.text).toContain("did not provide an evidence submission");
    expect(byId.get("ema-daurismo-epar")).toMatchObject({ status: "active-label", affectedClaims: ["aml-reg-eu-glasdegib"] });
    expect(byId.get("nice-ta399-2016-07-27")).toMatchObject({ status: "not-recommended", affectedClaims: ["aml-reg-nice-azacitidine-over-30-blasts"] });
  });

  it("separates marginal zone and follicular lymphoma treatment histories", () => {
    const mzl = registry.claimsById.get("iml-reg-nice-zanubrutinib-mzl")!;
    expect(mzl.situation.cancer).toBe("marginal-zone-lymphoma");
    expect(mzl.evidence[0]!.quote!.text).toContain("at least 1 anti‑CD20-based treatment");
    expect(registry.claimsById.get("iml-reg-fda-zanubrutinib-obinutuzumab")).toMatchObject({
      situation: { cancer: "follicular-lymphoma", flSetting: ["relapsed-after-two-or-more-lines"] },
      intervention: ["zanubrutinib", "obinutuzumab"],
    });
    expect(registry.claimsById.get("iml-reg-fda-liso-cel-mzl")!.evidence[0]!.quote!.text).toContain("at least two prior lines of systemic therapy");
  });

  it("keeps tucatinib maintenance distinct from later breast and colorectal regimens", () => {
    expect(registry.claimsById.get("mher2-reg-fda-tucatinib-maintenance")).toMatchObject({
      situation: { phase: ["metastatic-maintenance"] }, intervention: ["tucatinib", "trastuzumab", "pertuzumab"],
    });
    for (const region of ["eu", "nice"]) {
      expect(registry.claimsById.get(`mher2-reg-${region}-tucatinib`)).toMatchObject({
        situation: { cancer: "breast-cancer", phase: ["metastatic-later-line"] },
        intervention: ["tucatinib", "trastuzumab", "capecitabine"],
      });
    }
    expect(registry.claimsById.get("mcrc-reg-fda-tucatinib-trastuzumab")).toMatchObject({
      situation: { cancer: "colorectal", rasStatus: ["wild-type"] }, intervention: ["tucatinib", "trastuzumab"],
    });
  });

  it("replays a year of supersession and termination, carrying the superseded record's claims and cards to the successor", () => {
    const replay = replayRegulatoryAsOf(REGULATORY_RECORDS, "2024-12-31", "2025-12-31");
    expect(replay.transitions.map(t => `${t.recordId}:${t.kind}:${t.certainty}`).sort()).toEqual([
      "ema-datroway-epar:published:certain", "ema-itovebi-epar:published:certain", "ema-lazcluze-epar:published:certain",
      "ema-ziihera-epar:published:certain", "nice-ta1030-2025-01-15:published:certain", "nice-ta1036-2025-02-05:published:certain",
      "nice-ta1046-2025-03-12:published:certain", "nice-ta1060-2025-05-08:published:certain", "nice-ta1063-2025-05-15:published:certain",
      "nice-ta1086-2025-08-06:published:certain", "nice-ta1089-2025-08-13:terminated:certain", "nice-ta1090-2025-08-19:published:certain",
      "ema-augtyro-epar:published:certain", "fda-balversa-label-2025-10-24:published:certain", "fda-talvey-label-2025-10-08:published:certain",
      "nice-ta1062-2025-05-12:published:certain", "nice-ta1097-2025-09-11:published:certain",
      "fda-olaparib-2025-07-10:published:certain", "ema-imbruvica-mcl-ii-0092:published:certain",
      "nice-ta1065-2025-05-28:published:certain", "nice-ta1079-2025-07-23:published:certain", "nice-ta1091-2025-08-20:published:certain",
      "nice-ta1099-2025-10-01:published:certain", "fda-tibsovo-label-2025-12-22:published:certain",
      "fda-imbruvica-label-2025-10-21:published:certain", "fda-keytruda-hnscc-perioperative-2025-06-12:published:certain", "nice-ng101-2025-04:supersession:certain", "nice-ta1052-2025-04-02:terminated:certain",
      "nice-ta1038-2025-02-12:published:certain", "nice-ta1039-2025-02-12:published:certain", "fda-cabozantinib-net-2025-03-26:published:certain",
      "nice-ta1049-2025-03-26:published:certain", "nice-ta1059-2025-05-07:published:certain", "fda-qinlock-label-2025-05-12:published:certain",
      "fda-adcetris-label-2025-11-11:published:certain", "fda-sandostatin-lar-label-2025-12-22:published:certain", "ema-adcetris-epar:published:certain",
      "fda-halaven-label-2025-11-07:published:certain", "ema-libtayo-epar:published:certain",
      "fda-retifanlimab-scac-2025-05-15:published:certain", "fda-tasigna-label-2025-12-16:published:certain",
      "ema-voranigo-epar:published:certain", "fda-gleostine-label-2025-09-25:published:certain",
      "fda-rituxan-label-2025-01-06:published:certain", "nice-ta1027-2025-01-09:published:certain", "fda-dacarbazine-label-2025-09-22:published:certain",
      "fda-hicon-label-2025-01-21:published:certain",
      "fda-beleodaq-label-2025-04-07:published:certain",
      "fda-pomalyst-label-2025-02-26:published:certain", "fda-vinblastine-label-2025-04-15:published:certain",
      "fda-panretin-label-2025-11-25:published:certain",
      "nice-ta1034-2025-01-22:published:certain", "fda-dexrazoxane-label-2025-08-01:published:certain", "fda-pedmark-label-2025-10-27:published:certain",
      "ema-welireg-epar:published:certain", "fda-efudex-label-2025-04-23:published:certain", "ema-ogsiveo-epar:published:certain",
      "ema-romvimza-epar:published:certain", "fda-imiquimod-cream-label-2025-09-30:published:certain",
      "ema-blenrep-epar:published:certain", "ema-lynozyfic-epar:published:certain", "ema-tivdak-epar:published:certain",
      "fda-abecma-label-2025-11-25:published:certain", "fda-akeega-label-2025-12-18:published:certain",
      "fda-blenrep-label-2025-10-23:published:certain", "fda-carvykti-label-2025-10-16:published:certain", "fda-lynozyfic-label-2025-07-02:published:certain",
      "nice-ta1032-2025-01-22:terminated:certain", "nice-ta1048-2025-03-26:published:certain", "nice-ta1064-2025-05-22:published:certain",
      "nice-ta1109-2025-11-12:published:certain", "nice-ta1114-2025-12-03:published:certain", "nice-ta1117-2025-12-16:published:certain",
      "fda-inlexzo-2025-09-09:published:certain", "fda-zusduri-2025-06-12:published:certain", "fda-dordaviprone-2025-08-06:published:certain",
      "fda-vimseltinib-2025-02-14:published:certain", "ema-aucatzyl-epar:published:certain", "nice-ta1116-2025-12-11:published:certain",
      "fda-revumenib-npm1-2025-10-24:published:certain", "fda-ziftomenib-2025-11-13:published:certain", "fda-epcoritamab-follicular-2025-11-18:published:certain",
      "fda-sunvozertinib-2025-07-02:published:certain", "fda-taletrectinib-2025-06-11:published:certain", "fda-telisotuzumab-vedotin-2025-05-14:published:certain",
      "fda-datopotamab-deruxtecan-nsclc-2025-06-23:published:certain", "fda-tarlatamab-2025-11-19:published:certain", "fda-imlunestrant-2025-09-25:published:certain",
      "fda-datopotamab-deruxtecan-breast-2025-01-17:published:certain", "fda-durvalumab-flot-2025-11-25:published:certain",
      "fda-liso-cel-mzl-2025-12-04:published:certain",
      "nice-ta1043-2025-02-26:published:certain", "nice-ta1071-2025-06-19:published:certain",
      "nice-ta1042-2025-02-19:published:certain", "fda-lurbinectedin-maintenance-2025-10-02:published:certain",
      "fda-trastuzumab-deruxtecan-hr-positive-2025-01-27:published:certain", "fda-sotorasib-panitumumab-2025-01-16:published:certain",
      "fda-nivolumab-ipilimumab-colorectal-2025-04-08:published:certain", "fda-pembrolizumab-trastuzumab-gastric-2025-03-19:published:certain",
      "fda-nivolumab-ipilimumab-hcc-2025-04-11:published:certain", "fda-durvalumab-cisplatin-bladder-2025-03-28:published:certain",
      "fda-linvoseltamab-2025-07-02:published:certain", "fda-belantamab-mafodotin-2025-10-23:published:certain",
      "fda-pirtobrutinib-cll-2025-12-03:published:certain", "fda-tafasitamab-follicular-2025-06-18:published:certain",
      "fda-pluvicto-before-taxane-2025-03-28:published:certain", "fda-rucaparib-prostate-2025-12-17:published:certain",
      "fda-akeega-sensitive-2025-12-12:published:certain", "fda-darolutamide-sensitive-2025-06-03:published:certain",
      "ema-rytelo-epar:published:certain", "fda-treosulfan-fludarabine-2025-01-21:published:certain",
      "fda-acalabrutinib-br-2025-01-16:published:certain", "fda-brentuximab-dlbcl-2025-02-11:published:certain",
      "nice-ta1098-2025-09-24:published:certain", "nice-ta1103-2025-10-21:published:certain",
      "fda-cemiplimab-adjuvant-2025-10-08:published:certain",
      "fda-arranon-label-2025-03-31:published:certain", "fda-campath-label-2025-11-05:published:certain",
      "fda-copiktra-label-2025-12-18:published:certain", "fda-cosela-label-2025-08-31:published:certain",
      "fda-daurismo-label-2025-12-12:published:certain", "fda-defitelio-label-2025-07-01:published:certain",
      "fda-jevtana-label-2025-10-07:published:certain", "fda-leukeran-label-2025-01-08:published:certain",
      "fda-mozobil-label-2025-09-22:published:certain", "fda-onivyde-label-2025-03-03:published:certain",
      "fda-rylaze-label-2025-07-01:published:certain", "fda-thyquidity-label-2025-07-03:published:certain",
      "fda-velcade-label-2025-08-28:published:certain", "nice-ta1037-2025-02-05:published:certain",
      "nice-ta1081-2025-07-10:published:certain",
      "ema-grastofil-withdrawn-2025-01-13:withdrawn:certain", "ema-hetronifly-epar:published:certain",
      "ema-lynkuet-epar:published:certain", "ema-zemcelpro-epar:published:certain",
      "fda-avutometinib-defactinib-2025-05-08:published:certain", "fda-belzutifan-ppgl-2025-05-14:published:certain",
      "fda-daratumumab-smouldering-2025-11-06:published:certain", "fda-pembrolizumab-enfortumab-perioperative-2025-11-21:published:certain",
      "fda-penpulimab-nasopharyngeal-2025-04-23:published:certain", "fda-trastuzumab-deruxtecan-pertuzumab-2025-12-15:published:certain",
      "nice-ta1040-2025-02-12:published:certain", "nice-ta1076-2025-07-02:terminated:certain",
      "nice-ta1110-2025-11-19:published:certain", "nice-ta1112-2025-11-19:terminated:certain",
      "ema-trabectedin-accord-epar:published:certain", "fda-mektovi-label-2025-03-20:published:certain", "fda-gilotrif-label-2025-11-13:published:certain",
      "fda-torisel-label-2025-12-26:published:certain", "fda-zytiga-label-2025-03-28:published:certain", "fda-rezlidhia-label-2025-11-05:published:certain",
      "fda-kyprolis-label-2025-06-18:published:certain", "nice-ta1072-2025-06-19:terminated:certain", "nice-ta1068-2025-05-29:terminated:certain",
      "fda-grafapex-label-2025-01-31:published:certain", "fda-komzifti-label-2025-12-09:published:certain",
    ].sort());
    const ng101 = replay.transitions.find(t => t.recordId === "nice-ng101-2025-04")!;
    expect(ng101.supersedes).toBe("nice-ng101-2018");
    expect(ng101.affectedClaims).toEqual([...byId.get("nice-ng101-2025-04")!.affectedClaims].sort());
    expect(replay.statusChanges.find(c => c.recordId === "nice-ng101-2018")).toEqual({ recordId: "nice-ng101-2018", asOf: "guidance", current: "superseded" });
    expect(replay.statusChanges.find(c => c.recordId === "nice-ng101-2025-04")).toEqual({ recordId: "nice-ng101-2025-04", asOf: "not-recorded", current: "guidance" });
    expect(replay.statusChanges.find(c => c.recordId === "nice-ta1052-2025-04-02")).toEqual({ recordId: "nice-ta1052-2025-04-02", asOf: "not-recorded", current: "terminated" });
  });

  it("activates TA851 on its publication day and keeps partial dates possible until the last day", () => {
    const row = byId.get("nice-ta851-2022-12")!;
    const read = (date: string, effectiveDate = row.effectiveDate) =>
      replayRegulatoryAsOf([{ ...row, effectiveDate }], "2022-11-29", date);
    expect(read("2022-12-13")).toMatchObject({ transitions: [], statusChanges: [] });
    expect(read("2022-12-14")).toMatchObject({
      transitions: [{ date: "2022-12-14", certainty: "certain", precision: "day" }],
      statusChanges: [{ asOf: "not-recorded", current: "recommended" }],
    });
    for (const partial of ["2022-12", "2022"]) {
      for (const day of ["01", "14", "30"]) {
        expect(read("2022-12-" + day, partial)).toMatchObject({
          transitions: [{ certainty: "possible" }], statusChanges: [], affectedClaims: row.affectedClaims,
        });
      }
      expect(read("2022-12-31", partial).statusChanges).toMatchObject([{ current: "recommended" }]);
    }
  });

  it("treats a month as possible when the window cuts it, and a change on the snapshot day as already seen", () => {
    const mid = replayRegulatoryAsOf(REGULATORY_RECORDS, "2025-04-15", "2025-12-31");
    expect(mid.transitions.find(t => t.recordId === "nice-ng101-2025-04")).toMatchObject({ certainty: "possible", precision: "month" });
    expect(mid.transitions.find(t => t.recordId === "nice-ta1052-2025-04-02")).toBeUndefined();
    const onTheDay = replayRegulatoryAsOf(REGULATORY_RECORDS, "2025-04-02", "2025-12-31");
    expect(onTheDay.transitions.find(t => t.recordId === "nice-ta1052-2025-04-02")).toBeUndefined();
    expect(replayRegulatoryAsOf(REGULATORY_RECORDS, "2025-04-01", "2025-04-02").transitions.map(t => t.recordId)).toContain("nice-ta1052-2025-04-02");
    expect(dateSpan("2024-02")).toEqual({ first: "2024-02-01", last: "2024-02-29", precision: "month" });
    expect(dateSpan("2018")).toEqual({ first: "2018-01-01", last: "2018-12-31", precision: "year" });
  });

  it("replays from before everything: every dated record appears once, in date order", () => {
    // The initial EU authorisation for Taxotere dates to 1995. Start before any recorded authorisation
    // and end at 2026-12-25 so post-TODAY records (e.g. fda-talvey-label-2026-12-15) are included.
    const all = replayRegulatoryAsOf(REGULATORY_RECORDS, "1900-01-01", "2026-12-25");
    const dated = REGULATORY_RECORDS.filter(r => r.effectiveDate);
    expect(all.transitions.map(t => t.recordId).sort()).toEqual(dated.map(r => r.id).sort());
    const firsts = all.transitions.map(t => dateSpan(t.date).first);
    expect([...firsts].sort()).toEqual(firsts);
    expect(all.transitions.every(t => t.certainty === "certain")).toBe(true);
  });

  it("is empty over an empty window, refuses a reversed one, and does not depend on record order", () => {
    expect(replayRegulatoryAsOf(REGULATORY_RECORDS, TODAY, TODAY).transitions).toEqual([]);
    expect(() => replayRegulatoryAsOf(REGULATORY_RECORDS, TODAY, SNAPSHOT)).toThrow();
    expect(replayRegulatoryAsOf([...REGULATORY_RECORDS].reverse(), "2024-12-31", "2025-12-31")).toEqual(replayRegulatoryAsOf(REGULATORY_RECORDS, "2024-12-31", "2025-12-31"));
  });

  it("hands a replay's claims to the statement diff: a changed label leaves its own claims stale", () => {
    const replay = replayRegulatoryAsOf(REGULATORY_RECORDS, SNAPSHOT, TODAY);
    for (const t of replay.transitions) {
      const rec = byId.get(t.recordId)!;
      const edits = Object.fromEntries(statementsOfRecord(registry, rec).map(s => [s.id, edit(s.text)]));
      const diff = diffStatementSnapshots(registry, edits);
      for (const c of t.affectedClaims) expect(diff.staleClaims).toContain(c);
      for (const c of t.affectedToolCards) expect(diff.staleCards).toContain(c);
    }
  });

  it("keys a NICE chapter and its landing page to one document", () => {
    expect(regulatoryKey("https://www.nice.org.uk/guidance/ng122/chapter/Management")).toBe(regulatoryKey("https://www.nice.org.uk/guidance/ng122/chapter/Diagnosis-and-staging"));
    expect(regulatoryKey("https://www.nice.org.uk/guidance/ta886/chapter/1-Recommendations")).not.toBe(regulatoryKey("https://www.nice.org.uk/guidance/ta851/chapter/1-Recommendations"));
  });
});

describe("the FDA withdrawn-approvals table", () => {
  const rows = REGULATORY_RECORDS.filter(r => r.url.endsWith("/withdrawn-cancer-accelerated-approvals"));

  it("lists on each row only the claim and card that quote that row", () => {
    expect(rows.length).toBeGreaterThanOrEqual(6);
    for (const r of rows) {
      expect(r.affectedClaims.length, r.id).toBe(1);
      expect(derivedImpact(registry, r), r.id).toMatchObject({ claims: r.affectedClaims, cards: r.affectedToolCards });
    }
    const romidepsin = rows.find(r => r.id.startsWith("fda-romidepsin"))!;
    expect(romidepsin.affectedClaims).toEqual(["tcl-reg-fda-romidepsin-ptcl-withdrawn"]);
    expect(romidepsin.affectedToolCards).toEqual(["t-cell-lymphoma-decision#tcl-romidepsin"]);
  });

  it("owns nothing for a row no claim has been named for", () => {
    expect(statementsOfRecord(registry, { id: "fda-unnamed-row", url: rows[0]!.url })).toEqual([]);
  });
});
