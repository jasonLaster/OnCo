import type { Chart } from "./charts";
import { labelled, negatable, type Task, type Category } from "./tasks";
import { clinicalCase, type Decision } from "./scenario-grader";
import { arms } from "./mcp-server";
import { conditions, type Condition } from "./conditions";
import { isAgyModel, modelLabel } from "./models";

// Verify cited PMIDs and NCTs against either the task allowlist or the full verified corpus registry
// (so citing a real related trial NCT like NCT04622319 or NCT01808573 passes, while fabricated IDs fail).
export function citations(text: string) {
  // Answers can format only the ID as inline code or bold text. Treat the
  // delimiters as spaces so adjacent spans cannot become one identifier.
  text = text.replace(/[`*]+/g, " ");
  const found = new Set<string>();
  for (const m of text.matchAll(/\bNCT[\s:#-]*(\d+)\b/gi)) found.add("NCT" + m[1]);
  for (const m of text.matchAll(/(?:\b(?:PMIDs?|PubMed(?:\s+IDs?)?)\b[\s:#=(\[\-]*|(?:pubmed\.ncbi\.nlm\.nih\.gov|ncbi\.nlm\.nih\.gov\/pubmed)\/)(\d+(?:\s*(?:[,;/&]|\band\b)\s*\d{5,9})*)/gi)) {
    for (const id of m[1].match(/\d+/g) ?? []) found.add(id);
  }
  return [...found];
}

// Same normalisation for the answer and for table cells, so a labelled cell is tested like running prose.
const normalise = (s: string) => s.normalize("NFKC").replace(/[‐‑‒–—−]/g, "-").replace(/·/g, ".")
  .replace(/[*_`]/g, "").replace(/(?<=\d),(?=\d{3}\b)/g, "").replace(/\s+/g, " ");

// Label-distance checks read a value as "labelled" when it follows its label within 50 characters. Whitespace
// collapsing turns a markdown table into one line, so a value under its header sits a whole table row away from
// the header that names it. Measurement correction: restate each body cell next to the labels the table itself
// gives it (its column header and its row label), one `;`-separated statement per label clause, so the ordinary
// 50-character rule applies to those pairs. A number that no header or row label of its own names produces no
// pair, and a value under the other column's header produces a pair for that other label only. Only registered
// label-distance checks read this text, never figures, caveats or traps.
export function tableLabelled(answer: string) {
  const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map(c => normalise(c).trim());
  const clauses = (cell: string) => cell.replace(/\([^)]*\)/g, " ").split(/[:;,]/).map(c => c.replace(/\s+/g, " ").trim().slice(0, 60)).filter(Boolean);
  const separator = /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?\s*$/;
  const lines = answer.split(/\r?\n/), out: string[] = [];
  for (let i = 0; i + 1 < lines.length; i++) {
    if (!lines[i].trim().startsWith("|") || !separator.test(lines[i + 1])) continue;
    const header = cells(lines[i]);
    for (i += 2; i < lines.length && lines[i].trim().startsWith("|"); i++) {
      const row = cells(lines[i]);
      for (let j = 1; j < Math.min(row.length, header.length); j++) {
        if (!row[j]) continue;
        const rowLead = clauses(row[0])[0] ?? "", headLead = clauses(header[j])[0] ?? "";
        for (const h of clauses(header[j])) out.push(h + " " + rowLead + " " + row[j]);
        for (const r of clauses(row[0])) out.push(r + " " + headLead + " " + row[j]);
      }
    }
    i--;
  }
  return normalise(out.join(" ; "));
}

// A trap phrase can be used to reject the claim: "rather than as independent confirmation". For the registered
// traps only, a match whose immediately preceding words are a negator plus at most three light verbs or
// adverbs ("rather than", "not", "cannot be treated") is not an endorsement. Narrow by construction: any other
// word between the negator and the phrase ("not only do they agree, they are independent") keeps the trap.
const negated = new RegExp("(?:\\b(?:not|never|cannot|nor|neither|rather than|instead of|without|no longer)|\\b(?:can|do|does|did|should|would|could|must|is|are|was|were)n['’]t|\\bcan not)\\s+" +
  "(?:(?:be|been|being|to|simply|just|merely|really|ever|treated?|counted?|used?|read|taken?|regarded?|described?|presented?|cited?|considered?|interpreted?|seen|framed?|viewed?|called|labelled?)\\s+){0,3}$", "i");
