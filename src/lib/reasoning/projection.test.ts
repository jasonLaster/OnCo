import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { argumentData, argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_STATUSES } from "@/data/reasoning/regulatory";
import { ArgumentGraph, CLAIM_KINDS as ENGINE_CLAIM_KINDS, type Defeater } from "./argument";
import { buildReasoningApi } from "./api-export";
import { cancerReasoningView, drugReasoningView, modeledEntities, trialReasoningView, type ClaimView } from "./entity-views";
import { latestCut, modelCitations, modelOpenQuestions, projectClaim, projectModelOverview, supersededCutsOf } from "./projection";
import { GRADE_TIERS } from "./reasoner";
import {
  CLAIM_KIND_LABEL, CLAIM_KINDS, DEFEATER_KIND_LABEL, DOMAIN_LABEL, DOMAIN_PLAIN, ELIGIBILITY_LABEL, ELIGIBILITY_STATUSES, GRADE_DOMAINS,
  OPTION_VERDICTS, REASONING_TIERS, REGULATORY_STATUS_LABEL, TIER_LABEL, VERDICT_LABEL, compareTierRank, dimensionLabel, partialDateLabel, plural,
} from "./reasoning-labels";
import { DIMENSIONS } from "./situation";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);

/**
 * The projection kernel is the one place a claim's grade, ledger, doubts, trials and superseded cuts are read for a
 * reader. These checks hold it to the engine, and hold every surface that prints a claim (claims.json, the decision
 * files, the record pages) to the kernel, so the surfaces cannot drift apart again.
 */
