import type { Stats } from "../api";
import { count } from "../format";
import type { IngestSummary } from "../Ingest";
import { ENTITY_KINDS, kindSlug } from "./entityModel";
import { entitiesHref, filterClaimsHref } from "./links";

export interface EvalSuiteSummary {
  id: string;
  name: string;
  family?: string;
  count?: number;
  testCount?: number;
}

export interface EntityGridItem {
  kind: string;
  slug: string;
  label: string;
  count: number;
  href: string;
}

/**
 * Display order for the 21 corpus entity kinds on the landing grid,
 * grouped from disease and biology through treatments, literature, and direction.
 */
export const ENTITY_GRID_ORDER: readonly string[] = [
  "cancer",
  "section",
  "technology",
  "target",
  "drug",
  "company",
  "institution",
  "pathway",
  "term",
  "trial",
  "pairing",
  "roadmap",
  "idea",
  "collection",
  "person",
  "bottleneck",
  "paper",
  "journal",
  "biomarker",
  "year",
  "protocol",
];

const ENTITY_GRID_LABELS: Record<string, string> = {
  cancer: "Cancers",
  section: "Fronts",
  technology: "Technologies",
  target: "Targets",
  drug: "Treatments & drugs",
  company: "Companies",
  institution: "Institutions",
  pathway: "Pathways",
  term: "Glossary",
  trial: "Trials",
  pairing: "Pairings",
  roadmap: "Roadmaps",
  idea: "Ideas",
  collection: "Collections",
  person: "People",
  bottleneck: "Bottlenecks",
  paper: "Papers",
  journal: "Journals",
  biomarker: "Biomarkers",
  year: "Years",
  protocol: "Care protocols",
};

export function buildEntityGrid(stats: Stats | null): EntityGridItem[] {
  const counts = new Map((stats?.entityCounts ?? []).map(c => [c.kind, c.count]));
  const knownMeta = new Map(ENTITY_KINDS.map(k => [k.kind, k]));
  const seen = new Set<string>();
  const out: EntityGridItem[] = [];

  for (const kind of ENTITY_GRID_ORDER) {
    const n = counts.get(kind);
    if (n == null) continue;
    seen.add(kind);
    const meta = knownMeta.get(kind);
    out.push({
      kind,
      slug: kindSlug(kind),
      label: ENTITY_GRID_LABELS[kind] ?? meta?.plural ?? kind,
      count: n,
      href: entitiesHref(kind),
    });
  }

  for (const { kind, count: n } of stats?.entityCounts ?? []) {
    if (seen.has(kind)) continue;
    const meta = knownMeta.get(kind);
    out.push({
      kind,
      slug: kindSlug(kind),
      label: ENTITY_GRID_LABELS[kind] ?? meta?.plural ?? kind,
      count: n,
      href: entitiesHref(kind),
    });
  }

  return out;
}

export interface PipelineMetric {
  value: string;
  label: string;
}

export interface PipelineChip {
  label: string;
  value?: string;
  href?: string;
}

export interface PipelineLink {
  label: string;
  href: string;
}

export interface PipelineRow {
  id: "ingestion" | "evidence" | "reasoning" | "decisions" | "evals";
  step: number;
  title: string;
  subtitle: string;
  summary: string;
  metrics: PipelineMetric[];
  chips?: PipelineChip[];
  links: PipelineLink[];
}

export function summariseEvals(catalog: readonly EvalSuiteSummary[] | null | undefined) {
  if (!catalog || catalog.length === 0) return null;
  const families = new Set<string>();
  let totalRuns = 0;
  let totalTests = 0;
  for (const suite of catalog) {
    if (suite.family) families.add(suite.family);
    if (typeof suite.count === "number") totalRuns += suite.count;
    if (typeof suite.testCount === "number") totalTests += suite.testCount;
  }
  return {
    suites: catalog.length,
    families: families.size,
    totalRuns,
    totalTests,
  };
}

