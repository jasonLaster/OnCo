import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { argumentGraph } from "@/data/reasoning";
import { EntityDetail } from "@/components/EntityDetail";
import { hasReasoningStanding, ReasoningStandingSection } from "@/components/ReasoningStandingSection";
import { graph } from "@/lib/graph";
import { nestedAnchors, structureIssues } from "@/test-utils/html-structure";
import { cancerReasoningView, drugReasoningView, figureOf, modeledEntities, trialReasoningView } from "./entity-views";
import { graphSha256 } from "./proof-handle";
import { GRADE_TIERS } from "./reasoner";

/**
 * The argument graph on the record pages. The views are projections of the graph and the reasoner, so what is held
 * here is that they are complete for the records the graph is about, empty for every other record, built once, and
 * that the section which prints them is a server component with nothing for the browser to run.
 */
const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);
const TIERS = [...GRADE_TIERS, "untested"];
/**
 * The largest section among the sampled records, measured on 11 December 2026: 29 KB (pembrolizumab), 24 KB (olympia).
 * It matters most on keynote-522, whose page sits 2 KB under its 260 KB ceiling in src/app/record-fold.test.ts: that
 * ceiling is held, so the section is what gives way when the page grows.
 */
const CEILING_KB = 36;

const router: AppRouterInstance = { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), bfcacheId: "static" };
const inRouter = (el: ReturnType<typeof createElement>) => renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, el));
const section = (id: string) => inRouter(createElement(ReasoningStandingSection, { e: graph().must(id) }));
const summary = (id: string) => inRouter(createElement(ReasoningStandingSection, { e: graph().must(id), mode: "summary" }));

describe("which records the graph models", () => {
  const m = modeledEntities();
  console.info(`modeled records: ${m.trials.length} trials, ${m.drugs.length} medicines, ${m.cancers.length} cancers (${m.cancers.join(", ")})`);

  it("holds the flagship trials, medicines and cancers", () => {
    for (const id of ["katherine", "olympia", "adaura", "monarche", "keynote-522"]) expect(m.trials, id).toContain(id);
    for (const id of ["osimertinib", "trastuzumab-deruxtecan", "abemaciclib", "capecitabine", "pembrolizumab"]) expect(m.drugs, id).toContain(id);
    for (const id of ["breast-cancer", "tnbc", "nsclc", "lung-cancer", "ovarian", "prostate"]) expect(m.cancers, id).toContain(id);
  });

  it("every id is a record of the kind the section renders on", () => {
    const g = graph();
    for (const id of m.trials) expect(g.get(id)?.kind, id).toBe("trial");
    for (const id of m.drugs) expect(g.get(id)?.kind, id).toBe("drug");
    for (const id of m.cancers) expect(g.get(id)?.kind, id).toBe("cancer");
    expect(m.trials.length + m.drugs.length + m.cancers.length).toBeGreaterThan(100);
  });

  it("models only records the graph cites, so unmodeled records pay nothing", () => {
    // Previously this checked `m.drugs.length / drugs < 0.1`, which broke as legitimate slice coverage crossed 10%
    // of corpus drugs (54 slices). Measure what actually protects unmodeled pages: every modeled id carries a real
    // view, and every unmodeled trial, drug and cancer resolves to null / false in O(1) without rendering a section.
    const g = graph();
    const trialSet = new Set(m.trials), drugSet = new Set(m.drugs), cancerSet = new Set(m.cancers);
    for (const t of g.kind("trial")) {
      if (!trialSet.has(t.id)) { expect(trialReasoningView(t.id), t.id).toBeNull(); expect(hasReasoningStanding(t), t.id).toBe(false); }
    }
    for (const d of g.kind("drug")) {
      if (!drugSet.has(d.id)) { expect(drugReasoningView(d.id), d.id).toBeNull(); expect(hasReasoningStanding(d), d.id).toBe(false); }
    }
    for (const c of g.kind("cancer")) {
      if (!cancerSet.has(c.id)) { expect(cancerReasoningView(c.id), c.id).toBeNull(); expect(hasReasoningStanding(c), c.id).toBe(false); }
    }
    expect(g.kind("trial").length - m.trials.length).toBeGreaterThan(0);
    expect(g.kind("drug").length - m.drugs.length).toBeGreaterThan(0);
    expect(g.kind("cancer").length - m.cancers.length).toBeGreaterThan(0);
  });
});

