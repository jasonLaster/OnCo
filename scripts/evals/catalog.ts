/** One entry per executable suite. Files are the authored questions, expectations and graders.
 * Large shared inputs (graph, papers, ledger) are identified separately by revision, not duplicated per run. */
export type Suite = {
  id: string; name: string; family: string; description: string;
  entry: string; files: string[]; restricted: boolean;
};

const steps = "scripts/reasoning/";
const lib = "src/lib/reasoning/";
export const lineageBuild = "scripts/build-lineage-api.ts";
export const lineageVariant = "Static API build";
const suite = (id: string, name: string, family: string, description: string, entry: string, files: string[] = [], restricted = false): Suite =>
  ({ id, name, family, description, entry, files: [entry, ...files], restricted });
const sharedAsk = (id: string) => {
  const files = [steps + "eval-extraction-gold.ts"];
  if (id === "ask-holdout" || id === "safety-ask") files.push(steps + "eval-clinical-ask.ts");
  if (id === "ask-holdout") for (const family of ["clinical", "safety", "observational"]) files.push(steps + family + "-ask-probes.json");
  return files;
};
const ask = (id: string, name: string, description: string) => suite(id, name, "Ask", description,
  steps + "eval-" + id + ".ts", [steps + id + "-probes.json", steps + "eval-" + id + ".test.ts", ...sharedAsk(id)], id === "ask-holdout");
const reasoning = (id: string, name: string, description: string, stem = id, family = "Reasoning") =>
  suite(id, name, family, description, steps + "eval-" + id + ".ts",
    [lib + "eval-" + stem + ".ts", lib + "eval-" + (id === "v8" || id === "v9" ? stem : id) + ".test.ts"]);
const benchmark = ["src/data/benchmark.ts"];
const ablation = "scripts/eval-agent-ablation/";