export function buildPipelineRows(
  stats: Stats | null,
  ingestSummary?: IngestSummary | null,
  evalCatalog?: readonly EvalSuiteSummary[] | null,
): PipelineRow[] {
  const entityCount = (kind: string) => stats?.entityCounts.find(c => c.kind === kind)?.count ?? 0;
  const evidenceCount = (kind: string) => stats?.evidenceCounts.find(c => c.kind === kind)?.count ?? 0;

  const papersTotal = entityCount("paper");
  const fullTextPapers = stats?.fullTextPapers ?? 0;
  const queue = ingestSummary?.queue;

  const ingestionMetrics: PipelineMetric[] = [];
  if (stats) {
    ingestionMetrics.push({ value: count(papersTotal), label: "indexed papers (PMID & DOI)" });
    ingestionMetrics.push({ value: count(fullTextPapers), label: "papers read at full text" });
  }
  if (queue) {
    ingestionMetrics.push({
      value: count(queue.total),
      label: `tracked in queue (${count(queue.pdfStored)} PDFs stored)`,
    });
  }

  const facets = stats?.claimFacets;
  const evidenceChips: PipelineChip[] = [];
  if (facets) {
    if (facets.cancers.length) evidenceChips.push({ label: "cancers", value: count(facets.cancers.length) });
    if (facets.settings.length) evidenceChips.push({ label: "settings", value: count(facets.settings.length) });
    if (facets.subtypes.length) evidenceChips.push({ label: "subtypes", value: count(facets.subtypes.length) });
    if (facets.stages.length) evidenceChips.push({ label: "stages", value: count(facets.stages.length) });
    if (facets.endpoints.length) evidenceChips.push({ label: "endpoints", value: count(facets.endpoints.length) });
    if (facets.drugs.length) evidenceChips.push({ label: "drugs", value: count(facets.drugs.length) });
    if (facets.targets.length) evidenceChips.push({ label: "targets", value: count(facets.targets.length) });
  }

  const claimKinds = facets?.claimKinds ?? [];
  const translationCount = claimKinds.find(k => k.value === "translation")?.count ?? 0;
  const reasoningChips: PipelineChip[] = claimKinds.map(k => ({
    label: k.label,
    value: count(k.count),
    href: filterClaimsHref({ claimKind: k.value }),
  }));

  const slicesWithDecisions = stats ? stats.slices.filter(s => s.decisions > 0).length : 0;
  const modelInputs = evidenceCount("model-input");
  const consumers = evidenceCount("consumer");

  const evalSummary = summariseEvals(evalCatalog);

  return [
    {
      id: "ingestion",
      step: 1,
      title: "Ingestion",
      subtitle: "Read the papers",
      summary:
        "Indexes published oncology literature by PMID and DOI across study types: randomised trials, meta-analyses, observational cohorts, guidelines, and translational papers, with open-access full text and PDFs archived for verification.",
      metrics: ingestionMetrics,
      links: [
        { label: "All papers", href: entitiesHref("paper") },
        { label: "Full-text papers", href: entitiesHref("paper", { full: "1" }) },
        { label: "Randomised trials", href: entitiesHref("paper", { paperType: "rct" }) },
        { label: "Meta-analyses", href: entitiesHref("paper", { paperType: "meta-analysis" }) },
        { label: "Guidelines", href: entitiesHref("paper", { paperType: "guideline" }) },
        { label: "Ingest queue", href: "/ops/ingest" },
      ],
    },
    {
      id: "evidence",
      step: 2,
      title: "Evidence",
      subtitle: "Structure the results",
      summary:
        "Extracts reported outcomes (relative effects, survival and response rates, and adverse-event tables), ties every figure to its verbatim source sentence and cohort, and organises the schema across clinical settings, subtypes, stages, endpoints, drugs, and targets.",
      metrics: stats
        ? [
            { value: count(stats.totalPaperResults), label: "extracted results with source spans" },
            {
              value: count(stats.totalCohorts),
              label: `cohorts · ${count(stats.totalBindings)} bindings`,
            },
            {
              value: count(stats.totalConflicts),
              label: `source conflicts across ${count(stats.conflictPapers)} papers`,
            },
          ]
        : [],
      chips: evidenceChips,
      links: [
        { label: "Papers by results", href: entitiesHref("paper", { sort: "results" }) },
        { label: "Clinical trials", href: entitiesHref("trial") },
        { label: "Source conflicts", href: filterClaimsHref({ focus: "contested" }) },
        { label: "Evidence schema", href: "/ops/schema" },
        { label: "Data quality", href: "/ops/quality" },
      ],
    },
    {
      id: "reasoning",
      step: 3,
      title: "Reasoning",
      subtitle: "Turn results into claims",
      summary:
        "Compiles results into typed claims with supporting and disputing studies, writes down typed transferability assumptions when carrying an effect across clinical gaps, and keeps every defeater (open objection) attached to the claim.",
      metrics: stats
        ? [
            { value: count(stats.totalClaims), label: `claims across ${count(claimKinds.length || 7)} kinds` },
            {
              value: count(stats.totalDefeaters),
              label:
                stats.totalOpenDefeaters != null
                  ? `defeaters (${count(stats.totalOpenDefeaters)} open)`
                  : "recorded defeaters",
            },
            ...(translationCount > 0
              ? [{ value: count(translationCount), label: "translation claims with typed assumptions" }]
              : []),
          ]
        : [],
      chips: reasoningChips,
      links: [
        { label: "Claims ledger", href: "/claims" },
        { label: "Effect claims", href: filterClaimsHref({ claimKind: "effect" }) },
        { label: "Safety claims", href: filterClaimsHref({ claimKind: "safety" }) },
        { label: "Translation & assumptions", href: filterClaimsHref({ focus: "transfer" }) },
        { label: "Open objections", href: filterClaimsHref({ focus: "contested" }) },
        { label: "Argument graph", href: "/graph" },
      ],
    },
    {
      id: "decisions",
      step: 4,
      title: "Decisions",
      subtitle: "Weigh the options",
      summary:
        "Assembles claims, model inputs, and open doubts into structured clinical decision models by disease slice, mapping which situations each option applies to, head-to-head versus incomparable evidence, and the arguments for and against.",
      metrics: stats
        ? [
            {
              value: count(stats.totalDecisionModels),
              label: `decision models across ${count(slicesWithDecisions)} of ${count(stats.totalSlices)} slices`,
            },
            {
              value: count(modelInputs),
              label: `model inputs · ${count(consumers)} compiled consumers`,
            },
          ]
        : [],
      links: [
        { label: "Clinical decisions", href: "/decisions" },
        { label: "Residual TNBC", href: "/decisions/tnbc-residual" },
        { label: "Multiple myeloma", href: "/decisions/myeloma-treatment" },
        { label: "Claims in decisions", href: filterClaimsHref({ focus: "decisions" }) },
        { label: "Decision graph", href: "/graph" },
      ],
    },
    {
      id: "evals",
      step: 5,
      title: "Evals",
      subtitle: "Test the answers",
      summary:
        "Runs automated suites, safety probes, and clinical agent ablations against hand-checked answers: checking whether extracted figures match their source spans, whether certainty downgrades hold, and whether safety probes catch unsafe advice.",
      metrics: evalSummary
        ? [
            {
              value: count(evalSummary.suites),
              label: `eval suites across ${count(evalSummary.families)} families`,
            },
            {
              value: count(evalSummary.totalRuns),
              label: `archived runs · ${count(evalSummary.totalTests)} checked cases`,
            },
          ]
        : [],
      links: [
        { label: "Evaluation archive", href: "/evals" },
        { label: "Agent ablations", href: "/evals?suite=agent-ablation" },
        { label: "Eval reports", href: "/evals/reports" },
        { label: "Coverage", href: "/ops/coverage" },
      ],
    },
  ];
}

