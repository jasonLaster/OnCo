import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// `convex` is installed by this package, not by the repository root, whose Vitest run also collects this file.
// The source scan below needs neither; only the function-name check does, so it is skipped when they are absent.
const convex = await import("convex/server").catch(() => null);
const explorerApi = convex ? (await import("./api")).api : null;

const root = fileURLToPath(new URL("./", import.meta.url));
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => resolve(entry.parentPath, entry.name).slice(root.length))
  .map(name => ({ name, source: readFileSync(resolve(root, name), "utf8") }));
const expected = [
  "overview",
  "searchEntities",
  "getEntity",
  "getPaperResults",
  "searchEvidence",
  "searchClaims",
  "getSlice",
  "getDecisionReport",
  "getRevisionHistory",
  "getTrialSpec",
];
const imports = new Set([
  "react",
  "react-dom/client",
  "react-dom/server",
  "convex/react",
  "convex/server",
  "lucide-react",
  // The claims filter menus.
  "@radix-ui/react-popover",
  "@fontsource-variable/public-sans",
  "@fontsource-variable/source-serif-4",
  "react-markdown",
  "remark-gfm",
  "remark-math",
  "rehype-katex",
  "katex/dist/katex.min.css",
  "vitest",
  "typescript",
  "node:fs",
  "node:url",
  "node:path",
]);

