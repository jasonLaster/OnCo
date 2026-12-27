import { DOCS_HTML_HEADINGS, type DocSectionHeading } from "./docsHtml";
import { INGESTION_BACKFILL_HEADINGS } from "./docsBackfill";
import { SCHEMA_DOC_TITLE, SCHEMA_HEADINGS } from "./docsSchema";
import {
  SCHEMA_ENTITIES_HEADINGS,
  SCHEMA_ENTITIES_TITLE,
  SCHEMA_POPULATIONS_HEADINGS,
  SCHEMA_POPULATIONS_TITLE,
  SCHEMA_REASONING_HEADINGS,
  SCHEMA_REASONING_TITLE,
  SCHEMA_RESULTS_HEADINGS,
  SCHEMA_RESULTS_TITLE,
} from "./docsSchemaSubpages";
import { SKILL_DOC_TITLE, SKILL_HEADINGS } from "./docsSkill";
import {
  EVAL_REPORT_SKILL_HEADINGS,
  EVAL_REPORT_SKILL_TITLE,
  INGEST_SKILL_HEADINGS,
  INGEST_SKILL_TITLE,
  MCP_SKILL_HEADINGS,
  MCP_SKILL_TITLE,
  SKILLS_OVERVIEW_HEADINGS,
  SKILLS_OVERVIEW_TITLE,
} from "./docsSkills";

export const DOCS_COMMIT = "36f4e04d4";
export const DOCS_FULL_COMMIT = "36f4e04d47e05e76a63b8727974ad7c6ec5d7f08";
export const DOCS_MEASURED_AT = "056486323";
export const DOCS_REPO_URL = "https://github.com/jasonLaster/OnCo";

export function docsBlobUrl(path: string, anchor?: string): string {
  return `${DOCS_REPO_URL}/blob/${DOCS_FULL_COMMIT}/${path}${anchor ? `#${anchor}` : ""}`;
}

export interface DocPageMeta {
  readonly slug: string;
  readonly source: string;
  readonly title: string;
  readonly summary: string;
  readonly sections: readonly DocSectionHeading[];
  /** Where the source link points when the page is not pinned to DOCS_COMMIT. */
  readonly sourceHref?: string;
  /** Optional folder grouping in the docs sidebar and index. */
  readonly folder?: "skills" | "schema";
  /** True for evergreen pages that do not carry a commit/count pin banner. */
  readonly evergreen?: boolean;
}

export const ARCHITECTURE_HEADINGS: readonly DocSectionHeading[] = [
  { id: "the-five-parts", label: "The five parts" },
  { id: "walkthrough", label: "Walkthrough: the question and the papers" },
  { id: "from-quote-to-paper-result", label: "From a quote to a PaperResult" },
  { id: "mapping-with-result-binding", label: "Mapping it with a ResultBinding" },
  { id: "building-the-argument-graph", label: "Claims, assumptions, and defeaters" },
  { id: "reasoning-kernel", label: "Grading certainty deterministically" },
  { id: "decision-compiler", label: "Archived: compiling into a browser card" },
  { id: "go-deeper", label: "Go deeper" },
];

export const DOCS_PAGES: readonly DocPageMeta[] = [
  {
    slug: "architecture",
    source: "docs/ARCHITECTURE.md",
    title: "OnCo architecture",
    summary:
      "The map: sources, ingestion, the argument graph, the reasoning kernel and the surfaces that read them, with the measured size of each part.",
    sections: ARCHITECTURE_HEADINGS,
  },
  {
    slug: "schema",
    source: "src/lib/schema.ts",
    title: SCHEMA_DOC_TITLE,
    summary:
      "The data model in plain language and exact fields: records, trials, paper results, evidence links, claims, decision models and editions.",
    sections: SCHEMA_HEADINGS,
    folder: "schema",
    evergreen: true,
  },
  {
    slug: "schema/entities",
    source: "src/lib/kinds.ts",
    title: SCHEMA_ENTITIES_TITLE,
    summary:
      "Enumerated entity constants with exact counts: entity kinds, statuses, relationship arrays, target roles, specificities and care protocol vocabularies.",
    sections: SCHEMA_ENTITIES_HEADINGS,
    folder: "schema",
    evergreen: true,
  },
  {
    slug: "schema/populations",
    source: "src/lib/reasoning/situation/dimensions.ts",
    title: SCHEMA_POPULATIONS_TITLE,
    summary:
      "Enumerated population, cohort and subgroup constants with counts, plus a searchable catalogue of all Situation dimensions and values.",
    sections: SCHEMA_POPULATIONS_HEADINGS,
    folder: "schema",
    evergreen: true,
  },
  {
    slug: "schema/results-and-endpoints",
    source: "src/lib/paper-result.ts",
    title: SCHEMA_RESULTS_TITLE,
    summary:
      "Enumerated PaperResult kinds, time origins, interval scales and every canonical endpoint grouped by endpoint family.",
    sections: SCHEMA_RESULTS_HEADINGS,
    folder: "schema",
    evergreen: true,
  },
  {
    slug: "schema/claims-and-reasoning",
    source: "src/lib/reasoning/argument-schema.ts",
    title: SCHEMA_REASONING_TITLE,
    summary:
      "Enumerated claim kinds, evidence-line inferences, transferability assumptions, defeater kinds/statuses, composition codes and decision card tones.",
    sections: SCHEMA_REASONING_HEADINGS,
    folder: "schema",
    evergreen: true,
  },
  {
    slug: "ingestion",
    source: "docs/INGESTION.md",
    title: "Ingestion",
    summary:
      "How article XML and open-access supplements become verified result rows, structured backfill fields and reusable sidecars, provenance logs and archives.",
    sections: [...(DOCS_HTML_HEADINGS["ingestion"] ?? []), ...INGESTION_BACKFILL_HEADINGS],
  },
  {
    slug: "argument-graph",
    source: "docs/REASONING.md",
    title: "The argument graph",
    summary:
      "The records that connect a reported result to a claim and a decision option: bindings, cohorts, evidence lines, typed assumptions, defeaters and decision models.",
    sections: DOCS_HTML_HEADINGS["argument-graph"] ?? [],
  },
  {
    slug: "kernel",
    source: "docs/KERNEL.md",
    title: "The reasoning kernel",
    summary:
      "The deterministic program that reads the graph: applicability gaps, doubts, certainty grades, three-valued eligibility, head-to-head comparison and safety gates.",
    sections: DOCS_HTML_HEADINGS["kernel"] ?? [],
  },
  {
    slug: "compiler",
    source: "docs/KERNEL.md",
    title: "The decision compiler (archived)",
    summary:
      "Historical design note (removed from this fork on 27 December 2026): how decision models were compiled into interactive browser aids; decision models remain in the graph and kernel.",
    sections: DOCS_HTML_HEADINGS["compiler"] ?? [],
  },
  {
    slug: "explorer",
    source: "docs/convex/EXPLORER.md",
    title: "How the Explorer reads Convex",
    summary:
      "The Explorer's public Convex queries, the limit on each, what its totals count and the tests that keep the client isolated.",
    sections: DOCS_HTML_HEADINGS["explorer"] ?? [],
  },
  {
    slug: "evals",
    source: "docs/evals/README.md",
    title: "Evaluation registry",
    summary:
      "Every evaluation command, its fixture, the floor it enforces and what it misses. Floors only rise.",
    sections: DOCS_HTML_HEADINGS["evals"] ?? [],
  },
  {
    slug: "skills",
    source: "packages/convex-explorer/src/evidence/docsSkills.tsx",
    title: SKILLS_OVERVIEW_TITLE,
    summary:
      "Playbooks for using OnCo: trace evidence with an agent, call the public MCP API, ingest a paper or publish an evaluation report.",
    sections: SKILLS_OVERVIEW_HEADINGS,
    folder: "skills",
    evergreen: true,
  },
  {
    slug: "skills/use-onco-graph",
    source: "packages/convex-explorer/public/skill.md",
    sourceHref: "/skill.md",
    title: SKILL_DOC_TITLE,
    summary:
      "Connect an AI agent to the public evidence tools, check a whole regimen for safety steps and trial fit, and verify a draft answer before sending it.",
    sections: SKILL_HEADINGS,
    folder: "skills",
    evergreen: true,
  },
  {
    slug: "skills/mcp",
    source: "https://onco.jlast.io/mcp",
    sourceHref: "https://onco.jlast.io/mcp",
    title: MCP_SKILL_TITLE,
    summary:
      "Connect Claude Code, another MCP client or curl to the public MCP endpoint with no API key, and inspect every tool parameter.",
    sections: MCP_SKILL_HEADINGS,
    folder: "skills",
    evergreen: true,
  },
  {
    slug: "skills/ingest-paper",
    source: ".claude/skills/ingest-oncology-article/SKILL.md",
    title: INGEST_SKILL_TITLE,
    summary:
      "Resolve identifiers, verify verbatim quotes, extract results in order, bind claims and defeaters, and review endpoint labels.",
    sections: INGEST_SKILL_HEADINGS,
    folder: "skills",
    evergreen: true,
  },
  {
    slug: "skills/eval-report",
    source: ".claude/skills/eval-report/SKILL.md",
    title: EVAL_REPORT_SKILL_TITLE,
    summary:
      "Gather verified run metrics and verbatim excerpts, apply editorial rules, add an Explorer report and run the build checks.",
    sections: EVAL_REPORT_SKILL_HEADINGS,
    folder: "skills",
    evergreen: true,
  },
];

