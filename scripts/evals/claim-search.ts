/** Fixed comparison set from docs/ops/reviews/2026-12-17-trace-and-feedback-review.md.
 * This deliberately invokes the configured gateway. No model is called during backfill. */
import { recordEval } from "./capture";
import { parseArgs } from "node:util";

export const questions = [
  "overall survival with pembrolizumab in triple-negative breast cancer",
  "grade 3 or higher neutropenia rates for trastuzumab deruxtecan",
  "ctDNA minimal residual disease predicting relapse in colorectal cancer after surgery",
  "hazard ratio for progression-free survival in EGFR-mutant NSCLC with osimertinib",
  "HPV vaccine effectiveness against CIN2+ in Africa",
];

async function main() {
  const { values } = parseArgs({ options: { url: { type: "string" }, repeats: { type: "string", default: "3" }, json: { type: "boolean" } } });
  const origin = values.url || process.env.CONVEX_URL;
  const repeats = Number(values.repeats);
  if (!origin || !Number.isSafeInteger(repeats) || repeats < 1 || repeats > 20) throw Error("Supply --url and 1 to 20 repeats");
  const results = [];
  for (let i = 1; i <= repeats; i++) {
    for (const [index, question] of questions.entries()) {
      const at = performance.now(), id = "q" + (index + 1) + "-" + i;
      try {
        const response = await fetch(new URL("/api/action", origin), { method: "POST", signal: AbortSignal.timeout(30000),
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ path: "aiSearch:parseClaimQuery", args: { query: question } }) });
        const body = await response.json();
        if (body.status !== "success" || !["ai-gateway", "fallback"].includes(body.value?.mode)) throw Error("Bad response");
        const { mode, filters, model } = body.value;
        results.push({ id, question, mode, filters, model, ms: Math.round(performance.now() - at) });
      } catch {
        results.push({ id, question, mode: "error", ms: Math.round(performance.now() - at) });
        process.exitCode = 1;
      }
    }
  }
  recordEval({ results });
  if (values.json) console.log(JSON.stringify({ results }));
  else console.log(results.filter(x => x.mode === "ai-gateway").length + "/" + results.length + " gateway responses");
}

if (process.argv[1]?.endsWith("/claim-search.ts")) main().catch(error => { console.error(error); process.exitCode = 1; });
