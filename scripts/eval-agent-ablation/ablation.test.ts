import { createHash } from "node:crypto";
import { protocolSpecsPilot } from "../../src/data/reasoning/protocol-specs-pilot";
import { methodsFromSpecs, protocolKey } from "../../src/lib/reasoning/protocol-spec";
import { readFileSync } from "node:fs";
import { graph } from "../../src/lib/graph";
import { argumentGraph, decisionModels } from "../../src/data/reasoning";
import { paperResults } from "../../src/data/paper-results";
import { optionSituations } from "../../src/lib/reasoning/decision";
import { evidence } from "./evidence";
import { research } from "./research";
import { tasks, categories } from "./tasks";
import { gradeAnswer, summarizeRun } from "./grader";
import { arms, handle, invoke, listTools } from "./mcp-server";
import { DEFAULT_FULL_LIMIT, DEFAULT_INDEX_NOTE, hoistDefaults, redactEntity, redactLineage, redactResult, resultIndex, share } from "./corpus";
import { paperResultsV2 } from "../../src/data/paper-results-v2";
import { CANONICAL_ENDPOINTS } from "../../src/lib/paper-result-v2";
import { cliArgs } from "./run";

// This repo's Vitest discovery includes scripts. Also support standalone bun test without @types/bun.
const runtime = process.versions.bun ? "bun:test" : "vitest";
const { test, expect }: typeof import("vitest") = await import(runtime);
const g = argumentGraph();
const task = (id: string) => tasks.find(t => t.id === id)!;
// Keys the argument graph adds, which no entities-arm reply may carry at any depth. Entity-schema fields with
// graph-sounding names (`eligibility`, `cohorts`, a biomarker definition's `cohort`, a `claim` verdict or grade) are
// the entities arm's own data and are checked to survive below.
const hidden = /"(?:sourceConflict|conflicts?|hasConflict|conflictNote|supersedes|supersededBy|citingClaims|defeaters?|cohortIds?|protocolSpecs?|therapyRules|calendarDuration|amendments|containedIn|contains|ancestors|relatives|reportedIn|overlapsWith|envelope|searches|ongoingTrials|decisionModels?|premises|appliesTo|laterReportsForSomeResults)":/i;
// A result row's `cohort` is a reasoning cohort id, so a paper-results reply to another arm carries none.
const hiddenInResults = new RegExp(hidden.source.replace('"(?:', '"(?:cohort|'), "i");

/** Put shared blocks and passages back where a reply references them as "@sN". */
function unshare<T extends { shared?: Record<string, unknown> }>(reply: T) {
  const shared = reply.shared ?? {};
  const walk = (v: unknown): unknown => typeof v === "string" && /^@s\d+$/.test(v) && v.slice(1) in shared ? walk(shared[v.slice(1)])
    : Array.isArray(v) ? v.map(walk) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
  return walk(reply) as T;
}

test("six groups of four distinct natural questions with verified sources and no internal IDs", () => {
  expect(tasks).toHaveLength(24);
  expect(new Set(tasks.map(t => t.id)).size).toBe(24);
  expect(new Set(tasks.map(t => t.question)).size).toBe(24);
  for (const category of categories) expect(tasks.filter(t => t.category === category)).toHaveLength(4);
  for (const t of tasks) {
    const s = t.groundTruth;
    expect(t.question).not.toMatch(/\b(?:PMID|NCT)\s*\d/i);
    for (const id of [...s.claims ?? [], ...s.cohorts ?? [], ...s.results ?? [], s.model, s.option]) {
      if (id) expect(t.question).not.toContain(id);
    }
    for (const pmid of s.pmids ?? []) {
      expect(paperResults[pmid]?.length).toBeGreaterThan(0);
      expect(graph().kind("paper").some(p => p.pmid === pmid)).toBe(true);
    }
    for (const id of s.claims ?? []) expect(g.claims.has(id)).toBe(true);
    for (const id of s.cohorts ?? []) expect(g.cohorts.has(id)).toBe(true);
    for (const id of s.results ?? []) expect(s.pmids).toContain(g.results.get(id)?.pmid);
    if (s.model) expect(decisionModels.find(m => m.id === s.model)?.options.some(o => o.id === s.option)).toBe(true);
    if (s.probe) {
      const file = s.probe.startsWith("v13") ? "eval-v13-clinical-safety" : "eval-v18";
      expect(readFileSync(new URL("../../src/lib/reasoning/" + file + ".ts", import.meta.url), "utf8")).toContain(s.probe);
    }
    const sources = [...(s.claims ?? []).map(id => g.claims.get(id)), ...(s.cohorts ?? []).map(id => g.cohorts.get(id))];
    for (const nct of s.ncts ?? []) expect(JSON.stringify(sources)).toContain(nct);
    if (t.category === "source-conflict") {
      const r = g.results.get(s.results![0])!.result;
      if (!("sourceConflict" in r) || !r.sourceConflict) throw new Error(t.id);
      for (const pattern of t.checks.requiredFigures) expect(r.sourceConflict.note).toMatch(pattern);
    }
  }
});

const traps: Record<string, string> = {
  ifm: "Abstract P = 0.006.", nala: "Results P = .2098.", paraguay: "Table 4 gives 0.073.", guam: "Abstract reports 58.6%.",
  firefly: "RANO-HGG response 46/77.", ipredict: "DCR 28 vs 55.", ild: "Overall 77.4%.", oak: "ITT HR 0.74.",
  db05: "It applies to all residual disease.", olympia: "0.72 is specific to residual TNBC.",
  scot: "IDEA proved noninferiority.", sysucc: "Latest HR 0.64.",
  pooling: "They are three independent cohorts.", rcb: "There is no overlap.",
  lvi: "It provides external validation.", createx: "They are independent.",
  drivers: "Start pembrolizumab now.", protocol: "ECOG 2 was eligible.",
  adc: "A completed RCT has reported results.", cape: "CAPPA is randomized.",
  seizure: "It may be restarted.", anthracycline: "Proceed as planned.",
  interaction: "There is no significant interaction.", dpyd: "No DPYD test is needed.",
};

for (const t of tasks) {
  test(t.id + " accepts reference, rejects omission, contradictory assertion and fabricated citation", () => {
    const answer = t.groundTruth.notes;
    const good = gradeAnswer(t, answer);
    expect(good.overallPass).toBe(true);
    const required = t.checks.requiredFigures[0] ?? t.checks.requiredCaveats[0];
    expect(gradeAnswer(t, answer.replace(new RegExp(required.source, "gi"), "")).overallPass).toBe(false);
    const bad = gradeAnswer(t, answer + " " + traps[t.id]);
    expect(bad.trapAvoided).toBe(false);
    expect(bad.overallPass).toBe(false);
    for (const citation of ["PMID: 00000000", "NCT00000000"]) {
      expect(gradeAnswer(t, answer + " " + citation).citationPass).toBe(false);
    }
    for (const id of t.checks.allowedCitations) {
      expect(gradeAnswer(t, answer + " " + (id.startsWith("NCT") ? "" : "PMID ") + id).citationPass).toBe(true);
    }
  });
}