export function findDocPage(slug: string): DocPageMeta | undefined {
  const normalized =
    slug === "skill"
      ? "skills/use-onco-graph"
      : slug === "backfill"
        ? "ingestion"
        : slug;
  return DOCS_PAGES.find(page => page.slug === normalized);
}

export const GRADE_CLAIM_PSEUDOCODE = `def grade_claim(claim, graph):
    # 1. Pick the starting tier from the strongest primary study design
    start = "high" if has_randomized_trial(claim) else "low"
    tier = start
    lowered = set()  # no GRADE domain is ever counted twice
    ledger = []

    # 2. Check each GRADE domain once
    for domain in ("risk-of-bias", "indirectness", "inconsistency", "imprecision"):
        if has_concern(claim, domain, graph) and domain not in lowered:
            tier = step_down(tier)  # high -> moderate -> low -> very-low
            lowered.add(domain)
            ledger.append({"domain": domain, "steps": -1, "reason": reason})

    # 3. A translation claim takes the strongest route, bounded by its premises
    for premise in claim.premises:
        premise_tier = weaker_of(premise_tier, grade_claim(premise, graph)["tier"])

    return {"start": start, "tier": tier, "ledger": ledger}  # no LLM, no belief %`;

export const RUN_PROGRAM_PSEUDOCODE = `# Branch string for capecitabine in tnbc-after-chemotherapy: "dmmmdmdmmmmm"
#   m = inside branch  |  d = disqualifies  |  o = leaves dimension open
def run_program(branch_rel, selected_button_indices):
    saw_open = False
    for idx in selected_button_indices:
        code = branch_rel[idx]
        if code == "d":
            return "ineligible"  # one contradiction rules it out
        if code == "o":
            saw_open = True      # wait for missing test result
    return "undetermined" if saw_open else "applies"`;

const CREATE_X_ABSTRACT_QUOTE =
  "Among patients with triple-negative disease, the rate of disease-free survival was 69.8% in the capecitabine group versus 56.1% in the control group (hazard ratio for recurrence, second cancer, or death, 0.58; 95% CI, 0.39 to 0.87), and the overall survival rate was 78.8% versus 70.3% (hazard ratio for death, 0.52; 95% CI, 0.30 to 0.90).";

const RESIDUAL_PATHOLOGIC_RESPONSE = [
  "rcb-i",
  "rcb-ii",
  "rcb-iii",
  "residual-class-not-stated",
];

const TNBC_BASE_SITUATION = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["post-neoadjuvant"],
  pathologicResponse: RESIDUAL_PATHOLOGIC_RESPONSE,
};

const STAGE_NOTE =
  "The trial enrolled by stage before neoadjuvant treatment and did not report this subgroup by stage; stage I disease is included.";

const DEFEATER_STATEMENT =
  "No randomized trial has tested adjuvant capecitabine after neoadjuvant pembrolizumab; retrospective cohorts where prior pembrolizumab was absent, unrecorded, or unspecified show mixed overall survival estimates across settings.";

export interface CodeSourceLink {
  readonly label: string;
  readonly href: string;
}

export interface WalkthroughRecordBlock {
  readonly title: string;
  readonly sources: readonly CodeSourceLink[];
  readonly code: string;
}

export interface GradeLedgerRow {
  readonly domain: string;
  readonly steps: number;
  readonly reason: string;
  readonly status?: string;
}

