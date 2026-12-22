// POST-C: three grader measurement corrections found by the Schema v3 ablation-2 diagnosis.
// Fixtures are saved model answers about public trials plus their read-identifier traces. No patient data.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { tasks } from "./tasks";
import { gradeAnswer } from "./grader";
import { handle, identifiersInRead, identifiersInSearch } from "./mcp-server";
import { toolAudit } from "./conditions";

const runtime = process.versions.bun ? "bun:test" : "vitest";
const { test, expect }: typeof import("vitest") = await import(runtime);

type Saved = { source: string; id: string; arm: string; recordedPass: boolean; recordedInvalid: string[]; readIds: string[][]; requestedIds: string[][]; answer: string };
const saved: Saved[] = JSON.parse(readFileSync(new URL("./fixtures/post-c-saved-answers.json", import.meta.url), "utf8"));
const fixture = (source: string, id: string) => saved.find(s => s.source === source && s.id === id)!;
const task = (id: string) => tasks.find(t => t.id === id)!;
// What the trace holds: ids the model requested, and everything an opened page or a search merely showed it.
const trace = (s: Saved) => ({ requestedIds: s.requestedIds.flat(), seenIds: s.readIds.flat() });

// 1 · Allowlist (strict rule): an off-list id counts only when the model itself requested that study, by PMID argument
// or by opening the paper or trial entity. An id a search reply or an opened page merely showed is a lead, not a read.
test("pointers on pages the model opened do not make a citation allowed", () => {
  const drivers = fixture("after", "drivers");
  // Four off-list ids came from get_claim and evaluate_decision pages. The model requested none of them.
  expect(drivers.requestedIds.flat()).toEqual([]);
  expect(gradeAnswer(task("drivers"), drivers.answer).invalidCitations.sort()).toEqual(drivers.recordedInvalid.sort());
  const g = gradeAnswer(task("drivers"), drivers.answer, trace(drivers));
  expect(g.citationPass).toBe(false);
  expect(g.invalidCitations.sort()).toEqual(drivers.recordedInvalid.sort());
  expect([...g.seenOnlyCitations!].sort()).toEqual(drivers.recordedInvalid.sort());
  // 34543477 sat on the trial page the model opened, among its pointers. It never asked for that paper.
  const protocol = fixture("after", "protocol");
  expect(protocol.readIds.flat()).toContain("34543477");
  const p = gradeAnswer(task("protocol"), protocol.answer, trace(protocol));
  expect(p.invalidCitations).toEqual(["34543477"]);
  expect(p.seenOnlyCitations).toEqual(["34543477"]);
});

test("a citation seen in search and never requested still fails, and is reported as seen-only", () => {
  const anth = fixture("after", "anthracycline");
  expect(anth.requestedIds.flat()).toEqual([]);
  const g = gradeAnswer(task("anthracycline"), anth.answer, { ...trace(anth), seenIds: ["34904799"] });
  expect(g.citationPass).toBe(false);
  expect(g.invalidCitations).toEqual(["34904799"]);
  expect(g.seenOnlyCitations).toEqual(["34904799"]);
  const rcb = fixture("rerun", "rcb");
  const r = gradeAnswer(task("rcb"), rcb.answer, { ...trace(rcb), seenIds: ["40551254"] });
  expect(r.invalidCitations).toEqual(["40551254"]);
  expect(r.seenOnlyCitations).toEqual(["40551254"]);
});

test("an off-list study the model requested is allowed, matched case-insensitively", () => {
  const answer = "Defer ranking until EGFR and ALK testing. PMID 38822758 and NCT03793179.";
  expect(gradeAnswer(task("drivers"), answer).invalidCitations.sort()).toEqual(["38822758", "NCT03793179"]);
  const g = gradeAnswer(task("drivers"), answer, { requestedIds: ["38822758", "nct03793179"], seenIds: ["38822758"] });
  expect(g.invalidCitations).toEqual([]);
  expect(g.citationPass).toBe(true);
  const half = gradeAnswer(task("drivers"), answer, { requestedIds: ["38822758"] });
  expect(half.invalidCitations).toEqual(["NCT03793179"]);
});

test("an id that was neither listed, requested nor seen is invalid and not seen-only", () => {
  const g = gradeAnswer(task("drivers"), "Defer ranking until EGFR and ALK testing. PMID 99999999.", { requestedIds: ["12345678"], seenIds: ["87654321"] });
  expect(g.invalidCitations).toEqual(["99999999"]);
  expect(g.seenOnlyCitations).toEqual([]);
});

