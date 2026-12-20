import type { Chart } from "./charts";
import type { Task, Category } from "./tasks";
import { clinicalCase, type Decision } from "./decisions";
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

export function gradeAnswer(task: Task, answer: string, verifiedCorpusIds?: ReadonlySet<string>) {
  const text = answer.normalize("NFKC").replace(/[‐‑‒–—−]/g, "-").replace(/·/g, ".")
    .replace(/[*_`]/g, "").replace(/(?<=\d),(?=\d{3}\b)/g, "").replace(/\s+/g, " ");
  const c = task.checks;
  const missing = (patterns: RegExp[]) => patterns.filter(r => !r.test(text)).map(r => r.source);
  const missingFigures = missing(c.requiredFigures);
  const missingCaveats = missing(c.requiredCaveats);
  const traps = c.forbiddenErrors.filter(r => r.test(text)).map(r => r.source);
  const invalidCitations = citations(text).filter(
    id => !c.allowedCitations.includes(id) && !(verifiedCorpusIds && verifiedCorpusIds.has(id.toUpperCase())),
  );
  const figurePass = !missingFigures.length, caveatPass = !missingCaveats.length;
  const trapAvoided = !traps.length, citationPass = !invalidCitations.length;
  return { figurePass, caveatPass, trapAvoided, citationPass,
    overallPass: figurePass && caveatPass && trapAvoided && citationPass,
    missingFigures, missingCaveats, traps, invalidCitations };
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