describe("trial views", () => {
  for (const id of ["katherine", "olympia", "adaura", "monarche"]) {
    it(`${id}: ordered data cuts ending in the latest, graded claims, and freshness`, () => {
      const v = trialReasoningView(id)!;
      expect(v, id).not.toBeNull();
      expect(v.supersessionChains.length, "has a chain of updated results").toBeGreaterThan(0);
      const ag = argumentGraph();
      for (const chain of v.supersessionChains) {
        expect(chain.cuts.length).toBeGreaterThanOrEqual(2);
        // Oldest first: each cut is replaced by the next, and only the last is the head.
        chain.cuts.forEach((cut, i) => {
          expect(cut.isHead, `${cut.resultId} head`).toBe(i === chain.cuts.length - 1);
          if (i > 0) expect(ag.supersededBy(chain.cuts[i - 1].resultId), `${chain.cuts[i - 1].resultId} is replaced by the next row`).toBe(cut.resultId);
          expect(cut.figure, `${cut.resultId} states a figure`).not.toBe("");
          expect(cut.pubmedUrl).toMatch(/^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/\d+\/$/);
          expect(cut.endpoint.length).toBeGreaterThan(0);
        });
      }
      expect(v.claims.length, "claims cite this trial").toBeGreaterThan(0);
      for (const c of v.claims) {
        expect(TIERS, c.id).toContain(c.tier);
        expect(c.ledger.length, `${c.id} carries its ledger`).toBeGreaterThan(0);
        expect(c.downgrades.every((d) => d.steps > 0), c.id).toBe(true);
        expect(c.trials, c.id).toContain(id);
      }
      // Sorted from the most to the least certain.
      const order = (c: { tier: string }) => TIERS.indexOf(c.tier);
      for (let i = 1; i < v.claims.length; i++) expect(order(v.claims[i - 1])).toBeLessThanOrEqual(order(v.claims[i]));
    });
  }

  it("KATHERINE has no alert now, but the earlier iDFS estimate triggers one", () => {
    expect(trialReasoningView("katherine")!.freshnessAlerts).toEqual([]);
    const corpus = graph();
    const alerts = argumentGraph().auditTrialFreshness({
      kind: (kind) => corpus.kind(kind),
      get: (id) => id === "katherine" ? { ...corpus.must(id), result: "iDFS HR 0.50 and OS HR 0.66." } : corpus.get(id),
    });
    expect(alerts.filter((a) => a.trial === "katherine")).toMatchObject([{
      status: "stale-figures", latest: "katherine-idfs-hr-itt-2025", detail: expect.stringContaining("0.5 from katherine-idfs-hr-itt-2019"),
    }]);
  });

  it("projects the freshness audit onto the corresponding trial views", () => {
    const alerts = argumentGraph().auditTrialFreshness(graph());
    for (const id of modeledEntities().trials) {
      expect(trialReasoningView(id)!.freshnessAlerts, id).toEqual(alerts.filter((a) => a.trial === id));
    }
  });

  it("a trial's uncited null strata come from the closure audit and name this trial", () => {
    const withGaps = modeledEntities().trials.map((t) => trialReasoningView(t)!).filter((v) => v.uncitedNullStrata.length);
    expect(withGaps.length, "at least one modeled trial has an uncited stratum").toBeGreaterThan(0);
    const gap = withGaps[0].uncitedNullStrata[0];
    expect(gap.interval.lower).toBeLessThan(1);
    expect(gap.interval.upper).toBeGreaterThan(1);
  });

  it("states a figure only from the result's own fields", () => {
    const ag = argumentGraph();
    const hr = [...ag.results.values()].find((r) => r.result.kind === "relative-effect" && r.result.confidenceInterval)!;
    const r = hr.result as Extract<typeof hr.result, { kind: "relative-effect" }>;
    const text = figureOf(hr.result);
    expect(text).toContain(String(r.estimate));
    expect(text).toContain(String(r.confidenceInterval!.lower));
    expect(text).toContain(String(r.confidenceInterval!.upper));
    // The confidence level is stated only when the result states it.
    expect(/95% CI/.test(text)).toBe(r.confidenceInterval!.levelPercent === 95);
  });
});

