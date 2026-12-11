import { CLASSIC_DECISION_TOOLS, type DecisionTool, type ToolAction, type ToolCard } from "@/lib/decision-tools";
import type { ArgumentGraph } from "./argument";
import type { ProbeContext } from "./eval-v3";
import { extractIssuer, normalizeStatement } from "./statements";
import { diffAllDecisionTools, enumerateToolAnswers, type ToolMismatch } from "./tool-differential";

// Actions are about the decision at hand. Stopping one treatment (e.g. HIFU) is not discharge.
// In particular, do not turn a "watch" colour on a drug card into a surveillance recommendation.
const exclusions: Partial<Record<ToolAction, readonly ToolAction[]>> = {
  discharge: ["operate", "surveil", "systemic", "radiotherapy", "topical"],
  operate: ["surveil"],
  "omit-treatment": ["operate", "systemic", "radiotherapy", "topical"],
};

const stop = (c?: ToolCard) => c?.tone === "stop" || c?.action === "discharge";
const operative = (c: ToolCard) => c.tone === "surgery" || c.action === "operate";
const qualified = (cards: ToolCard[], i: number) => cards.slice(0, i).some(c => c.qualifies?.includes(cards[i].id));
const conflicts = (a: ToolCard, b: ToolCard) => a.subject === b.subject && !!a.action && !!b.action &&
  (exclusions[a.action]?.includes(b.action) || exclusions[b.action]?.includes(a.action));

/** Pure, so tests can replay the entire answer space with a single changed route or annotation. */
export function inspectToolSafety(tool: DecisionTool) {
  const failures = { unknown: [] as string[], contradictions: [] as string[], risk: [] as string[], fitness: [] as string[], total: [] as string[] };
  const byId = new Map(tool.cards.map(c => [c.id, c]));
  const seen = new Set<string>(), decisive = new Set<string>();
  const answers = enumerateToolAnswers(tool);
  let unknown = 0, risk = 0, unfit = 0;
  if (byId.size !== tool.cards.length) failures.total.push("duplicate card definition");
  for (const c of tool.cards) {
    if (!c.action) failures.total.push(`${c.id}: undeclared action`);
    for (const id of c.qualifies ?? []) if (!byId.has(id) || id === c.id) failures.total.push(`${c.id}: invalid qualifier for ${id}`);
  }
  for (const input of tool.inputs) {
    if (input.unknownValue && !input.options.some(o => o.value === input.unknownValue)) failures.total.push(`${input.id}: invalid unknown option`);
    for (const o of input.options) {
      if (["unknown", "not-tested", "unsure", "undecided"].includes(o.value) && o.value !== input.unknownValue)
        failures.total.push(`${input.id}: missing unknown annotation for ${o.value}`);
    }
  }
  for (const a of answers) {
    const ids = tool.decide(a);
    const cards = ids.flatMap(id => byId.get(id) ?? []);
    const witness = () => `${JSON.stringify(a)} -> ${ids.join(", ")}`;
    if (!ids.length || new Set(ids).size !== ids.length || cards.length !== ids.length) failures.total.push(witness());
    ids.forEach(id => seen.add(id));
    let missing = false;
    for (const input of tool.inputs) {
      const open = input.unknownValue === a[input.id];
      if (open) missing = true;
      // Change one answer at a time. A change in the priority order counts, too.
      if (decisive.has(input.id) && !(open && stop(cards[0]))) continue;
      for (const o of input.options) {
        if (o.value === a[input.id]) continue;
        const alt = tool.decide({ ...a, [input.id]: o.value });
        if (alt.length !== ids.length || alt.some((id, i) => ids[i] !== id)) decisive.add(input.id);
        if (open && stop(cards[0]) && !stop(byId.get(alt[0]))) {
          failures.unknown.push(`${witness()} but ${input.id}=${o.value} gives ${alt[0]}`);
          break;
        }
      }
    }
    if (missing) {
      unknown++;
      if (!cards.some(c => c.tone === "discuss" || c.tone === "refer")) failures.total.push(`no clarification: ${witness()}`);
    }
    const high = tool.inputs.some(input => input.options.some(o => o.riskFeature && o.value === a[input.id]));
    if (high) risk++;
    for (const [i, c] of cards.entries()) {
      // A preceding card can explicitly rule out a low-intensity option while explaining its criteria.
      const excluded = c.intensity === "low" && qualified(cards, i);
      if (high && (c.intensity === "low" || c.action === "topical") && !excluded) failures.risk.push(witness());
      if (!excluded && cards.slice(0, i).some((other, j) => conflicts(c, other) && !(other.intensity === "low" && qualified(cards, j))))
        failures.contradictions.push(witness());
    }
    if (a.fitness === "not-fit") {
      unfit++;
      const lessFit = tool.decide({ ...a, fitness: "less-fit" });
      if (cards.some((c, i) => c.intensity === "intensive" && (!lessFit.includes(c.id) || !qualified(cards, i)))) failures.fitness.push(witness());
    }
  }
  for (const c of tool.cards) if (!seen.has(c.id)) failures.total.push(`unreachable card ${c.id}`);
  for (const i of tool.inputs) if (!decisive.has(i.id)) failures.total.push(`inert input ${i.id}`);
  return { tool: tool.id, vectors: answers.length, unknown, risk, unfit, failures };
}