describe("claim projection kernel", () => {
  const g = argumentGraph();
  const claims = [...g.claims.values()];

  it("prints the engine's grade: tier, start, cohorts, the whole ledger, and the steps that lowered it", () => {
    for (const c of claims) {
      const p = projectClaim(g, c.id);
      const grade = g.gradeClaim(c.id);
      expect(p.tier).toBe(grade.tier);
      expect(p.start).toBe(grade.start);
      expect(p.independentCohorts).toBe(grade.independentCohorts);
      expect(p.ledger.map(e => [e.domain, e.steps, e.reason, e.status])).toEqual(grade.ledger.map(e => [e.domain, e.steps, e.reason, e.status]));
      expect(p.downgrades).toEqual(p.ledger.filter(e => e.steps > 0));
      for (const e of p.ledger) expect(Object.keys(e).every(k => ["domain", "steps", "reason", "status"].includes(k))).toBe(true);
      expect(p.statement).toBe(c.statement);
      expect(p.cancer).toBe(c.situation.cancer);
    }
  }, SLOW_MS);

  it("names its two readings of open defeaters apart: on the claim, and on the claim or anything it rests on", () => {
    for (const c of claims) {
      const p = projectClaim(g, c.id);
      const direct = p.openDefeaters.map(d => d.id);
      for (const d of p.openDefeaters) expect(g.defeaters.find(x => x.id === d.id)?.status).toBe("open");
      for (const id of direct) expect(p.openDefeatersWithPremises).toContain(id);
      const fromPremises = g.premisesOf(c.id).flatMap(x => g.defeatersOn(x).filter(d => d.status === "open").map(d => d.id));
      for (const id of fromPremises) expect(p.openDefeatersWithPremises).toContain(id);
      expect(new Set(p.openDefeatersWithPremises).size).toBe(p.openDefeatersWithPremises.length);
      const s = g.standing(c.id);
      expect(p.openDoubts).toBe(s.own.open + s.inherited.open);
      expect(p.acceptedDoubts).toBe(s.own.residual + s.inherited.residual);
    }
  });

  it("lists cited papers, trials and ongoing registry ids from the claim's own evidence and searches", () => {
    for (const c of claims) {
      const p = projectClaim(g, c.id);
      const pmids = new Set(c.evidence.flatMap(l => (l.result && g.results.get(l.result) ? [g.results.get(l.result)!.pmid] : [])));
      expect(new Set(p.citedPmids)).toEqual(pmids);
      expect(p.trials).toEqual([...p.trials].sort());
      for (const t of p.ongoingTrials) expect(t).toMatch(/^NCT\d{8}$/);
      expect(p.premises).toEqual(c.premises);
    }
  });

  it("reads a superseded cut only where the claim cites an earlier cut and not its latest", () => {
    for (const c of claims) {
      const p = projectClaim(g, c.id);
      const cited = new Set(c.evidence.flatMap(l => (l.result ? [l.result] : [])));
      for (const s of p.supersededByCuts) {
        expect(cited.has(s.earlier)).toBe(true);
        expect(cited.has(s.latest)).toBe(false);
        expect(g.supersededBy(s.latest)).toBeUndefined();
        expect(latestCut(g, s.earlier)).toBe(s.latest);
      }
      if (p.supersededOnly) expect(p.supersededByCuts.length).toBeGreaterThan(0);
      expect(supersededCutsOf(g, c)).toEqual({ supersededByCuts: p.supersededByCuts, supersededOnly: p.supersededOnly });
    }
  });

  it("projects a claim once per graph, and again for an edited graph or one whose defeaters grew", () => {
    const id = claims.find(c => c.kind === "effect")!.id;
    expect(projectClaim(g, id)).toBe(projectClaim(g, id));
    const copy = new ArgumentGraph({ ...argumentData, defeaters: [...argumentData.defeaters] } as never, g.results, { cancerParents: g.cancerParents });
    const before = projectClaim(copy, id);
    expect(before).not.toBe(projectClaim(g, id));
    expect(before.tier).toBe(projectClaim(g, id).tier);
    const added = { id: "projection-test-open-defeater", target: { claim: id }, kind: "rebutting", statement: "A test objection.", basis: { claim: id }, status: "open" } as unknown as Defeater;
    copy.defeaters.push(added);
    const after = projectClaim(copy, id);
    expect(after).not.toBe(before);
    expect(after.openDefeaters.map(d => d.id)).toContain(added.id);
    expect(after.openDefeatersWithPremises).toContain(added.id);
    expect(projectClaim(g, id).openDefeaters.map(d => d.id)).not.toContain(added.id);
    expect(() => projectClaim(g, "no-such-claim")).toThrow(/No claim/);
  });

  it("projects each decision model as the engine compares it, at the model's own situation", () => {
    for (const m of decisionModels) {
      const o = projectModelOverview(g, m);
      const cmp = g.compareOptions(m, m.situation);
      expect(o.ranking).toEqual(cmp.ranking);
      expect(o.pairs).toEqual(cmp.pairs);
      expect(o.options.map(x => [x.id, x.eligibility, x.verdict, x.strongestFor, x.strongestAgainst])).toEqual(cmp.options.map(x => [x.id, x.eligibility, x.verdict, x.strongestFor, x.strongestAgainst]));
      const args = o.options.flatMap(x => [...x.argumentsFor, ...x.argumentsAgainst]);
      expect(Object.values(o.tiers).reduce((n, k) => n + k, 0)).toBe(args.length);
      for (const a of args) expect(a.downgrades).toEqual(g.claims.has(a.claim) ? projectClaim(g, a.claim).downgrades : []);
      for (const x of o.options) expect(x.appliesTo.length).toBe(x.branches.length);
      expect(o.citedClaims).toEqual(modelCitations(m).claims);
      expect(projectModelOverview(g, m)).toBe(o);
    }
  }, SLOW_MS);

  it("runs a model's open questions once per graph, shared by the API and the cancer pages", () => {
    const m = decisionModels[0];
    const q = modelOpenQuestions(g, m);
    expect(modelOpenQuestions(g, m)).toBe(q);
    expect(q.map(t => t.id)).toEqual(g.whatIfResolved(m, m.situation).map(t => t.id));
  }, SLOW_MS);

  it("refreshes whatIfResolved standings and defeater index when a defeater is added", () => {
    const m = decisionModels[0];
    const claimId = m.options.flatMap(o => o.argumentsFor.map(a => a.claim)).find(id => g.claims.has(id))!;
    const copy = new ArgumentGraph(
      { ...argumentData, defeaters: [...argumentData.defeaters] },
      g.results,
      { cancerParents: g.cancerParents },
    );
    const before = copy.whatIfResolved(m, m.situation);
    const added: Defeater = {
      id: "test-added-defeater-for-cache-invalidation",
      kind: "undercutting",
      target: { claim: claimId },
      basis: { quote: { label: "Test source", url: "https://example.org", text: "Synthetic defeater", checkedOn: "2026-12-23" } },
      statement: "Synthetic defeater to verify cache invalidation",
      status: "open",
    };
    copy.defeaters.push(added);
    const after = copy.whatIfResolved(m, m.situation);
    expect(before.some(t => t.id === added.id)).toBe(false);
    expect(after.some(t => t.id === added.id)).toBe(true);
    expect(modelOpenQuestions(copy, m).some(t => t.id === added.id)).toBe(true);
  }, SLOW_MS);
});

