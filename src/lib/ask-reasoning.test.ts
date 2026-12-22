import { beforeAll, describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { graph } from "./graph";
import { askHarness } from "./ask-harness";
import { regionDrugs } from "./ask-compose";
import { analyseQuestion } from "./ask-intent";
import { AskReasoningCard } from "@/components/AskReasoningCard";
import { buildReasoningAskIndex, splitReasoningIndex, type ReasoningCorpus } from "./reasoning/ask-reasoning-build";
import { realWorldCases } from "./reasoning/eval-real-world";
import {
  matchReasoningForQuestion, mergeReasoningShards, namedStrata, normalise, preparedTerms, scanTerms, selectReasoningShards, stratumCuesOf, tokensOf,
  type ReasoningAskIndex, type ReasoningCard, type ReasoningClaim,
} from "./ask-reasoning";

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
      const byId = new Map(m.options.map((o) => [o.id, o]));
      const phasesOf = (id: string) => {
        const o = byId.get(id)!;
        const list = Array.isArray(o.appliesTo) ? o.appliesTo : [o.appliesTo];
        const own = list.flatMap((x) => x.phase ?? []);
        return own.length ? own : (m.situation.phase ?? []);
      };
      const isCrossPhase = (a: string, b: string) => {
        const [pa, pb] = [phasesOf(a), phasesOf(b)];
        return pa.length > 0 && pb.length > 0 && !pa.some((v) => pb.includes(v));
      };
      for (const c of mine) {
        const key = (xs: string[]) => [...xs].sort().join("+");
        const drugsOf = (id: string) => byId.get(id)!.intervention.filter((x) => typeof x === "string" || x.kind === "drug").map((x) => (typeof x === "string" ? x : x.id));
        const matching = pairs.filter((p) => {
          if (Boolean(c.crossPhase) !== isCrossPhase(p.a, p.b)) return false;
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
      expect(card.claims[0].ongoingTrials, q).toEqual(["NCT07869628", "NCT05973864"]);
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
  it("prioritises updated trial effects for efficacy and keeps harms for safety", () => {
    const regimen = "first-line enfortumab vedotin plus pembrolizumab in EV-302";
    const effects = must(`How effective is ${regimen}?`).claims;
    expect(effects[0].headPmids).toContain("40460988");
    expect(effects.map(c => c.id)).toEqual(expect.arrayContaining(["uro-ev-os", "uro-ev-pfs"]));
    expect(must(`How safe is ${regimen}?`).claims[0].kind).toBe("safety");
  });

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
    expect(card.supersessionNote).not.toContain("36228963");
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
    expect(ask("Will pembrolizumab continue after surgery whatever the pathology shows, and is there a trial testing whether it can stop after a complete response?", "trials")).toBeUndefined();
    expect(must("RESPONSE trial ruxolitinib").matched.trials).toContain("response");
  });

  it("a single drug in a single setting is matched only when the question adds words the claim shares", () => {
    expect(ask("osimertinib in lung cancer")).toBeUndefined();
    expect(ask("Is six months of capecitabine tablets recommended for me, what does the evidence say it adds, and what are the side effects to watch for?", "side-effects")).toBeUndefined();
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
    // Seven of 720 at the time of writing (KEYNOTE-522 survival, DESTINY-Breast05, two first-line lung questions the graph holds an
    // absence claim for, VISION, melanoma at ten years, an ADC-ordering question); each names a drug or a trial the graph models, and
    // none is a procedure, a schedule or a biomarker asked about in the first person or as how it is done. A rise means a rule loosened.
    expect(fired.length, fired.join("\n")).toBeLessThanOrEqual(Math.ceil(questions.length * 0.01));
  });
});

