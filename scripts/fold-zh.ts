/**
 * Legacy helper: folded `tldrZh` exports from wave files into `src/data/i18n/zh.ts`.
 *
 * After the Phase 3 Convex cutover, Chinese TL;DRs live in Convex (`siteTranslations`, lang="zh")
 * and raw wave modules have been retired. When `src/data/i18n/zh.ts` is a facade, this script is a no-op.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const path = "src/data/i18n/zh.ts";
if (!existsSync(path)) {
  console.log("fold-zh: 0 entries added (translations live in Convex siteTranslations)");
  process.exit(0);
}
const z = readFileSync(path, "utf8");
if (!z.includes("\n};")) {
  console.log("fold-zh: 0 entries added (src/data/i18n/zh.ts is a Convex facade)");
  process.exit(0);
}
const WAVES: Record<string, string>[] = [];
const have = new Set([...z.matchAll(/^\s*(?:"([^"]+)"|([A-Za-z_$][\w$]*)):\s/mg)].map((m) => m[1] ?? m[2]));
let add = "";
for (const t of WAVES) for (const [k, v] of Object.entries(t)) if (!have.has(k)) { add += `  ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`; have.add(k); }
if (add) { const i = z.lastIndexOf("\n};"); writeFileSync(path, z.slice(0, i + 1) + add + z.slice(i + 1)); }
console.log(`fold-zh: ${add ? add.trimEnd().split("\n").length : 0} entries added`);
