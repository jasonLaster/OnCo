import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ClaimRow, Row } from "../api";
import { isDesignDefeater, openDefeaters } from "../claimView";
import { UnifiedDefeaterCard } from "./Cards";
import { buildClientDecisionReport } from "./decisionReportModel";
import { claimStanding } from "./model";

function makeClaim(overrides: Partial<ClaimRow> = {}): ClaimRow {
  return {
    key: "indolent-mantle-lymphoma/c1",
    kind: "claim",
    group: "indolent-mantle-lymphoma",
    sliceId: "indolent-mantle-lymphoma",
    claimId: "c1",
    rev: "rev-1",
    statement: "Single-arm phase 2 study reported objective response rate.",
    claimKind: "effect",
    cancer: "mantle-cell-lymphoma",
    subtypes: [],
    settings: ["relapsed-refractory"],
    stages: [],
    rcb: [],
    drugs: ["copanlisib"],
    strategies: [],
    targets: [],
    payloads: [],
    endpoint: "objective-response",
    signal: "efficacy",
    isZeroCount: false,
    hasConflict: false,
    inDecision: false,
    decisions: [],
    premises: [],
    evidenceKey: "34389273/r1",
    pmid: "34389273",
    paperId: "paper-1",
    paperTitle: "Phase 2 Study",
    paperYear: 2021,
    openDefeatersCount: 1,
    defeaters: [],
    evidenceItems: [
      {
        resultId: "r1",
        key: "34389273/r1",
        rev: "ev-1",
        pmid: "34389273",
        paperId: "paper-1",
        paperTitle: "Phase 2 Study",
        paperYear: 2021,
        hasConflict: false,
        inference: "single-arm",
        body: null,
      },
    ],
    body: null,
    ...overrides,
  };
}

describe("Audit 07 S4: design-only defeater classification across Explorer views", () => {
  const auditExamples = [
    {
      sliceId: "indolent-mantle-lymphoma",
      id: "34389273-dlt-rchop-claim-no-control",
      kind: "undercutting",
      status: "open",
      statement:
        "No concurrent control arm in this single-arm or safety run-in study. Small, open-label, non-randomised safety run-in without a control arm or stated median follow-up; the subsequent randomised phase 3 CHRONOS-4 trial missed its primary progression-free survival endpoint with higher serious and fatal toxicity, and copanlisib was later withdrawn.",
    },
    {
      sliceId: "neuroendocrine-treatment",
      id: "p62-mibg-all-no-control",
      kind: "undercutting",
      status: "open",
      statement:
        "There was no control group for the MIBG study. Investigators attributed a fatal case of acute myeloid leukaemia and a fatal case of myelodysplastic syndrome to late radiation toxicity.",
    },
    {
      sliceId: "indolent-mantle-lymphoma",
      id: "33683917-safety-g3plus-neutropenia-no-control",
      kind: "undermining",
      status: "open",
      statement:
        "There was no concurrent control arm in UNITY-NHL. The intent-to-treat population pooled marginal zone, follicular, and small lymphocytic lymphoma, and United States accelerated approvals of umbralisib were later withdrawn over safety concerns.",
    },
  ] as const;

  it("keeps all Audit 07 S4 examples as substantive open objections in standing, UnifiedDefeaterCard, and fallback decision reports", () => {
    for (const ex of auditExamples) {
      expect(isDesignDefeater(ex), ex.id).toBe(false);

      const claim = makeClaim({
        sliceId: ex.sliceId,
        key: `${ex.sliceId}/${ex.id}`,
        claimId: ex.id,
        defeaters: [{ id: ex.id, kind: ex.kind, status: ex.status, statement: ex.statement }],
      });
      expect(openDefeaters(claim), ex.id).toMatchObject({ substantive: 1, singleArm: true, design: [] });

      const standing = claimStanding(claim);
      expect(standing.tone, ex.id).toBe("contested");
      expect(standing.label, ex.id).toBe("1 open objection");
      expect(standing.singleArm, ex.id).toBe(true);

      const cardRow: Row = {
        key: `${ex.sliceId}/${ex.id}`,
        kind: "defeater",
        group: ex.sliceId,
        rev: "1",
        body: {
          id: ex.id,
          kind: ex.kind,
          status: ex.status,
          statement: ex.statement,
          target: { claim: claim.claimId },
        },
      };
      const html = renderToStaticMarkup(<UnifiedDefeaterCard row={cardRow} sliceId={ex.sliceId} />);
      expect(html, ex.id).not.toContain("Design limitation");
      expect(html, ex.id).toContain("Open defeater");
      expect(html, ex.id).not.toContain("is-quiet");

      const decisionRow: Row = {
        key: `${ex.sliceId}/d1`,
        kind: "decision-model",
        group: ex.sliceId,
        rev: "1",
        body: {
          id: "d1",
          title: "Test decision",
          options: [
            {
              id: "opt-1",
              label: "Option 1",
              argumentsFor: [{ claim: claim.claimId, summary: "Observed activity." }],
            },
          ],
        },
      };
      const report = buildClientDecisionReport(decisionRow, ex.sliceId, [claim]);
      expect(report?.cards[0]?.openDefeaters.map(d => d.id), ex.id).toContain(ex.id);
      expect(report?.cards[0]?.claims[0]?.openDoubts, ex.id).toBe(1);
    }
  });

  it("still classifies genuinely pure design-only notes as Design limitation", () => {
    const pureStatement = "Single-arm study with no control group.";
    const pureDefeater = {
      id: "pure-no-control",
      kind: "undercutting",
      status: "open",
      statement: pureStatement,
    };
    expect(isDesignDefeater(pureDefeater)).toBe(true);

    const claim = makeClaim({ defeaters: [pureDefeater] });
    expect(openDefeaters(claim)).toMatchObject({ substantive: 0, singleArm: true });
    expect(claimStanding(claim)).toMatchObject({ tone: "neutral", label: "Single-arm" });

    const cardRow: Row = {
      key: "indolent-mantle-lymphoma/pure-no-control",
      kind: "defeater",
      group: "indolent-mantle-lymphoma",
      rev: "1",
      body: pureDefeater,
    };
    const html = renderToStaticMarkup(<UnifiedDefeaterCard row={cardRow} sliceId="indolent-mantle-lymphoma" />);
    expect(html).toContain("Design limitation");
    expect(html).toContain("is-quiet");
  });

  it("never demotes undermining defeaters in UnifiedDefeaterCard even with pure design wording", () => {
    const cardRow: Row = {
      key: "indolent-mantle-lymphoma/undermining-pure",
      kind: "defeater",
      group: "indolent-mantle-lymphoma",
      rev: "1",
      body: {
        id: "undermining-pure",
        kind: "undermining",
        status: "open",
        statement: "Single-arm study with no control group.",
      },
    };
    const html = renderToStaticMarkup(<UnifiedDefeaterCard row={cardRow} sliceId="indolent-mantle-lymphoma" />);
    expect(html).not.toContain("Design limitation");
    expect(html).toContain("Open defeater");
    expect(html).not.toContain("is-quiet");
  });
});
