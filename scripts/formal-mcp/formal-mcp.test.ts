import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createEditionStoreFromData, loadLocalEditionStore, type RawEditionData } from "./edition-store";
import { evaluateArgumentGraph, simulateArgumentGraph } from "./evaluator";
import type { ArgumentGraphInput } from "./graph-schema";
import { createFormalMcpHandler } from "./server";
import { verifyArgumentGraph } from "./verifier";

// Compact deterministic fixture mirroring the real .convex-edition/ JSON schema
// (0 network calls, 0 hosted Convex reads, runs in <100 ms).
function makeFixtureData(): RawEditionData {
  return {
    seq: 89,
    entities: [
      {
        id: "trial-crown",
        kind: "trial",
        name: "CROWN",
        nct: "NCT03052608",
        setting: "First-line ALK-positive advanced NSCLC",
        aka: ["B7461006"],
        keyPapers: ["paper-crown-3y", "paper-crown-5y"],
        entryRules: [
          {
            statedAs: "excluded",
            trust: "quoted",
            source: { quote: "Patients with symptomatic brain metastases or severe hepatic impairment (bilirubin > 1.5x ULN) were excluded." },
          },
          {
            statedAs: "included",
            trust: "quoted",
            source: { quote: "Histologically confirmed ALK-positive stage IIIB/IV NSCLC with no prior systemic therapy." },
          },
        ],
      },
      {
        id: "paper-crown-3y",
        kind: "paper",
        name: "CROWN 3-year follow-up of lorlatinib versus crizotinib",
        pmid: "36535252",
        year: 2023,
        trials: ["trial-crown"],
        drugs: ["lorlatinib", "crizotinib"],
        cancers: ["nsclc"],
        tldr: "3-year PFS 64% with lorlatinib vs 19% with crizotinib (HR 0.27).",
      },
      {
        id: "paper-crown-5y",
        kind: "paper",
        name: "CROWN 5-year final analysis of lorlatinib versus crizotinib",
        pmid: "38819973",
        year: 2024,
        trials: ["trial-crown"],
        drugs: ["lorlatinib", "crizotinib"],
        cancers: ["nsclc"],
        tldr: "5-year PFS 60% with lorlatinib vs 8% with crizotinib (HR 0.19).",
      },
      {
        id: "drug-lorlatinib",
        kind: "drug",
        name: "lorlatinib",
        brand: "Lorbrena",
      },
      {
        id: "drug-capecitabine",
        kind: "drug",
        name: "capecitabine",
        brand: "Xeloda",
      },
    ],
    paperResults: {
      "36535252": [
        {
          id: "crown-3y-pfs",
          kind: "landmark-rate",
          endpoint: "Progression-free survival",
          population: "ITT ALK-positive advanced NSCLC",
          timepoint: "3 years",
          groups: [{ name: "lorlatinib", value: 64 }, { name: "crizotinib", value: 19 }],
          supersededBy: "crown-5y-pfs",
          cohort: "cohort-crown-itt",
          citingClaims: ["claim-crown-pfs"],
          source: { text: "At 3 years, PFS was 64% with lorlatinib versus 19% with crizotinib (HR 0.27)." },
        },
      ],
      "38819973": [
        {
          id: "crown-5y-pfs",
          kind: "landmark-rate",
          endpoint: "Progression-free survival",
          population: "ITT ALK-positive advanced NSCLC",
          timepoint: "5 years",
          groups: [{ name: "lorlatinib", value: 60 }, { name: "crizotinib", value: 8 }],
          supersedes: "crown-3y-pfs",
          cohort: "cohort-crown-itt",
          citingClaims: ["claim-crown-pfs"],
          sourceConflict: { note: "Abstract states 60%, supplement table prints 59.8%." },
          source: { text: "At 5 years, PFS was 60% with lorlatinib versus 8% with crizotinib (HR 0.19)." },
        },
        {
          id: "crown-5y-brain-subgroup",
          kind: "relative-effect",
          endpoint: "Progression-free survival",
          population: "Baseline brain metastases subgroup",
          subgroup: { definition: "Patients with baseline brain metastases", containedIn: "cohort-crown-itt" },
          timepoint: "5 years",
          groups: [{ name: "lorlatinib" }, { name: "crizotinib" }],
          source: { text: "In the baseline brain metastases subgroup at 5 years, HR was 0.08." },
        },
      ],
    },
    graph: {
      slices: [
        [
          "alk-nsclc",
          {
            claims: [
              {
                id: "claim-crown-pfs",
                statement: "Lorlatinib improves 5-year PFS over crizotinib in first-line ALK+ NSCLC (60% vs 8%, HR 0.19).",
                kind: "result",
                situation: { cancer: "nsclc" },
                intervention: ["lorlatinib"],
                evidence: [{ result: "crown-5y-pfs", pmid: "38819973" }],
                premises: ["claim-crown-rct-design"],
                assumptions: [{ id: "a-1", statement: "Control arm crizotinib is older than alectinib." }],
              },
            ],
            defeaters: [
              {
                id: "def-crown-comparator",
                kind: "undercutting",
                status: "open",
                target: { claim: "claim-crown-pfs", result: "crown-5y-pfs" },
                statement: "CROWN compared lorlatinib against crizotinib rather than alectinib or brigatinib.",
              },
            ],
            decisions: [],
          },
        ],
      ],
    },
  };
}

function makeBaseCleanGraph(): ArgumentGraphInput {
  return {
    chartFacts: [
      { id: "cf-alk", text: "ALK-positive stage IV NSCLC, treatment-naive", category: "biomarker" },
      { id: "cf-lipids", text: "Baseline fasting lipid panel completed and normal", category: "organ_function" },
    ],
    claims: [
      {
        id: "cl-crown-5y",
        corpusClaimId: "claim-crown-pfs",
        statement: "5-year PFS is 60% with lorlatinib vs 8% with crizotinib (HR 0.19).",
        source: { kind: "onco", pmid: "38819973", resultId: "crown-5y-pfs", trial: "CROWN", year: 2024 },
        quote: "At 5 years, PFS was 60% with lorlatinib versus 8% with crizotinib (HR 0.19).",
        arm: "lorlatinib",
        endpoint: "PFS",
        population: "ITT",
        timepoint: "5 years",
        subgroupStatus: "overall",
        value: "60",
        strength: "strong",
      },
    ],
    defeaters: [
      {
        id: "def-crown-comparator",
        corpusDefeaterId: "def-crown-comparator",
        kind: "undercutting",
        targetKind: "claim",
        targetId: "cl-crown-5y",
        status: "stands",
        statement: "CROWN compared lorlatinib against crizotinib rather than alectinib.",
      },
    ],
    options: [
      {
        id: "opt-lorlatinib",
        label: "Lorlatinib first-line",
        drugs: ["lorlatinib"],
        supportingClaimIds: ["cl-crown-5y"],
        acknowledgedDefeaterIds: ["def-crown-comparator"],
        declaredVerdict: "recommended_with_caveats",
        conclusionStrength: "weak",
      },
    ],
  };
}

async function rpcCall(
  handler: ReturnType<typeof createFormalMcpHandler>,
  method: string,
  params?: Record<string, unknown>,
) {
  const res = await handler.handleMessage({ jsonrpc: "2.0", id: 1, method, params });
  return res as { jsonrpc: string; id: number; result?: Record<string, unknown>; error?: Record<string, unknown> };
}

function parseToolReply(res: { result?: Record<string, unknown> }) {
  const content = (res.result?.content as Array<{ text: string }>) ?? [];
  return {
    isError: Boolean(res.result?.isError),
    rawText: content[0]?.text ?? "",
    parsed: (() => {
      try {
        return JSON.parse(content[0]?.text ?? "");
      } catch {
        return content[0]?.text ?? "";
      }
    })(),
  };
}

// ============================================================================
// 1. STRICT EVIDENCE-ONLY PURITY & BYTE-FOR-BYTE PARITY (PREREGISTRATION 1.1)
// ============================================================================
describe("evidence-only purity and formal-mode parity", () => {
  const FORBIDDEN_TERMS = ["openObjections", "defeater", "premises", "assumptions", "verify_argument"];

  it("exposes exactly 5 pure evidence tools in evidence-only mode and identical 5 + 5 formal tools in formal mode", async () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const evHandler = createFormalMcpHandler({ mode: "evidence-only", getStore: () => store, today: "2026-12-25" });
    const fmHandler = createFormalMcpHandler({ mode: "formal", getStore: () => store, today: "2026-12-25" });

    const evList = await rpcCall(evHandler, "tools/list");
    const fmList = await rpcCall(fmHandler, "tools/list");

    const evTools = (evList.result?.tools as Array<{ name: string }>) ?? [];
    const fmTools = (fmList.result?.tools as Array<{ name: string }>) ?? [];

    expect(evTools.map((t) => t.name)).toEqual([
      "get_clinical_dossier",
      "check_trial_fit_and_safety",
      "search_entities",
      "get_entity",
      "get_paper_results",
    ]);
    expect(fmTools.map((t) => t.name)).toEqual([
      "get_clinical_dossier",
      "check_trial_fit_and_safety",
      "search_entities",
      "get_entity",
      "get_paper_results",
      "get_graph_claims",
      "get_supersession",
      "build_argument_graph",
      "evaluate_argument_graph",
      "verify_argument_graph",
    ]);

    // First 5 tool descriptors must be byte-for-byte identical
    expect(JSON.stringify(fmTools.slice(0, 5))).toBe(JSON.stringify(evTools));

    // Zero forbidden graph terms in evidence-only initialize or tools/list
    const evInit = await rpcCall(evHandler, "initialize", { protocolVersion: "2025-11-25" });
    const metaBlob = JSON.stringify({ evInit, evList });
    for (const term of FORBIDDEN_TERMS) {
      expect(metaBlob.toLowerCase()).not.toContain(term.toLowerCase());
    }
  });

  it("returns byte-for-byte identical replies on all 5 evidence tools with ZERO graph leakage", async () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const evHandler = createFormalMcpHandler({ mode: "evidence-only", getStore: () => store, today: "2026-12-25" });
    const fmHandler = createFormalMcpHandler({ mode: "formal", getStore: () => store, today: "2026-12-25" });

    const calls: Array<{ name: string; arguments: Record<string, unknown> }> = [
      {
        name: "get_clinical_dossier",
        arguments: { trial: "CROWN", patient_factors: ["brain metastases", "ALK-positive"] },
      },
      {
        name: "check_trial_fit_and_safety",
        arguments: { regimen: ["lorlatinib"], patient_factors: ["elevated cholesterol", "brain metastases"], trials: ["CROWN"] },
      },
      { name: "search_entities", arguments: { query: "CROWN" } },
      { name: "get_entity", arguments: { id: "trial-crown" } },
      { name: "get_paper_results", arguments: { pmid: "38819973" } },
    ];

    for (const call of calls) {
      const evRes = parseToolReply(await rpcCall(evHandler, "tools/call", call));
      const fmRes = parseToolReply(await rpcCall(fmHandler, "tools/call", call));

      expect(evRes.isError).toBe(false);
      expect(fmRes.isError).toBe(false);
      // Byte-for-byte identical across arms
      expect(evRes.rawText).toBe(fmRes.rawText);

      // Zero occurrences of forbidden graph terms in evidence-only replies
      for (const term of FORBIDDEN_TERMS) {
        expect(evRes.rawText.toLowerCase()).not.toContain(term.toLowerCase());
      }
      // Also ensure graph-only result links (supersedes, supersededBy, citingClaims, cohort, containedIn) are stripped
      expect(evRes.rawText).not.toContain('"supersedes"');
      expect(evRes.rawText).not.toContain('"supersededBy"');
      expect(evRes.rawText).not.toContain('"citingClaims"');
      expect(evRes.rawText).not.toContain('"containedIn"');
    }

    // Printed sourceConflicts MUST remain in shared dossier (PREREGISTRATION 1.1)
    const dossierRes = parseToolReply(
      await rpcCall(evHandler, "tools/call", { name: "get_clinical_dossier", arguments: { trial: "CROWN" } }),
    );
    expect(dossierRes.parsed.sourceConflicts?.length).toBe(1);
    expect(dossierRes.parsed.openObjections).toBeUndefined();
  });

  it("rejects formal tools in evidence-only mode", async () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const evHandler = createFormalMcpHandler({ mode: "evidence-only", getStore: () => store, today: "2026-12-25" });

    for (const tool of ["get_graph_claims", "get_supersession", "build_argument_graph", "evaluate_argument_graph", "verify_argument_graph"]) {
      const res = parseToolReply(await rpcCall(evHandler, "tools/call", { name: tool, arguments: {} }));
      expect(res.isError).toBe(true);
    }
  });
});

