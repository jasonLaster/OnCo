// Shared by the hourly CLI and Convex. Store additive quantities so a replay,
// correction or hour change can undo an observation without scanning its peers.
export const HOUR = 3600000;
export const hourOf = ms => new Date(Math.floor(ms / HOUR) * HOUR).toISOString();
const pacific = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit",
});
export const ptDay = ms => pacific.format(ms);

export function totals() {
  return {jobs: 0, estUsd: 0, failedUsd: 0, used: 0, cores: 0, sized: 0, over: 0,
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
  if (type === "run" && row.fullSuite) t.fullSuiteRuns += sign;
  if (type === "usage" && row.verifiedKnown) {
    t.tokens += sign * (row.uncached + row.cacheRead + row.output);
    t.verified += sign * row.verifiedResults;
  }
}

const rounded = (n, digits) => Number(n.toFixed(digits));
export function figures(t) {
  return {
    estUsd: rounded(t.estUsd, 8), failedUsd: rounded(t.failedUsd, 8),
    cpuUtilPct: t.cores ? rounded(100 * t.used / t.cores, 1) : null,
    memOverPct: t.sized ? rounded(100 * t.over / t.sized, 1) : null,
    meanWallS: t.jobs ? rounded(t.wallS / t.jobs, 1) : null,
    tokensPerVerified: t.verified ? Math.round(t.tokens / t.verified) : null,
    fullSuiteRuns: Number(t.fullSuiteRuns),
  };
}
