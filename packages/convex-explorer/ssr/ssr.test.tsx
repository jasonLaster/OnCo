import { describe, expect, it } from "vitest";
import type { ClaimRow, EntityDetail, OverviewData, Row } from "../src/api";
import { renderEvidenceSsr } from "./render";
import handler, { reconstructOriginalPath } from "./vercelHandler";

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
  it("answers a paused crawler without rendering or reading Convex", async () => {
    for (const ua of [
      "compatible; GPTBot/1.4",
      "Mozilla/5.0 (compatible; ExaSearchBot/1.0; +https://crawler.exa.ai/)",
      "Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
      "perplexitybot/1.0",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 (compatible; meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler))",
    ]) {
      const res = { statusCode: 0, setHeader: () => {}, end: () => {} };
      await handler({ url: "/api/ssr?__ssr_path=/claims", headers: { "user-agent": ua } } as never, res as never);
      expect(res.statusCode).toBe(429);
    }
  });

  it("allows Perplexity-User, Claude-User, and normal browser user agents through with HTTP 200", async () => {
    const g = globalThis as Record<string, unknown>;
    const prevHtml = g.__ONCO_EVIDENCE_HTML__;
    g.__ONCO_EVIDENCE_HTML__ = TEMPLATE;
    try {
      for (const ua of [
        "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)",
        "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      ]) {
        let body = "";
        const res = {
          statusCode: 0,
          setHeader: () => {},
          end: (chunk?: string) => {
            body = chunk ?? "";
          },
        };
        await handler(
          {
            url: "/api/ssr?__ssr_path=/trials",
            headers: { host: "onco.jlast.io", "x-forwarded-proto": "https", "user-agent": ua },
          } as never,
          res as never,
        );
        expect(res.statusCode).toBe(200);
        expect(body).toContain("Trial Protocol Specs");
      }
    } finally {
      if (prevHtml === undefined) delete g.__ONCO_EVIDENCE_HTML__;
      else g.__ONCO_EVIDENCE_HTML__ = prevHtml;
    }
  });

  it("reconstructs original URLs from Vercel rewrite query parameters", () => {
    expect(reconstructOriginalPath("/api/ssr?__ssr_path=/entities/trials/keynote-522&ssrpath=trials/keynote-522&tab=outcomes")).toBe(
      "/entities/trials/keynote-522?tab=outcomes",
    );
    expect(reconstructOriginalPath("/api/ssr?__ssr_path=/claims&cancer=breast-cancer")).toBe(
      "/claims?cancer=breast-cancer",
    );
    expect(reconstructOriginalPath("/api/ssr?__ssr_path=/")).toBe("/");
    expect(reconstructOriginalPath("/entities/payloads")).toBe("/entities/payloads");
  });

  it("redirects legacy /evals query URLs directly with HTTP 308", async () => {
    const headers: Record<string, string> = {};
    const res = {
      statusCode: 200,
      setHeader(k: string, v: string) {
        headers[k.toLowerCase()] = v;
      },
      end() {},
    };
    await handler(
      {
        url: "/api/ssr?__ssr_path=/evals&suite=agent-ablation&set=holdout&run=e2db2134b1ef9d622e146b0a83ec334ef839d66d3c364fea9e1212f199deab30",
        headers: { host: "onco.jlast.io", "x-forwarded-proto": "https" },
      } as never,
      res as never,
    );
    expect(res.statusCode).toBe(308);
    expect(headers.location).toBe("/evals/e2db2134b1ef9d622e146b0a83ec334ef839d66d3c364fea9e1212f199deab30");
  });

  it("server-renders an Entity Dossier with SEO metadata, hydration payload, and safe script escaping", async () => {
    const called: string[] = [];
    const res = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/entities/trials/keynote-522",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn: async (path, args) => {
        called.push(path);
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
    expect(res.cacheControl).toContain("s-maxage=900");
    expect(res.html).toContain("<title>KEYNOTE-522 · Trial · OnCo</title>");
    expect(res.html).toContain('rel="canonical" href="https://onco.jlast.io/entities/trials/keynote-522"');
    expect(res.html).toContain("EFS HR 0.63; OS HR 0.66.");
    expect(called).not.toContain("explorer:searchClaims");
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
      if (path === "ingestQueue:summary") {
        return {
          queue: {
            total: 26581,
            fullTextReady: 2072,
            pdfStored: 1889,
            pendingFullText: 246,
            byStatus: { verified: 1154 },
            byBucket: {},
            commit: "abc123",
            updatedAt: 0,
          },
          ledger: { events: 50, kinds: {}, waves: [], lastAt: null },
          feedback: { open: 3, byStatus: {} },
        } as never;
      }
      if (path === "evals:catalog") {
        return [
          { id: "a11y", name: "Accessibility", family: "Operations", count: 62, testCount: 94 },
        ] as never;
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
    expect(dir.html).toContain("app-pane-sidebar");
    expect(dir.html).toContain("pane-list-head");
    expect(dir.html).toContain("Phase 3");
    expect(dir.html).not.toContain("more-kinds-select");

    const payloadsDir = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/entities/payloads",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(payloadsDir.status).toBe(200);
    expect(payloadsDir.html).toContain("ADC payloads");
    expect(payloadsDir.html).toContain("DXd (deruxtecan)");

    const homeQueries: string[] = [];
    const home = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn: async (path) => {
        homeQueries.push(path);
        return queryFn(path);
      },
    });
    expect(homeQueries).toEqual(["explorer:overview"]);
    expect(homeQueries).not.toContain("evals:catalog");
    expect(home.status).toBe(200);
    expect(home.html).toContain("<title>OnCo · Total information dominance on cancer</title>");
    expect(home.html).toContain('rel="canonical" href="https://onco.jlast.io/"');
    expect(home.html).toContain("Total information dominance");
    expect(home.html).toContain("land-hero-bg");
    expect(home.html).not.toContain("land-hero-github");
    expect(home.html).toContain("There is rarely a trial for exactly your situation.");
    expect(home.html).toContain("direct claims");
    expect(home.html).toContain("everything knowable in oncology");
    expect(home.html).toContain("From papers to decisions.");
    expect(home.html).toContain("Live suites");
    expect(home.html).not.toContain("Live from Convex");
    expect(home.html).toContain("7,139");
    expect(home.html).toContain("/entities/papers?full=1");
    expect(home.html).toContain('href="/evals"');
    expect(home.html).toContain('href="/docs" class="land-cta-primary"');
    expect(home.html).toContain("View technical walkthrough");
    expect(home.html).not.toContain('href="/docs" target="_blank"');

    const blog = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/blog",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(blog.status).toBe(200);
    expect(blog.html).toContain("<title>Blog · OnCo</title>");
    expect(blog.html).toContain('rel="canonical" href="https://onco.jlast.io/blog"');
    expect(blog.html).toContain('href="/reports/targets"');
    expect(blog.html).toContain('href="/blog/schema-v3-backfill-and-lean-certificates"');
    expect(blog.html).toContain('href="/blog/novogaia-gaia-id-benchmarking-calibration-lessons"');
    expect(blog.html).toContain('href="/blog/claude-conjecture-lean-refutation-audit"');
    expect(blog.html).toContain("Toward formal oncology, part 2: unifying the corpus under Schema v3");
    expect(blog.html).toContain("Does better ADC target design lead to better clinical outcomes?");
    expect(blog.html).toContain("What Novogaia&#x27;s Gaia-ID &amp; CASMI 2026 Process Taught Us");
    expect(blog.html).toContain("Toward formal oncology, part 1: learning from the formalisation of Claude Conjecture 01");
    // Blog sits after Ops, set off by the same middle dot as the other groups, and is the current page here.
    expect(blog.html).toMatch(/href="\/ops">Ops<\/a><span class="nav-sep" aria-hidden="true">·<\/span><a href="\/blog" aria-current="page">Blog<\/a>/);

    const blogPost = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/blog/claude-conjecture-lean-refutation-audit",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(blogPost.status).toBe(200);
    expect(blogPost.ssrHit).toBe(true);
    expect(blogPost.html).toContain("Toward formal oncology, part 1: learning from the formalisation of Claude Conjecture 01");
    expect(blogPost.html).toContain(
      'rel="canonical" href="https://onco.jlast.io/blog/claude-conjecture-lean-refutation-audit"',
    );
    // Inline and display LaTeX math must render via KaTeX with zero parse errors or unrendered delimiters.
    expect(blogPost.html).toContain('class="katex"');
    expect(blogPost.html).toContain('class="katex-display"');
    expect(blogPost.html).not.toContain("katex-error");
    expect(blogPost.html).not.toContain("$$");
    // Both architecture SVG diagrams render instead of raw fenced blocks.
    expect(blogPost.html).toContain('class="blog-diagram"');
    expect(blogPost.html).not.toContain("language-diagram:");
    expect(blogPost.html).toContain('class="blog-outline"');
    expect(blogPost.html).toContain('href="#1-deep-dive-into-claude-conjecture-01"');

    const novogaiaPost = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/blog/novogaia-gaia-id-benchmarking-calibration-lessons",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(novogaiaPost.status).toBe(200);
    expect(novogaiaPost.ssrHit).toBe(true);
    expect(novogaiaPost.html).toContain("What Novogaia&#x27;s Gaia-ID &amp; CASMI 2026 Process Taught Us");
    expect(novogaiaPost.html).toContain(
      'rel="canonical" href="https://onco.jlast.io/blog/novogaia-gaia-id-benchmarking-calibration-lessons"',
    );
    expect(novogaiaPost.html).toContain('class="katex"');
    expect(novogaiaPost.html).toContain('class="katex-display"');
    expect(novogaiaPost.html).not.toContain("katex-error");
    expect(novogaiaPost.html).not.toContain("$$");
    expect(novogaiaPost.html).toContain('class="blog-outline"');

    const followupPost = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/blog/schema-v3-backfill-and-lean-certificates",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(followupPost.status).toBe(200);
    expect(followupPost.ssrHit).toBe(true);
    expect(followupPost.html).toContain("Toward formal oncology, part 2: unifying the corpus under Schema v3");
    expect(followupPost.html).toContain(
      'rel="canonical" href="https://onco.jlast.io/blog/schema-v3-backfill-and-lean-certificates"',
    );
    expect(followupPost.html).toContain('class="katex"');
    expect(followupPost.html).toContain('class="katex-display"');
    expect(followupPost.html).not.toContain("katex-error");
    expect(followupPost.html).not.toContain("$$");
    expect(followupPost.html).toContain('class="blog-diagram"');
    expect(followupPost.html).not.toContain("language-diagram:");
    expect(followupPost.html).toContain('class="blog-outline"');
    expect(followupPost.html).toContain('href="#1-schema-v3-one-shape-across-surfaces-and-a-paired-eval-miss"');

    const blogMissing = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/blog/does-not-exist",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(blogMissing.status).toBe(404);
    expect(blogMissing.html).toContain("Post not found");

    const docsIndex = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/docs",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(docsIndex.status).toBe(200);
    expect(docsIndex.ssrHit).toBe(true);
    expect(docsIndex.html).toContain("<title>Claims engine docs · OnCo</title>");
    expect(docsIndex.html).toContain('rel="canonical" href="https://onco.jlast.io/docs"');
    expect(docsIndex.html).toContain("How OnCo is built.");
    expect(docsIndex.html).toContain("/docs/architecture");
    expect(docsIndex.html).toContain("/docs/kernel");

    const docsArch = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/docs/architecture",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(docsArch.status).toBe(200);
    expect(docsArch.ssrHit).toBe(true);
    expect(docsArch.html).toContain("<title>OnCo architecture · OnCo Docs</title>");
    expect(docsArch.html).toContain('rel="canonical" href="https://onco.jlast.io/docs/architecture"');
    expect(docsArch.html).toContain("From a quote to a PaperResult");
    expect(docsArch.html).toContain("create-x-os-hr-tnbc");

    const docsMissing = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/docs/no-such-doc",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(docsMissing.status).toBe(404);
    expect(docsMissing.ssrHit).toBe(true);
    expect(docsMissing.html).toContain("Documentation page not found");

    const claims = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/claims",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(claims.status).toBe(200);
    expect(claims.html).toContain("Pembrolizumab improves EFS in stage II–III TNBC.");
    expect(claims.html).toContain('rel="canonical" href="https://onco.jlast.io/claims"');

    const graph = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/graph/breast-tnbc",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(graph.status).toBe(200);
    expect(graph.html).toContain("atlas-plot");
    expect(graph.html).toContain("Pembrolizumab improves EFS in stage II–III TNBC.");
    expect(graph.html).toContain('rel="canonical" href="https://onco.jlast.io/graph?node=claim%3Abreast-tnbc%2Fk522-efs"');

    const entityGraph = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/graph?node=entity:keynote-522",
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
    expect(entityGraph.status).toBe(200);
    expect(entityGraph.html).toContain("atlas-plot");
    expect(entityGraph.html).toContain("KEYNOTE-522");
    expect(entityGraph.html).toContain('rel="canonical" href="https://onco.jlast.io/graph?node=entity%3Akeynote-522"');
  });

  it("skips explorer:searchClaims on all non-claims-tab entity SSR routes and still calls it on ?tab=claims", async () => {
    let searchClaimsCalls = 0;
    const drugEntity: EntityDetail = {
      entity: {
        entityId: "pembrolizumab",
        kind: "drug",
        name: "Pembrolizumab",
        tldr: "PD-1 immune checkpoint inhibitor.",
        status: "approved",
        hasFullText: false,
        resultCount: 0,
        conflictCount: 0,
        edgeCount: 120,
        tags: [],
      },
      payload: { id: "pembrolizumab", kind: "drug", name: "Pembrolizumab" },
      edgesByKind: {},
      totalEdgesLoaded: 0,
      linkedPmids: [],
      paperResults: [],
    };
    const unclaimedDrug: EntityDetail = {
      ...drugEntity,
      entity: { ...drugEntity.entity, entityId: "obscure-investigational-drug", name: "Obscure Drug" },
      payload: { id: "obscure-investigational-drug", kind: "drug", name: "Obscure Drug" },
    };
    const unlinkedTrial: EntityDetail = {
      ...SAMPLE_TRIAL,
      entity: { ...SAMPLE_TRIAL.entity, entityId: "nct-unlinked", name: "Phase 3 Study of Chemotherapy in Solid Tumors" },
      linkedPmids: [],
    };

    const queryFn = async (path: string, args: Record<string, unknown>) => {
      if (path === "explorer:overview") return SAMPLE_OVERVIEW as never;
      if (path === "explorer:getEntity") {
        if (args.entityId === "pembrolizumab") return drugEntity as never;
        if (args.entityId === "obscure-investigational-drug") return unclaimedDrug as never;
        if (args.entityId === "nct-unlinked") return unlinkedTrial as never;
        if (args.entityId === "keynote-522") return SAMPLE_TRIAL as never;
      }
      if (path === "explorer:searchClaims") {
        searchClaimsCalls++;
        return { items: [SAMPLE_CLAIM], totalMatched: 602, offset: 0, hasMore: true, truncated: false } as never;
      }
      return undefined;
    };

    // 1. Drug with known facet count on Overview tab: 0 searchClaims calls, still renders exact badge count
    const drugOverview = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/entities/drugs/pembrolizumab",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(drugOverview.status).toBe(200);
    expect(searchClaimsCalls).toBe(0);
    expect(drugOverview.html).toContain("602 structured claims");

    // 2. Drug absent from exhaustive claimFacets: 0 searchClaims calls
    const unclaimedOverview = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/entities/drugs/obscure-investigational-drug",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(unclaimedOverview.status).toBe(200);
    expect(searchClaimsCalls).toBe(0);

    // 3. Trial without linked papers: 0 searchClaims calls (no full-corpus free-text scan)
    const trialOverview = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/entities/trials/nct-unlinked",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(trialOverview.status).toBe(200);
    expect(searchClaimsCalls).toBe(0);

    // 4. Trial WITH linked papers (knownTotal === undefined) on Overview & Results tabs: 0 searchClaims calls during SSR
    const linkedTrialOverview = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/entities/trials/keynote-522",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(linkedTrialOverview.status).toBe(200);
    expect(searchClaimsCalls).toBe(0);

    const linkedTrialResults = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/entities/trials/keynote-522?tab=results",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(linkedTrialResults.status).toBe(200);
    expect(searchClaimsCalls).toBe(0);

    // 5. Drug on explicit ?tab=claims DOES call searchClaims to render claim rows
    const drugClaimsTab = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/entities/drugs/pembrolizumab?tab=claims",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(drugClaimsTab.status).toBe(200);
    expect(searchClaimsCalls).toBe(1);
    expect(drugClaimsTab.html).toContain("Pembrolizumab improves EFS in stage II");

    // 6. Linked trial on explicit ?tab=claims DOES call searchClaims to render claim rows
    const trialClaimsTab = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/entities/trials/keynote-522?tab=claims",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(trialClaimsTab.status).toBe(200);
    expect(searchClaimsCalls).toBe(2);
    expect(trialClaimsTab.html).toContain("Pembrolizumab improves EFS in stage II");
  });

  it("renders /trials and /trials/:id with zero Convex queries", async () => {
    let calls = 0;
    const queryFn = async () => {
      calls++;
      return undefined;
    };

    const listRes = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/trials",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(listRes.status).toBe(200);
    expect(listRes.ssrHit).toBe(true);
    expect(listRes.html).toContain("Trial Protocol Specs · OnCo");

    const detailRes = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/trials/impower110",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });
    expect(detailRes.status).toBe(200);
    expect(detailRes.ssrHit).toBe(true);
    expect(detailRes.html).toContain("impower110 · Trial Protocol Specs · OnCo");
    expect(calls).toBe(0);
  });

  it("renders /graph?node=result:* without calling explorer:searchClaims during SSR", async () => {
    const called: string[] = [];
    const queryFn = async (path: string) => {
      called.push(path);
      if (path === "explorer:overview") return SAMPLE_OVERVIEW as never;
      if (path === "explorer:getRevisionHistory") {
        return {
          kind: "paper-result",
          key: "35139274/p522-efs",
          body: {
            id: "p522-efs",
            pmid: "35139274",
            endpoint: "EFS",
            population: "Early-stage TNBC",
            measure: "hazard-ratio",
            estimate: 0.63,
          },
          revisions: [],
        } as never;
      }
      if (path === "explorer:getEntity") {
        return {
          ...SAMPLE_TRIAL,
          entity: {
            ...SAMPLE_TRIAL.entity,
            kind: "paper",
            entityId: "35139274",
            pmid: "35139274",
            name: "KEYNOTE-522 EFS Paper",
          },
        } as never;
      }
      if (path === "explorer:getPaperResults") return { rows: [], total: 0 } as never;
      return undefined;
    };

    const res = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/graph?node=result%3A35139274%2Fp522-efs",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });

    expect(res.status).toBe(200);
    expect(res.ssrHit).toBe(true);
    expect(res.html).toContain("EFS · Graph · OnCo");
    expect(called).toContain("explorer:getRevisionHistory");
    expect(called).toContain("explorer:getEntity");
    expect(called).toContain("explorer:getPaperResults");
    expect(called).not.toContain("explorer:searchClaims");
  });

  it("renders /graph?node=entity:* without calling explorer:searchClaims during SSR", async () => {
    const called: string[] = [];
    const queryFn = async (path: string) => {
      called.push(path);
      if (path === "explorer:overview") return SAMPLE_OVERVIEW as never;
      if (path === "explorer:getEntity") {
        return {
          ...SAMPLE_TRIAL,
          entity: {
            ...SAMPLE_TRIAL.entity,
            kind: "paper",
            entityId: "35139274",
            pmid: "35139274",
            name: "KEYNOTE-522 EFS Paper",
          },
        } as never;
      }
      if (path === "explorer:getPaperResults") return { rows: [], total: 0 } as never;
      return undefined;
    };

    const res = await renderEvidenceSsr({
      requestUrl: "https://onco.jlast.io/graph?node=entity%3A35139274",
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });

    expect(res.status).toBe(200);
    expect(res.ssrHit).toBe(true);
    expect(res.html).toContain("KEYNOTE-522 EFS Paper · Graph · OnCo");
    expect(called).toContain("explorer:getEntity");
    expect(called).toContain("explorer:getPaperResults");
    expect(called).not.toContain("explorer:searchClaims");
  });

  it("renders /graph?node=claim:* with only O(1) claimKey lookup and no downstream free-text searchClaims during SSR", async () => {
    const searchCalls: Array<Record<string, unknown>> = [];
    const called: string[] = [];
    const queryFn = async (path: string, args: Record<string, unknown>) => {
      called.push(path);
      if (path === "explorer:overview") return SAMPLE_OVERVIEW as never;
      if (path === "explorer:searchClaims") {
        searchCalls.push(args);
        return {
          items: [SAMPLE_CLAIM],
          totalMatched: 1,
          offset: 0,
          hasMore: false,
          truncated: false,
        } as never;
      }
      if (path === "explorer:getSlice") return { sliceId: SAMPLE_CLAIM.sliceId, sections: { "decision-model": [] } } as never;
      return undefined;
    };

    const res = await renderEvidenceSsr({
      requestUrl: `https://onco.jlast.io/graph?node=${encodeURIComponent(`claim:${SAMPLE_CLAIM.key}`)}`,
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });

    expect(res.status).toBe(200);
    expect(res.ssrHit).toBe(true);
    expect(res.html).toContain(SAMPLE_CLAIM.statement.slice(0, 40));
    expect(called).toContain("explorer:getSlice");
    expect(searchCalls).toEqual([{ claimKey: SAMPLE_CLAIM.key, limit: 1 }]);
  });

  it("renders /claims?claim=* with only O(1) claimKey lookup and no broad searchClaims list scan during SSR", async () => {
    const searchCalls: Array<Record<string, unknown>> = [];
    const queryFn = async (path: string, args: Record<string, unknown>) => {
      if (path === "explorer:overview") return SAMPLE_OVERVIEW as never;
      if (path === "explorer:searchClaims") {
        searchCalls.push(args);
        return {
          items: [SAMPLE_CLAIM],
          totalMatched: 1,
          offset: 0,
          hasMore: false,
          truncated: false,
        } as never;
      }
      return undefined;
    };

    const res = await renderEvidenceSsr({
      requestUrl: `https://onco.jlast.io/claims?claim=${encodeURIComponent(SAMPLE_CLAIM.key)}`,
      template: TEMPLATE,
      convexUrl: "https://expert-gazelle-103.convex.cloud",
      queryFn,
    });

    expect(res.status).toBe(200);
    expect(res.ssrHit).toBe(true);
    expect(res.cacheControl).toContain("s-maxage=900");
    expect(res.html).toContain(SAMPLE_CLAIM.statement.slice(0, 40));
    expect(res.html).toContain(`rel="canonical" href="https://onco.jlast.io/claims?claim=${encodeURIComponent(SAMPLE_CLAIM.key)}"`);
    expect(searchCalls).toEqual([{ claimKey: SAMPLE_CLAIM.key, limit: 1 }]);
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

  it("redirects /ask and /ask/* permanently to /#getting-started", async () => {
    for (const url of ["/ask", "/ask?q=test", "/ask/anything"]) {
      const headers: Record<string, string> = {};
      const res = {
        statusCode: 0,
        setHeader(k: string, v: string) {
          headers[k.toLowerCase()] = v;
        },
        end() {},
      };
      await handler({ url, headers: { host: "onco.jlast.io" } } as never, res as never);
      expect(res.statusCode).toBe(308);
      expect(headers.location).toBe("/#getting-started");
    }
  });
});
