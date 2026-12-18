import type { Fields, Json } from "./api";

export const count = (n: number) => n.toLocaleString("en-US");
export const label = (s: string) =>
  s
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_]/g, " ")
    .replace(/^./, c => c.toUpperCase());
export const text = (v: Json | undefined) =>
  typeof v === "string" || typeof v === "number" ? String(v) : "";
export const object = (v: Json | undefined): Fields =>
  v && typeof v === "object" && !Array.isArray(v) ? v : {};
const rows = (v: Json | undefined) => (Array.isArray(v) ? v.map(object) : []);
const join = (parts: (string | undefined)[], sep = " ") => parts.filter(Boolean).join(sep);
export const plural = (n: number | string, one: string, many = one + "s") =>
  n + " " + (Number(n) === 1 ? one : many);

/**
 * Formats a stored number the way the source printed it. Structured numbers lose trailing zeros (0.50 is stored as
 * 0.5), so when the verbatim source quote prints the same value with more decimals, that printed form is kept.
 */
type Num = (v: Json | undefined) => string;
export function printedNumber(source: string): Num {
  const printed = new Map<number, string>();
  for (const token of source.replace(/[−–—]/g, "-").match(/\d+\.\d+/g) ?? []) {
    const value = Number(token);
    const known = printed.get(value);
    if (!known || token.length > known.length) printed.set(value, token);
  }
  return v => {
    if (typeof v === "string") return v.replaceAll("-", " ");
    if (typeof v !== "number") return text(v);
    const plain = String(Math.abs(v));
    const token = printed.get(Math.abs(v));
    return (v < 0 ? "-" : "") + (token && token.length > plain.length ? token : plain);
  };
}

/** A percentage computed from printed counts, to one decimal place. */
export function percentOf(numerator: number, denominator: number): string {
  if (!(denominator > 0)) return "";
  const value = (numerator / denominator) * 100;
  if (value > 0 && value < 0.1) return "<0.1%";
  const fixed = value.toFixed(1);
  return (fixed.endsWith(".0") ? fixed.slice(0, -2) : fixed) + "%";
}

const range = (o: Fields, num: Num) => {
  const lo = num(o.lower);
  const hi = num(o.upper);
  const sep = lo.startsWith("-") || hi.startsWith("-") ? " to " : "–";
  return join([lo, hi], sep);
};
const level = (o: Fields) => (o.levelPercent != null ? o.levelPercent + "%" : "");
// Bounds printed on another scale from their estimate ("45.9%, 95% CI 0.38 to 0.54") are shown as printed and say so.
const onScale = (o: Fields) => (o.scale === "percent" || o.scale === "proportion" ? ` on the ${o.scale} scale` : "");
function interval(o: Fields, num: Num) {
  const ci = object(o.confidenceInterval),
    cr = object(o.credibleInterval),
    bound = object(o.confidenceBound);
  return join(
    [
      ci.lower != null ? join([level(ci), "CI" + onScale(ci), range(ci, num)]) : "",
      cr.lower != null ? join([level(cr), "credible interval" + onScale(cr), range(cr, num)]) : "",
      bound.value != null
        ? join([level(bound), text(bound.direction), "confidence bound", num(bound.value)])
        : "",
    ],
    " · ",
  );
}
const operators: Record<string, string> = {
  equal: "=",
  "less-than": "<",
  "less-than-or-equal": "≤",
  "greater-than": ">",
  "greater-than-or-equal": "≥",
};
const ratios: Record<string, string> = {
  "hazard-ratio": "HR",
  "odds-ratio": "OR",
  "risk-ratio": "RR",
  "rate-ratio": "Rate ratio",
};

/** Counts with the printed percentage, or one computed from the counts when none was printed: 58/297 (19.5%). */
function counts(numerator: Json | undefined, denominator: Json | undefined, percent: string) {
  if (numerator != null && denominator != null) {
    const shown =
      percent ||
      (typeof numerator === "number" && typeof denominator === "number" ? percentOf(numerator, denominator) : "");
    return numerator + "/" + denominator + (shown ? " (" + shown + ")" : "");
  }
  if (numerator != null) return percent ? percent + " (n = " + numerator + ")" : "n = " + numerator;
  if (denominator != null) return percent ? percent + " of " + denominator : "n = " + denominator;
  return percent;
}

