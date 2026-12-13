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
    expect(slots("Drug A (n=138)", cells)[0].resultField).toBe("groups.0.n");
  });

  it("does not guess between two arms with the same denominator", () => {
    const rows = slots("n=59", [cell(59, "groups.0.n", "patients"), cell(59, "groups.1.n", "patients", "B")]);
    expect(rows[0].resultId).toBeUndefined();
  });
});
