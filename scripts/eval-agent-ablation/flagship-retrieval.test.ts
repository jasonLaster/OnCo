import { flagshipDecisionGates, protocolSpecsFlagship } from "../../src/data/reasoning/protocol-specs-flagship";
import { protocolSpecsAuthored } from "../../src/data/reasoning/protocol-specs-authored";
import { argumentGraph } from "../../src/data/reasoning";
import { gateIndex } from "../../src/lib/reasoning/decision-gate-index";
import { invoke, listTools } from "./mcp-server";

// This repo's Vitest discovery includes scripts. Also support standalone bun test without @types/bun.
const runtime = process.versions.bun ? "bun:test" : "vitest";
const { test, expect }: typeof import("vitest") = await import(runtime);

// Retrieval, not schema validation: every assertion below reads what a tool call returns. Wave 3C's flagship specs and
// gates (protocol-specs-flagship.ts) must be reachable through the two arms' own tools, by the routes each arm has:
//   entities:   search_entities -> get_entity (trial or paper) and get_paper_results (PMID), the `protocol` method note
//   full-graph: the same reads' studyLineage.protocolSpecs, get_cohort, and get_claim / search_claims for gates
// Entity ids are found through search_entities, as a model would, never named in the question or hard-coded.
const g = argumentGraph();
const spec = (id: string) => protocolSpecsFlagship.find(s => s.specId === id)!;

type Hit = { id: string; kind?: string; pmid?: string; nct?: string };
type Lineage = { trials: { id: string; nct?: string; reports: { pmid: string }[] }[]; supersedes?: { pmid: string }[]; cohorts?: { id: string }[]; protocolSpecs?: { specId: string; origin: string }[] };
const hitFor = async (key: string, kind: "paper" | "trial") =>
  ((await invoke("entities", "search_entities", { query: key, kind, limit: 30 })) as Hit[]).find(h => (h.pmid ?? h.nct) === key)!;
const lineageSpecs = (l?: Lineage) => (l?.protocolSpecs ?? []).map(s => s.specId);
const text = (v: unknown) => JSON.stringify(v);

// The four study records, with each one's later report that does not carry the spec's PMID. KEYNOTE-522 names its trial
// on the update (trials: ["keynote-522"]); the two GeparNuevo papers list no trial at all, so that update is tied to the
// primary report by the cohort the spec names and by result-level supersession (42008768's HRs supersede 35961599's).
const studies = [
  { specId: "flagship:arches", update: undefined },
  { specId: "flagship:keynote-522", update: "39282906" },
  { specId: "flagship:gepardouze", update: undefined },
  { specId: "flagship:geparnuevo", update: "42008768" },
] as const;

test("the flagship set is the one retrieval reads: pilot and flagship specs, no id clashing with a claim", () => {
  expect(protocolSpecsAuthored.map(s => s.specId)).toEqual(expect.arrayContaining(protocolSpecsFlagship.map(s => s.specId)));
  expect(new Set(protocolSpecsAuthored.map(s => s.specId)).size).toBe(protocolSpecsAuthored.length);
  // get_claim opens a claim first and only then a gate or spec, so no flagship id may shadow or be shadowed.
  for (const id of [...flagshipDecisionGates.map(x => x.id), ...protocolSpecsFlagship.map(s => s.specId)]) expect(g.claims.has(id), id).toBe(false);
  // The decision gates of the edition: none attached, so every gate reaches a reader only through the standalone path.
  expect([...g.claims.values()].filter(c => c.decisionGates?.length)).toEqual([]);
});

test("entity method: get_entity on the trial and on the spec's paper returns the study note, in both arms, only with protocols", async () => {
  for (const { specId } of studies) {
    const s = spec(specId);
    const trial = await hitFor(s.nctId!, "trial");
    const paper = await hitFor(s.pmid!, "paper");
    expect(trial, `${specId} trial ${s.nctId}`).toBeDefined();
    expect(paper, `${specId} paper ${s.pmid}`).toBeDefined();
    for (const arm of ["entities", "full-graph"] as const) for (const hit of [trial, paper]) {
      expect(await invoke(arm, "get_entity", { id: hit.id }, true), `${arm} ${specId} ${hit.id}`).toMatchObject({ protocol: s.summary });
      expect(await invoke(arm, "get_entity", { id: hit.id })).not.toHaveProperty("protocol");
    }
  }
});

