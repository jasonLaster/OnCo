import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ClaimRow, Row, Slice } from "./api";
import { ClaimCard } from "./Claims";
import { EvidenceCard } from "./Evidence";
import { ClaimGraphPanel, DecisionClaimTrace } from "./Slices";
import {
  extractDecisionCitations,
  extractIndirectDecisionCitations,
  findDownstreamClaims,
  matchesClaimRow,
} from "./sliceGraph";

const slice: Slice = {
  id: "myeloma-treatment",
  title: "Multiple myeloma treatment",
  claims: 919,
  defeaters: 847,
  openDefeaters: 412,
  bindings: 20,
  cohorts: 14,
  decisions: 1,
  inputs: 0,
  consumers: 0,
};

const karmmaClaim: ClaimRow = {
  kind: "claim",
  key: "myeloma-treatment/mm-karmma-pfs",
  group: "myeloma-treatment",
  rev: "rev-karmma",
  sliceId: "myeloma-treatment",
  claimId: "mm-karmma-pfs",
  statement:
    "Ide-cel prolonged progression-free survival compared with standard regimens in KarMMa-3 (median 13.8 vs 4.4 months).",
  claimKind: "effect",
  cancer: "multiple-myeloma",
  subtypes: [],
  settings: ["relapsed-refractory"],
  stages: [],
  rcb: [],
  drugs: ["idecabtagene-vicleucel"],
  strategies: [],
  targets: ["bcma"],
  payloads: [],
  endpoint: "progression-free-survival",
  signal: "efficacy",
  isZeroCount: false,
  hasConflict: false,
  inDecision: true,
  decisions: [
    {
      sliceId: "myeloma-treatment",
      id: "myeloma-treatment-decision",
      title: "First treatment for multiple myeloma and BCMA-directed options at relapse",
    },
  ],
  premises: [],
  evidenceKey: "39197072/mm-karmma-pfs-final",
  pmid: "39197072",
  paperId: "paper-karmma-3-update-blood-2024",
  paperTitle: "KarMMa-3 final PFS update (Blood 2024)",
  paperYear: 2024,
  openDefeatersCount: 0,
  defeaters: [],
  evidenceItems: [
    {
      resultId: "mm-karmma-pfs-final",
      key: "39197072/mm-karmma-pfs-final",
      rev: "rev-ev-1",
      pmid: "39197072",
      paperId: "paper-karmma-3-update-blood-2024",
      paperTitle: "KarMMa-3 final PFS update",
      paperYear: 2024,
      hasConflict: false,
      body: {
        kind: "hazard-ratio",
        endpoint: "PFS",
        point: 0.49,
        ci: [0.38, 0.63],
      },
    },
  ],
  body: {
    id: "mm-karmma-pfs",
    kind: "effect",
    statement:
      "Ide-cel prolonged progression-free survival compared with standard regimens in KarMMa-3 (median 13.8 vs 4.4 months).",
  },
};

const bcmaChoiceClaim: ClaimRow = {
  ...karmmaClaim,
  key: "myeloma-treatment/mm-bcma-choice",
  claimId: "mm-bcma-choice",
  claimKind: "practice",
  statement:
    "BCMA-directed CAR-T and bispecific trials used different controls or single-arm designs and cannot rank superiority.",
  premises: [
    {
      id: "mm-karmma-pfs",
      sliceId: "myeloma-treatment",
      kind: "effect",
      statement: karmmaClaim.statement,
      evidenceCount: 2,
      searchesCount: 0,
      openDefeatersCount: 0,
      applicabilityNotes: [],
    },
  ],
  evidenceItems: [],
  body: {
    id: "mm-bcma-choice",
    kind: "practice",
    statement:
      "BCMA-directed CAR-T and bispecific trials used different controls or single-arm designs and cannot rank superiority.",
  },
};

const decisionRow: Row = {
  kind: "decision-model",
  key: "myeloma-treatment/myeloma-treatment-decision",
  group: "myeloma-treatment",
  rev: "rev-dm",
  body: {
    id: "myeloma-treatment-decision",
    title: "First treatment for multiple myeloma and BCMA-directed options at relapse",
    options: [
      {
        id: "mm-ide-cel",
        label: "Ide-cel after two to four regimens including daratumumab",
        intervention: ["idecabtagene-vicleucel"],
        argumentsFor: [
          {
            claim: "mm-karmma-pfs",
            summary: "Longer progression-free survival than with standard regimens.",
          },
        ],
        argumentsAgainst: [
          {
            claim: "mm-bcma-choice",
            summary: "Trials with different controls or no control cannot establish superiority over other BCMA options.",
          },
        ],
        uncertainties: ["mm-no-bcma-head-to-head"],
        conflictsWith: ["mm-cilta-cel"],
      },
      {
        id: "mm-cilta-cel",
        label: "Cilta-cel after one to three prior lines",
        intervention: ["ciltacabtagene-autoleucel"],
        argumentsFor: [],
        argumentsAgainst: [
          {
            claim: "mm-bcma-choice",
            summary: "No direct head-to-head comparison against ide-cel.",
          },
        ],
      },
    ],
  },
};