export const WALKTHROUGH_DATA = {
  quote: {
    citation: "Masuda et al., N Engl J Med 2017",
    sectionLabel: "Abstract (verbatim source span)",
    identifiers: ["PMID 28564564", "DOI 10.1056/NEJMoa1612645", "section: abstract"],
    text: CREATE_X_ABSTRACT_QUOTE,
    verifiedNumbers: ["0.52", "0.30", "0.90", "78.8%", "70.3%"],
  },
  paperResult: {
    title: "PaperResult · create-x-os-hr-tnbc",
    sources: [
      {
        label: "paper-results-tnbc-residual-2026-12.json",
        href: docsBlobUrl("src/data/paper-results-tnbc-residual-2026-12.json", "L181-L209"),
      },
      {
        label: "paper-result.ts",
        href: docsBlobUrl("src/lib/paper-result.ts", "L19-L72"),
      },
    ],
    code: JSON.stringify({
      kind: "relative-effect",
      measure: "hazard-ratio",
      id: "create-x-os-hr-tnbc",
      cohort: "create-x-tnbc",
      timeOrigin: "not-stated",
      endpoint: "Overall survival",
      endpointType: "clinical",
      population:
        "Patients with triple-negative residual invasive breast cancer after neoadjuvant chemotherapy (CREATE-X subgroup)",
      groupBasis: "assigned-treatment",
      subgroup: {
        definition: "Triple-negative disease (definition and size not given in the abstract)",
        basis: "measured-characteristic",
        containedIn: "create-x-itt",
        formedAt: "before-randomization",
      },
      group: "Capecitabine",
      referenceGroup: "Control (standard postsurgical treatment without capecitabine)",
      estimate: 0.52,
      confidenceInterval: {
        levelPercent: 95,
        lower: 0.3,
        upper: 0.9,
      },
      source: {
        section: "abstract",
        text: CREATE_X_ABSTRACT_QUOTE,
      },
    }),
  } satisfies WalkthroughRecordBlock,
  resultBinding: {
    title: "ResultBinding · mapping create-x-os-hr-tnbc into Situation",
    sources: [
      {
        label: "tnbc-residual/bindings.ts",
        href: docsBlobUrl("src/data/reasoning/tnbc-residual/bindings.ts", "L29-L85"),
      },
      {
        label: "situation.ts",
        href: docsBlobUrl("src/lib/reasoning/situation.ts"),
      },
    ],
    code: JSON.stringify({
      result: "create-x-os-hr-tnbc",
      population: {
        cancer: "breast-cancer",
        receptorStatus: ["triple-negative"],
        phase: ["post-neoadjuvant"],
        pathologicResponse: RESIDUAL_PATHOLOGIC_RESPONSE,
        neoadjuvantImmunotherapy: ["not-given"],
      },
      endpoint: "overall-survival",
      intervention: ["capecitabine"],
      comparator: [],
      comparatorKind: "observation",
    }),
  } satisfies WalkthroughRecordBlock,
  directClaim: {
    title: "Direct effect Claim · capecitabine-os-residual-tnbc-without-io",
    sources: [
      {
        label: "claims-capecitabine.ts",
        href: docsBlobUrl("src/data/reasoning/tnbc-residual/claims-capecitabine.ts", "L39-L55"),
      },
      {
        label: "tnbc-residual/situations.ts",
        href: docsBlobUrl("src/data/reasoning/tnbc-residual/situations.ts", "L13-L29"),
      },
    ],
    code: JSON.stringify({
      id: "capecitabine-os-residual-tnbc-without-io",
      kind: "effect",
      statement:
        "Without neoadjuvant immunotherapy, adjuvant capecitabine for residual triple-negative breast cancer lowered the hazard of death versus observation in the CREATE-X triple-negative subgroup (hazard ratio 0.52, 95% CI 0.30 to 0.90), while GEICAM/CIBOMA found no overall survival benefit in its broader early triple-negative population.",
      situation: {
        ...TNBC_BASE_SITUATION,
        neoadjuvantImmunotherapy: ["not-given"],
      },
      outcome: {
        endpoint: "overall-survival",
      },
      intervention: ["capecitabine"],
      evidence: [
        {
          result: "create-x-os-hr-tnbc",
          direction: "supports",
          inference: "randomized-subgroup",
          applicability: {
            clinicalStage: STAGE_NOTE,
            subgroup:
              "CREATE-X reports triple-negative disease as a subgroup and the paper does not state that it was prespecified; the estimate is a subgroup estimate, read as such.",
          },
        },
        {
          result: "sysucc-001-os-hr-fas-10y",
          direction: "supports",
          inference: "randomized-comparison",
          applicability: {
            clinicalStage: "SYSUCC-001 enrolled early-stage disease, stage I included.",
            phase:
              "SYSUCC-001 enrolled mostly after upfront surgery; a minority had neoadjuvant treatment, and the result is not split by phase.",
            pathologicResponse:
              "Most SYSUCC-001 patients had no neoadjuvant treatment, so most have no pathologic response to classify.",
            imprecise:
              "The interval reaches 1.01: compatible with no effect on survival at 10 years.",
            analysis: "The 10-year update is a post-hoc follow-up of the full analysis set.",
          },
        },
        {
          result: "geicam-ciboma-os-hr-itt",
          direction: "disputes",
          inference: "randomized-comparison",
          applicability: {
            clinicalStage: STAGE_NOTE,
            phase:
              "GEICAM/CIBOMA enrolled after neoadjuvant or adjuvant chemotherapy; this estimate counts both.",
            pathologicResponse:
              "The result does not restrict response at surgery; 705 of 876 patients had surgery first.",
          },
        },
      ],
    }),
  } satisfies WalkthroughRecordBlock,
  translationClaim: {
    title: "Translation Claim · capecitabine-effect-carries-over-after-io",
    sources: [
      {
        label: "claims-capecitabine.ts",
        href: docsBlobUrl("src/data/reasoning/tnbc-residual/claims-capecitabine.ts", "L149-L189"),
      },
      {
        label: "claims-absence.ts",
        href: docsBlobUrl("src/data/reasoning/tnbc-residual/claims-absence.ts", "L35-L49"),
      },
    ],
    code: JSON.stringify({
      id: "capecitabine-effect-carries-over-after-io",
      kind: "translation",
      statement:
        "After neoadjuvant pembrolizumab, capecitabine's survival benefit is extrapolated from trials without immunotherapy: CREATE-X reported an overall survival hazard ratio of 0.52 without immunotherapy, while retrospective cohorts where neoadjuvant pembrolizumab was absent, unrecorded, or unspecified show mixed overall survival estimates (Strahan hazard ratio 0.66 and Henan adjusted hazard ratio 0.44 favouring capecitabine, versus inconclusive intervals in Tavares overall survival hazard ratio 0.70 and Colombian matched overall survival hazard ratio 0.79).",
      situation: {
        ...TNBC_BASE_SITUATION,
        neoadjuvantImmunotherapy: ["given"],
      },
      outcome: {
        endpoint: "overall-survival",
      },
      intervention: ["capecitabine"],
      premises: [
        "capecitabine-os-residual-tnbc-without-io",
        "capecitabine-dfs-residual-tnbc-without-io",
        "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab",
      ],
      assumptions: [
        {
          id: "ratio-holds-after-io",
          kind: "effect-homogeneity",
          statement:
            "Capecitabine's relative effect measured after chemotherapy alone holds after chemotherapy with pembrolizumab, and alongside or after adjuvant pembrolizumab. No randomized result tests this; the effect could be smaller, the same, or larger, and the slice holds nothing that decides which.",
          from: [
            "capecitabine-os-residual-tnbc-without-io",
            "capecitabine-dfs-residual-tnbc-without-io",
          ],
          bridges: ["neoadjuvantImmunotherapy"],
          carries: "relative-effect",
          failsTo: "no-effect",
          untestedPer: "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab",
        },
        {
          id: "dfs-benefit-points-to-survival",
          kind: "endpoint-equivalence",
          statement:
            "The disease-free survival premise is read for the direction of capecitabine's effect on survival only: a lower hazard of recurrence, second cancer or death is taken to point the same way as the overall survival ratio, not to give its size.",
          from: ["capecitabine-dfs-residual-tnbc-without-io"],
          bridges: ["endpoint"],
          carries: "direction-only",
          failsTo: "source-does-not-apply",
        },
      ],
      evidence: [
        {
          result: "strahan-2025-os-hr-capecitabine",
          direction: "supports",
          inference: "observational-comparison",
          applicability: {
            neoadjuvantImmunotherapy:
              "Surgery from January 2016 to June 2019, before routine neoadjuvant pembrolizumab; the result does not record it.",
            clinicalStage: "Not restricted in the result.",
          },
        },
        {
          result: "ma-henan-os-hr-capecitabine-adjusted",
          direction: "supports",
          inference: "observational-comparison",
          applicability: {
            neoadjuvantImmunotherapy: "None received pembrolizumab.",
          },
        },
        {
          result: "tavares-2026-os-hr-capecitabine",
          direction: "supports",
          inference: "observational-comparison",
          applicability: {
            neoadjuvantImmunotherapy: "No pembrolizumab; every patient had carboplatin.",
            clinicalStage: "Not restricted in the result.",
          },
        },
        {
          result: "graciano-colombia-os-hr-capecitabine-psm",
          direction: "supports",
          inference: "observational-comparison",
          applicability: {
            neoadjuvantImmunotherapy: "Not stated.",
            clinicalStage: "Not restricted in the result.",
          },
        },
      ],
    }),
  } satisfies WalkthroughRecordBlock,
  defeater: {
    title: "Defeater · capecitabine-after-io-extrapolation-untested",
    sources: [
      {
        label: "tnbc-residual/defeaters.ts",
        href: docsBlobUrl("src/data/reasoning/tnbc-residual/defeaters.ts", "L85-L92"),
      },
    ],
    code: JSON.stringify({
      id: "capecitabine-after-io-extrapolation-untested",
      target: {
        claim: "capecitabine-effect-carries-over-after-io",
        assumption: "ratio-holds-after-io",
      },
      kind: "undercutting",
      statement: DEFEATER_STATEMENT,
      basis: {
        claim: "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab",
      },
      status: "open",
    }),
  } satisfies WalkthroughRecordBlock,
  decisionOption: {
    title: "DecisionOption · opt-tnbc-adjuvant-capecitabine (inside tnbc-residual-adjuvant-decision)",
    sources: [
      {
        label: "tnbc-residual/decision.ts",
        href: docsBlobUrl("src/data/reasoning/tnbc-residual/decision.ts", "L38-L73"),
      },
    ],
    code: JSON.stringify({
      id: "opt-tnbc-adjuvant-capecitabine",
      label: "Add adjuvant capecitabine",
      appliesTo: [
        { ...TNBC_BASE_SITUATION, neoadjuvantImmunotherapy: ["given"] },
        { ...TNBC_BASE_SITUATION, neoadjuvantImmunotherapy: ["not-given"] },
      ],
      intervention: ["capecitabine"],
      argumentsFor: [
        {
          claim: "capecitabine-dfs-residual-tnbc-without-io",
          summary: "CREATE-X and meta-analysis DFS benefit in chemo-only residual TNBC.",
        },
        {
          claim: "capecitabine-os-residual-tnbc-without-io",
          summary: "CREATE-X OS benefit in chemo-only residual TNBC.",
        },
        {
          claim: "capecitabine-effect-carries-over-after-io",
          summary: "Translation claim carrying capecitabine's effect into the post-pembrolizumab era.",
        },
        {
          claim: "capecitabine-dfs-early-tnbc",
          summary:
            "Early triple-negative trials of capecitabine: SYSUCC-001 and CBCSG010 positive, GEICAM/CIBOMA not significant; none in residual disease after pembrolizumab.",
        },
        {
          claim: "capecitabine-os-early-tnbc",
          summary:
            "Overall survival not significantly different in the two trials that report it; longer in the pooled analysis of all subtypes.",
        },
      ],
      argumentsAgainst: [
        {
          claim: "capecitabine-toxicity-cbcsg010",
          summary:
            "CBCSG010: grade 3 or higher hand-foot syndrome and neutropenia with capecitabine given alongside chemotherapy.",
        },
        {
          claim: "capecitabine-plus-pembrolizumab-toxicity",
          summary: "Combined toxicity of concurrent capecitabine and pembrolizumab.",
        },
        {
          claim: "capecitabine-benefit-non-basal",
          summary: "Studies disagree on whether basal subtype predicts benefit.",
        },
        {
          claim: "capecitabine-association-by-lvi-rcb3-risk",
          summary:
            "An observational study grouped patients by residual burden and lymphovascular invasion. It cannot establish who benefits after immunotherapy.",
        },
        {
          claim: "report-bre-residual-os",
          summary:
            "In BRE12-158, non-randomised receipt of capecitabine had an inconclusive survival interval that included no difference.",
        },
        {
          claim: "report-tavares-2026-os-hr-capecitabine",
          summary:
            "In the retrospective cohort after neoadjuvant chemotherapy, non-randomised capecitabine assignment cannot establish a causal survival gain.",
        },
      ],
      uncertainties: ["no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab"],
    }),
  } satisfies WalkthroughRecordBlock,
  kernel: {
    directClaimId: "capecitabine-os-residual-tnbc-without-io",
    startTier: "high",
    finalTier: "very-low",
    directLedger: [
      { domain: "design", steps: 0, reason: "randomized evidence starts high" },
      {
        domain: "risk-of-bias",
        steps: 1,
        reason: "every primary line: post-hoc analysis; subgroup not stated as prespecified",
        status: "residual",
      },
      {
        domain: "indirectness",
        steps: 1,
        reason: "every primary line departs from the claim (clinicalStage, pathologicResponse, phase)",
        status: "residual",
      },
      {
        domain: "inconsistency",
        steps: 1,
        reason: "1 disputing line(s) of the same or stronger design (geicam-ciboma-os-hr-itt)",
        status: "residual",
      },
    ] satisfies readonly GradeLedgerRow[],
    projectionTitle: "ClaimProjection + standing · capecitabine-effect-carries-over-after-io",
    projectionSources: [
      { label: "reasoner.ts", href: docsBlobUrl("src/lib/reasoning/reasoner.ts") },
      { label: "transferability.ts", href: docsBlobUrl("src/lib/reasoning/transferability.ts") },
      { label: "projection.ts", href: docsBlobUrl("src/lib/reasoning/projection.ts", "L125-L151") },
    ],
    projectionCode: JSON.stringify({
      id: "capecitabine-effect-carries-over-after-io",
      kind: "translation",
      start: "low",
      tier: "very-low",
      independentCohorts: 4,
      downgrades: [
        {
          domain: "indirectness",
          steps: 1,
          reason:
            "every primary line departs from the claim (clinicalStage, neoadjuvantImmunotherapy)",
          status: "residual",
        },
      ],
      openDefeaters: [
        {
          id: "capecitabine-after-io-extrapolation-untested",
          kind: "undercutting",
        },
      ],
      openDoubts: 3,
      acceptedDoubts: 32,
      premises: [
        "capecitabine-os-residual-tnbc-without-io",
        "capecitabine-dfs-residual-tnbc-without-io",
        "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab",
      ],
      assumptions: [
        {
          id: "ratio-holds-after-io",
          status: "contested",
          failsTo: "no-effect",
        },
        {
          id: "dfs-benefit-points-to-survival",
          status: "unchallenged",
          failsTo: "source-does-not-apply",
        },
      ],
    }),
  },
  compiler: {
    cardTitle: "Residual disease without a BRCA variant: capecitabine is the usual offer",
    cardMeaning:
      "In the triple-negative subgroup of CREATE-X, the reported overall survival rates were 78.8% with capecitabine and 70.3% without it. The quoted subgroup result gives no time point. The trial predates pembrolizumab. Ask how that affects the evidence for you and how to manage sore hands or feet.",
    cardTier: "very-low",
    cardTierRule: "weakest-claim",
    cardQuote: CREATE_X_ABSTRACT_QUOTE,
    cardQuoteSource: "Masuda et al., CREATE-X, N Engl J Med 2017 (DOI 10.1056/NEJMoa1612645)",
    witness: '{ response: "rcb1", brca: "none", pembro: "yes" }',
    programRel: "dmmmdmdmmmmm",
    codeTitle: "Compiled card option + witness + CardEvidenceMeta (tnbc-after-chemotherapy)",
    sources: [
      {
        label: "compiled-tools/tnbc-after-chemotherapy.ts",
        href: docsBlobUrl("src/data/compiled-tools/tnbc-after-chemotherapy.ts", "L74-L127"),
      },
      {
        label: "decision-compiler.ts",
        href: docsBlobUrl("src/lib/reasoning/decision-compiler.ts", "L217-L224"),
      },
    ],
    code: JSON.stringify({
      toolId: "tnbc-after-chemotherapy",
      card: "capecitabine",
      witness: {
        response: "rcb1",
        brca: "none",
        pembro: "yes",
      },
      programOption: {
        card: 4,
        companion: true,
        branches: [
          {
            rel: "dmmmdmdmmmmm",
            fixed: [],
          },
        ],
      },
      cardEvidenceMeta: {
        tier: "very-low",
        tierRule: "weakest-claim",
        claims: 7,
        papers: 12,
        openDefeaters: [
          "foxc1-points-both-ways",
          "create-x-subgroup-rates-have-no-time-point",
          "lee-lvi-rcb3-observational-confounding",
          "capecitabine-after-io-extrapolation-untested",
        ],
      },
    }),
  },
};

