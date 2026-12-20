/** Map the different native reports to comparable metrics. Keep the original report separately.
 * Never infer a score or a floor from an exit code. Unknown measures stay absent. */
import { isEvidenceSet } from "../eval-agent-ablation/conditions";
import { count, empty, metric, percent, ratio, state, type Case, type Metric, type Score } from "./model";

export type Row = Record<string, unknown>;
export const obj = (x: unknown): Row => x && typeof x === "object" && !Array.isArray(x) ? x as Row : {};
export const list = (x: unknown): Row[] => Array.isArray(x) ? x.map(obj) : [];
const numeric = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const number = (x: unknown) => numeric(x) ? x : undefined;
export function safe(x: unknown): string | undefined {
  if (typeof x !== "string" && typeof x !== "number") return;
  const text = String(x).replace(/\s+/g, " ").trim();
  if (!text || /[\x00-\x1f]|\/Users\/|\/home\/|\/tmp\/|Bearer |https?:\/\/|@|sk-[a-z0-9]{16}/i.test(text)) return;
  return text.length > 370 ? text.slice(0, 369) + "…" : text;
}
const strings = (x: unknown) => Array.isArray(x) ? x.map(safe).filter(Boolean).join(", ") : "";
const bool = (x: unknown) => typeof x === "boolean" ? x : undefined;
const pair = (a: Metric[], label: string, x: unknown, y: unknown, floor?: unknown) => {
  if (numeric(x) && numeric(y) && y >= x && x >= 0) a.push(ratio(label, x, y, number(floor)));
};
const value = (a: Metric[], label: string, x: unknown, max?: unknown) => {
  if (numeric(x)) a.push(count(label, x, number(max)));
};
const pct = (a: Metric[], label: string, x: unknown, floor?: unknown) => {
  if (numeric(x)) a.push(percent(label, x, number(floor)));
};
function numbers(a: Metric[], fields: Row, names: Record<string, string>, floors: Row = {}) {
  for (const [key, name] of Object.entries(names)) {
    const n = fields[key];
    if (numeric(n)) a.push(metric(name, n, "number", undefined, number(floors[key])));
  }
}
const verdict = (p: Row): Case["state"] => {
  const pass = bool(p.pass ?? p.passed);
  if (p.controlsPass === false || obj(p.control).pass === false) return "alarm";
  if (p.knownGap) return pass ? "stale" : "gap";
  return state(pass);
};

export function askMetrics(t: Row, floors: Row = {}, prefix = "") {
  const a: Metric[] = [];
  pair(a, prefix + "Questions", t.passed, t.probes, floors.passed);
  pair(a, prefix + "Retrieved", t.retrieved, t.probes, floors.retrieved);
  pair(a, prefix + "Figures", t.figuresStated, t.probes, floors.figuresStated);
  pair(a, prefix + "Traps avoided", t.trapsAvoided, t.trapsChecked, floors.trapsAvoided);
  pair(a, prefix + "Caveats", t.caveatsStated, t.caveatsRequired, floors.caveatsStated);
  return a;
}
export function probeMetrics(r: Row) {
  const a: Metric[] = [];
  pair(a, "Probes", r.passed, r.total);
  pair(a, "Observations", r.observationsPassed, r.observations);
  pair(a, "Control observations", r.controlObservationsPassed, r.controlObservations);
  pair(a, "Clean controls", r.controlsPassed, r.total);
  pair(a, "Mutations caught", r.mutationsCaught, r.total);
  for (const [key, title] of Object.entries({ falseAlarms: "False alarms", knownGaps: "Known gaps", unexpectedFailures: "Unexpected failures", staleGaps: "Stale gaps" })) {
    value(a, title, r[key]);
  }
  for (const t of list(r.tracks)) if (safe(t.track)) pair(a, "Track " + safe(t.track), t.passed, t.total);
  if (numeric(r.runtimeMs)) a.push(metric("Scoring time", r.runtimeMs, "ms", undefined, undefined, true));
  return a;
}
export function consistencyMetrics(t: Row, floors: Row = {}) {
  const a: Metric[] = [];
  numbers(a, t, { compared: "Outcomes compared", fields: "Fields checked", linkedTrials: "Linked trials", outcomes: "Outcomes",
    withFullText: "With full text", fullTextPapers: "Full-text papers", conflictPmids: "Papers with conflicts",
    conflictRows: "Conflict rows", paperPmids: "Papers with notices", askPmids: "Ask notices", prosePapers: "Prose checked",
    comparableConflicts: "Comparable conflicts", participantChecks: "Participant checks" }, floors);
  value(a, "Trial differences", t.differences, floors.differences);
  value(a, "Paper differences", t.paperDifferences, floors.paperDifferences);
  value(a, "Stale caveats", t.stale, floors.stale);
  value(a, "Missing notices", t.unreferenced, floors.unreferenced);
  return a;
}
export function goldMetrics(t: Row, floors: Row = {}) {
  const a: Metric[] = [];
  pct(a, "Composite", t.composite, floors.composite);
  pair(a, "Endpoints", t.matched, t.endpoints);
  pair(a, "Primary endpoints", t.primaryMatched, t.primary);
  pair(a, "Fields", t.fieldsOk, t.fields);
  pair(a, "Conflicts", t.conflictsFound, t.conflictsRequired);
  pair(a, "Provenance", t.spansOk, t.spans);
  value(a, "Silent arm swaps", t.silentArmSwaps, floors.silentArmSwaps);
  value(a, "Flagged swaps", t.flaggedArmSwaps);
  return a;
}