describe("through Ask OnCo's pipeline", () => {
  it("distinguishes the US Tecentriq withdrawal in metastatic TNBC from the SCLC and EU listings", async () => {
    const h = askHarness();
    const lookup = (id: string) => h.index.entries.find(e => e.id === id);
    const breast = h.load("tnbc-metastatic")!;
    expect(regionDrugs(breast, lookup, "US").map(d => d.id)).not.toContain("atezolizumab");
    expect(regionDrugs(breast, lookup, "EU").map(d => d.id)).toContain("atezolizumab");
    const answer = await h.ask("Is atezolizumab with nab-paclitaxel approved in the US for PD-L1-positive metastatic triple-negative breast cancer?");
    expect(answer.sentences.some(s => /FDA.*2021-10-06.*withdrawal.*atezolizumab.*nab-paclitaxel.*PD-L1-positive triple-negative breast cancer/i.test(s.text))).toBe(true);
    expect(answer.readMore.some(r => r.href.endsWith("/withdrawn-cancer-accelerated-approvals"))).toBe(true);
    const lung = await h.ask("Is atezolizumab approved in the US for small cell lung cancer?");
    expect(lung.sentences.some(s => /products for small.cell lung cancer approved.*FDA.*atezolizumab/i.test(s.text))).toBe(true);
  });

  it("removes only the withdrawn US urothelial indication for sacituzumab govitecan", async () => {
    const h = askHarness();
    const lookup = (id: string) => h.index.entries.find(e => e.id === id);
    const products = (cancer: string) => regionDrugs(h.load(cancer)!, lookup, "US").map(d => d.id);
    expect(products("urothelial")).not.toContain("sacituzumab-govitecan");
    expect(products("tnbc")).toContain("sacituzumab-govitecan");

    const uro = await h.ask("Is sacituzumab govitecan approved in the US for urothelial cancer?");
    expect(uro.sentences.map(s => s.text)).toEqual([
      expect.stringMatching(/FDA.*2024-11-22.*withdrew.*sacituzumab govitecan.*urothelial cancer/i),
    ]);
    expect(uro.readMore.some(r => r.href.endsWith("sacituzumab-govitecan-advanced-urothelial-cancer"))).toBe(true);
    const breast = await h.ask("Is sacituzumab govitecan approved in the US for triple-negative breast cancer?");
    expect(breast.sentences.some(s => /TNBC approved.*FDA.*sacituzumab govitecan/i.test(s.text))).toBe(true);
    const cll = await h.ask("Is ibrutinib approved in the US for CLL?");
    expect(cll.sentences.some(s => /ibrutinib is FDA approved.*CLL/i.test(s.text))).toBe(true);
  });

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
    // POSITIVE (Wave 10H) now models endocrine interruption for pregnancy in early HR+ breast cancer — it must never surface a metastatic claim.
    const pos = ask("Is it safe to interrupt endocrine therapy to become pregnant after breast cancer?", "side-effects");
    for (const c of [...(pos?.claims ?? []), ...(pos?.optionClaims ?? [])]) expect(metastaticOnly(c.phase), c.id).toBe(false);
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
    // Index result IDs by 4-character prefix so exact substring detection is O(|text|) instead of O(|text| * |resultIds|).
    const byPrefix = new Map<string, string[]>();
    const shortIds: string[] = [];
    for (const rid of resultIds) {
      if (rid.length < 4) { shortIds.push(rid); continue; }
      const k = rid.slice(0, 4);
      let bucket = byPrefix.get(k);
      if (!bucket) { bucket = []; byPrefix.set(k, bucket); }
      bucket.push(rid);
    }
    const findLeakedId = (text: string): string | undefined => {
      for (const rid of shortIds) if (text.includes(rid)) return rid;
      const checked = new Set<string>();
      for (let i = 0; i <= text.length - 4; i++) {
        const k = text.slice(i, i + 4);
        if (checked.has(k)) continue;
        checked.add(k);
        const bucket = byPrefix.get(k);
        if (!bucket) continue;
        for (const rid of bucket) if (text.includes(rid)) return rid;
      }
      return undefined;
    };
    for (const c of index.claims.filter((x) => x.supersededNote)) {
      const leaked = findLeakedId(c.supersededNote!);
      expect(leaked, `${c.id}: ${leaked}`).toBeUndefined();
      expect(c.supersededNote!, c.id).toMatch(/^Cites the (\d{4} )?report/);
      expect(c.supersededNote!, c.id).toMatch(/PMID \d+/);
    }
    for (const q of ["ADAURA overall survival", "KATHERINE T-DM1", "CHAARTED overall survival", "T-DXd vs T-DM1 in HER2 breast cancer", "capecitabine after pembrolizumab in TNBC"]) {
      const card = must(q);
      const out = html(card);
      expect(out, q).not.toContain("<code>");
      for (const c of [...card.claims, ...card.questions]) expect(out.includes(`>${c.id}<`), `${q}: ${c.id}`).toBe(false);
      const leaked = findLeakedId(out);
      expect(leaked, `${q}: ${leaked}`).toBeUndefined();
    }
    const adaura = must("ADAURA overall survival");
    expect(adaura.supersessionNote).toContain("Cites the 2023 report of ADAURA (PMID 37272535), an earlier cut; the latest is the 2026 report (PMID 42732874).");
    const out = html(adaura);
    expect(out).toContain('href="/trials/adaura/"');
    expect(out).toContain('href="https://pubmed.ncbi.nlm.nih.gov/42732874/"');
  });

  it("6a. one drug, a cancer and what is asked of the evidence is enough; one drug and a cancer alone is not", () => {
    const ids = (q: string) => must(q).claims.map((c) => c.id);
    expect(must("abemaciclib early breast cancer").claims.every((c) => c.cancer === "breast-cancer" && c.drugs.includes("abemaciclib") && !(c.phase?.length && c.phase.every((v) => /metastatic|advanced/.test(v))))).toBe(true);
    expect(ids("abemaciclib early breast cancer")).toContain("hrpos-abemaciclib-idfs-node-positive");
    expect(ids("daratumumab survival myeloma")).toContain("mm-maia-os");
    expect(ids("temozolomide older glioblastoma")).toContain("gbm-perry-os");
    // S1706 also reports chest-region and gastrointestinal events. Keep dermatitis first,
    // and check every additional harm against the intervention the graph actually studied.
    const harms = must("olaparib safe with radiotherapy").claims;
    expect(harms[0].id).toBe("olaparib-with-radiotherapy-skin");
    for (const c of harms) {
      expect(c.kind, c.id).toBe("safety");
      expect(g.claims.get(c.id)!.intervention, c.id).toEqual(expect.arrayContaining([
        "olaparib", expect.objectContaining({ kind: "radiotherapy" }),
      ]));
    }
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

describe("Wave 9C: procedures, schedules and biomarkers, with no drug and no trial named", () => {
  const cites = (card: ReasoningCard) => [...card.claims, ...(card.optionClaims ?? [])].flatMap((c) => c.headPmids);

  it("answers a question that names a cancer, a procedure and what is asked of the evidence from the claims about that procedure", () => {
    const nsm = must("Has nipple-sparing been randomized against skin-sparing mastectomy for breast cancer?");
    expect(nsm.claims[0]).toMatchObject({ id: "mst-no-direct-trial", kind: "absence" });
    expect(nsm.matched.topics).toEqual(expect.arrayContaining(["nipple-sparing-mastectomy", "skin-sparing-mastectomy"]));
    expect(cites(must("Does contralateral prophylactic mastectomy reduce breast cancer mortality?"))).toContain("39052262");
    expect(cites(must("Does a tumour-bed boost reduce local recurrence after breast conservation?"))).toContain("25500422");
    expect(cites(must("Can radiation after mastectomy be omitted after nodes clear with chemotherapy?"))).toContain("40466065");
    expect(must("Can axillary dissection be omitted with positive nodes after neoadjuvant chemotherapy?").ongoingTrials).toContain("NCT01901094");
    expect(cites(must("Does intensive imaging after breast cancer treatment improve survival in GIVIO?"))).toContain("8182811");
    expect(must("Is ctDNA-guided intensive surveillance being tested after early breast cancer?").ongoingTrials).toContain("NCT05658172");
    expect(cites(must("Does positive ctDNA after treatment predict recurrence in residual TNBC?"))).toContain("36878909");
    // Names no cancer: the topic belongs to one cancer alone in the graph, so that is the cancer.
    expect(must("Does breast conservation with radiotherapy affect survival in young BRCA carriers?").matched.cancers).toEqual(["breast-cancer"]);
    for (const q of ["Can axillary dissection be omitted with positive nodes after neoadjuvant chemotherapy?", "Does a tumour-bed boost reduce local recurrence after breast conservation?"]) {
      expect(must(q).matched.cancers, q).toEqual(["breast-cancer"]);
    }
  });

  it("reaches other cancers by the same route", () => {
    expect(must("Does CAR-T improve survival in relapsed DLBCL?").claims.every((c) => c.cancer === "dlbcl")).toBe(true);
    expect(must("Do tumour treating fields improve survival in glioblastoma?").claims.every((c) => c.cancer === "glioblastoma")).toBe(true);
    expect(must("Does mohs surgery reduce recurrence of basal cell carcinoma?").claims.every((c) => c.cancer === "basal-cell-carcinoma")).toBe(true);
    expect(must("Does CAR-T improve survival in relapsed myeloma?").claims.every((c) => c.cancer === "multiple-myeloma")).toBe(true);
  });

  it("says nothing to every negative control of the real-world benchmark, and to how a thing is done, fitted or scored", () => {
    const controls = realWorldCases.flatMap((c) => c.ask.filter((a) => a.expect === "silent").map((a) => a.q));
    expect(controls.length).toBe(15);
    for (const q of controls) expect(ask(q), q).toBeUndefined();
    for (const q of [
      "How are frozen oocytes stored during breast cancer treatment?",
      "How is a surgical bra fitted after mastectomy for breast cancer?",
      "How is ctDNA collected in breast cancer?",
      "How is sentinel node biopsy performed in breast cancer?",
      "What is nipple-sparing mastectomy in breast cancer?",
    ]) expect(ask(q), q).toBeUndefined();
  });

  it("says nothing when a topic is named without a cancer (and the topic belongs to several), without a question about evidence, in the first person, or about a study the graph has never heard of", () => {
    expect(ask("Does ctDNA predict recurrence?")).toBeUndefined();
    expect(ask("nipple-sparing mastectomy in breast cancer")).toBeUndefined();
    expect(ask("Am I suitable for breast-conserving surgery, and is it as safe for me as a mastectomy?")).toBeUndefined();
    expect(ask("If I choose watch and wait, exactly how often will I be examined and scanned?")).toBeUndefined();
    // An unmodeled trial name (ATEMPT 2.0 is in no claim) must not be answered by unrelated ctDNA claims.
    expect(ask("Did acting on ctDNA in ATEMPT 2.0 improve outcomes in TNBC?")).toBeUndefined();
    // "boost" is a radiotherapy boost only beside the words for radiotherapy.
    expect(ask("Does vitamin D boost survival in breast cancer?")).toBeUndefined();
    // Two topics, no claim about both (nipple-sparing mastectomy and ctDNA): not answered by a claim about only one.
    expect(ask("Does nipple-sparing mastectomy affect ctDNA clearance in breast cancer?")).toBeUndefined();
  });

  it("every claim shown for a topic carries that topic, or one of its family", () => {
    for (const q of ["Does contralateral prophylactic mastectomy reduce breast cancer mortality?", "How close to the nipple can a tumour be for nipple-sparing mastectomy?", "Does CAR-T improve survival in relapsed DLBCL?"]) {
      const card = must(q);
      for (const c of card.claims) expect(c.topics?.length, `${q} -> ${c.id}`).toBeGreaterThan(0);
    }
    // A topic is a term of the index only when a claim carries it; and every cancer a topic names holds a claim that carries it.
    for (const [topic, cancers] of Object.entries(index.topicCancers ?? {})) {
      for (const cancer of cancers) expect(index.claims.some((c) => c.cancer === cancer && c.topics?.includes(topic)), `${topic} ${cancer}`).toBe(true);
      expect(index.terms.some((t) => t[1] === "topic" && t[2] === topic), topic).toBe(true);
    }
  });
});

describe("Wave 9C: a named trial, a choice between drugs, and what an absence claim may crowd out", () => {
  it("a question that names a trial gets that trial's own claims, and two named trials each get theirs", () => {
    for (const [q, trial] of [["NADINA melanoma", "nadina"], ["FAST-Forward", "fast-forward"], ["POLARIX", "polarix"], ["NIAGARA", "niagara"], ["DREAMseq", "dreamseq"]] as const) {
      const card = must(q);
      for (const c of card.claims) expect(c.trials, `${q} -> ${c.id}`).toContain(trial);
    }
    const two = must("CheckMate 214 vs CheckMate 9ER in RCC");
    expect(two.matched.trials.sort()).toEqual(["checkmate-214", "checkmate-9er"]);
    for (const t of ["checkmate-214", "checkmate-9er"]) expect(two.claims.some((c) => c.trials.includes(t)), t).toBe(true);
  });

  it("two drugs with no trial between them: the absence claim, and what each rests on, not three absence claims", () => {
    const card = must("What did NALIRIFOX vs FOLFIRINOX show?");
    expect(card.claims.map((c) => c.id)).toContain("panc-no-triplet-comparison");
    expect(card.optionClaims?.length).toBeGreaterThan(0);
    expect(card.optionClaims!.every((c) => c.kind !== "absence")).toBe(true);
    for (const c of index.comparisons.slice(0, 200)) {
      const q = `${index.names[c.drugsA[0]] ?? c.drugsA[0]} versus ${index.names[c.drugsB[0]] ?? c.drugsB[0]}`;
      const got = ask(q, "compare");
      if (got && got.claims.length >= 3 && !got.claims.some((x) => x.kind !== "absence")) expect(got.optionClaims?.length ?? 0, q).toBeGreaterThan(0);
    }
  });

  it("\"or\" joins two drugs of one comparison into a choice when a cancer is named or the question asks which", () => {
    expect(must("lorlatinib or alectinib in ALK NSCLC").comparison?.modelId).toBe("metastatic-nsclc-1l-decision");
    expect(must("Which is better, lorlatinib or alectinib?").comparison).toBeDefined();
    expect(ask("lorlatinib or alectinib")).toBeUndefined();
    expect(ask("Will I have a DPD blood test before fluorouracil or capecitabine?")).toBeUndefined();
    const three = must("Capecitabine or pembrolizumab or olaparib after surgery for residual TNBC: what is the evidence?");
    expect(three.optionClaims!.map((c) => (c.core ?? c.drugs)[0]).sort()).toEqual(expect.arrayContaining(["capecitabine", "olaparib"]));
  });

  it("a neoadjuvant regimen is answered from the claims before surgery, and quality of life only when asked for", () => {
    const card = must("Can carboplatin and docetaxel plus pembrolizumab replace KEYNOTE-522 for TNBC?");
    // The trial is what the regimen is measured against; its own claims about one of the drugs do not answer the question, and the
    // claims that give the regimen asked about (the absence of a randomised trial, the single-arm trial of it) do.
    for (const c of card.claims) expect(["carboplatin", "docetaxel", "pembrolizumab"].filter((d) => c.drugs.includes(d)).length, c.id).toBeGreaterThanOrEqual(2);
    expect(card.claims.some((c) => /quality of life|patient[- ]reported/i.test(c.statement))).toBe(false);
  });
});

describe("Wave 9C: the index cut by cancer", () => {
  let cut: ReturnType<typeof splitReasoningIndex>;
  beforeAll(() => { cut = splitReasoningIndex({ ...index, built: "2026-12-11T00:00:00.000Z" }); });

  it("holds every claim and comparison once, in the shard of its cancer, and every shard survives JSON unchanged", () => {
    const { manifest, shards } = cut;
    expect(Object.keys(shards).sort()).toEqual(Object.keys(manifest.shards).sort());
    expect(Object.values(shards).reduce((n, s) => n + s.claims.length, 0)).toBe(index.claims.length);
    expect(Object.values(shards).reduce((n, s) => n + s.comparisons.length, 0)).toBe(index.comparisons.length);
    for (const [cancer, shard] of Object.entries(shards)) {
      expect(JSON.parse(JSON.stringify(shard)), cancer).toEqual(shard);
      expect(shard.claims.every((c) => c.cancer === cancer) && shard.comparisons.every((c) => c.cancer === cancer), cancer).toBe(true);
      expect(manifest.shards[cancer]).toMatchObject({ file: `${cancer}.json`, claims: shard.claims.length, comparisons: shard.comparisons.length });
    }
    expect(JSON.parse(JSON.stringify(manifest))).toEqual(manifest);
  });

  it("puts back together as the index it was cut from, however the shards arrive", () => {
    const { manifest, shards } = cut;
    const whole = { ...index, built: "2026-12-11T00:00:00.000Z" };
    expect(mergeReasoningShards(manifest, Object.values(shards))).toEqual(whole);
    expect(mergeReasoningShards(manifest, Object.values(shards).reverse())).toEqual(whole);
    // The manifest alone is light: terms, classes and the map, no claims.
    expect(JSON.stringify(manifest).length).toBeLessThan(JSON.stringify(index).length / 3);
  });

  it("gives the question the card the whole index gives, from only the shards it names", () => {
    const { manifest, shards } = cut;
    const partial = new Map<string, ReasoningAskIndex>();
    const viaShards = (q: string, named: string[] = []) => {
      const wanted = selectReasoningShards(q, named, manifest);
      const key = wanted.join(",");
      if (!partial.has(key)) partial.set(key, mergeReasoningShards(manifest, wanted.map((c) => shards[c])));
      return { wanted, card: matchReasoningForQuestion(q, named, partial.get(key)!) };
    };
    const questions = [
      ...realWorldCases.flatMap((c) => c.ask.map((a) => a.q)),
      "T-DXd vs T-DM1 in HER2 breast cancer", "OlympiA overall survival", "ADAURA overall survival", "KATHERINE T-DM1", "CHAARTED overall survival",
      "What did NALIRIFOX vs FOLFIRINOX show?", "CheckMate 214 vs CheckMate 9ER in RCC", "NADINA melanoma", "lorlatinib or alectinib in ALK NSCLC",
      "Does CAR-T improve survival in relapsed DLBCL?", "Do tumour treating fields improve survival in glioblastoma?", "olaparib safe with radiotherapy",
      "daratumumab survival myeloma", "temozolomide older glioblastoma", "osimertinib in lung cancer", "Is there a trial of capecitabine after pembrolizumab?",
      "Does mohs surgery reduce recurrence of basal cell carcinoma?", "Does CAR-T improve survival in relapsed myeloma?",
    ];
    let fewer = 0;
    for (const q of questions) {
      const { wanted, card } = viaShards(q);
      expect(card, q).toEqual(matchReasoningForQuestion(q, [], index));
      if (wanted.length < Object.keys(shards).length) fewer++;
    }
    // Most questions need a shard or two, not all sixteen.
    expect(fewer).toBeGreaterThan(questions.length * 0.8);
    const sizes = Object.values(manifest.shards).map((s) => s.claims);
    expect(Math.max(...sizes)).toBeLessThan(index.claims.length);
  });

  it("is the same for the curated Ask questions: no card appears, and none changes, when only the shards are read", async () => {
    const h = askHarness();
    const questions = [...new Set(h.index.pairs.map((p) => p.q))].filter((_, i) => i % 5 === 0);
    const { manifest, shards } = cut;
    const partial = new Map<string, ReasoningAskIndex>();
    for (const q of questions) {
      const a = analyseQuestion(q, h.index);
      const named = a.entities.filter((r) => r.strong).map((r) => r.entry.id);
      const wanted = selectReasoningShards(q, named, manifest);
      const key = wanted.join(",");
      if (!partial.has(key)) partial.set(key, mergeReasoningShards(manifest, wanted.map((c) => shards[c])));
      expect(matchReasoningForQuestion(q, named, partial.get(key)!, { intent: a.intent }), q).toEqual(matchReasoningForQuestion(q, named, index, { intent: a.intent }));
    }
  });
});

describe("the population a question names", () => {
  // Claims reduced to what the cues are made from: their strata and the drugs they name.
  const stub = (strata: Record<string, string[]>, drugs: string[] = []) => ({ strata, drugs } as unknown as ReasoningClaim);
  const cues = stratumCuesOf([
    stub({ pdl1TumourCells: ["below-1"] }), stub({ pdl1TumourCells: ["1-to-49", "50-or-more"] }),
    stub({ nsclcHistology: ["non-squamous"] }), stub({ nsclcHistology: ["squamous"] }),
    stub({ hrdStatus: ["hrd-positive"] }), stub({ hrdStatus: ["hrd-negative"] }), stub({ tumourBrca: ["wild-type"] }), stub({ esr1Mutation: ["wild-type"] }),
    stub({ gbmAgeGroup: ["65-or-older"] }), stub({ gbmAgeGroup: ["under-65"] }), stub({ metastaticVolume: ["high"] }), stub({ metastaticVolume: ["low"] }),
    stub({ imdcRisk: ["favorable", "intermediate", "poor"] }), stub({ neoadjuvantImmunotherapy: ["not-given"] }),
    stub({ concurrentSystemicRt: ["capecitabine"] }, ["capecitabine"]), stub({ breastRtField: ["regional-nodal"] }),
  ]);
  const named = (q: string, intervention: string[] = []) => Object.fromEntries([...namedStrata(q, cues, intervention)].map(([d, v]) => [d, [...v].sort()]));

  it("reads a stratum from its own words, in any of the ways a question writes it", () => {
    expect(named("How did nivolumab and ipilimumab perform below 1% PD-L1?")).toEqual({ pdl1TumourCells: ["below-1"] });
    expect(named("pembrolizumab in PD-L1 <1% disease")).toEqual({ pdl1TumourCells: ["below-1"] });
    expect(named("pembrolizumab for PD-L1 ≥50%")).toEqual({ pdl1TumourCells: ["50-or-more"] });
    expect(named("first-line pembrolizumab in nonsquamous NSCLC")).toEqual({ nsclcHistology: ["non-squamous"] });
    expect(named("first-line pembrolizumab in non-squamous NSCLC")).toEqual({ nsclcHistology: ["non-squamous"] });
    expect(named("olaparib in HRD-positive ovarian cancer")).toEqual({ hrdStatus: ["hrd-positive"] });
    expect(named("olaparib in HRD+ ovarian cancer")).toEqual({ hrdStatus: ["hrd-positive"] });
    expect(named("temozolomide for older people with glioblastoma")).toEqual({ gbmAgeGroup: ["65-or-older"] });
    expect(named("temozolomide for elderly patients with glioblastoma")).toEqual({ gbmAgeGroup: ["65-or-older"] });
    expect(named("temozolomide for younger adults with glioblastoma")).toEqual({ gbmAgeGroup: ["under-65"] });
    expect(named("Did nivolumab help favourable-risk RCC?")).toEqual({ imdcRisk: ["favorable"] });
    expect(named("capecitabine in residual TNBC without immunotherapy")).toEqual({ neoadjuvantImmunotherapy: ["not-given"] });
  });

  it("names nothing when the question says nothing about the people", () => {
    for (const q of ["Did darolutamide improve survival with docetaxel in ARASENS?", "How did nivolumab plus ipilimumab compare with sunitinib in CheckMate 214?", "What did PAOLA-1 find?", ""]) {
      expect(named(q), q).toEqual({});
    }
  });

  it("needs the dimension named beside a generic value, and reads no stratum inside what the question gives", () => {
    // "high" and "wild type" are in other questions' words; they name a stratum only beside "volume" or the gene.
    expect(named("high dose chemotherapy in prostate cancer")).toEqual({});
    expect(named("high-volume disease")).toEqual({ metastaticVolume: ["high"] });
    expect(named("low volume metastatic disease")).toEqual({ metastaticVolume: ["low"] });
    expect(named("EGFR wild type NSCLC")).toEqual({});
    expect(named("BRCA wild-type ovarian cancer")).toEqual({ tumourBrca: ["wild-type"] });
    expect(named("ESR1 wild type breast cancer")).toEqual({ esr1Mutation: ["wild-type"] });
    // A drug is the intervention, not the people; a procedure the question asks about is not their field of treatment.
    expect(named("adding capecitabine to radiotherapy")).toEqual({});
    expect(named("regional nodal irradiation", [" regional nodal irradiation "])).toEqual({});
    expect(named("regional nodal disease")).toEqual({ breastRtField: ["regional-nodal"] });
  });

  it("indexes the strata of every claim from the graph's own situation, and nothing else", () => {
    for (const c of index.claims) {
      const sit = g.claims.get(c.id)!.situation as Record<string, unknown>;
      for (const [d, values] of Object.entries(c.strata ?? {})) {
        expect(["cancer", "phase", "receptorStatus"], c.id).not.toContain(d);
        expect(values, `${c.id} ${d}`).toEqual(sit[d]);
      }
      for (const [d, v] of Object.entries(sit)) if (!["cancer", "phase", "receptorStatus"].includes(d) && Array.isArray(v) && v.length) expect(c.strata?.[d], `${c.id} ${d}`).toEqual(v);
    }
    expect(index.claims.filter((c) => c.strata).length).toBeGreaterThan(index.claims.length / 2);
  });

  const ids = (cs: ReasoningClaim[] | undefined) => (cs ?? []).map((c) => c.id);

  it("shows the claims of the stratum asked about and none of another", () => {
    const low = must("How did nivolumab and ipilimumab perform below 1% PD-L1 in CheckMate 227?");
    expect(ids(low.claims)).toContain("mnsclc-checkmate-227-negative");
    expect(ids(low.claims)).not.toContain("mnsclc-checkmate-227-positive");
  });

  it("answers a question about one of a trial's two names with the claims that carry that name", () => {
    const card = must("What is the survival evidence for first-line pembrolizumab in nonsquamous NSCLC from KEYNOTE-189?");
    expect(ids(card.claims)).toContain("mnsclc-keynote-189-os");
    expect(ids(card.claims)).not.toContain("mnsclc-keynote-024-os");
    expect(ids(card.claims)).not.toContain("mnsclc-keynote-407-os");
    expect(card.matched.trials).toContain("keynote-024-189");
    // The other name of the record is the other claims.
    expect(ids(must("What is the survival evidence for pembrolizumab in KEYNOTE-024?").claims)).toContain("mnsclc-keynote-024-os");
  });

  it("sets a subgroup aside in favour of the result for the whole trial, unless the question names the subgroup", () => {
    const whole = must("Did darolutamide improve survival with docetaxel in ARASENS?");
    expect(ids(whole.claims)).toContain("mprost-arasens-os");
    expect(ids(whole.claims)).not.toContain("mprost-arasens-low-volume");
    expect(ids(whole.claims)).not.toContain("mprost-arasens-high-volume");
    expect(ids(whole.otherPopulations)).toEqual(expect.arrayContaining(["mprost-arasens-high-volume", "mprost-arasens-low-volume"]));
    const high = must("Did darolutamide improve survival with docetaxel in ARASENS for high-volume disease?");
    expect(ids(high.claims)).toContain("mprost-arasens-high-volume");
    expect(ids(high.claims)).not.toContain("mprost-arasens-low-volume");
    // The same for MGMT and age in CE.6, once the trial is found under the name it is written with.
    const ce6 = must("How did temozolomide with short-course radiation affect survival for older people with glioblastoma in CE.6?");
    expect(ids(ce6.claims)).not.toContain("gbm-perry-u");
  });

  it("keeps of two strata of one trial the one with the better evidence, and says where the other went", () => {
    const card = must("How did nivolumab plus ipilimumab compare with sunitinib in CheckMate 214?");
    expect(ids(card.claims)).toContain("rcc-1l-nivolumab-ipilimumab-os-intermediate-poor");
    expect(ids(card.claims)).not.toContain("rcc-1l-nivolumab-ipilimumab-os-favorable");
    expect(ids(card.otherPopulations)).toContain("rcc-1l-nivolumab-ipilimumab-os-favorable");
    // An open question about the stratum set aside is not asked of the card.
    expect(ids(card.questions)).not.toContain("rcc-no-favorable-risk-only-survival-trial");
    // Named, the stratum is the card.
    const fav = must("How did nivolumab plus ipilimumab compare with sunitinib in favourable-risk RCC in CheckMate 214?");
    expect(ids(fav.claims)).toContain("rcc-1l-nivolumab-ipilimumab-os-favorable");
    expect(ids(fav.claims)).not.toContain("rcc-1l-nivolumab-ipilimumab-os-intermediate-poor");
  });

  it("asks no open question about a subgroup the card set aside", () => {
    const card = must("What did PAOLA-1 find for olaparib with bevacizumab in HRD-positive ovarian cancer?");
    expect(ids(card.claims)).toContain("ovarian-paola-os-hrd");
    expect(ids(card.questions)).not.toContain("ovarian-no-add-bev-to-ola");
  });

  it("tells one phase of a trial's story unless the question asks for another", () => {
    const card = must("What did OPRA find about organ preservation in rectal cancer?");
    expect(card.claims.length).toBeGreaterThan(0);
    for (const c of card.claims) expect(c.phase, c.id).not.toContain("post-neoadjuvant");
    expect(ids(card.otherPopulations)).toContain("rectal-opra-regrowth");
  });

  it("finds a trial written as one word with its number, and in a question that names drugs the trial does not give", () => {
    expect(ids(must("Did maintenance olaparib improve overall survival in SOLO1?").claims)).toContain("ovarian-solo-os");
    const replace = must("Can carboplatin and docetaxel plus pembrolizumab replace KEYNOTE-522 for TNBC?");
    expect(replace.claims.flatMap((c) => c.headPmids)).toContain("37991778");
  });

  it("does not show a claim about another regimen beside a question about one drug", () => {
    const card = must("What is the risk of long-term immune toxicity from pembrolizumab in early TNBC?");
    for (const c of card.claims) expect(c.core ?? c.drugs, c.id).not.toContain("capecitabine");
  });
});

describe("narrowing never hides the answer", () => {
  it("keeps outcome and no-trial claims when a safety question is about leaving a treatment out", () => {
    const rt = must("Is it safe to skip radiotherapy after lumpectomy for breast cancer?");
    expect(rt.claims.map((c) => c.kind)).toContain("absence");
    const axilla = must("Is it safe to omit axillary dissection in breast cancer?");
    expect(claim(axilla, "p66-rt-dissection-lr")).toBeDefined();
  });

  it("does not read a named ...-free survival as overall survival", () => {
    const card = must("What was metastasis-free survival in ARAMIS?");
    expect(card.claims.flatMap((c) => c.endpoints)).toContain("distant-disease-free-survival");
  });
});
