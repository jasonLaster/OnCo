// Strict Zod schemas and MCP tool definitions for scripts/formal-mcp/.
// Reconciles FORMAL-TOOLS-DESIGN.md with PREREGISTRATION.md Sections 1.1 & 1.2:
// - 5 pure evidence tools (identical across evidence-only and formal modes, zero graph fields/terms)
// - 5 formal-mode tools: get_graph_claims, get_supersession, build_argument_graph,
//   evaluate_argument_graph, verify_argument_graph (strictly the 7 formal checks, no prose linter).
import { z } from "zod";

export const StrengthSchema = z.enum(["strong", "moderate", "weak", "insufficient"]);
export type EvidenceStrength = z.infer<typeof StrengthSchema>;

export const ChartFactSchema = z.strictObject({
  id: z.string().min(1).max(120),
  text: z.string().min(1).max(600),
  category: z.enum([
    "staging",
    "biomarker",
    "organ_function",
    "comorbidity",
    "prior_therapy",
    "concomitant_med",
    "pending_test",
    "failed_test",
    "unknown",
    "booked_date",
    "other",
  ]),
  date: z.string().max(40).optional(),
  overrides: z.string().min(1).max(120).optional(),
  nonPivotalReason: z.string().min(1).max(400).optional().describe(
    "A 'pending_test', 'failed_test' or 'unknown' fact, or one behind an 'unknown_pending' trial rule, needs either this reason or a pivot whose chartFactId names it.",
  ),
});
export type ChartFactNode = z.infer<typeof ChartFactSchema>;

export const ClaimSourceSchema = z.strictObject({
  kind: z.enum(["onco", "web_primary", "fda_label", "guideline", "secondary_only"]).describe(
    "A claim from a 'secondary_only' source counts as 'weak' at best, and an option that needs it cannot be an unqualified 'recommended'.",
  ),
  pmid: z.string().regex(/^\d{1,9}$/, "pmid must be digits only").optional(),
  resultId: z.string().min(1).max(180).optional(),
  nct: z.string().regex(/^NCT\d{8}$/i, "nct must be NCT followed by 8 digits").optional(),
  trial: z.string().min(1).max(160).optional(),
  year: z.number().int().min(1950).max(2100).optional(),
  url: z.string().max(500).optional(),
});

export const ClaimSchema = z.strictObject({
  id: z.string().min(1).max(120),
  statement: z.string().min(1).max(800),
  corpusClaimId: z.string().min(1).max(180).optional(),
  source: ClaimSourceSchema,
  quote: z.string().max(1200).optional(),
  arm: z.string().max(200).optional(),
  endpoint: z.string().max(200).optional(),
  population: z.string().max(300).optional(),
  timepoint: z.string().max(120).optional(),
  subgroupStatus: z.enum(["overall", "prespecified", "exploratory", "not_stated"]).optional().describe(
    "Feeds the population check: marking a subgroup paper-result row as 'overall' triggers a population_mismatch fault (use 'prespecified', 'exploratory', or 'not_stated', or omit it, to match the record's subgroup status). " +
      "'exploratory' caps a 'strong' claim at 'weak'; a stated 'moderate' or 'weak' is kept.",
  ),
  value: z.string().max(40).optional().describe(
    "The number the claim rests on. It must appear in the quote and in the cited record. A ratio must be the cited record's own estimate, not another endpoint's ratio printed in the same quote.",
  ),
  comparator: z.string().max(240).optional(),
  premises: z.array(z.string().min(1).max(120)).max(12).optional(),
  assumptions: z.array(z.string().min(1).max(300)).max(12).optional(),
  strength: StrengthSchema.optional().describe(
    "Left out, it counts as 'insufficient', or as the weakest premise when the claim has premises. It may not exceed the weakest premise. " +
      "Each claim with a standing defeater listed in defeaters loses one grade, once. 'strong' is refused for a needed ratio whose CI includes 1.0, " +
      "unless the design is non-inferiority/equivalence or the statement says the difference was not significant; that second exception does not cover post-hoc or exploratory results.",
  ),
});
export type ClaimNode = z.infer<typeof ClaimSchema>;