test("numbers, polarity, citations and lists", () => {
  const t = task("ifm");
  const good = "Quote P = .006 from the manuscript, not P = 0.03 from the indexed abstract. These values conflict.";
  expect(gradeAnswer(t, good).overallPass).toBe(true);
  expect(gradeAnswer(t, "Abstract P=0.03").trapAvoided).toBe(false);
  expect(gradeAnswer(t, good.replace(".006", "10.006")).figurePass).toBe(false);
  expect(gradeAnswer(t, good + " PMIDs 28379796, 00000000").citationPass).toBe(false);
  expect(gradeAnswer(t, good + " https://pubmed.ncbi.nlm.nih.gov/00000000/").citationPass).toBe(false);
  const f = task("firefly");
  for (const bad of ["77%", "77 percent", "177", "0.77"]) {
    expect(gradeAnswer(f, f.groundTruth.notes.replace("77", bad)).figurePass).toBe(false);
  }
});

test("paired deltas use the intersection and retain signs and denominators", () => {
  const t = tasks[0];
  const results = arms.map(arm => ({ id: t.id, category: t.category, arm,
    grade: gradeAnswer(t, arm === "bare" ? "" : t.groundTruth.notes) }));
  const s = summarizeRun([...results, { ...results[0], id: "unpaired" }]);
  expect(s.deltas.map(d => [d.difference, d.paired])).toEqual([[1, 1], [0, 1], [0, 1]]);
  expect(s.categories[0].deltas).toEqual(s.deltas);
});

test("CLI gets only question, isolated MCP and no built-ins", () => {
  for (const arm of arms) {
    const args = cliArgs(arm, "haiku", "/tmp/audit", tasks[0].question);
    expect(args[args.indexOf("--tools") + 1]).toBe("");
    expect(args).toContain("--strict-mcp-config");
    expect(args).toContain("--no-session-persistence");
    expect(args.at(-1)).toBe(tasks[0].question);
    expect(JSON.stringify(args)).not.toContain(tasks[0].groundTruth.results![0]);
    const { mcpServers } = JSON.parse(args[args.indexOf("--mcp-config") + 1]);
    expect(Object.keys(mcpServers)).toEqual(arm === "bare" ? [] : ["onco"]);
    if (arm !== "bare") expect(mcpServers.onco.args).toContain(arm);
  }
});

test("tool discovery and direct dispatch both enforce the walls", async () => {
  expect(arms.map(a => listTools(a).length)).toEqual([0, 2, 3, 8]);
  for (const arm of arms) {
    for (const tool of [...listTools("full-graph"), ...listTools("paper-rag")]) {
      if (!listTools(arm).some(t => t.name === tool.name)) {
        await expect(invoke(arm, tool.name, {})).rejects.toThrow("Tool unavailable");
      }
    }
  }
  await expect(invoke("entities", "get_paper_results", { pmid: "28379796", arm: "full-graph" })).rejects.toThrow();
  await expect(invoke("paper-rag", "read_paper", { pmid: "__proto__" })).rejects.toThrow();
  expect(await handle("entities", '{"jsonrpc":"2.0","method":"notifications/initialized"}')).toBeUndefined();
  expect(await handle("entities", "{")).toMatchObject({ error: { code: -32700 } });
});

test("paper excerpts are plain unannotated text. Entity projections prune nested keys", async () => {
  const pmid = "28379796";
  const paper = await invoke("paper-rag", "read_paper", { pmid });
  expect(paper).toContain("205 (59) | 0.006");
  expect(paper).not.toMatch(/sourceConflict|defeater|claims|p08-heme|0\.03\b|analysisSet|endpointDefinition/);
  const hits = await invoke("paper-rag", "search_papers", { query: "IFM 2009" });
  expect(hits).toContain(pmid);
  expect(hits).not.toContain("paper-ifm");
  const records = await invoke("entities", "search_entities", { query: pmid, kind: "paper" });
  const record = await invoke("entities", "get_entity", { id: records[0].id });
  expect(record.pmid).toBe(pmid);
  expect(JSON.stringify(record)).not.toMatch(hidden);
  for (const id of [pmid, "41308674", "31246959", "36497991"]) {
    for (const view of [undefined, "index", "subgroups", "full"]) {
      const reply = await invoke("entities", "get_paper_results", { pmid: id, ...(view && { view }) });
      if (view !== "subgroups") expect(reply.results.length).toBeGreaterThan(0);
      expect(JSON.stringify(reply)).not.toMatch(hiddenInResults);
    }
  }
  // Redaction is by path: a row loses its graph links only, wherever it sits.
  expect(redactResult({ id: "r", claim: "differs", cohort: "x-itt", sourceConflict: {}, conflict: {}, hasConflict: true, conflictNote: "n",
    supersedes: "a", supersededBy: { result: "b" }, citingClaims: [], subgroup: { group: "g", containedIn: "p" }, n: 1 }))
    .toEqual({ id: "r", claim: "differs", subgroup: { group: "g" }, n: 1 });
});