test("entity arm boundary: no graph tool, no spec structure and no gate reaches it", async () => {
  for (const name of ["get_claim", "search_claims", "get_cohort", "evaluate_decision"]) {
    await expect(invoke("entities", name, { id: "x", query: "x", modelId: "x" }, true), name).rejects.toThrow("Tool unavailable");
  }
  const hidden = /"(?:protocolSpecs?|therapyRules|cohortIds?|decisionGates?|supersedes|supersededBy|specIds|reversalTriggers)":/;
  for (const { specId } of studies) {
    const s = spec(specId);
    const trial = await hitFor(s.nctId!, "trial");
    for (const read of [
      await invoke("entities", "get_entity", { id: trial.id }, true),
      await invoke("entities", "get_paper_results", { pmid: s.pmid!, view: "index" }, true),
    ]) expect(text(read), specId).not.toMatch(hidden);
  }
  // A gate or a spec id is not an entity.
  expect(await invoke("entities", "get_entity", { id: flagshipDecisionGates[1].id }, true)).toBeNull();
  expect(await invoke("entities", "get_entity", { id: "flagship:keytruda-label-hepatitis" }, true)).toBeNull();
});

test("direct PMID lookup: get_paper_results on the spec's PMID returns the note (entities) and the spec (full graph)", async () => {
  for (const { specId } of studies) {
    const s = spec(specId);
    const entityRead = await invoke("entities", "get_paper_results", { pmid: s.pmid!, view: "index" }, true);
    expect(entityRead).toMatchObject({ protocol: s.summary });
    expect(await invoke("entities", "get_paper_results", { pmid: s.pmid!, view: "index" })).not.toHaveProperty("protocol");

    const graphRead = await invoke("full-graph", "get_paper_results", { pmid: s.pmid!, view: "index" }, true);
    expect(graphRead).toMatchObject({ protocol: s.summary });
    expect(lineageSpecs(graphRead.paper.studyLineage), `full-graph ${s.pmid}`).toContain(specId);
    const row = graphRead.paper.studyLineage.protocolSpecs.find((x: { specId: string }) => x.specId === specId);
    expect(row).toMatchObject({ origin: "authored", pmid: s.pmid, nctId: s.nctId, authorityKind: s.authorityKind, gateStrength: s.gateStrength });
    expect(row).not.toHaveProperty("summary");
    // Without --protocols the authored spec is not served, and the arm's lineage is as it was.
    const plain = await invoke("full-graph", "get_paper_results", { pmid: s.pmid!, view: "index" });
    expect(plain).not.toHaveProperty("protocol");
    expect(lineageSpecs(plain.paper?.studyLineage)).not.toContain(specId);
  }
});

test("graph lineage by study linkage: the trial, the spec's paper and, where it exists, a later report reach the spec", async () => {
  for (const { specId, update } of studies) {
    const s = spec(specId);
    const trial = await hitFor(s.nctId!, "trial");
    const paper = await hitFor(s.pmid!, "paper");
    for (const hit of [trial, paper]) {
      const entity = await invoke("full-graph", "get_entity", { id: hit.id }, true);
      expect(lineageSpecs(entity.studyLineage), `${specId} via ${hit.id}`).toContain(specId);
      expect(lineageSpecs((await invoke("full-graph", "get_entity", { id: hit.id })).studyLineage)).not.toContain(specId);
    }
    for (const cohort of s.cohortIds ?? []) {
      const read = await invoke("full-graph", "get_cohort", { id: cohort }, true);
      expect(lineageSpecs(read.studyLineage), `${specId} via cohort ${cohort}`).toContain(specId);
    }
    if (!update) continue;
    // The later report is a different PMID from the one the spec was read from.
    expect(update).not.toBe(s.pmid);
    const reads = [
      (await invoke("full-graph", "get_paper_results", { pmid: update, view: "index" }, true)).paper.studyLineage,
      (await invoke("full-graph", "get_entity", { id: (await hitFor(update, "paper")).id }, true)).studyLineage,
    ] as Lineage[];
    for (const lineage of reads) expect(lineageSpecs(lineage), `${specId} via update ${update}`).toContain(specId);
    for (const lineage of reads) expect(lineage.protocolSpecs!.filter(x => x.specId === specId)).toHaveLength(1);
  }
});