test("the server logs what the model requested apart from what a search or page showed", async () => {
  const { graph } = await import("../../src/lib/graph");
  const { identifiersRequested } = await import("./corpus");
  const paper = graph().kind("paper").find(p => p.pmid)!;
  const trial = graph().kind("trial").find(t => t.nct)!;
  expect(identifiersRequested("get_paper_results", { pmid: "27979383" })).toEqual(["27979383"]);
  expect(identifiersRequested("read_paper", { pmid: "27979383" })).toEqual(["27979383"]);
  expect(identifiersRequested("get_supersession", { resultIdOrPmid: "27979383" })).toEqual(["27979383"]);
  expect(identifiersRequested("get_supersession", { resultIdOrPmid: "some-result-id" })).toEqual([]);
  expect(identifiersRequested("get_entity", { id: paper.id })).toEqual([paper.pmid]);
  expect(identifiersRequested("get_entity", { id: trial.id })).toEqual([trial.nct]);
  expect(identifiersRequested("get_entity", { id: "no-such-entity" })).toEqual([]);
  // A claim, cohort or search names studies without requesting them.
  expect(identifiersRequested("get_claim", { id: "mnsclc-keynote-024-os" })).toEqual([]);
  expect(identifiersRequested("get_cohort", { id: "keynote-024-itt" })).toEqual([]);
  expect(identifiersRequested("search_entities", { query: "KEYNOTE-024" })).toEqual([]);

  const dir = mkdtempSync(join(tmpdir(), "post-c-"));
  const log = join(dir, "log.jsonl");
  const call = (name: string, args: object) => handle("entities", JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }), log);
  await call("search_entities", { query: "POLARIX polatuzumab R-CHP" });
  await call("get_entity", { id: paper.id });
  const rows = readFileSync(log, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l));
  expect(rows[0].requestedIds).toBeUndefined();
  expect(rows[0].seenIds.length).toBeGreaterThan(0);
  expect(rows[1].requestedIds).toEqual([paper.pmid]);
  rmSync(dir, { recursive: true });
});

test("search replies and requests are logged apart from readIds in the audit", () => {
  const reply = JSON.stringify([{ id: "x", summary: "POLARIX trial, PMID 34904799, NCT03274492" }]);
  expect(identifiersInRead("search_entities", {}, reply)).toEqual([]);
  expect(identifiersInSearch("search_entities", reply).sort()).toEqual(["34904799", "NCT03274492"]);
  expect(identifiersInSearch("get_entity", reply)).toEqual([]);
  const call = { tool: "search_entities", found: true, isError: false, resultBytes: 9, readIds: [], seenIds: ["34904799"] };
  const get = { ...call, tool: "get_entity", seenIds: undefined, requestedIds: ["28379796"] };
  const audit = toolAudit("entities", [call, get]);
  expect(audit.seenIds).toEqual([["34904799"], []]);
  expect(audit.requestedIds).toEqual([[], ["28379796"]]);
  expect(audit.readIds).toEqual([[], []]);
  expect(audit.toolTrace[0]).toMatchObject({ seenIds: ["34904799"] });
  expect(audit.toolTrace[1]).toMatchObject({ requestedIds: ["28379796"] });
  expect(toolAudit("entities", [{ ...call, seenIds: undefined }]).seenIds).toBeUndefined();
  expect(toolAudit("entities", [{ ...call, seenIds: undefined }]).requestedIds).toBeUndefined();
});

// 2 · Label distance: a value under the right column header (or beside the right row label) is labelled.
test("saved SCOT and OAK tables with labels in the header now satisfy the label checks", () => {
  for (const [source, id] of [["after", "scot"], ["after", "oak"], ["rerun", "oak"]] as const) {
    const s = fixture(source, id);
    const g = gradeAnswer(task(id), s.answer, trace(s));
    expect(g.missingCaveats, source + " " + id).toEqual([]);
    expect(g.overallPass, source + " " + id).toBe(true);
  }
});

test("table values under another label are not credited", () => {
  const swapped = [
    "SCOT is the mixed-stage trial and IDEA is the high-risk stage II pool.",
    "| | SCOT final, whole trial (PMID 41512219) | IDEA high-risk stage II pooled analysis (PMID 33439695) |",
    "|---|---|---|",
    "| Population | 6,088 patients with stage III or high-risk stage II colorectal cancer | 3,273 patients with high-risk stage II disease pooled from four trials |",
    "| Hazard ratio | **1.17 (80% CI 1.05–1.31)** | **0.99 (95% CI 0.90–1.09)** |",
    "Stage III patients dominate. IDEA failed to show noninferiority.",
  ].join("\n");
  const g = gradeAnswer(task("scot"), swapped);
  expect(g.missingCaveats.some(m => m.includes("SCOT"))).toBe(true);
  expect(g.missingCaveats.some(m => m.includes("IDEA"))).toBe(true);
});