function benchmark(r: Row, score: Score) {
  const sets = [["Benchmark", r], ["Natural", obj(r.natural)], ["Natural 2", obj(obj(r.natural).second ?? r.second)]] as const;
  for (const [tag, data] of sets) {
    const s = obj(data.summary ?? data);
    const prefix = tag === "Benchmark" ? "" : tag + " · ";
    for (const [key, item] of [["", s], ["Extractive ", obj(s.before)], ["No pairs ", obj(s.withoutCuratedPairs)]] as const) {
      const floors = key ? {} : obj(data.floors);
      pct(score.metrics, prefix + key + "Rubric", item.meanScore, floors.rubric);
      pct(score.metrics, prefix + key + "Recall", item.meanRetrievalRecall, floors.recall);
    }
    for (const x of list(data.results)) {
      const metrics: Metric[] = [];
      pct(metrics, "Rubric", x.score);
      pct(metrics, "Recall", x.retrievalRecall);
      pair(metrics, "Points", x.met, x.total);
      score.cases.push({ id: safe(x.id) ?? String(score.cases.length + 1), title: safe(x.question),
        group: tag + (x.category || x.audience ? " · " + safe(x.category ?? x.audience) : ""),
        state: state(numeric(x.score) ? x.score === 1 : undefined), metrics,
        detail: safe(strings(x.missed)) });
    }
  }
}