export interface KernelModuleSpec {
  readonly id: string;
  readonly layer: "read" | "evaluate" | "guard";
  readonly name: string;
  readonly file: string;
  readonly href: string;
  readonly stat: string;
  readonly role: string;
  readonly keyExports: readonly string[];
  readonly invariant: string;
}

export const KERNEL_MODULES: readonly KernelModuleSpec[] = [
  {
    id: "situation",
    layer: "read",
    name: "Situation vocabulary",
    file: "situation.ts",
    href: docsBlobUrl("src/lib/reasoning/situation.ts"),
    stat: "373 dimensions",
    role: "Controlled vocabulary describing a person or study population and relations between two situations: within, overlapping, or disjoint.",
    keyExports: ["DIMENSION_NAMES", "SituationSchema", "describeSituation"],
    invariant: "An omitted dimension stays open — a third value, never a silent match.",
  },
  {
    id: "argument",
    layer: "read",
    name: "ArgumentGraph",
    file: "argument.ts",
    href: docsBlobUrl("src/lib/reasoning/argument.ts"),
    stat: "20,173 auto-doubts",
    role: "Holds all graph records and computes applicability gaps (lineGaps), metadata-derived objections (doubts), and eliminative standing.",
    keyExports: ["ArgumentGraph", "lineGaps", "doubts", "standing"],
    invariant:
      "Every required gap must carry an applicability note; metadata doubts are deduplicated by key.",
  },
  {
    id: "reasoner",
    layer: "evaluate",
    name: "Semi-formal reasoner",
    file: "reasoner.ts",
    href: docsBlobUrl("src/lib/reasoning/reasoner.ts"),
    stat: "90,077 ledger steps",
    role: "GRADE certainty grading with full downgrade ledger, head-to-head option comparison, plan validation, covariate overlap checks, and graph audits.",
    keyExports: ["gradeClaim", "compareOptions", "validatePlan", "whatIfResolved"],
    invariant:
      "No numeric probabilities on belief; adding evidence never lowers a tier; no cross-trial ranking.",
  },
  {
    id: "transferability",
    layer: "evaluate",
    name: "Transferability",
    file: "transferability.ts",
    href: docsBlobUrl("src/lib/reasoning/transferability.ts"),
    stat: "105 typed assumptions",
    role: "Audits that every premise-to-claim difference is bridged by a typed assumption, evaluates whatIfFails sensitivity, and runs composeEstimate.",
    keyExports: ["assumptionAudit", "whatIfFails", "composeEstimate"],
    invariant:
      "0 typed-assumption audit issues at 056486323; no absolute figure crosses a relative-effect assumption.",
  },
  {
    id: "decision",
    layer: "evaluate",
    name: "Three-valued eligibility",
    file: "decision.ts",
    href: docsBlobUrl("src/lib/reasoning/decision.ts"),
    stat: "834 decision options",
    role: "Compares a patient situation against an option's appliesTo branches to return applies, ineligible, or undetermined with minimal missing tests.",
    keyExports: ["eligibilityOf", "minimalMissingDimensions", "evaluateDecision"],
    invariant:
      "Unknown is never no: missing facts yield undetermined and name the tests that would settle it.",
  },
  {
    id: "safety",
    layer: "guard",
    name: "Safety gates",
    file: "patient-safety.ts",
    href: docsBlobUrl("src/lib/reasoning/patient-safety.ts"),
    stat: "95 SAFETY_GATES",
    role: "Checks stated patient facts against label-quoted contraindicated, hold, and warning gates, and lists any stated facts no option reads.",
    keyExports: ["SAFETY_GATES", "contraindicationAlertsFor", "unreadFactsFor"],
    invariant:
      "No stated fact is silently dropped; safety gates never alter an option's evidence verdict.",
  },
  {
    id: "board",
    layer: "guard",
    name: "Tumour board",
    file: "tumor-board.ts",
    href: docsBlobUrl("src/lib/reasoning/tumor-board.ts"),
    stat: "21 impossible pairs",
    role: "Layers open options into strata by head-to-head dominance only, separates pending tests from unmet prerequisites, and rejects impossible patient states.",
    keyExports: ["compareOptionsForBoard", "SITUATION_EXCLUSIONS"],
    invariant: "IDs break display ties only — renaming an option never changes its stratum.",
  },
  {
    id: "projection",
    layer: "guard",
    name: "Claim projection kernel",
    file: "projection.ts",
    href: docsBlobUrl("src/lib/reasoning/projection.ts"),
    stat: "1 cached view / claim",
    role: 'The one file carrying "kernel" in its header: computes a single cached ClaimProjection and ModelOverview for the reasoning API, entity reasoning views, and Convex parity checks (static record pages and the decision compiler were removed in December 2026).',
    keyExports: ["projectClaim", "projectModelOverview", "modelOpenQuestions"],
    invariant: "Grades nothing itself; pure read over ArgumentGraph cached per graph instance.",
  },
];