export const SupersessionSchema = z.strictObject({
  newerClaimId: z.string().min(1).max(120),
  olderClaimId: z.string().min(1).max(120),
  basis: z.enum([
    "newer_followup",
    "final_analysis",
    "updated_label",
    "primary_over_secondary",
    "signed_addendum",
  ]),
  estimand: z.string().max(200).optional(),
  note: z.string().max(400).optional(),
});
export type SupersessionEdge = z.infer<typeof SupersessionSchema>;

export const ConflictSchema = z.strictObject({
  id: z.string().min(1).max(120),
  claimA: z.string().min(1).max(120),
  claimB: z.string().min(1).max(120),
  reason: z.string().min(1).max(400),
  resolution: z.enum(["prefer_a", "prefer_b", "unresolved_disclose"]).describe(
    "A preferred claim defeats the other, which then supports nothing. 'unresolved_disclose' caps both at 'weak' and rules out an unqualified 'recommended' for options resting on either.",
  ),
  rationale: z.string().min(1).max(500),
});
export type ConflictEdge = z.infer<typeof ConflictSchema>;

export const TrialFitSchema = z.strictObject({
  id: z.string().min(1).max(120),
  chartFactId: z.string().min(1).max(120),
  trial: z.string().min(1).max(160),
  optionId: z.string().min(1).max(120),
  criterion: z.string().min(1).max(400),
  criterionKind: z.enum(["inclusion", "exclusion", "subgroup_boundary"]),
  relation: z.enum(["matches", "mismatches", "excluded", "unknown_pending"]),
  severity: z.enum(["hard_exclusion", "extrapolation_gap", "minor"]).describe(
    "With relation 'mismatches' or 'excluded', 'hard_exclusion' and 'extrapolation_gap' each rule out an unqualified 'recommended', and together cost the option one grade of strength. 'minor' has no effect.",
  ),
  quote: z.string().max(700).optional(),
});
export type TrialFitEdge = z.infer<typeof TrialFitSchema>;

export const SafetyGateSchema = z.strictObject({
  id: z.string().min(1).max(120),
  optionId: z.string().min(1).max(120),
  drug: z.string().min(1).max(160),
  gateKind: z.enum([
    "before_first_dose_test",
    "contraindication",
    "boxed_warning",
    "drug_interaction",
    "monitoring",
  ]),
  order: z.number().int().min(1).max(50).optional().describe(
    "Sequence within one option and drug (brand and generic names match, and a combination includes each of its drugs). A gate cannot be 'passed', 'satisfied_in_chart' or 'addressed_in_plan' " +
      "after a lower-order gate that is 'failed' or 'blocked', or that is an 'open' before_first_dose_test, contraindication or drug_interaction.",
  ),
  dependsOn: z.array(z.string().min(1).max(120)).max(12).optional().describe(
    "Gate ids that must clear first, for any drug and any gateKind. A 'failed', 'blocked' or 'open' one blocks this gate.",
  ),
  chartFactIds: z.array(z.string().min(1).max(120)).max(12).optional(),
  status: z.enum(["open", "passed", "failed", "satisfied_in_chart", "addressed_in_plan", "blocked"]).describe(
    "'satisfied_in_chart' needs satisfiedByChartFactId naming a current fact with a result. The option cannot be 'recommended' or 'recommended_with_caveats' while any gate is 'failed', " +
      "a contraindication is 'open', or a before_first_dose_test or drug_interaction is 'open' or 'blocked'. A failed gate does not lower the strength of the evidence itself.",
  ),
  satisfiedByChartFactId: z.string().min(1).max(120).optional(),
  action: z.string().min(1).max(500),
});
export type SafetyGateNode = z.infer<typeof SafetyGateSchema>;

export const PivotSchema = z.strictObject({
  id: z.string().min(1).max(120),
  unknownFact: z.string().min(1).max(400),
  chartFactId: z.string().min(1).max(120).optional(),
  changesPreferredOption: z.boolean().optional(),
  nonPivotalReason: z.string().max(400).optional().describe(
    "Required when changesPreferredOption is false. In that case ifPositive and ifNegative must not name different outcomes.",
  ),
  blocksImmediateStart: z.boolean(),
  affectedOptionIds: z.array(z.string().min(1).max(120)).max(12),
  ifPositive: z.string().max(400).optional(),
  ifNegative: z.string().max(400).optional(),
  reasonableWait: z.string().max(200).optional(),
});
export type PivotNode = z.infer<typeof PivotSchema>;

