/** Recover measurements from pre-archive CLI output. Match the scorer's own summary, never
 * a green process, a command mentioned in a chain, a source assertion or an untrusted log line. */
import { parseAudits, parityRows } from "./audit-logs";
import { count, empty, metric, ratio, state, type Case, type Metric, type Score } from "./model";
import { askMetrics, consistencyMetrics, obj, probeMetrics, project, safe } from "./score";

export type Reading = { id: string; score: Score; variant?: string; data?: unknown };

// This is the exact footer printed by build-lineage-api.ts. The break count
// covers all hops. A claim may reach one raw source while another link is broken.
export function lineageFooter(line: string) {
  const m = /^lineage api: (\d+) files, \d+\.\d KB in all, largest (?:decisions|slices)\/[\w.-]+\.json \d+\.\d KB; (\d+)\/(\d+) claims reach a raw source, (\d+) broken hops$/.exec(line);
  if (!m) return;
  const [files, reachingPrimary, total, broken] = m.slice(1).map(Number);
  if (![files, reachingPrimary, total, broken].every(Number.isSafeInteger) || !files || !total || reachingPrimary > total) return;
  return {
    data: { files, reachingPrimary, total, broken },
    score: { metrics: [count("Broken links", broken, 0), ratio("claims", reachingPrimary, total), metric("Files", files)],
      gate: broken === 0, cases: [] },
  };
}
const num = (s: string | undefined) => s === undefined ? undefined : Number(s);
const fields = (s: string) => Object.fromEntries(Array.from(s.matchAll(/^\s*(\w+):\s*(\d+),?\s*$/gm), m => [m[1], +m[2]]));
const frac = (a: Metric[], name: string, m: RegExpMatchArray | null) => {
  if (m && +m[1] <= +m[2]) a.push(ratio(name, +m[1], +m[2]));
};
const block = /^(?:OnCo (?:Eval v\d+\b|Reasoning Eval|clinical vignettes|lineage audit:|extraction gold|observational and global-registry Ask|ingestion efficiency)|Trial freshness ratchet |Real-world questions\s+decision|Multicancer\s+decision|Clinical trial Ask \{|Safety and toxicity Ask \{|Held out Ask \{|Corpus cross-surface consistency \{|Ask OnCo evaluation, |\d+ question families across |Extractive benchmark: recall |extractive recall [\d.]+, rubric )/gm;

function reading(header: string, text: string): Reading | undefined {
  const score = empty(), a = score.metrics;
  let id = "", variant: string | undefined;
  const version = header.match(/^OnCo Eval (v\d+)/)?.[1];
  if (version && +version.slice(1) >= 8) {
    id = version;
    const m = text.match(/^(\d+)\/(\d+) (?:passed|probes \([\d.]+%\)), (\d+) known gaps, (\d+) unexpected failures(?:, (\d+) stale gaps)?(?:, (\d+) ms)?/m);
    if (!m) return;
    const obs = text.match(/^(\d+)\/(\d+) observations hold, (?:(\d+)\/(\d+) controls pass, )?(\d+)\/\d+ probes with every control clean, (\d+) false alarms/m);
    const mutations = text.match(/^Caught (\d+)\/\d+ mutations .*?, (\d+)\/\d+ clean controls, (\d+)\/\d+ false alarms/m);
    a.push(...probeMetrics({ passed: +m[1], total: +m[2], knownGaps: +m[3], unexpectedFailures: +m[4], staleGaps: num(m[5]),
      runtimeMs: num(m[6]), observationsPassed: num(obs?.[1]), observations: num(obs?.[2]), controlObservationsPassed: num(obs?.[3]),
      controlObservations: num(obs?.[4]), controlsPassed: num(obs?.[5] ?? mutations?.[2]), falseAlarms: num(obs?.[6] ?? mutations?.[3]),
      mutationsCaught: num(mutations?.[1]) }));
    let group: string | undefined;
    const marks: Record<string, Case["state"]> = { PASS: "pass", FAIL: "miss", GAP: "gap", STALE: "stale", ALARM: "alarm" };
    for (const line of text.split("\n")) {
      const track = line.match(/^Track ([A-Z])\s+(\d+)\/(\d+)/);
      if (track) {
        group = track[1];
        a.push(ratio("Track " + group, +track[2], +track[3]));
      }
      const p = line.match(/^  (PASS|FAIL|GAP|STALE|ALARM)\s+(v\d+-[\w-]+)\s+(?:\[(.+)\]|(\d+)\/(\d+) observations)/);
      if (!p || !p[2].startsWith(id + "-")) continue;
      score.cases.push({ id: p[2], group, state: marks[p[1]], title: safe(p[3]), metrics: p[4] ? [ratio("Observations", +p[4], +p[5])] : [] });
    }
  } else if (version === "v6" || version === "v7") {
    id = version;
    const m = text.match(/^COMPOSITE ([\d.]+)% \(mean of (?:axes|tracks)\); (\d+)\/(\d+) checks; (\d+) known gaps; (?:\d+ soft; )?(\d+) unexpected failures/m);
    if (!m) return;
    a.push(metric("Composite", +m[1], "percent"), ratio("Checks", +m[2], +m[3]), count("Known gaps", +m[4]), count("Unexpected failures", +m[5]));
    for (const x of text.matchAll(/^([a-z][a-z-]+)\s+(\d+)\/(\d+)\s+(?:\d+\s+)?[\d.]+%\s*$/gm)) a.push(ratio(x[1], +x[2], +x[3]));
    for (const m of text.matchAll(/^  (GAP|SOFT|FAIL|ok)\s+(?:T(\d+) )?\[([\w-]+)\] (.+?): /gm)) {
      score.cases.push({ id: safe(m[4]) ?? String(score.cases.length + 1), group: m[3],
        title: m[2] ? "Trajectory " + m[2] : undefined, state: m[1] === "GAP" ? "gap" : state(m[1] === "ok"), metrics: [] });
    }
  } else if (header.startsWith("OnCo Reasoning Eval")) {
    id = "reasoning";
    const m = text.match(/^\s*COMPOSITE\s+([\d.]+)%\s+\((\d+)\/(\d+) checks passed(?:, (\d+) pattern gaps)?\)/m);
    if (!m) return;
    variant = text.match(/OnCo Reasoning Eval \((v[\d.]+)\)/)?.[1];
    a.push(metric("Composite", +m[1], "percent"), ratio("Checks", +m[2], +m[3]));
    if (m[4]) a.push(count("Pattern gaps", +m[4]));
    for (const t of text.matchAll(/^  ([\w-]+)\s+\[[#.]+\]\s+[\d.]+%\s+\((\d+)\/(\d+)\)/gm)) a.push(ratio(t[1], +t[2], +t[3]));
    for (const c of text.matchAll(/^\s*\[FAIL\] \(([\w-]+)\) ([\w-]+): (.*)$/gm)) {
      score.cases.push({ id: c[2], group: c[1], title: safe(c[3]), state: "miss", metrics: [] });
    }
  } else if (header.startsWith("OnCo clinical vignettes")) {
    id = "vignettes";
    const m = text.match(/^Overall\s+(\d+)\/(\d+)\s+\d+\s+(\d+)\/(\d+)\s+\d+/m);
    if (!m) return;
    a.push(ratio("Cases", +m[1], +m[2]), ratio("Assertions", +m[3], +m[4]));
    frac(a, "Parity", text.match(/full\/Lite agreement (\d+)\/(\d+)/));
    for (const c of text.matchAll(/^([a-z-]+)\s+(\d+)\/(\d+)\s+\d+\s+\d+\/\d+/gm)) a.push(ratio(c[1], +c[2], +c[3]));
    for (const m of text.matchAll(/^\[(PASS|FAIL)\] ([\w-]+) — (.+)$/gm)) {
      score.cases.push({ id: m[2], title: safe(m[3]), state: state(m[1] === "PASS"), metrics: [] });
    }
  } else if (header.includes("question families across")) {
    id = "multicancer-specialty";
    const all = text.match(/^All \| (\d+)\/(\d+) \| [^|\n]+ \| [^|\n]+ \| \d+ \| (\d+) \| (\d+) \| (\d+)/m);
    if (!all) return;
    a.push(ratio("Cases", +all[1], +all[2]), count("Critical misses", +all[5]), count("Unexpected failures", +all[4]));
    frac(a, "Parity", text.match(/Server\/browser alert parity (\d+)\/(\d+)/));
    for (const m of text.matchAll(/^([A-Za-z &-]+) \| (\d+)\/(\d+) \|/gm)) if (m[1] !== "All") a.push(ratio(m[1], +m[2], +m[3]));
  } else if (header.startsWith("Real-world") || header.startsWith("Multicancer")) {
    const multi = header.startsWith("Multicancer");
    id = multi ? "real-world-multicancer" : "real-world";
    const m = multi ? text.match(/^Mean across scored axes ([\d.]+)%\s+\| Negative-control leaks (\d+)/m)
      : text.match(/^Overall\s+.*?\s+([\d.]+)%\s*$/m);
    if (m) a.push(metric("Mean score", +m[1], "percent"));
    frac(a, "Cases", multi ? text.match(/^Overall\s+.*?\s+(\d+)\/(\d+)\s*$/m) : text.match(/^Strict cases (\d+)\/(\d+)/m));
    if (multi && m) a.push(count("Leaks", +m[2]));
    for (const row of text.matchAll(/^([QM]\d+)\s+(.+?)\s{2,}([\d.]+%.*)$/gm)) {
      const percents = row[3].match(/[\d.]+%/g);
      if (!percents?.length) continue;
      const flag = row[3].match(/(PASS|FAIL)$/)?.[1];
      score.cases.push({ id: row[1], title: safe(row[2]), state: flag ? state(flag === "PASS") : "measured",
        metrics: [metric(multi ? "Core" : "Mean", parseFloat(percents[percents.length - 1]), "percent")] });
    }
  } else if (header.startsWith("OnCo lineage")) {
    id = "trace-lineage";
    const broken = text.match(/^(?:Lineage whole: (\d+) broken hops\.|BROKEN: (\d+) hop)/m);
    if (!broken) return;
    a.push(count("Broken links", Number(broken[1] ?? broken[2]), 0));
    for (const m of text.matchAll(/^  (claims|decision options|model inputs|tool cards)\s+(\d+)\/(\d+) reach a raw source/gm)) {
      a.push(ratio(({ "decision options": "options", "model inputs": "inputs", "tool cards": "toolCards" } as Record<string, string>)[m[1]] ?? m[1], +m[2], +m[3]));
    }
  } else if (header.startsWith("Trial freshness")) {
    id = "check-freshness-ratchet";
    const m = text.match(/^Trial freshness ratchet (ok|FAILED): (\d+)\/(\d+) aligned, (\d+) stale, (\d+) mixed/);
    if (!m) return;
    a.push(ratio("Aligned", +m[2], +m[3]), count("Stale", +m[4]), count("Mixed", +m[5]));
    score.gate = m[1] === "ok";
    if (text.includes("Expanded audit (strict)")) variant = "All fields";
  } else if (header.startsWith("OnCo extraction")) {
    id = "extraction-gold";
    const m = text.match(/^  COMPOSITE\s+([\d.]+)\s+\(floor ([\d.]+), silent-swap ceiling (\d+)\)/m);
    if (!m) return;
    a.push(metric("Composite", +m[1] * 100, "percent", undefined, +m[2] * 100));
    frac(a, "Endpoints", text.match(/^  recall\s+[\d.]+%\s+\((\d+)\/(\d+)/m));
    frac(a, "Primary endpoints", text.match(/; primary (\d+)\/(\d+) =/));
    for (const [key, name] of [["accuracy", "Fields"], ["conflicts", "Conflicts"], ["provenance", "Provenance"]]) {
      frac(a, name, text.match(new RegExp("^  " + key + "\\s+[\\d.]+%\\s+\\((\\d+)/(\\d+)", "m")));
    }
    const swaps = text.match(/^  arm swaps\s+(\d+) silent, (\d+) flagged/m);
    if (swaps) {
      a.push(count("Silent arm swaps", +swaps[1], +m[3]), count("Flagged swaps", +swaps[2]));
      score.gate = +m[1] >= +m[2] && +swaps[1] <= +m[3];
    }
  } else if (header.startsWith("OnCo observational")) {
    id = "observational-ask";
    const m = text.match(/(\d+)\/(\d+) passed \(floor (\d+)\); paper retrieved (\d+)\/\d+; every figure stated (\d+)\/\d+; caveats stated (\d+)\/(\d+)/);
    if (!m) return;
    a.push(...askMetrics({ passed: +m[1], probes: +m[2], retrieved: +m[4], figuresStated: +m[5], caveatsStated: +m[6], caveatsRequired: +m[7] }, { passed: +m[3] }));
    score.gate = +m[1] >= +m[3];
    for (const p of text.matchAll(/^  (PASS|FAIL) ([\w-]+)\s+\[([^\]\n]+)\].*\n\s+Q: (.*)$/gm)) {
      score.cases.push({ id: p[2], group: safe(p[3]), title: safe(p[4]), state: state(p[1] === "PASS"), metrics: [] });
    }
  } else if (header.includes("Ask {")) {
    id = header.startsWith("Held") ? "ask-holdout" : header.startsWith("Safety") ? "safety-ask" : "clinical-ask";
    const m = text.match(/Ask \{([\s\S]*?)^\} floors \{([\s\S]*?)^\} below floor \[([^\]]*)\]/m);
    if (!m) return;
    a.push(...askMetrics(fields(m[1]), fields(m[2])));
    score.gate = !m[3].trim();
  } else if (header.startsWith("Corpus")) {
    id = "corpus-consistency";
    const m = text.match(/consistency \{([\s\S]*?)^\}/m);
    if (m) a.push(...consistencyMetrics(fields(m[1])));
  } else if (header.startsWith("OnCo ingestion")) {
    id = "efficiency";
    const m = text.match(/^(\d+) regression\(s\) in (\d+) comparison\(s\)/m);
    if (!m) return;
    a.push(count("Regressions", +m[1], 0), metric("Comparisons", +m[2]));
    if (+m[2]) score.gate = +m[1] === 0;
    variant = text.match(/^Check: wave ([\w-]+)/m)?.[1];
    for (const row of text.matchAll(/^  (REGRESSED|ok)\s+([\w./-]+) (\w+) (-?[\d.]+) vs (?:baseline (-?[\d.]+), limit|threshold) (-?[\d.]+)/gm)) {
      score.cases.push({ id: row[3], group: safe(row[2]), state: state(row[1] === "ok"),
        metrics: [metric("Observed", +row[4]), ...(row[5] ? [metric("Baseline", +row[5])] : []), metric("Limit", +row[6])] });
    }
  } else if (header.startsWith("Extractive benchmark")) {
    id = "ask-retrieval-diag";
    for (const row of text.matchAll(/^(Extractive benchmark|Pipeline (?:benchmark|natural(?:-2)?)): recall ([\d.]+) rubric ([\d.]+)/gm)) {
      const tag = row[1].replace(" benchmark", "").replace("Pipeline ", "");
      a.push(metric(tag + " · Recall", +row[2] * 100, "percent"), metric(tag + " · Rubric", +row[3] * 100, "percent"));
    }
  } else if (header.startsWith("extractive recall")) {
    id = "ask-recall";
    const m = text.match(/^extractive recall ([\d.]+), rubric ([\d.]+), over (\d+) questions/);
    if (m) a.push(metric("Recall", +m[1] * 100, "percent"), metric("Rubric", +m[2] * 100, "percent"), metric("Questions", +m[3]));
  } else if (header.startsWith("Ask OnCo evaluation")) {
    id = "benchmark-ask";
    for (const row of text.matchAll(/^(open benchmark|natural set|second natural set) \(\d+\).*?after: rubric ([\d.]+)%, recall ([\d.]+)%/gm)) {
      const prefix = row[1] === "open benchmark" ? "" : row[1] === "natural set" ? "Natural · " : "Natural 2 · ";
      a.push(metric(prefix + "Rubric", +row[2], "percent"), metric(prefix + "Recall", +row[3], "percent"));
    }
  }
  return id && a.length ? { id, score, variant } : undefined;
}


function structured(text: string, ids: Set<string>): Reading | undefined {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return; }
  const r = obj(raw);
  let id: string | undefined;
  if (ids.has("phase3-parity-surfaces") && Array.isArray(r.surfaces)) {
    const cleaned = parityRows(raw);
    if (!cleaned) return;
    const score = project("phase3-parity-surfaces", cleaned);
    score.gate = cleaned.surfaces.every(s => s.identical);
    return { id: "phase3-parity-surfaces", data: cleaned, score, variant: safe(cleaned.surfaces[0].group) };
  }
  if (ids.has("ingestion-audit") && ((typeof r.corpusScore === "number" && typeof r.papers === "number") ||
    (typeof r.pmid === "string" && (r.extracted === false || Array.isArray(r.items))) || (r.slice && Array.isArray(r.papers)) ||
    (r.scores && !Array.isArray(r.scores) && Object.keys(obj(r.scores)).every(k => /^\d+$/.test(k))))) {
    return { id: "ingestion-audit", data: r, score: project("ingestion-audit", r),
      variant: r.pmid ? "PMID " + safe(r.pmid) : r.scores ? "Paper scores" : safe(r.slice) };
  }
  if (ids.has("diff-tools") && Array.isArray(r.tools) && typeof r.vectors === "number") id = "diff-tools";
  else if (ids.has("audit-contradictions") && Array.isArray(r.findings) && "claim-vs-claim" in obj(r.counts)) id = "audit-contradictions";
  else if (typeof r.spans === "number" && typeof r.matched === "number" && typeof r.papers === "number") {
    id = "verify-fulltext-spans";
    raw = { totals: r };
  } else if (typeof obj(r.totals).spans === "number" && Array.isArray(r.checks)) id = "verify-fulltext-spans";
  else if (Array.isArray(r.probes)) id = String(obj(r.probes[0]).id).match(/^(v\d+)-/)?.[1];
  else if (Array.isArray(r.checks) && typeof r.compositePct === "number") {
    if (r.version === "v6" || r.version === "v7") id = r.version;
    else if (r.summary && r.axes) id = "reasoning";
  } else if (Array.isArray(r.cases) && obj(r.totals).composite !== undefined) id = "extraction-gold";
  else if (obj(r.counts).compared !== undefined) id = "corpus-consistency";
  else if (Array.isArray(r.broken) && r.claims && r.options) id = "trace-lineage";
  else if (r.aligned !== undefined && r.mixed !== undefined) id = "check-freshness-ratchet";
  else if (obj(r.summary).assertions && Array.isArray(r.results)) id = "vignettes";
  else if (r.overall && r.groups && r.parity) id = "multicancer-specialty";
  else if (Array.isArray(r.results) && r.score !== undefined) id = Array.isArray(r.leaks) ? "real-world-multicancer" : "real-world";
  else if (Array.isArray(r.scores) && obj(r.summary).probes) {
    const possible = [...ids].filter(id => ["clinical-ask", "safety-ask", "ask-holdout", "observational-ask"].includes(id));
    if (r.byStratum) id = "ask-holdout";
    else if (possible.length === 1) id = possible[0];
  } else if (obj(r.check).findings && r.bySetting) id = "efficiency";
  if (!id || !ids.has(id)) return;
  const score = project(id, raw);
  if (!score.metrics.length) return;
  return { id, score, data: id === "ask-holdout" ? score : raw, variant: safe(r.version) };
}

export function parseOutput(text: string, ids: Set<string>): Reading[] {
  const clean = text.replace(/\r/g, "").trim();
  const results: Reading[] = [];
  if (clean.startsWith("{") && clean.endsWith("}")) {
    const parsed = structured(clean, ids);
    if (parsed) return [parsed];
  }
  for (const m of clean.matchAll(/^\{[^\n]*\}$|^\{\n[\s\S]*?^\}/gm)) {
    const result = structured(m[0], ids);
    if (result) results.push(result);
  }
  results.push(...parseAudits(clean, ids));
  const starts = [...clean.matchAll(block)];
  for (const [i, m] of starts.entries()) {
    const result = reading(m[0], clean.slice(m.index, starts[i + 1]?.index));
    if (!result || !ids.has(result.id)) continue;
    if (result.id === "clinical-ask" || result.id === "safety-ask") {
      // These two commands print cases *before* the summary. Only accept a complete,
      // adjacent, count-matched block. Never mine a held-out or mixed job for individual IDs.
      const before = clean.slice(0, m.index).trimEnd().split("\n");
      const items: Case[] = [];
      while (before.length) {
        const line = before.pop()!.match(/^(PASS|FAIL) ([\w-]+) .*?  found [\w-]+  missing (.*)$/);
        if (!line) break;
        items.unshift({ id: line[2], state: state(line[1] === "PASS"), metrics: [] });
      }
      const main = result.score.metrics[0];
      if (items.length === main.total && items.filter(c => c.state === "pass").length === main.value) result.score.cases = items;
    }
    results.push(result);
  }
  return results;
}