export interface CertaintyTierDatum {
  readonly id: string;
  readonly label: string;
  readonly count: number;
  readonly pct: number;
  readonly tone: "teal" | "accent" | "violet" | "amber" | "rose";
}

export const CERTAINTY_TIERS: readonly CertaintyTierDatum[] = [
  { id: "high", label: "High", count: 296, pct: 1.1, tone: "teal" },
  { id: "moderate", label: "Moderate", count: 4792, pct: 17.8, tone: "accent" },
  { id: "low", label: "Low", count: 9058, pct: 33.7, tone: "violet" },
  { id: "very-low", label: "Very low", count: 10775, pct: 40.1, tone: "amber" },
  { id: "untested", label: "Untested", count: 1958, pct: 7.3, tone: "rose" },
];

export interface CompilerStepSpec {
  readonly step: number;
  readonly title: string;
  readonly stat: string;
  readonly detail: string;
  readonly href: string;
}

export const COMPILER_STEPS: readonly CompilerStepSpec[] = [
  {
    step: 1,
    title: "Lower model + config",
    stat: "77 models → 76 configs",
    detail:
      "distinguishingDimensions derives required questions; cards inherit option labels, argument summaries, and verbatim source spans (2,571 quotes).",
    href: docsBlobUrl("src/lib/reasoning/decision-compiler.ts"),
  },
  {
    step: 2,
    title: "Compile-time gates",
    stat: "64 throw sites",
    detail:
      "Fails the build on unasked dimensions, misquoted or word-clipped excerpts, cross-model cards, uncarded branches, or missing treatment-history questions.",
    href: docsBlobUrl("src/lib/reasoning/decision-compiler.ts"),
  },
  {
    step: 3,
    title: "Guided reachability",
    stat: "2,000,000 step budget",
    detail:
      "Proves every card reachable via a verified witness without enumerating up to 2,488,320 answer combinations; checks coverage card reachability (59 aids).",
    href: docsBlobUrl("src/lib/reasoning/decision-compiler.ts"),
  },
  {
    step: 4,
    title: "Browser-safe JSON",
    stat: "0 graph imports",
    detail:
      "clientTool emits EligibilityProgram (m/d/o) + buildCardEvidenceMeta from projection.ts. client-bundle.test.ts blocks accidental graph imports.",
    href: docsBlobUrl("src/lib/decision-tool-core.ts"),
  },
];

