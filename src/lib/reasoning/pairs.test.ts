import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import type { DecisionModel } from "./decision";
import { compareOptions, dominates, meetSituations, pairFavours, sharedSituations } from "./reasoner";
import type { Situation } from "./situation";
import { rechallengeWarnings, tumorBoard } from "./tumor-board";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);
const g = argumentGraph();
const model = (id: string): DecisionModel => {
  const m = decisionModels.find(x => x.id === id);
  if (!m) throw new Error(`no model ${id}`);
  return m;
};
const option = (m: DecisionModel, id: string) => m.options.find(o => o.id === id)!;
const pairOf = (pairs: ReturnType<typeof compareOptions>["pairs"], a: string, b: string) =>
  pairs.find(p => [p.a, p.b].includes(a) && [p.a, p.b].includes(b))!;

const CLL = model("cll-treatment-decision");
const OES = model("oesophageal-treatment-decision");
const PVR = "cll-pirtobrutinib-venetoclax-rituximab", VR = "cll-venetoclax-rituximab";
const relapsedNaive = { cancer: "cll", cllLine: ["relapsed-refractory"], cllPriorTargeted: ["targeted-therapy-naive"] } as Situation;

describe("the people two situations share", () => {
  it("is empty across disjoint values, takes the restriction where one side is open, and keeps the narrower cancer", () => {
    expect(meetSituations({ cancer: "esophageal", oesophagealHistology: ["adenocarcinoma"] } as Situation, { cancer: "esophageal", oesophagealHistology: ["squamous"] } as Situation, g.cancerParents)).toBeUndefined();
    expect(meetSituations({ cancer: "cll" } as Situation, { cancer: "cll", cllLine: ["first-line"] } as Situation, g.cancerParents)).toMatchObject({ cancer: "cll", cllLine: ["first-line"] });
    expect(meetSituations({ cancer: "cll", cllPriorTargeted: ["targeted-therapy-naive", "venetoclax-exposed"] } as Situation,
      { cancer: "cll", cllPriorTargeted: ["targeted-therapy-naive", "btk-inhibitor-exposed"] } as Situation, g.cancerParents)).toMatchObject({ cllPriorTargeted: ["targeted-therapy-naive"] });
    expect(meetSituations({ cancer: "cll" } as Situation, { cancer: "esophageal" } as Situation, g.cancerParents)).toBeUndefined();
  });
});

describe("head-to-head pairs need one person both options apply to", () => {
  it("never sets two options no one person is eligible for together head to head, in any decision model", () => {
    const phantom: string[] = [];
    for (const m of decisionModels) {
      for (const p of compareOptions(g, m, m.situation).pairs) {
        if (p.relation !== "head-to-head") continue;
        if (!sharedSituations(option(m, p.a), option(m, p.b), g.cancerParents).length) phantom.push(`${m.id}: ${p.a} / ${p.b}`);
      }
    }
    expect(phantom).toEqual([]);
  }, SLOW_MS);

  it("ESOPEC compared FLOT with CROSS in adenocarcinoma: FLOT and squamous CROSS are not rivals", () => {
    const pairs = compareOptions(g, OES, OES.situation).pairs;
    expect(pairOf(pairs, "oes-flot", "oes-cross-sq")).toMatchObject({ relation: "incomparable", claims: [], disjoint: true });
    // In adenocarcinoma, where both apply, ESOPEC still sets them head to head.
    expect(pairOf(pairs, "oes-flot", "oes-cross-ad")).toMatchObject({ relation: "head-to-head" });
    expect(pairOf(pairs, "oes-flot", "oes-cross-ad").claims).toContain("oes-eso-os");
  });

  it("drops a claim whose population shares nobody with the people both options apply to", () => {
    // KEYNOTE-590's combined positive score below one is outside the people pembrolizumab is written for here.
    const p = pairOf(compareOptions(g, OES, OES.situation).pairs, "oes-pembro", "oes-chemo");
    expect(p.claims).not.toContain("oes-key-low-os");
  });

  it("CLL: no first-line option is head to head with a relapsed one, and options for disjoint patients are never rivals", () => {
    const pairs = compareOptions(g, CLL, CLL.situation).pairs;
    expect(pairOf(pairs, "cll-venetoclax-obinutuzumab", "cll-ibrutinib-relapsed")).toMatchObject({ relation: "incomparable", claims: [] });
    expect(pairOf(pairs, "cll-zanubrutinib-first-line", "cll-ibrutinib-relapsed")).toMatchObject({ relation: "incomparable", claims: [] });
    const phantom = pairs.filter(p => p.relation === "head-to-head" && !sharedSituations(option(CLL, p.a), option(CLL, p.b), g.cancerParents).length);
    expect(phantom).toEqual([]);
    for (const p of pairs) {
      if (!sharedSituations(option(CLL, p.a), option(CLL, p.b), g.cancerParents).length) expect(p, `${p.a} / ${p.b}`).toMatchObject({ relation: "incomparable", claims: [] });
    }
  });
});

