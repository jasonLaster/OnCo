import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { getFunctionName } from "convex/server";
import { useQuery } from "convex/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  Funnel,
  INGEST_CSS,
  Ingest,
  QueueRowView,
  listArgs,
  type IngestSummary,
  type ListResult,
  type QueueItem,
} from "./Ingest";

vi.mock("convex/react", () => ({ useQuery: vi.fn() }));
const mocked = vi.mocked(useQuery);

const summary: IngestSummary = {
  queue: {
    total: 4200,
    byStatus: { pending: 2022, queued: 3, in_progress: 12, extracted: 1772, verified: 406 },
    byBucket: { "research-library": 40, "corpus-backlog": 1606, "trial-report": 416, extracted: 2178 },
    fullTextReady: 1500,
    pdfStored: 987,
    pendingFullText: 210,
    updatedAt: Date.UTC(2026, 11, 16, 21, 30),
    commit: "04c95a960b30b9091181d9e6daabda761f7e7319",
  },
  feedback: { open: 4, byStatus: { open: 4 } },
  ledger: {
    events: 50,
    kinds: { run: 20 },
    lastAt: "2026-12-16T20:00:00.000Z",
    waves: [{ wave: "2026-12-w31-pilot", pools: 6, lastAt: "2026-12-16T20:00:00.000Z" }],
  },
};
const item: QueueItem = {
  key: "pmid:31013172",
  pmid: "31013172",
  pmcid: "PMC6445678",
  doi: "10.1056/nejmoa1814447",
  title: "Adjuvant capecitabine in triple-negative breast cancer",
  journal: "N Engl J Med",
  year: 2019,
  sourceBucket: "research-library",
  priority: 100,
  status: "pending",
  hasFullText: true,
  hasPdf: false,
  articleCached: true,
  resultsCount: 0,
  claimsCount: 0,
  cancerHint: "breast",
  updatedAt: 1,
};
const done: QueueItem = {
  ...item,
  key: "pmid:111",
  pmid: "111",
  pmcid: undefined,
  doi: undefined,
  sourceBucket: "extracted",
  priority: 10,
  status: "verified",
  wave: "2026-12-w31-pilot",
  pool: "188",
  provider: "codex",
  model: "gpt-5",
  resultsCount: 4,
  claimsCount: 2,
  hasPdf: true,
};

function serve(pages: Record<string, ListResult>, head: IngestSummary | null | undefined = undefined) {
  mocked.mockImplementation(((ref: Parameters<typeof getFunctionName>[0], args: { cursor?: string | null }) => {
     const name = getFunctionName(ref);
    if (name === "ingestQueue:summary") return head;
    if (name === "ingestQueue:list") return pages[String(args.cursor ?? "first")];
    throw Error("unexpected query " + name);
  }) as never);
}

beforeEach(() => {
  mocked.mockReset();
});

describe("ingest filters", () => {
  it("maps the pills to one bounded query", () => {
    const base = { q: " ", status: "all" as const, bucket: "all" as const, fullText: false };
    expect(listArgs(base)).toEqual({ limit: 50 });
    expect(listArgs({ ...base, q: " NSCLC 2020 ", bucket: "trial-report" })).toEqual({
      limit: 50,
      q: "NSCLC 2020",
      sourceBucket: "trial-report",
    });
    expect(listArgs({ ...base, status: "ready" })).toEqual({ limit: 50, status: "pending", onlyFullText: true });
    expect(listArgs({ ...base, status: "verified", fullText: true })).toEqual({
      limit: 50,
      status: "verified",
      onlyFullText: true,
    });
  });
});

describe("ingest funnel", () => {
  it("shows every stage of the funnel, readiness and worker feedback", () => {
    const html = renderToStaticMarkup(<Funnel data={summary} />);
    for (const text of ["Pending", "Full-text ready", "In progress", "Extracted", "Verified", "Raw PDFs stored", "Open worker feedback"])
      expect(html).toContain(text);
    expect(html).toContain("<strong>2,022</strong>");
    expect(html).toContain("<strong>210</strong>");
    expect(html).toContain("<strong>987</strong>");
    expect(html).toContain("3 queued");
    expect(html).toContain("Latest wave <b>2026-12-w31-pilot</b>");
    expect(html).toContain("04c95a9");
  });
  it("says so when no wave is recent", () => {
    const html = renderToStaticMarkup(<Funnel data={{ ...summary, ledger: { ...summary.ledger, waves: [] } }} />);
    expect(html).toContain("No ingestion wave in the recent ledger");
  });
});