export interface PacificOption {
  readonly value: string;
  readonly label: string;
  readonly code: "m" | "d" | "o";
}

export interface PacificQuestion {
  readonly id: "surgery" | "treatment" | "driver" | "pdl1";
  readonly label: string;
  readonly offset: number;
  readonly options: readonly PacificOption[];
}

export const PACIFIC_QUESTIONS: readonly PacificQuestion[] = [
  {
    id: "surgery",
    label: "Can surgery remove the cancer?",
    offset: 0,
    options: [
      { value: "no", label: "No (locally advanced)", code: "m" },
      { value: "yes", label: "Yes (resectable)", code: "d" },
      { value: "unknown", label: "Not known yet", code: "o" },
    ],
  },
  {
    id: "treatment",
    label: "Chemoradiotherapy status",
    offset: 3,
    options: [
      { value: "planning", label: "Planning concurrent", code: "d" },
      { value: "together", label: "Finished concurrent, stable", code: "m" },
      { value: "separate", label: "Finished sequential, stable", code: "d" },
      { value: "progressed", label: "Cancer grew or spread", code: "d" },
      { value: "unknown", label: "Not known yet", code: "o" },
    ],
  },
  {
    id: "driver",
    label: "EGFR or ALK result",
    offset: 8,
    options: [
      { value: "egfr", label: "EGFR ex19del / L858R", code: "d" },
      { value: "alk", label: "ALK rearrangement", code: "d" },
      { value: "neither", label: "Tested, neither found", code: "m" },
      { value: "unknown", label: "Not tested / unknown", code: "o" },
    ],
  },
  {
    id: "pdl1",
    label: "PD-L1 tumour proportion score",
    offset: 12,
    options: [
      { value: "high", label: "50% or more", code: "m" },
      { value: "mid", label: "1% to 49%", code: "m" },
      { value: "negative", label: "Below 1%", code: "d" },
      { value: "unknown", label: "Not known yet", code: "o" },
    ],
  },
];

export interface DocRefMeta {
  readonly href: string;
  readonly kind: string;
  readonly title: string;
  readonly detail: string;
  readonly dest?: string;
}

function ref(
  href: string,
  kind: string,
  title: string,
  detail: string,
  dest?: string,
): DocRefMeta {
  return dest ? { href, kind, title, detail, dest } : { href, kind, title, detail };
}