test("KEYNOTE-522 survival update 39282906 reaches the 32101663 spec through its trial", async () => {
  const s = spec("flagship:keynote-522");
  expect(s.pmid).toBe("32101663");
  const update = await hitFor("39282906", "paper");
  // Entities arm: the update's lineage names the trial (its id and registry number), and the trial read returns the note.
  const entity = await invoke("entities", "get_entity", { id: update.id }, true);
  expect(entity.studyLineage.trials[0]).toMatchObject({ id: "keynote-522", nct: s.nctId });
  expect(entity.studyLineage.trials[0].reports.map((r: { pmid: string }) => r.pmid)).toEqual(expect.arrayContaining(["32101663", "39282906"]));
  expect(await invoke("entities", "get_entity", { id: entity.studyLineage.trials[0].id }, true)).toMatchObject({ protocol: s.summary });
  // Full-graph arm: the update's own read lists the spec.
  const reply = await invoke("full-graph", "get_paper_results", { pmid: "39282906", view: "index" }, true);
  expect(lineageSpecs(reply.paper.studyLineage)).toContain("flagship:keynote-522");
});

test("GeparNuevo update 42008768 reaches the 35961599 spec through the cohort both reports measure, in the graph arm", async () => {
  const s = spec("flagship:geparnuevo");
  expect(s.pmid).toBe("35961599");
  const reply = await invoke("full-graph", "get_paper_results", { pmid: "42008768", view: "index" }, true);
  const lineage = reply.paper.studyLineage as Lineage;
  // Neither GeparNuevo paper names a trial, so the tie is not a shared trial. The spec carries the cohort `geparnuevo-itt`,
  // the update reports results on it, and its HRs supersede the primary report's: the lineage shows both links.
  expect(lineage.trials).toEqual([]);
  expect(s.cohortIds).toContain("geparnuevo-itt");
  expect(lineage.cohorts).toContainEqual(expect.objectContaining({ id: "geparnuevo-itt" }));
  expect(lineage.supersedes).toContainEqual(expect.objectContaining({ pmid: "35961599" }));
  expect(lineageSpecs(lineage)).toContain("flagship:geparnuevo");
  // Without --protocols the authored spec is withheld, as for every other authored spec.
  expect(lineageSpecs((await invoke("full-graph", "get_paper_results", { pmid: "42008768", view: "index" })).paper.studyLineage)).not.toContain("flagship:geparnuevo");
  // Entities arm: the update names no trial and carries no supersession, so the note is reachable by the primary PMID
  // 35961599 or the trial NCT02685059 (tested above), not from 42008768. Closing that is an entity-data change
  // (`trials: ["nct02685059"]` on both GeparNuevo papers), not a retrieval one.
  const update = await hitFor("42008768", "paper");
  const entity = await invoke("entities", "get_entity", { id: update.id }, true);
  expect(entity).not.toHaveProperty("protocol");
});

test("gate by claim: get_claim returns the gates that name a claim, as a map entry and in full, with the criterion each cites", async () => {
  const claimIds = [...new Set(flagshipDecisionGates.flatMap(x => x.claimIds))];
  expect(claimIds.length).toBeGreaterThan(0);
  for (const claim of claimIds) {
    const expected = flagshipDecisionGates.filter(x => x.claimIds.includes(claim)).map(x => x.id);
    const map = await invoke("full-graph", "get_claim", { id: claim, view: "map" }, true);
    expect(map.decisionGates.map((x: { id: string }) => x.id).sort(), claim).toEqual([...expected].sort());
    for (const gate of map.decisionGates) {
      // The map is a navigation view: id, strength and the met branch. The rest opens by gate id.
      const authored = flagshipDecisionGates.find(x => x.id === gate.id)!;
      expect(gate).toEqual({ origin: "standalone", id: authored.id, gateStrength: "safety-contraindication", met: authored.branches.met });
    }
    const full = await invoke("full-graph", "get_claim", { id: claim }, true);
    expect(full.decisionGates.map((x: { id: string }) => x.id).sort()).toEqual([...expected].sort());
    for (const gate of full.decisionGates) for (const trigger of gate.reversalTriggers) {
      expect(trigger.criterion, `${gate.id} ${trigger.condition.path}`).toBeDefined();
      expect(trigger.criterion).toMatchObject({ rule: expect.any(String) });
    }
  }
  // A claim no gate names gains no field.
  const plain = await invoke("full-graph", "get_claim", { id: "pembrolizumab-efs-rcb2", view: "map" }, true);
  expect(plain).not.toHaveProperty("decisionGates");
  // The claim's search hit points at its gates.
  const hits = await invoke("full-graph", "search_claims", { query: "pembro adjuvant continuation translated across io settings", limit: 10 }, true);
  expect(hits.find((h: { id: string }) => h.id === "pembro-adjuvant-continuation-translated-across-io-settings")?.decisionGates).toContain("pembrolizumab-hepatitis-permanent-stop");
});

