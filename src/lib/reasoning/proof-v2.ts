import { LABEL_ANC_FLOORS, LABEL_RENAL_RULES } from "@/lib/reasoning/workbench-safety-organ";
import {
  ANTHRACYCLINE_CUMULATIVE_ATOMS, ANTHRACYCLINE_CUMULATIVE_BASIS, MEDIASTINAL_BASIS, PDL1_BASIS, PLASMA_BASIS, PREOPERATIVE_BASIS,
} from "@/lib/reasoning/workbench-safety";
import { LABEL_SPECIFIC_SAFETY_RULES } from "./label-specific-safety";
import { agents } from "@/data/interactions";
import { decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { siteAuxData } from "@/lib/convex-site";
import { clientTool, DECISION_TOOLS, enumerateAnswers, type DecisionTool } from "@/lib/decision-tools";

const ledger = siteAuxData<{
  papers: Array<{
    pmid: string;
    checkedOn: string;
    source: string;
    abstractSha256: string;
    spanChecks: Array<{ resultId: string; field: string; spanSha256: string; found: boolean; match?: string; location: string }>;
  }>;
}>("recheck/source-snapshots");
import { graph } from "@/lib/graph";
import type { ArgumentGraph, CitedResult } from "./argument";
import { buildLineageContext, pubmedUrl, regulatoryForPassage, traceLineage, walkLineage, type LineageContext } from "./lineage";
import {
  CYTOTOXIC, PLATINUMS, ANTHRACYCLINES, ANTI_CD20, ANTI_VEGF, BLEEDING_HIGH_RISK_LABELLED, BLEEDING_LABELLED, BTK_INHIBITORS, CARDIAC_LVEF_LABELLED_DRUGS,
  CHECKPOINT_INHIBITORS, CYP3A4_INDUCER_TARGETS, CYP3A4_INHIBITOR_TARGETS, CYP3A4_SUBSTRATES, FLUOROPYRIMIDINES, HBV_LABELLED,
  HEPATIC_DELIVERY_PROCEDURES, HER2_DIRECTED, HORMONAL, ILD_HIGH_RISK_ADCS, ILD_LABELLED, NEUROTOXIC, QTC_PLAUSIBLE_MS, QT_MONITORED,
  QT_PROLONGING, QT_START_LIMIT_MS, SAFETY_GATES, SN38_DRUGS,
  qtcBarsStart, safetyRegimens,
} from "./patient-safety";
import { organRules } from "./patient-safety-organ";
import { ddiIndex } from "./patient-safety-ddi";
import { REGIMEN_COMPONENTS, TOPICAL_OPTIONS, systemic } from "./safety-fitness";
import {
  COMBINATION_IDS, EMBRYO_FETAL_TOXIC, LABEL_NO_FETAL_HARM_STATEMENT, NON_DRUG_IDS, PELVIC_RADIOTHERAPY_CANCERS, PELVIC_RADIOTHERAPY_IDS,
  PREGNANCY_CONTRAINDICATED, ROUTE_LABELS,
} from "./reproductive-safety";
import { compileSafetyRulePack, type SafetyRuleSource } from "./safety-rules-compiled";
import { extractDocumentId, hashStatement } from "./statements";
import { lineageCorpus } from "./lineage-export";
import { buildProofBundle, canonicalJson, computeGraphSha256, merkleRoot, proofLeaves, proofTargetOf, sha256Hex } from "./proof";
import {
  invalidProof, manifestBody, projectRendering, replayRendering, signingPayload, verdicts, verifyManifestSignature,
  type ResultCell, type TrustedPublicKey,
  type ProofBundleV2, type ReleaseManifestV2, type Replay, type SourceLocator, type SourceSnapshots, type VerificationV2,
} from "./proof-v2-format";

export type { ProofBundleV2, ReleaseManifestV2, Rendering, Replay, SourceLocator, SourceSnapshots, TrustedPublicKey, VerificationV2 } from "./proof-v2-format";

const digest = (x: unknown) => sha256Hex(canonicalJson(x));
let corpus: ReturnType<typeof lineageCorpus> | undefined;

/** Rebuild the statement registry for edited graphs, retaining the public model and trial indices. */
export function proofContextV2(g: ArgumentGraph, tools: readonly DecisionTool[] = DECISION_TOOLS): LineageContext {
  return buildLineageContext(g, { tools, models: decisionModels, regulatory: REGULATORY_RECORDS, corpus: corpus ??= lineageCorpus() });
}

/** Keep v1's unordered evidence leaves. Commit each ordered array as a whole before the Merkle sort.
 * Counts prevent duplicate evidence leaves disappearing in v1's set fold. Neither release hash is a leaf. */
export function contentRootV2(b: Omit<ProofBundleV2, "contentRoot">) {
  const leaf = (kind: string, x: unknown) => sha256Hex(`leaf:${kind}:${canonicalJson(x)}`);
  return merkleRoot([
    ...proofLeaves(b),
    leaf("schema", [b.schemaVersion, b.claims.length, b.results.length, b.statements.length, b.sources.length]),
    leaf("rendering", b.rendering), leaf("replay", b.replay),
    leaf("locators", b.sourceLocators), leaf("dependencies", b.dependencies),
  ]);
}

/** Resolve a check only for the document actually cited. A cohort's registry fetch
 * says nothing about whether a separate journal article was checked. */
function documentCheck(ctx: LineageContext, url: string, text: string): Pick<SourceLocator, "checkedOn" | "checkScope"> {
  const record = regulatoryForPassage(ctx, url, text).find(r => r.status !== "superseded");
  if (record) return { checkedOn: record.checkedOn, checkScope: "regulatory" };
  const registryId = /^https?:\/\/(?:www\.)?(?:clinicaltrials\.gov\/(?:study|ct2\/show)\/|isrctn\.com\/)(NCT\d{8}|ISRCTN\d+)\b/i.exec(url)?.[1].toUpperCase();
  if (registryId) for (const t of ctx.trialsById.values()) {
    if (t.nct !== registryId) continue;
    const trial = graph().get(t.id);
    if (trial?.kind !== "trial") continue;
    const capture = trial.participation?.find(p => p.nct === registryId)
      ?? trial.alternateParticipation?.find(p => p.registryId === registryId);
    return { checkedOn: capture?.fetchedAt.slice(0, 10) ?? trial.asOf, checkScope: "trial" };
  }
  return { checkedOn: null };
}

function addResultLocators(out: SourceLocator[], ctx: LineageContext, g: ArgumentGraph, id: string) {
  const { pmid, result } = g.results.get(id)!;
  const paper = ctx.papersByPmid.get(pmid);
  const record = paper && graph().get(paper.id);
  const source = result.source;
  const common = {
    pmid, doi: paper?.doi, pmcid: record?.kind === "paper" ? record.pubmedIndex?.pmcid : undefined,
    url: source.url ?? pubmedUrl(pmid), section: source.section,
  };
  const stored = record?.kind === "paper" && record.reportedResults?.find(r => "id" in r && r.id === id);
  const documentId = extractDocumentId(common.url);
  const article = documentId === `pmid-${pmid}` || documentId === common.pmcid?.toLowerCase()
    || (common.doi && common.url.toLowerCase() === `https://doi.org/${common.doi.toLowerCase()}`)
    || (record?.kind === "paper" && record.links.some(l => l.url === common.url));
  const add = (field: string, span: { text: string; location?: string }) => {
    const spanHash = hashStatement(span.text);
    const check = ledger.papers.find(p => p.pmid === pmid && p.spanChecks.some(c =>
      c.resultId === id && c.field === field && c.found && c.spanSha256 === spanHash));
    const passage = stored && (field === "source" ? stored.source : "context" in stored && stored.context);
    // A paper's asOf is a record-level check only. Require the actual stored passage
    // and distinguish it from a successful independent snapshot match on the wire.
    let checked: Pick<SourceLocator, "checkedOn" | "checkScope"> = check
      ? { checkedOn: check.checkedOn, checkScope: "span" }
      : source.url ? documentCheck(ctx, source.url, span.text) : { checkedOn: null };
    if (!checked.checkedOn && article && record?.kind === "paper" && passage && passage.text === span.text
      && stored && stored.source.url === source.url) {
      checked = { checkedOn: record.asOf, checkScope: "paper" };
    }
    if (!checked.checkedOn) {
      const quote = ctx.registry.records.find(s => s.sha256 === spanHash && s.url === common.url
        && !ctx.registry.links.get(s.id)?.mirrors.length);
      if (quote) checked = { checkedOn: quote.checkedOn, checkScope: "statement" };
    }
    out.push({ ...common, id: `result:${id}:${field}`, location: span.location, rawSha256: sha256Hex(span.text), ...checked });
  };
  add("source", source);
  if ("context" in result && result.context) add("context", result.context);
}

/** Expose typed values only for results that supplied this verbatim quote. Do not
 * assign numbers in prose, PubMed ids or a neighbouring quote by numeric coincidence. */
function resultCells(resultId: string, r: CitedResult["result"]): ResultCell[] {
  const cells: ResultCell[] = [];
  const horizon = "landmark" in r ? r.landmark : "horizon" in r ? r.horizon : "restriction" in r ? r.restriction : undefined;
  const timePoint = horizon && typeof horizon === "object" ? `${horizon.value} ${horizon.unit}`
    : "assessment" in r ? r.assessment : "timepoint" in r ? r.timepoint ?? null : null;
  const add = (resultField: string, number: unknown, group: string | null, unit: string | null) => {
    if (typeof number === "number") cells.push({ resultId, resultField, number, group, unit, timePoint });
  };
  const row = (data: Record<string, unknown>, prefix: string, unit: string | null) => {
    const group = typeof data.group === "string" ? data.group : null;
    for (const key of ["percent", "estimatedPercent"]) add(prefix + key, data[key], group, "%");
    for (const key of ["n", "numerator", "denominator"])
      add(prefix + key, data[key], group, ("analysisUnit" in r && r.analysisUnit) || "patients");
    for (const key of ["estimate", "median", "mean", "value", "proportion"]) add(prefix + key, data[key], group, unit);
    for (const key of ["confidenceInterval", "credibleInterval"]) {
      const interval = data[key] as { lower: unknown; upper: unknown; scale?: string } | undefined;
      if (!interval) continue;
      // Bounds printed on another scale from their estimate say which (`scale`); otherwise they share the estimate's.
      const scale = interval.scale === "percent" ? "%" : interval.scale === "proportion" ? unit
        : data.percent !== undefined || data.estimatedPercent !== undefined ? "%" : unit;
      add(prefix + key + ".lower", interval.lower, group, scale);
      add(prefix + key + ".upper", interval.upper, group, scale);
    }
  };
  const unit = "unit" in r && typeof r.unit === "string" ? r.unit : "measure" in r && typeof r.measure === "string" ? r.measure : null;
  row(r, "", unit);
  if ("groups" in r) r.groups?.forEach((gr, i) => {
    if (typeof gr === "object") row(gr, `groups.${i}.`, unit);
  });
  if ("hypothesisTest" in r && r.hypothesisTest && "pValue" in r.hypothesisTest)
    add("hypothesisTest.pValue", r.hypothesisTest.pValue, null, "probability");
  return cells;
}

/** Only compiler-generated witnesses (or the first matching finite table row) can enter a receipt. */
export function buildProofBundleV2ForToolCard(g: ArgumentGraph, toolId: string, cardId: string, ctx = proofContextV2(g)): ProofBundleV2 {
  const target = { kind: "tool-card" as const, toolId, cardId };
  const { output, claims, results, statements, sources, builtFrom } = buildProofBundle(g, target, ctx);
  const tool = ctx.tools.find(t => t.id === toolId)!;
  const card = tool.cards.find(c => c.id === cardId)!;
  const witness = tool.compiled ? tool.compiled.witnesses[cardId] : enumerateAnswers(tool).find(a => tool.decide(a).includes(cardId));
  if (!witness || !tool.decide(witness).includes(cardId)) throw new Error(`No public witness for ${output.id}`);
  const trace = traceLineage(g, target, { context: ctx });
  if (trace.summary.broken.length) throw new Error(`Broken lineage for ${output.id}: ${trace.summary.broken[0].detail}`);
  const dependencies: Record<string, string> = {};
  const caveats = new Map<string, Replay["caveats"][number]>();
  const sourceLocators: SourceLocator[] = [];
  const seen = new Set<string>();
  for (const { data: d } of walkLineage(trace.root)) {
    if (d.kind === "claim") {
      const claim = g.claims.get(d.claimId)!;
      dependencies[`claim:${claim.id}`] = digest([claim, g.gradeClaim(claim.id)]);
      for (const doubt of g.doubts(claim)) {
        const id = `doubt:${doubt.key}`;
        caveats.set(id, { id, text: doubt.statement, status: doubt.status });
      }
      for (const def of g.defeatersOn(claim.id)) {
        dependencies[`defeater:${def.id}`] = digest(def);
        if (def.status !== "resolved") caveats.set(def.id, { id: def.id, status: def.status, text: def.statement });
      }
    } else if (d.kind === "statement") {
      // A single normalised statement can appear at multiple URLs or with different raw whitespace.
      const rawSha256 = sha256Hex(d.text);
      const id = `statement:${d.statementId}:${digest([d.url, rawSha256, d.checkedOn])}`;
      if (!seen.has(id)) {
        const check = d.checkedOn ? { checkedOn: d.checkedOn, checkScope: "statement" as const } : documentCheck(ctx, d.url, d.text);
        sourceLocators.push({ id, url: d.url, ...check, section: d.section, rawSha256 });
      }
      seen.add(id);
      dependencies[`statement:${d.statementId}`] = d.sha256;
    } else if (d.kind === "regulatory") {
      dependencies[`regulatory:${d.recordId}`] = digest(ctx.regulatory.find(r => r.id === d.recordId));
    } else if (d.kind === "decision-option") {
      dependencies[`option:${d.modelId}/${d.optionId}`] = digest(ctx.models.find(m => m.id === d.modelId)?.options.find(o => o.id === d.optionId));
    } else if (d.kind === "model-input") {
      dependencies[`input:${d.inputId}`] = digest(d);
    }
  }
  for (const r of results) {
    addResultLocators(sourceLocators, ctx, g, r.id);
    const source = g.results.get(r.id)!.result.source;
    if (source.url) for (const record of regulatoryForPassage(ctx, source.url, source.text)) {
      if (record.status !== "superseded") dependencies[`regulatory:${record.id}`] = digest(record);
    }
    // Earlier data cuts are audit dependencies, not current sources. A correction to one travels forward.
    let id: string | undefined = r.id;
    const chain = new Set<string>();
    while (id && !chain.has(id)) {
      chain.add(id);
      const cited: CitedResult | undefined = g.results.get(id);
      if (!cited) throw new Error(`Missing result ${id} in ${output.id}`);
      const row = cited.result;
      const cohort = "cohort" in row && row.cohort ? g.cohorts.get(row.cohort) : undefined;
      dependencies[`${id === r.id ? "result" : "history"}:${id}`] = digest([cited, g.bindings.get(id), cohort]);
      id = "supersedes" in row ? row.supersedes : undefined;
    }
  }
  tool.notes.forEach((text, i) => caveats.set(`note:${i}`, { id: `note:${i}`, status: "note", text }));
  const replay: Replay = {
    quoteCells: card.quotes.map(q => results.flatMap(({ id, pmid }) => {
      const { result } = g.results.get(id)!;
      const text = result.source.text.replace(/\s+/g, " ");
      const quote = q.text.replace(/\s+/g, " ");
      return (result.source.url ?? pubmedUrl(pmid)) === q.source.url && (text.includes(quote) || quote.includes(text))
        ? resultCells(id, result) : [];
    })),
    toolId, card, witness, caveats: [...caveats.values()],
    branchPredicates: { inputs: tool.inputs, logic: clientTool(tool).logic, cardIds: tool.cards.map(c => c.id) },
  };
  const status = tool.compiled?.status(witness)[cardId] ?? { eligibility: "applies", dependsOn: [] };
  const { text, ordered } = projectRendering(replay, tool.decide(witness), status);
  const body = {
    schemaVersion: "onco.proof.v2" as const, graphSha256: builtFrom.graphSha256,
    output, claims, results, statements, sources, dependencies, sourceLocators, replay,
    rendering: { ...ordered, visibleTextHash: sha256Hex(text) },
  };
  // A caller editing its JSON receipt must never mutate the compiler's cached program or witness.
  return JSON.parse(JSON.stringify({ ...body, contentRoot: contentRootV2(body) }));
}

/** Assemble the same live tables as the safety compiler's mirror audit. Hash the
 * complete compiled pack including its basis text, not its short rule checksum.
 *
 * `withBoard: false` leaves out the board-only tables and bases, for audits against `contraindicationAlertsFor`,
 * which does not run them. */
export function boardSafetySource(
  g: ArgumentGraph, models: LineageContext["models"] = decisionModels, { withBoard = true }: { withBoard?: boolean } = {},
): SafetyRuleSource {
  const universe = new Set<string>(Object.values(REGIMEN_COMPONENTS).flat());
  for (const m of models) for (const o of m.options) for (const r of safetyRegimens(o)) r.forEach(d => universe.add(d));
  const bases: Record<string, string[]> = {};
  for (const gate of SAFETY_GATES) (bases[gate.id] ??= []).push(gate.basis);
  if (withBoard) Object.assign(bases, {
    "preoperative-unresectable": [PREOPERATIVE_BASIS], "plasma-ctdna-negative": [PLASMA_BASIS], "pdl1-assay": [PDL1_BASIS],
    "anthracycline-cumulative": [ANTHRACYCLINE_CUMULATIVE_BASIS], "anthracycline-after-mediastinal-radiotherapy": [MEDIASTINAL_BASIS],
  });
  const labelSources: Record<string, string> = {};
  for (const { id, dosing } of graph().kind("drug")) if (dosing?.source) labelSources[id] = dosing.source;
  for (const { id, source } of agents) if (source) labelSources[id] = source;
  const ddi = ddiIndex(g, CYP3A4_SUBSTRATES);
  return {
    ...(withBoard ? { board: {
      cytotoxic: CYTOTOXIC, platinums: PLATINUMS, anthracyclineLimits: ANTHRACYCLINE_CUMULATIVE_ATOMS,
      renal: LABEL_RENAL_RULES, anc: LABEL_ANC_FLOORS, labels: LABEL_SPECIFIC_SAFETY_RULES,
    } } : {}),
    lists: {
      checkpoint: CHECKPOINT_INHIBITORS, anthracyclines: ANTHRACYCLINES, her2Directed: HER2_DIRECTED, lvefLabelled: CARDIAC_LVEF_LABELLED_DRUGS,
      neurotoxic: NEUROTOXIC, ildAdcs: ILD_HIGH_RISK_ADCS, ildLabelled: ILD_LABELLED, antiVegf: ANTI_VEGF, fluoropyrimidines: FLUOROPYRIMIDINES,
      sn38: SN38_DRUGS, qtMonitored: QT_MONITORED, qtProlonging: QT_PROLONGING, antiCd20: ANTI_CD20, hbvLabelled: HBV_LABELLED, hormonal: HORMONAL,
      // safety-fitness.ts `systemic`: leucovorin and the regimen ids are not anticancer drugs of their own.
      nonSystemic: [...Object.keys(REGIMEN_COMPONENTS), ...[...universe].filter(d => !systemic([d]).length)],
      btk: BTK_INHIBITORS, bleeding: BLEEDING_LABELLED, bleedingHighRisk: BLEEDING_HIGH_RISK_LABELLED,
      hepaticDeliveryProcedures: HEPATIC_DELIVERY_PROCEDURES, cyp3a4InducerTargets: CYP3A4_INDUCER_TARGETS, cyp3a4InhibitorTargets: CYP3A4_INHIBITOR_TARGETS,
    },
    qt: {
      startLimitMs: QT_START_LIMIT_MS,
      // Kisqali starts only below its limit, so its limit itself bars it (patient-safety.ts `qtcBarsStart`).
      barredAtLimit: Object.keys(QT_START_LIMIT_MS).filter(d => qtcBarsStart(d, QT_START_LIMIT_MS[d])),
      plausibleMs: [QTC_PLAUSIBLE_MS.min, QTC_PLAUSIBLE_MS.max],
    },
    // patient-safety.ts `measuredDrugFindings`: the cumulative cisplatin dose that prompts a review.
    cisplatinCumulativeReviewMgM2: 300,
    organ: { renal: organRules.renal, liver: organRules.liver, counts: organRules.counts },
    // patient-safety-ddi via ReasoningWorkbenchSafetyDdi.ts `ddiWarnings`: the prostate switch gives one drug at a time.
    ddi: { ...ddi, inPlanExceptions: [{ option: "mprost-arpi-switch", perpetrator: "enzalutamide", substrate: "abiraterone" }] },
    pregnancy: {
      contraindicated: PREGNANCY_CONTRAINDICATED, fetalHarm: EMBRYO_FETAL_TOXIC, noStatement: Object.keys(LABEL_NO_FETAL_HARM_STATEMENT),
      notDrugs: [...COMBINATION_IDS, ...NON_DRUG_IDS], routeLabels: ROUTE_LABELS,
    },
    // reproductive-safety.ts `pelvicRadiotherapy` and `abdominalRadiotherapy`, whose word and id lists are not exported.
    radiotherapy: {
      pelvicWords: ["pelvic", "pelvis"], pelvicIds: PELVIC_RADIOTHERAPY_IDS, pelvicCancers: PELVIC_RADIOTHERAPY_CANCERS,
      abdominalIds: ["pancreatic-radiotherapy", "retroperitoneal-radiotherapy"],
    },
    regimens: REGIMEN_COMPONENTS, topical: TOPICAL_OPTIONS, bases, labelSources,
  };
}

export function buildReleaseManifestV2(g: ArgumentGraph, bundles: readonly ProofBundleV2[], ctx = proofContextV2(g)): ReleaseManifestV2 {
  const graphSha256 = computeGraphSha256(g);
  const contentRoots: Record<string, string> = {};
  for (const b of bundles) {
    if (Object.hasOwn(contentRoots, b.output.id) || b.graphSha256 !== graphSha256 || contentRootV2(b) !== b.contentRoot)
      throw new Error(`Duplicate, stale or corrupt receipt for ${b.output.id}`);
    // A self-consistent Merkle tree can still omit an objection. Resolve only
    // the output address from the submission and rebuild all leaves independently.
    const target = proofTargetOf(b.output);
    if (target.kind !== "tool-card") throw new Error(`Expected a tool-card receipt for ${b.output.id}`);
    const rebuilt = buildProofBundleV2ForToolCard(g, target.toolId, target.cardId, ctx);
    if (rebuilt.contentRoot !== b.contentRoot) throw new Error(`Receipt differs from graph reconstruction for ${b.output.id}`);
    contentRoots[b.output.id] = rebuilt.contentRoot;
  }
  const superseded = new Set<string>();
  for (const id of g.results.keys()) if (g.supersededForEstimand(id)) superseded.add(`result:${id}`);
  for (const r of ctx.regulatory) {
    if (r.supersedes) superseded.add(`regulatory:${r.supersedes}`);
    if (r.status === "superseded" || r.status === "withdrawn") superseded.add(`regulatory:${r.id}`);
  }
  for (const s of ctx.registry.records) if (s.supersedes) superseded.add(`statement:${s.supersedes}`);
  const body = {
    schemaVersion: "onco.release.v2" as const, graphSha256, contentRoots, superseded: [...superseded].sort(),
    compilerVersion: "onco.decision-compiler.G4", projectionVersion: "onco.card-rendering.3",
    safetyRulePackSha256: digest(compileSafetyRulePack(boardSafetySource(g, ctx.models), { includeBasisText: true })),
    sourceInventorySha256: digest({
      snapshots: ledger.papers, regulatory: ctx.regulatory, statements: ctx.registry.records,
      papers: ctx.papersByPmid, trials: ctx.trialsById,
      locators: Object.fromEntries(bundles.map(b => [b.output.id, b.sourceLocators])),
    }),
  };
  return { ...body, manifestRoot: digest(body) };
}

/** Sign only the final release, after adding any API-specific fields. */
export async function signReleaseManifestV2<T extends ReleaseManifestV2>(manifest: T, privateKey: CryptoKey, keyId: string): Promise<T> {
  if (!keyId.trim() || digest(manifestBody(manifest)) !== manifest.manifestRoot) throw new Error("Invalid release digest or key id");
  const bytes = new TextEncoder().encode(canonicalJson(signingPayload(manifest, keyId)));
  const signature = await globalThis.crypto.subtle.sign("Ed25519", privateKey, bytes);
  return { ...manifest, signature: { algorithm: "Ed25519", keyId, value: btoa(String.fromCharCode(...new Uint8Array(signature))) } };
}

export async function verifyProofBundleV2(
  b: ProofBundleV2, manifest?: ReleaseManifestV2, snapshots: SourceSnapshots = {}, publicKey?: TrustedPublicKey,
): Promise<VerificationV2> {
  try {
    // Snapshot public JSON before yielding to Web Crypto.
    b = structuredClone(b);
    manifest = structuredClone(manifest);
    const projection = replayRendering(b);
    const reproduced = !!projection && canonicalJson({ ...projection.ordered, visibleTextHash: sha256Hex(projection.text) }) === canonicalJson(b.rendering);
    const manifestRoot = manifest && digest(manifestBody(manifest));
    const hashes = b.sourceLocators.map(l => typeof snapshots[l.id] === "string" ? sha256Hex(snapshots[l.id] as string) : undefined);
    const signature = publicKey === undefined ? "no-key" : await verifyManifestSignature(manifest, publicKey, canonicalJson) ? "verified" : "failed";
    return verdicts(b, manifest, contentRootV2(b), manifestRoot, digest(b.replay.card), reproduced, hashes, signature);
  } catch {
    return invalidProof();
  }
}
