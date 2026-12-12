import { beforeAll, describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { graph } from "./graph";
import { askHarness } from "./ask-harness";
import { analyseQuestion } from "./ask-intent";
import { AskReasoningCard } from "@/components/AskReasoningCard";
import { buildReasoningAskIndex, type ReasoningCorpus } from "./reasoning/ask-reasoning-build";
import { matchReasoningForQuestion, normalise, preparedTerms, scanTerms, tokensOf, type ReasoningAskIndex, type ReasoningCard } from "./ask-reasoning";

/**
 * Ask's structured reasoning layer, over the real argument graph (all sixteen slices): what the card says for the
 * clinical questions it is built for, that every figure in the index is the graph's own, and that it stays silent on
 * everything else.
 */

const g = argumentGraph();
let index: ReasoningAskIndex;
beforeAll(() => { index = buildReasoningAskIndex(g, decisionModels, graph() as unknown as ReasoningCorpus); });

const ask = (q: string, intent?: string, named: string[] = []): ReasoningCard | undefined => matchReasoningForQuestion(q, named, index, { intent });
const must = (q: string, intent?: string): ReasoningCard => { const c = ask(q, intent); expect(c, q).toBeDefined(); return c!; };
const claim = (card: ReasoningCard, id: string) => card.claims.find((c) => c.id === id)!;

describe("the index is the graph's own", () => {
  it("is JSON, deterministic, and small enough to fetch on demand", () => {
    const json = JSON.stringify(index);
    expect(JSON.parse(json)).toEqual(index);
    expect(JSON.stringify(buildReasoningAskIndex(g, decisionModels, graph() as unknown as ReasoningCorpus))).toBe(json);
    // Scale-invariant size guard: measured ~1.1 KB/claim on 16-21 slices (~78-98 KB gzipped), so adding new oncology
    // slices never trips a fixed 16-slice byte ceiling while bloat per claim is still caught.
    expect(json.length / index.claims.length).toBeLessThan(1_300);
    expect(index.claims.length).toBeGreaterThan(350);
    expect(index.comparisons.length).toBeGreaterThan(100);
  });

  it("carries the graph's GRADE tier, ledger, open defeaters and ongoing trials for every claim", () => {
    for (const c of index.claims) {
      const grade = g.gradeClaim(c.id);
      expect(c.tier, c.id).toBe(grade.tier);
      expect(c.downgrades.reduce((n, d) => n + d.steps, 0), c.id).toBe(grade.ledger.reduce((n, e) => n + e.steps, 0));
      const open = [c.id, ...g.premisesOf(c.id)].flatMap((id) => g.defeatersOn(id)).filter((d) => d.status === "open").map((d) => d.id);
      expect(c.openDefeaters.map((d) => d.id).sort(), c.id).toEqual([...new Set(open)].sort());
      for (const n of c.ongoingTrials) expect(n, c.id).toMatch(/^NCT\d{8}$/);
      expect(g.claims.get(c.id)!.kind, c.id).not.toBe("practice");
    }
  });

  it("records an absence only with the search that looked for it", () => {
    for (const c of index.claims.filter((x) => x.kind === "absence")) {
      expect(c.tier, c.id).toBe("untested");
      expect(c.searches?.length, c.id).toBeGreaterThan(0);
      const own = g.claims.get(c.id)!.searches.flatMap((s) => s.ongoingTrials ?? []);
      for (const n of own) expect(c.ongoingTrials, c.id).toContain(n);
    }
  });

  it("gives every pair the verdict compareOptions gives it, and no verdict to a pair with a side that gives no drug", () => {
    for (const m of decisionModels) {
      const { pairs } = g.compareOptions(m, m.situation);
      const mine = index.comparisons.filter((c) => c.modelId === m.id);
      for (const c of mine) {
        const key = (xs: string[]) => [...xs].sort().join("+");
        const drugsOf = (id: string) => m.options.find((o) => o.id === id)!.intervention.filter((x) => typeof x === "string" || x.kind === "drug").map((x) => (typeof x === "string" ? x : x.id));
        const matching = pairs.filter((p) => {
          const [a, b] = [key(drugsOf(p.a)), key(drugsOf(p.b))];
          return (a === key(c.drugsA) && b === key(c.drugsB)) || (a === key(c.drugsB) && b === key(c.drugsA));
        });
        expect(matching.length, `${m.id} ${c.labelA}`).toBeGreaterThan(0);
        expect(matching.some((p) => p.relation === "head-to-head"), `${m.id} ${c.labelA} / ${c.labelB}`).toBe(c.relation === "head-to-head");
        expect(c.drugsA.length && c.drugsB.length).toBeTruthy();
      }
    }
  });

  it("points at the newest cut of every result it names, with the paper and the number of cuts it replaces", () => {
    for (const s of index.supersessions) {
      expect(g.supersededBy(s.headResultId), s.headResultId).toBeUndefined();
      expect(g.results.get(s.headResultId)!.pmid).toBe(s.headPmid);
      expect(s.earlierCount).toBeGreaterThan(0);
    }
    const olympia = index.supersessions.find((s) => s.headResultId === "olympia-os-hr-itt-2026")!;
    expect(olympia).toMatchObject({ trialId: "olympia", headPmid: "42636977", headYear: 2026, earlierCount: 2 });
    expect(olympia.headline).toContain("Overall survival, hazard ratio 0.72 (95% CI 0.56 to 0.93)");
  });
});

describe("comparisons: head to head, or incomparable", () => {
  it("T-DXd against T-DM1 in HER2-positive breast cancer is a head-to-head comparison, DESTINY-Breast05", () => {
    const card = must("T-DXd vs T-DM1 in HER2 breast cancer", "compare");
    expect(card.basis).toBe("comparison");
    expect(card.comparison).toMatchObject({ modelId: "her2-residual-adjuvant-decision", relation: "head-to-head" });
    expect(card.comparison!.headToHeadClaims).toContain("her2-tdxd-idfs-vs-tdm1");
    const top = card.claims[0];
    expect(top.id).toBe("her2-tdxd-idfs-vs-tdm1");
    expect(top.statement).toContain("DESTINY-Breast05");
    expect(top.tier).toBe(g.gradeClaim(top.id).tier);
    expect(top.downgrades.length).toBeGreaterThan(0);
    // The claim that no overall-survival benefit has been shown is shown with it, with the trial that is still running.
    expect(card.claims.map((c) => c.id)).toContain("her2-no-reported-os-benefit-tdxd");
    expect(card.ongoingTrials).toContain("NCT04622319");
  });

  it("abemaciclib against ribociclib is incomparable, and the search that found no trial is shown with its date", () => {
    const card = must("abemaciclib vs ribociclib", "compare");
    expect(card.comparison).toMatchObject({ modelId: "hr-positive-cdk46-adjuvant-decision", relation: "incomparable", headToHeadClaims: [] });
    // The same question in the metastatic setting is a second card block, not a different answer.
    expect(card.otherComparisons?.map((c) => c.modelId)).toContain("metastatic-hrpos-sequencing-decision");
    const absence = claim(card, "hrpos-no-cdk46-head-to-head");
    expect(absence).toMatchObject({ kind: "absence", tier: "untested" });
    expect(absence.searches!.map((s) => s.registry)).toEqual(expect.arrayContaining(["clinicaltrials.gov", "pubmed"]));
    // The graph found no registered trial of this comparison. NCT07151911 (ROYAL, observational: abemaciclib with
    // olaparib) belongs to another claim and must not be read as an answer to this one.
    expect(absence.ongoingTrials).toEqual([]);
    expect(card.claims.find((c) => c.ongoingTrials.includes("NCT07151911"))?.id).not.toBe("hrpos-no-cdk46-head-to-head");
  });

  it("osimertinib against alectinib is incomparable: different people, no claim compares them", () => {
    const card = must("osimertinib vs alectinib", "compare");
    expect(card.comparison!.relation).toBe("incomparable");
    expect(card.comparison!.headToHeadClaims).toEqual([]);
    expect(card.claims).toEqual([]);
    expect([card.comparison!, ...(card.otherComparisons ?? [])].map((c) => c.modelId)).toEqual(expect.arrayContaining(["nsclc-resected-adjuvant-decision", "metastatic-nsclc-1l-decision"]));
  });

  it("capecitabine after pembrolizumab in residual TNBC: the absence claim, NCT07869628, and what is known of giving both", () => {
    for (const q of ["capecitabine after pembrolizumab in TNBC", "Is there a trial of capecitabine after pembrolizumab?"]) {
      const card = must(q);
      expect(card.claims[0], q).toMatchObject({ id: "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab", kind: "absence", tier: "untested" });
      expect(card.claims[0].ongoingTrials, q).toEqual(["NCT07869628"]);
      expect(card.ongoingTrials, q).toContain("NCT07869628");
      expect(card.comparison, q).toMatchObject({ modelId: "tnbc-residual-adjuvant-decision", relation: "incomparable" });
      expect(card.comparison!.untestedWarning!.claims, q).toContain("no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab");
      // Harms of giving the two together were measured in Neo-Real.
      expect(card.comparison!.safetyClaims, q).toContain("capecitabine-plus-pembrolizumab-toxicity");
      expect(card.claims.map((c) => c.id), q).toContain("capecitabine-plus-pembrolizumab-toxicity");
    }
  });

  it("neratinib after T-DM1, and ADC sequencing in TNBC, are answered by the claim that no trial has tested them", () => {
    const neratinib = must("neratinib after T-DM1?");
    expect(neratinib.claims[0]).toMatchObject({ id: "her2-no-rct-neratinib-after-adc", kind: "absence" });
    const adc = must("ADC sequencing in TNBC?");
    expect(adc.basis).toBe("absence");
    expect(adc.claims.map((c) => c.id)).toContain("mtnbc-no-order-rct");
    expect(adc.ongoingTrials).toEqual(expect.arrayContaining(["NCT07368543", "NCT07151586"]));
    // The hormone-receptor-positive claim about the same two drugs is another setting and is not shown.
    expect(adc.claims.map((c) => c.id)).not.toContain("mhrpos-no-adc-order");
  });
});

describe("a trial or a drug in a setting: the standing of the evidence", () => {
  it("OlympiA overall survival is the newest cut, 2026, not the 2021 interim", () => {
    const card = must("OlympiA overall survival");
    expect(card.basis).toBe("standing");
    expect(card.claims[0].id).toBe("olaparib-os-gbrca-residual-without-io");
    const c = card.claims[0];
    expect(c.heads).toContain("olympia-os-hr-itt-2026");
    expect(c.heads).not.toContain("olympia-os-hr-itt-2021");
    expect(c.headPmids).toContain("42636977");
    expect(card.supersessionNote).toContain("2026, PMID 42636977");
    expect(card.supersessionNote).toContain("hazard ratio 0.72 (95% CI 0.56 to 0.93)");
    expect(card.supersessionNote).toContain("2 earlier cuts of this estimate are replaced");
    expect(card.supersessionNote).not.toContain("34081848");
    expect(c.tier).toBe(g.gradeClaim(c.id).tier);
    expect(c.downgrades.map((d) => d.domain)).toEqual(expect.arrayContaining(["imprecision", "indirectness"]));
  });

  it("ADAURA osimertinib L858R, KATHERINE T-DM1, PAOLA-1 HRD-negative and PRODIGE 24 each reach their own trial's claims", () => {
    expect(must("ADAURA osimertinib L858R").claims.map((c) => c.id)).toContain("nsclc-osimertinib-os-l858r-uncertain");
    const katherine = must("KATHERINE T-DM1");
    expect(katherine.matched.trials).toEqual(["katherine"]);
    expect(katherine.claims.map((c) => c.id)).toContain("her2-tdm1-idfs-residual");
    for (const c of katherine.claims) expect(c.trials).toContain("katherine");
    const paola = must("PAOLA-1 HRD-negative");
    expect(paola.matched.trials).toEqual(["paola-1"]);
    expect(paola.claims[0].id).toBe("ovarian-paola-os-negative");
    const prodige = must("PRODIGE 24 pancreatic");
    expect(prodige.matched.trials).toEqual(["prodige-24"]);
    for (const c of prodige.claims) expect(c.trials).toContain("prodige-24");
  });

  it("a lower-case coined trial name needs a question about evidence; an ordinary word needs the trial's own spelling or a drug", () => {
    expect(ask("olympia overall survival")).toBeDefined();
    expect(ask("what is the idea behind adjuvant chemotherapy trials?")).toBeUndefined();
    expect(ask("how long is it reasonable to wait, and what would make waiting a bad idea?", "prognosis")).toBeUndefined();
    expect(ask("IDEA trial 3 versus 6 months of oxaliplatin in colon cancer")).toBeDefined();
  });

  it("a single drug in a single setting is matched only when the question adds words the claim shares", () => {
    expect(ask("osimertinib in lung cancer")).toBeUndefined();
    expect(ask("osimertinib")).toBeUndefined();
    const card = must("does adjuvant osimertinib improve overall survival in resected EGFR lung cancer");
    expect(card.claims.length).toBeGreaterThan(0);
    for (const c of card.claims) { expect(c.drugs).toContain("osimertinib"); expect(c.phase?.some((p) => /adjuvant/.test(p)) ?? true).toBe(true); }
    // Asked about first-line disease, the adjuvant claims are not shown.
    const firstLine = ask("which regimen beat osimertinib in first-line EGFR-mutant lung cancer");
    for (const c of firstLine?.claims ?? []) expect(c.phase?.some((p) => /first-line|metastatic/.test(p)) ?? true, c.id).toBe(true);
  });
});

describe("it says nothing when it should say nothing", () => {
  const silent: Array<[string, string?]> = [
    ["what journals publish radiation oncology?", "journals"],
    ["fluoropyrimidine skin cream"],
    ["which imid drugs raise the risk of blood clots?"],
    ["what does pyrimidine do to a cell?"],
    ["What is OlympiA?", "define"],
    ["Is osimertinib approved in the UK?", "approval"],
    ["how much does olaparib cost in India?", "cost"],
    ["who makes trastuzumab deruxtecan?", "who"],
    ["How does pembrolizumab work?", "mechanism"],
    ["Is trabectedin effective in soft tissue sarcoma?"],
    ["What fraction of anaplastic thyroid cancer patients respond to lenvatinib?", "prognosis"],
    ["Will I have a DPD blood test before fluorouracil or capecitabine?"],
    ["For datopotamab deruxtecan or trastuzumab deruxtecan: what eye care and what lung symptoms should I know about?"],
    ["capecitabine hand-foot syndrome tips"],
    ["breast cancer"],
    ["what is a tailored approach to follow-up?"],
    ["the pivot to survivorship care"],
    ["what are the sins of omission in oncology?"],
    ["a mosaic of treatments"],
    ["radiotherapy for bone pain"],
    ["how do I prepare for a PET scan?"],
    [""],
    ["   "],
  ];
  it.each(silent)("%s", (q, intent) => { expect(ask(q, intent)).toBeUndefined(); });

  it("matches whole words: a short name never matches inside a longer word", () => {
    const rows = preparedTerms([["imid", "drug", "x-imid"], ["cape", "drug", "x-cape"]]);
    const hit = (q: string) => scanTerms(tokensOf(q), rows).map((h) => h.id);
    expect(hit("fluoropyrimidine")).toEqual([]);
    expect(hit("pyrimidine imidazole capetown")).toEqual([]);
    expect(hit("IMiD drugs and capes")).toEqual(["x-imid", "x-cape"]);
    expect(normalise("HER2+ HR+/HER2- T-DXd")).toBe("her2 positive hr positive her2 t dxd");
  });

  it("a longer name hides the shorter names inside it", () => {
    const rows = preparedTerms([["trastuzumab", "drug", "trastuzumab"], ["trastuzumab emtansine", "drug", "trastuzumab-emtansine"]]);
    expect(scanTerms(tokensOf("trastuzumab emtansine after trastuzumab"), rows).map((h) => h.id).sort()).toEqual(["trastuzumab", "trastuzumab-emtansine"]);
    expect(scanTerms(tokensOf("trastuzumab emtansine"), rows).map((h) => h.id)).toEqual(["trastuzumab-emtansine"]);
  });

  it("fires on almost none of the curated Ask questions, and only where a drug, trial or comparison is named", async () => {
    const h = askHarness();
    const questions = [...new Set(h.index.pairs.map((p) => p.q))];
    expect(questions.length).toBeGreaterThan(500);
    const fired: string[] = [];
    for (const q of questions) {
      const a = analyseQuestion(q, h.index);
      const card = matchReasoningForQuestion(q, a.entities.filter((r) => r.strong).map((r) => r.entry.id), index, { intent: a.intent });
      if (card) {
        fired.push(q);
        expect(card.matched.drugs.length + card.matched.trials.length + card.matched.cancers.length, q).toBeGreaterThan(0);
        expect(card.claims.length + (card.comparison ? 1 : 0), q).toBeGreaterThan(0);
      }
    }
    // Four of 720 at the time of writing (KEYNOTE-522 survival, two first-line lung questions the graph holds an absence claim for,
    // an ADC-ordering question); each is about something the graph models. A rise means a rule loosened.
    expect(fired.length, fired.join("\n")).toBeLessThanOrEqual(Math.ceil(questions.length * 0.01));
  });
});

describe("through Ask OnCo's pipeline", () => {
  it("attaches the card beside an answer that is otherwise unchanged", async () => {
    const h = askHarness();
    const q = "T-DXd vs T-DM1 in HER2 breast cancer";
    const [plain, withCard] = await Promise.all([h.ask(q), h.ask(q, undefined, { reasoning: true })]);
    expect(plain.reasoning).toBeUndefined();
    expect(withCard.reasoning?.comparison?.relation).toBe("head-to-head");
    expect(withCard.sentences).toEqual(plain.sentences);
    expect(withCard.sources).toEqual(plain.sources);
    expect(withCard.confidence).toBe(plain.confidence);
  });

  it("leaves a question it has nothing to say about with no card at all", async () => {
    const h = askHarness();
    for (const q of ["What does 'triple-negative' mean in breast cancer?", "What is a PARP inhibitor?", "Which journals cover radiation oncology?"]) {
      const r = await h.ask(q, undefined, { reasoning: true });
      expect("reasoning" in r, q).toBe(false);
    }
  });
});

describe("the card as the reader sees it", () => {
  const html = (q: string, intent?: string) => renderToStaticMarkup(createElement(AskReasoningCard, { card: must(q, intent) }));

  it("shows certainty, the ledger, the head-to-head verdict and the open defeaters", () => {
    const out = html("T-DXd vs T-DM1 in HER2 breast cancer", "compare");
    expect(out).toContain("Structured evidence check");
    expect(out).toContain("Compared head to head");
    expect(out).toContain("Certainty: low");
    expect(out).toContain("How the certainty was reached");
    expect(out).toContain("DESTINY-Breast05");
    expect(out).toContain("This is not a recommendation");
  });

  it("says plainly that no comparison exists, and links the registry for a trial still running", () => {
    const out = html("capecitabine after pembrolizumab in TNBC");
    expect(out).toContain("No head-to-head comparison");
    expect(out).toContain("not evidence of a difference between them");
    expect(out).toContain('href="https://clinicaltrials.gov/study/NCT07869628"');
    expect(out).toContain('rel="noopener noreferrer"');
    expect(out).toContain("Not graded");
    expect(out).toMatch(/Searched: clinicaltrials\.gov on \d{4}-\d{2}-\d{2}/);
  });

  it("names the newest cut under a trial's claim", () => {
    const out = html("OlympiA overall survival");
    expect(out).toContain("Latest cut of OlympiA (2026, PMID 42636977)");
    expect(out).toContain("Imprecision");
  });
});

describe("Waves 6F and 6H: the six matcher and grounding defects", () => {
  const metastaticOnly = (phase?: string[]) => !!phase?.length && phase.every((v) => /metastatic|advanced/.test(v));
  const html = (card: ReasoningCard) => renderToStaticMarkup(createElement(AskReasoningCard, { card }));

  it("1. a metastatic claim never answers a question about early disease, pregnancy or fertility", () => {
    expect(ask("Is it safe to interrupt endocrine therapy to become pregnant after breast cancer?", "side-effects")).toBeUndefined();
    for (const q of [
      "Is it safe to interrupt endocrine therapy to become pregnant after breast cancer?",
      "Can I have a baby after early breast cancer and endocrine therapy?",
      "fertility after abemaciclib for early breast cancer",
      "endocrine therapy sequence after curative surgery for breast cancer",
      "abemaciclib early breast cancer",
    ]) {
      const card = ask(q);
      for (const c of [...(card?.claims ?? []), ...(card?.optionClaims ?? [])]) expect(metastaticOnly(c.phase), `${q} -> ${c.id}`).toBe(false);
      if (card?.comparison) expect(metastaticOnly(card.comparison.phase), q).toBe(false);
    }
  });

  it("2. a comparison card is never empty: olaparib against capecitabine shows what each option rests on", () => {
    const card = must("Olaparib versus capecitabine for BRCA-mutated residual breast cancer");
    expect(card.comparison).toMatchObject({ modelId: "tnbc-residual-adjuvant-decision", relation: "incomparable" });
    expect(card.claims.length + (card.optionClaims?.length ?? 0)).toBeGreaterThan(0);
    const sides = card.optionClaims!.map((c) => (c.core ?? c.drugs).includes("olaparib") ? "olaparib" : (c.core ?? c.drugs).includes("capecitabine") ? "capecitabine" : "?");
    expect(sides.sort()).toEqual(["capecitabine", "olaparib"]);
    // Each option's claim is about that option alone, in the post-neoadjuvant setting of the comparison.
    for (const c of card.optionClaims!) {
      expect(c.drugs.includes("olaparib") && c.drugs.includes("capecitabine"), c.id).toBe(false);
      expect(c.phase ?? ["post-neoadjuvant"], c.id).toContain("post-neoadjuvant");
    }
    const out = html(card);
    expect(out).toContain("Each option on its own");
    expect(out).toContain("not a comparison between them");
    // And across every pair of drugs any decision model holds, a card that rests on a comparison has something under it.
    for (const c of index.comparisons.slice(0, 200)) {
      const q = `${index.names[c.drugsA[0]] ?? c.drugsA[0]} versus ${index.names[c.drugsB[0]] ?? c.drugsB[0]}`;
      const got = ask(q, "compare");
      if (got?.comparison) {
        const said = got.claims.length + (got.optionClaims?.length ?? 0) + (got.comparison.untestedWarning?.claims.length ?? 0) + (got.comparison.safetyClaims?.length ?? 0) + got.comparison.headToHeadClaims.length;
        expect(said, q).toBeGreaterThan(0);
      }
    }
  });

  it("3. pathologic complete response and the neoadjuvant backbone never reach a residual-disease claim", () => {
    for (const q of [
      "Does pCR after neoadjuvant carboplatin improve survival in TNBC?",
      "pathologic complete response with pembrolizumab in triple negative breast cancer",
      "carboplatin neoadjuvant triple negative breast cancer survival",
      "anthracycline neoadjuvant chemotherapy survival in HER2 breast cancer",
      "Does adding carboplatin improve survival in triple-negative breast cancer?",
    ]) {
      for (const c of ask(q)?.claims ?? []) {
        expect(c.phase?.every((v) => v === "post-neoadjuvant") ?? false, `${q} -> ${c.id}`).toBe(false);
        expect(/\bresidual\b/i.test(c.statement) && !/complete response|\bpCR\b/i.test(c.statement), `${q} -> ${c.id}`).toBe(false);
      }
    }
    expect(ask("Does pCR after neoadjuvant carboplatin improve survival in TNBC?")!.claims.map((c) => c.id)).not.toContain("capecitabine-effect-carries-over-after-io");
    // The residual-disease question itself still reaches the residual-disease claims.
    expect(must("capecitabine after pembrolizumab in TNBC").claims[0].id).toBe("no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab");
  });

  it("4. a pair of options from two phases is not a choice: first-line ipilimumab-nivolumab, not the adjuvant option", () => {
    const card = must("nivolumab plus ipilimumab versus pembrolizumab plus axitinib in RCC", "compare");
    expect(card.comparison!.modelId).toBe("rcc-treatment-decision");
    expect([card.comparison!.labelA, card.comparison!.labelB].sort()).toEqual(["Nivolumab plus ipilimumab (CheckMate 214)", "Pembrolizumab plus axitinib (KEYNOTE-426)"]);
    expect(card.comparison!.crossPhase).toBeUndefined();
    expect(card.comparison!.phase).toEqual(["metastatic-first-line"]);
    // Asked as a sequence, the adjuvant option is the one meant.
    const seq = ask("pembrolizumab plus axitinib after adjuvant nivolumab in RCC");
    if (seq?.comparison) expect([seq.comparison.labelA, seq.comparison.labelB].join(" ")).toMatch(/Adjuvant nivolumab/);
    // No cross-phase pair is ever chosen without a word asking for a sequence.
    for (const c of index.comparisons.filter((x) => x.crossPhase)) {
      const q = `${c.drugsA.map((d) => index.names[d]).join(" plus ")} versus ${c.drugsB.map((d) => index.names[d]).join(" plus ")}`;
      expect(ask(q, "compare")?.comparison?.crossPhase, q).toBeUndefined();
    }
  });

  it("5. no internal id reaches the reader: notes name the trial, year and PMID, and the card cites trials and papers", () => {
    const resultIds = [...g.results.keys()];
    for (const c of index.claims.filter((x) => x.supersededNote)) {
      for (const rid of resultIds) expect(c.supersededNote!.includes(rid), `${c.id}: ${rid}`).toBe(false);
      expect(c.supersededNote!, c.id).toMatch(/^Cites the (\d{4} )?report/);
      expect(c.supersededNote!, c.id).toMatch(/PMID \d+/);
    }
    for (const q of ["ADAURA overall survival", "KATHERINE T-DM1", "CHAARTED overall survival", "T-DXd vs T-DM1 in HER2 breast cancer", "capecitabine after pembrolizumab in TNBC"]) {
      const card = must(q);
      const out = html(card);
      expect(out, q).not.toContain("<code>");
      for (const c of [...card.claims, ...card.questions]) expect(out.includes(`>${c.id}<`), `${q}: ${c.id}`).toBe(false);
      for (const rid of resultIds) expect(out.includes(rid), `${q}: ${rid}`).toBe(false);
    }
    const adaura = must("ADAURA overall survival");
    expect(adaura.supersessionNote).toContain("Cites the 2023 report of ADAURA (PMID 37272535), an earlier cut; the latest is the 2026 report (PMID 42732874).");
    const out = html(adaura);
    expect(out).toContain('href="/trials/adaura/"');
    expect(out).toContain('href="https://pubmed.ncbi.nlm.nih.gov/42732874/"');
  });

  it("6a. one drug, a cancer and what is asked of the evidence is enough; one drug and a cancer alone is not", () => {
    const ids = (q: string) => must(q).claims.map((c) => c.id);
    expect(ids("abemaciclib early breast cancer").every((id) => id.startsWith("hrpos-"))).toBe(true);
    expect(ids("abemaciclib early breast cancer")).toContain("hrpos-abemaciclib-idfs-node-positive");
    expect(ids("daratumumab survival myeloma")).toContain("mm-maia-os");
    expect(ids("temozolomide older glioblastoma")).toContain("gbm-perry-os");
    expect(ids("olaparib safe with radiotherapy")).toEqual(["olaparib-with-radiotherapy-skin"]);
    // Still silent: a drug and a cancer with nothing asked of them, and side-effect questions that share only "side effects".
    expect(ask("osimertinib in lung cancer")).toBeUndefined();
    expect(ask("If I do not carry a BRCA variant, is capecitabine an option for me, for how long, and what are the side effects?", "side-effects")).toBeUndefined();
    // "Card" is an ordinary word: an alert card is not the CARD trial, which is still reached by its own name.
    expect(ask("Which immune-related side effects should I watch for, which can be permanent, and what is on the alert card?", "side-effects")).toBeUndefined();
    expect(must("CARD trial cabazitaxel survival").matched.trials).toEqual(["card"]);
  });

  it("6b. a trial whose headline result a later cut replaced shows the head cut, and says when OnCo's summary is behind", () => {
    const expected: Array<[string, string, string]> = [
      ["ADAURA overall survival", "adaura", "HR 0.52 (95% CI 0.39 to 0.71)"],
      ["KATHERINE T-DM1", "katherine", "HR 0.54 (95% CI 0.44 to 0.66)"],
      ["CHAARTED overall survival", "chaarted", "HR 0.78 (95% CI 0.66 to 0.93)"],
      ["EV-302 survival", "ev-302", "HR 0.51 (95% CI 0.43 to 0.61)"],
    ];
    const corpus = graph() as unknown as ReasoningCorpus;
    const earlier = new Map([
      ["adaura", "OS HR 0.49."],
      ["katherine", "iDFS HR 0.50 and OS HR 0.66."],
      ["chaarted", "OS HR 0.61."],
      ["ev-302", "OS HR 0.47."],
    ]);
    const staleIndex = buildReasoningAskIndex(g, decisionModels, {
      kind: (kind) => corpus.kind(kind),
      get(id) {
        const entity = corpus.get(id);
        return entity && earlier.has(id) ? { ...entity, result: earlier.get(id) } : entity;
      },
    });
    const staleCard = (q: string) => matchReasoningForQuestion(q, [], staleIndex)!;
    for (const [q, trial, figure] of expected) {
      const current = must(q);
      const outcome = current.outcomes?.find((x) => x.trialId === trial);
      expect(outcome?.cuts.map((c) => c.figure), q).toContain(figure);
      expect(outcome?.updatedNote, q).toBeUndefined();
      expect(html(current), q).toContain(figure);
      expect(html(current), q).not.toContain("Updated data cut");

      const card = staleCard(q);
      const o = card.outcomes?.find((x) => x.trialId === trial);
      expect(o, q).toBeDefined();
      expect(o!.cuts.map((c) => c.figure), q).toContain(figure);
      expect(o!.updatedNote, q).toMatch(/^Updated data cut: OnCo's summary of /);
      const out = html(card);
      expect(out, q).toContain(figure);
      expect(out, q).toContain("Updated data cut");
    }
    expect(staleCard("ADAURA overall survival").outcomes![0].updatedNote).toBe("Updated data cut: OnCo's summary of ADAURA still quotes 0.49 (2023 report), where the latest cut gives overall survival HR 0.52 (95% CI 0.39 to 0.71) in 2026.");
    // Every outcome in the index is the engine's head cut, with what it replaced.
    for (const [trial, o] of Object.entries(index.outcomes ?? {}).concat(Object.entries(staleIndex.outcomes ?? {}))) {
      expect(o.cuts.some((c) => c.replaces?.length), trial).toBe(true);
      for (const s of o.stale ?? []) expect(o.cuts[s.head], trial).toBeDefined();
    }
  });
});