describe("sliceGraph helpers", () => {
  it("matches claim rows by full key, bare id, or body.id", () => {
    expect(matchesClaimRow(karmmaClaim, "myeloma-treatment", "mm-karmma-pfs")).toBe(true);
    expect(matchesClaimRow({ key: "other", body: { id: "mm-karmma-pfs" } }, "myeloma-treatment", "mm-karmma-pfs")).toBe(
      true,
    );
    expect(matchesClaimRow(bcmaChoiceClaim, "myeloma-treatment", "mm-karmma-pfs")).toBe(false);
  });

  it("extracts direct decision citations for argumentsFor, argumentsAgainst, and uncertainties", () => {
    const forCits = extractDecisionCitations([decisionRow], "mm-karmma-pfs");
    expect(forCits).toHaveLength(1);
    expect(forCits[0]!.decisionId).toBe("myeloma-treatment-decision");
    expect(forCits[0]!.matches).toEqual([
      {
        optionId: "mm-ide-cel",
        optionLabel: "Ide-cel after two to four regimens including daratumumab",
        role: "for",
        summary: "Longer progression-free survival than with standard regimens.",
        interventions: ["idecabtagene-vicleucel"],
        conflictsWithCount: 1,
      },
    ]);

    const uncCits = extractDecisionCitations([decisionRow], "mm-no-bcma-head-to-head");
    expect(uncCits[0]!.matches[0]!.role).toBe("uncertainty");
  });

  it("finds downstream synthesis claims and traces their indirect decision citations", () => {
    const downstream = findDownstreamClaims([karmmaClaim, bcmaChoiceClaim], "mm-karmma-pfs");
    expect(downstream.map(c => c.claimId)).toEqual(["mm-bcma-choice"]);

    const indirect = extractIndirectDecisionCitations([decisionRow], downstream);
    expect(indirect).toHaveLength(1);
    expect(indirect[0]!.viaClaimId).toBe("mm-bcma-choice");
    expect(indirect[0]!.citations[0]!.matches).toHaveLength(2);
    expect(indirect[0]!.citations[0]!.matches[0]!.role).toBe("against");
  });
});

describe("claim-to-slice graph navigation", () => {
  it("links ClaimCard directly to the focused claim in the slice graph and traces the claim into decisions", () => {
    const html = renderToStaticMarkup(<ClaimCard row={karmmaClaim} onFilter={() => {}} />);
    expect(html).toContain('href="/slices/myeloma-treatment?kind=claim&amp;claim=mm-karmma-pfs"');
    expect(html).toContain("View in slice graph →");
    expect(html).toContain(
      'href="/slices/myeloma-treatment?kind=decision-model&amp;decision=myeloma-treatment-decision&amp;claim=mm-karmma-pfs"',
    );
  });

  it("renders ClaimGraphPanel with upstream evidence, focused claim, direct decision options, and downstream synthesis", () => {
    const direct = extractDecisionCitations([decisionRow], "mm-karmma-pfs");
    const downstream = findDownstreamClaims([karmmaClaim, bcmaChoiceClaim], "mm-karmma-pfs");
    const indirect = extractIndirectDecisionCitations([decisionRow], downstream);

    const html = renderToStaticMarkup(
      <ClaimGraphPanel
        slice={slice}
        claimId="mm-karmma-pfs"
        claim={karmmaClaim}
        loading={false}
        downstreamClaims={downstream}
        directDecisions={direct}
        indirectDecisions={indirect}
        decisionsLoading={false}
      />,
    );

    expect(html).toContain("Focused claim");
    expect(html).toContain("PMID 39197072");
    expect(html).toContain('href="/entity/paper-karmma-3-update-blood-2024"');
    expect(html).toContain("Argument for");
    expect(html).toContain("Ide-cel after two to four regimens including daratumumab");
    expect(html).toContain("Longer progression-free survival than with standard regimens.");
    expect(html).toContain("mm-bcma-choice");
    expect(html).toContain('href="/slices/myeloma-treatment?kind=claim&amp;claim=mm-bcma-choice"');
    expect(html).toContain(
      'href="/slices/myeloma-treatment?kind=decision-model&amp;decision=myeloma-treatment-decision&amp;claim=mm-karmma-pfs"',
    );
    expect(html).toContain('href="/claims?sliceId=myeloma-treatment&amp;claimId=mm-karmma-pfs"');
  });

  it("renders DecisionClaimTrace with both direct and indirect paths and back-link to claim graph", () => {
    const direct = extractDecisionCitations([decisionRow], "mm-karmma-pfs");
    const downstream = findDownstreamClaims([karmmaClaim, bcmaChoiceClaim], "mm-karmma-pfs");
    const indirect = extractIndirectDecisionCitations([decisionRow], downstream);

    const html = renderToStaticMarkup(
      <DecisionClaimTrace
        sliceId="myeloma-treatment"
        claimId="mm-karmma-pfs"
        directCitations={direct}
        indirectCitations={indirect}
      />,
    );

    expect(html).toContain("Tracing claim");
    expect(html).toContain("← Back to claim graph");
    expect(html).toContain('href="/slices/myeloma-treatment?kind=claim&amp;claim=mm-karmma-pfs"');
    expect(html).toContain("Indirectly feeds into this decision via synthesis claim");
    expect(html).toContain("mm-bcma-choice");
  });

  it("labels focused claim rows as Focused claim in EvidenceCard", () => {
    const html = renderToStaticMarkup(<EvidenceCard row={karmmaClaim} focused />);
    expect(html).toContain("Focused claim");
    expect(html).not.toContain("Focused decision");
  });
});