function groupEstimate(g: Fields, r: Fields, num: Num) {
  const parts: string[] = [];
  const percent =
    g.percent != null
      ? typeof g.percent === "number"
        ? num(g.percent) + "%"
        : num(g.percent)
      : g.percentRange
        ? range(object(g.percentRange), num) + "%"
        : "";
  const tally = counts(g.numerator, g.denominator, percent);
  if (tally) parts.push(tally);
  if (g.estimatedPercent != null) parts.push("estimated " + num(g.estimatedPercent) + "%");
  if (g.proportion != null) parts.push(num(g.proportion));
  if (g.median != null)
    parts.push(join(["median", num(g.median), typeof g.median === "number" ? text(r.unit) : ""]));
  if (g.mean != null) {
    const unit = text(r.meanUnit) || text(object(r.restriction).unit) || text(r.unit);
    parts.push(join(["mean", num(g.mean), unit]));
  }
  if (g.rate != null)
    parts.push(
      join([num(g.rate), r.perPersonYears ? "per " + r.perPersonYears + " person-years" : text(r.unit)]),
    );
  if (g.events != null) parts.push(plural(text(g.events), "event"));
  if (g.n != null) parts.push("n = " + g.n);
  if (!parts.length) return "";
  return join([text(g.group), parts.join(", "), interval(g, num)]);
}
function adverseEvents(r: Fields, num: Num) {
  const denominators = new Map(rows(r.groups).map(g => [g.group, g.denominator]));
  return rows(r.events)
    .map(event => {
      const { minimum, maximum } = object(event.adverseEventGrade);
      const grade =
        minimum == null
          ? ""
          : "grade " +
            (maximum == null ? "≥" + minimum : minimum === maximum ? minimum : minimum + "–" + maximum);
      const cells = rows(event.counts).map(c => {
        const denominator = denominators.get(c.group),
          rate = object(c.exposureRate);
        const percent = c.percent != null ? num(c.percent) + "%" : "";
        return join([
          text(c.group),
          c.n == null ? percent : counts(c.n, denominator ?? undefined, percent),
          rate.value != null ? num(rate.value) + " per " + rate.perPatientYears + " patient-years" : "",
        ]);
      });
      return join([text(event.term), grade, cells.join(" · ")]);
    })
    .join("\n");
}

const testTypes: Record<string, string> = { "non-inferiority": "non-inferiority", equivalence: "equivalence" };
/**
 * A p-value beside a non-inferiority result answers a different question from the same number beside a superiority
 * result, so the test type and its margin are always printed with it.
 */
function hypothesisTest(test: Fields, num: Num) {
  const p =
    test.pValue != null
      ? join([text(test.sidedness), "p", operators[text(test.relation)] ?? "=", num(test.pValue)])
      : "";
  const type = testTypes[text(test.testType)];
  if (!type) return p;
  const margin =
    test.margin != null
      ? join([
          type,
          "margin",
          num(test.margin),
          test.marginScale === "percentage-points" ? "percentage points" : "",
        ])
      : type + " test";
  return join([margin, p], ", ");
}

function difference(r: Fields, num: Num) {
  if (r.difference == null) return "";
  if (typeof r.difference === "object" && !Array.isArray(r.difference)) {
    // A difference between proportions: percentage points with its own interval or bound.
    const d = object(r.difference);
    return join(
      [
        "difference",
        d.percentagePoints != null ? num(d.percentagePoints) + " percentage points" : "",
        interval(d, num),
      ].filter(Boolean),
    );
  }
  return join([
    text(r.adjustment),
    r.kind === "mean-difference"
      ? "mean difference"
      : r.kind === "percentage-point-difference"
        ? "difference"
        : label(text(r.kind) || "difference"),
    num(r.difference),
    text(r.unit),
  ]);
}

const analysisNames: Record<string, string> = {
  primary: "Primary analysis",
  "co-primary": "Co-primary analysis",
  secondary: "Secondary analysis",
  exploratory: "Exploratory analysis",
  "post-hoc": "Post hoc analysis",
  interim: "Interim analysis",
};
const analysisSets: Record<string, string> = {
  "intention-to-treat": "ITT",
  "modified-intention-to-treat": "mITT",
  "per-protocol": "Per protocol",
  "as-treated": "As treated",
  safety: "Safety set",
  evaluable: "Evaluable patients",
};
const analysisMethods: Record<string, string> = {
  "per-protocol": "Per protocol",
  ipcw: "IPCW crossover-adjusted",
  rpsft: "RPSFT crossover-adjusted",
  "two-stage": "Two-stage crossover-adjusted",
};
// Event-free is what a landmark rate means by default, so only the reverse reading is labelled.
const estimands: Record<string, string> = {
  "event-free": "",
  "cumulative-incidence": "Cumulative incidence",
};
const significance: Record<string, string> = {
  significant: "authors state significant (no p-value given)",
  "not-significant": "authors state not significant (no p-value given)",
  trend: "authors state a trend (no p-value given)",
};

function followUp(f: Fields, num: Num) {
  if (f.value == null) return "";
  const spread = object(f.spread);
  const around =
    spread.type === "sd"
      ? "SD " + num(spread.value)
      : spread.lower != null
        ? (spread.type === "iqr" ? "IQR " : spread.type === "range" ? "range " : "CI ") + range(spread, num)
        : "";
  return join([text(f.statistic), "follow-up", num(f.value), text(f.unit), around && "(" + around + ")"]);
}