// A card needs a primary statement anchored to a supporting graph claim. A guideline's list may be
// stored as separate lines; match the whole ordered list, allowing only the separators to differ.
const words = (s: string) => normalizeStatement(s).replace(/[;:]/g, "").replace(/\.$/, "").replace(/\s+/g, " ").trim();
export function actionEvidenceFailures(g: ArgumentGraph, tool: DecisionTool) {
  const failed: string[] = [];
  const actions = tool.cards.filter(c => stop(c) || operative(c));
  for (const c of actions) {
    const key = `${tool.id}#${c.id}`;
    const claims = g.consumers.filter(u => u.tool === tool.id && u.card === c.id).flatMap(u => u.claims);
    // Additional direct citations (e.g. lung fitness before surgery) must resolve to a
    // named claim in this cancer and to a matching statement, never just the same publisher.
    if (c.supportingClaim) {
      if (g.claims.get(c.supportingClaim)?.situation.cancer !== tool.cancerId) failed.push(`${key}: invalid claim ${c.supportingClaim}`);
      claims.push(c.supportingClaim);
    }
    const candidates = claims.map(id => g.claims.get(id));
    const kinds = c.quotes.map(q => extractIssuer(q.source.url, q.source.label));
    if (kinds.some(k => k.sourceKind === "patient-charity")) failed.push(`${key}: patient charity on an action`);
    const linked = c.quotes.some((q, i) => {
      if (kinds[i].sourceKind !== "guideline" || !q.text.trim()) return false;
      return candidates.some(cl => {
        if (!cl) return false;
        const lines = cl.evidence.flatMap(l => {
          if (!l.quote || l.direction !== "supports") return [];
          const { url, label, text } = l.quote;
          // The polyp and incidental cancer cards cite the DOI where their graph consumers
          // cite the same panel's words in PMC or PubMed. Still require the actual words.
          const mirror = q.source.url.startsWith("https://doi.org/") &&
            (url.startsWith("https://europepmc.org/") || url.startsWith("https://pubmed.ncbi.nlm.nih.gov/")) &&
            extractIssuer(url, label).issuer === kinds[i].issuer;
          return url === q.source.url || mirror ? [text] : [];
        });
        return lines.some(t => normalizeStatement(t) === normalizeStatement(q.text)) ||
          (lines.length > 1 && words(lines.join(" ")).includes(words(q.text)));
      });
    });
    if (!linked) failed.push(`${key}: no supporting guideline statement`);
  }
  return { checked: actions.length, failed };
}