export type WalkthroughEndpointId = "os" | "dfs";
export type WalkthroughNodeId = "create-x" | "sysucc-001" | "geicam-ciboma" | "claim" | "translation" | "decision";

export interface WalkthroughTrialNode {
  id: "create-x" | "sysucc-001" | "geicam-ciboma";
  name: string;
  relation: "supports" | "disputes";
  relationLabel: "Supports" | "Disputes";
  cohortLabel: string;
  hr: number;
  ciLow: number;
  ciHigh: number;
  estimateText: string;
  pmid: string;
  paperId: string;
  detail: string;
  href: string;
}

export interface WalkthroughCertaintyStep {
  domain: string;
  delta: string;
  reason: string;
}

export interface WalkthroughEndpoint {
  id: WalkthroughEndpointId;
  label: string;
  question: string;
  claimKey: string;
  claimTitle: string;
  claimSubtitle: string;
  certaintyLabel: string;
  certaintyLevel: 1 | 2 | 3 | 4;
  claimDetail: string;
  claimHref: string;
  trials: readonly WalkthroughTrialNode[];
  certaintySteps: readonly WalkthroughCertaintyStep[];
}

export const WALKTHROUGH_TRANSLATION = {
  id: "translation" as const,
  kicker: "Translation",
  title: "Prior immunotherapy",
  subtitle: "Requires an assumption",
  detail:
    "CREATE-X predates neoadjuvant pembrolizumab (KEYNOTE-522). Carrying capecitabine's relative effect forward after immunotherapy relies on the untested effect-homogeneity assumption ratio-holds-after-io.",
  href: "/claims?claim=tnbc-residual%2Fcapecitabine-effect-carries-over-after-io",
};

export const WALKTHROUGH_DECISION = {
  id: "decision" as const,
  kicker: "Decision option",
  title: "Adjuvant capecitabine",
  subtitle: "Arguments for and against",
  detail:
    "Weighs CREATE-X survival and recurrence gains against GEICAM/CIBOMA's null result, 73.4% hand-foot syndrome in CREATE-X, and the open post-immunotherapy gap.",
  href: "/decisions/tnbc-residual",
};