test("standalone gate: each flagship gate opens by id and is found by search, with its spec and the claims it names", async () => {
  for (const gate of flagshipDecisionGates) {
    const read = await invoke("full-graph", "get_claim", { id: gate.id }, true);
    expect(read, gate.id).toMatchObject({ kind: "decision-gate", origin: "standalone", id: gate.id, branches: gate.branches, gateStrength: gate.gateStrength });
    expect(read.note).toMatch(/Standalone gate/);
    expect(read.specs.map((s: { specId: string }) => s.specId)).toEqual(gate.specIds);
    expect(read.claims.map((c: { id: string }) => c.id)).toEqual(gate.claimIds);
    for (const claim of read.claims) expect(claim.statement, claim.id).toBeTruthy();
    expect(read.reversalTriggers).toHaveLength(gate.reversalTriggers.length);
    for (const trigger of read.reversalTriggers) expect(trigger.criterion).toBeDefined();
    // The gate content is returned as authored.
    expect(read.branches).toEqual(gate.branches);
    expect(read.reversalTriggers.map((t: { specimenOrVerification: string }) => t.specimenOrVerification)).toEqual(gate.reversalTriggers.map(t => t.specimenOrVerification));
  }
  const find = async (query: string) => ((await invoke("full-graph", "search_claims", { query, kind: "gate", limit: 12 }, true)) as { id: string; kind: string }[]);
  expect((await find("enzalutamide seizure")).map(h => h.id)).toContain("enzalutamide-seizure-permanent-stop");
  expect((await find("pembrolizumab hepatitis withhold 12 weeks")).map(h => h.id)).toEqual(expect.arrayContaining(["pembrolizumab-withhold-12-week-deadline", "pembrolizumab-resumption-after-withhold"]));
  const keytruda = flagshipDecisionGates.filter(x => x.specIds.includes("flagship:keytruda-label-hepatitis")).map(x => x.id);
  expect((await find("flagship:keytruda-label-hepatitis")).slice(0, keytruda.length).map(h => h.id).sort()).toEqual([...keytruda].sort());
  // The cancer and drug filters do not apply to gates (the protocol-run description says so): a gate query keeps its hits.
  expect(((await invoke("full-graph", "search_claims", { query: "enzalutamide seizure", kind: "gate", drug: "olaparib", cancer: "ovarian-cancer", limit: 12 }, true)) as { id: string }[]).map(h => h.id))
    .toContain("enzalutamide-seizure-permanent-stop");
  // Gates join a search only when asked for: a plain drug query keeps its claim hits.
  expect((await invoke("full-graph", "search_claims", { query: "pembrolizumab hepatitis", limit: 30 }, true) as { kind: string }[]).some(h => h.kind === "gate")).toBe(false);
});

test("gate by label spec: the spec a gate cites opens by id with its gates, and a trial spec no gate cites does not", async () => {
  for (const s of protocolSpecsFlagship) {
    const citing = flagshipDecisionGates.filter(x => x.specIds.includes(s.specId));
    const read = await invoke("full-graph", "get_claim", { id: s.specId }, true);
    if (!citing.length) {
      // The four trial specs: no gate cites them. They are read by PMID, trial and cohort (tests above).
      expect(read, s.specId).toBeNull();
      continue;
    }
    expect(read, s.specId).toMatchObject({ kind: "protocol-spec", spec: { specId: s.specId, authorityKind: "regulatory-label", gateStrength: "safety-contraindication" } });
    expect(read.gates.map((x: { id: string }) => x.id)).toEqual(citing.map(x => x.id));
    expect(read.spec.therapyRules.length).toBe(s.therapyRules!.length);
    expect(read.spec).not.toHaveProperty("summary");
    expect(read.spec).not.toHaveProperty("origin", "pilot");
  }
  expect(await invoke("full-graph", "get_claim", { id: "flagship:no-such-spec" }, true)).toBeNull();
});