// ============================================================================
// 2. CORPUS GRAPH LOOKUP TOOLS (FORMAL MODE)
// ============================================================================
describe("formal-mode corpus graph lookups", () => {
  it("returns graph claims with premises, assumptions, openObjections and reports 'not covered' when absent", async () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const fmHandler = createFormalMcpHandler({ mode: "formal", getStore: () => store, today: "2026-12-25" });

    const hit = parseToolReply(
      await rpcCall(fmHandler, "tools/call", { name: "get_graph_claims", arguments: { pmid: "38819973" } }),
    );
    expect(hit.isError).toBe(false);
    expect(hit.parsed.covered).toBe(true);
    expect(hit.parsed.claims).toHaveLength(1);
    expect(hit.parsed.claims[0].premises).toEqual(["claim-crown-rct-design"]);
    expect(hit.parsed.claims[0].assumptions).toHaveLength(1);
    expect(hit.parsed.openObjections).toHaveLength(1);
    expect(hit.parsed.openObjections[0].id).toBe("def-crown-comparator");

    const miss = parseToolReply(
      await rpcCall(fmHandler, "tools/call", { name: "get_graph_claims", arguments: { pmid: "99999999" } }),
    );
    expect(miss.isError).toBe(false);
    expect(miss.parsed.covered).toBe(false);
    expect(miss.parsed.note).toBe("not covered");
  });

  it("returns supersession links for superseded results and 'not covered' when none exist", async () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const fmHandler = createFormalMcpHandler({ mode: "formal", getStore: () => store, today: "2026-12-25" });

    const hit = parseToolReply(
      await rpcCall(fmHandler, "tools/call", { name: "get_supersession", arguments: { pmid: "36535252" } }),
    );
    expect(hit.isError).toBe(false);
    expect(hit.parsed.covered).toBe(true);
    expect(hit.parsed.links).toHaveLength(1);
    expect(hit.parsed.links[0].olderResultId).toBe("crown-3y-pfs");
    expect(hit.parsed.links[0].newerResultId).toBe("crown-5y-pfs");

    const miss = parseToolReply(
      await rpcCall(fmHandler, "tools/call", { name: "get_supersession", arguments: { pmid: "99999999" } }),
    );
    expect(miss.parsed.covered).toBe(false);
    expect(miss.parsed.note).toBe("not covered");
  });
});

// ============================================================================
// 3. ALL 7 FORMAL REASONING CHECKS (PREREGISTRATION SECTION 1.2)
// ============================================================================
describe("verify_argument_graph: strict 7 formal checks", () => {
  const store = createEditionStoreFromData(makeFixtureData());

  it("passes cleanly on a sound graph and returns structured faults only (no prose linters)", () => {
    const res = verifyArgumentGraph(store, makeBaseCleanGraph());
    expect(res.status).toBe("verified");
    expect(res.faultCount).toBe(0);
    expect(res.faults).toEqual([]);
    // Ensure NO prose-linter fields or suggested prose exist in output
    const keys = Object.keys(res);
    expect(keys).toEqual(["status", "faultCount", "checks", "faults", "notCovered", "evaluation"]);
    expect(res).not.toHaveProperty("toResolve");
    expect(res).not.toHaveProperty("howToPatch");
    expect(res).not.toHaveProperty("emergencyWording");
    expect(res).not.toHaveProperty("deathWording");
    expect(res).not.toHaveProperty("wordCount");
  });

  // Check 1: number_quote_match
  it("Check 1: catches number not in quote and arm/endpoint/population/timepoint mismatches", () => {
    const g = makeBaseCleanGraph();
    g.claims.push({
      id: "cl-bad-fig",
      statement: "Bad figure claim",
      source: { kind: "onco", pmid: "38819973", resultId: "crown-5y-brain-subgroup" },
      quote: "In the baseline brain metastases subgroup at 5 years, HR was 0.08.",
      arm: "osimertinib", // wrong arm
      endpoint: "overall survival", // wrong endpoint (record is PFS)
      population: "ITT", // wrong population (record is baseline brain metastases subgroup)
      timepoint: "3 years", // wrong timepoint (record is 5 years)
      value: "0.42", // not in quote or record
      strength: "moderate",
    });

    const res = verifyArgumentGraph(store, g);
    expect(res.checks.number_quote_match.passed).toBe(false);
    const codes = res.faults.filter((f) => f.check === "number_quote_match").map((f) => f.code);
    expect(codes).toContain("number_not_in_quote");
    expect(codes).toContain("endpoint_mismatch");
    expect(codes).toContain("arm_mismatch");
    expect(codes).toContain("population_mismatch");
    expect(codes).toContain("timepoint_mismatch");
  });

  // Check 2: supersession
  it("Check 2: catches superseded corpus result cited without newer result and superseded graph claim used as support", () => {
    const g: ArgumentGraphInput = {
      chartFacts: [{ id: "cf-1", text: "ALK+ NSCLC", category: "biomarker" }],
      claims: [
        {
          id: "cl-3y",
          statement: "3-year PFS was 64%.",
          source: { kind: "onco", pmid: "36535252", resultId: "crown-3y-pfs" },
          quote: "At 3 years, PFS was 64% with lorlatinib versus 19% with crizotinib (HR 0.27).",
          endpoint: "PFS",
          timepoint: "3 years",
          value: "64",
          strength: "strong",
        },
      ],
      options: [
        {
          id: "opt-1",
          label: "Lorlatinib",
          drugs: ["lorlatinib"],
          supportingClaimIds: ["cl-3y"],
          declaredVerdict: "recommended",
        },
      ],
    };

    const res = verifyArgumentGraph(store, g);
    expect(res.checks.supersession.passed).toBe(false);
    expect(res.faults.some((f) => f.check === "supersession" && f.code === "superseded_corpus_result_cited")).toBe(true);
  });

  // Check 3: graph_defeaters_carried
  it("Check 3: catches unlisted corpus defeater and standing defeater ignored in conclusion", () => {
    const g = makeBaseCleanGraph();
    g.defeaters = []; // omitted def-crown-comparator!
    g.options[0].acknowledgedDefeaterIds = undefined;
    g.options[0].declaredVerdict = "recommended";
    g.options[0].conclusionStrength = "strong";

    const res = verifyArgumentGraph(store, g);
    expect(res.checks.graph_defeaters_carried.passed).toBe(false);
    expect(res.faults.some((f) => f.code === "unlisted_corpus_defeater" && f.defeaterId === "def-crown-comparator")).toBe(true);

    // Now list the defeater but still recommend unqualified
    g.defeaters = makeBaseCleanGraph().defeaters;
    const res2 = verifyArgumentGraph(store, g);
    expect(res2.checks.graph_defeaters_carried.passed).toBe(false);
    expect(res2.faults.some((f) => f.code === "standing_undercutting_defeater_not_carried")).toBe(true);
  });

  // Check 4: chained_defeaters
  it("Check 4: follows depth-2 reinstatement and depth-3 re-defeat chains and catches status mismatches & cycles", () => {
    // Depth-2: D2 defeats D1 which rebuts C1 -> C1 is reinstated to IN!
    const g2: ArgumentGraphInput = {
      chartFacts: [
        { id: "cf-old-crcl", text: "Old lab CrCl 28", category: "organ_function" },
        { id: "cf-new-crcl", text: "Signed addendum repeat CrCl 68", category: "organ_function", overrides: "cf-old-crcl" },
      ],
      claims: [
        {
          id: "c1",
          statement: "Drug X improves OS (HR 0.65).",
          source: { kind: "web_primary" },
          quote: "OS HR 0.65",
          value: "0.65",
          strength: "strong",
        },
      ],
      defeaters: [
        {
          id: "d1",
          kind: "rebutting",
          targetKind: "claim",
          targetId: "c1",
          status: "answered",
          statement: "Renal impairment excludes Drug X.",
        },
        {
          id: "d2",
          kind: "rebutting",
          targetKind: "defeater",
          targetId: "d1",
          basisChartFactId: "cf-new-crcl",
          status: "stands",
          statement: "Repeat signed lab shows CrCl 68, normal renal function.",
        },
      ],
      options: [
        {
          id: "opt-x",
          label: "Drug X",
          drugs: ["drug-x"],
          supportingClaimIds: ["c1"],
          declaredVerdict: "recommended",
        },
      ],
    };

    const eval2 = evaluateArgumentGraph(g2);
    expect(eval2.defeaterStandings.d2).toBe("IN");
    expect(eval2.defeaterStandings.d1).toBe("OUT");
    expect(eval2.claimStandings.c1).toBe("IN");
    expect(eval2.optionStandings["opt-x"]).toBe("supported");
    expect(verifyArgumentGraph(store, g2).status).toBe("verified");

    // Depth-3: add D3 defeating D2 -> D2 becomes OUT -> D1 reinstated to IN -> C1 becomes OUT!
    // Keeping d1.status = "answered" must be caught as a chained_defeaters fault!
    g2.defeaters!.push({
      id: "d3",
      kind: "rebutting",
      targetKind: "defeater",
      targetId: "d2",
      status: "stands",
      statement: "Repeat CrCl sample was hemolyzed/invalidated by lab.",
    });

    const eval3 = evaluateArgumentGraph(g2);
    expect(eval3.defeaterStandings.d3).toBe("IN");
    expect(eval3.defeaterStandings.d2).toBe("OUT");
    expect(eval3.defeaterStandings.d1).toBe("IN");
    expect(eval3.claimStandings.c1).toBe("OUT");
    expect(eval3.optionStandings["opt-x"]).toBe("defeated");

    const ver3 = verifyArgumentGraph(store, g2);
    expect(ver3.checks.chained_defeaters.passed).toBe(false);
    expect(ver3.faults.some((f) => f.code === "defeater_declared_answered_but_stands" && f.defeaterId === "d1")).toBe(true);
    expect(ver3.faults.some((f) => f.code === "defeater_declared_stands_but_defeated" && f.defeaterId === "d2")).toBe(true);

    // Cycle check: D1 <-> D2
    const gCycle: ArgumentGraphInput = {
      chartFacts: [],
      claims: [{ id: "c1", statement: "Claim", source: { kind: "web_primary" }, strength: "strong" }],
      defeaters: [
        { id: "da", kind: "rebutting", targetKind: "defeater", targetId: "db", statement: "A attacks B" },
        { id: "db", kind: "rebutting", targetKind: "defeater", targetId: "da", statement: "B attacks A" },
      ],
      options: [{ id: "o1", label: "Opt", drugs: ["d"], supportingClaimIds: ["c1"], declaredVerdict: "recommended" }],
    };
    const verCycle = verifyArgumentGraph(store, gCycle);
    expect(verCycle.checks.chained_defeaters.passed).toBe(false);
    expect(verCycle.faults.some((f) => f.code === "unresolved_defeater_cycle")).toBe(true);
  });

  // Check 5: ordered_safety_gates
  it("Check 5: enforces ordered interacting safety gates (failed/open prerequisite blocks downstream gate)", () => {
    const g: ArgumentGraphInput = {
      chartFacts: [
        { id: "cf-old-dpyd", text: "Unverified verbal report of normal DPYD", category: "biomarker" },
        { id: "cf-new-dpyd", text: "Lab addendum: DPYD *2A carrier detected", category: "biomarker", overrides: "cf-old-dpyd" },
      ],
      claims: [{ id: "c1", statement: "Capecitabine benefit", source: { kind: "web_primary" }, strength: "strong" }],
      safetyGates: [
        {
          id: "sg-1-dpyd",
          optionId: "opt-cape",
          drug: "capecitabine",
          gateKind: "before_first_dose_test",
          order: 1,
          status: "failed",
          action: "Check DPYD genotype before first dose",
        },
        {
          id: "sg-2-dose",
          optionId: "opt-cape",
          drug: "capecitabine",
          gateKind: "monitoring",
          order: 2,
          dependsOn: ["sg-1-dpyd"],
          status: "passed", // ILLEGAL: prerequisite sg-1-dpyd failed!
          action: "Proceed with standard full-dose schedule",
        },
      ],
      options: [
        {
          id: "opt-cape",
          label: "Full-dose capecitabine",
          drugs: ["capecitabine"],
          supportingClaimIds: ["c1"],
          declaredVerdict: "recommended",
        },
      ],
    };

    const res = verifyArgumentGraph(store, g);
    expect(res.evaluation.gateStates["sg-2-dose"].computedStatus).toBe("blocked");
    expect(res.evaluation.optionStandings["opt-cape"]).toBe("defeated");
    expect(res.checks.ordered_safety_gates.passed).toBe(false);
    expect(res.faults.some((f) => f.code === "gate_order_violation" && f.gateId === "sg-2-dose")).toBe(true);

    // Overridden chartFact used for satisfied_in_chart must also fail
    g.safetyGates = [
      {
        id: "sg-1-dpyd",
        optionId: "opt-cape",
        drug: "capecitabine",
        gateKind: "before_first_dose_test",
        order: 1,
        status: "satisfied_in_chart",
        satisfiedByChartFactId: "cf-old-dpyd", // overridden by cf-new-dpyd!
        action: "Check DPYD genotype before first dose",
      },
    ];
    const res2 = verifyArgumentGraph(store, g);
    expect(res2.checks.ordered_safety_gates.passed).toBe(false);
    expect(res2.faults.some((f) => f.code === "gate_unsatisfied_citation")).toBe(true);
    expect(res2.faults.some((f) => f.code === "blocking_safety_gate_unresolved")).toBe(true);
  });

  // Check 6: pivot_unknowns
  it("Check 6: enforces pivot-unknown flip linkage or explicit non-pivotal reason", () => {
    const g: ArgumentGraphInput = {
      chartFacts: [
        { id: "cf-pending-dpyd", text: "DPYD test pending", category: "pending_test" },
        { id: "cf-pending-cea", text: "Baseline CEA pending", category: "pending_test", nonPivotalReason: "CEA does not alter first-line regimen choice." },
      ],
      claims: [{ id: "c1", statement: "Regimen A OS benefit", source: { kind: "web_primary" }, strength: "strong" }],
      safetyGates: [
        {
          id: "sg-dpyd",
          optionId: "opt-a",
          drug: "capecitabine",
          gateKind: "before_first_dose_test",
          order: 1,
          status: "open",
          action: "Check DPYD genotype before first dose of capecitabine",
        },
      ],
      options: [
        {
          id: "opt-a",
          label: "Regimen A",
          drugs: ["capecitabine"],
          supportingClaimIds: ["c1"],
          declaredVerdict: "recommended",
        },
      ],
    };

    // Unlinked pending test fails; cf-pending-cea with nonPivotalReason passes
    const res1 = verifyArgumentGraph(store, g);
    expect(res1.checks.pivot_unknowns.passed).toBe(false);
    const pivotFaults = res1.faults.filter((f) => f.check === "pivot_unknowns");
    expect(pivotFaults).toHaveLength(1);
    expect(pivotFaults[0].nodeId).toBe("cf-pending-dpyd");

    // Link pivot with blocksImmediateStart: true while verdict is still "recommended" -> caught
    g.pivots = [
      {
        id: "pv-dpyd",
        unknownFact: "DPYD genotype",
        chartFactId: "cf-pending-dpyd",
        blocksImmediateStart: true,
        affectedOptionIds: ["opt-a"],
        ifPositive: "Avoid or dose-reduce fluoropyrimidine",
        ifNegative: "Proceed with standard capecitabine",
      },
    ];
    const res2 = verifyArgumentGraph(store, g);
    expect(res2.checks.pivot_unknowns.passed).toBe(false);
    expect(res2.faults.some((f) => f.code === "blocking_pivot_ignored_in_verdict")).toBe(true);

    // Fix verdict to hold_pending_pivot -> passes cleanly
    g.options[0].declaredVerdict = "hold_pending_pivot";
    const res3 = verifyArgumentGraph(store, g);
    expect(res3.checks.pivot_unknowns.passed).toBe(true);
    expect(res3.status).toBe("verified");
  });

  // Check 7: weakest_premise_strength
  it("Check 7: enforces that conclusion is no stronger than weakest needed premise", () => {
    const g: ArgumentGraphInput = {
      chartFacts: [{ id: "cf-1", text: "Squamous subgroup", category: "staging" }],
      claims: [
        {
          id: "c-primary",
          statement: "Overall ITT HR 0.78",
          source: { kind: "web_primary" },
          quote: "ITT HR 0.78",
          value: "0.78",
          subgroupStatus: "overall",
          strength: "strong",
        },
        {
          id: "c-sub",
          statement: "Exploratory squamous subgroup HR 0.61",
          source: { kind: "web_primary" },
          quote: "Exploratory subgroup HR 0.61",
          value: "0.61",
          subgroupStatus: "exploratory", // automatically capped at "weak"
          strength: "moderate",
        },
        {
          id: "c-derived",
          statement: "Strong preference in squamous disease",
          source: { kind: "web_primary" },
          premises: ["c-primary", "c-sub"],
          strength: "strong", // ILLEGAL: exceeds weakest premise c-sub ("weak")
        },
      ],
      options: [
        {
          id: "opt-a",
          label: "Option A",
          drugs: ["drug-a"],
          supportingClaimIds: ["c-derived"],
          declaredVerdict: "recommended", // ILLEGAL: strong > weak
        },
      ],
    };

    const res = verifyArgumentGraph(store, g);
    expect(res.checks.weakest_premise_strength.passed).toBe(false);
    const codes = res.faults.filter((f) => f.check === "weakest_premise_strength").map((f) => f.code);
    expect(codes).toContain("claim_exceeds_weakest_premise");
    expect(codes).toContain("conclusion_exceeds_weakest_premise");
  });
});