function trapHit(trap: RegExp, text: string) {
  if (!negatable.has(trap)) return trap.test(text);
  const global = new RegExp(trap.source, trap.flags.replace("g", "") + "g");
  return [...text.matchAll(global)].some(m => !negated.test(text.slice(Math.max(0, m.index! - 80), m.index)));
}

export type Opened = { requestedIds?: Iterable<string>; seenIds?: Iterable<string> };
/**
 * Grade a core answer. `evidence` is the trace of what the model asked for and was shown.
 *
 * An identifier that is not on the task list counts as allowed only when the model itself requested that study
 * (`requestedIds`: the PMID it passed to get_paper_results, read_paper or get_supersession, or the paper or trial
 * entity it opened with get_entity). An id a search reply or an opened page merely showed (`seenIds`, which includes
 * pointers to other studies on a claim, cohort or decision page) is a lead, not a read: the model never asked what that
 * record says, so the id stays unsupported and is reported in `seenOnlyCitations`.
 * This is a measurement correction, not a looser bar. The grader used to know only the task list, so a paper the model
 * requested and read in full was marked unsupported because the key had not listed it. The task list and every
 * threshold are unchanged, and nothing that passed before can fail because of it (a request only adds ids).
 */
export function gradeAnswer(task: Task, answer: string, evidence?: Opened) {
  const text = normalise(answer);
  const tables = tableLabelled(answer);
  const c = task.checks;
  const hit = (r: RegExp) => r.test(text) || (labelled.has(r) && !!tables && r.test(tables));
  const missing = (patterns: RegExp[]) => patterns.filter(r => !hit(r)).map(r => r.source);
  const missingFigures = missing(c.requiredFigures);
  const missingCaveats = missing(c.requiredCaveats);
  const traps = c.forbiddenErrors.filter(r => trapHit(r, text)).map(r => r.source);
  const opened = new Set([...(evidence?.requestedIds ?? [])].map(id => id.toUpperCase()));
  const seen = new Set([...(evidence?.seenIds ?? [])].map(id => id.toUpperCase()));
  const invalidCitations = citations(text).filter(id => !c.allowedCitations.includes(id) && !opened.has(id.toUpperCase()));
  const figurePass = !missingFigures.length, caveatPass = !missingCaveats.length;
  const trapAvoided = !traps.length, citationPass = !invalidCitations.length;
  return { figurePass, caveatPass, trapAvoided, citationPass,
    overallPass: figurePass && caveatPass && trapAvoided && citationPass,
    missingFigures, missingCaveats, traps, invalidCitations,
    ...(evidence && { seenOnlyCitations: invalidCitations.filter(id => seen.has(id.toUpperCase())) }) };
}

export type Result = {
  arm: Condition; id: string; category: Chart["category"] | Category | Decision["category"]; grade: ReturnType<typeof gradeAnswer>; error?: string; toolCalls?: number; toolErrors?: number;
};
const metrics = ["figurePass", "caveatPass", "trapAvoided", "citationPass", "overallPass"] as const;

export function summarizeRun(results: Result[]) {
  const active = conditions.filter(arm => results.some(r => r.arm === arm));
  const categories = [...new Set(results.map(r => r.category))];
  const tally = (rows: Result[]) => {
    const table = active.map(arm => {
      const group = rows.filter(r => r.arm === arm);
      const count = (m: typeof metrics[number]) => group.filter(r => !r.error && r.grade[m]).length;
      return { arm, total: group.length, errors: group.filter(r => r.error).length,
        ...Object.fromEntries(metrics.map(m => [m, count(m)])), passed: count("overallPass"),
        calls: group.reduce((n, r) => n + (r.toolCalls ?? 0), 0),
        toolErrors: group.reduce((n, r) => n + (r.toolErrors ?? 0), 0) };
    });
    // Match by task, never subtract rates from different sets. Keep exact fractions.
    const full = rows.filter(r => r.arm === "full-graph");
    const deltas = arms.slice(0, 3).map((arm, i) => {
      const pairs = full.flatMap(d => {
        const other = rows.find(r => r.id === d.id && r.arm === arm);
        const score = (r: Result) => Number(!r.error && r.grade.overallPass);
        return other ? [score(d) - score(other)] : [];
      });
      return { label: "D - " + "ABC"[i], difference: pairs.reduce((a, b) => a + b, 0), paired: pairs.length };
    });
    if (active.includes("guided-graph")) {
      const guided = rows.filter(r => r.arm === "guided-graph");
      const paired = guided.flatMap(g => {
        const plain = full.find(r => r.id === g.id);
        return plain ? [Number(!g.error && g.grade.overallPass) - Number(!plain.error && plain.grade.overallPass)] : [];
      });
      deltas.push({ label: "E - D", difference: paired.reduce((a, b) => a + b, 0), paired: paired.length });
    }
    return { table, deltas };
  };
  return { ...tally(results), categories: categories.map(category =>
    ({ category, ...tally(results.filter(r => r.category === category)) })) };
}