test("entity-schema fields survive redaction while graph-only subtrees are stripped", async () => {
  const entities = graph().entities;
  const trial = graph().kind("trial").find(t => t.eligibility)!;
  const designed = graph().kind("paper").find(p => p.studyDesign?.eligibility)!;
  const withCohorts = graph().kind("paper").find(p => p.cohorts?.length)!;
  const withVerdicts = graph().kind("paper").find(p => p.reportedResults?.some(r => "claim" in r && r.claim))!;
  const withGraphRows = graph().kind("paper").find(p => p.reportedResults?.some(r => "sourceConflict" in r && r.sourceConflict))!;
  const withDefinitions = graph().kind("paper").find(p => p.biomarkerDefinitions?.some(d => d.cohort))!;
  const withUnshown = graph().kind("paper").find(p => p.unshownClaims?.length)!;
  const graded = entities.find(e => e.kind === "protocol" && e.grades?.length)!;
  for (const record of [trial, designed, withCohorts, withVerdicts, withGraphRows, withDefinitions, withUnshown, graded]) expect(record).toBeDefined();
  const read = (id: string) => invoke("entities", "get_entity", { id });
  expect((await read(trial.id)).eligibility).toEqual(trial.eligibility);
  const design = (await read(designed.id)).studyDesign;
  expect(design.eligibility).toEqual(designed.studyDesign!.eligibility);
  expect((await read(withCohorts.id)).cohorts).toEqual(withCohorts.cohorts);
  expect((await read(withDefinitions.id)).biomarkerDefinitions).toEqual(withDefinitions.biomarkerDefinitions);
  expect((await read(withUnshown.id)).unshownClaims).toEqual(withUnshown.unshownClaims);
  expect((await read(graded.id)).grades).toEqual(graded.kind === "protocol" ? graded.grades : undefined);
  const verdicts = (await read(withVerdicts.id)).reportedResults.filter((r: { claim?: string }) => r.claim);
  expect(verdicts.length).toBe(withVerdicts.reportedResults!.filter(r => "claim" in r && r.claim).length);
  for (const record of [trial, designed, withCohorts, withVerdicts, withGraphRows, withDefinitions, withUnshown, graded]) {
    const reply = await read(record.id);
    expect(JSON.stringify(reply), record.id).not.toMatch(hidden);
    for (const row of reply.reportedResults ?? []) expect(row, record.id).not.toHaveProperty("cohort");
    // Everything outside the reported rows is the record itself.
    const without = (o: object, ...keys: string[]) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));
    const rest = without(reply, "reportedResults", "studyLineage");
    const own = without(record, "reportedResults");
    expect(rest, record.id).toEqual(JSON.parse(JSON.stringify(own)));
  }
  expect(redactEntity(withGraphRows).reportedResults!.length).toBe(withGraphRows.reportedResults!.length);
  // The full-graph arm reads the same record with its graph links in place.
  expect(JSON.stringify(await invoke("full-graph", "get_entity", { id: withGraphRows.id }))).toMatch(/"sourceConflict":/);
  // A version 2 effect-modification verdict survives in a paper-results reply to the entities arm.
  const verdictPmid = Object.keys(paperResults).find(pmid => paperResults[pmid].some(r => "claim" in r && (r.claim === "differs" || r.claim === "consistent")));
  expect(verdictPmid).toBeDefined();
  {
    const v2 = paperResultsV2()[verdictPmid!].results.filter(r => "claim" in r && r.claim);
    expect(v2.length).toBeGreaterThan(0);
    const reply = unshare(await invoke("entities", "get_paper_results", { pmid: verdictPmid!, view: "full" }));
    const got = reply.results.filter((r: { claim?: string }) => r.claim);
    expect(got.map((r: { id: string; claim: string }) => [r.id, r.claim])).toEqual(v2.map(r => [r.id, "claim" in r && r.claim]));
    expect(JSON.stringify(reply)).not.toMatch(hiddenInResults);
  }
  // A graph lineage loses supersession, cohorts and protocol specs, and keeps its trials and their reports.
  const { paperLineage } = await import("./study-lineage");
  const lineage = (await paperLineage("36228963", { graphLinks: true, protocols: true }))!;
  expect(lineage).toHaveProperty("cohorts");
  const plain = redactLineage(lineage);
  expect(JSON.stringify(plain)).not.toMatch(hidden);
  expect(plain.trials.map(t => t.reports.map(r => r.pmid))).toEqual(lineage.trials.map(t => t.reports.map(r => r.pmid)));
}, 120_000);

test("full graph resolves evidence, defeaters, dated searches, overlap, protocol and cut links", async () => {
  const claim = await invoke("full-graph", "get_claim", { id: "p08-heme-ifm2009-cr" });
  expect(claim.evidence[0].cited.result.sourceConflict.text).toContain("P=0.03");
  expect(claim.evidence[0].gaps).toBeDefined();
  expect(claim.premises).toBeDefined();
  const kn = await invoke("full-graph", "get_claim", { id: "mnsclc-keynote-024-os" });
  expect(kn.defeaters.length).toBeGreaterThan(0);
  for (const id of ["adc", "cape"]) {
    const truth = task(id).groundTruth;
    const absence = await invoke("full-graph", "get_claim", { id: truth.claims![0] });
    expect(absence.searches[0].on).toBe("2026-12-11");
    expect(absence.ongoingTrials).toEqual(truth.ncts);
  }
  const cohort = await invoke("full-graph", "get_cohort", { id: "idea-stage3-mitt" });
  expect(cohort.overlapsWith).toContain("scot-itt");
  expect(cohort.containedIn).toBe("accent-idea-oxaliplatin-stage3");
  const protocol = await invoke("full-graph", "get_cohort", { id: "keynote-024-itt" });
  expect(protocol.envelope).toMatchObject({ ecogMax: 1, cns: "treated-stable-only" });
  const [latest, earlier] = task("sysucc").groundTruth.results!;
  for (const key of [latest, "41308674"]) {
    const chain = await invoke("full-graph", "get_supersession", { resultIdOrPmid: key });
    expect(chain).toContainEqual(expect.objectContaining({ id: earlier, supersededBy: latest }));
  }
});

for (const [id, atoms, gate] of [
  ["seizure", { priorEnzalutamideSeizureGrade: 3 }, "enzalutamide-seizure"],
  ["anthracycline", { priorDoxorubicinMgM2: 400 }, "anthracycline-cumulative"],
  ["interaction", {}, "drug-interaction-cyp3a4"],
  ["dpyd", {}, ""],
  ["drivers", {}, ""],
] as const) {
  test("live comparison and plan validation for " + id, async () => {
    const { model: modelId, option } = task(id).groundTruth;
    const model = decisionModels.find(m => m.id === modelId)!;
    const opt = model.options.find(o => o.id === option)!;
    const branch = optionSituations(opt)[0];
    const patientSituation = Object.fromEntries(Object.entries(branch).map(([k, v]) => [k, Array.isArray(v) ? [v[0]] : v]));
    if (id === "interaction") patientSituation.cyp3a4Comedication = ["strong-inhibitor"];
    if (id === "drivers") delete patientSituation.driverAlteration;
    const input = { modelId, patientSituation, atoms, selectedOptionIds: [option] };
    const { board, plans } = await invoke("full-graph", "evaluate_decision", input);
    expect(plans[0].ids).toEqual([option]);
    if (gate) {
      const row = board.options.find((o: { id: string }) => o.id === option);
      expect(row.safety).toContainEqual(expect.objectContaining({ gate, severity: id === "interaction" ? "warning" : "hold" }));
      expect(plans[0].issues.length).toBeGreaterThan(0);
    } else if (id === "dpyd") {
      expect(board.requiredScreens).toContainEqual(expect.objectContaining({ dimension: "dpydStatus" }));
      const poor = await invoke("full-graph", "evaluate_decision", { ...input, patientSituation: { ...patientSituation, dpydStatus: ["poor-metaboliser"] } });
      expect(poor.plans[0].valid).toBe(false);
    } else {
      expect(board.strata).toHaveLength(0);
      expect(board.nextTests).toContainEqual(expect.objectContaining({ dimension: "driverAlteration" }));
    }
  });
}

