import { describe, expect, it } from "vitest";
import type { ClaimCompositionSummary } from "./api";
import {
  assumptionStatus,
  assumptionStatusLabel,
  bridgeSummary,
  bridgesLabel,
  carriesLabel,
  compositionView,
  endpointPhrase,
  estimandLabel,
  failsToLabel,
  humanize,
  percent,
  scenarioKindLabel,
  standingLabel,
  standingTone,
  transferKindLabel,
} from "./claimView";

const keynoteCreateX: ClaimCompositionSummary = {
  inputId: "capecitabine-rcb2-efs-36m-composed",
  label: "KEYNOTE-522 75.7% × CREATE-X 0.58 → 85.1%",
  endpoint: "event-free-survival",
  timeOrigin: "randomization",
  landmarkValue: 36,
  landmarkUnit: "months",
  baselineClaimId: "residual-after-io-prognosis",
  baselineGroup: "KEYNOTE-522 pembrolizumab arm, RCB-II",
  baselinePercent: 75.7,
  centralPercent: 85.1,
  standing: "contested",
  scenarios: [
    { label: "Hazard ratio at its upper limit (0.87)", valuePercent: 78.5, kind: "ci-upper" },
    {
      label: "Capecitabine has no effect after immunotherapy",
      valuePercent: 75.7,
      kind: "assumption-fails",
      assumption: { claim: "capecitabine-effect-carries-over-after-io", assumption: "ratio-holds-after-io" },
    },
    { label: "Central", valuePercent: 85.1, kind: "central" },
    { label: "Hazard ratio at its lower limit (0.39)", valuePercent: 89.7, kind: "ci-lower" },
  ],
};

describe("transferability labels", () => {
  it("names every transfer kind in sentence case and falls back for kinds this client does not know", () => {
    expect(transferKindLabel("effect-homogeneity")).toBe("Effect homogeneity");
    expect(transferKindLabel("baseline-exchangeability")).toBe("Baseline exchangeability");
    expect(transferKindLabel("endpoint-equivalence")).toBe("Endpoint equivalence");
    expect(transferKindLabel("clock-shift")).toBe("Clock shift");
    expect(transferKindLabel("modifier-independence")).toBe("Modifier independence");
    expect(transferKindLabel("mechanism")).toBe("Mechanism");
    expect(transferKindLabel("dose-equivalence")).toBe("Dose equivalence");
  });
  it("says what a scale carries", () => {
    expect(carriesLabel("relative-effect")).toBe("Carries relative effect");
    expect(carriesLabel("absolute-risk")).toBe("Carries absolute risk");
    expect(carriesLabel("hazard-shape")).toBe("Carries hazard shape");
    expect(carriesLabel("null-effect")).toBe("Carries null effect");
    expect(carriesLabel("direction-only")).toBe("Carries direction only");
    expect(carriesLabel("odds-ratio")).toBe("Carries odds ratio");
  });
  it("says what the claim falls back to if the assumption is wrong", () => {
    expect(failsToLabel("no-effect")).toBe("If wrong: no effect");
    expect(failsToLabel("smaller-effect")).toBe("If wrong: smaller effect");
    expect(failsToLabel("source-does-not-apply")).toBe("If wrong: source does not apply");
    expect(failsToLabel("unknown-direction")).toBe("If wrong: direction unknown");
    expect(failsToLabel("larger-harm")).toBe("If wrong: larger harm");
  });
  it("words bridged dimensions, keeping acronyms", () => {
    expect(bridgesLabel(["neoadjuvantImmunotherapy"])).toBe("Bridges: neoadjuvant immunotherapy");
    expect(bridgesLabel(["pathologicResponse", "phase", "timeOrigin"])).toBe(
      "Bridges: pathologic response, phase, time origin",
    );
    expect(bridgesLabel(["germlineBrca", "pdl1Assay"])).toBe("Bridges: germline BRCA, PD-L1 assay");
    expect(bridgesLabel([])).toBe("");
    expect(humanize("neoadjuvantImmunotherapy")).toBe("Neoadjuvant immunotherapy");
    expect(humanize("")).toBe("");
  });
});

describe("assumption status", () => {
  it("takes the weakest assumption's status and counts each", () => {
    expect(bridgeSummary([{ status: "unchallenged" }, { status: "contested" }, { status: "qualified" }])).toEqual({
      status: "contested",
      counts: { contested: 1, qualified: 1, unchallenged: 1 },
      detail: "1 contested · 1 qualified · 1 unchallenged",
      total: 3,
    });
    expect(bridgeSummary([{ status: "qualified" }, { status: "unchallenged" }]).status).toBe("qualified");
    expect(bridgeSummary([{ status: "unchallenged" }]).status).toBe("unchallenged");
  });
  it("never shows a status it does not know as unchallenged", () => {
    expect(assumptionStatus("retracted")).toBe("qualified");
    expect(assumptionStatusLabel("contested")).toBe("Contested");
    expect(bridgeSummary([{ status: "retracted" as "qualified" }]).status).toBe("qualified");
  });
});

describe("composed estimates", () => {
  it("names the estimand from its landmark and endpoint", () => {
    expect(estimandLabel(keynoteCreateX)).toBe("36-month event-free survival");
    expect(estimandLabel({ landmarkValue: 5, landmarkUnit: "years", endpoint: "invasive-disease-free-survival" })).toBe(
      "5-year invasive disease-free survival",
    );
    expect(endpointPhrase("overall-survival")).toBe("overall survival");
  });
  it("orders the central scenario first and spans the interval by value, not by the bound's name", () => {
    const v = compositionView(keynoteCreateX);
    expect(v.scenarios.map(s => s.kind)).toEqual(["central", "assumption-fails", "ci-upper", "ci-lower"]);
    expect(v.ciRange).toEqual([78.5, 89.7]);
    expect(v.estimand).toBe("36-month event-free survival");
    expect(v.timeOrigin).toBe("randomization");
    expect(v.standing).toBe("Contested");
    expect(v.tone).toBe("contested");
  });
  it("gives no range from a single bound and copes with no scenarios", () => {
    const one = compositionView({ ...keynoteCreateX, scenarios: [keynoteCreateX.scenarios[0]!] });
    expect(one.ciRange).toBeNull();
    expect(compositionView({ ...keynoteCreateX, scenarios: [] }).scenarios).toEqual([]);
  });
  it("formats figures and standings", () => {
    expect(percent(85.08)).toBe("85.1%");
    expect(percent(75.7)).toBe("75.7%");
    expect(percent(Number.NaN)).toBe("Not given");
    expect(standingLabel("conditional")).toBe("Conditional");
    expect(standingTone("conditional")).toBe("qualified");
    expect(standingTone("contested")).toBe("contested");
    expect(scenarioKindLabel("assumption-fails")).toBe("If an assumption fails");
    expect(scenarioKindLabel("ci-lower")).toBe("95% CI bound");
  });
});
