/**
 * Audit every quotation the reasoning layer rests on, and the regulatory chain over them.
 *
 *   npx tsx scripts/reasoning/audit-quotes.ts [--as-of 2026-09-24] [--current 2026-12-11] [--list <diagnostic>] [--strict]
 *
 * Builds the statement registry over the 13 slices and the decision tools (src/lib/reasoning/statements.ts), prints how
 * many quotes there are, how many distinct statements they come to, who issued them, and the diagnostics: tool quotes
 * no claim backs, one recommendation held as two edited texts, text that stops mid-thought, patient charities cited as
 * guidelines, live pages that only a label date vouches for. Then it audits src/data/reasoning/regulatory.ts against the
 * registry and replays the chain between two dates.
 *
 * Exits 1 when the registry or the regulatory chain is inconsistent (a hash that is not its text's, a record naming a
 * claim that does not exist, a quote of a NICE, FDA or EMA page that no record owns). The diagnostics are findings, not
 * failures, unless `--strict` is given: they say where a quote is a weaker witness than its label, and the count is for a
 * person to read. `--list unlinkedToolQuotes` (or any diagnostic name) prints each entry.
 */
import { recordEval } from "../evals/capture";
import { argumentData } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import {
  auditRegulatoryRecords, buildStatementRegistry, hashStatement, replayRegulatoryAsOf, StatementRecordSchema,
  type StatementDiagnostics,
} from "@/lib/reasoning/statements";

const arg = (name: string, fallback?: string) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : fallback; };
const asOf = arg("--as-of", "2026-09-24")!;
const current = arg("--current", "2026-12-11")!;
const list = arg("--list");
const strict = process.argv.includes("--strict");

const registry = buildStatementRegistry(argumentData, DECISION_TOOLS);
const hard: string[] = [];

// ---- the registry itself
const counts = new Map<string, number>();
const bump = (k: string) => counts.set(k, (counts.get(k) ?? 0) + 1);
const ids = new Set<string>();
for (const r of registry.records) {
  const parsed = StatementRecordSchema.safeParse(r);
  if (!parsed.success) hard.push(`${r.id}: ${parsed.error.issues.map(i => i.message).join("; ")}`);
  if (r.sha256 !== hashStatement(r.text)) hard.push(`${r.id}: sha256 is not the hash of its text`);
  if (ids.has(r.id)) hard.push(`${r.id}: duplicate statement id`);
  ids.add(r.id);
  const l = registry.links.get(r.id)!;
  if (!l.citedByClaims.length && !l.citedByDefeaters.length && !l.citedByToolCards.length) hard.push(`${r.id}: cited by nothing`);
  bump(`kind:${r.sourceKind}`);
  bump(`issuer:${r.issuer}`);
}

const q = registry.quoteCounts;
const kinds = (prefix: string) => [...counts].filter(([k]) => k.startsWith(prefix)).map(([k, n]) => [k.slice(prefix.length), n] as const).sort((a, b) => b[1] - a[1]);
const row = (label: string, n: number | string) => console.log(`  ${label.padEnd(34)} ${n}`);

console.log("QUOTES");
row("claim evidence lines", q.claimLines);
row("defeater bases", q.defeaterBases);
row("defeater resolutions", q.defeaterResolutions);
row("slice quotes (claims + defeaters)", q.claimLines + q.defeaterBases + q.defeaterResolutions);
row("decision-tool card quotes", `${q.toolCardQuotes} across ${DECISION_TOOLS.length} tools, ${DECISION_TOOLS.reduce((n, t) => n + t.cards.length, 0)} cards`);
row("all quotes", q.total);
row("distinct statements (by content)", `${registry.records.length}  (${q.total - registry.records.length} repeats folded)`);
row("statements with a mirror URL", [...registry.links.values()].filter(l => l.mirrors.length).length);
row("statements quoted under >1 label", [...registry.links.values()].filter(l => l.labels.length > 1).length);
row("statements cited by claims", registry.records.filter(r => registry.links.get(r.id)!.citedByClaims.length).length);
row("statements cited by defeaters", registry.records.filter(r => registry.links.get(r.id)!.citedByDefeaters.length).length);
row("statements cited by tool cards", registry.records.filter(r => registry.links.get(r.id)!.citedByToolCards.length).length);
row("statements cited by model inputs", registry.records.filter(r => registry.links.get(r.id)!.citedByInputs.length).length);
console.log("\nBY SOURCE KIND");
for (const [k, n] of kinds("kind:")) row(k, n);
console.log("\nBY ISSUER");
for (const [k, n] of kinds("issuer:")) row(k, n);