describe("queue rows", () => {
  it("links the public identifiers out and leaves results for papers that have some", () => {
    const html = renderToStaticMarkup(<QueueRowView item={item} />);
    expect(html).toContain('href="https://pubmed.ncbi.nlm.nih.gov/31013172/"');
    expect(html).toContain('href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6445678/"');
    expect(html).toContain('href="https://doi.org/10.1056/nejmoa1814447"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Research library");
    expect(html).toContain("Full text: stored");
    expect(html).toContain("Raw PDF: not stored");
    expect(html).not.toContain("Inspect results");
  });
  it("shows provenance, counts and an inspect link once extracted", () => {
    const html = renderToStaticMarkup(<QueueRowView item={done} />);
    expect(html).toContain("2026-12-w31-pilot");
    expect(html).toContain("pool 188");
    expect(html).toContain("codex · gpt-5");
    expect(html).toContain("4 results · 2 claims");
    expect(html).toContain('href="#/claims?q=111"');
    expect(html).toContain("Raw PDF: stored");
    expect(html).toContain(">Verified<");
  });
  it("never builds a link from an identifier of the wrong shape", () => {
    const html = renderToStaticMarkup(
      <QueueRowView item={{ ...item, pmid: "1/../x", pmcid: "javascript:1", doi: "nope" }} />,
    );
    expect(html).not.toContain("href=");
  });
});

describe("ingest page", () => {
  it("waits for the summary, then explains an empty queue", () => {
    serve({}, undefined);
    expect(renderToStaticMarkup(<Ingest />)).toContain('aria-label="Loading"');
    serve({}, null);
    const html = renderToStaticMarkup(<Ingest />);
    expect(html).toContain("The ingestion queue is empty");
    expect(html).toContain("ingest-queue-sync.ts");
    expect(html).not.toContain("Load more");
  });
  it("renders the filter bar, the queue and a Load more for the next cursor", () => {
    serve({ first: { items: [item, done], hasMore: true, nextCursor: "c1" } }, summary);
    const html = renderToStaticMarkup(<Ingest />);
    expect(html).toContain('placeholder="PMID, DOI, title, journal, pool, wave…"');
    for (const text of ["All", "Pending", "Full-text ready", "In progress", "Extracted", "Verified", "Research library", "Corpus backlog", "Trial reports", "Full-text only"])
      expect(html).toContain(text);
    expect(html).toContain("Adjuvant capecitabine in triple-negative breast cancer");
    expect(html).toContain("Load more");
    for (const column of ["Priority", "Paper", "Source", "Ready", "Status", "Provenance", "Results"]) expect(html).toContain(column);
    const lists = mocked.mock.calls.filter(([ref]) => getFunctionName(ref) === "ingestQueue:list");
    expect(lists[0]![1]).toEqual({ limit: 50, cursor: null });
  });
  it("names an empty result instead of leaving a blank table", () => {
    serve({ first: { items: [], hasMore: false, nextCursor: null } }, summary);
    expect(renderToStaticMarkup(<Ingest />)).toContain("No papers match these filters.");
  });
});

describe("ingest isolation", () => {
  it("subscribes to exactly the two queue queries and carries no remote assets", () => {
    const source = readFileSync(new URL("./Ingest.tsx", import.meta.url), "utf8");
    expect([...source.matchAll(/useQuery\(([^,)]+)/g)].map(m => m[1]).sort()).toEqual(["ingest.list", "ingest.summary"]);
    expect([...source.matchAll(/makeFunctionReference<[^(]*\("([^"]+)"\)/g)].map(m => m[1])).toEqual([
      "ingestQueue:summary",
      "ingestQueue:list",
    ]);
    expect(INGEST_CSS).not.toMatch(/url\s*\(|@import/);
    expect(source).not.toMatch(/useAction|useMutation|src\/data/);
  });
});