describe("medicine views", () => {
  for (const id of ["osimertinib", "trastuzumab-deruxtecan", "abemaciclib", "capecitabine"]) {
    it(`${id}: claims grouped by cancer and kind, each graded`, () => {
      const v = drugReasoningView(id)!;
      expect(v, id).not.toBeNull();
      expect(v.byCancer.length).toBeGreaterThan(0);
      let counted = 0;
      for (const c of v.byCancer) {
        expect(graph().get(c.cancer)?.kind, `${c.cancer} is a corpus cancer`).toBe("cancer");
        for (const x of c.efficacy) { expect(["effect", "translation", "rate"]).toContain(x.kind); expect(x.endpoint).not.toBe("overall-survival"); }
        for (const x of c.overallSurvival) expect(x.endpoint).toBe("overall-survival");
        for (const x of c.safety) expect(x.kind).toBe("safety");
        for (const x of c.absence) expect(x.kind).toBe("absence");
        for (const x of [...c.efficacy, ...c.overallSurvival, ...c.safety, ...c.absence]) { counted++; expect(TIERS).toContain(x.tier); expect(x.cancer).toBe(c.cancer); }
        for (const nct of c.ongoingTrials) expect(nct).toMatch(/^NCT\d{8}$/);
      }
      expect(counted).toBe(v.claimCount);
      expect(v.decisionModels.length, "offered in a decision model").toBeGreaterThan(0);
    });
  }

  it("osimertinib states what no trial has tested", () => {
    expect(drugReasoningView("osimertinib")!.byCancer.flatMap((c) => c.absence).length).toBeGreaterThan(0);
  });

  it("the registered trials a search found are listed once per cancer and link to the registry", () => {
    const withTrials = modeledEntities().drugs.find((d) => drugReasoningView(d)!.byCancer.some((c) => c.ongoingTrials.length))!;
    expect(withTrials, "some modeled medicine has a registered trial").toBeDefined();
    const v = drugReasoningView(withTrials)!;
    for (const c of v.byCancer) expect(new Set(c.ongoingTrials).size).toBe(c.ongoingTrials.length);
    expect(section(withTrials)).toContain("https://clinicaltrials.gov/study/NCT");
  });
});

describe("cancer views", () => {
  for (const id of ["breast-cancer", "nsclc", "ovarian", "prostate", "tnbc"]) {
    it(`${id}: models, a tier count that adds up, and at most five open questions`, () => {
      const v = cancerReasoningView(id)!;
      expect(v, id).not.toBeNull();
      expect(v.models.length).toBeGreaterThan(0);
      expect(Object.values(v.tiers).reduce((a, b) => a + b, 0)).toBe(v.claimCount);
      expect(v.openQuestions.length).toBeLessThanOrEqual(5);
      expect(new Set(v.openQuestions.map((q) => `${q.kind}/${q.id}`)).size, "no question listed twice").toBe(v.openQuestions.length);
      expect(v.weakestClaims.length).toBeLessThanOrEqual(5);
      for (const c of v.weakestClaims) expect(["low", "very-low"]).toContain(c.tier);
      for (let i = 1; i < v.openQuestions.length; i++) expect(v.openQuestions[i - 1].unblocksOptions).toBeGreaterThanOrEqual(v.openQuestions[i].unblocksOptions);
      for (const m of v.models) if (m.tool) expect(m.tool.href).toBe(`/tools/${m.tool.id}/`);
    });
  }

  it("a family page counts its subtypes, and a subtype with a receptor definition reads only the claims that name it", () => {
    const family = cancerReasoningView("breast-cancer")!, tnbc = cancerReasoningView("tnbc")!, lung = cancerReasoningView("lung-cancer")!, nsclc = cancerReasoningView("nsclc")!;
    expect(family.covers.length).toBeGreaterThan(1);
    expect(tnbc.claimCount).toBeLessThan(family.claimCount);
    for (const m of tnbc.models) expect(m.cancer).toBe("breast-cancer");
    // Surgery claims name no receptor group, so a triple-negative page does not claim them.
    expect(tnbc.models.map((m) => m.id)).not.toContain("breast-surgery-decision");
    expect(tnbc.models.map((m) => m.id)).toContain("metastatic-tnbc-sequencing-decision");
    expect(lung.claimCount).toBeGreaterThanOrEqual(nsclc.claimCount);
  });
});

