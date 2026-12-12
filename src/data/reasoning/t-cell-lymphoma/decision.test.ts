import { expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { compareOptionsForBoard } from "@/lib/reasoning/tumor-board";
import type { Situation } from "@/lib/reasoning/situation";

it("keeps CHOP available for TFH lymphoma with either CD30 result and distinguishes the trial population", () => {
  const g = argumentGraph();
  const m = decisionModels.find(m => m.id === "t-cell-lymphoma-decision")!;
  const patient: Situation = { cancer: "peripheral-t-cell-lymphoma", tclSetting: ["untreated-ptcl"], tclHistology: ["tfh"],
    tclAge: ["68-80"], performanceStatus: ["0-1"] };
  const { strata } = compareOptionsForBoard(g, m, { ...patient, tclCd30: ["positive"] });
  expect(strata[0]).toContain("tcl-chop");
  const negative = compareOptionsForBoard(g, m, { ...patient, tclCd30: ["negative"] });
  expect(negative.strata.flat()).toContain("tcl-chop-cd30-negative");
  expect(negative.strata.flat()).not.toContain("tcl-bv-chp");
  for (const id of ["tcl-echelon-pfs", "tcl-echelon-os"]) expect(g.claims.get(id)?.statement).toContain("316 of 452 participants (70%)");
  expect(m.options.find(o => o.id === "tcl-romidepsin")?.argumentsAgainst.map(a => a.claim)).toContain("tcl-reg-fda-romidepsin-ptcl-withdrawn");
});