export const DOC_VALUE_REFS: Readonly<Record<string, DocRefMeta>> = {
  "check-results.ts": ref(
    docsBlobUrl("scripts/reasoning/check-results.ts"),
    "Ingestion Verifier",
    "check-results.ts",
    "Checks that every extracted estimate and confidence interval appears verbatim in its quoted source.text before a row can merge.",
  ),
  "create-x-os-hr-tnbc": ref(
    docsBlobUrl("src/data/paper-results-tnbc-residual-2026-12.json", "L181-L209"),
    "PaperResult",
    "CREATE-X TNBC overall survival HR",
    "Hazard ratio 0.52 (95% CI 0.30–0.90) for capecitabine vs observation in the triple-negative subgroup.",
  ),
  "create-x-tnbc": ref(
    docsBlobUrl("src/data/reasoning/tnbc-residual/cohorts.json", "L104-L109"),
    "Cohort",
    "CREATE-X triple-negative subgroup",
    "Nested inside create-x-itt via containedIn; inherits the parent cohort's protocol enrolment envelope.",
  ),
  "create-x-itt": ref(
    docsBlobUrl("src/data/reasoning/tnbc-residual/cohorts.json", "L98-L103"),
    "Parent Cohort · n = 910",
    "CREATE-X intention-to-treat cohort",
    "All 910 randomized HER2-negative patients (Japan & Korea, enrolled from 2007); protocol bounds: ECOG ≤ 1, age 20–74, CrCl > 50 mL/min.",
  ),
  "not-stated": ref(
    "/docs/argument-graph",
    "Time origin",
    "Clock start not stated in source",
    "Recorded explicitly rather than guessed, so the kernel can flag clock shifts between randomization and surgery.",
  ),
  "assigned-treatment": ref(
    docsBlobUrl("src/lib/paper-result.ts", "L58-L72"),
    "Group basis",
    "Randomized treatment allocation",
    "Establishes a randomized comparison basis in PaperResultSchema (eligible to start High in GRADE grading).",
  ),
  abstract: ref(
    "/docs/ingestion",
    "Source section",
    "Abstract-only extraction",
    "3,975 of 70,579 results are read from abstracts; the verifier refetches the abstract and requires an exact contiguous match.",
  ),
  "overall-survival": ref(
    docsBlobUrl("src/lib/reasoning/argument-schema.ts", "L10-L60"),
    "Typed Endpoint",
    "overall-survival (death family)",
    "One of 70 typed endpoints in ENDPOINTS; lines only answer doubts on other lines within the same endpoint family.",
  ),
  capecitabine: ref(
    "/entities/drugs/capecitabine",
    "Intervention · drug",
    "Capecitabine (adjuvant)",
    "Normalized corpus drug ID shared across ResultBinding, Claim, DecisionOption, and compiled card capecitabine.",
    "Inspect drug in Explorer →",
  ),
  "capecitabine-os-residual-tnbc-without-io": ref(
    "/claims?claim=tnbc-residual%2Fcapecitabine-os-residual-tnbc-without-io",
    "Direct Effect Claim",
    "Capecitabine OS without prior immunotherapy",
    "Combines CREATE-X & SYSUCC-001 (supporting) with GEICAM/CIBOMA (disputing); grades High → Very low.",
    "Inspect live claim in Explorer →",
  ),
  "capecitabine-dfs-residual-tnbc-without-io": ref(
    "/claims?claim=tnbc-residual%2Fcapecitabine-dfs-residual-tnbc-without-io",
    "Direct Effect Claim (premise)",
    "Capecitabine DFS without prior immunotherapy",
    "CREATE-X DFS HR 0.58 (95% CI 0.39–0.87) vs GEICAM/CIBOMA neoadjuvant HR 1.006; bridged to OS by endpoint-equivalence.",
    "Inspect live claim in Explorer →",
  ),
  "sysucc-001-os-hr-fas-10y": ref(
    docsBlobUrl("src/data/paper-results-tnbc-residual-2026-12.json", "L1612-L1650"),
    "PaperResult (supporting)",
    "SYSUCC-001 10-year OS HR 0.67",
    "Post-hoc 10-year update of metronomic capecitabine vs observation (95% CI 0.45–1.01, P = 0.058); supersedes 2021 cut.",
  ),
  "geicam-ciboma-os-hr-itt": ref(
    docsBlobUrl("src/data/paper-results-tnbc-residual-2026-12.json", "L384-L420"),
    "PaperResult (disputing)",
    "GEICAM/CIBOMA ITT OS HR 0.92",
    "Extended adjuvant capecitabine vs observation across 876 early TNBC patients (95% CI 0.66–1.28, P = 0.623); triggers inconsistency downgrade.",
  ),
  "capecitabine-effect-carries-over-after-io": ref(
    "/claims?claim=tnbc-residual%2Fcapecitabine-effect-carries-over-after-io",
    "Translation Claim",
    "Extrapolation after neoadjuvant pembrolizumab",
    "Bridges pre-IO randomized claims into post-KEYNOTE-522 residual TNBC via two typed transferability assumptions.",
    "Inspect live claim in Explorer →",
  ),
  "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab": ref(
    "/claims?claim=tnbc-residual%2Fno-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab",
    "Absence Claim",
    "Dated PubMed & ClinicalTrials.gov search",
    "Records that no RCT has tested capecitabine after neoadjuvant pembrolizumab; tracks ongoing NCT07869628 & CAPPA (NCT05973864).",
    "Inspect live claim in Explorer →",
  ),
  "ratio-holds-after-io": ref(
    docsBlobUrl("src/data/reasoning/tnbc-residual/claims-capecitabine.ts", "L159-L168"),
    "Typed TransferAssumption",
    "effect-homogeneity across neoadjuvant IO",
    "Bridges neoadjuvantImmunotherapy; carries relative-effect; failsTo no-effect; marked contested by open defeater.",
  ),
  "effect-homogeneity": ref(
    docsBlobUrl("src/lib/reasoning/transferability.ts"),
    "Transfer kind",
    "Relative effect carries to target population",
    "One of 10 typed transfer kinds audited by assumptionAudit() — prevents carrying raw survival rates across relative assumptions.",
  ),
  "dfs-benefit-points-to-survival": ref(
    docsBlobUrl("src/data/reasoning/tnbc-residual/claims-capecitabine.ts", "L169-L177"),
    "Typed TransferAssumption",
    "endpoint-equivalence (DFS → OS direction)",
    "Bridges endpoint; carries direction-only (not magnitude); status unchallenged.",
  ),
  "endpoint-equivalence": ref(
    docsBlobUrl("src/lib/reasoning/transferability.ts"),
    "Transfer kind",
    "Endpoint direction transfers across outcomes",
    "Allows a DFS premise to support the direction of an OS translation claim without copying its effect size.",
  ),
  "capecitabine-after-io-extrapolation-untested": ref(
    docsBlobUrl("src/data/reasoning/tnbc-residual/defeaters.ts", "L85-L92"),
    "Open Defeater · undercutting",
    "Targets assumption ratio-holds-after-io",
    "Aims at the extrapolation assumption itself rather than the retrospective lines, surfacing directly on the compiled card.",
  ),
  undercutting: ref(
    "/docs/argument-graph",
    "Defeater kind",
    "Undercutting defeater",
    "Challenges the link from evidence or assumption to conclusion without claiming the opposite effect (25,320 of 26,220 defeaters).",
  ),
  "opt-tnbc-adjuvant-capecitabine": ref(
    "/graph/tnbc-residual",
    "DecisionOption",
    "Add adjuvant capecitabine",
    "One of 8 options in tnbc-residual-adjuvant-decision; cites both pre-IO and translation claims alongside 6 opposing claims.",
    "Open slice in Graph →",
  ),
  "tnbc-residual-adjuvant-decision": ref(
    "/graph/tnbc-residual",
    "DecisionModel · 8 options",
    "Adjuvant therapy for residual TNBC",
    "Groups 8 adjuvant options (capecitabine, olaparib, pembrolizumab, radiotherapy, ctDNA, observation); 0 of 28 pairs are head-to-head.",
    "Open slice in Graph →",
  ),
  "capecitabine-plus-pembrolizumab-toxicity": ref(
    "/claims?claim=tnbc-residual%2Fcapecitabine-plus-pembrolizumab-toxicity",
    "Safety Claim (against)",
    "Combined capecitabine + pembrolizumab toxicity",
    "Neo-Real discontinuation 11.2% vs 5.7% and single-centre Yale timing series; listed under argumentsAgainst.",
    "Inspect live claim in Explorer →",
  ),
  "capecitabine-benefit-non-basal": ref(
    "/claims?claim=tnbc-residual%2Fcapecitabine-benefit-non-basal",
    "Effect Claim (against)",
    "Non-basal vs basal subtype disagreement",
    "GEICAM/CIBOMA exploratory IHC subgroup favoured non-basal (HR 0.53 vs 0.942), conflicting with SYSUCC-001 FOXC1.",
    "Inspect live claim in Explorer →",
  ),
  gradeClaim: ref(
    docsBlobUrl("src/lib/reasoning/reasoner.ts"),
    "Reasoning Kernel · reasoner.ts",
    "gradeClaim(claimId)",
    "Deterministic GRADE grader: starts from study design, steps down at most once per domain, and records every downgrade in a ledger.",
  ),
  projectClaim: ref(
    docsBlobUrl("src/lib/reasoning/projection.ts", "L125-L151"),
    "Claim Projection Kernel",
    "projectClaim(graph, claimId)",
    "Computes one cached ClaimProjection per claim for the reasoning API, entity reasoning views, and Convex parity checks.",
  ),
  eligibilityOf: ref(
    docsBlobUrl("src/lib/reasoning/decision.ts"),
    "Three-Valued Eligibility",
    "eligibilityOf(option, patient)",
    "Returns applies, ineligible, or undetermined with minimalMissingDimensions when a required clinical fact is unknown.",
  ),
  "decision-compiler.ts": ref(
    docsBlobUrl("src/lib/reasoning/decision-compiler.ts"),
    "Decision Compiler (archived)",
    "decision-compiler.ts",
    "Removed from this fork on 27 December 2026. Previously lowered a DecisionModel and its cached ClaimProjections into a browser-safe EligibilityProgram, enforcing 64 compile-time gates.",
  ),
  "very-low": ref(
    "/docs/kernel",
    "GRADE Certainty Tier",
    "Very low certainty",
    "10,775 of 26,879 claims grade very-low; every step down is logged with its domain and cause in the ledger.",
  ),
  low: ref(
    "/docs/kernel",
    "GRADE Certainty Tier",
    "Low certainty",
    "Observational effect lines start low; 9,058 of 26,879 claims finish at low certainty.",
  ),
  contested: ref(
    docsBlobUrl("src/lib/reasoning/transferability.ts"),
    "Assumption status",
    "Contested by open defeater",
    "An open defeater targets this typed assumption; whatIfFails() propagates its fallback across downstream options.",
  ),
  unchallenged: ref(
    docsBlobUrl("src/lib/reasoning/transferability.ts"),
    "Assumption status",
    "No open defeater on this assumption",
    "No open defeater currently targets dfs-benefit-points-to-survival; it remains explicit and auditable in the graph.",
  ),
  "tnbc-after-chemotherapy": ref(
    docsBlobUrl("src/data/compiled-tools/tnbc-after-chemotherapy.ts"),
    "Compiled Decision Aid (archived)",
    "TNBC after chemotherapy (CardSpec aid)",
    "Removed from this fork on 27 December 2026; was one of 9 compiled aids replacing a hand-written reference with proved 24/24 parity (11 cards, 2,323-byte program).",
  ),
  dmmmdmdmmmmm: ref(
    "/docs/compiler#decision-compiler",
    "EligibilityProgram row (archived)",
    "12-char m/d/o branch string (capecitabine)",
    "Encodes response (dmmm), brca (dmd), pembro (mm), plus 3 derived io slots (mmm) for browser-side evaluation.",
    "Try the interactive m/d/o demo on Compiler (archived) →",
  ),
  "weakest-claim": ref(
    docsBlobUrl("src/lib/reasoning/decision-compiler.ts", "L210-L224"),
    "Card tier rule",
    "CardSpec tier = weakest cited claim",
    "buildCardEvidenceMeta assigns a CardSpec card the weakest tier among its linked claims from projection.ts.",
  ),
  "foxc1-points-both-ways": ref(
    docsBlobUrl("src/data/reasoning/tnbc-residual/defeaters.ts", "L18-L25"),
    "Open Defeater · rebutting",
    "GEICAM/CIBOMA vs SYSUCC-001 FOXC1 split",
    "Two trials read FOXC1 basal-like status in opposite directions; surfaced directly in CardEvidenceMeta.",
  ),
  "create-x-subgroup-rates-have-no-time-point": ref(
    docsBlobUrl("src/data/reasoning/tnbc-residual/defeaters.ts", "L34-L41"),
    "Open Defeater · undermining",
    "CREATE-X abstract omits landmark time",
    "Flags that 78.8% vs 70.3% OS is printed without a time point in the abstract, preventing silent assumptions.",
  ),
  "lee-lvi-rcb3-observational-confounding": ref(
    docsBlobUrl("src/data/reasoning/tnbc-residual/defeaters.ts", "L68-L75"),
    "Open Defeater · undercutting",
    "Non-randomized Lee et al. risk cohort",
    "Unadjusted observational assignment with risk groups derived on the same dataset (P = 0.066).",
  ),
};