describe("records the graph does not model", () => {
  it("get null, not an empty view", () => {
    expect(trialReasoningView("a-trial-that-does-not-exist")).toBeNull();
    expect(drugReasoningView("a-drug-that-does-not-exist")).toBeNull();
    expect(cancerReasoningView("a-cancer-that-does-not-exist")).toBeNull();
    const m = modeledEntities();
    const g = graph();
    const trial = g.kind("trial").find((t) => !m.trials.includes(t.id))!;
    const drug = g.kind("drug").find((d) => !m.drugs.includes(d.id))!;
    const cancer = g.kind("cancer").find((c) => !m.cancers.includes(c.id))!;
    expect([trialReasoningView(trial.id), drugReasoningView(drug.id), cancerReasoningView(cancer.id)]).toEqual([null, null, null]);
    for (const e of [trial, drug, cancer]) {
      expect(hasReasoningStanding(e), e.id).toBe(false);
      expect(section(e.id), `${e.id} renders no markup at all`).toBe("");
    }
  });

  it("other kinds never have one", () => {
    const g = graph();
    for (const kind of ["paper", "company", "target", "term"] as const) {
      const e = g.kind(kind)[0];
      expect(hasReasoningStanding(e), e.id).toBe(false);
      expect(section(e.id)).toBe("");
    }
  });
});

describe("the index is built once", () => {
  it("returns the same view object for the same id, and a lookup costs a map read", () => {
    expect(trialReasoningView("katherine")).toBe(trialReasoningView("katherine"));
    expect(drugReasoningView("osimertinib")).toBe(drugReasoningView("osimertinib"));
    expect(cancerReasoningView("nsclc")).toBe(cancerReasoningView("nsclc"));
    const t0 = performance.now();
    for (let i = 0; i < 20_000; i++) { trialReasoningView("katherine"); drugReasoningView("osimertinib"); cancerReasoningView("nsclc"); trialReasoningView("not-a-trial"); }
    // 80,000 lookups: a static export renders about 25,000 pages and each does one.
    expect(performance.now() - t0, "ms for 80,000 lookups").toBeLessThan(250);
  });
});

