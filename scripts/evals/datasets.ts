/** Read-only, reviewed projections for the input browser. Only the explicit registration
 * command builds these from authored sources. No command output, model answers, sealed
 * cases or user-provided files may enter this table. Never execute an archived program. */
import ts from "typescript";
import { askEval, askEvalNew } from "../../src/data/ask-eval";
import { benchmark } from "../../src/data/benchmark";
import { tasks } from "../eval-agent-ablation/tasks";
import { evidence } from "../eval-agent-ablation/evidence";
import { research } from "../eval-agent-ablation/research";
import { briefs } from "../eval-agent-ablation/briefs";
import { transfer } from "../eval-agent-ablation/transfer";
import { pathways } from "../eval-agent-ablation/pathways";
import { complex } from "../eval-agent-ablation/complex";
import { holdout } from "../eval-agent-ablation/holdout";
import { bank } from "../eval-agent-ablation/reversal-bank";
import { reversals } from "../eval-agent-ablation/reversal";
import { charts } from "../eval-agent-ablation/charts";
import { judgment } from "../eval-agent-ablation/judgment";
import { plans } from "../eval-agent-ablation/plans";
import { decisions } from "../eval-agent-ablation/decisions";
import { fieldPrompts } from "../eval-agent-ablation/decision-grader";
import { CHECKS } from "../mobile-audit";
import { questions } from "./claim-search";
import { unpack, type BlobData, type CatalogEntry } from "./model";
import type { Source } from "./revisions";

export type Input = {
  id: string; group: string; title: string; topic?: string; background?: string;
  records?: string[]; rubric?: string[][];
};
// Keep the actual question as the searchable title of longer narratives.
// Preserve its preceding sentences separately for lossless prompt display.
function chartTitle(question: string) {
  if (question.length <= 400) return { title: question };
  const end = question.lastIndexOf(". ");
  if (end < 0 || end >= 400 || question.length - end - 2 > 400) throw Error("Review long chart question");
  return { background: question.slice(0, end + 1), title: question.slice(end + 2) };
}
type Definition = { item: CatalogEntry; blob: BlobData };
const text = (node?: ts.Node) => node && ts.isStringLiteralLike(node) ? node.text : "";
function field(node: ts.Node, name: string) {
  if (ts.isObjectLiteralExpression(node)) {
    for (const p of node.properties) {
      if (ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === name) return text(p.initializer);
    }
  }
  return "";
}

// These suites construct the graph when imported. Inspect only their literal questions
// and probe identifiers. Observed runtime results are always read from a separate run.
function reasoning(id: string, source: Source): Input[] {
  const program = ts.createSourceFile(source.file, source.content, ts.ScriptTarget.Latest);
  const rows: Input[] = [];
  function visit(node: ts.Node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer && ts.isArrayLiteralExpression(node.initializer)) {
      const name = node.name.text;
      for (const n of node.initializer.elements) {
        if (["realWorldCases", "multicancerCases", "specialtyCases"].includes(name) && ts.isCallExpression(n)) {
          const [key, topic, title] = n.arguments.map(text);
          rows.push({ id: key, group: name === "specialtyCases" ? n.expression.getText(program) : "Questions", topic, title });
        } else if (id === "vignettes" && ["missing", "boundaries", "comparisons", "sequencing", "journeys"].includes(name) && ts.isArrayLiteralExpression(n)) {
          rows.push({ id: text(n.elements[0]), group: name, title: text(n.elements[1]) });
        } else if (id === "v7" && name.endsWith("_SCENARIOS")) {
          rows.push({ id: field(n, "id"), group: name.replace(/_SCENARIOS$/, "").toLowerCase().replaceAll("_", " "), title: field(n, "title") });
        } else if (name === "DEFINITIONS" && /^v1[2-8]$/.test(id)) {
          const key = field(n, "id");
          rows.push({ id: key, group: "Track " + field(n, "track"), title: field(n, "fixture") || key,
            topic: field(n, "priority") || undefined });
        }
      }
    } else if (id === "v6" && ts.isObjectLiteralExpression(node) && field(node, "slug") && field(node, "title")) {
      rows.push({ id: field(node, "slug"), group: "Trajectories", title: field(node, "title") });
    } else if (/^v(8|9|10|11)$/.test(id) && ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "probe") {
      const [track, key] = node.arguments.map(text);
      if (track && key) rows.push({ id: id === "v11" ? "v11-mut-" + key : key, group: "Track " + track, title: key });
    }
    ts.forEachChild(node, visit);
  }
  visit(program);
  return rows;
}