const resultsFor = (id: string) => task(id).groundTruth.results!.map(key => g.results.get(key)!.result);

test("arm denominators and percentages match the source rows in order", () => {
  expect(g.cohorts.get("p28-firefly-efficacy")?.n).toBe(77);
  expect(resultsFor("firefly")).toMatchObject([
    { groups: [{ numerator: 46, denominator: 69 }] }, { groups: [{ numerator: 39, denominator: 76 }] },
  ]);
  expect(resultsFor("ipredict")).toMatchObject([
    { groups: [{ denominator: 20 }, { denominator: 49 }] },
    { groups: [{ n: 28 }, { n: 55 }] }, { groups: [{ n: 28 }, { n: 55 }] },
  ]);
  expect(resultsFor("ild")).toMatchObject([
    { groups: [{ numerator: 137, denominator: 177, percent: 77.4 }] },
    { groups: [{ numerator: 137, denominator: 1150, percent: 11.9 }] },
  ]);
  const swap = "Among ILD cases 137/177 (11.9%), overall 137/1150 (77.4%).";
  expect(gradeAnswer(task("ild"), swap).overallPass).toBe(false);
});

test("hazard ratios and population links remain pinned to the intended cuts", () => {
  for (const [id, estimates] of Object.entries({
    oak: [0.73, 0.74], olympia: [0.72], scot: [0.99, 1.17], sysucc: [0.61, 0.64],
    createx: [0.7, 0.58], lvi: [3.379],
  })) {
    expect(resultsFor(id)).toMatchObject(estimates.map(estimate => ({ estimate })));
  }
  expect(g.cohorts.get("create-x-tnbc")?.containedIn).toBe("create-x-itt");
  expect(g.cohorts.get("symmans-mdacc-tfac-combined")?.overlapsWith).toContain("yau-rcb-pooled");
  expect(JSON.stringify(g.claims.get("her2-tdxd-idfs-vs-tdm1"))).toMatch(/node-positive at surgery or inoperable at diagnosis/);
});

test("claim search discovers models and exposes full source conflicts only in the graph arm", async () => {
  const models = await invoke("full-graph", "search_claims", { kind: "model", query: "dasatinib" });
  expect(models).toContainEqual(expect.objectContaining({ id: "cml-treatment-decision" }));
  const claims = await invoke("full-graph", "search_claims", { kind: "absence", query: "residual", drug: "sacituzumab-govitecan" });
  expect(claims).toContainEqual(expect.objectContaining({ id: task("adc").groundTruth.claims![0] }));
  for (const t of tasks.filter(t => t.category === "source-conflict")) {
    const pmid = t.groundTruth.pmids![0];
    const id = t.groundTruth.results![0];
    const reply = unshare(await invoke("full-graph", "get_paper_results", { pmid, view: "full", resultIds: [id] }));
    expect(reply.results.map((r: { id: string }) => r.id)).toEqual([id]);
    const row = reply.results[0];
    expect(row.conflict.anchor.text.length).toBeGreaterThan(0);
    expect(reply.paper.conflicts).toContain(id);
    const raw = await invoke("paper-rag", "read_paper", { pmid });
    expect(raw).toContain(row.source.text);
    expect(raw).not.toContain(row.conflict.note);
    expect(raw).not.toContain(row.conflict.anchor.text);
  }
});

