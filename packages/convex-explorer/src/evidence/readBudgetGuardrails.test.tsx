import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api, type OverviewData } from "../api";
import type { TrialSpecIndexPayload } from "./trialSpecsModel";

const mockUseQuery = vi.fn();
vi.mock("convex/react", () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

import { EntitiesDirectory, entityDirectoryQueryArgs } from "./EntitiesDirectory";
import { EvidenceApp } from "./EvidenceApp";
import { LandingPage } from "./LandingPage";
import { TrialSpecsExplorer, buildTrialSpecChips } from "./TrialSpecsExplorer";
import { parseEntitiesParams } from "./entityModel";
import { filterAndCountTrialSpecs, parseTrialSpecsParams } from "./trialSpecsModel";

const readRel = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

function parseSource(rel: string): ts.SourceFile {
  return ts.createSourceFile(rel, readRel(rel), ts.ScriptTarget.Latest, true);
}

function findFunctionNode(sourceFile: ts.SourceFile, name: string): ts.FunctionDeclaration {
  let found: ts.FunctionDeclaration | undefined;
  const visit = (node: ts.Node) => {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) {
      found = node;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  if (!found) throw new Error(`Function ${name} not found in ${sourceFile.fileName}`);
  return found;
}

function collectCalls(root: ts.Node, sourceFile: ts.SourceFile, fnName: string): ts.CallExpression[] {
  const calls: ts.CallExpression[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && node.expression.getText(sourceFile) === fnName) {
      calls.push(node);
    }
    ts.forEachChild(node, visit);
  };
  visit(root);
  return calls;
}

const SAMPLE_OVERVIEW: OverviewData = {
  stats: {
    commit: "56bda1ab2bb9d70371fccf8657d2d6de00f5cd30",
    syncedAt: "2026-12-23T00:00:00Z",
    editionSeq: 67,
    editionManifestSha256: "abc123",
    editionContentSha256: "def456",
    totalEntities: 18500,
    totalEdges: 92000,
    totalEvidenceRows: 21000,
    totalPaperResults: 19400,
    totalClaims: 14200,
    totalDefeaters: 4100,
    totalOpenDefeaters: 1200,
    totalBindings: 3200,
    totalCohorts: 890,
    totalDecisionModels: 34,
    totalSlices: 12,
    totalConflicts: 410,
    conflictPapers: 120,
    fullTextPapers: 1800,
    entityCounts: [
      { kind: "trial", count: 7287 },
      { kind: "paper", count: 6100 },
      { kind: "drug", count: 1420 },
      { kind: "cancer", count: 310 },
      { kind: "target", count: 520 },
    ],
    evidenceCounts: [
      { kind: "paper-result", count: 19400 },
      { kind: "claim", count: 14200 },
    ],
    slices: [],
    claimFacets: {
      cancers: [{ value: "nsclc", label: "Non-small-cell lung cancer", count: 1200 }],
      subtypes: [],
      settings: [],
      stages: [],
      rcb: [],
      drugs: [{ value: "trastuzumab-deruxtecan", label: "Trastuzumab deruxtecan", count: 320 }],
      targets: [{ value: "trop2", label: "TROP2", count: 180 }],
      payloads: [],
      endpoints: [],
      claimKinds: [],
    },
  },
  tip: { seq: 67, inFlight: null, published: 67 },
  editions: [],
};

const FIXTURE_TRIAL_SPECS: TrialSpecIndexPayload = {
  version: 1,
  generatedAt: "2026-12-23",
  totalTrialsInCorpus: 7287,
  releasableCount: 3,
  noSpecCount: 135,
  unlandableCount: 39,
  cancerLabels: {
    nsclc: "Non-small-cell lung cancer",
    breast: "Breast cancer",
  },
  entries: [
    {
      id: "trial-stated-match",
      nct: "NCT00000001",
      label: "STATED-MATCH",
      name: "Randomized NSCLC trial with stated ECOG and CrCl",
      cancers: ["nsclc"],
      phase: "3",
      status: "recruiting",
      ak: "randomized-protocol",
      gs: "trial-eligibility",
      w: "wave01",
      amin: 18,
      ecog: 2,
      crcl: 40,
      cv: 12,
      mv: 2,
    },
    {
      id: "trial-strict-mismatch",
      nct: "NCT00000002",
      label: "STRICT-MISMATCH",
      name: "Trial requiring ECOG 0 and CrCl >= 60",
      cancers: ["nsclc"],
      phase: "2",
      status: "recruiting",
      ak: "single-arm-protocol",
      gs: "trial-eligibility",
      w: "wave01",
      amin: 18,
      ecog: 0,
      crcl: 60,
      cv: 8,
      mv: 1,
    },
    {
      id: "trial-not-stated",
      nct: "NCT00000003",
      label: "UNSTATED-LIMITS",
      name: "Trial without stated ECOG or CrCl limits",
      cancers: ["breast"],
      phase: "2",
      status: "completed",
      ak: "single-arm-protocol",
      gs: "trial-eligibility",
      w: "wave02",
      amin: 18,
      cv: 4,
      mv: 0,
    },
    {
      id: "trial-withheld",
      nct: "NCT00000004",
      label: "WITHHELD-ECOG",
      name: "Trial with withheld ECOG value",
      cancers: ["nsclc"],
      phase: "3",
      status: "recruiting",
      ak: "randomized-protocol",
      gs: "trial-eligibility",
      w: "wave01",
      amin: 18,
      crcl: 45,
      wh: ["ecog"],
      cv: 6,
      mv: 2,
    },
  ],
};

describe("Explorer read-budget & route-contract guardrails", () => {
  beforeEach(() => {
    mockUseQuery.mockReset();
    mockUseQuery.mockReturnValue(undefined);
  });

  describe("Landing / EntitySearchBox read budget", () => {
    it("fires 0 entity search queries on initial mount (all search queries pass 'skip')", () => {
      renderToStaticMarkup(<LandingPage overview={SAMPLE_OVERVIEW} onNavigate={() => {}} />);

      const entitySearchCalls = mockUseQuery.mock.calls.filter(([ref]) => ref === api.searchEntities);
      expect(entitySearchCalls.length).toBeGreaterThan(0);
      for (const [, args] of entitySearchCalls) {
        expect(args).toBe("skip");
      }

      const activeClaimOrEvidenceSearches = mockUseQuery.mock.calls.filter(
        ([ref, args]) => (ref === api.searchClaims || ref === api.searchEvidence) && args !== "skip",
      );
      expect(activeClaimOrEvidenceSearches).toEqual([]);
    });

    it("defers prefetch until focus/input and issues at most 1 consolidated live searchEntities query", () => {
      const sourceFile = parseSource("./LandingPage.tsx");
      const fn = findFunctionNode(sourceFile, "EntitySearchBox");
      const useQueryCalls = collectCalls(fn, sourceFile, "useQuery");
      const entityCalls = useQueryCalls.filter(c => c.arguments[0]?.getText(sourceFile) === "api.searchEntities");

      // Expect 1 deferred prefetch call + 1 consolidated live search call (never 4 per-kind live searches).
      expect(entityCalls.length).toBeLessThanOrEqual(2);

      const liveSearchCalls = entityCalls.filter(c => /\bq\s*:/.test(c.arguments[1]?.getText(sourceFile) ?? ""));
      expect(liveSearchCalls.length).toBe(1);
      expect(liveSearchCalls[0]!.arguments[1]?.getText(sourceFile)).toContain('"skip"');

      const prefetchCalls = entityCalls.filter(c => /\bentityIds\s*:/.test(c.arguments[1]?.getText(sourceFile) ?? ""));
      expect(prefetchCalls.length).toBeLessThanOrEqual(1);
      for (const call of prefetchCalls) {
        const argText = call.arguments[1]?.getText(sourceFile) ?? "";
        expect(argText).toContain("interacted");
        expect(argText).toContain('"skip"');
      }
    });

    it("never subscribes to or prefetches evals:catalog on Landing (/) or / SSR", () => {
      const html = renderToStaticMarkup(<LandingPage overview={SAMPLE_OVERVIEW} onNavigate={() => {}} />);

      // Every useQuery call on initial LandingPage mount must be skipped (0 live Convex reads on /).
      expect(mockUseQuery.mock.calls.length).toBeGreaterThan(0);
      for (const [, args] of mockUseQuery.mock.calls) {
        expect(args).toBe("skip");
      }

      // Evals pipeline row stays informative and linked to /evals without showing a loading placeholder.
      expect(html).toContain('href="/evals"');
      expect(html).toContain("Live suites");
      expect(html).not.toContain("Live from Convex");

      // Static source guardrails: neither LandingPage.tsx nor ssr/render.tsx may reference evals:catalog.
      const landingSource = readRel("./LandingPage.tsx");
      expect(landingSource).not.toContain("evals:catalog");
      expect(landingSource).not.toContain("evalsCatalogQuery");

      const ssrSource = readRel("../../ssr/render.tsx");
      expect(ssrSource).not.toContain("evals:catalog");
    });
  });

  describe("/entities/trials & /trials zero-extra-read guardrails", () => {
    const protocolFilterQueries = [
      "ecog=1",
      "crcl=45",
      "ecog=1&crcl=45",
      "age=72",
      "lvef=55",
      "cns=excluded",
      "hepatic=A",
      "pulmonary=excluded",
      "operability=unresectable",
      "biomarker=EGFR",
      "cancer=nsclc",
      "spec=audited",
      "authority=randomized-protocol",
      "passage=cns",
      "gate=1",
      "unstated=1",
    ];

    it.each(protocolFilterQueries)(
      "/entities/trials?%s sets trialSpecMode=true and listArgs='skip'",
      qs => {
        const state = parseEntitiesParams(new URLSearchParams(qs));
        const args = entityDirectoryQueryArgs("trial", state);
        expect(args.trialSpecMode).toBe(true);
        expect(args.listArgs).toBe("skip");
        expect(args.payloadArgs).toBe("skip");
      },
    );

    it("/entities/trials with active eligibility filters passes 'skip' to every Convex useQuery", () => {
      const state = parseEntitiesParams(new URLSearchParams("ecog=1&crcl=45"));
      renderToStaticMarkup(
        <EntitiesDirectory
          stats={SAMPLE_OVERVIEW.stats}
          activeKind="trial"
          state={state}
          onNavigate={() => {}}
          initialTrialSpecsIndex={FIXTURE_TRIAL_SPECS}
        />,
      );

      for (const [, args] of mockUseQuery.mock.calls) {
        expect(args).toBe("skip");
      }
    });

    it("/trials list browsing fires 0 Convex useQuery calls directly and skips all shell queries", () => {
      renderToStaticMarkup(
        <TrialSpecsExplorer
          params={new URLSearchParams("ecog=1")}
          onNavigate={() => {}}
          initialIndex={FIXTURE_TRIAL_SPECS}
        />,
      );
      expect(mockUseQuery).not.toHaveBeenCalled();

      mockUseQuery.mockReset();
      renderToStaticMarkup(<EvidenceApp initialUrl="https://onco.jlast.io/trials?ecog=1" />);
      for (const [, args] of mockUseQuery.mock.calls) {
        expect(args).toBe("skip");
      }
    });
  });

  describe("TrialSpecs clinical safety & removable 'Not stated' chip contract", () => {
    it("defaults includeNotStated to false, excludes Not-stated trials by default, and orders stated matches before withheld", () => {
      const defaultState = parseTrialSpecsParams(new URLSearchParams());
      expect(defaultState.includeNotStated).toBe(false);

      const filteredState = parseTrialSpecsParams(new URLSearchParams("ecog=1&crcl=45"));
      expect(filteredState.includeNotStated).toBe(false);

      const defaultRes = filterAndCountTrialSpecs(
        FIXTURE_TRIAL_SPECS.entries,
        filteredState,
        FIXTURE_TRIAL_SPECS.cancerLabels,
      );
      expect(defaultRes.items.map(i => [i.entry.id, i.matchKind])).toEqual([
        ["trial-stated-match", "matched"],
        ["trial-withheld", "withheld"],
      ]);
      expect(defaultRes.notStatedHiddenCount).toBe(1);
      expect(defaultRes.notStatedShownCount).toBe(0);

      const optedInState = parseTrialSpecsParams(new URLSearchParams("ecog=1&crcl=45&unstated=1"));
      expect(optedInState.includeNotStated).toBe(true);
      const optedInRes = filterAndCountTrialSpecs(
        FIXTURE_TRIAL_SPECS.entries,
        optedInState,
        FIXTURE_TRIAL_SPECS.cancerLabels,
      );
      expect(optedInRes.items.map(i => [i.entry.id, i.matchKind])).toEqual([
        ["trial-stated-match", "matched"],
        ["trial-withheld", "withheld"],
        ["trial-not-stated", "not-stated"],
      ]);
      expect(optedInRes.notStatedShownCount).toBe(1);
    });

    it("renders the removable 'Including \"Not stated\"' chip when unstated=1 and omits it by default", () => {
      const onUpdate = vi.fn();

      const defaultChips = buildTrialSpecChips(
        parseTrialSpecsParams(new URLSearchParams("ecog=1")),
        FIXTURE_TRIAL_SPECS.cancerLabels,
        onUpdate,
      );
      expect(defaultChips.find(c => c.key === "unstated")).toBeUndefined();

      const unstatedChips = buildTrialSpecChips(
        parseTrialSpecsParams(new URLSearchParams("ecog=1&unstated=1")),
        FIXTURE_TRIAL_SPECS.cancerLabels,
        onUpdate,
      );
      const chip = unstatedChips.find(c => c.key === "unstated");
      expect(chip).toBeDefined();
      expect(chip?.text).toBe('Including "Not stated"');
      chip?.onClear();
      expect(onUpdate).toHaveBeenCalledWith({ unstated: undefined });
    });
  });

  describe("Search input debouncing guardrails", () => {
    it("debounces Landing EntitySearchBox and ArgumentGraphSearchBox queries with useDebounced", () => {
      const sourceFile = parseSource("./LandingPage.tsx");

      const useDebouncedFn = findFunctionNode(sourceFile, "useDebounced");
      expect(collectCalls(useDebouncedFn, sourceFile, "setTimeout").length).toBeGreaterThan(0);
      expect(collectCalls(useDebouncedFn, sourceFile, "clearTimeout").length).toBeGreaterThan(0);

      for (const boxName of ["EntitySearchBox", "ArgumentGraphSearchBox"]) {
        const boxFn = findFunctionNode(sourceFile, boxName);
        const debouncedCalls = collectCalls(boxFn, sourceFile, "useDebounced");
        expect(debouncedCalls.length, `${boxName} must debounce search input`).toBeGreaterThan(0);
      }
    });

    it("debounces EntitiesDirectory and ClaimsListHead search inputs instead of firing synchronous per-keystroke queries", () => {
      const cases = [
        { file: "./EntitiesDirectory.tsx", fn: "EntitiesDirectory", updater: "updateDirectory" },
        { file: "./Ledger.tsx", fn: "ClaimsListHead", updater: "setFilter" },
      ] as const;

      for (const { file, fn, updater } of cases) {
        const sourceFile = parseSource(file);
        const componentFn = findFunctionNode(sourceFile, fn);

        let searchOnChange: ts.Node | undefined;
        const visit = (node: ts.Node) => {
          if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(sourceFile) === "input") {
            const props = node.attributes.properties;
            const isSearch = props.some(
              p =>
                ts.isJsxAttribute(p) &&
                p.name.getText(sourceFile) === "type" &&
                p.initializer?.getText(sourceFile) === '"search"',
            );
            if (isSearch) {
              const onChangeAttr = props.find(
                p => ts.isJsxAttribute(p) && p.name.getText(sourceFile) === "onChange",
              );
              if (onChangeAttr) searchOnChange = onChangeAttr;
            }
          }
          ts.forEachChild(node, visit);
        };
        visit(componentFn);

        expect(searchOnChange, `${fn} search input onChange`).toBeDefined();
        const setTimeouts = collectCalls(searchOnChange!, sourceFile, "setTimeout");
        const clearTimeouts = collectCalls(searchOnChange!, sourceFile, "clearTimeout");
        expect(setTimeouts.length, `${fn} onChange must schedule setTimeout`).toBeGreaterThan(0);
        expect(clearTimeouts.length, `${fn} onChange must clear previous debounce timer`).toBeGreaterThan(0);

        // Verify the non-empty query update happens inside the setTimeout callback, not synchronously.
        const deferredUpdaterCalls = setTimeouts.flatMap(t => collectCalls(t, sourceFile, updater));
        expect(deferredUpdaterCalls.length, `${fn} must defer ${updater} inside setTimeout`).toBeGreaterThan(0);
        expect(deferredUpdaterCalls[0]!.getText(sourceFile)).toContain("q:");
      }
    });
  });
});