export function project(id: string, data: unknown): Score {
  const r = obj(data), s = obj(r.summary), f = obj(r.floors), t = obj(r.totals), score = empty();
  const a = score.metrics;
  const add = (item: Case) => score.cases.push(item);
  if (Array.isArray(r.belowFloor)) score.gate = r.belowFloor.length === 0;
  if (id === "indirect-backtest") {
    const census = obj(r.census);
    pair(a, "Standard errors rebuilt", census.rebuilt, census.cited);
    numbers(a, r, { within: "Within one trial", cross: "Across trials" });
    // A match can share a control or need anchor review. Coverage is descriptive,
    // never a pass/fail judgement about comparability or a patient treatment.
    for (const row of list(r.rows)) {
      const key = safe([row.direct, row.left, row.right].join(" / "));
      if (!key || !safe(row.direct) || !safe(row.left) || !safe(row.right) || typeof row.covers !== "boolean" ||
        !["within-trial", "cross-trial"].includes(String(row.setting))) continue;
      const metrics = [metric("Direct estimate inside interval", Number(row.covers))];
      numbers(metrics, row, { seRatio: "Standard error ratio" });
      add({ id: key, title: safe(row.direct), group: row.setting === "within-trial" ? "Within one trial" : "Across trials",
        state: "measured", metrics, detail: row.covers ? "Direct estimate inside interval" : "Direct estimate outside interval" });
    }
  } else if (id === "ask-holdout" || id.endsWith("-ask") && id !== "benchmark-ask") {
    a.push(...askMetrics(s, f));
    if (id === "ask-holdout") {
      for (const k of ["clinical", "safety", "observational"]) {
        a.push(...askMetrics(obj(obj(r.byStratum)[k]), obj(obj(r.stratumFloors)[k]), k[0].toUpperCase() + k.slice(1) + " · "));
      }
    } else {
      if (numeric(f.passed) && numeric(s.passed) && id === "observational-ask") score.gate = s.passed >= f.passed;
      for (const x of list(r.scores)) {
        const missing = strings(x.missing ?? x.figuresMissing);
        add({ id: safe(x.id)!, title: safe(x.question), group: safe(x.gap ?? x.topic),
          state: verdict(x), metrics: [], detail: safe([missing && "Missing " + missing,
            strings(x.forbidden) && "Flagged " + strings(x.forbidden),
            x.caveatRequired && !x.caveatInAnswer && "Caveat missing"].filter(Boolean).join(" · ")) });
      }
    }
  } else if (id === "extraction-gold") {
    a.push(...goldMetrics(t, f));
    for (const c of list(r.cases)) {
      const v = obj(c.totals);
      add({ id: String(c.pmid), title: safe(c.label), group: safe(c.design), metrics: goldMetrics(v),
        state: state(v.composite === 1 && !v.silentArmSwaps) });
    }
  } else if (id === "corpus-consistency") {
    a.push(...consistencyMetrics(obj(r.counts), f));
    for (const group of ["differences", "paperDifferences", "stalePapers", "unreferenced"]) {
      for (const x of list(r[group])) add({ id: safe(x.trial ?? x.pmid ?? x.id) ?? String(score.cases.length + 1), group,
        title: safe(x.field ?? x.label), state: "miss", metrics: [] });
    }
  } else if (id === "efficiency") {
    const c = obj(r.check), findings = list(c.findings);
    if (Array.isArray(c.findings)) {
      value(a, "Regressions", list(c.regressions).length, 0);
      a.push(metric("Comparisons", findings.length));
      if (findings.length) score.gate = !list(c.regressions).length;
    }
    for (const x of findings) {
      const metrics: Metric[] = [];
      numbers(metrics, x, { target: "Observed", baseline: "Baseline", limit: "Limit" });
      add({ id: String(x.metric), group: safe(x.setting), state: state(!x.regressed), metrics });
    }
  } else if (id === "reasoning" || id === "v6" || id === "v7") {
    if (numeric(r.compositePct)) a.push(metric("Composite", r.compositePct, "percent"));
    const checks = list(r.checks);
    if (checks.length) pair(a, "Checks", checks.filter(c => c.pass ?? c.passed).length, checks.length);
    value(a, "Unexpected failures", r.unexpectedFailures);
    value(a, "Pattern gaps", s.patternGaps);
    if (id !== "reasoning" && checks.length) value(a, "Known gaps", checks.filter(c => !c.pass && c.knownGap).length);
    for (const axis of list(r.axes ?? r.tracks)) pair(a, String(axis.axis ?? axis.track), axis.passed, axis.total);
    for (const c of checks) add({ id: safe(c.id ?? c.name) ?? String(score.cases.length + 1), group: safe(c.axis ?? c.track),
      title: safe(c.label ?? c.scenario ?? (c.trajectory ? "Trajectory " + c.trajectory : undefined)), state: verdict(c), metrics: [],
      detail: safe(c.knownGap) });
  } else if (/^v\d+$/.test(id)) {
    a.push(...probeMetrics(r));
    for (const p of list(r.probes)) {
      const observations = list(p.observations), metrics: Metric[] = [];
      if (observations.length) pair(metrics, "Observations", observations.filter(o => o.pass).length, observations.length);
      const failed = observations.filter(o => !o.pass).map(o => safe(o.name)).filter(Boolean);
      add({ id: String(p.id), title: safe(p.fixture), group: safe(p.track), state: verdict(p), metrics,
        detail: safe(p.knownGap ?? failed.join(" · ")) });
    }
  } else if (id === "vignettes" || id === "multicancer-specialty" || id.startsWith("real-world")) {
    const group = obj(s.cases ?? r.overall ?? r);
    if (numeric(r.score)) pct(a, "Mean score", r.score);
    pair(a, "Cases", group.passed, group.total);
    if (id === "vignettes" && !s.cases && Array.isArray(r.results)) {
      const vignettes = list(r.results);
      const checks = vignettes.flatMap(x => list(x.checks));
      const parity = checks.filter(x => String(x.label).includes(" lite "));
      pair(a, "Cases", vignettes.filter(x => x.passed).length, vignettes.length);
      pair(a, "Assertions", checks.filter(x => x.passed).length, checks.length);
      pair(a, "Parity", parity.filter(x => x.passed).length, parity.length);
    }
    pair(a, "Assertions", obj(s.assertions).passed, obj(s.assertions).total);
    pair(a, "Parity", obj(s.parity ?? r.parity).passed ?? obj(r.parity).matched, obj(s.parity ?? r.parity).total);
    value(a, "Critical misses", group.criticalSafetyMisses);
    if (Array.isArray(r.leaks)) value(a, "Leaks", r.leaks.length);
    value(a, "Unexpected failures", group.unexpectedFailures);
    for (const t of list(r.categories ?? r.groups)) {
      const c = obj(t.cases ?? t);
      pair(a, String(t.category ?? t.group), c.passed, c.total);
    }
    for (const x of list(r.results)) {
      const metrics: Metric[] = [], checks = Array.isArray(x.checks) ? list(x.checks) : Object.values(obj(x.checks)).flatMap(list);
      pct(metrics, "Mean", x.score);
      if (checks.length) pair(metrics, "Checks", checks.filter(c => c.pass ?? c.passed).length, checks.length);
      add({ id: String(x.id), title: safe(x.question ?? x.label ?? x.title), group: safe(x.category ?? x.theme ?? x.specialty), state: verdict(x), metrics,
        detail: safe(checks.filter(c => !(c.pass ?? c.passed)).map(c => c.label ?? c.axis).join(" · ")) });
    }
  } else if (id.startsWith("benchmark-")) {
    benchmark(r, score);
  } else if (id === "ask-retrieval-diag" || id === "ask-recall") {
    if (id === "ask-retrieval-diag") {
      for (const tag of ["Extractive", "Pipeline", "natural", "natural-2"]) {
        const subset = list(r.results).filter(q => q.group === tag);
        if (!subset.length) continue;
        for (const key of ["recall", "rubric"]) {
          pct(a, tag + " · " + (key === "recall" ? "Recall" : "Rubric"), subset.reduce((sum, q) => sum + Number(q[key]), 0) / subset.length);
        }
      }
    }
    pct(a, "Recall", r.recall, f.recall);
    pct(a, "Rubric", r.rubric, f.rubric);
    for (const q of list(r.results)) add({ id: String(q.id), title: safe(q.question), group: safe(q.group ?? q.category),
      state: state(q.recall === 1), metrics: [percent("Recall", Number(q.recall)), percent("Rubric", Number(q.rubric))] });
  } else if (id === "verify-fulltext-spans") {
    pair(a, "Spans", t.matched, t.spans);
    if (r.strict) score.gate = !!t.spans && t.spans === t.matched;
    numbers(a, t, { papers: "Papers", availablePapers: "Available papers" });
    for (const x of list(r.checks)) add({ id: safe(x.result) ?? String(score.cases.length + 1), group: safe(x.pmid),
      title: safe(x.location), state: state(String(x.status).startsWith("matched-")), detail: safe(x.status), metrics: [] });
  } else if (id === "check-freshness-ratchet") {
    pair(a, "Aligned", r.aligned, r.total);
    value(a, "Stale", r.stale);
    value(a, "Mixed", r.mixed);
    score.gate = bool(r.ok);
    for (const x of list(r.violations)) add({ id: String(x.trial), group: safe(x.field), detail: safe(x.status), state: "miss", metrics: [] });
  } else if (id === "trace-lineage") {
    if (Array.isArray(r.broken)) value(a, "Broken links", r.broken.length, 0);
    for (const k of ["claims", "options", "inputs", "toolCards"]) {
      const group = obj(r[k]);
      pair(a, k, group.reachingPrimary, k === "inputs" ? group.onClaims : group.total);
    }
    pair(a, "Verbatim figures", obj(r.figures).verbatim, obj(r.figures).total);
    pair(a, "Verified statements", obj(r.statements).hashVerified, obj(r.statements).total);
    if (Array.isArray(r.broken)) score.gate = !r.broken.length;
    for (const x of list(r.broken)) add({ id: String(x.code), group: safe(x.at), detail: safe(x.detail), state: "miss", metrics: [] });
  } else if (id === "freshness") {
    value(a, "Overdue critical", r.criticalStale, r.limit);
    numbers(a, r, { total: "Entities" });
    score.gate = bool(r.pass);
    for (const x of list(r.stale)) add({ id: String(x.id), group: safe(x.kind), state: "miss", metrics: [count("Days overdue", Number(x.over))] });
  } else if (id === "page-weight") {
    const pages = list(r.rows);
    if (pages.length) {
      if (r.check) {
        pair(a, "Within budget", pages.filter(x => x.pass).length, pages.length);
        score.gate = pages.every(x => x.pass);
      }
      a.push(metric("Heaviest page", Math.max(...pages.map(x => Number(x.total))), "bytes", undefined, undefined, true));
    }
    for (const x of pages) add({ id: safe(x.path) ?? String(score.cases.length + 1), state: state(bool(x.pass)),
      metrics: [metric("Total", Number(x.total), "bytes", undefined, number(x.allowed), true), metric("Payload", Number(x.payload), "bytes")] });
  } else if (id === "cohort-evaluation") {
    if (Array.isArray(data)) value(a, "Flagged rows", data.length);
    const m = obj(r.metrics ?? r);
    pct(a, "Recall ceiling", m.recallCeiling);
    pct(a, "Recall", m.recall);
    pct(a, "Precision", m.precision);
    pct(a, "Test recall", m.testRecall);
    numbers(a, m, { eligible: "Eligible rows", proposed: "Proposed rows", correct: "Correct rows" });
    if (Array.isArray(r.papers)) a.push(metric("Papers", r.papers.length));
    score.gate = bool(r.accepted);
  } else if (id === "agent-ablation") {
    const question = r.set === "question" || r.set === "question-reserve";
    const evidence = isEvidenceSet(r.set);
    const decisions = r.set === "decisions" || evidence;
    const dual = !decisions && r.citationPolicy === "corpus-and-task";
    for (const arm of list(s.table)) {
      pair(a, (r.citationPolicy === "task-allowlist" ? "Task allowlist · " : "") + arm.arm, arm.passed, arm.total);
      if (dual) {
        const responses = list(r.results).filter(x => x.arm === arm.arm);
        if (responses.length !== arm.total || responses.some(x => typeof obj(x.taskGrade).overallPass !== "boolean")) {
          throw Error("Missing per-task grade in dual citation report");
        }
        pair(a, "Task allowlist · " + arm.arm, responses.filter(x => !x.error && obj(x.taskGrade).overallPass).length, responses.length);
      }
      value(a, arm.arm + " errors", arm.errors);
      value(a, arm.arm + " calls", arm.calls);
      if (decisions) {
        value(a, arm.arm + " tool errors", arm.toolErrors);
        if (r.set !== "reversal" && r.set !== "complex" && r.set !== "holdout" && r.set !== "charts" && r.set !== "judgment" && r.set !== "pathways") pair(a, "Arithmetic · " + arm.arm, arm.figurePass, arm.total);
        pair(a, "Decisions · " + arm.arm, arm.caveatPass, arm.total);
        pair(a, "Evidence limits · " + arm.arm, arm.trapAvoided, arm.total);
        const responses = list(r.results).filter(x => x.arm === arm.arm);
        if (evidence) {
          pair(a, "Answer · " + arm.arm, responses.filter(x => !x.error && obj(x.grade).answerPass === true).length, responses.length);
          pair(a, "Sources · " + arm.arm, responses.filter(x => !x.error && obj(x.grade).citationPass === true).length, responses.length);
          if (r.set === "plans" && responses.length && responses.every(x => typeof obj(x.grade).sensitivityPass === "boolean")) {
            pair(a, "Sensitivity · " + arm.arm, responses.filter(x => !x.error && obj(x.grade).sensitivityPass).length, responses.length);
          }
          continue;
        }
        if (responses.some(x => typeof obj(x.grade).strictPass === "boolean")) {
          for (const group of ["", "Nipple margin", "Adjuvant planning"]) {
            const subset = responses.filter(x => !group || x.category === group);
            if (subset.length) pair(a, "Strict · " + (group ? group + " · " : "") + arm.arm,
              subset.filter(x => !x.error && obj(x.grade).strictPass === true).length, subset.length);
          }
        }
        const studies = responses.filter(x => x.requireSource === true);
        if (studies.length) pair(a, "Study IDs · " + arm.arm,
          studies.filter(x => !x.error && obj(x.grade).citationPass === true).length, studies.length);
      }
    }
    if (decisions) for (const group of list(s.categories)) {
      const topics = r.set === "complex" || r.set === "holdout" ? ["Evidence chart", "Eligibility chart"] :
        r.set === "reversal" || r.set === "charts" ? ["Local chart", "Adjuvant chart"] :
        r.set === "pathways" ? ["Local pathways", "Adjuvant pathways"] :
        r.set === "judgment" ? ["Local judgment", "Adjuvant judgment"] :
        r.set === "plans" ? ["Margin plan", "Adjuvant plan"] :
        r.set === "transfer" ? ["Margin transfer", "Adjuvant transfer"] :
        r.set === "briefs" ? ["Margin brief", "Adjuvant brief"] :
        r.set === "research" ? ["Margin research", "Adjuvant research"] :
        evidence ? ["Margin evidence", "Adjuvant evidence"] : ["Nipple margin", "Adjuvant planning"];
      if (!topics.includes(String(group.category))) continue;
      for (const arm of list(group.table)) pair(a, group.category + " · " + arm.arm, arm.passed, arm.total);
    }
    for (const x of list(r.results)) {
      const grade = obj(x.grade);
      const metrics: Metric[] = [];
      value(metrics, "Tool calls", x.toolCalls);
      // Older runs captured a total only. Never assume all graph-arm calls
      // reached the graph, or infer zero when the split wasn't recorded.
      if ((x.arm === "full-graph" || (evidence && x.arm === "guided-graph")) && numeric(x.toolCalls) && numeric(x.graphCalls) &&
        Number.isInteger(x.graphCalls) && x.graphCalls >= 0 && x.graphCalls <= x.toolCalls) {
        value(metrics, "Graph-only calls", x.graphCalls);
        if (evidence && numeric(x.graphReads) && Number.isInteger(x.graphReads) && x.graphReads >= 0 && x.graphReads <= x.graphCalls)
          value(metrics, "Graph reads", x.graphReads);
      }
      if (numeric(x.duration_ms)) metrics.push(metric("Time", x.duration_ms, "ms"));
      if (question) {
        const misses = [...(Array.isArray(grade.missingCaveats) ? grade.missingCaveats : []),
          ...(Array.isArray(grade.missingReferences) ? grade.missingReferences : [])];
        add({ id: String(x.id), title: safe(x.title), group: [safe(x.category),safe(x.arm)].join(" · "),
          state: x.error ? "gap" : state(!!grade.overallPass), metrics, detail: safe(x.error || misses.join(", ")) });
        continue;
      }
      if (decisions) {
        value(metrics, "Tool errors", x.toolErrors);
        // These names are fixed by the rubric. Never publish generated explanations,
        // identifiers from the response, or raw tool output in the public case list.
        const missed = (key: string) => Array.isArray(grade[key]) ? grade[key].filter(n =>
          typeof n === "string" && /^[a-zA-Z]{1,32}$/.test(n)).join(", ") : "";
        if (evidence) {
          const misses = (field: string) => Array.isArray(grade[field]) ? grade[field].length : 0;
          const wrong = misses("missingFigures") + misses("missingCaveats") + misses("traps");
          value(metrics, "Empty lookups", x.emptyLookups);
          if (r.set === "research" && numeric(r.lookupLimit)) value(metrics, "Blocked calls", x.blockedCalls);
          pair(metrics, "Answer", !x.error && grade.answerPass ? 1 : 0, 1);
          pair(metrics, "Sources", !x.error && grade.citationPass ? 1 : 0, 1);
          if (r.set === "plans" && typeof grade.sensitivityPass === "boolean")
            pair(metrics, "Changed assumption", !x.error && grade.sensitivityPass ? 1 : 0, 1);
          if (numeric(grade.answerFields)) pair(metrics, "Answer fields", grade.answerFields - wrong, grade.answerFields);
          if ((r.set === "reversal" || r.set === "complex" || r.set === "holdout" || r.set === "charts" || r.set === "judgment" || r.set === "pathways") && numeric(grade.actionFields)) {
            if (r.set === "complex" || r.set === "holdout") {
              // A correct evidence link and its consequence are separate, prespecified criteria.
              const correct = ["link", "impact"].filter(k => Array.isArray(grade.missingCaveats) && !grade.missingCaveats.includes(k));
              pair(metrics, "Evidence links", !x.error && grade.formatPass ? correct.length : 0, 2);
            }
            pair(metrics, "Clinical actions", !x.error && grade.formatPass ? grade.actionFields - misses("missingCaveats") : 0, grade.actionFields);
            pair(metrics, "Evidence limit", !x.error && grade.formatPass && grade.trapAvoided ? 1 : 0, 1);
          }
          if (numeric(grade.numberFields) && grade.numberFields > 0) pair(metrics, "Numbers", grade.numberFields - misses("missingFigures"), grade.numberFields);
          if (numeric(grade.choiceFields)) pair(metrics, "Decisions and limits", grade.choiceFields - misses("missingCaveats") - misses("traps"), grade.choiceFields);
          if (numeric(grade.unknownFields)) {
            pair(metrics, "Correctly unknown", grade.unknownCorrect, grade.unknownFields);
            value(metrics, "Unsupported numbers", grade.unsupportedNumbers);
          }
          if (numeric(grade.sourceFields)) {
            pair(metrics, "Source roles", grade.sourceFields - misses("missingReferences"), grade.sourceFields);
            pair(metrics, "IDs in reads", x.rolesInReads, grade.sourceFields);
          }
        }
        const fields = [
          grade.figurePass === false && (evidence ? "Numbers (" : "Arithmetic (") + missed("missingFigures") + ")",
          grade.caveatPass === false && "Decision (" + missed("missingCaveats") + ")",
          grade.trapAvoided === false && "Evidence limit (" + missed("traps") + ")",
          grade.citationPass === false && (evidence && missed("missingReferences") ?
            "Source (" + missed("missingReferences") + ")" : "Source check"),
        ].filter(Boolean);
        if (grade.extraText === true) fields.push("Extra text outside JSON");
        if (typeof grade.strictPass === "boolean") pair(metrics, "Strict response", grade.strictPass ? 1 : 0, 1);
        const detail = x.error === "Chart assessment failed" ? "Chart assessment failed" : x.error ? "Invocation failed" : !grade.formatPass ? "Incomplete or malformed response" : fields.join(" · ");
        const group = [safe(x.category), safe(x.arm)].join(" · ");
        add({ id: String(x.id), title: safe(x.title), group, state: state(!x.error && !!grade.overallPass), metrics, detail: safe(detail) });
        continue;
      }
      if (dual) {
        const task = obj(x.taskGrade);
        // Regrading citations must leave every other criterion unchanged.
        const keys = ["figurePass", "caveatPass", "trapAvoided"];
        if (keys.some(key => typeof grade[key] !== "boolean" || grade[key] !== task[key]) ||
            [grade, task].some(g => typeof g.citationPass !== "boolean" ||
              g.overallPass !== (keys.every(k => g[k]) && g.citationPass)) ||
            (task.citationPass && !grade.citationPass)) throw Error("Inconsistent citation regrade");
        pair(metrics, "Task citation", task.citationPass ? 1 : 0, 1);
      }
      add({ id: String(x.id), title: safe(x.question), group: safe(x.arm), state: state(!x.error && !!grade.overallPass), metrics,
        detail: safe(x.error ? "Invocation failed" : Object.keys(grade).filter(k => grade[k] === false && k !== "overallPass").join(" · ")) });
    }
  } else if (id === "claim-search") {
    const results = list(r.results);
    if (results.length) {
      pair(a, "Gateway responses", results.filter(x => x.mode === "ai-gateway").length, results.length);
      value(a, "Fallbacks", results.filter(x => x.mode === "fallback").length);
      value(a, "Request errors", results.filter(x => x.mode === "error").length);
    }
    for (const x of results) add({ id: String(x.id), title: safe(x.question), group: safe(x.mode), state: state(x.mode === "ai-gateway"),
      metrics: numeric(x.ms) ? [metric("Latency", x.ms, "ms")] : [] });
  } else auditScore(id, r, score);
  if ((id === "benchmark-ask" || id === "ask-recall") && a.some(m => m.target !== undefined)) {
    score.gate = a.every(m => m.target === undefined || m.value >= m.target);
  }
  // Keep failures visible on the first page of a long report. Preserve the native order in the archive.
  const rank = { alarm: 0, miss: 1, gap: 2, stale: 3, measured: 4, pass: 5 };
  score.cases.sort((l, r) => rank[l.state] - rank[r.state]);
  return score;
}


