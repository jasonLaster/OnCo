import { describe, expect, it } from "vitest";
import { projectRendering, type Replay, type Rendering, type ResultCell } from "./proof-v2-format";

function cell(number: number, resultField: string, unit: string, group = "A"): ResultCell {
  return { number, resultField, unit, group, timePoint: null, resultId: "trial" };
}

function slots(text: string, cells: ResultCell[]): Rendering["slotBindings"] {
  const replay: Replay = {
    toolId: "test", witness: {}, caveats: [], quoteCells: [cells],
    branchPredicates: { inputs: [], cardIds: ["test"], logic: { kind: "table", table: [0], rows: [[0]] } },
    card: { id: "test", tone: "info", title: "", meaning: "", quotes: [{ text, source: { label: "", url: "" } }] },
  };
  return projectRendering(replay, ["test"], { eligibility: "applies", dependsOn: [] }).ordered.slotBindings;
}

describe("semantic roles in proof v2 quote slots", () => {
  it("binds the HR and both confidence limits without treating the confidence level as an arm rate", () => {
    const text = "hazard ratio for disease progression or death, 0.46; 95% confidence interval [CI], 0.37 to 0.57; P<0.001";
    const cells = [cell(0.46, "estimate", "hazard-ratio"), cell(0.37, "confidenceInterval.lower", "hazard-ratio"),
      cell(0.57, "confidenceInterval.upper", "hazard-ratio"), cell(95, "groups.0.percent", "%"), cell(0.001, "hypothesisTest.pValue", "probability")];
    expect(slots(text, cells).map(s => s.resultField)).toEqual([
      "estimate", undefined, "confidenceInterval.lower", "confidenceInterval.upper", "hypothesisTest.pValue",
    ]);
    for (const mismatch of [{ group: "B" }, { timePoint: "1 year" }, { resultId: "other" }, { unit: "odds-ratio" }, { number: 0.58 }]) {
      const rows = slots(text, [cells[0], cells[1], { ...cells[2], ...mismatch }]);
      expect(rows.filter(s => s.resultId).map(s => s.resultField)).toEqual(["estimate"]);
    }
    expect(slots(text, [...cells, { ...cells[0], resultId: "other" }]).filter(s => s.resultId)
      .map(s => s.resultField)).toEqual(["hypothesisTest.pValue"]);
    expect(slots("hazard ratio for death, 95% confidence interval", [cell(95, "estimate", "hazard-ratio")])[0].resultId).toBeUndefined();
  });

  it("binds OPRA five-year DFS limits only to the corresponding arm's rate", () => {
    const text = "The 5-year DFS rates were 71% (95% CI, 64 to 79) and 69% (95% CI, 62 to 77) for INCT-CRT and CRT-CNCT, respectively (P = .68).";
    const cells = [[71, 64, 79], [69, 62, 77]].flatMap(([rate, lower, upper], i) => {
      const arm = i ? "CRT-CNCT" : "INCT-CRT";
      return [cell(rate, `groups.${i}.percent`, "%", arm), cell(lower, `groups.${i}.confidenceInterval.lower`, "%", arm),
        cell(upper, `groups.${i}.confidenceInterval.upper`, "%", arm)];
    }).map(c => ({ ...c, timePoint: "5 years", resultId: "opra-dfs-5y" }));
    const p = { ...cells[0], number: 0.68, resultField: "hypothesisTest.pValue", unit: "probability", group: null };
    const rows = slots(text, [p, ...cells].reverse());
    expect(rows.filter(s => s.resultId)).toEqual([...cells, p].map(({ number, ...binding }, i) => ({
      ...binding, field: "quotes.0.text", offset: [27, 40, 46, 54, 67, 73, 122][i],
      value: i === 6 ? ".68" : String(number) + (i % 3 === 0 ? "%" : ""),
    })));
    expect(rows.filter(s => s.value === "95%").map(s => s.resultId)).toEqual([undefined, undefined]);
    for (const mismatch of [{ group: "CRT-CNCT" }, { timePoint: "3 years" }, { resultId: "other" },
      { unit: "months" }, { resultField: "groups.1.confidenceInterval.upper" }, { number: 78 }]) {
      const changed = cells.map((c, i) => i === 2 ? { ...c, ...mismatch } : c);
      expect(slots(text, changed).filter(s => s.resultId).map(s => s.offset)).toEqual([27, 54, 67, 73]);
    }
    expect(slots(text, [...cells, cells[1]]).filter(s => s.resultId).map(s => s.offset)).toEqual([27, 54, 67, 73]);
    expect(slots(text, [...cells, { ...cells[0], resultId: "other" }]).filter(s => s.resultId).map(s => s.offset))
      .toEqual([54, 67, 73]);
  });

  it("binds each percentage to its own trailing arm across a list with confidence intervals", () => {
    const text = "Rates were 39% (95% CI 24-61) for A, 78% (60-100) for B, 84% (70-100) for C, and 60% (37-97) for D.";
    const cells = [39, 78, 84, 60].map((n, i) => ({
      ...cell(n, `groups.${i}.percent`, "%", "ABCD"[i]), timePoint: "1 years",
    }));
    const rows = slots(text, [...cells].reverse());
    expect(rows.filter(s => s.resultId)).toEqual(cells.map(({ number, ...binding }) => ({
      ...binding, field: "quotes.0.text", value: number + "%", offset: 1 + text.indexOf(number + "%"),
    })));
  });

  it("leaves conflicting or repeated rates unbound instead of inferring arm order", () => {
    const cells = [cell(40, "groups.0.percent", "%"), cell(60, "groups.1.percent", "%", "B")];
    for (const text of ["60% for A, 40% for B", "A: 40% for B", "A: 60%", "40% for A, 40% for B"]) {
      expect(slots(text, cells).filter(s => s.resultId), text).toEqual([]);
    }
  });

  it.each(["39 (41%; 95% CI 30·7-51·1) of 96 patients", "39 of 96 patients"])("binds the two patient counts in %s at their rendered offsets", text => {
    const counts = [cell(39, "groups.0.numerator", "patients"), cell(96, "groups.0.denominator", "patients")];
    const rows = slots(text, counts.map(c => ({ ...c, resultId: "nmibc-pembro" })));
    expect(rows.filter(s => s.resultId)).toMatchObject([
      { field: "quotes.0.text", offset: 1, value: "39", resultId: "nmibc-pembro", resultField: "groups.0.numerator", unit: "patients" },
      { field: "quotes.0.text", offset: 1 + text.indexOf("96"), value: "96", resultId: "nmibc-pembro", resultField: "groups.0.denominator", unit: "patients" },
    ]);
  });

  it("keeps a patient fraction positional when its counts would cross arms, results or units", () => {
    const n = cell(7, "groups.0.numerator", "patients");
    const d = cell(12, "groups.0.denominator", "patients");
    for (const other of [cell(12, "groups.1.denominator", "patients", "B"), { ...d, unit: "lesions" }, { ...d, resultId: "other" }]) {
      expect(slots("7 (58%) of 12 patients", [n, other]).map(s => s.resultId)).toEqual([undefined, undefined, undefined]);
    }
    const both = [n, d, cell(7, "groups.1.numerator", "patients", "B"), cell(12, "groups.1.denominator", "patients", "B")];
    expect(slots("7 of 12 patients", both).map(s => s.resultId)).toEqual([undefined, undefined]);
    expect(slots("B: 7 of 12 patients", both).map(s => s.resultField)).toEqual(["groups.1.numerator", "groups.1.denominator"]);
  });

  it("keeps unsupported patient counts and follow-up positional alongside the other arm's percentage", () => {
    const rows = slots("18 given combination therapy, 18 patients, follow-up of 18 months, 18%", [
      cell(18, "groups.1.percent", "%", "B"), cell(18, "groups.1.median", "months", "B"),
    ]);
    expect(rows.map(s => s.resultField)).toEqual([undefined, undefined, undefined, "groups.1.percent"]);
  });

  it("distinguishes duration units, percentages and denominators even with identical digits", () => {
    const rows = slots("30 days, 30 weeks, 30 years, 30 months, 30%, n=30", [
      cell(30, "groups.1.percent", "%", "B"), cell(30, "groups.0.n", "patients"), cell(30, "groups.0.median", "months"),
    ]);
    expect(rows.map(s => s.resultField)).toEqual([undefined, undefined, undefined, "groups.0.median", "groups.1.percent", "groups.0.n"]);
    expect(rows.at(-1)).toMatchObject({ group: "A", unit: "patients" });
  });

  it.each(["P=.66", "p < 0.66", "p = 0·66"])("reads %s as a probability only", text => {
    const rows = slots(text, [cell(66, "groups.1.percent", "%"), cell(0.66, "groups.0.median", "probability"),
      cell(0.66, "hypothesisTest.pValue", "probability")]);
    expect(rows).toMatchObject([{ resultField: "hypothesisTest.pValue", unit: "probability" }]);
    expect(rows[0].value).toBe(text.split(/[=<] */)[1]);
  });

  it("does not borrow percentage or count cells for ratios or probability digits", () => {
    const rows = slots("HR 2, odds ratio 2, P=.02", [cell(2, "groups.1.percent", "%"), cell(2, "groups.0.n", "patients")]);
    expect(rows.map(s => s.resultId)).toEqual([undefined, undefined, undefined]);
  });

  it("refuses a unique denominator when the printed arm names the other group", () => {
    const cells = [cell(138, "groups.0.n", "patients", "Drug A"), cell(132, "groups.1.n", "patients", "Placebo")];
    expect(slots("Placebo (n=138)", cells)[0].resultId).toBeUndefined();
    expect(slots("40% for Placebo (n=138)", cells)[1].resultId).toBeUndefined();
    expect(slots("Drug A (n=138)", cells)[0].resultField).toBe("groups.0.n");
  });

  it("does not guess between two arms with the same denominator", () => {
    const rows = slots("n=59", [cell(59, "groups.0.n", "patients"), cell(59, "groups.1.n", "patients", "B")]);
    expect(rows[0].resultId).toBeUndefined();
  });
});
