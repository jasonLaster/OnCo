/**
 * Survey every paper result for values and intervals that are not stored on the scale the publication printed.
 *
 *   npx tsx scripts/audit-result-intervals.ts --out findings.csv
 *
 * Structural findings come from src/lib/paper-result-intervals.ts and are what src/lib/paper-result-intervals.test.ts
 * holds at zero. The rest compare a result with its own quoted text and are leads for a reader, not verdicts: a quote
 * can print the same digits twice, and a table row seldom repeats its heading.
 *
 * Finding types
 * - scale-differs, sign-differs, does-not-bracket: the bounds do not contain the estimate (see intervalProblems).
 * - converted-value: a stored figure is absent from the quote, and the quote prints it a hundred times smaller or larger.
 * - interval-converted: the quote prints the two bounds side by side only on the other scale.
 * - estimate-converted: the quote prints the bounds side by side, and just before them the estimate on the other scale only.
 * - percent-printed-as-proportion: a percent is in the quote, but never with a percent sign, and its hundredth is there as a decimal.
 * - percent-holds-proportion: in prose, a percent field holds a figure of 1 or less that the quote never follows with a percent sign.
 * - mixed-scale: one result stores some rates as percentages and others as proportions.
 * - one-sided-as-two-sided: the quote speaks of a one-sided interval or an infinite bound and the result stores two bounds.
 * - bound-at-limit: a share below 100 (or above 0) whose interval ends exactly at 100 (or 0), as a one-sided interval is printed.
 * - level-mismatch: the stored level is not among the levels the quote prints.
 * - level-nearest-differs: several levels are quoted and the one printed just before the bounds is not the stored one.
 * - level-not-quoted: a level is stored and the quote prints none.
 * - level-omitted: the quote prints one level and the interval stores none.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { paperResults } from "../src/data/paper-results";
import { printedIntervalInconsistencies } from "../src/data/paper-result-printed-inconsistencies";
import type { PaperResult } from "../src/lib/paper-result";
import { intervalProblems, quotedText, storedIntervals, type StoredInterval } from "../src/lib/paper-result-intervals";

type Finding = {
  type: string; pmid: string; index: number; id: string; kind: string; endpoint: string; path: string;
  stored: string; printed: string; detail: string; file: string; section: string; location: string; url: string; text: string;
};

const args = process.argv.slice(2);
const out = args[args.indexOf("--out") + 1];
if (!args.includes("--out") || !out) throw new Error("Usage: audit-result-intervals.ts --out <file.csv>");

// Which file and row each merged result was read from (when local JSON batches exist).
const dataDir = join(process.cwd(), "src/data");
const raw = new Map<string, { file: string; index: number; row: Record<string, unknown>; used?: boolean }[]>();
if (existsSync(dataDir)) {
  for (const file of readdirSync(dataDir).filter(f => /paper-results.*\.json$/.test(f)).sort()) {
    const batch = JSON.parse(readFileSync(join(dataDir, file), "utf8")) as Record<string, Record<string, unknown>[]>;
    for (const [pmid, rows] of Object.entries(batch)) {
      if (!Array.isArray(rows)) continue;
      rows.forEach((row, index) => (raw.get(pmid) ?? raw.set(pmid, []).get(pmid)!).push({ file, index, row }));
    }
  }
}
const SKIPPED = new Set(["source", "context", "contextHeader", "sourceConflict"]);
function leaves(value: unknown, path = "", found: { path: string; key: string; n: number }[] = []) {
  if (typeof value === "number") found.push({ path, key: path.replace(/\[\d+\]$/, "").split(".").pop()!, n: value });
  else if (Array.isArray(value)) value.forEach((v, i) => leaves(v, `${path}[${i}]`, found));
  else if (value && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) if (!SKIPPED.has(key)) leaves(v, path ? `${path}.${key}` : key, found);
  }
  return found;
}
const fingerprint = (row: unknown) => JSON.stringify(leaves(row).map(l => [l.path, l.n]));
function origin(pmid: string, result: PaperResult): string {
  const candidates = (raw.get(pmid) ?? []).filter(c => !c.used && c.row.kind === result.kind
    && (c.row.source as { text?: string } | undefined)?.text === result.source.text);
  const print = fingerprint(result);
  const match = candidates.find(c => fingerprint(c.row) === print) ?? candidates[0];
  if (!match) return "";
  match.used = true;
  return `${match.file}#${match.index}`;
}

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const escape = (n: number) => String(n).replace(".", "\\.");
/** The forms a stored number can take in print: 0.3 is also 0.30 and .30 (numericText restores the leading zero). */
const numberPattern = (n: number) => `${n < 0 ? "-\\s?" : ""}${escape(Math.abs(n))}${Number.isInteger(n) ? "(?:\\.0+)?" : "0*"}`;
const scaled = (n: number, factor: number) => Number((n * factor).toPrecision(12));