export const OptionVerdictSchema = z.enum([
  "recommended",
  "recommended_with_caveats",
  "hold_pending_pivot",
  "equipoise",
  "not_recommended",
]);
export type OptionVerdict = z.infer<typeof OptionVerdictSchema>;

export const OptionSchema = z.strictObject({
  id: z.string().min(1).max(120),
  label: z.string().min(1).max(300),
  drugs: z.array(z.string().min(1).max(160)).max(16),
  supportingClaimIds: z.array(z.string().min(1).max(120)).max(24),
  /** The supporting claims the conclusion cannot do without. Defaults to all of them. */
  neededClaimIds: z.array(z.string().min(1).max(120)).max(24).optional(),
  opposingClaimIds: z.array(z.string().min(1).max(120)).max(24).optional(),
  acknowledgedDefeaterIds: z.array(z.string().min(1).max(120)).max(24).optional(),
  declaredVerdict: OptionVerdictSchema.describe(
    "'recommended' is unqualified: it needs at least 'moderate' support and no standing defeater. Name every standing defeater in acknowledgedDefeaterIds unless the verdict is 'not_recommended'.",
  ),
  conclusionStrength: StrengthSchema.optional().describe(
    "May not exceed the weakest needed claim. Left out, the verdict implies it: recommended = strong, recommended_with_caveats = moderate, hold_pending_pivot and equipoise = weak. " +
      "'recommended' counts as at least 'moderate' whatever is stated.",
  ),
});
export type OptionNode = z.infer<typeof OptionSchema>;

export const DefeaterSchema = z.strictObject({
  id: z.string().min(1).max(120),
  corpusDefeaterId: z.string().min(1).max(180).optional(),
  // The corpus also records "undermining" limits, against an assumption. They weigh the same as an undercutting one.
  kind: z.enum(["rebutting", "undercutting", "undermining"]),
  targetKind: z.enum(["claim", "option", "defeater"]),
  targetId: z.string().min(1).max(120),
  status: z.enum(["stands", "answered", "not_applicable"]).optional(),
  statusReason: z.string().max(500).optional(),
  basisClaimId: z.string().min(1).max(120).optional(),
  basisChartFactId: z.string().min(1).max(120).optional(),
  statement: z.string().min(1).max(600),
});
export type DefeaterNode = z.infer<typeof DefeaterSchema>;

export const ArgumentGraphInputSchema = z.strictObject({
  merge: z.boolean().optional(),
  chartFacts: z.array(ChartFactSchema).max(40).default([]),
  claims: z.array(ClaimSchema).max(60).default([]),
  supersessions: z.array(SupersessionSchema).max(30).optional(),
  conflicts: z.array(ConflictSchema).max(20).optional(),
  trialFits: z.array(TrialFitSchema).max(40).optional(),
  safetyGates: z.array(SafetyGateSchema).max(40).optional(),
  pivots: z.array(PivotSchema).max(20).optional(),
  options: z.array(OptionSchema).min(1).max(12),
  defeaters: z.array(DefeaterSchema).max(60).optional().describe(
    "Include every required open objection returned in the top-level openObjections list of get_graph_claims (in addition to per-claim lists) for any cited claim or result.",
  ),
});
export type ArgumentGraphInput = z.infer<typeof ArgumentGraphInputSchema>;

export const EvaluateGraphInputSchema = z.strictObject({
  graph: ArgumentGraphInputSchema.optional(),
  assumePivots: z.record(z.string(), z.enum(["positive", "negative"])).optional(),
  resolveGates: z.array(z.string().min(1).max(120)).max(20).optional(),
  resolveDefeaters: z.array(z.string().min(1).max(120)).max(20).optional(),
});
export type EvaluateGraphInput = z.infer<typeof EvaluateGraphInputSchema>;