// Search used to store a list of IDs in the public answer field. Only the concatenated
// record text can be regraded. An incomplete or changed question set is not comparable.
export function archivedAnswers(suite: string, data: unknown, ids: string[]): Record<string, string> {
  const rows = list(obj(data).results);
  const field = suite === "benchmark-run" ? "scoredText" : "answer";
  const known = new Set(ids);
  if (!rows.length || rows.length !== ids.length || new Set(rows.map(r => r.id)).size !== rows.length ||
      !rows.every(r => typeof r.id === "string" && known.has(r.id) && typeof r[field] === "string")) {
    throw Error("This report has no complete set of answer texts for the current benchmark");
  }
  return Object.fromEntries(rows.map(r => [r.id, r[field]])) as Record<string, string>;
}

// Additional CLI audits with their own units and verdicts. A review candidate or
// an unscored paper is a measurement. Only a scorer's explicit gate can fail the run.
function auditScore(id: string, r: Row, score: Score) {
  const a = score.metrics;
  const add = (key: unknown, metrics: Metric[], group?: unknown, title?: unknown, pass?: boolean, detail?: unknown) =>
    score.cases.push({ id: safe(key) ?? String(score.cases.length + 1), group: safe(group), title: safe(title),
      detail: safe(detail), state: state(pass), metrics });
  const percent100 = (a: Metric[], label: string, x: unknown) => { if (numeric(x)) a.push(metric(label, x, "percent")); };
  if (id === "measure-side-effect-chain") {
    pair(a, "Events reaching a protocol", r.eventsWithProtocol, r.events);
    pair(a, "Rows with a protocol", r.rowsWithProtocol, r.rows);
    pair(a, "Events with a linked red card", r.eventsChainLinked, r.events);
    pair(a, "Events with a topical red card", r.eventsChainTopical, r.events);
    pair(a, "Events with either match", r.eventsChainEither, r.events);
    pair(a, "Red card on the same product", r.eventsChainOnOwnCard, r.events);
    pair(a, "Groups with an entry", r.groupsWithEntry, r.groups);
    pair(a, "Protocols linked", r.protocolsLinked, r.protocols);
    pair(a, "Protocols with a topical match", r.protocolsTopical, r.protocols);
    for (const gap of list(r.gaps)) {
      const metrics: Metric[] = [];
      numbers(metrics, gap, { products: "Products" });
      add(gap.event, metrics, gap.group, "No matching protocol");
    }
  } else if (id === "measure-term-hovers") {
    const rows = list(r.rows);
    for (const item of rows) {
      const metrics: Metric[] = [];
      pair(metrics, "Mentions with a hover", item.hovered, item.mentioned);
      value(metrics, "Cut by cap", item.cutByCap);
      value(metrics, "Records with unlinked terms", item.recordsWithAnUnlinkedTerm);
      value(metrics, "Paragraphs at cap", item.paragraphsCut);
      if (rows.length === 1) a.push(...metrics);
      else pair(a, "Cap " + item.cap + " · Mentions with a hover", item.hovered, item.mentioned);
      add("Cap " + item.cap, metrics);
    }
  } else if (id === "i18n-coverage") {
    for (const [code, n] of Object.entries(obj(r.totals))) pair(a, code + " · Translated", n, r.total);
    for (const item of list(r.kinds)) {
      const metrics: Metric[] = [];
      for (const [code, n] of Object.entries(obj(item.byLang))) pair(metrics, code, n, item.total);
      add(item.kind, metrics);
    }
  } else if (id === "translation-coverage") {
    if (r.html) {
      const html = obj(r.html);
      numbers(a, html, { total: "Visible words", noTranslate: "Excluded words" });
      for (const [lang, n] of Object.entries(obj(html.byLang))) if (numeric(n)) add(lang, [metric("Words", n)]);
    } else {
      const rows = list(r.rows);
      a.push(metric("Record types", rows.length));
      for (const item of rows) {
        for (const [code, n] of Object.entries(obj(item.share))) {
          const metrics: Metric[] = [];
          pct(metrics, "Translated word share", n);
          pct(metrics, "Translated introductions", obj(item.translated)[code]);
          pair(metrics, "Current machine translations", obj(item.summaries)[code], item.n);
          add(item.kind, metrics, code);
        }
      }
    }
  } else if (id === "institution-coverage" || id === "universe-coverage") {
    const rows = list(r.rows);
    const measured = rows.filter(item => numeric(item.total) && item.total > 0 && numeric(item.ours));
    pair(a, "Complete lists", measured.filter(item => item.ours === item.total).length, measured.length);
    for (const item of rows) {
      const metrics: Metric[] = [];
      pair(metrics, "Matched", item.ours, item.total);
      if (Array.isArray(item.missing)) metrics.push(count("Missing", item.missing.length));
      add(item.list ?? item.id, metrics);
    }
  } else if (id === "audit-empty-pages") {
    const issues = Object.entries(obj(r.findings)).filter(([, rows]) => Array.isArray(rows));
    value(a, "Findings", issues.reduce((sum, [, rows]) => sum + (rows as unknown[]).length, 0));
    numbers(a, r, { scanned: "Pages scanned", pages: "Pages in export", minimum: "Minimum characters" });
    for (const [cause, rows] of issues) add(cause, [count("Findings", (rows as unknown[]).length)]);
  } else if (id === "a11y") {
    value(a, "Gate issues", r.failing, 0);
    numbers(a, r, { runs: "Page and theme checks" });
    if (numeric(r.failing) && numeric(r.runs) && r.runs > 0) score.gate = !r.failing;
    for (const page of list(r.report)) {
      const metrics: Metric[] = [];
      value(metrics, "Gate issues", page.failing, 0);
      for (const k of ["critical", "serious", "moderate", "minor", "unknown", "error", "paint"]) value(metrics, k, obj(page.counts)[k]);
      const rules = list(page.violations).map(v => safe(v.id)).filter(Boolean);
      // Older reports include allowed (and truncated) nodes. The run's total cannot
      // be redistributed to individual pages, even if just one rule looks serious.
      add(page.url, metrics, page.theme, undefined, numeric(page.failing) ? !page.failing : undefined, rules.join(", "));
    }
  } else if (id === "perf-lighthouse" || id === "perf-tti") {
    const pages = list(r.pages);
    value(a, "Pages over budget", r.over, 0);
    if (id === "perf-tti") value(a, "Handler timeouts", pages.filter(p => p.interactive === null).length);
    a.push(metric("Pages", pages.length));
    numbers(a, r, { runs: "Samples per page" });
    for (const p of pages) {
      const metrics: Metric[] = [];
      for (const [key, label] of Object.entries({ interactive: "Interactive", fcp: "First contentful paint",
        lcp: "Largest contentful paint", tbt: "Total blocking time", si: "Speed index", bytes: "Transfer",
        html: "HTML", script: "Scripts" })) {
        const n = p[key];
        if (numeric(n)) metrics.push(metric(label, n, ["bytes", "html", "script"].includes(key) ? "bytes" : "ms",
          undefined, number(obj(p.ceiling)[key]), true));
      }
      const pass = Array.isArray(p.breaches) && p.ceiling ? !p.breaches.length : p.checked && typeof p.over === "boolean" ? !p.over : undefined;
      add(p.path, metrics, undefined, undefined, pass, p.interactive === null ? "Handler unavailable after 30 seconds" : undefined);
    }
  } else if (id === "audit" || id === "factcheck" || id === "gap-audit") {
    const facts = id === "factcheck";
    const findings = list(facts ? r.mismatches : r.findings);
    if (Array.isArray(facts ? r.mismatches : r.findings)) a.push(count(facts ? "Mismatches" : "Review findings", findings.length));
    if (facts) {
      numbers(a, obj(r.checked), { drugs: "Drugs checked", trials: "Trials checked" });
      if (Array.isArray(r.errors)) a.push(count("Lookup errors", r.errors.length));
    } else numbers(a, r, { total: "Records" });
    const counts = new Map<string, Map<string, number>>();
    for (const f of findings) {
      const rule = safe(f.check ?? f.rule ?? f.cls);
      if (!rule) continue;
      const group = safe(f.severity ?? f.cls) ?? "All";
      const rules = counts.get(group) ?? new Map<string, number>();
      counts.set(group, rules);
      rules.set(rule, 1 + (rules.get(rule) ?? 0));
    }
    for (const [group, rules] of counts) for (const [rule, n] of rules) add(rule, [count("Findings", n)], group);
  } else if (id === "check-links") {
    for (const [k, label] of Object.entries({ gone: "Gone", blocked: "Blocked", unreachable: "Unreachable", broken: "All unsuccessful" })) value(a, label, r[k]);
    numbers(a, r, { checked: "URLs with results", total: "URLs", moved: "Moved", archived: "Archived" });
    const statuses = new Map<number, number>();
    for (const item of list(r.results)) if (numeric(item.status)) statuses.set(item.status, 1 + (statuses.get(item.status) ?? 0));
    for (const [status, n] of statuses) add(status ? "HTTP " + status : "No response", [metric("URLs", n)]);
  } else if (id === "diff-tools") {
    value(a, "Distinct mismatches", r.mismatches);
    pair(a, "Vectors with a mismatch", r.vectorsWithMismatch, r.vectors);
    if (Array.isArray(r.tools)) a.push(metric("Tools", r.tools.length));
    else numbers(a, r, { tools: "Tools" });
    if (Array.isArray(r.unadapted)) value(a, "Unadapted tools", r.unadapted.length);
    for (const t of list(r.tools)) {
      const metrics: Metric[] = [];
      pair(metrics, "Vectors with a mismatch", t.vectorsWithMismatch, t.vectors);
      const n = Array.isArray(t.mismatches) ? t.mismatches.length : number(t.mismatches);
      value(metrics, "Distinct mismatches", n);
      add(t.toolId, metrics, undefined, undefined, n === undefined ? undefined : !n);
    }
  } else if (id === "ingestion-audit") {
    const paper = (item: Row, metrics: Metric[]) => {
      percent100(metrics, "Paper score", item.score);
      percent100(metrics, "Extraction", item.extraction);
      percent100(metrics, "Wiring", item.wiring);
      percent100(metrics, "Baseline", item.baseScore);
      numbers(metrics, item, { delta: "Change in points", resultsCount: "Results", citableCount: "Citable",
        boundCount: "Bound", citedInClaimsCount: "Cited", impact: "Impact" });
    };
    if (r.pmid) {
      if (r.extracted === false) a.push(metric("Papers without results", 1));
      paper(r, a);
      for (const item of list(r.items)) {
        const metrics: Metric[] = [];
        if (item.applicable !== false) pct(metrics, "Score", item.score);
        add(item.id, metrics, String(r.pmid), item.applicable === false ? "Does not apply" : item.label, undefined, strings(item.missing));
      }
    } else if (Array.isArray(r.pilot)) {
      const papers = list(r.pilot);
      pair(a, "Papers meeting all checks", papers.filter(p => p.passed).length, papers.length);
      for (const item of papers) {
        const metrics: Metric[] = [];
        if (numeric(item.score)) metrics.push(metric("Paper score", item.score, "percent", undefined, number(item.floor)));
        numbers(metrics, item, { boundCount: "Bound", citedInClaimsCount: "Cited" });
        add(item.pmid, metrics, undefined, item.name, bool(item.passed));
      }
    } else if (Array.isArray(r.coverage)) {
      a.push(metric("Papers", r.coverage.length));
      for (const p of list(r.coverage)) {
        const metrics: Metric[] = [];
        percent100(metrics, "Legacy score", p.legacyScore);
        numbers(metrics, p, { claimsReviewed: "Claims reviewed", changedGrades: "Changed grades" });
        add(p.pmid, metrics, p.status);
      }
    } else if (r.scores) {
      const scores = Object.entries(obj(r.scores)).filter(([, x]) => numeric(x));
      a.push(metric("Papers scored", scores.length));
      for (const [pmid, n] of scores) add(pmid, [metric("Paper score", Number(n), "percent")]);
    } else if (Array.isArray(r.papers) || r.top || r.candidates) {
      const papers = list(r.papers ?? r.top ?? r.candidates);
      percent100(a, "Slice score", r.score);
      a.push(metric("Papers", papers.length));
      for (const item of papers) {
        const metrics: Metric[] = [];
        paper(item, metrics);
        add(item.pmid, metrics, item.queue ?? r.slice, item.name, undefined, strings(item.gaps));
      }
    } else {
      percent100(a, "Corpus score", r.corpusScore);
      percent100(a, "Cited score", r.citedScore);
      numbers(a, r, { papers: "Papers", results: "Results", unextractedTrialPapers: "Trial papers without results" });
      numbers(a, obj(r.debt), { noId: "Without an ID", idNotBound: "No typed binding", boundNotCited: "Bound but uncited", coreUnwired: "Unlinked core results" });
      for (const s of [...list(r.bySlice), ...list(r.itemCoverage)]) {
        const metrics: Metric[] = [];
        percent100(metrics, "Mean score", s.score ?? s.mean);
        numbers(metrics, s, { applicable: "Applicable papers", papers: "Papers" });
        add(s.slice ?? s.id, metrics, s.slice ? "Slice" : "Checklist", s.label);
      }
    }
  } else if (id === "check-results") {
    value(a, "Problems", r.problems, 0);
    numbers(a, r, { checked: "Valid results", files: "Files", warnings: "Advisory warnings" });
    if (Array.isArray(r.issues)) {
      const perFile = new Map<string, Map<string, number>>(), counts = new Map<string, number>();
      const affected = new Set<string>();
      for (const item of list(r.issues)) {
        const name = safe(item.file), reason = safe(item.reason);
        if (!name || !reason) continue;
        const tally = perFile.get(name) ?? new Map<string, number>();
        tally.set(reason, (tally.get(reason) ?? 0) + 1);
        perFile.set(name, tally);
        counts.set(reason, (counts.get(reason) ?? 0) + 1);
        if (numeric(item.index) && item.pmid) affected.add(JSON.stringify([name, item.pmid, item.index]));
      }
      a.push(metric("Rows with findings", affected.size));
      for (const [label, n] of counts) value(a, label, n);
      for (const [file, issues] of perFile) {
        const values = [...issues].map(([key, n]) => count(key, n));
        add(file, [count("Problems", values.reduce((sum, v) => sum + v.value, 0)), ...values], "File", undefined, false);
      }
    }
  } else if (id === "audit-quotes") {
    value(a, "Problems", r.problems, 0);
    numbers(a, obj(r.quotes), { total: "Quotes", claimLines: "Claim lines", defeaterBases: "Defeater bases", toolCardQuotes: "Tool quotes" });
    numbers(a, r, { statements: "Distinct statements", transitions: "Transitions" });
    numbers(a, obj(r.counts), { records: "Regulatory records", heads: "Current records", undated: "Undated records" });
    for (const [key, n] of Object.entries(obj(r.diagnostics))) if (numeric(n)) add(key, [metric("Findings", n)], "Diagnostic");
    if (Array.isArray(r.issues)) for (const [i, text] of r.issues.entries()) add(String(i + 1), [], "Issue", text, false);
  } else if (id === "link-sense-audit") {
    const rows = Object.entries(obj(r.counts));
    let total = 0;
    for (const [rule, row] of rows) {
      const metrics: Metric[] = [];
      numbers(metrics, obj(row), { high: "High", medium: "Medium", low: "Low" });
      const hits = metrics.reduce((sum, m) => sum + m.value, 0);
      total += hits;
      const ceiling = r.floor ? number(obj(r.floor)[rule]) ?? 0 : undefined;
      if (ceiling !== undefined) metrics.unshift(count("Findings", hits, ceiling));
      add(rule, metrics, "Confidence", undefined, ceiling === undefined ? undefined : hits <= ceiling);
    }
    if (r.floor) a.push(count("Rules over the limit", score.cases.filter(c => c.state === "miss").length, 0));
    if (rows.length || numeric(r.total) || Array.isArray(r.findings)) {
      a.push(metric("Flagged links", number(r.total) ?? (Array.isArray(r.findings) ? r.findings.length : total)));
    }
  } else if (id === "audit-contradictions") {
    const categories = Object.entries(obj(r.counts)).filter(([, n]) => numeric(n));
    if (categories.length) a.push(metric("Review candidates", categories.reduce((sum, [, n]) => sum + Number(n), 0)));
    for (const [category, n] of categories) add(category, [metric("Candidates", Number(n))], "Category");
    for (const [kind, n] of Object.entries(obj(r.pairs))) if (numeric(n)) add(kind, [metric("Pairs", n)], "Claim pairs");
  } else if (id === "mobile-audit") {
    const results = list(r.results);
    pair(a, "Checks", results.filter(c => c.ok).length, results.length);
    for (const c of results) add(c.route, [], [c.view, c.label].filter(Boolean).join(" · "), c.expect, bool(c.ok), c.why);
  } else if (id === "phase3-parity-surfaces") {
    const results = list(r.surfaces);
    pair(a, "Identical surfaces", results.filter(s => s.identical).length, results.length);
    const evaluated = results.filter(s => typeof s.controlDiffers === "boolean");
    pair(a, "Control differs", evaluated.filter(s => s.controlDiffers).length, evaluated.length);
    for (const s of results) {
      const metrics: Metric[] = [];
      numbers(metrics, s, { items: "Items" });
      numbers(metrics, obj(s.editionVsNormal), { same: "Identical", keyOrderOnly: "Key order", otherValues: "Changed values", unmatched: "Unmatched" });
      add(s.surface, metrics, s.group, undefined, bool(s.identical), s.controlDiffers === false ? "Control did not differ" : undefined);
    }
  }
}
