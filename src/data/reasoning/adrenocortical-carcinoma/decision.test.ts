import { expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { compareOptionsForBoard } from "@/lib/reasoning/tumor-board";
import type { Situation } from "@/lib/reasoning/situation";

it("routes Rx to review and keeps the ADIUVO estimate with its clear-margin, low Ki-67 population", () => {
  const g = argumentGraph();
  const m = decisionModels.find(m => m.id === "adrenocortical-carcinoma-decision")!;
  const base: Situation = { cancer: "adrenocortical", accSetting: ["resected"], accStage: ["i-ii"], accKi67: ["10-or-less"] };
  const rx = compareOptionsForBoard(g, m, { ...base, accResectionMargin: ["rx"] });
  expect(rx.strata.flat()).toEqual(["acc-margin-review"]);
  const eligible = compareOptionsForBoard(g, m, { ...base, accStage: ["iii"], accResectionMargin: ["r0"] });
  expect(eligible.strata.flat()).toContain("acc-surveillance-low-risk");
  const trial = g.claims.get("acc-adiuvo-os-5y")!;
  const series = g.claims.get("acc-berruti-rfs-italy")!;
  expect(series.comparator).toEqual(g.claims.get("acc-berruti-os-italy")!.comparator);
  expect(series.comparator).not.toEqual(trial.comparator);
  for (const patient of [{ ...base, accResectionMargin: ["r1"] }, { ...base, accResectionMargin: ["r0"], accKi67: ["over-10"] }] as Situation[]) {
    const board = compareOptionsForBoard(g, m, patient);
    expect(board.strata.flat()).toContain("acc-mitotane-high-risk");
    const active = m.options.filter(o => board.strata.flat().includes(o.id));
    expect(active.flatMap(o => [...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim))).not.toContain("acc-adiuvo-os-5y");
  }
});

it("keeps negative trials visible below the previously treated options with supporting evidence", () => {
  const m = decisionModels.find(m => m.id === "adrenocortical-carcinoma-decision")!;
  const board = compareOptionsForBoard(argumentGraph(), m, { cancer: "adrenocortical", accSetting: ["previously-treated"] });
  expect(board.strata[0]).toContain("acc-cabozantinib");
  for (const [id, claim] of [["acc-linsitinib", "acc-galacctic-os-hr"], ["acc-nivolumab", "acc-nivo-mpfs"]]) {
    const option = board.options.find(o => o.id === id)!;
    expect(option).toMatchObject({ applies: true, for: [], against: [{ claim }], dominatedBy: [] });
    expect(board.strata[0]).not.toContain(id);
    expect(board.strata.slice(1).flat()).toContain(id);
    expect(board.comparable.some(edge => edge.loser === id)).toBe(false);
  }
});