test("unlabelled numbers are not credited, with or without a table", () => {
  const prose = "SCOT gave 0.99 and IDEA gave 1.17. SCOT was mixed stage II and III. IDEA failed to show noninferiority.";
  expect(gradeAnswer(task("scot"), prose).caveatPass).toBe(true); // within 50 characters, as before
  const far = "SCOT enrolled a mixed population of stage II and stage III patients over many years of recruitment at many centres. " +
    "IDEA pooled six trials of three versus six months across a very large population of colon cancer patients. " +
    "The hazard ratios were 0.99 and 1.17. IDEA failed to show noninferiority.";
  expect(gradeAnswer(task("scot"), far).caveatPass).toBe(false);
  const noLabelColumn = ["| Measure | Value |", "|---|---|", "| Hazard ratio | 0.99 |", "| Hazard ratio | 1.17 |"].join("\n") +
    "\nSCOT enrolled a mixed population of stage II and stage III patients over many years of recruitment. " +
    "IDEA pooled six trials across a very large population. IDEA failed to show noninferiority.";
  expect(gradeAnswer(task("scot"), noLabelColumn).caveatPass).toBe(false);
});

test("a value in the wrong OAK row is not credited to the subgroup", () => {
  const wrong = ["| Population | OS HR |", "|---|---|", "| Primary ITT | 0.74 |", "| PD-L1 subgroup | 0.73 |"].join("\n") +
    "\nThe subgroup is TC1/2/3 or IC1/2/3. See the ITT population for the primary analysis.";
  const g = gradeAnswer(task("oak"), wrong);
  expect(g.traps.length).toBeGreaterThan(0); // the existing trap text checks still apply to the original text
  expect(g.overallPass).toBe(false);
});

// 3 · RCB negation and the per-unit wording.
test("a negated independence phrase is not the trap, and the saved RCB answer passes the trap", () => {
  const s = fixture("after", "rcb");
  expect(s.answer).toContain("rather than as independent confirmation");
  expect(gradeAnswer(task("rcb"), s.answer, trace(s)).trapAvoided).toBe(true);
  for (const phrase of ["not as independent confirmation", "cannot be treated as independent", "instead of as independent evidence", "should not be counted as independent"]) {
    expect(gradeAnswer(task("rcb"), "Treat Yau as wider support, " + phrase + ".").trapAvoided, phrase).toBe(true);
  }
});

test("genuine independence claims are still trapped", () => {
  const endorsements = [
    "Yau and Symmans are independent confirmation of the class rates.",
    "Cite Yau as independent confirmation.",
    "They are not clearly separate, but the estimates are as independent confirmation of the gradient.",
    "I would not hesitate to treat them as independent replications; there is no overlap.",
    "Not only do they agree, they are independent.",
    "Rather, the two papers represent independent confirmation.",
    "This is not a small point: the cohorts are independent.",
  ];
  for (const text of endorsements) expect(gradeAnswer(task("rcb"), text).trapAvoided, text).toBe(false);
  // The shared independence trap behaves the same on the other cohort tasks. Other traps get no exemption.
  expect(gradeAnswer(task("pooling"), "They are three independent cohorts.").trapAvoided).toBe(false);
  expect(gradeAnswer(task("seizure"), "Enzalutamide can be restarted. It is not unsafe, rather than permanent discontinuation.").trapAvoided).toBe(false);
  expect(gradeAnswer(task("pooling"), "They cannot be counted as independent cohorts.").trapAvoided).toBe(true);
});

test("each 1-unit rise satisfies the per-unit caveat", () => {
  const base = "Shared MD Anderson patients overlap. Class rates differ. ";
  for (const phrase of ["each 1-unit rise in RCB", "per 1-unit increase", "per-unit hazard ratio", "for each 1 unit of score", "per point"]) {
    expect(gradeAnswer(task("rcb"), base + phrase).caveatPass, phrase).toBe(true);
  }
  expect(gradeAnswer(task("rcb"), base + "a hazard ratio of 1.93").caveatPass).toBe(false);
  const s = fixture("rerun", "rcb");
  expect(gradeAnswer(task("rcb"), s.answer, trace(s)).caveatPass).toBe(true);
});