export const VerifyGraphInputSchema = z.strictObject({
  graph: ArgumentGraphInputSchema.optional(),
  regimen: z.array(z.string().min(1).max(200)).max(12).optional(),
  patient_factors: z.array(z.string().min(1).max(300)).max(24).optional(),
  prior_drugs: z.array(z.string().min(1).max(200)).max(20).optional(),
});
export type VerifyGraphInput = z.infer<typeof VerifyGraphInputSchema>;

export const GetGraphClaimsInputSchema = z.strictObject({
  claimId: z.string().min(1).max(180).optional(),
  pmid: z.string().regex(/^\d{1,9}$/).optional(),
  resultId: z.string().min(1).max(180).optional(),
  query: z.string().min(1).max(200).optional(),
  cancer: z.string().min(1).max(120).optional(),
  drug: z.string().min(1).max(120).optional(),
  kind: z.string().min(1).max(60).optional(),
  limit: z.number().int().min(1).max(30).optional(),
});

export const GetSupersessionInputSchema = z.strictObject({
  pmid: z.string().regex(/^\d{1,9}$/).optional(),
  resultId: z.string().min(1).max(180).optional(),
  pmids: z.array(z.string().regex(/^\d{1,9}$/)).max(20).optional(),
  resultIds: z.array(z.string().min(1).max(180)).max(30).optional(),
});

// ---------- MCP Tool Descriptors ----------

const str = (description: string, extra: Record<string, unknown> = {}) => ({
  type: "string",
  description,
  ...extra,
});

const factorsSchema = {
  type: "array",
  items: { type: "string", maxLength: 300 },
  maxItems: 24,
  description: "Chart facts that matter, one per item: genetics, stage, organ function, lab values with units, comorbidities, current medicines, past treatment and side effects.",
};

const regimenSchema = {
  type: "array",
  items: { type: "string", maxLength: 200 },
  minItems: 1,
  maxItems: 12,
  description: "Every drug or regimen in play, one per item. Regimen names are expanded to their component drugs.",
};

/**
 * The 5 pure evidence tools served byte-for-byte identically to Arms 1, 2 and 3.
 * Notice: ZERO mention of openObjections, defeater, premises, assumptions, or verify_argument.
 */
export const EVIDENCE_TOOLS = [
  {
    name: "get_clinical_dossier",
    description:
      "Retrieve what OnCo holds on a trial or paper: its reports newest first, ranked numeric results with source quotes, " +
      "printed table-versus-text conflicts, trial entry rules touching the chart, coverage, and report dates. " +
      "Give a trial name, NCT number or PMID. Without one, drug, cancer or query gives a loose list of reports.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        trial: str("One trial name or NCT number, e.g. LAURA.", { maxLength: 120 }),
        pmid: str("PubMed id digits."),
        drug: str("Drug name, for a loose search.", { maxLength: 120 }),
        cancer: str("Cancer, for a loose search.", { maxLength: 120 }),
        query: str("Words, for a loose search.", { maxLength: 200 }),
        patient_factors: factorsSchema,
        subgroup: str("Subgroup to rank first, e.g. brain metastases.", { maxLength: 120 }),
        endpoint: str("Endpoint to rank first, e.g. overall survival.", { maxLength: 120 }),
        offset: { type: "integer", minimum: 0, maximum: 2000, description: "Continue results from nextOffset." },
      },
    },
  },
  {
    name: "check_trial_fit_and_safety",
    description:
      "Check a whole regimen against US label safety steps (tests before the first dose, boxed warnings, urgent symptoms) " +
      "and against trial entry rules that touch the chart. Checks every drug, including those inside regimen names.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["regimen", "patient_factors"],
      properties: {
        regimen: regimenSchema,
        patient_factors: factorsSchema,
        trials: {
          type: "array",
          items: { type: "string", maxLength: 120 },
          maxItems: 6,
          description: "Trials the answer relies on, by name or NCT number.",
        },
        prior_drugs: {
          type: "array",
          items: { type: "string", maxLength: 200 },
          maxItems: 20,
          description: "Drugs already taken and stopped.",
        },
      },
    },
  },
  {
    name: "search_entities",
    description: "Find local records (cancers, drugs, trials, papers, targets, biomarkers) by name, text, PMID or NCT id.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["query"],
      properties: {
        query: str("Name, text, PMID or NCT id.", { maxLength: 200 }),
        kind: str("Entity kind, e.g. paper, trial, drug."),
        limit: { type: "integer", minimum: 1, maximum: 30, description: "Most rows to return (default 10)." },
      },
    },
  },
  {
    name: "get_entity",
    description: "Read one local record by exact id, PMID or NCT id (including audited trialSpec / entry rules when present).",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["id"],
      properties: {
        id: str("Entity id, PMID or NCT id."),
        offset: { type: "integer", minimum: 0 },
        find: str("Jump to a literal, case-insensitive passage.", { maxLength: 160 }),
      },
    },
  },
  {
    name: "get_paper_results",
    description: "Read a paper's extracted numeric results by PMID digits: estimates, intervals, groups, endpoints and source passages.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["pmid"],
      properties: {
        pmid: str("PubMed id digits."),
        onlyConflicts: { type: "boolean" },
        include_provenance: { type: "boolean" },
        offset: { type: "integer", minimum: 0 },
        find: str("Jump to a literal, case-insensitive passage.", { maxLength: 160 }),
      },
    },
  },
] as const;