/**
 * Source-verified walkthrough data for residual triple-negative breast cancer (capecitabine).
 * Every estimate and PMID matches the live Convex claims `tnbc-residual/capecitabine-os-residual-tnbc-without-io`,
 * `tnbc-residual/capecitabine-dfs-residual-tnbc-without-io`, and `tnbc-residual/capecitabine-effect-carries-over-after-io`.
 */
export const WALKTHROUGH_ENDPOINTS: Record<WalkthroughEndpointId, WalkthroughEndpoint> = {
  os: {
    id: "os",
    label: "Overall survival",
    question:
      "A patient had chemotherapy without immunotherapy. At surgery, the team still found triple-negative breast cancer. Does adding capecitabine after surgery help people in this group live longer?",
    claimKey: "tnbc-residual/capecitabine-os-residual-tnbc-without-io",
    claimTitle: "Lower hazard of death with capecitabine",
    claimSubtitle: "CREATE-X · Residual TNBC",
    certaintyLabel: "Very low certainty",
    certaintyLevel: 1,
    claimDetail:
      "CREATE-X comes closest because it required residual disease after neoadjuvant chemotherapy. Both broader trials have confidence intervals that include no overall survival difference.",
    claimHref: "/claims?claim=tnbc-residual%2Fcapecitabine-os-residual-tnbc-without-io",
    trials: [
      {
        id: "create-x",
        name: "CREATE-X",
        relation: "supports",
        relationLabel: "Supports",
        cohortLabel: "Triple-negative subgroup",
        hr: 0.52,
        ciLow: 0.3,
        ciHigh: 0.9,
        estimateText: "HR 0.52 · 95% CI 0.30 to 0.90",
        pmid: "28564564",
        paperId: "paper-create-x-adjuvant-capecitabine-nejm-2017",
        detail:
          "CREATE-X (PMID 28564564) enrolled HER2-negative residual invasive breast cancer after neoadjuvant chemotherapy. In the triple-negative subgroup, overall survival HR was 0.52 (95% CI 0.30 to 0.90).",
        href: "/entities/papers/paper-create-x-adjuvant-capecitabine-nejm-2017",
      },
      {
        id: "sysucc-001",
        name: "SYSUCC-001",
        relation: "supports",
        relationLabel: "Supports",
        cohortLabel: "10-year follow-up",
        hr: 0.67,
        ciLow: 0.45,
        ciHigh: 1.01,
        estimateText: "HR 0.67 · 95% CI 0.45 to 1.01",
        pmid: "41308674",
        paperId: "paper-yuan-metronomic-capecitabine-extended-adjuvant-chemotherapy-2025",
        detail:
          "SYSUCC-001 (PMID 41308674) tested one year of metronomic capecitabine mostly after upfront surgery. Post-hoc 10-year overall survival HR was 0.67 (95% CI 0.45 to 1.01), crossing no effect.",
        href: "/entities/papers/paper-yuan-metronomic-capecitabine-extended-adjuvant-chemotherapy-2025",
      },
      {
        id: "geicam-ciboma",
        name: "GEICAM/CIBOMA",
        relation: "disputes",
        relationLabel: "Disputes",
        cohortLabel: "Full trial",
        hr: 0.92,
        ciLow: 0.66,
        ciHigh: 1.28,
        estimateText: "HR 0.92 · 95% CI 0.66 to 1.28",
        pmid: "31804894",
        paperId: "paper-lluch-phase-iii-trial-adjuvant-capecitabine-2020",
        detail:
          "GEICAM/CIBOMA (PMID 31804894) tested extended adjuvant capecitabine in unselected early TNBC (705 of 876 had surgery first). Overall survival HR was 0.92 (95% CI 0.66 to 1.28).",
        href: "/entities/papers/paper-lluch-phase-iii-trial-adjuvant-capecitabine-2020",
      },
    ],
    certaintySteps: [
      {
        domain: "Starting grade",
        delta: "High",
        reason: "Evidence rests on three randomised phase 3 trials (CREATE-X, SYSUCC-001, GEICAM/CIBOMA).",
      },
      {
        domain: "Indirectness",
        delta: "-1",
        reason: "CREATE-X reports triple-negative disease as a subgroup; SYSUCC-001 and GEICAM/CIBOMA enrolled broader early TNBC populations mostly after upfront surgery.",
      },
      {
        domain: "Inconsistency",
        delta: "-1",
        reason: "GEICAM/CIBOMA found no overall survival benefit (HR 0.92, 95% CI 0.66 to 1.28), disputing CREATE-X.",
      },
      {
        domain: "Imprecision & analysis",
        delta: "-1",
        reason: "Wide confidence intervals (CREATE-X 0.30 to 0.90; SYSUCC-001 post-hoc 10-year update 0.45 to 1.01 reaching no effect).",
      },
    ],
  },
  dfs: {
    id: "dfs",
    label: "Disease-free survival",
    question:
      "A patient had chemotherapy without immunotherapy. At surgery, the team still found triple-negative breast cancer. Does adding capecitabine after surgery lower the hazard of recurrence or death?",
    claimKey: "tnbc-residual/capecitabine-dfs-residual-tnbc-without-io",
    claimTitle: "Lower hazard of recurrence with capecitabine",
    claimSubtitle: "CREATE-X · Residual TNBC",
    certaintyLabel: "Low certainty",
    certaintyLevel: 2,
    claimDetail:
      "CREATE-X and SYSUCC-001 both showed lower recurrence hazards, while GEICAM/CIBOMA found no clear difference overall (HR 0.82) or in its neoadjuvant subgroup (HR 1.006).",
    claimHref: "/claims?claim=tnbc-residual%2Fcapecitabine-dfs-residual-tnbc-without-io",
    trials: [
      {
        id: "create-x",
        name: "CREATE-X",
        relation: "supports",
        relationLabel: "Supports",
        cohortLabel: "Triple-negative subgroup",
        hr: 0.58,
        ciLow: 0.39,
        ciHigh: 0.87,
        estimateText: "HR 0.58 · 95% CI 0.39 to 0.87",
        pmid: "28564564",
        paperId: "paper-create-x-adjuvant-capecitabine-nejm-2017",
        detail:
          "CREATE-X (PMID 28564564) reported a disease-free survival HR of 0.58 (95% CI 0.39 to 0.87) in the triple-negative residual-disease subgroup.",
        href: "/entities/papers/paper-create-x-adjuvant-capecitabine-nejm-2017",
      },
      {
        id: "sysucc-001",
        name: "SYSUCC-001",
        relation: "supports",
        relationLabel: "Supports",
        cohortLabel: "10-year follow-up",
        hr: 0.61,
        ciLow: 0.43,
        ciHigh: 0.88,
        estimateText: "HR 0.61 · 95% CI 0.43 to 0.88",
        pmid: "41308674",
        paperId: "paper-yuan-metronomic-capecitabine-extended-adjuvant-chemotherapy-2025",
        detail:
          "SYSUCC-001 (PMID 41308674) post-hoc 10-year follow-up reported a disease-free survival HR of 0.61 (95% CI 0.43 to 0.88) in early-stage TNBC treated mostly after upfront surgery.",
        href: "/entities/papers/paper-yuan-metronomic-capecitabine-extended-adjuvant-chemotherapy-2025",
      },
      {
        id: "geicam-ciboma",
        name: "GEICAM/CIBOMA",
        relation: "disputes",
        relationLabel: "Disputes",
        cohortLabel: "Full trial (neoadj. HR 1.006)",
        hr: 0.82,
        ciLow: 0.63,
        ciHigh: 1.06,
        estimateText: "HR 0.82 · 95% CI 0.63 to 1.06",
        pmid: "31804894",
        paperId: "paper-lluch-phase-iii-trial-adjuvant-capecitabine-2020",
        detail:
          "GEICAM/CIBOMA (PMID 31804894) primary DFS HR was 0.82 (95% CI 0.63 to 1.06), and its exploratory neoadjuvant subgroup was HR 1.006 (95% CI 0.586 to 1.727).",
        href: "/entities/papers/paper-lluch-phase-iii-trial-adjuvant-capecitabine-2020",
      },
    ],
    certaintySteps: [
      {
        domain: "Starting grade",
        delta: "High",
        reason: "Evidence rests on three randomised phase 3 trials (CREATE-X, SYSUCC-001, GEICAM/CIBOMA).",
      },
      {
        domain: "Indirectness",
        delta: "-1",
        reason: "CREATE-X triple-negative results are a subgroup estimate; SYSUCC-001 and GEICAM/CIBOMA enrolled broader early TNBC cohorts without requiring residual disease.",
      },
      {
        domain: "Inconsistency",
        delta: "-1",
        reason: "GEICAM/CIBOMA did not reach significance overall (HR 0.82) or in its neoadjuvant subgroup (HR 1.006), contrasting with CREATE-X and SYSUCC-001.",
      },
    ],
  },
};
