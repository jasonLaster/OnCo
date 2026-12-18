/**
 * Is a change to the product, or to the data?
 *
 * A release reports both classes. A data-only job must still reject changes outside its scope.
 *
 *   data     a record's content, a generated artefact, a fetcher's output. It changes what the page says.
 *   product  anything that decides what a page shows, in what order, or what it is called. It changes the page.
 *
 * Decision routing under src/data and reader labels under src/lib/i18n are product.
 * Tests and documents are neither and never gate a deploy.
 *
 *   npx tsx scripts/change-class.ts <ref>..<ref>             exit 2 for product changes
 *   npx tsx scripts/change-class.ts <ref>..<ref> --report    report both classes, still fail on errors
 */
import { execFileSync } from "node:child_process";

export type ChangeClass = "product" | "data" | "neither";

/** Ordered: the first rule that matches decides, so the exceptions sit above the broad strokes. */
const RULES: Array<[RegExp, ChangeClass]> = [
  [/\.test\.tsx?$/, "neither"],
  [/^docs\//, "neither"],
  [/^(README|CHANGELOG|CONTRIBUTING|AGENTS|CODE_OF_CONDUCT|LICENCE|LICENSE)/, "neither"],
  [/^\.github\//, "neither"],
  [/^src\/lib\/i18n\//, "product"],          // every label a reader reads
  [/^src\/lib\/record-sections\.ts$/, "product"],
  [/^src\/lib\/(kinds|nav|seo|search-rank|kind-browser|tables|edge|timeline)/, "product"],
  [/^src\/(components|app)\//, "product"],
  // The only generated snapshot under src/lib: scripts/github-stars.ts writes the star count a bot refreshes
  // weekly. Only this path is data. Other config files can affect what a page shows.
  [/^src\/lib\/github-stars\.json$/, "data"],
  [/^src\/lib\//, "product"],                 // the rest of lib decides what renders
  // Tool routing and option eligibility decide which clinical cards a reader sees.
  [/^src\/data\/decision-tools\//, "product"],
  // A compiled aid's config words its questions and decides which cards it shows, and which aid it replaces.
  [/^src\/data\/compiled-tools\//, "product"],
  [/^src\/data\/reasoning\/[^/]+\/decision\.ts$/, "product"],
  [/^src\/data\//, "data"],
  [/^public\//, "data"],
  [/^scripts\//, "neither"],                  // a script is not shipped; what it writes is
  [/^package-lock\.json$/, "neither"],       // a lockfile follows package.json; the dependency change is the decision
  [/^(tsconfig|next\.config|vercel|eslint|vitest)/, "product"],
];

/**
 * `package.json` is two files in one. A dependency or a build setting changes what the site is; a line under
 * `scripts` adds a command. Compare the same commits as the diff, including on data-only CI jobs.
 */
function packageJsonClass(range: string): ChangeClass {
  const [base, head] = range.split("..");
  const read = (ref: string) => JSON.parse(execFileSync("git", ["show", `${ref}:package.json`], {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  }));
  try {
    const before = read(base);
    const after = read(head);
    delete before.scripts; delete after.scripts;
    return JSON.stringify(before) === JSON.stringify(after) ? "neither" : "product";
  } catch {
    return "product";   // cannot tell, so assume it matters
  }
}

export function classify(path: string, range = "origin/main..HEAD"): ChangeClass {
  if (path === "package.json") return packageJsonClass(range);
  for (const [re, c] of RULES) if (re.test(path)) return c;
  return "neither";
}

export function classifyRange(range: string): { product: string[]; data: string[]; neither: string[] } {
  // A move out of a product path counts as a deletion there too.
  const files = execFileSync("git", ["diff", "--name-only", "--no-renames", "-z", "--end-of-options", range, "--"], {
    encoding: "utf8", maxBuffer: 16 * 1024 * 1024,
  }).split("\0").filter(Boolean);
  const out = { product: [] as string[], data: [] as string[], neither: [] as string[] };
  for (const f of files) out[classify(f, range)].push(f);
  return out;
}

if (require.main === module) {
  const [range = "origin/main..HEAD", mode, ...extra] = process.argv.slice(2);
  if ((mode !== undefined && mode !== "--report") || extra.length) {
    throw new Error("usage: change-class.ts <base>..<head> [--report]");
  }
  const { product, data, neither } = classifyRange(range);
  console.log(`product ${product.length}  data ${data.length}  neither ${neither.length}   (${range})`);
  for (const f of product.slice(0, 40)) console.log("  product:", f);
  if (product.length > 40) console.log(`  ... and ${product.length - 40} more product files`);
  if (product.length && mode !== "--report") process.exitCode = 2;
}