type Probe = { id: string; question: string; pmid: string; pmcid?: string };
type Gold = { pmid: string; label: string; design: string; pmcid?: string };
const refs = (p: Probe | Gold) => ["PMID " + p.pmid, ...(p.pmcid ? [p.pmcid] : [])];
const questionsFor = (group: string, rows: typeof askEval | typeof benchmark) =>
  rows.map(q => ({ id: q.id, group, title: q.question, topic: q.audience, records: q.entities, rubric: q.rubric }));

export function inputs({ item: { id, restricted }, blob }: Definition): Input[] {
  if (restricted || id === "ask-holdout" || id === "cohort-evaluation") return [];
  const files = unpack(blob) as Source[];
  const json = () => JSON.parse(files.find(f => f.file.endsWith(".json"))!.content);
  switch (id) {
    case "ask-recall": case "benchmark-run": case "benchmark-score":
      return questionsFor("Open benchmark", benchmark);
    case "benchmark-ask": case "ask-retrieval-diag":
      return [...questionsFor("Open benchmark", benchmark), ...questionsFor("Natural", askEval), ...questionsFor("Natural · new", askEvalNew)];
    case "agent-ablation":
      return [
        ...tasks.map(t => ({ id: t.id, group: t.category, title: t.question, records: t.checks.allowedCitations })),
        ...[...decisions, ...evidence, ...research, ...briefs, ...transfer, ...plans, ...judgment, ...pathways].map(t => ({ id: t.id, group: t.category, title: t.question, topic: t.title,
          records: t.sources.map(id => id.startsWith("NCT") ? id : "PMID " + id),
          rubric: fieldPrompts(t).map(field => [field]) })),
        ...(files.some(f => f.file.endsWith("/reversal-bank.ts")) ? bank.map(t => ({
          id: t.id, group: t.reserve ? "One question reserve" : "One question", title: t.question, topic: t.id,
          // The complete prompt and paired replies live in each run. Keep
          // the catalog compact and the counterfactuals outside the preview.
          records: [...new Set(t.requiredRefs.map(r => r.ids[0]))].map(id => id.startsWith("NCT") ? id : "PMID " + id),
        })) : []),
        ...[...charts, ...complex, ...holdout, ...reversals].map(t => ({ id: t.id, group: t.category, ...chartTitle(t.question), topic: t.title,
          records: Object.values(t.references).map(({ id }) => id.startsWith("NCT") ? id : "PMID " + id),
          rubric: [...t.notes.map(([name, text]) => ["note", name, text]),
            ...t.checks.map(([key, label]) => ["check", key, label]),
            ...Object.entries(t.references).map(([key, ref]) => ["source", key, ref.label])] })),
      ];
    case "claim-search":
      return questions.map((title, i) => ({ id: "q" + (i + 1), group: "Queries", title }));
    case "clinical-ask": case "observational-ask": case "safety-ask":
      return json().probes.map((q: Probe) => ({ id: q.id, title: q.question, group: "Questions", records: refs(q) }));
    case "extraction-gold":
      return json().cases.map((c: Gold) => ({ id: c.pmid, group: c.design, title: c.label, records: refs(c) }));
    case "mobile-audit":
      return CHECKS.map(c => ({ id: c.route, title: [c.view, c.label].filter(Boolean).join(" · "), group: c.expect }));
    case "page-weight":
      return Object.entries<{ basis: string; total: number; payload: number; measured: string }>(json().pages)
        .map(([path, page]) => ({ id: path, title: page.total + " bytes · " + page.payload + " payload bytes",
          topic: "Measured " + page.measured, group: page.basis }));
    case "perf-lighthouse":
      return Object.entries<{ fcp: number; lcp: number; tbt: number; si: number; bytes: number }>(json().pages)
        .map(([path, page]) => ({ id: path, title: "FCP " + page.fcp + " ms · LCP " + page.lcp + " ms · TBT " + page.tbt +
          " ms · Speed index " + page.si + " ms · " + page.bytes + " bytes", group: "Ceilings" }));
    case "link-sense-audit":
      return Object.entries<number>(json().counts).map(([name, n]) =>
        ({ id: name, title: "At most " + n + " findings", group: name.split("/")[0] }));
  }
  if (/^(v([6-9]|1[0-8])|real-world(-multicancer)?|vignettes|multicancer-specialty)$/.test(id)) {
    const result = reasoning(id, files[1]);
    if (!result.length || result.some(r => !r.id || !r.title || !r.group)) throw Error("Unreadable input list for " + id);
    return result;
  }
  return [];
}