export type EstimateParts = {
  /** What the estimate is of: endpoint, time point and analysis. Never empty when the record names an endpoint. */
  label: string[];
  /** The numbers. */
  value: string;
  /** How many patients and events stand behind it, and for how long they were followed. */
  details: string[];
};

// Never infer an interval level or test direction from a different field. A percentage is computed only from the
// printed numerator and denominator, and only when no percentage was printed.
// sourceConflict describes another passage and must stay separate from the estimate.
export function estimateParts(r: Fields): EstimateParts {
  const num = printedNumber(text(object(r.source).text));
  const measure = text(r.measure);
  const effect =
    r.estimate != null ? join([text(r.adjustment), ratios[measure] ?? measure, num(r.estimate)]) : "";
  const diff = difference(r, num);
  const instrument = join([text(r.instrument), text(r.scale)], " · ");
  const test = object(r.hypothesisTest);
  const landmark = object(r.landmark);
  const restriction = object(r.restriction);
  const time = object(r.effectTime);
  const window = join(
    ["at", "from", "until"].map(key => {
      const duration = object(time[key]);
      return duration.value != null ? join([key, num(duration.value), text(duration.unit)]) : "";
    }),
  );
  const groups =
    r.kind === "adverse-event-table"
      ? adverseEvents(r, num)
      : join(
          rows(r.groups).map(g => groupEstimate(g, r, num)),
          " · ",
        );
  const named = (Array.isArray(r.groups) ? r.groups : []).filter((g): g is string => typeof g === "string");
  const comparison =
    r.group && r.referenceGroup
      ? text(r.group) + " vs " + text(r.referenceGroup)
      : text(r.group) ||
        text(r.perUnit) ||
        (r.contrast && r.modifier ? text(r.contrast) + " by " + text(r.modifier) : "") ||
        (named.length > 1 ? named.join(" vs ") : "");
  const tested = hypothesisTest(test, num);
  const numbers = join(
    [
      instrument,
      join([effect, diff, window]),
      interval(r, num),
      groups,
      tested,
      test.falseDiscoveryRate != null ? "FDR " + num(test.falseDiscoveryRate) : "",
    ],
    " · ",
  );
  const stated = !tested && r.statedSignificance ? significance[text(r.statedSignificance)] : "";
  const direction =
    (r.kind === "stated-comparison" || r.kind === "comparison-test") && typeof r.direction === "string"
      ? r.direction
      : "";
  const value = numbers || direction || stated ? join([comparison, numbers, direction, stated], " · ") : "";

  const assessment = text(r.assessment);
  const subgroup = text(object(r.subgroup).definition);
  const method = analysisMethods[text(r.analysisMethod)];
  const endpoint = text(r.endpoint);
  // "Recurrence-free survival at 5 years" already names its time point.
  const namesTime = (value: Json | undefined, unit: string) =>
    new RegExp("\\b" + text(value) + "(?:\\s|-)" + unit.replace(/s$/, "") + "s?\\b", "i").test(endpoint);
  const labelParts = [
    endpoint,
    landmark.value != null
      ? namesTime(landmark.value, text(landmark.unit))
        ? ""
        : join([r.timeScale === "attained-age" ? "Age" : "At", num(landmark.value), text(landmark.unit)])
      : r.landmark === "time-not-stated"
        ? "Time point not stated"
        : "",
    restriction.value != null ? join(["Restricted to", num(restriction.value), text(restriction.unit)]) : "",
    assessment.length <= 40 ? assessment : "",
    estimands[text(r.estimand)] ?? text(r.estimand),
    analysisNames[text(r.analysis)] ?? text(r.analysis),
    analysisSets[text(r.analysisSet)] ?? text(r.analysisSet),
    method && method !== analysisSets[text(r.analysisSet)] ? method : "",
    subgroup ? "Subgroup: " + subgroup : "",
  ].filter(Boolean);

  const maturity = object(r.maturity);
  const nAnalysed = r.nAnalysed ?? r.n;
  const events = r.nEvents ?? maturity.eventsObserved;
  const planned = maturity.eventsPlanned != null ? text(maturity.eventsPlanned) + " planned" : "";
  const details = [
    nAnalysed != null ? "n = " + text(nAnalysed) : "",
    events != null
      ? plural(text(events), "event") + (planned ? " (" + planned + ")" : "")
      : planned
        ? planned + " events"
        : "",
    followUp(object(r.followUp), num),
    assessment.length > 40 ? "Assessed " + assessment.replace(/^./, c => c.toLowerCase()) : "",
  ].filter(Boolean);
  return { label: labelParts, value, details };
}

/** One line: what was measured, the numbers, and what stands behind them. */
export function formatPaperResultEstimate(r: Fields): string {
  const { label: what, value, details } = estimateParts(r);
  if (!value) return "";
  return join([...what, value, ...details], " · ");
}