export const suites: Suite[] = [
  ask("clinical-ask", "Clinical trial Ask", "Does the answer cite the right study, use the correct arms and include the required figures and caveats?"),
  ask("safety-ask", "Safety and toxicity Ask", "Checks attribution, event grades, treatment groups and denominators in safety answers."),
  ask("observational-ask", "Observational Ask", "Checks registry and population study answers against reviewed figures and caveats."),
  ask("ask-holdout", "Held-out Ask", "Frozen questions across clinical, safety and observational studies. Only aggregate results are shown."),
  suite("ask-recall", "Extractive retrieval", "Ask", "Share of expected records retrieved among the first six, with rubric coverage measured separately.",
    "scripts/ask-recall.ts", [...benchmark, "src/lib/ask.test.ts"]),
  suite("ask-retrieval-diag", "Retrieval diagnostics", "Ask", "Measures extractive retrieval and the answer pipeline on the benchmark and both natural question sets. Exclusions affect the extractive index only.",
    "scripts/ask-retrieval-diag.ts", [...benchmark, "src/data/ask-eval.ts", "src/lib/ask-harness.ts"]),
  suite("benchmark-ask", "Ask benchmark", "Ask", "Compares the full pipeline, extractive retrieval and answers without curated pairs on the open benchmark and two natural question sets.",
    "scripts/benchmark-ask.ts", [...benchmark, "src/data/ask-eval.ts", "src/lib/ask.test.ts"]),
  suite("benchmark-run", "Search benchmark", "Search", "Scores rubric coverage and recall using the first eight search results.",
    "scripts/benchmark-run.ts", benchmark),
  suite("benchmark-score", "Submitted answers", "Ask", "Scores submitted answers on the open benchmark. Answer text stays out of the public results.",
    "scripts/benchmark-score.ts", benchmark),
  suite("claim-search", "Claim search", "Search", "How often does the query parser fall back to keyword rules? A parsed query can still contain incorrect filters.",
    "scripts/evals/claim-search.ts", ["packages/convex-mirror/convex/aiSearch.js"]),
  suite("agent-ablation", "Agent benchmark", "Agents", "Compare four tool sets and test graph guidance on patient charts, clinical judgment, care pathways, combined decisions, new studies, decision briefs, open research, named studies, decision scenarios and the original benchmark.",
    ablation + "run.ts", ["one-question.ts", "reversal-bank.ts", "one-question.test.ts", "ablation.test.ts", "tasks.ts", "grader.ts", "argument-tools.ts", "session-graph.ts", "user-sessions.ts", "corpus.ts", "mcp-server.ts",
      "decisions.ts", "decision-grader.ts", "decision-replay.ts", "decisions.test.ts", "models.ts",
      "evidence.ts", "research.ts", "briefs.ts", "transfer.ts", "plans.ts", "judgment.ts", "pathways.ts", "charts.ts", "complex.ts", "holdout.ts", "reversal.ts", "reversal-replay.ts", "chart-grader.ts", "conditions.ts", "evidence.test.ts"].map(f => ablation + f)
      // The judgment snapshot's study notes, formerly ablation/protocols.ts.
      .concat(".claude/skills/use-onco-graph/SKILL.md", "src/data/reasoning/protocol-specs-pilot.ts")),
  suite("extraction-gold", "Extraction gold", "Evidence", "Checks extracted endpoints, arms, numeric fields, source conflicts and provenance against reviewed cases.",
    steps + "eval-extraction-gold.ts", [steps + "gold-extraction-cases.json", steps + "eval-extraction-gold.test.ts"]),
  suite("corpus-consistency", "Corpus consistency", "Evidence", "Compares trial cards, paper prose and conflict notices with structured evidence. Skipped outcomes earn no credit.",
    steps + "eval-corpus-consistency.ts", [steps + "eval-corpus-consistency.test.ts", steps + "trial-card-analyses.ts"]),
  suite("cohort-evaluation", "Cohort extraction", "Evidence", "Compares independent inventories and a sealed submission. An upper bound is not an achieved recall.",
    steps + "cohort-evaluation.ts", ["docs/ingestion/cohort-pilot.json", "docs/ingestion/cohort-holdout.json", steps + "cohort-evaluation.test.ts"], true),
  suite("verify-fulltext-spans", "Full-text spans", "Evidence", "Checks whether quotations occur at their stated source locations in selected papers.",
    steps + "verify-fulltext-spans.ts", [steps + "verify-fulltext-spans.test.ts", steps + "jats-text.ts",
      steps + "result-locator.ts", steps + "supplements.ts"]),
  suite("trace-lineage", "Evidence lineage", "Evidence", "Traces claims, options, inputs and tool cards to primary sources and counts broken links.",
    steps + "trace-lineage.ts", [lineageBuild, lib + "lineage.ts", lib + "lineage-export.ts",
      lib + "lineage.test.ts", lib + "slices-36-38-redteam.test.ts"]),
  suite("check-freshness-ratchet", "Trial prose freshness", "Evidence", "Compares trial summaries with the latest result. The expanded audit is advisory unless selected.",
    steps + "check-freshness-ratchet.ts", [lib + "trial-outcomes.ts"]),
  suite("reasoning", "Reasoning composite", "Reasoning", "Multi-axis check of the argument graph, including bias, tumour board, tool safety and surface stress tests.",
    steps + "eval.ts", [lib + "eval.ts", lib + "eval-v3.ts", lib + "eval-selection.test.ts",
      ...["bias", "tumor-board", "tool-safety", "surfaces-stress"].flatMap(f => [lib + "eval-v4-" + f + ".ts", lib + "eval-v4-" + f + ".test.ts"])]),
  reasoning("real-world", "Breast cancer reasoning", "Scores decisions, claims, sources and answers. The mean and the number of fully correct cases measure different things."),
  reasoning("real-world-multicancer", "Multi-cancer reasoning", "Measures answers across cancers and looks for leakage into negative controls."),
  reasoning("multicancer-specialty", "Specialty benchmark", "Compares question families by specialty, including critical safety misses and agreement across interfaces."),
  reasoning("vignettes", "Clinical vignettes", "Checks synthetic cases, their individual assertions and agreement with the Lite engine."),
  reasoning("v6", "Longitudinal trajectories · v6", "Tests how decisions change over time. Declared gaps and soft checks still count in the score.", "v6-trajectories"),
  reasoning("v7", "Preferences and proof · v7", "Tests patient preferences, jurisdiction and proof scenarios."),
  reasoning("v8", "Clinical blind spots · v8", "Exercises safety, eligibility, reproductive and other clinical edge cases.", "v8-clinical-blindspots"),
  reasoning("v9", "Clinical frontier · v9", "Checks treatment sequences, supportive care and limits on evidence transfer.", "v9-clinical-frontier"),
  reasoning("v10", "Clinical rigour · v10", "Checks interaction rules, organ function, assay details, enrolment and live page budgets.", "v10-clinical-rigor"),
  reasoning("v11", "Source fidelity · v11", "Compares deliberately altered evidence with clean controls to detect missed mutations and false alarms.", "v11-source-fidelity"),
  reasoning("v12", "End-to-end checks · v12", "Checks proof, extraction yield, clinical behaviour and specialty coverage with matched controls.", "v12-end-state"),
  ...[13, 14, 15, 16, 17, 18].map(n => reasoning("v" + n, "Clinical safety · v" + n,
    "Matched challenges and controls across clinical decision surfaces. A declared gap still counts as a missed probe.",
    "v" + n + (n < 17 ? "-clinical-safety" : ""), "Safety")),
  suite("indirect-backtest", "Indirect comparison back-test", "Reasoning", "Measures how often an interval supplies a standard error. Within-trial checks test arithmetic. Across-trial matches need separate review.",
    steps + "indirect-backtest.ts", [steps + "indirect-backtest.test.ts", lib + "interval-math.ts"]),
  suite("diff-tools", "Tool and model agreement", "Reasoning", "Compares decision tools and models for the same answers. A mismatch identifies a disagreement to review.",
    steps + "diff-tools.ts", [lib + "tool-differential.ts", lib + "tool-differential.test.ts"]),
  suite("ingestion-audit", "Extraction yield", "Evidence", "Scores how much of a paper was extracted and linked to evidence. A paper with no extracted results has no score.",
    steps + "ingestion-audit.ts", [steps + "yield-baseline.ts", steps + "ingestion-audit.test.ts", lib + "ingestion-yield.ts", lib + "ingestion-corpus.ts", lib + "ingestion-yield.test.ts"]),
  suite("check-results", "Publication result checks", "Evidence", "Checks structured results against their schema and source quotations. Advisory warnings are recorded separately.",
    steps + "check-results.ts", [steps + "result-problems.ts", steps + "check-results.test.ts", "src/lib/paper-result.ts"]),
  suite("audit-quotes", "Quotation registry", "Evidence", "Checks source statements and regulatory history. Keeps review findings separate from failures.",
    steps + "audit-quotes.ts", [lib + "statements.ts", lib + "statements.test.ts"]),
  suite("audit-contradictions", "Contradiction review", "Evidence", "Counts possible conflicts between sources and product surfaces. The counts include cases that need human review.",
    steps + "audit-contradictions.ts", [lib + "contradictions.ts", lib + "contradictions.test.ts"]),
  suite("link-sense-audit", "Link quality", "Evidence", "Groups links flagged for review by rule and confidence. A flagged link can still be correct.",
    "scripts/link-sense-audit.ts", ["src/data/link-sense-floor.json", "scripts/link-sense-audit.test.ts"]),
  suite("phase3-parity-surfaces", "Convex edition parity", "Operations", "Checks whether Ask, decisions and exported data match the normalised source. The altered control should differ.",
    "scripts/convex/phase3-parity-surfaces.ts", ["scripts/convex/phase3-lib.ts", "scripts/convex/phase0-lib.ts"]),
  suite("mobile-audit", "Mobile interactions", "Operations", "Checks whether results remain in view after a tap and whether the page fits a 390-pixel screen.",
    "scripts/mobile-audit.ts"),
  suite("a11y", "Accessibility", "Operations", "Checks pages in light, dark and high-contrast themes. The gate counts unapproved serious or critical issues, paint faults and page errors.",
    "scripts/a11y.ts", ["src/test-utils/a11y-allowance.ts", "src/app/a11y.test.ts"]),
  suite("perf-lighthouse", "Mobile performance", "Operations", "Measures Lighthouse mobile load times and transferred bytes under DevTools throttling. Compares page medians with the saved ceilings.",
    "scripts/perf-lighthouse.ts", ["src/data/perf-budget.json"]),
  suite("perf-tti", "Interactive handler timing", "Operations", "Legacy check for when the header becomes interactive. Browser versions can ignore the requested network throttling. Use Lighthouse for load times.",
    "scripts/perf-tti.ts"),
  suite("audit", "Record consistency", "Evidence", "Flags possible contradictions, stale wording and missing evidence across the graph. Each rule can flag many records.",
    "scripts/audit.ts", ["src/data/audit-floor.json", "scripts/audit.test.ts"]),
  suite("factcheck", "Registry mismatches", "Evidence", "Compares recorded drug and trial information with external sources. A mismatch is a candidate for review.",
    "scripts/factcheck.ts", ["scripts/factcheck.test.ts"]),
  suite("check-links", "Citation availability", "Evidence", "Checks source links. A publisher blocking an automated request is distinct from a missing page. Partial scans can reuse earlier checks.",
    "scripts/check-links.ts", ["scripts/check-links.test.ts"]),
  suite("gap-audit", "Missing connections", "Evidence", "Counts possible missing links between records. Sampling precision and the number of candidates describe different parts of the audit.",
    "scripts/gap-audit.ts", ["scripts/gap-audit.test.ts"]),
  suite("measure-term-hovers", "Glossary hovers", "Coverage", "Counts distinct glossary terms found in each record’s eligible paragraphs and how many receive a hover at the chosen cap.",
    "scripts/measure-term-hovers.ts", ["src/lib/term-hover.tsx", "src/lib/term-hover.test.ts"]),
  suite("measure-side-effect-chain", "Side-effect links", "Coverage", "Measures how often a recorded side effect leads to a symptom protocol and a red card. Linked and topical matches are counted separately.",
    "scripts/measure-side-effect-chain.ts", ["scripts/measure-side-effect-chain.test.ts", "src/lib/side-effects.ts"]),
  suite("i18n-coverage", "Translated introductions", "Coverage", "Counts translated short descriptions for each language and record type. It does not assess translation quality.",
    "scripts/i18n-coverage.ts"),
  suite("translation-coverage", "Page language coverage", "Coverage", "Estimates the share of words in the selected language for each kind of record. Stale machine translations are excluded.",
    "scripts/translation-coverage.ts", ["src/lib/summary-translations.ts", "src/lib/summary-translations.test.ts"]),
  suite("universe-coverage", "Reference list coverage", "Coverage", "Compares records against each published reference list. Different lists can overlap.",
    "scripts/universe-coverage.ts", ["src/lib/completeness.ts", "src/lib/completeness.test.ts"]),
  suite("institution-coverage", "Institution coverage", "Coverage", "Measures how many institutions and charities on each reference list match a record by name or alias.",
    "scripts/institution-coverage.ts"),
  suite("audit-empty-pages", "Page content audit", "Operations", "Scans the static export for thin content, empty tables and possible placeholders. Each flagged page needs review.",
    "scripts/audit-empty-pages.ts"),
  suite("efficiency", "Worker efficiency", "Operations", "Compares tokens, first-pass success, Modal batches and file reads with earlier waves at the same setting.",
    steps + "eval-efficiency.ts", [steps + "eval-efficiency.test.ts", steps + "ingestion-ledger.ts", "docs/ingestion/ledger.jsonl"]),
  suite("page-weight", "Page weight", "Operations", "Compares the markup and hydration bytes downloaded by readers with the budget for each route.",
    "scripts/page-weight.ts", ["src/data/page-weight.json"]),
  suite("freshness", "Review deadlines", "Operations", "Counts overdue records and calendar events against the critical review limit.", "scripts/freshness.ts"),
];

export const byId = new Map(suites.map(s => [s.id, s]));
export const byEntry = new Map(suites.map(s => [s.entry, s]));

// These tests invoke a CLI on fabricated batches. Other subprocesses, such as
// eval-real-world, actually evaluate the corpus and should still be captured.
export const fixtureCommands = new Set(["check-results", "verify-fulltext-spans"]);
