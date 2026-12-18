// Shared by the hourly CLI and Convex. Store additive quantities so a replay,
// correction or hour change can undo an observation without scanning its peers.
export const HOUR = 3600000;
export const hourOf = ms => new Date(Math.floor(ms / HOUR) * HOUR).toISOString();
const pacific = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit",
});
export const ptDay = ms => pacific.format(ms);

export function totals() {
  return {jobs: 0, runs: 0, estUsd: 0, failedUsd: 0, used: 0, cores: 0, sized: 0, over: 0,
    wallS: 0, tokens: 0, verified: 0, fullSuiteRuns: 0, records: 0};
}

export function accumulate(t, type, row, sign = 1) {
  t.records += sign;
  if (type === "job") {
    t.jobs += sign;
    t.estUsd += sign * row.estUsd;
    if (row.failed) t.failedUsd += sign * row.estUsd;
    t.used += sign * row.usedCoreS;
    t.cores += sign * row.cpu * row.wallS;
    t.wallS += sign * row.wallS;
    if (row.memoryMb > 0) {
      t.sized += sign;
      if (row.maxRssMb > row.memoryMb) t.over += sign;
    }
  }
  if (type === "run") {
    // Older rollups lack a counter. Leave it unknown even when correcting an old run.
    if (t.runs !== undefined) t.runs += sign;
    if (row.fullSuite) t.fullSuiteRuns += sign;
  }
  if (type === "usage" && row.verifiedKnown) {
    t.tokens += sign * (row.uncached + row.cacheRead + row.output);
    t.verified += sign * row.verifiedResults;
  }
}

const rounded = (n, digits) => Number(n.toFixed(digits));
export function figures(t) {
  return {
    jobs: Number(t.jobs), runs: Number(t.runs ?? 0),
    usdPerJob: t.jobs ? rounded(t.estUsd / t.jobs, 8) : null,
    failedUsdPct: t.estUsd > 0 ? rounded(100 * t.failedUsd / t.estUsd, 4) : null,
    estUsd: rounded(t.estUsd, 8), failedUsd: rounded(t.failedUsd, 8),
    cpuUtilPct: t.cores ? rounded(100 * t.used / t.cores, 1) : null,
    memOverPct: t.sized ? rounded(100 * t.over / t.sized, 1) : null,
    meanWallS: t.jobs ? rounded(t.wallS / t.jobs, 1) : null,
    tokensPerVerified: t.verified ? Math.round(t.tokens / t.verified) : null,
    fullSuiteRuns: Number(t.fullSuiteRuns),
  };
}

export const hourlyMetrics = /** @type {const} */ ([
  ["estUsd", "Estimated Modal $"], ["failedUsd", "Failed jobs $"], ["cpuUtilPct", "CPU used %"],
  ["memOverPct", "Jobs over memory request %"], ["meanWallS", "Mean job wall seconds"],
  ["tokensPerVerified", "Tokens per verified result"], ["fullSuiteRuns", "Full-suite runs"],
  ["usdPerJob", "Modal $ per job"], ["failedUsdPct", "Failed share of Modal $ (%)"],
]);

/** The final slot is the comparison hour. Missing slots must not shift that window. */
export function checkHours(hours, margin = 25) {
  const checks = hourlyMetrics.map(([key, label]) => {
    const recent = hours.at(-1)?.[key] ?? null;
    // Keep genuine zeroes (e.g. successful jobs) and skip only hours without source rows.
    const base = hours.slice(-25, -1)
      .filter(row => row && (key === "fullSuiteRuns" ? row.runs > 0
        : key === "estUsd" || key === "failedUsd" ? row.jobs > 0 : true))
      .map(row => row[key]).filter(v => v != null);
    base.sort((a, b) => a - b);
    const mid = Math.floor(base.length / 2);
    const median24 = base.length ? rounded((base[mid] + base[Math.floor((base.length - 1) / 2)]) / 2, 9) : null;
    const worse = key === "cpuUtilPct" ? -1 : 1;
    const status = hours.length < 25 || base.length < 4 || recent === null || median24 === null ? "insufficient"
      : (recent - median24) * worse > median24 * margin / 100 ? "regressed" : "ok";
    return { key, label, recent, median24, samples: base.length, status };
  });
  // A higher dollar total can reflect volume alone. Require the corresponding rate to regress too.
  for (const [total, rate] of [["estUsd", "usdPerJob"], ["failedUsd", "failedUsdPct"]]) {
    const spend = checks.find(v => v.key === total);
    if (spend.status === "regressed") spend.status = checks.find(v => v.key === rate).status;
  }
  return checks;
}
