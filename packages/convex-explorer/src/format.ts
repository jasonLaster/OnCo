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
const numberOrLabel = (v: Json | undefined) => (typeof v === "string" ? v.replaceAll("-", " ") : text(v));
const range = (o: Fields) => {
  const lo = numberOrLabel(o.lower);
  const hi = numberOrLabel(o.upper);
  const sep = lo.startsWith("-") || hi.startsWith("-") ? " to " : "–";
  return join([lo, hi], sep);
};
const level = (o: Fields) => (o.levelPercent != null ? o.levelPercent + "%" : "");
function interval(o: Fields) {
  const ci = object(o.confidenceInterval),
    cr = object(o.credibleInterval),
    bound = object(o.confidenceBound);
  return join(
    [
      ci.lower != null ? join([level(ci), "CI", range(ci)]) : "",
      cr.lower != null ? join([level(cr), "credible interval", range(cr)]) : "",
      bound.value != null
        ? join([level(bound), text(bound.direction), "confidence bound", text(bound.value)])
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

function groupEstimate(g: Fields, r: Fields) {
  const parts: string[] = [];
  if (g.numerator != null && g.denominator != null) parts.push(g.numerator + "/" + g.denominator);
  else if (g.numerator != null) parts.push("count " + g.numerator);
  else if (g.denominator != null) parts.push("denominator " + g.denominator);
  if (g.percent != null)
    parts.push(typeof g.percent === "number" ? g.percent + "%" : numberOrLabel(g.percent));
  if (g.percentRange) parts.push(range(object(g.percentRange)) + "%");
  if (g.estimatedPercent != null) parts.push("estimated " + g.estimatedPercent + "%");
  if (g.proportion != null) parts.push(text(g.proportion));
  if (g.median != null)
    parts.push(join(["median", numberOrLabel(g.median), typeof g.median === "number" ? text(r.unit) : ""]));
  if (g.rate != null)
    parts.push(
      join([text(g.rate), r.perPersonYears ? "per " + r.perPersonYears + " person-years" : text(r.unit)]),
    );
  if (g.events != null) parts.push(g.events + " events");
  if (g.n != null) parts.push("n = " + g.n);
  if (!parts.length) return "";
  return join([text(g.group), parts.join(", "), interval(g)]);
}
function adverseEvents(r: Fields) {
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
        return join([
          text(c.group),
          c.n == null ? "" : text(c.n) + (denominator ? "/" + denominator : ""),
          c.percent != null ? c.percent + "%" : "",
          rate.value != null ? rate.value + " per " + rate.perPatientYears + " patient-years" : "",
        ]);
      });
      return join([text(event.term), grade, cells.join(" · ")]);
    })
    .join("\n");
}

// Never infer a percent, interval level, or test direction from a different field.
// sourceConflict describes another passage and must stay separate from the estimate.
export function formatPaperResultEstimate(r: Fields): string {
  const measure = text(r.measure);
  const effect =
    r.estimate != null ? join([text(r.adjustment), ratios[measure] ?? measure, text(r.estimate)]) : "";
  const diff =
    r.difference != null
      ? join([
          text(r.adjustment),
          r.kind === "mean-difference"
            ? "mean difference"
            : r.kind === "percentage-point-difference"
              ? "difference"
              : label(text(r.kind) || "difference"),
          text(r.difference),
          text(r.unit),
        ])
      : "";
  const instrument = join([text(r.instrument), text(r.scale)], " · ");
  const test = object(r.hypothesisTest);
  const landmark = object(r.landmark);
  const time = object(r.effectTime);
  const window = join(
    ["at", "from", "until"].map(key => {
      const duration = object(time[key]);
      return duration.value != null ? join([key, text(duration.value), text(duration.unit)]) : "";
    }),
  );
  const groups =
    r.kind === "adverse-event-table"
      ? adverseEvents(r)
      : join(
          rows(r.groups).map(g => groupEstimate(g, r)),
          " · ",
        );
  return join(
    [
      r.group && r.referenceGroup
        ? text(r.group) + " vs " + text(r.referenceGroup)
        : text(r.group) || text(r.perUnit),
      instrument,
      landmark.value != null
        ? join([r.timeScale === "attained-age" ? "Age" : "At", text(landmark.value), text(landmark.unit)])
        : r.landmark === "time-not-stated"
          ? "Time point not stated"
          : "",
      text(r.estimand),
      join([effect, diff, window]),
      interval(r),
      groups,
      test.pValue != null ? join(["p", operators[text(test.relation)] ?? "=", text(test.pValue)]) : "",
      test.falseDiscoveryRate != null ? "FDR " + test.falseDiscoveryRate : "",
    ],
    " · ",
  );
}