describe("dominance follows the direction of the head-to-head evidence", () => {
  it("BRUIN CLL-322 favoured the triplet, so venetoclax with rituximab never dominates it", () => {
    const cmp = compareOptions(g, CLL, relapsedNaive);
    const pvr = cmp.options.find(o => o.id === PVR)!, vr = cmp.options.find(o => o.id === VR)!;
    expect(pvr.applies && vr.applies).toBe(true);
    const pair = pairOf(cmp.pairs, PVR, VR);
    expect(pair).toMatchObject({ relation: "head-to-head", favours: [PVR] });
    expect(pair.claims).toContain("cll-bruin-322-pfs");
    expect(pvr.dominatedBy).not.toContain(VR);
    expect(dominates(vr, pvr, pair)).toBe(false);
    // The certainty of the doublet's own case is stronger: without the direction, the old rule ranked it above the triplet.
    expect(dominates(vr, pvr, { ...pair, favours: undefined })).toBe(true);
    const board = tumorBoard(g, CLL, relapsedNaive);
    expect(board.options.find(o => o.id === PVR)!.dominatedBy).not.toContain(VR);
    expect(board.topOptions).toContain(PVR);
  });

  it("a claim favours the option that cites it for, or whose rival cites it against, and neither when both cite it for", () => {
    expect(pairFavours(option(CLL, VR), option(CLL, PVR), ["cll-bruin-322-pfs"])).toEqual([PVR]);
    expect(pairFavours(option(CLL, "cll-ibrutinib-relapsed"), option(CLL, "cll-zanubrutinib-relapsed"), ["cll-alpine-pfs"])).toEqual(["cll-zanubrutinib-relapsed"]);
    expect(pairFavours(option(CLL, "cll-venetoclax-obinutuzumab"), option(CLL, "cll-ibrutinib-continuous"), ["cll-cll17-vo"])).toEqual([]);
  });

  it("no eligible option, in any model at its own situation, is dominated by its rival when their head-to-head claim favours it", () => {
    const bad: string[] = [];
    for (const m of decisionModels) {
      const cmp = compareOptions(g, m, m.situation);
      for (const o of cmp.options) {
        for (const d of o.dominatedBy) if (pairOf(cmp.pairs, o.id, d).favours?.includes(o.id)) bad.push(`${m.id}: ${o.id} <- ${d}`);
      }
    }
    expect(bad).toEqual([]);
  }, SLOW_MS);
});

describe("a fixed combination is read by its components for rechallenge", () => {
  const MEL = model("melanoma-io-decision");
  it("relapse on adjuvant pembrolizumab flags the nivolumab in nivolumab with relatlimab", () => {
    const w = rechallengeWarnings(g, MEL, "opt-mel-first-nivo-relatlimab", [], [{ drug: "pembrolizumab", outcome: "progressed" }], "on-treatment");
    expect(w).toContainEqual(expect.objectContaining({ drug: "nivolumab", prior: "pembrolizumab", relation: "same-class", status: "warning" }));
    const late = rechallengeWarnings(g, MEL, "opt-mel-first-nivo-relatlimab", [], [{ drug: "pembrolizumab", outcome: "completed" }], "12-months-or-more");
    expect(late).toContainEqual(expect.objectContaining({ drug: "nivolumab", status: "exposure" }));
  });
});
