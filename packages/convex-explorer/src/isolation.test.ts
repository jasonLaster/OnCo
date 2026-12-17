import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { getFunctionName } from "convex/server";
import { describe, expect, it } from "vitest";
import { api } from "./api";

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
  "getRevisionHistory",
];
const imports = new Set([
  "react",
  "react-dom/client",
  "react-dom/server",
  "convex/react",
  "convex/server",
  "lucide-react",
  "@fontsource-variable/public-sans",
  "vitest",
  "typescript",
  "node:fs",
  "node:url",
  "node:path",
]);

describe("Convex isolation", () => {
  it("references only public explorer queries and the read-only article action", () => {
    expect(Object.keys(api).sort()).toEqual([...expected, "getArticle"].sort());
    for (const ref of Object.keys(api) as (keyof typeof api)[])
      expect(getFunctionName(api[ref])).toBe(ref === "getArticle" ? "articles:getArticle" : "explorer:" + ref);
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
              expect(["ArticlePane.tsx", "SmartClaimSearch.tsx"]).toContain(name);
              expect(node.arguments[0]?.getText(file)).toBe(
                name === "ArticlePane.tsx" ? "api.getArticle" : "parseClaimQueryRef",
              );
            } else expect(fn, name).not.toMatch(
              /(?:^|\.)(?:fetch|query|action|mutation|useMutation|useAction|glob|readFileSync)$/,
            );
            if (fn === "useQuery") {
              const ref = node.arguments[0]?.getText(file);
              if (name === "Ingest.tsx") {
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