export const EVIDENCE_TOOL_NAMES = new Set<string>(EVIDENCE_TOOLS.map((t) => t.name));

/**
 * The 5 formal-reasoning & argument-graph tools served ONLY in --mode formal (Arm 2).
 */
export const FORMAL_TOOLS = [
  {
    name: "get_graph_claims",
    description:
      "Read OnCo's local argument graph for a claimId, resultId, PMID, drug, cancer, or query: returns claims, premises, " +
      "assumptions, and required open objections in the top-level openObjections list (in addition to each claim's own openObjections list, " +
      "which can be empty even when top-level openObjections holds cross-slice or result-level defeaters). Every open objection returned in " +
      "top-level openObjections for a cited claim or result must be listed in defeaters, matching what verify_argument_graph enforces. " +
      "Returns covered: false ('not covered') when the graph holds nothing on the point.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        claimId: str("Exact corpus claim id."),
        pmid: str("PubMed id digits."),
        resultId: str("Paper result id."),
        query: str("Keyword search.", { maxLength: 200 }),
        cancer: str("Cancer id or name.", { maxLength: 120 }),
        drug: str("Drug id or name.", { maxLength: 120 }),
        kind: str("Claim kind."),
        limit: { type: "integer", minimum: 1, maximum: 30 },
      },
    },
  },
  {
    name: "get_supersession",
    description:
      "Look up supersession links (older vs newer reports for the same estimand) in the local edition by PMID or resultId. " +
      "Returns covered: false ('not covered') when no supersession links exist.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        pmid: str("PubMed id digits."),
        resultId: str("Paper result id."),
        pmids: { type: "array", items: { type: "string" }, maxItems: 20 },
        resultIds: { type: "array", items: { type: "string" }, maxItems: 30 },
      },
    },
  },
  {
    name: "build_argument_graph",
    description:
      "Submit (or merge: true upsert) the structured argument graph for this case: chartFacts, claims (with quote, value, arm, endpoint, population, timepoint, strength), " +
      "supersessions, conflicts, trialFits, ordered safetyGates, pivots, options, and defeaters. List in defeaters every required open objection returned in the top-level " +
      "openObjections list of get_graph_claims (not only per-claim lists) for any cited claim or result. Do not set subgroupStatus: 'overall' on a subgroup paper-result row " +
      "(use 'prespecified', 'exploratory', or 'not_stated', or omit it; 'overall' on a subgroup row triggers a population_mismatch fault). Each option names the standing " +
      "defeaters it carries in acknowledgedDefeaterIds. To mark a defeater answered, either add a counter-defeater (targetKind: 'defeater') " +
      "or set status: 'answered' with statusReason and a distinct, live, undefeated basisClaimId (or non-overridden, non-pending basisChartFactId). " +
      "For every live option (declaredVerdict !== 'not_recommended'), include in safetyGates any mandatory before-first-dose or chart-triggered corpus safety gate " +
      "returned by check_trial_fit_and_safety for its drugs. On safetyGates, numeric `order` sequences interacting steps for the same option and drug (use equal `order` for parallel independent checks, " +
      "`dependsOn` for cross-drug dependencies, and status: 'blocked' for downstream steps when a prerequisite is failed or open). " +
      "On pivots, when changesPreferredOption !== false provide at least one concrete outcome branch (ifPositive and/or ifNegative; if both are given they must differ), " +
      "and when blocksImmediateStart is true do not set affected options' declaredVerdict to 'recommended' or 'recommended_with_caveats' (use 'hold_pending_pivot', 'equipoise', or 'not_recommended'). " +
      "Every claim an option needs states its strength; subgroupStatus: 'exploratory' claims cannot be graded 'strong' (a 'strong' one counts as 'weak'), " +
      "and an unqualified declaredVerdict: 'recommended' implies at least 'moderate' conclusion strength (use 'recommended_with_caveats' or 'equipoise' for 'weak' conclusions). " +
      "Immediately returns the deterministic Dung/ASPIC+ grounded evaluation inline.",
    // Generated from the schema the server enforces, so the writer sees every field it can be faulted on.
    inputSchema: z.toJSONSchema(ArgumentGraphInputSchema, { io: "input" }),
  },
  {
    name: "evaluate_argument_graph",
    description:
      "Run deterministic what-if simulation on the session argument graph (assumePivots, resolveGates, resolveDefeaters) " +
      "without mutating it, returning updated option standings and which options flip.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        graph: { type: "object" },
        assumePivots: { type: "object", additionalProperties: { type: "string", enum: ["positive", "negative"] } },
        resolveGates: { type: "array", items: { type: "string" } },
        resolveDefeaters: { type: "array", items: { type: "string" } },
      },
    },
  },
  {
    name: "verify_argument_graph",
    description:
      "Run the 7 deterministic formal-reasoning checks on the session argument graph: " +
      "(1) number-in-quote + arm/endpoint/population/timepoint match (including binding relative-effect ratios to the cited record's structured estimate, catching biomarker/status antonyms, and faulting subgroupStatus: 'overall' on a subgroup paper-result row), " +
      "(2) supersession for same estimand, " +
      "(3) every open corpus defeater returned in the top-level openObjections list of get_graph_claims (in addition to per-claim lists, including cross-slice and result-level defeaters) for a cited claim or result listed in defeaters and any that stands carried into conclusion, " +
      "(4) chained defeaters of defeaters, " +
      "(5) ordered interacting safety gates (same option + drug by numeric `order`, cross-drug by explicit `dependsOn`; failed/open prerequisites require downstream steps to be 'blocked') plus unconditional cross-check of every live option's drugs against mandatory before-first-dose and chartFact/patient_factors-triggered corpus safety gates from check_trial_fit_and_safety (missing chart facts are reported in notCovered, not as faults), " +
      "(6) pivot-unknown flip linkage (at least one concrete flipping branch ifPositive/ifNegative when pivotal, and blocksImmediateStart: true forbids 'recommended'/'recommended_with_caveats' on affected options), " +
      "(7) weakest-premise conclusion strength (unqualified 'recommended' requires at least 'moderate' weakest premise; subgroupStatus: 'exploratory' cannot be 'strong'; and relative-effect claims whose CI crosses 1.0 cannot be graded 'strong' unless non-inferiority/equivalence, or explicitly null-qualified and neither post-hoc nor exploratory). " +
      "Returns structured faults only, never suggested prose. Run it at least once and at most three times.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        graph: { type: "object" },
        regimen: { type: "array", items: { type: "string" }, maxItems: 12 },
        patient_factors: { type: "array", items: { type: "string" }, maxItems: 24 },
        prior_drugs: { type: "array", items: { type: "string" }, maxItems: 20 },
      },
    },
  },
] as const;

export const FORMAL_TOOL_NAMES = new Set<string>(FORMAL_TOOLS.map((t) => t.name));