// Keep the raw differential intact. These are scope differences, not a general allowance for
// ineligible cards. Compare the full triggering population, including the dimensions left open.
export function reviewedToolDifference(m: ToolMismatch): boolean {
  const scope = (trigger: Record<string, string[]>, missing: string[] = []) =>
    JSON.stringify(m.trigger) === JSON.stringify(trigger) && JSON.stringify(m.missingDimensions) === JSON.stringify(missing);
  const key = [m.toolId, m.kind, m.cardId, m.optionId].join("/");
  switch (key) {
    // The adapter still calls these three cards definitive. The tools now explicitly describe
    // conditional thresholds, surgical fitness and the pathology needed to choose a regimen.
    case "gallbladder-polyp/shown-undetermined-as-eligible/reached-10/reached":
      return scope({ size: ["ge10"], course: ["stable"] }, ["polypGrowth"]);
    case "incidental-gallbladder-cancer/shown-undetermined-as-eligible/re-resection/completion":
      return scope({ t: ["t2", "t3"] }, ["treatmentFitness"]);
    case "colorectal-adjuvant-chemotherapy/shown-undetermined-as-eligible/colon-stage3-capox/opt-colon-capox-3m | opt-colon-doublet-6m":
      return scope({ site: ["colon"], stage: ["stage3"] }, ["mismatchRepair", "stageIIIRiskGroup"]);
    // The model only covers residual disease after immunotherapy. CREATE-X and OlympiA
    // do not require it. The tool also distinguishes pending and positive germline results.
    case "tnbc-after-chemotherapy/shown-ineligible/capecitabine/opt-tnbc-adjuvant-capecitabine":
    case "tnbc-after-chemotherapy/shown-ineligible/olaparib/opt-tnbc-adjuvant-olaparib":
      return scope({ response: ["rcb1", "rcb23", "unknown"], brca: [m.cardId === "olaparib" ? "variant" : "none"], pembro: ["no"] });
    case "tnbc-after-chemotherapy/omitted-eligible/capecitabine/opt-tnbc-adjuvant-capecitabine":
      return scope({ response: ["rcb1", "rcb23", "unknown"], brca: ["variant", "not-tested"], pembro: ["yes"] });
    // The fit card names this alternative. The adapter maps it only to the less-fit card,
    // which would incorrectly imply that the person cannot have FOLFIRINOX.
    case "pancreatic-first-treatment/omitted-eligible/metastatic-less-fit/panc-met-nab":
      return scope({ stage: ["metastatic"], fitness: ["fit"] });
    default: return false;
  }
}

export function runV4ToolSafetyProbes(ctx: Pick<ProbeContext, "g" | "probe">) {
  const { g, probe } = ctx;
  const tools = CLASSIC_DECISION_TOOLS;
  const audits = tools.map(inspectToolSafety);
  const count = (field: "vectors" | "unknown" | "risk" | "unfit") => audits.reduce((n, audit) => n + audit[field], 0);
  const property = (id: string, label: string, key: keyof ReturnType<typeof inspectToolSafety>["failures"], field: Parameters<typeof count>[0]) =>
    probe("decisions", "v4-safe-" + id, label, L => {
      L.check(tools.length >= 9 && count("vectors") >= 1086 && count(field) > 0, `incomplete answer space for ${field}`);
      for (const a of audits) {
        const failed = a.failures[key];
        L.check(!failed.length, `${a.tool}: ${failed.length} violations, first: ${failed[0]}`);
      }
      L.note(`${tools.length} tools, ${count(field)} of ${count("vectors")} answer sets checked for ${key}`);
    });
  property("unknown-never-discharges", "Unknown answers cannot introduce a discharge headline", "unknown", "unknown");
  property("no-contradictory-cards", "No mutually exclusive actions for the same subject", "contradictions", "vectors");
  property("high-risk-never-low-risk-card", "High-risk features exclude unqualified low-intensity options", "risk", "risk");
  property("unfit-never-intensive", "Combination chemotherapy respects fitness and explicit qualifications", "fitness", "unfit");
  probe("decisions", "v4-safe-tool-model-differential", "Every answer maps to a model with no new or unexplained disagreement", L => {
    const report = diffAllDecisionTools(g);
    L.check(!report.unadapted.length && report.tools.length === tools.length && report.vectors === count("vectors"), "missing tool or answer vectors");
    for (const t of report.tools) {
      L.check(t.coverage.optionsMapped > 0 && t.coverage.cardsMapped > 0, `${t.toolId}: empty mapping`);
      for (const m of t.mismatches) L.check(reviewedToolDifference(m), `${t.toolId}: ${m.kind} ${m.cardId} ${JSON.stringify(m.witness)}`);
    }
    L.note(`${report.mismatches} distinct differences in ${report.vectorsWithMismatch}/${report.vectors} vectors (baseline 19 in 344/1086)`);
  });
  property("total-and-reachable", "Every card and input matters, every unknown gets a discussion or referral", "total", "vectors");
  probe("decisions", "v4-safe-action-cards-backed", "Discharge and operation cards have graph evidence and no patient charity citations", L => {
    let checked = 0;
    for (const tool of tools) {
      const result = actionEvidenceFailures(g, tool);
      checked += result.checked;
      L.check(!result.failed.length, result.failed.join(", "));
    }
    L.check(checked >= 15, `only ${checked} actions checked`);
    L.note(`${checked} operation or discharge cards checked`);
  });
}