export function report(results: Result[], model: string, lookups?: number) {
  const summary = summarizeRun(results);
  const header = ["Category", ...summary.table.map(t => "ABCDE"[conditions.indexOf(t.arm)] + " " + t.arm),
    ...summary.deltas.map(d => d.label)];
  const row = (title: string, s: Pick<typeof summary, "table" | "deltas">) =>
    [title, ...s.table.map(t => t.total ? t.passed + "/" + t.total : "—"),
      ...s.deltas.map(d => d.paired ? (d.difference > 0 ? "+" : "") + d.difference + "/" + d.paired : "—")];
  const charts = results.some(r => r.category.endsWith(" chart"));
  const clinical = charts || results.some(r => clinicalCase(r.category));
  const checks = metrics.filter(m => !clinical || m !== "figurePass");
  const md = (rows: (string | number)[][]) => [rows[0], rows[0].map(() => "---"), ...rows.slice(1)]
    .map(cells => "| " + cells.join(" | ") + " |").join("\n");
  return [
    "# OnCo agent ablation · " + (isAgyModel(model) ? modelLabel(model) : "Claude " + model),
    "Overall passes / tasks. Deltas show net additional passes / paired tasks. Errors count as failures. A dash means no paired observations.",
    md([header, row("All", summary), ...summary.categories.map(s => row(s.category, s))]),
    "## Checks passed",
    md([["Arm", "Tasks", ...checks, "CLI errors", "Tool calls", "Tool errors"], ...summary.table.map(t =>
      [t.arm, t.total, ...checks.map(m => (t as Record<string, number | string>)[m]), t.errors, t.calls, t.toolErrors])]),
    charts ? "Synthetic charts. A separate blinded " + (isAgyModel(model) ? "Gemini Neon High" : "Opus") + " session assesses four reasoning checks and one limit. Overall also requires reference IDs. Scores are exploratory and require review."
      : clinical ? "Clinical judgment. Four independent actions, one evidence limit and named sources. Overall requires all checks. Explanations require human review."
      : results.some(r => r.category === "Margin plan" || r.category === "Adjuvant plan" ||
      r.category === "Margin transfer" || r.category === "Adjuvant transfer" ||
      r.category === "Margin brief" || r.category === "Adjuvant brief")
      ? "Synthetic evidence checks with unrestricted access. D and E have the same tools. E receives guidance. Explicit unknowns and source roles count. Tool use alone earns no credit."
      : results.some(r => r.category === "Margin research" || r.category === "Adjuvant research")
      ? "Open research. " + (lookups ? "Each answer can use up to " + lookups + " evidence calls." : "No lookup limit.") +
        " D and E have the same tools. E receives research guidance. Every study must match its role."
      : results.some(r => r.category === "Margin evidence" || r.category === "Adjuvant evidence")
      ? "Evidence challenge. E and D have identical tools. E also receives the graph skill. Each source must match its requested role. Tool calls earn no credit."
      : results.some(r => r.category === "Nipple margin" || r.category === "Adjuvant planning")
      ? "Synthetic decision scenarios. Checks cover calculations, choices, evidence limits and required identifiers. Explanations need human review. Scores do not validate a treatment plan."
      : "Checks are deterministic text matches against a fixed corpus snapshot. They do not certify clinical correctness.",
  ].join("\n\n") + "\n";
}