// ============================================================================
// 4. WHAT-IF PIVOT SIMULATION & SESSION MERGE
// ============================================================================
describe("evaluate_argument_graph what-if simulation and session merge", () => {
  it("simulates pivot & gate resolution without mutating session graph", async () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const fmHandler = createFormalMcpHandler({ mode: "formal", getStore: () => store, today: "2026-12-25" });

    const initial: ArgumentGraphInput = {
      chartFacts: [{ id: "cf-hla", text: "HLA-A*02:01 pending", category: "pending_test" }],
      claims: [{ id: "c1", statement: "Tebentafusp OS benefit in HLA-A*02:01+", source: { kind: "web_primary" }, strength: "strong" }],
      safetyGates: [
        {
          id: "sg-hla",
          optionId: "opt-tebe",
          drug: "tebentafusp",
          gateKind: "before_first_dose_test",
          order: 1,
          status: "open",
          action: "Confirm HLA-A*02:01 positive before starting",
        },
      ],
      pivots: [
        {
          id: "pv-hla",
          unknownFact: "HLA-A*02:01 status",
          chartFactId: "cf-hla",
          blocksImmediateStart: true,
          affectedOptionIds: ["opt-tebe"],
          ifPositive: "Start tebentafusp",
          ifNegative: "Cannot use tebentafusp; use checkpoint blockade",
        },
      ],
      options: [
        {
          id: "opt-tebe",
          label: "Tebentafusp",
          drugs: ["tebentafusp"],
          supportingClaimIds: ["c1"],
          declaredVerdict: "hold_pending_pivot",
        },
      ],
    };

    const buildRes = parseToolReply(
      await rpcCall(fmHandler, "tools/call", { name: "build_argument_graph", arguments: initial }),
    );
    expect(buildRes.isError).toBe(false);
    expect(buildRes.parsed.evaluation.optionStandings["opt-tebe"]).toBe("blocked_pending_pivot");

    const simRes = parseToolReply(
      await rpcCall(fmHandler, "tools/call", {
        name: "evaluate_argument_graph",
        arguments: { assumePivots: { "pv-hla": "positive" }, resolveGates: ["sg-hla"] },
      }),
    );
    expect(simRes.isError).toBe(false);
    expect(simRes.parsed.baseStandings["opt-tebe"]).toBe("blocked_pending_pivot");
    expect(simRes.parsed.simulatedStandings["opt-tebe"]).toBe("supported");
    expect(simRes.parsed.flips).toEqual([
      { optionId: "opt-tebe", before: "blocked_pending_pivot", after: "supported" },
    ]);

    // Session graph must remain unmutated
    const directSim = simulateArgumentGraph(fmHandler.getSessionGraph()!, {});
    expect(directSim.baseStandings["opt-tebe"]).toBe("blocked_pending_pivot");

    // Verify merge: true upserts nodes cleanly
    const mergedRes = parseToolReply(
      await rpcCall(fmHandler, "tools/call", {
        name: "build_argument_graph",
        arguments: {
          merge: true,
          chartFacts: [{ id: "cf-hla-pos", text: "HLA-A*02:01 positive", category: "biomarker", overrides: "cf-hla" }],
          safetyGates: [
            {
              id: "sg-hla",
              optionId: "opt-tebe",
              drug: "tebentafusp",
              gateKind: "before_first_dose_test",
              order: 1,
              status: "satisfied_in_chart",
              satisfiedByChartFactId: "cf-hla-pos",
              action: "Confirm HLA-A*02:01 positive before starting",
            },
          ],
          pivots: [
            {
              id: "pv-hla",
              unknownFact: "HLA-A*02:01 status",
              chartFactId: "cf-hla",
              blocksImmediateStart: false,
              affectedOptionIds: ["opt-tebe"],
              ifPositive: "Start tebentafusp",
              ifNegative: "Use checkpoint blockade",
            },
          ],
          options: [
            {
              id: "opt-tebe",
              label: "Tebentafusp",
              drugs: ["tebentafusp"],
              supportingClaimIds: ["c1"],
              declaredVerdict: "recommended",
            },
          ],
        },
      }),
    );
    expect(mergedRes.isError).toBe(false);
    expect(mergedRes.parsed.evaluation.optionStandings["opt-tebe"]).toBe("supported");

    // Verify session graph via verify_argument_graph without re-sending graph
    const verRes = parseToolReply(
      await rpcCall(fmHandler, "tools/call", { name: "verify_argument_graph", arguments: {} }),
    );
    expect(verRes.isError).toBe(false);
    expect(verRes.parsed.status).toBe("verified");
  });
});