// B1 (POST-A review 1): the gates and label specs are code-side content, so they follow `protocols` as the authored lineage
// does. A run without it (core, briefs) reads exactly what it read before the gates existed.
test("without protocols no gate, label spec or gate pointer is served, and the tool descriptions are the baseline's", async () => {
  const claims = ["pembro-adjuvant-continuation-translated-across-io-settings", "ici-rechallenge-toxicity-translated-to-tnbc"];
  for (const claim of claims) {
    for (const view of ["map", undefined] as const) {
      const read = await invoke("full-graph", "get_claim", { id: claim, view });
      expect(read, `${claim} ${view}`).not.toHaveProperty("decisionGates");
      expect(text(read)).not.toMatch(/pembrolizumab-hepatitis|decisionGates|flagship:/);
    }
    const hit = ((await invoke("full-graph", "search_claims", { query: claim.replaceAll("-", " "), limit: 10 })) as { id: string }[]).find(h => h.id === claim);
    expect(hit).toBeDefined();
    expect(hit).not.toHaveProperty("decisionGates");
  }
  for (const id of [...flagshipDecisionGates.map(x => x.id), "flagship:xtandi-label-seizure", "flagship:keytruda-label-hepatitis"]) {
    expect(await invoke("full-graph", "get_claim", { id }), id).toBeNull();
    expect(await invoke("full-graph", "get_claim", { id }, false), id).toBeNull();
  }
  expect(await invoke("full-graph", "search_claims", { query: "enzalutamide seizure", kind: "gate" })).toEqual([]);
  expect(await invoke("full-graph", "search_claims", { query: "pembrolizumab hepatitis", kind: "gate" })).toEqual([]);

  // Descriptions: byte-identical to fork/main 8c4da565f without protocols; the gate text is added only with them.
  const base = {
    search_claims: "Find claims with cited PMIDs, cohort IDs and decision models by keywords. Filter by cancer or drug ID or kind (including absence, cohort, model).",
    get_claim: "Open a claim with its evidence and limitations. Use view=map for linked premises, PMIDs, cohorts, objections and later results.",
  };
  const described = (protocols: boolean) => Object.fromEntries(listTools("full-graph", false, false, protocols).map(t => [t.name, t.description]));
  const off = described(false), on = described(true);
  expect(listTools("full-graph")).toEqual(listTools("full-graph", false, false, false));
  for (const [name, description] of Object.entries(base)) {
    expect(off[name].startsWith(description), name).toBe(true);
    expect(off[name]).not.toMatch(/gate/i);
    expect(on[name]).toContain("gate");
    expect(on[name].startsWith(description), name).toBe(true);
  }
  for (const name of Object.keys(off)) if (!(name in base)) expect(on[name], name).toBe(off[name]);
  // No arm other than the graph arm sees any of it, and no tool is added.
  for (const arm of ["entities", "paper-rag"] as const) expect(listTools(arm, false, false, true)).toEqual(listTools(arm));
  expect(listTools("full-graph", false, false, true).map(t => t.name)).toEqual(listTools("full-graph").map(t => t.name));
});

test("gate index: attached gates come first, a standalone gate is not repeated, and the criterion is read from the spec", () => {
  const [first, second] = flagshipDecisionGates.filter(x => x.claimIds.length);
  const index = gateIndex([first, second], protocolSpecsAuthored);
  const claim = first.claimIds[0];
  expect(index.gatesForClaim(claim).map(x => x.origin)).not.toContain("attached");
  const located = index.gatesForClaim(claim, [first]);
  expect(located.filter(x => x.gate.id === first.id)).toEqual([{ origin: "attached", gate: first }]);
  expect(located[0].origin).toBe("attached");
  expect(index.gatesForClaim("no-such-claim")).toEqual([]);
  const resolved = index.resolve(first);
  expect(resolved.reversalTriggers[0]).toMatchObject({ criterion: expect.objectContaining({ rule: "excluded" }) });
  expect(resolved.specs[0]).toMatchObject({ specId: first.specIds[0], authorityKind: first.authorityKind });
});