/** Whether the quote prints the two bounds side by side: "0.38 to 0.54", "38%-54%", "(1.2, 3.4)", "1.2 | 3.4". */
function pairAt(text: string, lower: number, upper: number): number {
  const pair = new RegExp(`(?<![\\d.])${numberPattern(lower)}\\s?%?\\s*(?:to|and|-|,|;|\\|)\\s*${numberPattern(upper)}(?![\\d.]*\\d)`, "i");
  return text.search(pair);
}

// "97.4% CI 95% 92.2-97.8" prints the estimate, then the level, then the bounds: the level is the figure a number follows.
const LEVEL = /(\d{2}(?:\.\d+)?)\s?(?:%|per ?cent)\s*(?!CI\s?\d{2}(?:\.\d+)?\s?%\s*[:,]?\s*[([]?\d)(?:(?:two|one|2|1)[- ]sided |exact |binomial |Wilson |Clopper[- ]Pearson |bootstrap(?:ped)? |repeated |Bayesian |posterior |highest[- ]density |equal[- ]tailed |adjusted |unadjusted |profile[- ]likelihood |Wald )*(?:CIs?\b|C\.I\.|ICs?\b|CLs?\b|CrIs?\b|BCI\b|UI\b|HDI\b|HPD\b|confidence|credib|uncertainty interval|posterior interval|probability interval)|\b(?:CI|IC|CrI)\s?(\d{2}(?:\.\d+)?)\s?%(?=\s*[:,]?\s*[([]?\d)(?!\s*[:,]?\s*[([]?\d+(?:\.\d+)?\s?%)|\bCI(9\d(?:\.\d+)?)\b/gi;
const ONE_SIDED = /\b(?:one|1)[- ]sided\b[^.;|]{0,40}?(?:\bCIs?\b|confidence|\bCL\b|bound|limit|interval)|(?:\bCIs?\b|confidence (?:interval|limit|bound))[^.;|]{0,25}\b(?:one|1)[- ]sided\b|∞|\binfinity\b|\b(?:upper|lower) (?:limit|bound|boundary) of (?:the )?(?:\d+(?:\.\d+)?\s?% )?(?:(?:one|1)[- ]sided|CI|confidence)/i;

const clean = (s: string) => s.replace(/\\mathrm\s*\{([^}]*)\}/g, "$1").replace(/\\%/g, "%").replace(/\$/g, "").replace(/\s+/g, " ");

const findings: Finding[] = [];
const counts: Record<string, number> = {};
let total = 0, withIntervals = 0, intervals = 0;

for (const [pmid, results] of Object.entries(paperResults)) {
  results.forEach((result, index) => {
    total++;
    const file = origin(pmid, result);
    const text = quotedText(result);
    const display = clean(result.source.text + ("context" in result && result.context ? " || " + result.context.text : "")
      + (result.contextHeader ? " || " + result.contextHeader.text : ""));
    const levelText = clean(text);
    const add = (type: string, path: string, stored: string, printed: string, detail: string) => {
      counts[type] = (counts[type] ?? 0) + 1;
      findings.push({
        type, pmid, index, id: "id" in result && result.id ? result.id : "", kind: result.kind,
        endpoint: "endpoint" in result ? result.endpoint : "", path, stored, printed, detail, file,
        section: result.source.section, location: result.source.location ?? "", url: result.source.url ?? "", text: display.slice(0, 900),
      });
    };

    const printed: number[] = [];
    for (const match of text.matchAll(/\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g)) {
      printed.push(Number(match[0]));
      if (text[match.index - 1] === "-") printed.push(-Number(match[0]));
    }
    const has = (n: number) => printed.some(p => near(p, n));

    const cis = storedIntervals(result);
    if (cis.length) withIntervals++;
    intervals += cis.length;
    const raw = result.source.text + ("context" in result && result.context ? ` ${result.context.text}` : "");
    for (const problem of intervalProblems(result)) {
      // The publication prints some intervals that leave out their own estimate; those are listed and say so here.
      const listed = problem.problem !== "scale-differs" && printedIntervalInconsistencies.some(e =>
        e.pmid === pmid && e.path === problem.path && raw.includes(e.printed));
      add(problem.problem, problem.path, "", "", problem.detail + (listed ? "; printed so by the publication (listed in paper-result-printed-inconsistencies.ts)" : ""));
    }

    // A stored figure the quote prints only on the other scale.
    for (const { path, key, n } of leaves(result)) {
      // A significance level is a probability by definition, whichever way the design section prints it.
      if (key === "levelPercent" || key === "prespecifiedAlpha" || n === 0 || has(n)) continue;
      if (Math.abs(n) > 1 && Math.abs(n) <= 100 && has(scaled(n, 0.01))) add("converted-value", path, String(n), String(scaled(n, 0.01)), "stored a hundred times the printed figure");
      else if (Math.abs(n) <= 1 && has(scaled(n, 100))) add("converted-value", path, String(n), String(scaled(n, 100)), "stored a hundredth of the printed figure");
    }

    const mentionsOneSided = ONE_SIDED.exec(levelText);
    // "CI 2.5% | CI 97.5%" heads the two ends of a 95% interval; it names no level of its own.
    const quantileHeads = /\b2\.5\s?%/.test(levelText) && /\b97\.5\s?%/.test(levelText);
    const levels = [...levelText.matchAll(LEVEL)].map(m => ({ level: Number(m[1] ?? m[2] ?? m[3]), at: m.index }))
      .filter(l => l.level >= 50 && l.level < 100 && !(quantileHeads && l.level === 97.5));
    const levelSet = [...new Set(levels.map(l => l.level))];

    for (const ci of cis) {
      const bounds = ci.bound ? `${ci.bound.direction} ${ci.bound.value}` : `${ci.lower ?? "-"} to ${ci.upper ?? "-"}`;
      if (ci.lower !== undefined && ci.upper !== undefined) {
        const asStored = pairAt(text, ci.lower, ci.upper);
        if (asStored < 0) {
          for (const [factor, scale] of [[0.01, "proportions"], [100, "percentages"]] as const) {
            if (pairAt(text, scaled(ci.lower, factor), scaled(ci.upper, factor)) >= 0) {
              add("interval-converted", ci.path, bounds, `${scaled(ci.lower, factor)} to ${scaled(ci.upper, factor)}`, `the quote prints these bounds as ${scale}`);
            }
          }
        }
        // The estimate printed just before the bounds, on the other scale only.
        const at = asStored >= 0 ? asStored : pairAt(text, scaled(ci.lower, 0.01), scaled(ci.upper, 0.01));
        if (at >= 0 && ci.estimate !== undefined && !ci.fromCounts && ci.estimateScale !== "number") {
          const before = text.slice(Math.max(0, at - 45), at).replace(/^\S*/, "");
          const shows = (n: number) => new RegExp(`(?<![\\d.])${numberPattern(n)}(?![\\d.]*\\d)`).test(before);
          const other = scaled(ci.estimate, ci.estimateScale === "percent" ? 0.01 : 100);
          if (!shows(ci.estimate) && shows(other)) {
            add("estimate-converted", ci.estimatePath ?? ci.path, String(ci.estimate), String(other), `printed beside the bounds ${bounds} as ${other}`);
          }
        }
        if (ci.estimate !== undefined && ci.estimateScale === "percent" && !ci.printedScale && ci.type !== "one-sided" &&
            ((ci.upper === 100 && ci.estimate < 100 - 1e-9) || (ci.lower === 0 && ci.estimate > 1e-9 && ci.upper > 1))) {
          const exact = ci.fromCounts || /\b(?:exact|Clopper|binomial)\b/i.test(levelText);
          add("bound-at-limit", ci.path, bounds, "", `estimate ${Number(ci.estimate.toFixed(2))}${exact ? "" : "; the quote names no exact method"}`);
        }
        if (levels.length > 1 && asStored >= 0 && ci.levelPercent !== undefined) {
          const before = levels.filter(l => l.at < asStored && asStored - l.at <= 80).at(-1);
          if (before && before.level !== ci.levelPercent && levelSet.includes(ci.levelPercent)) {
            add("level-nearest-differs", ci.path, String(ci.levelPercent), String(before.level), `bounds ${bounds}: the level printed just before them differs`);
          }
        }
      }
      if (ci.type !== "one-sided" && mentionsOneSided && !ci.path.endsWith("spread")) {
        add("one-sided-as-two-sided", ci.path, bounds, mentionsOneSided[0], "the quote speaks of a one-sided interval or an infinite bound");
      }
      if (ci.path.endsWith("spread")) continue;
      if (ci.levelPercent !== undefined && levelSet.length && !levelSet.includes(ci.levelPercent)) {
        add("level-mismatch", ci.path, String(ci.levelPercent), levelSet.join(" "), `bounds ${bounds}`);
      } else if (ci.levelPercent !== undefined && !levelSet.length) {
        add("level-not-quoted", ci.path, String(ci.levelPercent), "", `bounds ${bounds}`);
      } else if (ci.levelPercent === undefined && levelSet.length === 1) {
        add("level-omitted", ci.path, "", String(levelSet[0]), `bounds ${bounds}`);
      }
    }

    // A percent field holding a proportion: 1 or less, in prose, and never followed by a percent sign.
    const estimates = new Map<string, StoredInterval["estimateScale"]>();
    for (const { path, key, n } of leaves(result)) {
      const scale = ["percent", "estimatedPercent", "aurocPercent"].includes(key) ? "percent"
        : ["proportion", "auroc", "auprc"].includes(key) ? "proportion" : undefined;
      if (!scale) continue;
      estimates.set(path, scale);
      const signed = new RegExp(`(?<![\\d.])${numberPattern(n)}\\s?(?:%|percent|per cent)`, "i");
      // Prose only: a table cell under a "%" heading carries no sign of its own.
      const prose = !/table|figure|supplement/i.test(result.source.location ?? "") && !text.includes("|") && !text.includes("⏎")
        && (result.source.text.match(/\d/g)?.length ?? 0) < result.source.text.length * 0.25 && /[a-z]{4,} [a-z]{2,} [a-z]{2,}/i.test(result.source.text);
      if (scale === "percent" && n > 0 && n <= 1 && prose && has(n) && !signed.test(text) && !/%|percent/i.test(result.source.text)) {
        add("percent-holds-proportion", path, String(n), "", "no percent sign in the quote");
      }
      if (scale === "percent" && n > 1 && prose && has(n) && !signed.test(text) && String(scaled(n, 0.01)).includes(".") &&
          new RegExp(`(?<![\\d.])${numberPattern(scaled(n, 0.01))}(?![\\d.]*\\d)`).test(text)) {
        add("percent-printed-as-proportion", path, String(n), String(scaled(n, 0.01)), "the quote prints this share as a decimal and never as this percentage with a percent sign");
      }
    }
    const scales = new Set(estimates.values());
    if (scales.size > 1) {
      add("mixed-scale", "", [...estimates].map(([p, s]) => `${p}=${s}`).join(" ").slice(0, 300), "", "percent and proportion fields in one result");
    }
  });
}

const columns: (keyof Finding)[] = ["type", "pmid", "index", "id", "kind", "endpoint", "path", "stored", "printed", "detail", "file", "section", "location", "url", "text"];
const cell = (v: unknown) => /[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v);
writeFileSync(out, [columns.join(","), ...findings.map(f => columns.map(c => cell(f[c])).join(","))].join("\n") + "\n");

console.log(`results ${total}; with an interval ${withIntervals}; intervals ${intervals}; papers ${Object.keys(paperResults).length}`);
const unmatched = [...raw.values()].flat().filter(c => !c.used).length;
console.log(`rows in the results files that the merged corpus does not carry unchanged: ${unmatched}`);
for (const [type, n] of Object.entries(counts).sort((a, b) => b[1] - a[1])) console.log(`${type.padEnd(26)} ${n}`);
console.log(`findings ${findings.length} -> ${out}`);
