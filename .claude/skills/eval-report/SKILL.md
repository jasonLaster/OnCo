---
name: eval-report
description: Generate and publish a structured OnCo evaluation report on Convex Explorer (/evals/reports/<slug>) from completed eval runs and Convex receipts, with charts, verbatim arm-by-arm examples, and direct links to every run and individual case.
---

# Generate and Publish an OnCo Eval Report

Use this skill after completing one or more verified OnCo evaluation runs (archived in production Convex with a clean commit and receipt key) to publish a structured report on `onco.jlast.io/evals/reports/<slug>`.

## Inputs to gather first

Before writing a single word of the report, inspect the raw run artifacts (`results.json` or Convex receipt detail) for every run you will cite:

1. **Run metadata**: suite (`agent-ablation`), set (`holdout`, `complex`, `plans`, etc.), exact 64-char Convex run key, model, blinded judge model, git commit SHA, date, and error count.
2. **Verified aggregate metrics per arm**: overall pass, reasoning/answer pass, citation pass, evidence-link score, total rubric checks passed, total tool calls, and empty lookup counts. Never invent, round inconsistently, or extrapolate a metric.
3. **Complete per-case pass/fail matrix**: exact case `id`, `title`, `category`, and per-arm outcome (`pass`, `fail`, or `citation-only` when all reasoning checks passed and only a citation was missed) for every case in the run.
4. **Verbatim arm-by-arm excerpts**: pick 1–2 representative cases (prefer locked unseen holdout cases where arms clearly separate) and verify every quoted passage is an **exact verbatim substring** of `result` in `results.json` (using ellipses `…` only when joining non-adjacent verbatim sentences, never paraphrasing inside quotation marks).

Quick verification script pattern:

```bash
node -e '
const fs = require("fs");
const d = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
console.log(d.summary.table);
for (const id of [...new Set(d.results.map(r => r.id))]) {
  const rows = d.results.filter(r => r.id === id);
  console.log(id, rows[0].title, rows.map(r => `${r.arm}:${r.grade.overallPass?"P":"F"}(c:${r.grade.citationPass?1:0})`).join(" "));
}
' /path/to/results.json
```

## Report structure and editorial rules

Every report appended to `EVAL_REPORTS` in `packages/convex-explorer/src/evalReportsData.ts` should follow the `EvalReport` schema and these editorial standards:

1. **Direct links everywhere**:
   - Link every referenced eval run using `evalRunHref(set, runKey)`.
   - Link every referenced individual case — in KPI footnotes, mechanism cards, walkthrough headers, and the full case-by-case matrix — using `evalRunHref(set, runKey, caseId)`.
2. **Lead with signal, not process history**:
   - Do **not** narrate internal prompt/skill iteration logs (`v1 → v2 → v3` trial-and-error).
   - Instead, explain **how the winning setup works and why it outperforms baselines** (concrete mechanisms grounded in the active skill/tool design and supported by run metrics and linked cases).
3. **Explain benchmark validity**:
   - State clearly what the eval tests, how it avoids ceiling saturation or prompt leakage, and which split (if any) was held out unseen.
4. **Show all arms side by side on the same case**:
   - Include at least 1–2 full 5-arm walkthroughs (`bare`, `paper-rag`, `entities`, `full-graph`, `guided-graph`) with exact pass/fail pills, check counts, call/empty counts, citation counts, missed fields, verbatim quotes, and a concise explanation of why each arm passed or missed.
5. **Preserve caveats and provenance**:
   - Explicitly note the model, judge, synthetic chart scope, repeat count, any single-run or cross-model caveats, and the exact git commit SHA.

## Where to add the new report

1. Open `packages/convex-explorer/src/evalReportsData.ts`.
2. Increment `number` (e.g., `2`, `3`, …) and choose a short, descriptive, URL-safe `slug` (e.g., `opus-cross-model-holdout`).
3. Add the new `EvalReport` entry to `EVAL_REPORTS`.
   - The Reports index (`/evals/reports`) automatically sorts newest-first by `number`.
   - The report page (`/evals/reports/<slug>`) automatically renders the hero, linked run chips, KPI strip, benchmark comparison, responsive SVG grouped bar chart (computed directly from `armScores`), complete scoreboard, mechanism cards, interactive 5-arm verbatim case walkthroughs, clickable case-by-case matrix, and caveats footer.
   - Keep `packages/convex-explorer/src/` free of `src/data`, `.json`, or disallowed Convex imports (enforced by `isolation.test.ts`).

## Verify, integrate, and publish

Run checks inside your isolated worktree (`packages/convex-explorer`):

```bash
cd packages/convex-explorer
npx vitest run src/router.test.ts src/isolation.test.ts src/Evals.test.tsx src/EvalReports.test.tsx
npm run build
```

Then integrate and deploy:

1. Add or update assertions in `packages/convex-explorer/src/EvalReports.test.tsx` confirming the new report slug renders its key figures, verbatim excerpts, and direct run + case links.
2. Fetch `fork/main`, rebase if needed, rerun tests + `npm run build`, commit cleanly, and push to `fork/main` and your branch.
   - Note: `.claude/` is gitignored, so if you also edit a skill under `.claude/skills/`, stage it with `git add -f`.
3. Stage `packages/convex-explorer` into a clean temp directory (excluding `node_modules`, `dist`, `.vercel`), write `public/build-id.txt` with `git rev-parse HEAD`, and deploy with `--build-env VITE_CONVEX_URL=https://expert-gazelle-103.convex.cloud` (so production Explorer connects to the hosted Convex deployment instead of falling back to `http://127.0.0.1:3210`), without touching `.vercel/` or running `vercel link`:

```bash
STAGE=$(mktemp -d)
cp -R packages/convex-explorer/. "$STAGE/"
rm -rf "$STAGE/node_modules" "$STAGE/dist" "$STAGE/.vercel"
mkdir -p "$STAGE/public"
git rev-parse HEAD > "$STAGE/public/build-id.txt"
vercel deploy "$STAGE" --prod --yes --archive=tgz --project onco-explorer --scope jlasters-projects --build-env VITE_CONVEX_URL=https://expert-gazelle-103.convex.cloud
rm -rf "$STAGE"
```

4. Verify live before reporting success:
   - `curl -fsS https://onco.jlast.io/build-id.txt` matches `git rev-parse HEAD` and `git ls-remote fork refs/heads/main`.
   - HTTP 200 on `https://onco.jlast.io/evals/reports` and `https://onco.jlast.io/evals/reports/<slug>`.
   - Inspect the live JS bundle served by `onco.jlast.io` to confirm the new report slug and run keys are present.
