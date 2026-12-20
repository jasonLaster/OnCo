import { describe, expect, it } from "vitest";
import type { ClaimRow, EntityDetail, OverviewData, Row } from "../src/api";
import { renderEvidenceSsr } from "./render";
import { reconstructOriginalPath } from "./vercelHandler";

const TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>OnCo · Evidence</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/assets/evidence-test.js"></script>
  </body>
</html>`;

const SAMPLE_OVERVIEW: OverviewData = {
  stats: {
    commit: "abc123",
    syncedAt: "2026-12-20T00:00:00Z",
    editionSeq: 10,
    editionManifestSha256: null,
    editionContentSha256: null,
    totalEntities: 27274,
    totalEdges: 394000,
    totalEvidenceRows: 40000,
    totalPaperResults: 30000,
    totalClaims: 12000,
    totalDefeaters: 400,
    totalOpenDefeaters: 120,
    totalBindings: 800,
    totalCohorts: 300,
    totalDecisionModels: 45,
    totalSlices: 18,
    totalConflicts: 90,
    conflictPapers: 40,
    fullTextPapers: 1200,
    entityCounts: [
      { kind: "trial", count: 7139 },
      { kind: "paper", count: 4680 },
      { kind: "drug", count: 1770 },
    ],
    evidenceCounts: [],
    slices: [
      {
        id: "breast-tnbc",
        title: "Triple-negative breast cancer",
        claims: 12,
        defeaters: 2,
        openDefeaters: 1,
        bindings: 4,
        cohorts: 2,
        decisions: 1,
        inputs: 1,
        consumers: 0,
      },
    ],
    claimFacets: {
      cancers: [{ value: "breast-cancer", label: "Breast cancer", count: 5744 }],
      subtypes: [{ value: "triple-negative", label: "Triple-negative", count: 1984 }],
      settings: [],
      stages: [],
      rcb: [],
      drugs: [{ value: "pembrolizumab", label: "Pembrolizumab", count: 602 }],
      targets: [],
      payloads: [{ value: "dxd", label: "DXd", count: 645 }],
      endpoints: [],
      claimKinds: [],
    },
  },
  tip: { seq: 10, inFlight: null, published: 10 },
  editions: [],
};

const SAMPLE_TRIAL: EntityDetail = {
  entity: {
    entityId: "keynote-522",
    kind: "trial",
    name: "KEYNOTE-522",
    tldr: "Neoadjuvant pembrolizumab + chemo in early TNBC; cost note $& </script> test.",
    nctId: "NCT03036488",
    phase: "3",
    status: "positive",
    hasFullText: true,
    resultCount: 353,
    conflictCount: 3,
    edgeCount: 109,
    tags: [],
  },
  payload: {
    id: "keynote-522",
    kind: "trial",
    name: "KEYNOTE-522",
    phase: "3",
    nct: "NCT03036488",
    sponsor: "Merck",
    enrolled: 1174,
    result: "EFS HR 0.63; OS HR 0.66.",
  },
  edgesByKind: {},
  totalEdgesLoaded: 0,
  linkedPmids: ["39282906"],
  paperResults: [],
};

const SAMPLE_CLAIM: ClaimRow = {
  kind: "claim",
  key: "breast-tnbc/k522-efs",
  rev: "r1",
  body: { id: "k522-efs", statement: "Pembrolizumab improves EFS in stage II–III TNBC." },
  sliceId: "breast-tnbc",
  claimId: "k522-efs",
  statement: "Pembrolizumab improves EFS in stage II–III TNBC.",
  claimKind: "effect",
  cancer: "breast-cancer",
  subtypes: ["triple-negative"],
  settings: ["neoadjuvant"],
  stages: ["II", "III"],
  rcb: [],
  drugs: ["pembrolizumab"],
  strategies: [],
  targets: ["pd-1"],
  payloads: [],
  endpoint: "event-free-survival",
  signal: "efficacy",
  isZeroCount: false,
  hasConflict: false,
  inDecision: true,
  decisions: [],
  premises: [],
  evidenceKey: null,
  pmid: "39282906",
  paperId: "keynote-522-2024",
  paperTitle: "KEYNOTE-522 OS",
  paperYear: 2024,
  openDefeatersCount: 0,
  defeaters: [],
  evidenceItems: [],
};

const SAMPLE_DECISION_ROW: Row = {
  kind: "decision-model",
  key: "breast-tnbc/early-tnbc",
  rev: "r1",
  body: {
    id: "early-tnbc",
    title: "Early TNBC systemic plan",
    options: [
      {
        id: "pembro-chemo",
        label: "Neoadjuvant pembrolizumab + chemotherapy",
        intervention: ["pembrolizumab"],
        argumentsFor: [{ claim: "k522-efs", summary: "Improved EFS and OS." }],
        argumentsAgainst: [],
        uncertainties: [],
      },
    ],
  },
};

describe("SSR handler & renderer", () => {
  it("reconstructs original URLs from Vercel rewrite query parameters", () => {
    expect(reconstructOriginalPath("/api/ssr?__ssr_path=/entities/trials/keynote-522&ssrpath=trials/keynote-522&tab=outcomes")).toBe(
      "/entities/trials/keynote-522?tab=outcomes",
    );
    expect(reconstructOriginalPath("/api/ssr?__ssr_path=/evidence&cancer=breast-cancer")).toBe(
      "/evidence?cancer=breast-cancer",
    );
    expect(reconstructOriginalPath("/entities/payloads")).toBe("/entities/payloads");
  });

  it("server-renders an Entity Dossier with SEO metadata, hydration payload, and safe script escaping", async () => {
    const res = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/entities/trials/keynote-522",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn: async (path, args) => {
        if (path === "explorer:overview") return SAMPLE_OVERVIEW as never;
        if (path === "explorer:getEntity" && args.entityId === "keynote-522") return SAMPLE_TRIAL as never;
        if (path === "explorer:searchClaims") {
          return { items: [SAMPLE_CLAIM], totalMatched: 1, offset: 0, hasMore: false, truncated: false } as never;
        }
        return undefined;
      },
    });

    expect(res.status).toBe(200);
    expect(res.ssrHit).toBe(true);
    expect(res.cacheControl).toContain("s-maxage=120");
    expect(res.html).toContain("<title>KEYNOTE-522 · Trial · OnCo</title>");
    expect(res.html).toContain('rel="canonical" href="https://onco.jlast.io/entities/trials/keynote-522"');
    expect(res.html).toContain("EFS HR 0.63; OS HR 0.66.");
    expect(res.html).toContain("1 structured claim");
    expect(res.html).toContain('id="__ONCO_SSR__"');
    // Ensure `</script>` and `$&` inside data never corrupt template injection
    expect(res.html).not.toContain('</script> test."');
    expect(res.html).toContain("\\u003c/script\\u003e");
    expect(res.html).toContain("$&amp;");
  });

  it("returns HTTP 404 for nonexistent entity IDs while rendering the editorial not-found state", async () => {
    const res = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/entities/trials/no-such-trial",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn: async path => {
        if (path === "explorer:overview") return SAMPLE_OVERVIEW as never;
        if (path === "explorer:getEntity") return null as never;
        return undefined;
      },
    });

    expect(res.status).toBe(404);
    expect(res.ssrHit).toBe(true);
    expect(res.html).toContain("was not found in the live index");
    expect(res.html).toContain("no-such-trial");
  });

  it("server-renders the Entities Directory, Claims Ledger, Decisions, and Graph views", async () => {
    const queryFn = async (path: string) => {
      if (path === "explorer:overview") return SAMPLE_OVERVIEW as never;
      if (path === "explorer:searchEntities") {
        return { items: [SAMPLE_TRIAL.entity], mode: "browse", continueCursor: null, isDone: true } as never;
      }
      if (path === "explorer:searchClaims") {
        return { items: [SAMPLE_CLAIM], totalMatched: 1, offset: 0, hasMore: false, truncated: false } as never;
      }
      if (path === "explorer:getSlice") {
        return { sliceId: "breast-tnbc", sections: { "decision-model": [SAMPLE_DECISION_ROW] } } as never;
      }
      return undefined;
    };

    const dir = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/entities/trials",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(dir.status).toBe(200);
    expect(dir.html).toContain("KEYNOTE-522");
    expect(dir.html).toContain("7,139");

    const claims = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/evidence",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(claims.status).toBe(200);
    expect(claims.html).toContain("Pembrolizumab improves EFS in stage II–III TNBC.");

    const decisions = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/evidence/decisions/breast-tnbc",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(decisions.status).toBe(200);
    expect(decisions.html).toContain("Early TNBC systemic plan");

    const graph = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/evidence/graph/breast-tnbc",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(graph.status).toBe(200);
    expect(graph.html).toContain("01 / Upstream");
    expect(graph.html).toContain("Early TNBC systemic plan");
  });

  it("falls back gracefully to the plain SPA template with no-store when Convex fails", async () => {
    const res = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/entities/trials/keynote-522",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn: async () => undefined,
    });

    expect(res.status).toBe(200);
    expect(res.ssrHit).toBe(false);
    expect(res.cacheControl).toBe("no-store");
    expect(res.html).toBe(TEMPLATE);
  });
});
