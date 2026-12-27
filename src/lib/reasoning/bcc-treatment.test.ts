import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "bcc-treatment-decision")!;
const eligible = (s: Omit<Situation, "cancer">) =>
  evaluateDecision(g, model, { cancer: "basal-cell-carcinoma", ...s }).filter(o => o.applies).map(o => o.id);

describe("local BCC treatment", () => {
  it("requires assessed risk before offering alternatives and keeps nodular and superficial evidence apart", () => {
    const noExcision = { bccExcision: ["unsuitable-or-declined" as const] };
    expect(eligible({ ...noExcision, bccSubtype: ["superficial"] })).toEqual([]);
    expect(eligible({ ...noExcision, bccRisk: ["high"], bccSubtype: ["superficial"] })).toEqual(["bcc-mohs"]);
    expect(eligible({ ...noExcision, bccRisk: ["low"], bccSubtype: ["nodular"] })).toEqual(["bcc-watch"]);
    expect(eligible({ ...noExcision, bccRisk: ["low"], bccSubtype: ["nodular"], bccPresentation: ["primary"] }))
      .toEqual(["bcc-nodular-imiquimod", "bcc-watch"]);
    expect(eligible({ ...noExcision, bccRisk: ["low"], bccSubtype: ["superficial"] }))
      .toEqual(["bcc-imiquimod", "bcc-fluorouracil", "bcc-pdt", "bcc-watch"]);
    expect(eligible({ bccRisk: ["low"], bccExcision: ["suitable-and-accepted"] })).toEqual(["bcc-excision"]);
  });

  it("follows each update without counting repeat reports as replication", () => {
    expect(g.supersededBy("bcc-sins-rr-3y")).toBe("bcc-sins-rr-5y");
    expect(g.supersededBy("bcc-dutch-1y")).toBe("bcc-dutch-3y");
    expect(g.supersededBy("bcc-dutch-3y")).toBe("bcc-dutch-5y");
    expect(g.supersededBy("bcc-mohs-recurrent-5y")).toBe("bcc-mohs-recurrent-10y");
    expect(g.standing("bcc-mohs-primary").independentCohorts).toBe(1);
    expect(g.shareCohort("bcc-mohs-primary-10y", "bcc-mohs-recurrent-10y")).toBe(false);
    expect(g.impactOfResult("bcc-sins-rr-5y").trials).toContain("sins-trial");
  });
});