describe("every surface prints the kernel's projection", () => {
  const g = argumentGraph();
  const api = buildReasoningApi(g, { eval: { version: "test", compositePct: 0, assertionPct: 0, checks: 0, passed: 0, axes: [] }, openQuestions: false, audits: false });

  it("claims.json rows carry the projection's tier, downgrades, open defeaters (with premises) and superseded cuts", () => {
    for (const row of api.fullClaims.claims) {
      const p = projectClaim(g, row.id);
      expect(row.tier).toBe(p.tier);
      expect(row.downgrades).toEqual(p.downgrades);
      expect(row.openDefeaters).toEqual(p.openDefeatersWithPremises);
      expect(row.citedPmids).toEqual(p.citedPmids);
      expect(row.ongoingTrials).toEqual(p.ongoingTrials);
      expect(row.supersededOnly ?? false).toBe(p.supersededOnly);
      expect(row.supersededByCuts ?? []).toEqual(p.supersededByCuts);
      // Sparse: an empty list is never written.
      if ("supersededByCuts" in row) expect(row.supersededByCuts!.length).toBeGreaterThan(0);
    }
  }, SLOW_MS);

  it("decision files carry the overview's options and arguments", () => {
    for (const d of api.decisions) {
      const o = projectModelOverview(g, decisionModels.find(m => m.id === d.id)!);
      expect(d.options.map(x => x.id)).toEqual(o.options.map(x => x.id));
      for (const x of d.options) {
        const y = o.options.find(z => z.id === x.id)!;
        expect(x.argumentsFor).toEqual(y.argumentsFor);
        expect(x.argumentsAgainst).toEqual(y.argumentsAgainst);
        expect(x.branches).toEqual(y.branches);
        expect("drugs" in x).toBe(false);
      }
      expect(d.tiers).toEqual(o.tiers);
    }
  }, SLOW_MS);

  it("record pages print the same claim the API does", () => {
    const { trials, drugs, cancers } = modeledEntities();
    const views: ClaimView[] = [
      ...trials.flatMap(t => trialReasoningView(t)!.claims),
      ...drugs.flatMap(d => drugReasoningView(d)!.byCancer.flatMap(c => [...c.efficacy, ...c.overallSurvival, ...c.safety, ...c.absence])),
      ...cancers.flatMap(c => cancerReasoningView(c)!.weakestClaims),
    ];
    expect(views.length).toBeGreaterThan(0);
    const rows = new Map(api.fullClaims.claims.map(r => [r.id, r]));
    for (const v of views) {
      const p = projectClaim(g, v.id);
      expect(v).toEqual({
        id: p.id, kind: p.kind, statement: p.statement, cancer: p.cancer, endpoint: p.endpoint, tier: p.tier, start: p.start,
        independentCohorts: p.independentCohorts, ledger: p.ledger, downgrades: p.downgrades, openDefeaters: p.openDefeaters,
        openDoubts: p.openDoubts, acceptedDoubts: p.acceptedDoubts, ongoingTrials: p.ongoingTrials, trials: p.trials, drugs: p.drugs,
      });
      expect(v.tier).toBe(rows.get(v.id)!.tier);
      expect(v.downgrades).toEqual(rows.get(v.id)!.downgrades);
    }
  }, SLOW_MS);
});

describe("the shared label dictionary", () => {
  const g = argumentGraph();

  it("imports nothing, so a client component can use it", () => {
    const src = readFileSync("src/lib/reasoning/reasoning-labels.ts", "utf8");
    expect(src).not.toMatch(/^\s*import\s/m);
    expect(src).not.toMatch(/\brequire\(/);
  });

  it("labels every tier, domain, claim kind, defeater kind, eligibility, verdict and regulatory status the engine has", () => {
    expect(REASONING_TIERS).toEqual([...GRADE_TIERS, "untested"]);
    for (const t of REASONING_TIERS) expect(TIER_LABEL[t]).toMatch(/^[A-Z]/);
    expect([...CLAIM_KINDS]).toEqual([...ENGINE_CLAIM_KINDS]);
    for (const k of CLAIM_KINDS) expect(CLAIM_KIND_LABEL[k]).toBeTruthy();
    for (const d of GRADE_DOMAINS) { expect(DOMAIN_LABEL[d]).toBeTruthy(); expect(DOMAIN_PLAIN[d]).toBeTruthy(); }
    const domains = new Set([...g.claims.keys()].flatMap(id => g.gradeClaim(id).ledger.map(e => e.domain)));
    for (const d of domains) expect(GRADE_DOMAINS).toContain(d);
    for (const d of g.defeaters) expect(DEFEATER_KIND_LABEL[d.kind]).toBeTruthy();
    for (const s of ELIGIBILITY_STATUSES) expect(ELIGIBILITY_LABEL[s]).toBeTruthy();
    for (const v of OPTION_VERDICTS) expect(VERDICT_LABEL[v]).toBeTruthy();
    for (const s of REGULATORY_STATUSES) expect(REGULATORY_STATUS_LABEL[s]).toBeTruthy();
  });

  it("orders tiers most certain first", () => {
    const sorted = [...REASONING_TIERS].reverse().sort(compareTierRank);
    expect(sorted).toEqual([...REASONING_TIERS]);
  });

  it("names every situation dimension in words, never as its key", () => {
    for (const d of Object.keys(DIMENSIONS)) {
      const label = dimensionLabel(d);
      expect(label.length).toBeGreaterThan(1);
      expect(label).toMatch(/^[A-Z0-9]|^ct/);
      // No camelCase left over from the key; "ctDNA" is how the test is written.
      if (label !== "ctDNA") expect(label).not.toMatch(/[a-z][A-Z]/);
    }
    expect(dimensionLabel("clinicalStage")).toBe("Clinical stage");
    expect(dimensionLabel("mgmtMethylation")).toBe("MGMT methylation");
  });

  it("prints a partial date as exactly as it was given", () => {
    expect(partialDateLabel("2023")).toBe("2023");
    expect(partialDateLabel("2023-05")).toBe("May 2023");
    expect(partialDateLabel("2025-04-02")).toBe("2 April 2025");
    expect(plural(1, "option")).toBe("1 option");
    expect(plural(2, "branch", "branches")).toBe("2 branches");
  });
});