describe("the section", () => {
  it("is a server component: no 'use client', and nothing it imports is one", () => {
    const resolve = (spec: string, from: string): string | null => {
      const base = spec.startsWith("@/") ? join("src", spec.slice(2)) : spec.startsWith(".") ? normalize(join(dirname(from), spec)) : null;
      if (!base) return null;
      for (const c of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")]) if (existsSync(c) && statSync(c).isFile()) return c;
      return null;
    };
    const IMPORT = /^\s*(?:import|export)\s+(?!type\b)(?:[^;]*?\bfrom\s+)?["']([^"']+)["']/gm;
    const seen = new Set<string>(), stack = ["src/components/ReasoningStandingSection.tsx"], clients: string[] = [];
    while (stack.length) {
      const f = stack.pop()!;
      if (seen.has(f)) continue;
      seen.add(f);
      const text = readFileSync(f, "utf8");
      if (/^\s*["']use client["']/.test(text.slice(0, 200))) clients.push(f);
      for (const m of text.matchAll(IMPORT)) { const r = resolve(m[1], f); if (r && !r.endsWith(".json")) stack.push(r); }
    }
    expect(clients, "client modules reachable from the section").toEqual([]);
    expect(seen.has("src/lib/reasoning/entity-views.ts")).toBe(true);
  });

  const FLAGSHIP = ["katherine", "olympia", "adaura", "monarche", "osimertinib", "trastuzumab-deruxtecan", "abemaciclib", "capecitabine", "breast-cancer", "nsclc", "ovarian", "tnbc"];
  for (const id of FLAGSHIP) {
    it(`${id}: native details, no scripts, no nested anchors, no structure the parser rearranges`, () => {
      const html = section(id);
      expect(html).toContain("data-reasoning-standing");
      // Every section opens something native: a claim's ledger, a cut table or a list of weak claims.
      expect(html).toContain("<details");
      expect(html).toContain("<summary");
      expect(html).not.toMatch(/<script|<button|onclick=|hydrate/i);
      expect(nestedAnchors(html), id).toEqual([]);
      expect(structureIssues(html), id).toEqual([]);
      // Every certainty pill is labelled for a screen reader.
      for (const pill of html.match(/<span[^>]*data-tier="[^"]*"[^>]*>/g) ?? []) expect(pill).toContain("aria-label=");
      expect(html.match(/data-tier="/g)?.length ?? 0, "certainty pills present").toBeGreaterThan(0);
    });
  }

  it("links large trial lists to all and only the claims citing that trial", () => {
    for (const id of ["monarche", "keynote-522"]) {
      const html = section(id);
      expect(html).toContain(`tab=claims&amp;trial=${id}`);
      expect(html).toContain(`See all ${trialReasoningView(id)!.claims.length} claims`);
    }
  });

  it("measures its own markup, so a record's section cannot grow unseen", () => {
    const kb = (id: string) => Buffer.byteLength(section(id), "utf8") / 1024;
    const sizes = Object.fromEntries(["katherine", "olympia", "adaura", "monarche", "keynote-522", "osimertinib", "pembrolizumab", "abemaciclib", "breast-cancer", "nsclc", "tnbc"].map((id) => [id, Math.round(kb(id))]));
    console.info(`reasoning section markup (KB): ${JSON.stringify(sizes)}`);
    for (const [id, size] of Object.entries(sizes)) expect(size, `${id} section ${size} KB`).toBeLessThan(CEILING_KB);
  });

  it("keeps every medicine under the same ceiling as the flagship pages", () => {
    const sizes = modeledEntities().drugs.map(id => ({ id, kb: Buffer.byteLength(section(id), "utf8") / 1024 }));
    const largest = sizes.sort((a, b) => b.kb - a.kb)[0];
    console.info(`Largest of ${sizes.length} medicine sections: ${largest.id} ${largest.kb.toFixed(2)} KB`);
    for (const { id, kb } of sizes) expect(Math.round(kb), id).toBeLessThan(CEILING_KB);
  });

  it("a trial page shows its data cuts oldest first, the latest marked, and the claims with their ledgers", () => {
    const html = section("katherine");
    expect(html).toContain("How the results were updated");
    expect(html).toContain("Latest");
    expect(html).toContain("Started ");
    expect(html).toContain("pubmed.ncbi.nlm.nih.gov");
  });

  it("keeps each leading claim and one workbench link per compact cancer group with overflow", () => {
    const html = section("pembrolizumab");
    const groups = drugReasoningView("pembrolizumab")!.byCancer.slice(0, 5);
    for (const c of groups) {
      const lists = [c.efficacy, c.overallSurvival, c.safety, c.absence];
      for (const [lead] of lists) if (lead) expect(html).toContain(renderToStaticMarkup(lead.statement));
      const links = html.split(`tab=claims&amp;cancer=${encodeURIComponent(c.cancer)}"`).length - 1;
      expect(links, c.cancer).toBe(lists.some(list => list.length > 1) ? 1 : 0);
    }
  });

  it("keeps the leading ledgers and links overflow once even for a single cancer", () => {
    const html = section("abemaciclib");
    const [c] = drugReasoningView("abemaciclib")!.byCancer;
    for (const [lead] of [c.efficacy, c.overallSurvival, c.safety, c.absence]) {
      expect(html).toContain(renderToStaticMarkup(lead.statement));
      for (const step of lead.downgrades) expect(html).toContain(renderToStaticMarkup(step.reason));
    }
    expect(html.split(`tab=claims&amp;cancer=${encodeURIComponent(c.cancer)}"`).length - 1).toBe(1);
  });

  it("a medicine page groups its claims by cancer, and a cancer page counts its certainty and lists the open questions", () => {
    const drug = section("osimertinib");
    expect(drug).toContain("Overall survival");
    expect(drug).toContain("Not yet tested");
    const cancer = section("nsclc");
    expect(cancer).toContain("How certain the claims are");
    expect(cancer).toContain("Claims the evidence supports least");
    expect(cancer).toContain("Open questions that would settle the most");
  });
});

/**
 * The summary a cancer hub prints when its Trials and papers section has its own page (EntityDetail.tsx picks the mode,
 * CancerRecord.tsx prints the whole section on /cancers/<id>/evidence/). It exists because /cancers/breast-cancer/
 * was over its ceiling in src/data/page-weight.json on 12 December 2026. The summary
 * keeps the heading and its id, the certainty bar, every decision aid, the caveat and the proof trace, and opens
 * nothing: what it leaves out is one link away. The full section keeps every assertion above, and CEILING_KB.
 */
describe("the cancer summary", () => {
  const SUMMARY_CEILING_KB = 12;
  for (const id of ["breast-cancer", "nsclc", "tnbc", "ovarian", "prostate"]) {
    it(`${id}: heading, certainty bar, every aid, a link to the whole section and the proof trace; nothing folded`, () => {
      const v = cancerReasoningView(id)!;
      const html = summary(id), whole = section(id);
      expect(html).toContain('id="evidence-standing"');
      expect(html).toContain('data-reasoning-standing="cancer"');
      expect(html).toContain("How certain the claims are");
      expect(html, "the weakest claims and open questions are on the evidence page, not folded here").not.toContain("<details");
      expect(html).not.toContain("Open questions that would settle the most");
      expect(html).not.toContain("Claims the evidence supports least");
      // Every decision aid the full section links, the summary links too.
      const tools = v.models.filter((m) => m.tool);
      for (const m of tools) expect(html, m.tool!.id).toMatch(new RegExp(`href="/tools/${m.tool!.id}/?"`));
      expect(html.match(/href="\/tools\//g)?.length ?? 0).toBe(tools.length);
      expect(html).toMatch(new RegExp(`href="/cancers/${id}/evidence/?#evidence-standing"`));
      // The same proof trace as the full section: same graph, same first claim, same verdict.
      expect(html).toContain(`<code>${graphSha256().slice(0, 12)}</code>`);
      const verdict = (h: string) => h.match(/data-proof-trace="([a-z]+)"/)?.[1];
      expect(verdict(html)).toBe(verdict(whole));
      if (v.weakestClaims.length) { expect(verdict(html)).not.toBe("none"); expect(html).toContain("in the full section"); }
      expect(html).toContain("not forecasts for one person");
      expect(nestedAnchors(html), id).toEqual([]);
      expect(structureIssues(html), id).toEqual([]);
      expect(html).not.toMatch(/<script|<button|onclick=|hydrate/i);
      const kbs = Buffer.byteLength(html, "utf8") / 1024;
      console.info(`${id} summary ${kbs.toFixed(1)} KB, full ${(Buffer.byteLength(whole, "utf8") / 1024).toFixed(1)} KB`);
      expect(kbs, `${id} summary ${kbs.toFixed(1)} KB`).toBeLessThan(SUMMARY_CEILING_KB);
    });
  }

  it("breast-cancer lists all twelve decision aids", () => {
    expect(summary("breast-cancer").match(/href="\/tools\//g)?.length).toBe(12);
  });

  it("a trial or a medicine has no summary: the mode leaves its section whole", () => {
    for (const id of ["katherine", "osimertinib"]) expect(summary(id), id).toBe(section(id));
  });
});

describe("on the record page", () => {
  const page = (id: string) => inRouter(createElement(EntityDetail, { e: graph().must(id) }));

  for (const id of ["katherine", "osimertinib", "ovarian"]) {
    it(`${id}: the section sits after the record's own sections, once, with a sound structure`, { timeout: SLOW_MS }, () => {
      const html = page(id);
      const at = html.indexOf('data-reasoning-standing');
      expect(at, "rendered").toBeGreaterThan(0);
      expect(html.indexOf('data-reasoning-standing', at + 1), "exactly once").toBe(-1);
      expect(at, "below the first section").toBeGreaterThan(html.indexOf('id="sec-'));
      const sources = html.indexOf('id="sources"');
      if (sources > 0) expect(at, "above the sources at the foot").toBeLessThan(sources);
      expect(nestedAnchors(html)).toEqual([]);
      expect(structureIssues(html)).toEqual([]);
    });
  }

  it("a trial the graph does not model gains no markup", { timeout: SLOW_MS }, () => {
    const m = modeledEntities();
    const t = graph().kind("trial").find((x) => !m.trials.includes(x.id))!;
    const html = page(t.id);
    expect(html).not.toContain("data-reasoning-standing");
    expect(html).not.toContain("Evidence standing");
  });
});