// ---- diagnostics
const d: StatementDiagnostics = registry.diagnostics;
console.log("\nDIAGNOSTICS (findings, not failures)");
row("unlinked tool quotes", `${d.unlinkedToolQuotes.length}  (no claim or defeater of the document quotes them)`);
row("excerpt-linked tool quotes", `${d.excerptLinkedToolQuotes.length}  (part of a longer claim or defeater quote)`);
row("conflicting section texts", d.conflictingSectionTexts.length);
row("possible truncations", d.possibleTruncations.length);
row("charity typed as guideline", `${d.charityTypedAsGuideline.length} statements, ${new Set(d.charityTypedAsGuideline.flatMap(c => c.claims)).size} claims`);
row("mutable label URLs", `${d.mutableLabelUrls.length} URLs, ${d.mutableLabelUrls.reduce((n, u) => n + u.statements, 0)} statements`);
row("  of which carry a label date", d.mutableLabelUrls.filter(u => u.labelDates.length).length);
row("self-cited (OnCo rows as sources)", d.selfCited.length);
if (list) {
  const entries = (d as Record<string, unknown[]>)[list];
  if (!entries) console.log(`\nno diagnostic called ${list}; one of ${Object.keys(d).join(", ")}`);
  else { console.log(`\n${list}:`); for (const e of entries) console.log("  " + JSON.stringify(e)); }
}

// ---- the regulatory chain
const audit = auditRegulatoryRecords(REGULATORY_RECORDS, registry);
hard.push(...audit.problems);
const c = audit.counts;
console.log("\nREGULATORY CHAIN");
row("records", `${c.records}  (${c.heads} current, ${c.superseded} superseded)`);
row("by authority", ["NICE", "FDA", "EMA"].map(a => `${a} ${REGULATORY_RECORDS.filter(r => r.authority === a).length}`).join(", "));
row("undated (named, not guessed)", `${c.undated}: ${REGULATORY_RECORDS.filter(r => !r.effectiveDate).map(r => r.id).join(", ")}`);
row("regulatory statements owned", `${c.statementsOwned} of ${c.statementsRegulatory}`);
row("claims named by a record", new Set(REGULATORY_RECORDS.flatMap(r => r.affectedClaims)).size);
row("cards named by a record", new Set(REGULATORY_RECORDS.flatMap(r => r.affectedToolCards)).size);

const replay = replayRegulatoryAsOf(REGULATORY_RECORDS, asOf, current);
console.log(`\nREPLAY ${asOf} -> ${current}`);
row("transitions", replay.transitions.length);
for (const t of replay.transitions) {
  console.log(`  ${t.date} (${t.precision}, ${t.certainty}) ${t.kind} ${t.recordId} -> ${t.to}`);
  console.log(`      claims ${t.affectedClaims.length ? t.affectedClaims.join(", ") : "none"}; cards ${t.affectedToolCards.length ? t.affectedToolCards.join(", ") : "none"}`);
}
row("status changes", replay.statusChanges.map(s => `${s.recordId}: ${s.asOf} -> ${s.current}`).join("; ") || "none");
row("claims affected", replay.affectedClaims.length);
row("cards affected", replay.affectedToolCards.length);
row("undated, not replayable", replay.undated.length);

if (strict) {
  for (const [name, entries] of Object.entries(d)) if (entries.length && name !== "excerptLinkedToolQuotes" && name !== "mutableLabelUrls" && name !== "selfCited") hard.push(`--strict: ${entries.length} ${name}`);
}
console.log(`\n${hard.length ? `FAILED: ${hard.length} problem(s)` : "OK: registry and regulatory chain are consistent"}`);
for (const p of hard.slice(0, 40)) console.log("  " + p);
recordEval({ quotes: q, statements: registry.records.length, problems: hard.length, issues: hard, counts: c, asOf, current,
  diagnostics: Object.fromEntries(Object.entries(d).map(([key, rows]) => [key, rows.length])), transitions: replay.transitions.length }, !hard.length);
process.exitCode = hard.length ? 1 : 0;