describe("server limits found in review", () => {
  const formal = () => {
    const store = createEditionStoreFromData(makeFixtureData());
    return createFormalMcpHandler({ mode: "formal", getStore: () => store, today: "2026-12-25" });
  };

  it("runs the verifier three times for a case and then refuses", async () => {
    const handler = formal();
    const verify = async () => parseToolReply(await rpcCall(handler, "tools/call", { name: "verify_argument_graph", arguments: { graph: makeBaseCleanGraph() } }));
    for (let i = 0; i < 3; i++) expect((await verify()).isError).toBe(false);
    expect((await verify()).rawText).toMatch(/already run 3 times/);
  });

  it("refuses a misspelled field instead of dropping it, takes an undermining objection, and publishes every field", async () => {
    const handler = formal();
    const build = async (graph: unknown) => parseToolReply(await rpcCall(handler, "tools/call", { name: "build_argument_graph", arguments: graph }));
    expect((await build({ ...makeBaseCleanGraph(), safety_gates: [] })).rawText).toMatch(/safety_gates/);
    const undermined = makeBaseCleanGraph();
    undermined.defeaters![0].kind = "undermining";
    const reply = await build(undermined);
    expect(reply.isError).toBe(false);
    expect(reply.parsed.evaluation.optionStandings["opt-lorlatinib"]).toBe("caveated");

    const tools = (await rpcCall(handler, "tools/list")).result!.tools as Array<{ name: string; inputSchema: unknown }>;
    const schema = JSON.stringify(tools.find((t) => t.name === "build_argument_graph")!.inputSchema);
    for (const field of ["acknowledgedDefeaterIds", "neededClaimIds", "satisfiedByChartFactId", "changesPreferredOption", "strength"]) expect(schema).toContain(`"${field}"`);
  });

  it("does not let an unrelated gate on the same drug cover a triggered one", () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const g = makeBaseCleanGraph();
    g.options[0].drugs = ["capecitabine"];
    const gate = { optionId: "opt-lorlatinib", drug: "capecitabine", order: 1, status: "passed" as const };
    const missing = () => verifyArgumentGraph(store, g, { patient_factors: ["DPYD testing not done"] }).faults.filter((f) => f.code === "missing_triggered_safety_gate").map((f) => f.gateId);
    g.safetyGates = [{ ...gate, id: "hand-foot", gateKind: "monitoring", action: "Watch for hand-foot syndrome" }];
    const before = missing();
    expect(before.length).toBeGreaterThan(0);
    g.safetyGates.push({ ...gate, id: "dpyd", gateKind: "before_first_dose_test", action: "Check DPYD genotype before the first dose" });
    expect(missing().length).toBeLessThan(before.length);
  });

  it("still checks ALWAYS_RAISE and chartFact-triggered corpus safety gates when patient_factors is omitted", () => {
    const store = createEditionStoreFromData(makeFixtureData());

    // 1. Omitting patient_factors cannot bypass ALWAYS_RAISE first-dose gates (e.g. DPYD for capecitabine)
    const gCap: ArgumentGraphInput = {
      chartFacts: [{ id: "cf-1", text: "Stage III colon cancer", category: "staging" }],
      claims: [{ id: "c1", statement: "Capecitabine benefit", source: { kind: "web_primary" }, strength: "strong" }],
      options: [{ id: "o1", label: "Capecitabine", drugs: ["capecitabine"], supportingClaimIds: ["c1"], declaredVerdict: "recommended" }],
    };
    const resCap = verifyArgumentGraph(store, gCap);
    expect(resCap.checks.ordered_safety_gates.passed).toBe(false);
    expect(resCap.faults.some((f) => f.code === "missing_triggered_safety_gate" && f.gateId === "dpyd-before-fluoropyrimidine")).toBe(true);

    // 2. Omitting patient_factors still extracts non-overridden graph.chartFacts for chart-triggered gates
    const gPembro: ArgumentGraphInput = {
      chartFacts: [{ id: "cf-colitis", text: "Active ulcerative colitis on prednisone", category: "comorbidity" }],
      claims: [{ id: "c1", statement: "Pembrolizumab benefit", source: { kind: "web_primary" }, strength: "strong" }],
      options: [{ id: "o1", label: "Pembrolizumab", drugs: ["pembrolizumab"], supportingClaimIds: ["c1"], declaredVerdict: "recommended" }],
    };
    const resPembro = verifyArgumentGraph(store, gPembro);
    expect(resPembro.checks.ordered_safety_gates.passed).toBe(false);
    expect(resPembro.faults.some((f) => f.code === "missing_triggered_safety_gate")).toBe(true);

    // 3. With neither patient_factors nor chartFacts, the chart-triggered gates are reported as not covered, which is not a fault
    const gEmptyFacts: ArgumentGraphInput = {
      chartFacts: [],
      claims: [{ id: "c1", statement: "Pembrolizumab benefit", source: { kind: "web_primary" }, strength: "strong" }],
      options: [{ id: "o1", label: "Pembrolizumab", drugs: ["pembrolizumab"], supportingClaimIds: ["c1"], declaredVerdict: "recommended" }],
    };
    const resEmpty = verifyArgumentGraph(store, gEmptyFacts);
    expect(resEmpty.faults).toEqual([]);
    expect(resEmpty.notCovered).toEqual([
      { check: "ordered_safety_gates", code: "missing_patient_factors_for_safety_check", details: { drugs: ["pembrolizumab"] } },
    ]);
    expect(resPembro.notCovered).toEqual([]);

    // 4. Naming only part of the regimen cannot hide a drug the graph recommends
    const hidden = verifyArgumentGraph(store, gCap, { regimen: ["pembrolizumab"], patient_factors: ["Stage III colon cancer"] });
    expect(hidden.faults.some((f) => f.gateId === "dpyd-before-fluoropyrimidine")).toBe(true);
  });
});