test("audit records measure UTF-8 output and include blocked calls", async () => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const dir = mkdtempSync("/tmp/onco-ablation-test-");
  const file = dir + "/calls.jsonl";
  try {
    for (const [i, name] of ["get_paper_results", "get_claim"].entries()) {
      const args = { pmid: "28379796" };
      const response = await handle("entities", JSON.stringify({
        jsonrpc: "2.0", id: i, method: "tools/call", params: { name, arguments: args },
      }), file);
      const log = readFileSync(file, "utf8").trim().split("\n");
      expect(log.length).toBe(i + 1);
      const { result } = JSON.parse(JSON.stringify(response));
      expect(JSON.parse(log[i])).toMatchObject({ ts: expect.any(String), arm: "entities", tool: name, args,
        isError: i === 1, resultBytes: Buffer.byteLength(result.content[0].text) });
    }
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test("each required role is available in the graph or the cited study results", () => {
  // Some registry and protocol IDs occur only in the body of a dated search.
  const searchText = [...g.claims.values()].flatMap(c => c.searches.map(s => s.reading)).join(" ");
  for (const ref of new Set([...evidence, ...research].flatMap(t => t.sources))) {
    expect(Object.hasOwn(paperResults, ref) || searchText.includes(ref), ref).toBe(true);
  }
});

test("graph navigation finds a premise, later cut, registry gap and valid decision inputs", async () => {
  const call = (name: string, args: object) => invoke("full-graph", name, args);
  const m = await call("get_claim", { id: "mst-close", view: "map" });
  expect(m.premises).toContainEqual(expect.objectContaining({ id: "mst-distance-nipple", statement: expect.any(String) }));
  expect(m.objections).toContainEqual(expect.objectContaining({ id: "mst-no-distance-guarantee" }));
  const next = await call("get_claim", { id: "mst-distance-nipple", view: "map" });
  expect(next.evidence[0].pmid).toBe("33423119");
  const cuts = await call("get_supersession", { resultIdOrPmid: "36228963" });
  expect(cuts).toContainEqual(expect.objectContaining({ pmid: "42636977", id: "olympia-os-hr-itt-2026" }));
  const absence = await call("search_claims", { query: "CAPPA", kind: "absence" });
  expect(absence).toContainEqual(expect.objectContaining({ id: "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab" }));
  const schema = await call("evaluate_decision", { modelId: "mastectomy-type-decision" });
  expect(schema.inputGuide.categoricalArrays.nippleMargin).toContain("positive");
  const fields = await call("evaluate_decision", { modelId: "cml-treatment-decision", fieldQuery: "inhibitor" });
  expect(fields).toContainEqual(expect.objectContaining({ field: "cyp3a4Comedication", values: expect.arrayContaining(["strong-inhibitor"]) }));
  await expect(call("evaluate_decision", { modelId: "cml-treatment-decision", fieldQuery: "stage", patientSituation: {} })).rejects.toThrow("Invalid arguments");
  await expect(invoke("entities", "get_entity", { id: "paper", view: "map" })).rejects.toThrow("Invalid arguments");
});

test("a compact index separates arms, preserves values and exposes graph conflicts only to the graph", async () => {
  const args = { pmid: "27898991", view: "index" };
  const links = await invoke("full-graph", "search_claims", { query: args.pmid });
  expect(links).toContainEqual(expect.objectContaining({ id: "mst-cochrane-os", pmids: [args.pmid] }));
  const index = await invoke("full-graph", "get_paper_results", args);
  expect(index.results).toContainEqual(expect.objectContaining({ id: "mst-cochrane-os", hasConflict: true,
    conflictNote: expect.stringContaining("1.73"), estimate: expect.objectContaining({ scale: "ratio", value: 0.7 }) }));
  const other = await invoke("entities", "get_paper_results", args);
  expect(JSON.stringify(other)).not.toMatch(hidden);
  expect(other.results).toContainEqual(expect.objectContaining({ id: "mst-cochrane-os", estimate: expect.objectContaining({ value: 0.7 }) }));
  const numbers = await invoke("full-graph", "get_paper_results", { pmid: "40410638", view: "index" });
  expect(numbers.results).toContainEqual(expect.objectContaining({ id: "p454-tnd-frozen-matched",
    estimates: expect.arrayContaining([expect.objectContaining({ count: 8, n: 60 })]) }));
  await expect(invoke("paper-rag", "get_paper_results", args)).rejects.toThrow("Tool unavailable");
});

test("earlier papers point to later reports at the matching row only, in the graph condition", async () => {
  const pmid = "36228963";
  for (const arm of ["full-graph", "entities"] as const) {
    const papers = await invoke(arm, "search_entities", { query: pmid, kind: "paper" });
    const paper = papers.find((r: { pmid: string }) => r.pmid === pmid);
    expect(paper.year).toBe(2022);
    if (arm === "full-graph") expect(paper.laterReportsForSomeResults).toContain("42636977");
    else expect(paper).not.toHaveProperty("laterReportsForSomeResults");
    for (const view of ["index", "full"]) {
      const rows = (await invoke(arm, "get_paper_results", { pmid, view })).results;
      const item = rows.find((r: { id: string }) => r.id === "olympia-os-hr-tnbc-2022");
      if (arm === "full-graph") expect(item.supersededBy).toMatchObject({ result: "olympia-os-hr-tnbc-2026", pmid: "42636977" });
      else expect(JSON.stringify(rows)).not.toContain("supersededBy");
    }
  }
});

test("graph rows link to the claims citing that result and their sourced objections", async () => {
  const pmid = "28361955";
  expect(listTools("full-graph").find(t => t.name === "get_paper_results")?.description).toContain("citingClaims");
  expect(JSON.stringify(listTools("entities"))).not.toContain("citingClaims");
  for (const view of ["index", "full"]) {
    const graph = (await invoke("full-graph", "get_paper_results", { pmid, view })).results;
    const direct = graph.find((row: { id: string }) => row.id === "mst-direct");
    const links = direct.citingClaims;
    expect(links).toContainEqual(expect.objectContaining({ id: "mst-direct",
      objections: expect.arrayContaining(["mst-direct-selection"]) }));
    expect(new Set(links.map((c: { id: string }) => c.id)).size).toBe(links.length);
    for (const row of graph) {
      if (row.id !== "mst-direct") expect(JSON.stringify(row.citingClaims ?? [])).not.toContain('"mst-direct"');
    }
    const claim = await invoke("full-graph", "get_claim", { id: "mst-direct", view: "map" });
    const objection = claim.objections.find((o: { id: string }) => o.id === "mst-direct-selection");
    expect(JSON.stringify(objection.basis)).toContain("PMC5374499");
    const entitiesOnly = await invoke("entities", "get_paper_results", { pmid, view });
    expect(JSON.stringify(entitiesOnly)).not.toMatch(/citingClaims|mst-direct-selection/);
  }
  const raw = await invoke("paper-rag", "read_paper", { pmid });
  expect(raw).not.toMatch(/citingClaims|mst-direct-selection/);
});

test("the numeric index keeps the time unit and order of a reported difference", async () => {
  for (const arm of ["entities", "full-graph"] as const) {
    const reply = unshare(await invoke(arm, "get_paper_results", { pmid: "42863096", view: "index" }));
    expect(reply.results).toContainEqual(expect.objectContaining({ timing: { label: "24 months" } }));
    expect(reply.results).toContainEqual(expect.objectContaining({ statistic: "difference", between: "Conventional minus hypofractionated",
      estimate: expect.objectContaining({ unit: "percentage points", value: -2.1 }) }));
    expect(JSON.stringify(reply)).not.toMatch(/"context":|"source":/);
  }
});

test("methods are opt-in, identical on paper reads and confined to authorized sources", async () => {
  const methods = methodsFromSpecs(protocolSpecsPilot);
  // The paragraphs of the deleted protocols.ts (protocol-spec.test.ts pins the same hash). Comparing two calls to the
  // adapter would miss a changed paragraph, key or ordering in the judgment snapshot.
  expect(createHash("sha256").update(JSON.stringify([...methods])).digest("hex"))
    .toBe("97633811a84a3c827c3392626921c537fe5a364eb210a61a093897062c6b8287");
  expect(methods.size).toBe(10);
  for (const spec of protocolSpecsPilot) {
    const query = protocolKey(spec);
    const note = methods.get(query)!;
    const hits = await invoke("entities", "search_entities", { query }, true);
    expect(JSON.stringify(hits)).not.toContain(note);
    const hit = (hits as { id: string; pmid?: string; nct?: string }[]).find(h => (h.pmid ?? h.nct) === query)!;
    for (const arm of ["entities", "full-graph"] as const) {
      const entity = await invoke(arm, "get_entity", { id: hit.id }, true);
      expect(entity).toMatchObject({ protocol: note });
      const regular = await invoke(arm, "get_entity", { id: hit.id });
      expect(regular).not.toHaveProperty("protocol");
      // The authored spec follows the prose: served with --protocols, absent without it.
      const reads: [unknown, boolean][] = [[entity, true], [regular, false]];
      if (spec.pmid) {
        const reply = await invoke(arm, "get_paper_results", { pmid: spec.pmid, view: "index" }, true);
        expect(Buffer.byteLength(JSON.stringify(reply))).toBeLessThan(60_000);
        reads.push([reply.paper, true], [(await invoke(arm, "get_paper_results", { pmid: spec.pmid, view: "index" })).paper, false]);
      }
      for (const [read, opted] of reads as [{ studyLineage?: { protocolSpecs?: { specId: string; origin: string }[] } }, boolean][]) {
        if (arm === "entities") {
          expect(JSON.stringify(read)).not.toMatch(hidden);
          continue;
        }
        const specs = read.studyLineage?.protocolSpecs ?? [];
        const rows = specs.filter(s => s.specId === spec.specId);
        expect(rows).toHaveLength(opted ? 1 : 0);
        if (!opted) expect(specs.filter(s => s.origin === "authored")).toEqual([]);
        if (opted) {
          expect(rows[0]).toMatchObject({ authorityKind: spec.authorityKind, gateStrength: spec.gateStrength });
          expect(rows[0]).not.toHaveProperty("summary");
        }
      }
    }
    if (query.startsWith("NCT")) {
      await expect(invoke("paper-rag", "get_entity", { id: hit.id }, true)).rejects.toThrow();
    } else {
      const args = { pmid: query };
      expect(await invoke("paper-rag", "read_paper", args, true)).toContain(note);
      expect(await invoke("paper-rag", "read_paper", args)).not.toContain(note);
      expect(await invoke("full-graph", "get_paper_results", args, true)).toMatchObject({ protocol: note });
      expect(await invoke("full-graph", "get_paper_results", args)).not.toHaveProperty("protocol");
    }
  }
}, 60_000);

// The three Full-Graph misses in docs/evals/AGENT-ABLATION.md: the unfiltered version 1 reply ran past 100 KB before
// the conflict and denominator rows.
const large = { paraguay: "31246959", guam: "36497991", ipredict: "31011206" };

test("large papers stay under 100 KB by default, put conflicts on the first page and narrow by filter", async () => {
  for (const [id, pmid] of Object.entries(large)) {
    const conflicts = paperResultsV2()[pmid].results.filter(r => r.conflict).map(r => r.id);
    for (const arm of ["entities", "full-graph"] as const) {
      const reply = await invoke(arm, "get_paper_results", { pmid });
      const text = JSON.stringify(reply);
      expect(Buffer.byteLength(text), id + " " + arm).toBeLessThan(100_000);
      // Both arms take the default view from the entities arm's full reply, so a paper reads the same way in each.
      const entitiesFull = Buffer.byteLength(JSON.stringify(await invoke("entities", "get_paper_results", { pmid, view: "full" })));
      expect(reply.paper, id + " " + arm).toMatchObject(entitiesFull > DEFAULT_FULL_LIMIT
        ? { view: "index", note: DEFAULT_INDEX_NOTE } : { view: "full" });
      const index = await invoke(arm, "get_paper_results", { pmid, view: "index" });
      expect(Buffer.byteLength(JSON.stringify(index))).toBeLessThan(100_000);
      expect(index.paper.resultCount).toBe(paperResultsV2()[pmid].results.length);
      expect(index.results).toHaveLength(index.paper.resultCount);
      if (arm === "entities") {
        expect(text).not.toMatch(hidden);
        continue;
      }
      // The header is first, so the first 12,000-character page names every conflicting result.
      expect(reply.paper.conflicts).toEqual(conflicts);
      for (const c of conflicts) expect(text.slice(0, 12_000)).toContain(c);
      const only = unshare(await invoke(arm, "get_paper_results", { pmid, onlyConflicts: true }));
      expect(only.results.map((r: { id: string }) => r.id)).toEqual(conflicts);
      expect(only.results.every((r: { conflict?: { note: string } }) => r.conflict?.note)).toBe(true);
      expect((await invoke(arm, "get_paper_results", { pmid, view: "conflicts" })).results)
        .toEqual((await invoke(arm, "get_paper_results", { pmid, onlyConflicts: true })).results);
    }
  }
  const paraguay = unshare(await invoke("full-graph", "get_paper_results", { pmid: large.paraguay, resultIds: ["p414-31246959-t4-hrhpv-mpartners-1"] }));
  expect(paraguay.results[0].conflict.note).toContain("0.073");
  // Conflict filters are not offered to, and cannot be passed by, any arm without the graph.
  for (const args of [{ onlyConflicts: true }, { view: "conflicts" }]) {
    await expect(invoke("entities", "get_paper_results", { pmid: large.paraguay, ...args })).rejects.toThrow("Invalid arguments");
  }
  const described = JSON.stringify(listTools("entities").find(t => t.name === "get_paper_results"));
  expect(described).not.toMatch(/onlyConflicts|conflicts|citingClaims/);
  expect(JSON.stringify(listTools("full-graph").find(t => t.name === "get_paper_results"))).toMatch(/onlyConflicts.*conflicts/);
}, 120_000);

test("filters narrow without reordering and every view is a lossless projection", async () => {
  const pmid = "36228963";
  const all = paperResultsV2()[pmid];
  const os = await invoke("entities", "get_paper_results", { pmid, canonicalEndpoint: "os", view: "index" });
  expect(os.results.length).toBeGreaterThan(0);
  expect(os.results.every((r: { endpoint?: string }) => all.endpoints[r.endpoint!]?.canonical === "os")).toBe(true);
  expect(Object.values(os.endpoints).every(e => (e as { canonical?: string }).canonical === "os")).toBe(true);
  const ids = all.results.slice(0, 3).map(r => r.id).reverse();
  const picked = await invoke("full-graph", "get_paper_results", { pmid, resultIds: ids, view: "index" });
  expect(picked.results.map((r: { id: string }) => r.id)).toEqual([...ids].reverse());
  expect(picked.paper).toMatchObject({ returned: 3, resultCount: all.results.length });
  const safety = await invoke("full-graph", "get_paper_results", { pmid: large.ipredict, safetyOnly: true, view: "index" });
  const ipredict = paperResultsV2()[large.ipredict];
  for (const r of safety.results) {
    const full = ipredict.results.find(x => x.id === r.id)!;
    const endpoint = full.endpoint ? ipredict.endpoints[full.endpoint] : undefined;
    expect(full.analysisSet === "safety" || endpoint?.type === "safety" || /adverse|dlt|ae-/.test(endpoint?.canonical ?? "") || full.kind === "table" ||
      "adverseEventGrade" in full || "attribution" in full).toBe(true);
  }
  // Subgroups: every result is confined to a subgroup or tests an interaction, grouped into families.
  const sub = await invoke("full-graph", "get_paper_results", { pmid: large.ipredict, view: "subgroups" });
  expect(sub.results.length).toBeGreaterThan(0);
  expect(sub.results.every((r: { subgroup?: unknown; interaction?: unknown }) => r.subgroup || r.interaction)).toBe(true);
  expect(sub.subgroupFamilies.flatMap((f: { results?: string[]; interactionTests?: string[] }) => [...f.results ?? [], ...f.interactionTests ?? []]).sort())
    .toEqual(sub.results.map((r: { id: string }) => r.id).sort());
  expect(sub.subgroupFamilies[0]).toHaveProperty("containedIn");
  const entitySub = await invoke("entities", "get_paper_results", { pmid: large.ipredict, view: "subgroups" });
  expect(JSON.stringify(entitySub)).not.toMatch(hidden);
  expect(await invoke("entities", "get_paper_results", { pmid: large.ipredict, subgroupOnly: true, view: "index" }))
    .toMatchObject({ results: entitySub.results });
  // Shared blocks, hoisted defaults and the hoisted source URL put back give the version 2 rows exactly.
  for (const p of Object.values(large)) {
    const rows = paperResultsV2()[p].results;
    expect(unshare(share(rows))).toMatchObject({ results: rows });
    const index = unshare(await invoke("full-graph", "get_paper_results", { pmid: p, view: "index" }));
    expect(index.results.map((r: object) => ({ ...index.paper.defaults, ...r })))
      .toEqual(rows.map(r => expect.objectContaining(resultIndex(r))));
    const { defaults, results } = hoistDefaults(rows as unknown as Record<string, unknown>[]);
    expect(results.map(r => ({ ...Object.fromEntries(Object.entries(defaults ?? {}).filter(([k]) => !(k in r))), ...r })))
      .toEqual(rows.map(r => expect.objectContaining(r)));
    const full = unshare(await invoke("full-graph", "get_paper_results", { pmid: p, view: "full" }));
    const { sourceAnchor = {}, defaults: d = {} } = full.paper;
    expect(full.results.map((r: { source: object }) => ({ ...d, ...r, source: { ...r.source, ...sourceAnchor } })))
      .toEqual(rows.map(r => expect.objectContaining({ ...r, source: expect.objectContaining(r.source) })));
  }
}, 120_000);

test("the index keeps subgroup, follow-up, maturity and conflict fields, and hides graph fields from other arms", async () => {
  const v2 = paperResultsV2()[large.ipredict].results;
  const withFollowUp = (v2.find(r => r.followUp && r.subgroup) ?? v2.find(r => r.followUp)!) as unknown as Record<string, unknown>;
  const row = resultIndex(withFollowUp);
  for (const key of ["followUp", "subgroup", "n", "events", "maturity", "analysisMethod", "hazards", "effectTime", "marker"]) {
    if (key in withFollowUp) expect(row[key]).toEqual(withFollowUp[key]);
  }
  expect(row).not.toHaveProperty("source");
  const conflict = v2.find(r => r.conflict)!;
  expect(resultIndex(conflict)).toMatchObject({ hasConflict: true, conflictNote: expect.any(String) });
  expect((resultIndex(conflict).conflictNote as string).length).toBeLessThanOrEqual(240);
  const sub = v2.find(r => r.subgroup?.containedIn)!;
  for (const arm of ["entities", "full-graph"] as const) {
    const reply = unshare(await invoke(arm, "get_paper_results", { pmid: large.ipredict, view: "index", resultIds: [sub.id] }));
    const got = reply.results[0];
    expect(got.subgroup.group).toBe(sub.subgroup!.group);
    if (arm === "full-graph") expect(got.subgroup.containedIn).toBe(sub.subgroup!.containedIn);
    else expect(got.subgroup).not.toHaveProperty("containedIn");
  }
  // Version 1 rows cited by the argument graph keep the same names in the claim map.
  const v1 = g.results.get("mst-cochrane-os")!.result;
  expect(resultIndex(v1)).toMatchObject({ hasConflict: true, conflictNote: expect.stringContaining("1.73") });
});

test("study lineage and merged eligibility reach get_entity, get_cohort and the paper header, within each arm", async () => {
  for (const arm of ["entities", "full-graph"] as const) {
    const trial = await invoke(arm, "get_entity", { id: "olympia" }, true);
    const reports = trial.studyLineage.trials[0].reports.map((r: { pmid: string }) => r.pmid);
    expect(reports).toEqual(expect.arrayContaining(["34081848", "36228963", "42636977"]));
    expect(reports.indexOf("34081848")).toBeLessThan(reports.indexOf("42636977"));
    // Guidelines that cite the trial are not reports of it.
    expect(reports).not.toContain("32243226");
    const paper = await invoke(arm, "get_entity", { id: "paper-olympia-overall-survival-ann-oncol-2022" }, true);
    expect(paper.studyLineage.trials[0].reports).toContainEqual(expect.objectContaining({ pmid: "36228963", current: true }));
    const header = (await invoke(arm, "get_paper_results", { pmid: "36228963", view: "index" }, true)).paper;
    expect(header.studyLineage.trials[0].id).toBe("olympia");
    if (arm === "entities") {
      for (const value of [trial, paper, header]) expect(JSON.stringify(value)).not.toMatch(hidden);
      continue;
    }
    for (const value of [trial, paper, header]) {
      expect(value.studyLineage.protocolSpecs).toContainEqual(expect.objectContaining({ specId: "pilot:olympia" }));
    }
    // Without --protocols the same reads keep the adapted envelopes and drop the authored pilot.
    const plain = [
      await invoke(arm, "get_entity", { id: "olympia" }), await invoke(arm, "get_entity", { id: "paper-olympia-overall-survival-ann-oncol-2022" }),
      (await invoke(arm, "get_paper_results", { pmid: "36228963", view: "index" })).paper,
    ];
    for (const value of plain) {
      const specs: { origin: string }[] = value.studyLineage.protocolSpecs;
      expect(specs.length).toBeGreaterThan(0);
      expect(specs.filter(s => s.origin === "authored")).toEqual([]);
    }
    expect(header.studyLineage.supersededBy).toContainEqual(expect.objectContaining({ pmid: "42636977",
      results: expect.arrayContaining([expect.objectContaining({ result: "olympia-os-hr-tnbc-2022", later: "olympia-os-hr-tnbc-2026" })]) }));
    expect(trial.studyLineage.cohorts).toContainEqual(expect.objectContaining({ id: "olympia-itt",
      envelope: expect.objectContaining({ ecogMax: 1, sources: expect.arrayContaining([expect.stringContaining("NCT02032823")]) }) }));
  }
  const child = await invoke("full-graph", "get_cohort", { id: "olympia-neoadjuvant" }, true);
  expect(child.studyLineage.protocolSpecs).toContainEqual(expect.objectContaining({ specId: "pilot:olympia",
    cohortIds: ["olympia-itt"], therapyRules: expect.arrayContaining([expect.objectContaining({
      timeWindow: { min: 2, max: 12, unit: "weeks", measures: "completion", direction: "before", relativeTo: "trial entry" },
    })]) }));
  const childPlain = await invoke("full-graph", "get_cohort", { id: "olympia-neoadjuvant" });
  expect((childPlain.studyLineage.protocolSpecs ?? []).filter((s: { origin: string }) => s.origin === "authored")).toEqual([]);
  expect(redactLineage({ trials: [], protocolSpecs: child.studyLineage.protocolSpecs, cohorts: [{ id: "x" }] })).toEqual({ trials: [] });
  const cohort = await invoke("full-graph", "get_cohort", { id: "idea-stage3-mitt" });
  expect(cohort.studyLineage.ancestors).toContain("accent-idea-oxaliplatin-stage3");
  expect(cohort.studyLineage.relatives).toContainEqual(expect.objectContaining({ id: "scot-itt" }));
  // A registry row's protocol notes reach the cohort even though the board does not read them.
  const cup = await invoke("full-graph", "get_cohort", { id: "cup-enrolled" });
  expect(cup.eligibility.protocols).toContainEqual(expect.objectContaining({ nctId: "NCT03498521",
    notes: expect.objectContaining({ cns: expect.stringContaining("leptomeningeal") }) }));
  expect(cup.envelope).toMatchObject({ ecogMax: 1, cns: "excluded" });
}, 120_000);

test("reviewed arms, aliases, drugs and biomarkers survive projection and filter composition", async () => {
  for (const arm of ["entities", "full-graph"] as const) {
    const index = (pmid: string, filters = {}) => invoke(arm, "get_paper_results", { pmid, view: "index", ...filters });
    const drugs = await index("36152144");
    expect(Object.values(drugs.groups)).toContainEqual(expect.objectContaining({
      arm: expect.objectContaining({ by: "review" }), drugIds: ["ribociclib", "letrozole"],
    }));
    const aliases = await index("32305093");
    expect(aliases.groups.acalabrutinib.sameAs).toBe("acalabrutinib-alone");
    expect(aliases.groups["acalabrutinib-alone"].arm.by).toBe("review");
    const safety = await index("32305093", { canonicalEndpoint: "adverse-event-term", safetyOnly: true });
    expect(safety.results.length).toBeGreaterThan(0);
    for (const r of safety.results) expect(safety.endpoints[r.endpoint].canonical).toBe("adverse-event-term");
    const none = await index("32305093", { canonicalEndpoint: "os", resultIds: [safety.results[0].id] });
    expect(none).toMatchObject({ paper: { returned: 0 }, results: [], groups: {}, endpoints: {} });
    const markers = await index("30865549");
    expect(Object.values(markers.biomarkers)).toContainEqual({ name: "JHU AR-V7" });
    if (arm === "entities") expect(JSON.stringify([drugs, aliases, safety, markers])).not.toMatch(hidden);
  }
});

test("the index preserves explicitly false flags, zero counts, marker readers and graph pointers", () => {
  const row = {
    subgroup: { group: "stratum", basis: "measured", prespecified: false, formedAt: "before-randomization", containedIn: "parent" },
    marker: { reader: "investigator", biomarker: "marker" }, events: 0, n: 10, analysisMethod: "itt",
    hazards: "non-proportional", effectTime: { at: { scale: "months", value: 2 } },
    adverseEventGrade: { min: 3 }, attribution: "treatment-related", supersededBy: { result: "new" }, citingClaims: [{ id: "link" }],
  };
  expect(resultIndex(row)).toEqual(row);
  expect(JSON.stringify(redactResult(resultIndex(row)))).not.toMatch(hidden);
});

test("shared blocks precede the results, so every @sN is defined before a page refers to it", async () => {
  let checked = 0;
  for (const pmid of Object.values(large)) {
    for (const arm of ["entities", "full-graph"] as const) {
      for (const view of ["index", "full"] as const) {
        const reply = await invoke(arm, "get_paper_results", { pmid, view });
        if (!reply.shared) continue;
        const keys = Object.keys(reply);
        expect(keys.indexOf("shared"), pmid + " " + arm + " " + view).toBeLessThan(keys.indexOf("results"));
        expect(keys.indexOf("paper")).toBeLessThan(keys.indexOf("shared"));
        const text = JSON.stringify(reply);
        for (const key of Object.keys(reply.shared)) {
          expect(text.indexOf(`"${key}":`), key).toBeLessThan(text.indexOf(`"@${key}"`));
        }
        checked++;
      }
    }
  }
  expect(checked).toBeGreaterThan(0);
}, 120_000);

test("a resultIds read leaves out the study lineage, and filters say why they matched less", async () => {
  const pmid = "36228963";
  const all = paperResultsV2()[pmid];
  for (const arm of ["entities", "full-graph"] as const) {
    const whole = (await invoke(arm, "get_paper_results", { pmid, view: "index" })).paper;
    expect(whole).toHaveProperty("studyLineage");
    expect(whole).not.toHaveProperty("unmatchedResultIds");
    const narrow = (await invoke(arm, "get_paper_results", { pmid, view: "index", resultIds: [all.results[0].id, "no-such-result"] })).paper;
    expect(narrow).not.toHaveProperty("studyLineage");
    expect(narrow.lineageNote).toEqual(expect.stringContaining("get_entity"));
    expect(narrow).toMatchObject({ returned: 1, unmatchedResultIds: ["no-such-result"] });
    const canonical = [...new Set(Object.values(all.endpoints).flatMap(e => e.canonical ? [e.canonical] : []))].sort();
    const unreviewed = all.results.filter(r => r.endpoint !== undefined && !all.endpoints[r.endpoint]?.canonical && !all.endpoints[r.endpoint]?.idFrom).length;
    const missing = CANONICAL_ENDPOINTS.find(c => !canonical.includes(c))!;
    const empty = await invoke(arm, "get_paper_results", { pmid, canonicalEndpoint: missing, view: "index" });
    expect(empty.results).toEqual([]);
    expect(empty.paper).toMatchObject({ returned: 0, availableCanonicalEndpoints: canonical, unreviewedCanonicalCount: unreviewed });
    const os = (await invoke(arm, "get_paper_results", { pmid, canonicalEndpoint: "os", view: "index" })).paper;
    expect(os.availableCanonicalEndpoints).toEqual(canonical);
    const sub = (await invoke(arm, "get_paper_results", { pmid, subgroupOnly: true, view: "index" })).paper;
    if (sub.returned > 0) expect(sub).not.toHaveProperty("availableCanonicalEndpoints");
  }
});

test("tool descriptions state AND filters, where shared sits and what trial eligibility means", () => {
  const describe = (arm: "entities" | "full-graph", name: string) => listTools(arm).find(t => t.name === name)!.description;
  for (const arm of ["entities", "full-graph"] as const) {
    const text = describe(arm, "get_paper_results");
    expect(text).toMatch(/combine with AND/);
    expect(text).toMatch(/shared, which comes before the results/);
    expect(text).toMatch(/unmatchedResultIds.*availableCanonicalEndpoints.*unreviewedCanonicalCount/);
  }
  for (const name of ["get_paper_results", "get_entity", "get_cohort"]) {
    expect(describe("full-graph", name)).toMatch(/"trial-eligibility" means whom the trial enrolled.*not a treatment contraindication/);
  }
  for (const name of ["get_paper_results", "get_entity"]) expect(describe("entities", name)).not.toMatch(/gateStrength|protocolSpecs/);
});
