import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { OpsView, periods, type Data } from "./Ops";

const point = { start: "2026-12-18T07:00:00.000Z", estUsd: 1, usdPerJob: 0.01, failedUsdPct: 0, failedUsd: 0, cpuUtilPct: 75,
  memOverPct: 10, meanWallS: 12, tokensPerVerified: null, fullSuiteRuns: 0 };
const data: Data = {
  generatedAt: "2026-12-18T08:12:00Z", budget: {modalDailyUsd: 10},
  check: [
    {key: "estUsd", median24: 1, samples: 1, status: "insufficient"},
    {key: "usdPerJob", median24: 0.01, samples: 4, status: "regressed"},
  ],
  hours: [point, {...point, start: "2026-12-18T08:00:00.000Z", estUsd: 9}],
  days: [{...point, start: "2026-12-18", estUsd: 9}],
  feedback: {open: 1, items: [{id: "a", area: "gate", severity: "low", title: "Check job timing"}]},
};

describe("Ops", () => {
  it("shows job freshness in PT and keeps readings beyond the 30-minute threshold", () => {
    const render = (generatedAt: string) => renderToStaticMarkup(<OpsView data={{
      ...data, generatedAt, latestJobAt: "2026-12-18T20:16:00Z",
    }}/>);
    const fresh = render("2026-12-18T20:46:00Z");
    expect(fresh).toContain("Data as of 12:16 PM PT");
    expect(fresh).not.toContain("Stale");
    const stale = render("2026-12-18T20:46:01Z");
    expect(stale).toContain("Stale");
    expect(stale).toContain("$9.00");
    expect(renderToStaticMarkup(<OpsView data={data}/>)).toContain("Latest job time unavailable");
  });
  it("shows a partial hour separately from the preceding 24 with midnight Pacific boundaries", () => {
    const { hours, days } = periods(data);
    expect(hours).toHaveLength(25);
    expect(hours.at(-2)?.label).toBe("Thu 17 Dec 11:00 PM PT");
    expect(hours.at(-1)?.label).toBe("Fri 18 Dec 12:00 AM PT");
    expect(days).toHaveLength(14);
    expect(days.at(-1)?.point?.estUsd).toBe(9);
  });
  it("renders both series, the configured budget and public feedback without raw timestamps", () => {
    const html = renderToStaticMarkup(<OpsView data={data}/>);
    expect(html).toContain("Check job timing");
    expect(html).toContain("$9.00");
    expect(html).toContain("$10.00");
    expect(html).toContain("No readings");
    expect(html).not.toMatch(/NaN|T08:|UTC/);
    expect(html.match(/<svg/g)).toHaveLength(16);
    expect(html).toContain("Median, active hours in prior 24");
    expect(html).toContain("Failed share of Modal spend");
    expect(html).toContain("Modal $ per job");
    expect(html).toContain("regressed");
    expect(html).toContain("4 active hours");
    expect(html).toContain("prior 24</span>—<div class=\"meta\">1 active hour</div>");
  });
});