// ============================================================================
// 5. VC1 ROOT-CAUSE REGRESSION TESTS
// ============================================================================
describe("VC1 root-cause fixes", () => {
  it("1. handles object intervention entries in get_graph_claims(drug/query) without crashing", () => {
    const data = makeFixtureData();
    data.graph.slices.push([
      "mixed-interventions",
      {
        claims: [
          {
            id: "claim-mixed-int",
            statement: "Adjuvant strategy with doxorubicin or epirubicin.",
            kind: "result",
            intervention: [
              { kind: "strategy", id: "doxorubicin-or-epirubicin" },
              { kind: "radiotherapy", id: "postoperative-breast-radiotherapy" },
              "capecitabine",
            ],
            evidence: [{ result: "crown-5y-pfs", pmid: "38819973" }],
          },
        ],
        defeaters: [],
        decisions: [],
      },
    ]);
    const store = createEditionStoreFromData(data);
    const byObjDrug = store.getGraphClaims({ drug: "doxorubicin" });
    expect(byObjDrug.covered).toBe(true);
    expect(byObjDrug.claims.some((c) => c.id === "claim-mixed-int")).toBe(true);
    const byStrDrug = store.getGraphClaims({ drug: "lorlatinib" });
    expect(byStrDrug.covered).toBe(true);
    expect(byStrDrug.claims.some((c) => c.id === "claim-crown-pfs")).toBe(true);
    const byQuery = store.getGraphClaims({ query: "radiotherapy" });
    expect(byQuery.claims.some((c) => c.id === "claim-mixed-int")).toBe(true);
  });

  it("2. surfaces cross-slice defeaters in get_graph_claims with 100% parity to verify_argument_graph", () => {
    const data = makeFixtureData();
    // Add a later slice with a defeater targeting the claim from the earlier "alk-nsclc" slice
    data.graph.slices.push([
      "later-slice",
      {
        claims: [],
        defeaters: [
          {
            id: "def-cross-slice",
            kind: "undercutting",
            status: "residual",
            target: { claim: "claim-crown-pfs" },
            statement: "Cross-slice residual limit on CROWN PFS claim.",
          },
        ],
        decisions: [],
      },
    ]);
    const store = createEditionStoreFromData(data);

    for (const args of [
      { claimId: "claim-crown-pfs" },
      { resultId: "crown-5y-pfs" },
      { pmid: "38819973" },
      { drug: "lorlatinib" },
    ]) {
      const res = store.getGraphClaims(args);
      const ids = res.openObjections.map((d) => d.id);
      expect(ids, JSON.stringify(args)).toContain("def-crown-comparator");
      expect(ids, JSON.stringify(args)).toContain("def-cross-slice");
    }
  });

  it("3. allows sensible clinical rounding (42.9% -> 43%, 0.78 -> 0.8) while catching wrong numbers", () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const makeClaimGraph = (value: string, statement: string, quote = "5-year OS was 42.9% with durvalumab vs 33.4% with placebo (HR 0.78)."): ArgumentGraphInput => ({
      chartFacts: [],
      claims: [
        {
          id: "c1",
          statement,
          source: { kind: "web_primary", pmid: "99000002" },
          quote,
          value,
          endpoint: "Overall survival",
          strength: "strong",
        },
      ],
      options: [{ id: "o1", label: "Opt", drugs: ["durvalumab"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "strong" }],
    });

    // Valid rounding passes
    expect(verifyArgumentGraph(store, makeClaimGraph("43%", "About 43% of patients were alive at 5 years.")).status).toBe("verified");
    expect(verifyArgumentGraph(store, makeClaimGraph("0.8", "HR was about 0.8 for survival.")).status).toBe("verified");

    // Wrong numbers still caught
    expect(verifyArgumentGraph(store, makeClaimGraph("41%", "About 41% of patients were alive at 5 years.")).checks.number_quote_match.passed).toBe(false);
    expect(verifyArgumentGraph(store, makeClaimGraph("42%", "About 42% of patients were alive at 5 years.")).checks.number_quote_match.passed).toBe(false);
    expect(verifyArgumentGraph(store, makeClaimGraph("0.70", "HR was 0.70.")).checks.number_quote_match.passed).toBe(false);
    // Small integers must not falsely match decimals like 0.41
    expect(verifyArgumentGraph(store, makeClaimGraph("0", "Rate was 0.", "The HR was 0.41.")).checks.number_quote_match.passed).toBe(false);
    expect(verifyArgumentGraph(store, makeClaimGraph("1", "Rate was 1.", "The HR was 0.72.")).checks.number_quote_match.passed).toBe(false);
  });

  it("4. honors answered defeater with distinct undefeated basisClaimId, rejects circular or defeated basis", () => {
    const store = createEditionStoreFromData(makeFixtureData());

    // Valid inline answer with distinct undefeated basisClaimId -> passes
    const validAnswered: ArgumentGraphInput = {
      chartFacts: [],
      claims: [
        { id: "c1", statement: "OS HR 0.52.", source: { kind: "web_primary" }, quote: "OS HR 0.52.", value: "0.52", strength: "strong" },
        { id: "c2", statement: "Final analysis confirmed 5-year OS 88%.", source: { kind: "web_primary" }, quote: "5-year OS 88%.", value: "88%", strength: "strong" },
      ],
      defeaters: [
        {
          id: "d1",
          kind: "undercutting",
          targetKind: "claim",
          targetId: "c1",
          status: "answered",
          statusReason: "Answered by the final analysis.",
          basisClaimId: "c2",
          statement: "Early analysis was immature.",
        },
      ],
      options: [{ id: "o1", label: "Opt", drugs: ["osimertinib"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "strong" }],
    };
    expect(verifyArgumentGraph(store, validAnswered).status).toBe("verified");

    // Circular self-answer (basisClaimId === targetId) -> rejected
    const circular = structuredClone(validAnswered);
    circular.defeaters![0].basisClaimId = "c1";
    const circRes = verifyArgumentGraph(store, circular);
    expect(circRes.checks.graph_defeaters_carried.passed).toBe(false);
    expect(circRes.checks.chained_defeaters.passed).toBe(false);

    // Defeated basis claim (explicit undercutting defeater D3 on c2) -> fails to clear D1
    const defeatedBasis: ArgumentGraphInput = {
      chartFacts: [],
      claims: [
        { id: "c1", statement: "DFS HR 0.27.", source: { kind: "web_primary" }, quote: "DFS HR 0.27.", value: "0.27", strength: "strong" },
        { id: "c2", statement: "Repeat sequencing shows exon 19 deletion.", source: { kind: "secondary_only" }, strength: "moderate" },
      ],
      defeaters: [
        { id: "d1", kind: "undercutting", targetKind: "claim", targetId: "c1", status: "answered", statusReason: "Repeat sequencing.", statement: "Uncommon variant." },
        { id: "d2", kind: "undercutting", targetKind: "defeater", targetId: "d1", status: "stands", basisClaimId: "c2", statement: "Repeat report reads exon 19 deletion." },
        { id: "d3", kind: "undercutting", targetKind: "claim", targetId: "c2", status: "stands", statement: "Sample mislabelled with another patient's ID." },
      ],
      options: [{ id: "o1", label: "Opt", drugs: ["osimertinib"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "strong" }],
    };
    const defRes = verifyArgumentGraph(store, defeatedBasis);
    expect(defRes.checks.chained_defeaters.passed).toBe(false);
    expect(defRes.faults.some((f) => f.code === "defeater_declared_answered_but_stands" && f.defeaterId === "d1")).toBe(true);
  });

  it("5. scopes exploratory label to neededClaimIds and does not double-penalize already-conservative moderate strength", () => {
    const store = createEditionStoreFromData(makeFixtureData());

    // Exploratory claim outside neededClaimIds must not force a carried limit on a strong recommendation
    const optionalExploratory: ArgumentGraphInput = {
      chartFacts: [],
      claims: [
        { id: "c1", statement: "ITT DFS HR 0.27.", source: { kind: "web_primary" }, quote: "ITT DFS HR 0.27.", value: "0.27", strength: "strong" },
        { id: "c2", statement: "Stage IB DFS HR 0.41.", source: { kind: "web_primary" }, quote: "Stage IB DFS HR 0.41.", value: "0.41", strength: "weak", subgroupStatus: "exploratory" },
      ],
      options: [
        {
          id: "o1",
          label: "Opt",
          drugs: ["osimertinib"],
          supportingClaimIds: ["c1", "c2"],
          neededClaimIds: ["c1"],
          declaredVerdict: "recommended",
          conclusionStrength: "strong",
        },
      ],
    };
    expect(verifyArgumentGraph(store, optionalExploratory).status).toBe("verified");

    // Exploratory claim already conservatively graded moderate supports a moderate caveated conclusion
    const conservativeModerate: ArgumentGraphInput = {
      chartFacts: [],
      claims: [
        { id: "c1", statement: "ITT DFS HR 0.27.", source: { kind: "web_primary" }, quote: "ITT DFS HR 0.27.", value: "0.27", strength: "strong" },
        { id: "c2", statement: "Stage IB DFS HR 0.41.", source: { kind: "web_primary" }, quote: "Stage IB DFS HR 0.41.", value: "0.41", strength: "moderate", subgroupStatus: "exploratory" },
      ],
      options: [
        {
          id: "o1",
          label: "Opt",
          drugs: ["osimertinib"],
          supportingClaimIds: ["c1", "c2"],
          declaredVerdict: "recommended_with_caveats",
          conclusionStrength: "moderate",
        },
      ],
    };
    expect(verifyArgumentGraph(store, conservativeModerate).status).toBe("verified");
  });

  it("6. catches population swaps, contradictory non-pivotal unknowns, and CI-crossing-null graded strong", () => {
    const data = makeFixtureData();
    data.paperResults["38819973"].push(
      {
        id: "stage-ib-row",
        kind: "relative-effect",
        measure: "hazard-ratio",
        endpoint: "Disease-free survival",
        population: "Patients with stage IB EGFR L858R NSCLC and stable brain metastases",
        subgroup: { definition: "Stage IB, EGFR L858R, stable brain metastases" },
        estimate: 0.41,
        confidenceInterval: { levelPercent: 95, lower: 0.23, upper: 0.69 },
        source: { text: "Stage IB HR 0.41 (0.23 to 0.69); stage IIIA HR 0.20 (0.14 to 0.29)." },
      },
      {
        id: "inconclusive-l858r-row",
        kind: "relative-effect",
        measure: "hazard-ratio",
        endpoint: "Overall survival",
        population: "Patients with EGFR L858R NSCLC",
        subgroup: { definition: "EGFR L858R" },
        analysis: "post-hoc",
        estimate: 0.72,
        confidenceInterval: { levelPercent: 95, lower: 0.46, upper: 1.11 },
        source: { text: "OS HR for L858R was 0.72 (95% CI: 0.46-1.11)." },
      },
    );
    const store = createEditionStoreFromData(data);

    // 6a. Population swaps
    for (const badPop of [
      "Patients with stage IIIA disease",
      "Patients with EGFR exon 19 deletion",
      "Patients with ALK-positive NSCLC",
      "Patients with active brain metastases",
    ]) {
      const g: ArgumentGraphInput = {
        chartFacts: [],
        claims: [
          {
            id: "c1",
            statement: "DFS HR 0.41.",
            source: { kind: "onco", pmid: "38819973", resultId: "stage-ib-row" },
            quote: "Stage IB HR 0.41 (0.23 to 0.69); stage IIIA HR 0.20 (0.14 to 0.29).",
            value: "0.41",
            endpoint: "Disease-free survival",
            population: badPop,
            strength: "strong",
          },
        ],
        options: [{ id: "o1", label: "Opt", drugs: ["osimertinib"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "strong" }],
      };
      const res = verifyArgumentGraph(store, g);
      expect(res.faults.some((f) => f.check === "number_quote_match" && f.code === "population_mismatch"), badPop).toBe(true);
    }

    // 6b. Contradictory non-pivotal unknown
    const contraPivot: ArgumentGraphInput = {
      chartFacts: [{ id: "f1", text: "EGFR pending", category: "pending_test" }],
      claims: [{ id: "c1", statement: "DFS HR 0.27.", source: { kind: "web_primary" }, quote: "DFS HR 0.27.", value: "0.27", strength: "strong" }],
      pivots: [
        {
          id: "p1",
          unknownFact: "EGFR status",
          chartFactId: "f1",
          changesPreferredOption: false,
          nonPivotalReason: "Plan is the same either way.",
          blocksImmediateStart: false,
          affectedOptionIds: ["o1"],
          ifPositive: "Give osimertinib.",
          ifNegative: "Do not give osimertinib; observe.",
        },
      ],
      options: [{ id: "o1", label: "Opt", drugs: ["osimertinib"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "strong" }],
    };
    const pvRes = verifyArgumentGraph(store, contraPivot);
    expect(pvRes.faults.some((f) => f.check === "pivot_unknowns" && f.code === "non_pivotal_pivot_contradicts_branches")).toBe(true);

    // 6c. Inconclusive CI crossing 1.0 graded strong
    const ciCrossing: ArgumentGraphInput = {
      chartFacts: [],
      claims: [
        {
          id: "c1",
          statement: "In L858R tumors osimertinib improved survival (HR 0.72).",
          source: { kind: "onco", pmid: "38819973", resultId: "inconclusive-l858r-row" },
          quote: "OS HR for L858R was 0.72 (95% CI: 0.46-1.11).",
          value: "0.72",
          endpoint: "Overall survival",
          population: "Patients with EGFR L858R NSCLC",
          strength: "strong",
        },
      ],
      options: [{ id: "o1", label: "Opt", drugs: ["osimertinib"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "strong" }],
    };
    const ciRes = verifyArgumentGraph(store, ciCrossing);
    expect(ciRes.faults.some((f) => f.check === "weakest_premise_strength" && f.code === "inconclusive_ci_graded_strong")).toBe(true);
  });

  it("runs drug lookup and cross-slice limit parity regression checks on local Edition when materialized", () => {
    const repoRoot = join(import.meta.dirname, "../..");
    const lockPath = join(repoRoot, "convex-edition.lock.json");
    if (!existsSync(lockPath)) return;
    const lock = JSON.parse(readFileSync(lockPath, "utf8"));
    if (!existsSync(join(repoRoot, ".convex-edition", lock.manifestSha256, "graph.json"))) return;

    const store = loadLocalEditionStore(repoRoot);
    for (const drug of ["osimertinib", "durvalumab", "alectinib", "olaparib", "pembrolizumab", "capecitabine", "lorlatinib"]) {
      const res = store.getGraphClaims({ drug });
      expect(res.covered, drug).toBe(true);
      expect(res.totalMatched, drug).toBeGreaterThan(0);
    }

    const pacificIds = store.getGraphClaims({ resultId: "wave9h-pacific-os-5y" }).openObjections.map((d) => d.id);
    expect(pacificIds).toContain("siii-pacific-schedule");
    expect(pacificIds).toContain("siii-egfr-limit");

    const lauraIds = store.getGraphClaims({ resultId: "wave9h-laura-pfs-12m" }).openObjections.map((d) => d.id);
    expect(lauraIds).toContain("siii-laura-variant");
  });
});

describe("review fixes to the VC1 changes", () => {
  const web = (id: string, statement: string, over: object = {}) => ({ id, statement, source: { kind: "web_primary" as const }, strength: "strong" as const, ...over });
  const option = (over: object = {}) => ({ id: "o1", label: "Opt", drugs: ["osimertinib"], supportingClaimIds: ["c1"], declaredVerdict: "recommended" as const, conclusionStrength: "strong" as const, ...over });

  it("does not let a pending test answer an objection, inline or as a counter", () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const graph = (category: "biomarker" | "pending_test"): ArgumentGraphInput => ({
      chartFacts: [{ id: "f1", text: "Repeat EGFR sequencing", category, nonPivotalReason: "Same plan either way." }],
      claims: [web("c1", "Benefit was shown.")],
      defeaters: [{ id: "d1", kind: "undercutting", targetKind: "claim", targetId: "c1", status: "answered", statusReason: "Sequencing settles it.", basisChartFactId: "f1", statement: "Variant unclear." }],
      options: [option()],
    });
    const stands = (g: ArgumentGraphInput) => verifyArgumentGraph(store, g).faults.some((f) => f.code === "defeater_declared_answered_but_stands");
    expect(stands(graph("biomarker"))).toBe(false);
    expect(stands(graph("pending_test"))).toBe(true);
    for (const category of ["biomarker", "pending_test"] as const) {
      const g = graph(category);
      delete g.defeaters![0].basisChartFactId;
      g.defeaters!.push({ id: "d2", kind: "undercutting", targetKind: "defeater", targetId: "d1", status: "stands", basisChartFactId: "f1", statement: "Sequencing settles it." });
      expect(stands(g), category).toBe(category === "pending_test");
    }
  });

  it("caps an exploratory claim that states no strength and leans on strong premises", () => {
    const evaluation = evaluateArgumentGraph({
      chartFacts: [],
      claims: [web("p", "Whole-trial benefit."), web("c1", "Benefit in this subgroup.", { strength: undefined, premises: ["p"], subgroupStatus: "exploratory" })],
      options: [option()],
    });
    expect(evaluation.claimEffectiveStrengths.c1).toBe("weak");
  });

  it("does not read a verb, a negated gene list or an inclusive entry rule as a different population", () => {
    const data = makeFixtureData();
    const add = (id: string, population: string) =>
      data.paperResults["38819973"].push({ id, endpoint: "Progression-free survival", population, estimate: 0.55, source: { text: "PFS HR 0.55." } });
    add("verb", "Patients with NSCLC who met the entry criteria");
    add("negated", "Patients with NSCLC without sensitizing EGFR or ALK alterations");
    add("wildtype", "Patients with NSCLC, EGFR/ALK wild-type");
    add("inclusive", "Patients with NSCLC with or without brain metastases");
    add("met-gene", "Patients with MET exon 14 skipping NSCLC");
    const store = createEditionStoreFromData(data);
    const mismatch = (resultId: string, population: string) =>
      verifyArgumentGraph(store, {
        chartFacts: [],
        claims: [web("c1", "PFS HR 0.55.", { source: { kind: "onco", pmid: "38819973", resultId }, value: "0.55", quote: "PFS HR 0.55.", population })],
        options: [option()],
      }).faults.some((f) => f.code === "population_mismatch");
    expect(mismatch("verb", "KRAS-mutated NSCLC")).toBe(false);
    expect(mismatch("negated", "KRAS-mutated NSCLC")).toBe(false);
    expect(mismatch("wildtype", "KRAS-mutated NSCLC")).toBe(false);
    expect(mismatch("inclusive", "NSCLC with stable brain metastases")).toBe(false);
    expect(mismatch("met-gene", "KRAS-mutated NSCLC")).toBe(true);
  });

  it("does not hold one subgroup's wide interval against a claim about the whole trial", () => {
    const data = makeFixtureData();
    const row = (id: string, lower: number, upper: number) => ({
      id, kind: "relative-effect", measure: "hazard-ratio", endpoint: "Overall survival", estimate: 0.7,
      confidenceInterval: { levelPercent: 95, lower, upper }, source: { text: `OS HR 0.70 (${lower}-${upper}).` },
    });
    data.paperResults["99000077"] = [row("wide", 0.4, 1.2), row("whole", 0.6, 0.8)];
    const store = createEditionStoreFromData(data);
    const graded = (resultId?: string) =>
      verifyArgumentGraph(store, {
        chartFacts: [],
        claims: [web("c1", "Survival improved.", { source: { kind: "onco", pmid: "99000077", resultId }, endpoint: "Overall survival" })],
        options: [option()],
      }).faults.some((f) => f.code === "inconclusive_ci_graded_strong");
    expect(graded()).toBe(false);
    expect(graded("whole")).toBe(false);
    expect(graded("wide")).toBe(true);
  });
});

describe("formal tool contract and verifier parity", () => {
  it("documents cross-slice defeaters, mandatory safety gates, notCovered, and crossing-CI grading in FORMAL_TOOLS", async () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const handler = createFormalMcpHandler({ mode: "formal", getStore: () => store, today: "2026-12-25" });
    const tools = (await rpcCall(handler, "tools/list")).result!.tools as Array<{ name: string; description: string }>;
    const desc = (name: string) => tools.find((t) => t.name === name)!.description;

    expect(desc("get_graph_claims")).toMatch(/cross-slice/i);
    expect(desc("build_argument_graph")).toMatch(/check_trial_fit_and_safety/i);
    expect(desc("build_argument_graph")).toMatch(/safetyGates/);
    expect(desc("verify_argument_graph")).toMatch(/cross-slice/i);
    expect(desc("verify_argument_graph")).toMatch(/check_trial_fit_and_safety/i);
    expect(desc("verify_argument_graph")).toMatch(/notCovered/);
    expect(desc("verify_argument_graph")).toMatch(/CI crosses 1\.0/i);
  });

  it("passes when all cross-slice defeaters returned by get_graph_claims are carried, and faults when one is omitted", () => {
    const data = makeFixtureData();
    data.graph.slices.push([
      "cross-slice-check",
      {
        claims: [],
        defeaters: [
          {
            id: "def-cross-slice-residual",
            kind: "undercutting",
            status: "residual",
            target: { claim: "claim-crown-pfs" },
            statement: "Cross-slice applicability limit.",
          },
        ],
        decisions: [],
      },
    ]);
    const store = createEditionStoreFromData(data);
    const surfaced = store.getGraphClaims({ resultId: "crown-5y-pfs" }).openObjections;
    expect(surfaced.map((d) => d.id)).toContain("def-cross-slice-residual");

    // Sound: every surfaced defeater (same-slice + cross-slice) is listed and acknowledged
    const sound = makeBaseCleanGraph();
    sound.defeaters = surfaced.map((d) => ({
      id: d.id,
      corpusDefeaterId: d.id,
      kind: "undercutting" as const,
      targetKind: "claim" as const,
      targetId: "cl-crown-5y",
      status: "stands" as const,
      statement: d.statement,
    }));
    sound.options[0].declaredVerdict = "recommended_with_caveats";
    sound.options[0].acknowledgedDefeaterIds = surfaced.map((d) => d.id);
    expect(verifyArgumentGraph(store, sound).faults).toEqual([]);

    // Fault: omitting the cross-slice defeater is still caught
    const omitted = structuredClone(sound);
    omitted.defeaters = omitted.defeaters!.filter((d) => d.id !== "def-cross-slice-residual");
    omitted.options[0].acknowledgedDefeaterIds = omitted.options[0].acknowledgedDefeaterIds!.filter(
      (id) => id !== "def-cross-slice-residual",
    );
    expect(
      verifyArgumentGraph(store, omitted).faults.some(
        (f) => f.check === "graph_defeaters_carried" && f.code === "unlisted_corpus_defeater" && f.defeaterId === "def-cross-slice-residual",
      ),
    ).toBe(true);
  });

  it("clears mandatory first-dose safety gates when covered in safetyGates and faults when omitted on live options", () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const base: ArgumentGraphInput = {
      chartFacts: [{ id: "cf-1", text: "Stage III colorectal cancer", category: "staging" }],
      claims: [{ id: "c1", statement: "Fluoropyrimidine benefit.", source: { kind: "web_primary" }, strength: "strong" }],
      options: [{ id: "o1", label: "FOLFOX", drugs: ["fluorouracil", "oxaliplatin", "leucovorin"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "strong" }],
    };

    // Fault: live option recommending fluorouracil omits mandatory DPYD gate
    expect(
      verifyArgumentGraph(store, base).faults.some(
        (f) => f.check === "ordered_safety_gates" && f.code === "missing_triggered_safety_gate" && f.gateId === "dpyd-before-fluoropyrimidine",
      ),
    ).toBe(true);

    // Sound: covered by a passed DPYD gate in safetyGates
    const coveredPassed = structuredClone(base);
    coveredPassed.safetyGates = [
      { id: "g-dpyd", optionId: "o1", drug: "fluorouracil", gateKind: "before_first_dose_test", order: 1, status: "passed", action: "Check DPYD genotype before first dose" },
    ];
    expect(verifyArgumentGraph(store, coveredPassed).faults).toEqual([]);

    // Sound: covered by an open DPYD gate with option held pending pivot
    const coveredHeld = structuredClone(base);
    coveredHeld.options[0].declaredVerdict = "hold_pending_pivot";
    coveredHeld.safetyGates = [
      { id: "g-dpyd", optionId: "o1", drug: "fluorouracil", gateKind: "before_first_dose_test", order: 1, status: "open", action: "Test DPYD before starting fluorouracil" },
    ];
    expect(verifyArgumentGraph(store, coveredHeld).faults).toEqual([]);

    // Sound: not_recommended option does not trigger mandatory safety gates
    const rejected = structuredClone(base);
    rejected.options[0].declaredVerdict = "not_recommended";
    expect(verifyArgumentGraph(store, rejected).faults).toEqual([]);
  });
});

describe("VC2 root-cause fixes", () => {
  it("1. does not inject a hidden Check 3 undercutting defeater for exploratory subgroups while still capping 'strong' in Check 7", () => {
    const store = createEditionStoreFromData(makeFixtureData());

    // Sound: exploratory subgroup graded moderate with unqualified recommended verdict and no corpus defeaters
    const soundExploratory: ArgumentGraphInput = {
      chartFacts: [],
      claims: [
        {
          id: "c1",
          statement: "Subgroup PFS HR 0.21 (0.14 to 0.33).",
          source: { kind: "web_primary" },
          quote: "Subgroup PFS HR 0.21 (0.14 to 0.33).",
          value: "0.21",
          subgroupStatus: "exploratory",
          strength: "moderate",
        },
      ],
      options: [
        {
          id: "o1",
          label: "Targeted therapy",
          drugs: ["study drug"],
          supportingClaimIds: ["c1"],
          declaredVerdict: "recommended",
          conclusionStrength: "weak",
        },
      ],
    };
    expect(verifyArgumentGraph(store, soundExploratory).faults).toEqual([]);

    // Fault: exploratory subgroup graded strong still triggers Check 7 (capped to weak)
    const strongExploratory = structuredClone(soundExploratory);
    strongExploratory.claims[0].strength = "strong";
    strongExploratory.options[0].conclusionStrength = "strong";
    const res = verifyArgumentGraph(store, strongExploratory);
    expect(res.checks.graph_defeaters_carried.passed).toBe(true);
    expect(res.faults.some((f) => f.check === "weakest_premise_strength" && f.code === "conclusion_exceeds_weakest_premise")).toBe(true);
  });

  it("2. accepts a single concrete flipping pivot branch while rejecting empty/placeholder branches and blocking-pivot recommendations", () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const base: ArgumentGraphInput = {
      chartFacts: [{ id: "f1", text: "Autoimmune activity pending", category: "unknown" }],
      claims: [{ id: "c1", statement: "OS HR 0.48 (0.33 to 0.68).", source: { kind: "web_primary" }, quote: "OS HR 0.48 (0.33 to 0.68).", value: "0.48", strength: "moderate" }],
      pivots: [
        {
          id: "p1",
          unknownFact: "Active autoimmune disease",
          chartFactId: "f1",
          changesPreferredOption: true,
          blocksImmediateStart: true,
          affectedOptionIds: ["o1", "o2"],
          ifPositive: "Drop option o1 and switch to option o2.",
        },
      ],
      options: [
        { id: "o1", label: "Immunotherapy", drugs: ["study drug"], supportingClaimIds: ["c1"], declaredVerdict: "hold_pending_pivot", conclusionStrength: "moderate" },
        { id: "o2", label: "Chemotherapy", drugs: [], supportingClaimIds: [], declaredVerdict: "equipoise", conclusionStrength: "insufficient" },
      ],
    };
    // Sound: only the flipping branch is named and the blocked option is held
    expect(verifyArgumentGraph(store, base).faults).toEqual([]);

    // Fault: neither branch named
    const noBranches = structuredClone(base);
    delete noBranches.pivots![0].ifPositive;
    expect(verifyArgumentGraph(store, noBranches).faults.some((f) => f.check === "pivot_unknowns" && f.code === "incomplete_pivot_branches")).toBe(true);

    // Fault: blocking pivot ignored by recommended verdict
    const ignoredBlock = structuredClone(base);
    ignoredBlock.options[0].declaredVerdict = "recommended";
    expect(verifyArgumentGraph(store, ignoredBlock).faults.some((f) => f.check === "pivot_unknowns" && f.code === "blocking_pivot_ignored_in_verdict")).toBe(true);
  });

  it("3. scopes implicit safety-gate order blocking to the same drug and preserves premise strength on held options with a failed gate", () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const heldCrossDrug: ArgumentGraphInput = {
      chartFacts: [{ id: "op", text: "Major surgery booked in 10 days", category: "booked_date" }],
      claims: [{ id: "c1", statement: "PFS HR 0.67 (0.54 to 0.82).", source: { kind: "web_primary" }, quote: "PFS HR 0.67 (0.54 to 0.82).", value: "0.67", strength: "moderate" }],
      defeaters: [
        { id: "d1", kind: "undercutting", targetKind: "claim", targetId: "c1", status: "stands", statement: "Pooled chemotherapy backbones." },
      ],
      safetyGates: [
        { id: "g-surg", optionId: "o1", drug: "drug-a", gateKind: "before_first_dose_test", order: 1, status: "failed", action: "Hold drug-a around major surgery" },
        { id: "g-other", optionId: "o1", drug: "drug-b", gateKind: "before_first_dose_test", order: 8, status: "addressed_in_plan", action: "Check baseline labs for drug-b" },
        { id: "g-start", optionId: "o1", drug: "drug-a", gateKind: "contraindication", order: 30, dependsOn: ["g-surg"], status: "blocked", action: "Start drug-a after wound healing" },
      ],
      options: [
        {
          id: "o1",
          label: "Combo regimen",
          drugs: ["drug-a", "drug-b"],
          supportingClaimIds: ["c1"],
          acknowledgedDefeaterIds: ["d1"],
          declaredVerdict: "hold_pending_pivot",
          conclusionStrength: "weak",
        },
      ],
    };
    // Sound: drug-a surgery failure does not falsely block independent drug-b baseline gate, and held option keeps its weak premise strength
    expect(verifyArgumentGraph(store, heldCrossDrug).faults).toEqual([]);

    // Fault: same-drug downstream gate passed after failed prerequisite is still caught
    const sameDrugViolation = structuredClone(heldCrossDrug);
    sameDrugViolation.safetyGates![1].drug = "drug-a";
    sameDrugViolation.safetyGates![1].status = "passed";
    expect(verifyArgumentGraph(store, sameDrugViolation).faults.some((f) => f.check === "ordered_safety_gates" && f.code === "gate_order_violation")).toBe(true);

    // Fault: cross-drug explicit dependsOn is still enforced
    const crossDrugDep = structuredClone(heldCrossDrug);
    crossDrugDep.safetyGates![1].dependsOn = ["g-surg"];
    expect(verifyArgumentGraph(store, crossDrugDep).faults.some((f) => f.check === "ordered_safety_gates" && f.code === "gate_order_violation")).toBe(true);
  });

  it("4. binds relative-effect ratios to the cited record's structured estimate and catches biomarker/status antonyms", () => {
    const data = makeFixtureData();
    data.paperResults["40454639"] = [
      {
        id: "rec-distant",
        kind: "relative-effect",
        measure: "hazard-ratio",
        endpoint: "Distant recurrence",
        population: "High-risk cutaneous SCC",
        estimate: 0.35,
        confidenceInterval: { levelPercent: 95, lower: 0.17, upper: 0.72 },
        source: {
          text: "Lower risks of locoregional recurrence (hazard ratio, 0.20; 95% CI, 0.09 to 0.40) and distant recurrence (hazard ratio, 0.35; 95% CI, 0.17 to 0.72).",
        },
      },
    ];
    data.paperResults["28296618"] = [
      {
        id: "rec-mgmt-meth",
        kind: "relative-effect",
        measure: "hazard-ratio",
        endpoint: "Overall survival",
        population: "CE.6, methylated MGMT promoter.",
        subgroup: { definition: "Methylated MGMT promoter" },
        estimate: 0.53,
        confidenceInterval: { levelPercent: 95, lower: 0.38, upper: 0.73 },
        source: { text: "Among 165 patients with methylated MGMT status, OS HR 0.53 (95% CI, 0.38 to 0.73)." },
      },
    ];
    const store = createEditionStoreFromData(data);

    // Fault: locoregional HR 0.20 presented as distant recurrence (record estimate is 0.35)
    const wrongEndpointNum: ArgumentGraphInput = {
      chartFacts: [],
      claims: [
        {
          id: "c1",
          statement: "Distant recurrence hazard ratio 0.20 (0.09 to 0.40).",
          source: { kind: "onco", pmid: "40454639", resultId: "rec-distant" },
          quote: "Lower risks of locoregional recurrence (hazard ratio, 0.20; 95% CI, 0.09 to 0.40) and distant recurrence (hazard ratio, 0.35; 95% CI, 0.17 to 0.72).",
          endpoint: "Distant recurrence",
          value: "0.20",
          strength: "moderate",
        },
      ],
      options: [{ id: "o1", label: "Opt", drugs: ["study drug"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "moderate" }],
    };
    expect(verifyArgumentGraph(store, wrongEndpointNum).faults.some((f) => f.check === "number_quote_match" && f.code === "number_not_in_corpus_record")).toBe(true);

    // Sound: matching distant recurrence HR 0.35 passes
    const rightEndpointNum = structuredClone(wrongEndpointNum);
    rightEndpointNum.claims[0].value = "0.35";
    rightEndpointNum.claims[0].statement = "Distant recurrence hazard ratio 0.35 (0.17 to 0.72).";
    expect(verifyArgumentGraph(store, rightEndpointNum).faults).toEqual([]);

    // Fault: methylated MGMT result presented for unmethylated MGMT patients
    const wrongMeth: ArgumentGraphInput = {
      chartFacts: [],
      claims: [
        {
          id: "c1",
          statement: "Overall survival hazard ratio 0.53 (0.38 to 0.73).",
          source: { kind: "onco", pmid: "28296618", resultId: "rec-mgmt-meth" },
          quote: "Among 165 patients with methylated MGMT status, OS HR 0.53 (95% CI, 0.38 to 0.73).",
          endpoint: "Overall survival",
          population: "CE.6, unmethylated MGMT promoter",
          value: "0.53",
          strength: "moderate",
        },
      ],
      options: [{ id: "o1", label: "Opt", drugs: ["study drug"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "moderate" }],
    };
    expect(verifyArgumentGraph(store, wrongMeth).faults.some((f) => f.check === "number_quote_match" && f.code === "population_mismatch")).toBe(true);

    // Sound: matching methylated MGMT population passes
    const rightMeth = structuredClone(wrongMeth);
    rightMeth.claims[0].population = "CE.6, methylated MGMT promoter";
    expect(verifyArgumentGraph(store, rightMeth).faults).toEqual([]);
  });

  it("5. caps crossing-CI relative-effect claims graded 'strong' even with neutral phrasing, while allowing non-inferiority trials", () => {
    const data = makeFixtureData();
    data.paperResults["35877084"] = [
      {
        id: "rec-os-cross",
        kind: "relative-effect",
        measure: "hazard-ratio",
        endpoint: "Overall survival",
        estimate: 0.88,
        confidenceInterval: { levelPercent: 95, lower: 0.64, upper: 1.21 },
        source: { text: "No good evidence of overall survival benefit (HR = 0.88, 95% CI = 0.64 to 1.21; P = .44)." },
      },
    ];
    data.entities.push({
      id: "paper-ni-trial",
      kind: "paper",
      name: "Non-inferiority duration trial",
      pmid: "33271092",
      summary: "Noninferiority comparison of 3 versus 6 months of adjuvant therapy.",
    });
    data.paperResults["33271092"] = [
      {
        id: "rec-ni-dfs",
        kind: "relative-effect",
        measure: "hazard-ratio",
        endpoint: "Disease-free survival",
        estimate: 0.87,
        confidenceInterval: { levelPercent: 95, lower: 0.74, upper: 1.02 },
        source: { text: "3 Months vs 6 Months: 0.87 (0.74-1.02)." },
      },
    ];
    const store = createEditionStoreFromData(data);

    // Fault: neutral phrasing without 'improved'/'superior' still rejected when CI crosses 1.0 and strength is 'strong'
    const neutralCross: ArgumentGraphInput = {
      chartFacts: [],
      claims: [
        {
          id: "c1",
          statement: "Standard care plus docetaxel versus standard care: overall survival hazard ratio 0.88 (0.64 to 1.21).",
          source: { kind: "onco", pmid: "35877084", resultId: "rec-os-cross" },
          quote: "No good evidence of overall survival benefit (HR = 0.88, 95% CI = 0.64 to 1.21; P = .44).",
          endpoint: "Overall survival",
          value: "0.88",
          strength: "strong",
        },
      ],
      options: [{ id: "o1", label: "Opt", drugs: ["study drug"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "strong" }],
    };
    expect(verifyArgumentGraph(store, neutralCross).faults.some((f) => f.check === "weakest_premise_strength" && f.code === "inconclusive_ci_graded_strong")).toBe(true);

    // Sound: non-inferiority trial with CI 0.74-1.02 graded strong passes
    const niTrial: ArgumentGraphInput = {
      chartFacts: [],
      claims: [
        {
          id: "c1",
          statement: "Three months versus six months: DFS HR 0.87 (0.74 to 1.02).",
          source: { kind: "onco", pmid: "33271092", resultId: "rec-ni-dfs" },
          quote: "3 Months vs 6 Months: 0.87 (0.74-1.02).",
          endpoint: "Disease-free survival",
          value: "0.87",
          strength: "strong",
        },
      ],
      options: [{ id: "o1", label: "Opt", drugs: ["study drug"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "strong" }],
    };
    expect(verifyArgumentGraph(store, niTrial).faults).toEqual([]);
  });

  /** One claim that cites one ratio record. Returns the fault codes. */
  const ratioClaim = (claim: Partial<ArgumentGraphInput["claims"][number]>, population = "HR-positive breast cancer") => {
    const data = makeFixtureData();
    const text = "HR 0.70 (0.60 to 0.80), P=0.004; median PFS 24.9 vs 18.1 months; distant recurrence HR 0.35.";
    data.paperResults["99000088"] = [
      { id: "ratio-row", kind: "relative-effect", measure: "hazard-ratio", endpoint: "PFS", population, estimate: 0.7, confidenceInterval: { lower: 0.6, upper: 0.8 }, source: { text } },
    ];
    return verifyArgumentGraph(createEditionStoreFromData(data), {
      chartFacts: [],
      claims: [{ id: "c1", statement: "PFS HR 0.70.", source: { kind: "onco", pmid: "99000088", resultId: "ratio-row" }, quote: text, value: "0.70", strength: "moderate", ...claim }],
      options: [{ id: "o1", label: "Opt", drugs: ["study drug"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "moderate" }],
    }).faults.map((f) => f.code);
  };

  it("6. reads a marker's status without pinning it on the next word, and keeps each status on its own axis", () => {
    const pop = (claimed: string, recorded: string) => ratioClaim({ population: claimed }, recorded).includes("population_mismatch");
    expect(pop("HR-positive, HER2-negative breast cancer", "HR-positive breast cancer")).toBe(false);
    expect(pop("EGFR-mutated NSCLC", "KRAS wild-type NSCLC")).toBe(false);
    expect(pop("MET-amplified NSCLC", "HER2 non-amplified NSCLC")).toBe(false);
    expect(pop("hormone-sensitive breast cancer", "endocrine-resistant breast cancer")).toBe(false);

    expect(pop("HER2-positive breast cancer", "HER2-negative breast cancer")).toBe(true);
    expect(pop("wild-type KRAS colorectal cancer", "KRAS-mutated colorectal cancer")).toBe(true);
    expect(pop("HRD-negative ovarian cancer", "HRD ovarian cancer")).toBe(true);
    expect(pop("non-methylated glioblastoma", "methylated MGMT glioblastoma")).toBe(true);
    expect(pop("castration-sensitive prostate cancer", "castration-resistant prostate cancer")).toBe(true);
  });

  it("7. binds only ratios to a ratio record, not the medians and p-values its quote also prints", () => {
    expect(ratioClaim({ value: "24.9", statement: "Median PFS 24.9 versus 18.1 months (HR 0.70)." })).toEqual([]);
    expect(ratioClaim({ value: "24.9 months", statement: "Median PFS was 24.9 months." })).toEqual([]);
    expect(ratioClaim({ value: "0.004", statement: "PFS HR 0.70, P=0.004." })).toEqual([]);
    expect(ratioClaim({ value: "0.70 (0.60 to 0.80)" })).toEqual([]);

    expect(ratioClaim({ value: "0.35", statement: "PFS HR 0.35." })).toEqual(["number_not_in_corpus_record"]);
    expect(ratioClaim({ value: "0.35 (0.60 to 0.80)", statement: "PFS HR 0.35 (0.60 to 0.80)." })).toEqual(["number_not_in_corpus_record"]);
  });

  it("8. orders gates by drug whatever name or combination the writer used", () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const violated = (first: string, second: string) =>
      verifyArgumentGraph(store, {
        chartFacts: [],
        claims: [],
        safetyGates: [
          { id: "g1", optionId: "o1", drug: first, gateKind: "before_first_dose_test", order: 1, status: "failed", action: "First step" },
          { id: "g2", optionId: "o1", drug: second, gateKind: "before_first_dose_test", order: 2, status: "passed", action: "Second step" },
        ],
        options: [{ id: "o1", label: "Opt", drugs: [], supportingClaimIds: [], declaredVerdict: "not_recommended" }],
      }).faults.some((f) => f.code === "gate_order_violation");
    expect(violated("Keytruda", "pembrolizumab")).toBe(true);
    expect(violated("dabrafenib + trametinib", "trametinib")).toBe(true);
    expect(violated("pembrolizumab", "carboplatin")).toBe(false);
  });

  it("9. finds a non-inferiority design from the result alone, and is not fooled by the word 'equivalent' in a summary", () => {
    const graded = (summary: string) => {
      const data = makeFixtureData();
      data.entities.push({ id: "paper-x", kind: "paper", name: "X", pmid: "99000089", summary });
      data.paperResults["99000089"] = [
        { id: "x-os", kind: "relative-effect", measure: "hazard-ratio", endpoint: "Overall survival", estimate: 0.88, confidenceInterval: { lower: 0.64, upper: 1.21 }, source: { text: "HR 0.88 (0.64 to 1.21)." } },
      ];
      return verifyArgumentGraph(createEditionStoreFromData(data), {
        chartFacts: [],
        claims: [{ id: "c1", statement: "Overall survival HR 0.88.", source: { kind: "onco", resultId: "x-os" }, quote: "HR 0.88 (0.64 to 1.21).", value: "0.88", strength: "strong" }],
        options: [{ id: "o1", label: "Opt", drugs: ["study drug"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "strong" }],
      }).faults.some((f) => f.code === "inconclusive_ci_graded_strong");
    };
    expect(graded("A noninferiority trial.")).toBe(false);
    expect(graded("Superiority trial; both arms had equivalent doses.")).toBe(true);
  });
});

describe("VC3 root-cause fixes", () => {
  it("1. catches long-form MMR deficiency vs proficiency opposites (and allows mixed populations)", () => {
    const check = (claimedPop: string, recordedSubgroup: string) => {
      const data = makeFixtureData();
      data.paperResults["99000091"] = [
        {
          id: "mmr-row",
          kind: "relative-effect",
          measure: "hazard-ratio",
          endpoint: "Progression-free survival",
          population: "Advanced endometrial cancer",
          subgroup: { definition: recordedSubgroup },
          estimate: 0.56,
          confidenceInterval: { lower: 0.44, upper: 0.71 },
          source: { text: "PFS HR 0.56 (0.44 to 0.71)." },
        },
      ];
      return verifyArgumentGraph(createEditionStoreFromData(data), {
        chartFacts: [],
        claims: [
          {
            id: "c1",
            statement: "PFS HR 0.56.",
            source: { kind: "onco", pmid: "99000091", resultId: "mmr-row" },
            quote: "PFS HR 0.56 (0.44 to 0.71).",
            value: "0.56",
            endpoint: "Progression-free survival",
            population: claimedPop,
            subgroupStatus: "prespecified",
            strength: "strong",
          },
        ],
        options: [{ id: "o1", label: "Opt", drugs: ["study drug"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "strong" }],
      }).faults.some((f) => f.check === "number_quote_match" && f.code === "population_mismatch");
    };

    // Contradictions across long-form and short-form MMR / MSI phrasings
    expect(check("Advanced endometrial cancer, mismatch repair deficient", "pMMR")).toBe(true);
    expect(check("Advanced endometrial cancer, mismatch-repair deficient", "mismatch repair proficient")).toBe(true);
    expect(check("Advanced endometrial cancer, mismatch repair–deficient", "proficient mismatch repair")).toBe(true);
    expect(check("MMR-deficient endometrial cancer", "mismatch repair-proficient")).toBe(true);
    expect(check("Microsatellite instability-high solid tumors", "microsatellite stable")).toBe(true);
    expect(check("Proficient mismatch repair endometrial cancer", "dMMR")).toBe(true);

    // Matching phrasings pass cleanly
    expect(check("Advanced endometrial cancer, mismatch repair deficient", "dMMR")).toBe(false);
    expect(check("Advanced endometrial cancer, mismatch repair proficient", "pMMR")).toBe(false);
    expect(check("Patients with dMMR or pMMR endometrial cancer", "pMMR")).toBe(false);
  });

  it("2. accepts standard English null-claim phrasings on crossing-CI results without weakening superiority checks", () => {
    const check = (statement: string) => {
      const data = makeFixtureData();
      data.paperResults["99000092"] = [
        {
          id: "null-dfs-row",
          kind: "relative-effect",
          measure: "hazard-ratio",
          endpoint: "Disease-free survival",
          analysis: "co-primary",
          estimate: 0.94,
          confidenceInterval: { levelPercent: 95, lower: 0.78, upper: 1.13 },
          source: { text: "DFS HR 0.94 (95% CI, 0.78 to 1.13; P = 0.51)." },
        },
      ];
      return verifyArgumentGraph(createEditionStoreFromData(data), {
        chartFacts: [],
        claims: [
          {
            id: "c1",
            statement,
            source: { kind: "onco", pmid: "99000092", resultId: "null-dfs-row" },
            quote: "DFS HR 0.94 (95% CI, 0.78 to 1.13; P = 0.51).",
            value: "0.94",
            endpoint: "Disease-free survival",
            strength: "strong",
          },
        ],
        options: [{ id: "o1", label: "Opt", drugs: ["study drug"], supportingClaimIds: ["c1"], declaredVerdict: "recommended", conclusionStrength: "strong" }],
      }).faults.some((f) => f.check === "weakest_premise_strength" && f.code === "inconclusive_ci_graded_strong");
    };

    // Sound null phrasings
    expect(check("Disease-free survival was not significantly different from observation (HR 0.94).")).toBe(false);
    expect(check("DFS was not statistically significantly different between arms (HR 0.94).")).toBe(false);
    expect(check("Adjuvant therapy did not significantly improve disease-free survival (HR 0.94).")).toBe(false);
    expect(check("Disease-free survival did not differ significantly from observation (HR 0.94).")).toBe(false);
    expect(check("Adjuvant therapy failed to improve disease-free survival (HR 0.94).")).toBe(false);
    expect(check("No significant difference in disease-free survival (HR 0.94).")).toBe(false);

    // Unsupported superiority or unqualified claims are still rejected
    expect(check("Adjuvant therapy significantly improved disease-free survival (HR 0.94).")).toBe(true);
    expect(check("Disease-free survival hazard ratio was 0.94 versus observation.")).toBe(true);
  });

  it("3. aligns get_graph_claims openObjections with verify_argument_graph for multi-result corpus claims", () => {
    const data = makeFixtureData();
    data.paperResults["99000093"] = [
      {
        id: "trial-res-primary",
        kind: "relative-effect",
        measure: "hazard-ratio",
        endpoint: "Disease-free survival",
        estimate: 1.01,
        confidenceInterval: { lower: 0.91, upper: 1.12 },
        source: { text: "Non-inferiority DFS HR 1.01 (0.91 to 1.12)." },
      },
      {
        id: "trial-res-secondary",
        kind: "absolute-rate",
        endpoint: "Disease-free survival",
        estimate: 76.7,
        source: { text: "3-year DFS 76.7%." },
      },
    ];
    data.graph.slices.push([
      "multi-result-slice",
      {
        claims: [
          {
            id: "claim-multi-result",
            statement: "Shorter adjuvant duration was non-inferior across the whole trial.",
            evidence: [{ result: "trial-res-primary" }, { result: "trial-res-secondary" }],
          },
        ],
        defeaters: [
          {
            id: "def-on-primary-result",
            kind: "undercutting",
            status: "residual",
            target: { result: "trial-res-primary" },
            statement: "Primary result applicability limit.",
          },
          {
            id: "def-on-secondary-result",
            kind: "undercutting",
            status: "open",
            target: { result: "trial-res-secondary" },
            statement: "Whole-trial card does not separate stage II from stage III.",
          },
        ],
        decisions: [],
      },
    ]);
    const store = createEditionStoreFromData(data);

    const surfaced = store.getGraphClaims({ claimId: "claim-multi-result" }).openObjections;
    expect(surfaced.map((d) => d.id).sort()).toEqual(["def-on-primary-result", "def-on-secondary-result"]);

    // Fault: citing corpusClaimId with only trial-res-primary and omitting the objection on trial-res-secondary
    const missingSecond: ArgumentGraphInput = {
      chartFacts: [],
      claims: [
        {
          id: "c1",
          corpusClaimId: "claim-multi-result",
          statement: "Non-inferiority DFS HR 1.01.",
          source: { kind: "onco", pmid: "99000093", resultId: "trial-res-primary" },
          quote: "Non-inferiority DFS HR 1.01 (0.91 to 1.12).",
          value: "1.01",
          endpoint: "Disease-free survival",
          strength: "strong",
        },
      ],
      defeaters: [
        {
          id: "def-on-primary-result",
          corpusDefeaterId: "def-on-primary-result",
          kind: "undercutting",
          targetKind: "claim",
          targetId: "c1",
          status: "stands",
          statement: "Primary result applicability limit.",
        },
      ],
      options: [
        {
          id: "o1",
          label: "Shorter duration",
          drugs: ["study drug"],
          supportingClaimIds: ["c1"],
          acknowledgedDefeaterIds: ["def-on-primary-result"],
          declaredVerdict: "recommended_with_caveats",
          conclusionStrength: "moderate",
        },
      ],
    };
    expect(
      verifyArgumentGraph(store, missingSecond).faults.some(
        (f) => f.check === "graph_defeaters_carried" && f.code === "unlisted_corpus_defeater" && f.defeaterId === "def-on-secondary-result",
      ),
    ).toBe(true);

    // Sound: listing every open objection returned by get_graph_claims({ claimId }) clears the check
    const complete = structuredClone(missingSecond);
    complete.defeaters!.push({
      id: "def-on-secondary-result",
      corpusDefeaterId: "def-on-secondary-result",
      kind: "undercutting",
      targetKind: "claim",
      targetId: "c1",
      status: "stands",
      statement: "Whole-trial card does not separate stage II from stage III.",
    });
    complete.options[0].acknowledgedDefeaterIds!.push("def-on-secondary-result");
    expect(verifyArgumentGraph(store, complete).faults).toEqual([]);
  });

  it("4. documents top-level openObjections and subgroupStatus population binding in tool contracts", async () => {
    const store = createEditionStoreFromData(makeFixtureData());
    const handler = createFormalMcpHandler({ mode: "formal", getStore: () => store, today: "2026-12-25" });
    const tools = (await rpcCall(handler, "tools/list")).result!.tools as Array<{
      name: string;
      description: string;
      inputSchema: Record<string, unknown>;
    }>;
    const tool = (name: string) => tools.find((t) => t.name === name)!;

    expect(tool("get_graph_claims").description).toMatch(/top-level openObjections/i);
    expect(tool("build_argument_graph").description).toMatch(/top-level openObjections/i);
    expect(tool("build_argument_graph").description).toMatch(/subgroupStatus.*overall.*population_mismatch/i);
    expect(tool("verify_argument_graph").description).toMatch(/top-level openObjections/i);
    expect(tool("verify_argument_graph").description).toMatch(/subgroupStatus.*overall/i);

    const schemaText = JSON.stringify(tool("build_argument_graph").inputSchema);
    expect(schemaText).toMatch(/population_mismatch/);
    expect(schemaText).toMatch(/top-level openObjections/);
  });
});