describe("Convex isolation", () => {
  it.skipIf(!convex)("references only public explorer queries, the read-only article action, and write-only feedback mutation", () => {
    const api = explorerApi!;
    expect(Object.keys(api).sort()).toEqual([...expected, "getArticle", "submitFeedback"].sort());
    for (const ref of Object.keys(api) as (keyof typeof api)[])
      expect(convex!.getFunctionName(api[ref])).toBe(
        ref === "getArticle" ? "articles:getArticle" : "explorer:" + ref,
      );
  });
  it("keeps every source file inside the package and free of corpus imports", () => {
    const subscriptions = new Set<string>();
    for (const { name, source } of files) {
      expect(name).toMatch(/\.(tsx?|css)$/);
      if (name.endsWith(".css")) {
        expect(source).not.toMatch(/@import|url\s*\(/);
        continue;
      }
      const file = ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true);
      function checkImport(spec: ts.Expression) {
        if (!ts.isStringLiteral(spec)) throw new Error("Dynamic import in " + name);
        const path = spec.text;
        expect(path, name).not.toMatch(/(?:^|\/)src\/(?:data|lib\/graph)\b|\.json(?:\b|$)/i);
        // The skill docs page renders the hosted skill file itself rather than a copy of it.
        if (name === "evidence/docsSkill.tsx" && path === "../../public/skill.md?raw") return;
        if (path.startsWith("."))
          expect(resolve(dirname(resolve(root, name)), path).startsWith(root), name).toBe(true);
        else expect(imports.has(path), path).toBe(true);
      }
      function visit(node: ts.Node) {
        if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier)
          checkImport(node.moduleSpecifier);
        if (ts.isCallExpression(node)) {
          const fn = node.expression.getText(file);
          if (node.expression.kind === ts.SyntaxKind.ImportKeyword || fn === "require")
            checkImport(node.arguments[0]!);
          if (!name.includes(".test.")) {
            if (fn === "useAction") {
              expect(["ArticlePane.tsx", "evidence/ArticleView.tsx", "evidence/EvalTraceDock.tsx", "SmartClaimSearch.tsx", "EvalRunPage.tsx", "review/main.tsx"]).toContain(name);
              expect(node.arguments[0]?.getText(file)).toBe(
                name === "ArticlePane.tsx" || name === "evidence/ArticleView.tsx"
                  ? "api.getArticle"
                  : name === "SmartClaimSearch.tsx"
                    ? "parseClaimQueryRef"
                    : "evalInspectRunResultsRef",
              );
            } else if (fn === "useMutation") {
              // Only the private, write-only reader feedback modal may invoke a Convex mutation.
              expect(name).toBe("evidence/ReaderFeedback.tsx");
              expect(node.arguments[0]?.getText(file)).toBe("api.submitFeedback");
            } else if (fn === "fetch" && name === "evidence/TrialSpecsExplorer.tsx") {
              // Static same-origin JSON indexes bundled under public/data/ (zero Convex read cost).
              expect(["INDEX_URL", "HELD_PAPER_URL"]).toContain(node.arguments[0]?.getText(file));
              expect(source).toContain('INDEX_URL = "/data/trial-specs-index.json"');
              expect(source).toContain('HELD_PAPER_URL = "/data/trial-specs-held-paper.json"');
            } else if (fn === "fetch" && name === "evidence/prototypeFeedback.ts") {
              // Static same-origin JSON assets bundled under public/data/ (zero Convex read cost).
              expect([
                '"/data/refutation-preview.json"',
                '"/data/paper-backfill/index.json"',
                "`/data/paper-backfill/b-${bucket}.json`",
              ]).toContain(node.arguments[0]?.getText(file));
            } else if (fn === "fetch" && (name === "answerClient.ts" || name === "WrittenAnswer.tsx")) {
              // The model-written answer on Ask: a POST body, so the question stays out of addresses and caches.
              expect(node.arguments[0]?.getText(file)).toBe("endpoint");
              if (name === "answerClient.ts") expect(node.arguments[1]?.getText(file)).toContain('method: "POST"');
            } else expect(fn, name).not.toMatch(
              /(?:^|\.)(?:fetch|query|action|mutation|useMutation|useAction|glob|readFileSync)$/,
            );
            if (fn === "useQuery" || fn === "usePaginatedQuery") {
              const ref = node.arguments[0]?.getText(file);
              if (name === "Ops.tsx") {
                expect(fn).toBe("useQuery");
                expect(["dashboard", "summaryDashboard", "ingestSummaryQuery", "convexDashboard"]).toContain(ref);
                expect(source).toContain('("ops:dashboard")');
                if (ref === "dashboard") {
                  expect(node.arguments[1]?.getText(file)).toBe("{ curves: true, refreshHour }");
                } else if (ref === "summaryDashboard") {
                  expect(node.arguments[1]?.getText(file)).toBe('needsSummary ? { days } : "skip"');
                } else if (ref === "convexDashboard") {
                  expect(source).toContain('("opsConvex:dashboard")');
                  expect(node.arguments[1]?.getText(file)).toBe('section === "overview" || section === "compute" ? {} : "skip"');
                } else {
                  expect(source).toContain('("ingestQueue:summary")');
                  expect(node.arguments[1]?.getText(file)).toBe('needsIngestSummary ? {} : "skip"');
                }
              } else if (name === "Research.tsx") {
                expect(fn).toBe("useQuery");
                expect(ref).toBe("researchBoard");
                expect(source).toContain('("researchBoard:current")');
                expect(node.arguments[1]?.getText(file)).toBe("{}");
              } else if (name === "review/main.tsx") {
                expect(fn === "useQuery" ? ["evals.catalog", "evals.detail", "evals.inputs", "evals.history"] : ["evals.history"]).toContain(ref);
              } else if (name === "Evals.tsx") {
                expect(fn === "useQuery" ? ["evals.catalog", "evals.detail", "evals.inputs"] : ["evals.history", "evals.cases", "evals.checks"]).toContain(ref);
              } else if (name === "EvalRunPage.tsx") {
                expect(fn === "useQuery" ? ["evals.detail", "evals.inputs"] : ["evals.cases"]).toContain(ref);
              } else if (name === "BriefRepeats.tsx" || name === "SkillReview.tsx") {
                expect(fn).toBe("useQuery");
                expect(ref).toBe("evals.detail");
              } else if (name === "Ingest.tsx") {
                expect(["ingest.summary", "ingest.list"]).toContain(ref);
              } else {
                expect(ref).toMatch(/^api\.\w+$/);
                subscriptions.add(ref!.slice(4));
              }
            }
          }
        }
        ts.forEachChild(node, visit);
      }
      visit(file);
    }
    expect([...subscriptions].sort()).toEqual([...expected].sort());
  });
});
