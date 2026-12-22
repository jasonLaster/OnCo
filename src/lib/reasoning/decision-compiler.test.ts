import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels, namedSlices, reasoningSlices } from "@/data/reasoning";
import { AUDITED_DECISION_TOOLS, CLASSIC_DECISION_TOOLS, COMPILED_DECISION_TOOLS, DECISION_TOOLS, HAND_WRITTEN_DECISION_TOOLS, answerAt, answerSpace, clientTool, decideClient, enumerateAnswers, incomparableShown, toolById, type Answers, type DecisionTool } from "@/lib/decision-tools";
import { COMPILED_MODEL_IDS, compiledToolConfig } from "@/lib/compiled-decision-tools";
import { allowedNumbers, statementNumbers } from "./argument";
import { evaluateDecision, optionSituations } from "./decision";
import {
  EXHAUSTIVE_LIMIT, GAP_CARD_ID, bindingModel, bindingOptions, buildCardEvidenceMeta, compiledModelIds, compileDecisionModelToTool, distinguishingDimensions, incomparablePairs, lineageHref, priorDrugsFor, priorsMet,
  situationFor, toolInputs, type CompiledCardBinding, type CompileConfig, type CompiledQuestion,
} from "./decision-compiler";
import { compareOptions, gradeClaim, validatePlan } from "./reasoner";
import { contraindicationAlertsFor, safetyRegimens } from "./patient-safety";
import { DIMENSIONS } from "./situation";
import { TOOL_ADAPTERS } from "./tool-differential";

/**
 * The decision compiler (decision-compiler.ts) is held to three promises.
 *
 *  1. Every card on every aid, hand-written or compiled, gets an evidence record that points only at things that
 *     exist: claims in the graph, papers with results in the corpus, open defeaters, registry ids.
 *  2. A compiled aid is a decision aid like the others: every combination of answers shows at least one card, every
 *     card is reachable, every option card quotes the cited papers word for word, and no card prints a number that the
 *     claims under it do not carry.
 *  3. What it shows is the model's eligibility rule, not a new one: an option is shown exactly when
 *     `evaluateDecision` does not rule it out and its prerequisites can be met, and the browser's copy of the rule
 *     agrees with the server on every combination of answers.
 */

const g = argumentGraph();
const modelOf = (t: DecisionTool) => decisionModels.find((m) => m.id === t.compiled?.model);
/** Every model a compiled aid reads, primary first: one, or several for an aid compiled from several (G4). */
const modelsOf = (t: DecisionTool) => (t.compiled ? compiledModelIds(t.compiled).map((id) => decisionModels.find((m) => m.id === id)!) : []);
// As the page reads it: a tool compiled with card specs passes its bindings, and one compiled from several models all of them.
const metaFor = (t: DecisionTool) => buildCardEvidenceMeta(g, t.id, t.cards.map((c) => c.id), t.compiled ? modelsOf(t) : undefined, t.compiled?.cards);
/**
 * The compiled aids whose cards are the model's options, one each. An aid compiled with card specs (facets, companions,
 * cards naming their own claims) is held to the same rule card by card in decision-compiler-batch2.test.ts and to the
 * hand-written aid it replaced in src/data/decision-tools/<id>.test.ts.
 */
const OPTION_TOOLS = COMPILED_DECISION_TOOLS.filter((t) => !compiledToolConfig(t.id)!.cards);

// An option aid can derive a single clinical setting from several answers (e.g. C-POST).
// Evaluate the resulting situation independently of the browser's compiled lookup table.
function patientFor(model: (typeof decisionModels)[number], config: CompileConfig, a: Answers) {
  const patient = situationFor(model, config.questions, a);
  for (const d of config.derived ?? []) {
    const value = d.derive(Object.fromEntries(d.from.map(id => [id, a[id]])));
    Object.assign(patient, d.answers.find(x => x.value === value)!.set);
  }
  return patient;
}

const pmids = new Set([...g.results.values()].map((r) => r.pmid));
const tierRank = (t: string) => ["high", "moderate", "low", "very-low", "untested"].indexOf(t);

/**
 * The answers a test walks for a tool: every combination when there are few enough to enumerate, and otherwise an even
 * stride through them plus each card's witness, so a tool compiled from a model with many dimensions is still checked
 * on every card without building millions of combinations.
 */
const SAMPLE = 4_000;
function answersOf(t: DecisionTool): Answers[] {
  const space = answerSpace(t);
  if (space <= EXHAUSTIVE_LIMIT) return enumerateAnswers(t);
  const step = Math.max(1, Math.floor(space / SAMPLE));
  const out: Answers[] = [];
  for (let i = 0; i < space; i += step) out.push(answerAt(t, i));
  return [...out, ...Object.values(t.compiled?.witnesses ?? {})];
}

describe("decision compiler: card evidence", () => {
  it("covers every card of all nine hand-written aids with no dangling claim, paper, defeater or trial", () => {
    expect(HAND_WRITTEN_DECISION_TOOLS).toHaveLength(9);
    let traced = 0, papers = 0, caveats = 0;
    for (const t of HAND_WRITTEN_DECISION_TOOLS) {
      const meta = metaFor(t);
      expect(Object.keys(meta).sort(), t.id).toEqual(t.cards.map((c) => c.id).sort());
      for (const u of g.consumers.filter((x) => x.tool === t.id)) {
        expect(meta[u.card], `${t.id}#${u.card}`).toBeTruthy();
        expect(meta[u.card].claims.map((c) => c.id), `${t.id}#${u.card}`).toEqual(expect.arrayContaining(u.claims));
      }
      for (const m of Object.values(meta)) {
        expect(m.tierRule).toBe("weakest-claim");
        for (const c of m.claims) { expect(g.claims.has(c.id), c.id).toBe(true); expect(c.tier).toBe(gradeClaim(g, c.id).tier); }
        const graded = m.claims.filter((c) => c.tier !== "untested");
        expect(m.tier, `${t.id}#${m.card}`).toBe(graded.length ? graded.map((c) => c.tier).sort((a, b) => tierRank(b) - tierRank(a))[0] : "untested");
        for (const p of m.papers) { expect(pmids.has(p.pmid), p.pmid).toBe(true); expect(p.url).toBe(`https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`); }
        for (const d of m.defeaters) expect(g.defeaters.find((x) => x.id === d.id)?.status, d.id).toBe("open");
        for (const n of m.trials) { expect(n.nctId).toMatch(/^NCT\d{8}$/); expect(n.url).toBe(`https://clinicaltrials.gov/study/${n.nctId}`); }
        const counts = Object.values(m.inputs).reduce((a, b) => a + b, 0);
        expect(counts).toBe(g.inputs.filter((i) => i.use === `${t.id}#${m.card}`).length);
        if (m.claims.length) traced++;
        papers += m.papers.length;
        caveats += m.defeaters.length;
      }
      // Plain JSON: it crosses to the browser as props.
      expect(JSON.parse(JSON.stringify(meta))).toEqual(meta);
    }
    // Not vacuous: most cards are traced, and the graph has papers and open caveats to show.
    expect(traced).toBeGreaterThan(100);
    expect(papers).toBeGreaterThan(100);
    expect(caveats).toBeGreaterThan(0);
  });

  it("grades a compiled option by its strongest argument for, and lists its open questions' running trials", () => {
    for (const t of OPTION_TOOLS) {
      const model = modelOf(t)!;
      const meta = metaFor(t);
      for (const o of model.options) {
        const m = meta[o.id];
        expect(m.tierRule).toBe("strongest-argument-for");
        const fors = o.argumentsFor.map((a) => gradeClaim(g, a.claim).tier).filter((x) => x !== "untested");
        expect(m.tier, o.id).toBe(fors.length ? fors.sort((a, b) => tierRank(a) - tierRank(b))[0] : "untested");
        const ongoing = o.uncertainties.flatMap((c) => g.claims.get(c)!.searches.flatMap((s) => s.ongoingTrials ?? []));
        for (const n of ongoing) expect(m.trials.map((x) => x.nctId), o.id).toContain(n);
        for (const c of m.claims) expect(g.claims.has(c.id)).toBe(true);
        for (const p of m.papers) expect(pmids.has(p.pmid)).toBe(true);
      }
    }
  });
});

describe("decision compiler: compiled aids", () => {
  it("serves 76 compiled aids and no classic one, covering all 77 decision models across 72 slices", () => {
    expect([...COMPILED_MODEL_IDS].sort()).toEqual([
      "adrenocortical-carcinoma-decision", "all-treatment-decision", "aml-mds-treatment-decision", "anal-scc-decision", "bcc-treatment-decision", "biliary-tract-treatment-decision", "bone-sarcoma-decision", "breast-axilla-nodal-rt-decision", "breast-radiotherapy-decision", "breast-surgery-decision", "breast-survivorship-decision",
      "cll-treatment-decision", "cml-treatment-decision", "colon-adjuvant-decision", "cup-treatment-decision", "cutaneous-scc-decision", "dlbcl-treatment-decision", "extragonadal-germ-cell-decision", "follicular-lymphoma-decision", "gallbladder-polyp-decision", "gastric-gej-treatment-decision", "gist-treatment-decision", "glioblastoma-1l-decision", "gtn-treatment-decision", "gyn-cervical-decision", "gyn-endometrial-decision",
      "hcc-treatment-decision", "her2-residual-adjuvant-decision", "hnscc-treatment-decision", "hodgkin-lymphoma-decision", "hr-positive-cdk46-adjuvant-decision", "idh-mutant-glioma-decision", "incidental-gallbladder-decision",
      "kaposi-sarcoma-decision", "mantle-cell-lymphoma-decision", "mastectomy-type-decision", "melanoma-io-decision", "melanoma-stage-iii-perioperative-decision", "merkel-cell-decision", "metastatic-colorectal-decision", "metastatic-her2-decision",
      "metastatic-hrpos-sequencing-decision", "metastatic-nsclc-1l-decision", "metastatic-prostate-decision", "metastatic-tnbc-sequencing-decision", "mpn-treatment-decision",
      "myeloma-treatment-decision", "nasopharyngeal-carcinoma-decision", "neuroblastoma-treatment-decision", "neuroendocrine-treatment-decision", "nmibc-treatment-decision", "nsclc-early-local-decision", "nsclc-stage3-decision", "oesophageal-treatment-decision", "ovarian-maintenance-decision", "ovarian-recurrent-decision", "pancreatic-first-decision", "pcnsl-treatment-decision", "penile-cancer-decision", "pleural-mesothelioma-decision", "prostate-localised-decision", "rcc-treatment-decision", "rectal-neoadjuvant-decision",
      "salivary-gland-decision",
      "sclc-treatment-decision", "soft-tissue-sarcoma-decision", "t-cell-lymphoma-decision", "testicular-gct-decision", "thymic-tumours-decision", "thyroid-treatment-decision", "tnbc-neoadjuvant-backbone-decision", "tnbc-residual-adjuvant-decision", "urothelial-treatment-decision", "uveal-melanoma-decision", "vulvar-cancer-decision", "waldenstrom-treatment-decision",
    ]);
    // All nine classic aids are compiled and served under the hand-written aids' ids, in their slots. The colorectal aid
    // reads the colon and the rectal models, and the lung aid the local, resection and stage 3 models (G4).
    expect(COMPILED_DECISION_TOOLS).toHaveLength(76);
    expect(DECISION_TOOLS).toHaveLength(76);
    expect(CLASSIC_DECISION_TOOLS).toHaveLength(0);
    expect(compiledModelIds(toolById("colorectal-adjuvant-chemotherapy")!.compiled!)).toEqual(["colon-adjuvant-decision", "rectal-neoadjuvant-decision"]);
    expect(compiledModelIds(toolById("lung-early-stage")!.compiled!)).toEqual(["nsclc-early-local-decision", "nsclc-resected-adjuvant-decision", "nsclc-stage3-decision"]);
    expect(DECISION_TOOLS.slice(0, 9).map((t) => t.id)).toEqual(HAND_WRITTEN_DECISION_TOOLS.map((t) => t.id));
    // A count alone could hide a missing model. The colorectal aid maps to different models by answer.
    const covered = new Set(COMPILED_MODEL_IDS);
    for (const t of AUDITED_DECISION_TOOLS) {
      for (const a of enumerateAnswers(t)) covered.add(TOOL_ADAPTERS[t.id].adapt(a).modelId);
    }
    const notYet = decisionModels.map(m => m.id).filter(id => !covered.has(id)).sort();
    expect(notYet).toEqual([]);
    // The edition also registers two cohort-only pools. Count them separately
    // and verify their contents so they cannot replace any of the 72 clinical slices.
    const pools = namedSlices.filter(([id]) => /^pool-/.test(id));
    expect(pools.map(([id]) => id).sort()).toEqual(["pool-795", "pool-803"]);
    for (const [id, data] of pools) {
      expect(data.cohorts.length, id).toBeGreaterThan(0);
      for (const [key, rows] of Object.entries(data)) if (key !== "cohorts") expect(rows, id).toEqual([]);
      expect(reasoningSlices.find(s => s.slice === id)?.decisionIds).toEqual([]);
    }
    expect(reasoningSlices.filter(s => !s.slice.startsWith("pool-"))).toHaveLength(72);
    expect(reasoningSlices).toHaveLength(74);
    expect(decisionModels).toHaveLength(77);
    expect(covered.size).toBe(77);
    for (const id of COMPILED_MODEL_IDS) {
      const config = compiledToolConfig(id)!;
      const t = toolById(config.toolId ?? id)!;
      expect(t.compiled?.model).toBe(id);
      expect(modelOf(t), id).toBeTruthy();
      // The registry's lazy wrapper is the compiled tool: its id is the one it is served under (a replaced aid keeps its
      // address, and the model's id is no route), and its questions carry "not known" and high-risk answers.
      if (config.toolId) expect(toolById(id), id).toBeUndefined();
      expect(t.inputs, id).toEqual(toolInputs(config.questions));
    }
    for (const t of CLASSIC_DECISION_TOOLS) expect(t.compiled).toBeUndefined();
  });

  it("asks every dimension a model distinguishes on, or names it as left to the team", () => {
    for (const t of COMPILED_DECISION_TOOLS) {
      const config = compiledToolConfig(t.id)!;
      const asked = config.questions.flatMap((q) => q.options.flatMap((o) => Object.keys(o.set ?? {})));
      // A derived question asks its dimensions through the real questions it reads; an unstated one is assumed, with its reason.
      const derived = (config.derived ?? []).flatMap((d) => d.answers.flatMap((x) => Object.keys(x.set)));
      for (const u of config.unstated ?? []) expect(u.reason.length, `${t.id}: ${u.dimension}`).toBeGreaterThan(20);
      const covered = new Set([...asked, ...derived, ...(config.unstated ?? []).map((u) => u.dimension), ...config.unasked.map((u) => u.dimension)]);
      expect(modelsOf(t).flatMap((m) => distinguishingDimensions(m)).filter((d) => !covered.has(d)), t.id).toEqual([]);
      for (const u of config.unasked) expect(u.reason.length, `${t.id}: ${u.dimension}`).toBeGreaterThan(20);
    }
  });

  it("keeps graph identifiers out of aid questions, cards and source labels", () => {
    // A hyphenated option id that a source itself writes as a word is a clinical word too: NG101's "whole-breast
    // radiotherapy" is the breast surgery model's option `whole-breast`, and the aid quotes NG101 word for word.
    const sourceWords = new Set([...g.claims.values()].flatMap(c => c.evidence.flatMap(e => e.quote?.text.match(/[\w-]+/g) ?? [])));
    for (const t of COMPILED_DECISION_TOOLS) {
      const models = modelsOf(t);
      // Some option ids are ordinary clinical words like "boost" and "bevacizumab".
      // Match complete slugs and camelCase dimensions so those words remain usable in trial quotes.
      const ids = new Set([...models.map(m => m.id), ...Object.keys(DIMENSIONS).filter(d => /[A-Z]/.test(d)), ...models.flatMap(m => m.options).flatMap(o => [
        ...o.argumentsFor.map(a => a.claim), ...o.argumentsAgainst.map(a => a.claim), ...o.uncertainties,
        ...(o.id.includes("-") && !sourceWords.has(o.id) ? [o.id] : []),
      ])]);
      const prose = [
        t.title, t.short, t.lede, ...t.questions, ...t.notes, ...t.links.map(l => l.label), ...t.sources.map(s => s.label),
        ...t.inputs.flatMap(i => [i.label, i.hint, ...i.options.flatMap(o => [o.label, o.hint])]),
        ...t.compiled!.unasked.flatMap(u => [u.label, u.reason]), ...t.compiled!.program.labels,
        ...t.cards.flatMap(c => [c.title, c.meaning, ...(c.questions ?? []), ...(c.links ?? []).map(l => l.label),
          ...c.quotes.flatMap(q => [q.text, q.grade, q.source.label])]),
      ].join(" ");
      expect(prose.match(/[\w-]+/g)?.filter(word => ids.has(word)), t.id).toEqual([]);
    }
  });

  it("keeps every uncontrolled thymic tumour estimate at low or very low certainty on the aid", () => {
    const meta = metaFor(toolById("thymic-tumours-decision")!);
    const seen = new Set<string>();
    for (const card of Object.values(meta)) for (const claim of card.claims) {
      const measured = g.claims.get(claim.id)!.evidence.some(line => {
        const result = line.result && g.results.get(line.result)?.result;
        return result && "groupBasis" in result && result.groupBasis === "single-group";
      });
      if (!measured) continue;
      seen.add(claim.id);
      expect(card.defeaters.map(d => d.id), claim.id).toContain(claim.id + "-no-control");
      expect(["low", "very-low"], claim.id).toContain(claim.tier);
    }
    expect(seen.size).toBe(20);
  });

  it("keeps the thymoma checkpoint warning separate from the carcinoma treatment card", () => {
    const tool = toolById("thymic-tumours-decision")!;
    const answers = { histology: "thymoma", setting: "cisplatin", scan: "no", immune: "none" };
    expect(tool.decide(answers)).toEqual(["tet-sunitinib-t", "tet-everolimus-t", "tet-checkpoint-warning"]);
    expect(tool.decide({ ...answers, scan: "yes" })).toContain("tet-octreotide");
    const carcinoma = { ...answers, histology: "carcinoma" };
    expect(tool.decide(carcinoma)).toEqual(["tet-lenvatinib", "tet-sunitinib-c", "tet-everolimus-c", "tet-pembrolizumab"]);
    expect(tool.decide({ ...carcinoma, immune: "autoimmune" })).not.toContain("tet-pembrolizumab");
    expect(tool.compiled!.status({ ...carcinoma, immune: "unknown" })["tet-pembrolizumab"].eligibility).toBe("undetermined");
    const missing = tool.compiled!.status({ ...answers, histology: "unknown" });
    expect(Object.values(missing).every(x => x.eligibility === "undetermined")).toBe(true);
  });

  it("uses the primary site for non-seminoma and restricts local radiotherapy to selected seminomas", () => {
    const tool = toolById("extragonadal-germ-cell-decision")!;
    const chest = { course: "first", site: "chest", type: "nonseminoma", risk: "unknown", bleomycin: "avoid" };
    const abdomen = { ...chest, site: "abdomen" };
    for (const risk of ["unknown", "good", "intermediate", "poor"]) {
      expect(tool.decide({ ...chest, risk })).toEqual(["egct-mediastinal-vip"]);
      expect(tool.decide({ ...chest, risk, bleomycin: "suitable" })).toEqual(["egct-mediastinal-bep"]);
    }
    for (const risk of ["intermediate", "poor"]) {
      expect(tool.decide({ ...abdomen, risk })).toEqual(["egct-vip"]);
      expect(tool.decide({ ...abdomen, risk, bleomycin: "suitable" })).toEqual(["egct-bep-four"]);
    }
    expect(tool.compiled!.status(abdomen)["egct-vip"].eligibility).toBe("undetermined");
    const local = { ...abdomen, type: "seminoma", risk: "good-local" };
    expect(tool.decide(local).sort()).toEqual(["egct-ep", "egct-radiation"]);
    const open = { ...local, risk: "good", site: "unknown", bleomycin: "unknown" };
    const status = tool.compiled!.status(open)["egct-ep"];
    expect(status.eligibility).toBe("undetermined");
    expect(decideClient(clientTool(tool), open).find(d => d.card.id === "egct-ep")!.status).toEqual(status);
    expect(tool.decide({ ...local, risk: "poor" })).toEqual([GAP_CARD_ID]);
    expect(tool.decide({ ...local, site: "chest" })).toEqual([GAP_CARD_ID]);
    expect(tool.decide({ ...local, course: "residual" })).toEqual(["egct-observe"]);
    expect(tool.decide({ ...chest, course: "workup" })).toEqual(["egct-workup"]);
    expect(tool.decide({ ...chest, course: "other" })).toEqual([GAP_CARD_ID]);
    expect(tool.decide({ ...chest, course: "salvage" }).sort()).toEqual(["egct-mediastinal-transplant", "egct-tip", "egct-veip"]);
    expect(tool.decide({ ...abdomen, course: "salvage" }).sort()).toEqual(["egct-tip", "egct-transplant", "egct-veip"]);
  });

  it("screens each extragonadal regimen separately and retains the surgical series limitations", () => {
    const model = modelOf(toolById("extragonadal-germ-cell-decision")!)!;
    const regimen = (id: string) => safetyRegimens(model.options.find(o => o.id === "egct-" + id)!);
    expect(regimen("mediastinal-vip")).toEqual([["etoposide", "ifosfamide", "cisplatin"]]);
    expect(regimen("bep-three")).toEqual([["bleomycin", "etoposide", "cisplatin"]]);
    expect(regimen("ep")).toEqual([["etoposide", "cisplatin"]]);
    expect(regimen("tip")).toEqual([["paclitaxel", "ifosfamide", "cisplatin"]]);
    expect(regimen("veip")).toEqual([["vinblastine", "ifosfamide", "cisplatin"]]);
    expect(regimen("transplant")).toEqual([["carboplatin", "etoposide"]]);
    expect(g.claims.get("egct-vip-os")!.evidence[0].inference).toBe("randomized-comparison");
    expect(g.claims.get("egct-respiratory")!.evidence[0].inference).toBe("observational-comparison");
    const rows = evaluateDecision(g, model, { cancer: "mediastinal-germ-cell-tumour", egctCourse: ["first"],
      egctHistology: ["nonseminoma"], egctBleomycin: ["avoid"] }, { atoms: { creatinineClearanceMlMin: 42 } });
    expect(rows.find(row => row.id === "egct-mediastinal-vip")!.eligibility).toBe("ineligible");
  });

  it("keeps neuroblastoma risk groups, consolidation, post-antibody response and first relapse separate", () => {
    const tool = toolById("neuroblastoma-treatment-decision")!;
    const high = { setting: "high", phase: "after-antibody", response: "partial-or-better" };
    for (const [setting, option] of Object.entries({ infant: "observation", local: "surgery", intermediate: "intermediate", relapse: "relapse" })) {
      expect(tool.decide({ ...high, setting })).toEqual(["nbl-" + option]);
    }
    expect(tool.decide(high)).toEqual(["nbl-dfmo"]);
    expect(tool.decide({ ...high, response: "less" })).toEqual([GAP_CARD_ID]);
    expect(tool.compiled!.status({ ...high, response: "unknown" })["nbl-dfmo"].eligibility).toBe("undetermined");
    for (const [phase, option] of Object.entries({ induction: "induction", consolidation: "tandem", immunotherapy: "immunotherapy" })) {
      expect(tool.decide({ ...high, phase })).toEqual(["nbl-" + option]);
    }
    expect(g.claims.get("nbl-dfmo")!.evidence[0].inference).toBe("observational-comparison");
    expect(g.claims.get("nbl-relapse")!.evidence[0].inference).toBe("single-arm");
    expect(g.claims.get("nbl-antibody")!.intervention).toContain("aldesleukin");
  });

  it("screens the actual neuroblastoma regimens and keeps drug-specific cautions on the cards", () => {
    const tool = toolById("neuroblastoma-treatment-decision")!;
    const model = modelOf(tool)!;
    const regimen = (id: string) => safetyRegimens(model.options.find(o => o.id === "nbl-" + id)!);
    expect(regimen("immunotherapy")).toEqual([["dinutuximab", "sargramostim", "isotretinoin"]]);
    expect(regimen("relapse")).toEqual([["irinotecan", "temozolomide", "dinutuximab", "sargramostim"]]);
    expect(regimen("intermediate")).toEqual([["carboplatin", "cyclophosphamide", "doxorubicin", "etoposide"]]);
    expect(regimen("induction")).toEqual([["topotecan", "cyclophosphamide", "cisplatin", "etoposide", "doxorubicin", "vincristine"]]);
    const patient = { cancer: "neuroblastoma", nblSetting: ["high" as const], nblPhase: ["induction" as const] };
    const rows = evaluateDecision(g, model, patient, { atoms: { creatinineClearanceMlMin: 42 } });
    expect(rows.find(row => row.id === "nbl-induction")!.eligibility).toBe("ineligible");
    const alerts = contraindicationAlertsFor(g, model, patient, undefined, { atoms: { priorCisplatinMgM2: 350, priorDoxorubicinMgM2: 500 } });
    expect(alerts.filter(a => a.option === "nbl-induction").map(a => a.gate)).toEqual(expect.arrayContaining(["cisplatin-cumulative", "anthracycline-cumulative"]));
    const pregnancy = contraindicationAlertsFor(g, model, { ...patient, nblPhase: ["immunotherapy"], pregnancyStatus: ["pregnant"] });
    expect(pregnancy.some(a => a.option === "nbl-immunotherapy" && a.drugs.includes("isotretinoin") &&
      (a.severity === "hold" || a.severity === "contraindicated"))).toBe(true);
    const text = (id: string) => tool.cards.find(c => c.id === "nbl-" + id)!.meaning;
    expect(text("immunotherapy")).toContain("pregnancy");
    for (const id of ["immunotherapy", "relapse"]) expect(text(id)).toContain("nerve pain");
    expect(text("dfmo")).toContain("hearing and lower blood counts");
  });

  it("separates CUP work-up, favourable patterns, induction control and progression", () => {
    const tool = toolById("cup-treatment-decision")!;
    const base = { pattern: "non-squamous", course: "first", chemo: "no", marker: "other" };
    for (const [pattern, option] of Object.entries({
      workup: "workup", axillary: "breast", peritoneal: "ovary", neck: "neck", colon: "colon", local: "local",
      midline: "midline", nec: "nec", net: "net",
    })) expect(tool.decide({ ...base, pattern })).toEqual(["cup-" + option]);
    expect(tool.decide(base)).toEqual(["cup-profiling", "cup-pc", "cup-gc", "cup-classifier"]);
    expect(tool.decide({ ...base, course: "unfit" })).toEqual(["cup-support"]);
    expect(tool.decide({ ...base, course: "controlled", marker: "protocol" })).toEqual(["cup-guided", "cup-protocol"]);
    expect(tool.compiled!.status({ ...base, course: "unknown" })["cup-guided"].eligibility).toBe("undetermined");
    const later = { ...base, course: "progression-no-alternative", chemo: "yes" };
    expect(tool.decide({ ...later, marker: "tmb-study" })).toEqual(["cup-nivo"]);
    for (const [marker, option] of Object.entries({ "tmb-high": "tmb", msi: "msi", ret: "ret", braf: "braf", her2: "her2" })) {
      expect(tool.decide({ ...later, marker })).toEqual(["cup-nivo", "cup-" + option]);
    }
    expect(tool.decide({ ...later, course: "progression", marker: "ntrk" })).toEqual(["cup-nivo", "cup-laro", "cup-entre"]);
    expect(tool.decide({ ...later, course: "progression", marker: "msi" })).toEqual(["cup-nivo"]);
    expect(tool.decide({ ...later, pattern: "colon", marker: "braf" })).toEqual(["cup-colon"]);
    const meta = metaFor(tool);
    expect(["low", "very-low"]).toContain(meta["cup-nivo"].tier);
    for (const id of ["cup-nivo", "cup-nivo-pfs", "cup-nivo-os", "cup-her2", "cup-lung"]) {
      expect(g.claims.get(id)!.evidence[0].inference).toBe("single-arm");
      expect(g.defeatersOn(id).some(d => d.id === id + "-no-control" && d.status === "open")).toBe(true);
    }
  });

  it("separates immediate treatment safety, BCG exposure and surgery decisions in NMIBC", () => {
    const tool = toolById("nmibc-treatment-decision")!;
    const first = { risk: "low", bcg: "naive", immediate: "safe", surgery: "unknown" };
    expect(tool.decide(first)).toEqual(["nmibc-resection", "nmibc-gem", "nmibc-mmc"]);
    expect(tool.decide({ ...first, immediate: "avoid" })).toEqual(["nmibc-resection"]);
    expect(tool.compiled!.status({ ...first, immediate: "unknown" })["nmibc-gem"].eligibility).toBe("undetermined");
    expect(tool.decide({ ...first, risk: "intermediate" })).toEqual(["nmibc-resection", "nmibc-course-gem", "nmibc-course-mmc", "nmibc-short"]);
    expect(tool.decide({ ...first, risk: "high" })).toEqual(["nmibc-resection", "nmibc-long", "nmibc-potomac", "nmibc-crest"]);
    expect(tool.decide({ ...first, risk: "very-high" })).toEqual(["nmibc-resection", "nmibc-early"]);
    const cis = { ...first, risk: "high", bcg: "cis" };
    expect(tool.compiled!.status(cis)["nmibc-device"].eligibility).toBe("undetermined");
    expect(tool.decide({ ...cis, surgery: "considering" })).toEqual(["nmibc-standard"]);
    for (const surgery of ["declined", "unfit"]) {
      expect(tool.decide({ ...cis, surgery })).toEqual(["nmibc-standard", "nmibc-pembro", "nmibc-nado", "nmibc-quilt", "nmibc-device", "nmibc-bond", "nmibc-sequential"]);
      expect(tool.decide({ ...cis, surgery, bcg: "papillary" })).toEqual(["nmibc-standard", "nmibc-sequential"]);
      expect(tool.decide({ ...cis, surgery, bcg: "other" })).toEqual([GAP_CARD_ID]);
    }
  });

  it("keeps uncontrolled CIS cohorts and retrospective chemotherapy low certainty with open limitations", () => {
    const meta = metaFor(toolById("nmibc-treatment-decision")!);
    for (const key of ["pembro", "nado", "quilt", "device", "bond", "sequential"]) {
      const card = meta["nmibc-" + key];
      const claim = g.claims.get(card.claims[0].id)!;
      const line = claim.evidence[0];
      expect(line.inference).toBe(key === "sequential" ? "observational-rate" : "single-arm");
      expect(card.defeaters.map(d => d.id)).toContain(line.result + "-no-control");
      expect(["low", "very-low"]).toContain(card.tier);
    }
  });

  it("separates salivary histology, molecular results and the prior treatment requirement", () => {
    const tool = toolById("salivary-gland-decision")!;
    const base = { setting: "duct", ar: "yes", her2: "both", ntrk: "no", prior: "yes" };
    expect(tool.decide(base)).toEqual(["sgc-testing", "sgc-cab", "sgc-enza", "sgc-doc", "sgc-tdm", "sgc-dxd"]);
    expect(tool.compiled!.status({ ...base, prior: "unknown" })["sgc-dxd"].eligibility).toBe("undetermined");
    expect(tool.decide({ ...base, her2: "ish" })).not.toContain("sgc-dxd");
    expect(tool.decide({ ...base, setting: "lung" })).toEqual(["sgc-watch"]);
    const pending = tool.compiled!.status({ ...base, setting: "secretory", her2: "unknown", ntrk: "unknown" });
    expect(pending["sgc-testing"].eligibility).toBe("applies");
    for (const id of ["sgc-laro", "sgc-entre", "sgc-dxd"]) expect(pending[id].eligibility).toBe("undetermined");
    expect(tool.decide({ ...base, setting: "other" })).toEqual([GAP_CARD_ID]);
    const model = modelOf(tool)!;
    const drugs = (id: string) => safetyRegimens(model.options.find(o => o.id === id)!);
    expect(drugs("sgc-cab")).toEqual([["leuprolide", "bicalutamide"]]);
    expect(drugs("sgc-doc")).toEqual([["trastuzumab", "docetaxel"]]);
  });

  it("retains the design limits for every uncontrolled salivary estimate", () => {
    const seen = new Set<string>();
    for (const card of Object.values(metaFor(toolById("salivary-gland-decision")!))) for (const claim of card.claims) {
      const line = g.claims.get(claim.id)!.evidence[0];
      if (!line || !["single-arm", "observational-comparison"].includes(line.inference)) continue;
      expect(card.defeaters.map(d => d.id)).toContain(claim.id + "-no-control");
      expect(["low", "very-low"], claim.id).toContain(claim.tier);
      seen.add(claim.id);
    }
    expect(seen.size).toBe(11);
  });

  it("separates GTN schedules, induction, salvage and the score-independent PSTT/ETT pathway", () => {
    const tool = toolById("gtn-treatment-decision")!;
    const first = { course: "first", interval: "unknown" };
    expect(tool.decide({ ...first, setting: "low" })).toContain("gtn-schedule-comparison");
    expect(tool.decide({ ...first, setting: "upper" })).not.toContain("gtn-schedule-comparison");
    expect(tool.decide({ ...first, setting: "induction" })).toEqual(["gtn-ep-induction"]);
    expect(tool.decide({ ...first, setting: "local", interval: "short" })).toEqual(["gtn-hysterectomy"]);
    expect(tool.decide({ ...first, setting: "local", interval: "long" })).toEqual(["gtn-hysterectomy", "gtn-interval-review"]);
    expect(tool.decide({ ...first, setting: "local", course: "ema" })).toEqual([GAP_CARD_ID]);
    const model = modelOf(tool)!;
    const regimens = (id: string) => safetyRegimens(model.options.find(o => o.id === id)!);
    expect(regimens("gtn-ema-co")).toEqual([["etoposide", "methotrexate", "dactinomycin", "cyclophosphamide", "vincristine"]]);
    expect(regimens("gtn-upfront-review")).toEqual(regimens("gtn-ema-co"));
    expect(regimens("gtn-ep-ema")).toEqual([["etoposide", "methotrexate", "dactinomycin", "cisplatin"]]);
    for (const [id, gtnCourse] of [["gtn-ep-induction", "untreated"], ["gtn-ep-ema", "after-ema-co"]] as const) {
      const rows = evaluateDecision(g, model, { cancer: "gestational-trophoblastic", gtnSetting: ["induction"], gtnCourse: [gtnCourse] },
        { atoms: { creatinineClearanceMlMin: 42 } });
      expect(rows.find(row => row.id === id)!.eligibility).toBe("ineligible");
    }
  });

  it("keeps every uncontrolled GTN estimate at low or very low certainty with a visible limitation", () => {
    const seen = new Set<string>();
    for (const card of Object.values(metaFor(toolById("gtn-treatment-decision")!))) for (const claim of card.claims) {
      const line = g.claims.get(claim.id)!.evidence[0];
      if (!["single-arm", "observational-comparison"].includes(line.inference)) continue;
      expect(card.defeaters.map(d => d.id)).toContain(claim.id + "-no-control");
      expect(["low", "very-low"], claim.id).toContain(claim.tier);
      seen.add(claim.id);
    }
    expect(seen.size).toBe(9);
  });

  it("separates regional TIP, first-line treatment and biomarker-selected therapy after platinum", () => {
    const tool = toolById("penile-cancer-decision")!;
    const base = { histology: "squamous", setting: "fixed", prior: "none", marker: "unknown" };
    expect(tool.decide(base)).toEqual(["pscc-neoadjuvant-tip"]);
    expect(tool.decide({ ...base, setting: "bulky" })).toEqual(["pscc-ilnd", "pscc-neoadjuvant-tip"]);
    expect(tool.decide({ ...base, setting: "low" })).toEqual(["pscc-surveillance"]);
    expect(tool.decide({ ...base, setting: "intermediate" })).toEqual(["pscc-discuss-surveillance", "pscc-dsnb", "pscc-modified-ilnd"]);
    expect(tool.decide({ ...base, histology: "other" })).toEqual([GAP_CARD_ID]);
    const spread = { ...base, setting: "spread" };
    expect(tool.decide(spread)).toEqual(["pscc-metastatic-tip", "pscc-pf", "pscc-hercules", "pscc-orpheus", "pscc-pericles"]);
    expect(tool.decide({ ...spread, prior: "both", marker: "msi" })).toEqual(["pscc-research"]);
    expect(tool.decide({ ...spread, prior: "platinum", marker: "tmb" })).toContain("pscc-pembro-tmb");
    expect(tool.compiled!.status({ ...spread, prior: "platinum" })["pscc-pembro-msi"].eligibility).toBe("undetermined");
  });

  it("keeps every penile cancer study limitation visible and quantitative findings at low or very low certainty", () => {
    const tool = toolById("penile-cancer-decision")!;
    const measured = new Set<string>();
    for (const card of Object.values(metaFor(tool))) for (const claim of card.claims) {
      if (g.claims.get(claim.id)!.kind === "practice") continue;
      expect(card.defeaters.map(d => d.id)).toContain(claim.id + "-no-control");
      // The systematic review gives a qualitative observation about appearance, with no numerical result to grade.
      if (claim.id === "pscc-function") {
        expect(claim.tier).toBe("untested");
        continue;
      }
      measured.add(claim.id);
      expect(["low", "very-low"], claim.id).toContain(claim.tier);
    }
    expect(measured.size).toBe(17);
  });

  it("keeps both HERCULES backbones visible and screens required cisplatin against measured organ function", () => {
    const model = modelOf(toolById("penile-cancer-decision")!)!;
    expect(safetyRegimens(model.options.find(o => o.id === "pscc-hercules")!)).toEqual([
      ["pembrolizumab", "fluorouracil", "cisplatin"],
      ["pembrolizumab", "fluorouracil", "carboplatin"],
    ]);
    for (const atoms of [{ creatinineClearanceMlMin: 42 }, { neuropathyGrade: 2 }, { hearingLossGrade: 2 }]) {
      const rows = evaluateDecision(g, model, { cancer: "penile", penileHistology: ["squamous"], penileSetting: ["metastatic"], penilePrior: ["none"] }, { atoms });
      for (const id of ["pscc-metastatic-tip", "pscc-pf"]) {
        expect(rows.find(row => row.id === id)!.eligibility).toBe("ineligible");
      }
      expect(rows.find(row => row.id === "pscc-hercules")!.eligibility).toBe("applies");
    }
  });

  it("keeps every uncontrolled vulvar cancer estimate at low or very low certainty on the aid", () => {
    const meta = metaFor(toolById("vulvar-cancer-decision")!);
    const seen = new Set<string>();
    for (const card of Object.values(meta)) for (const claim of card.claims) {
      const measured = g.claims.get(claim.id)!.evidence.some(line => {
        const result = line.result && g.results.get(line.result)?.result;
        return result && "groupBasis" in result && result.groupBasis === "single-group";
      });
      if (!measured) continue;
      seen.add(claim.id);
      expect(card.defeaters.map(d => d.id), claim.id).toContain(claim.id + "-no-control");
      expect(["low", "very-low"], claim.id).toContain(claim.tier);
    }
    expect(seen.size).toBe(15);
  });

  it("routes vulvar cancer by setting, sentinel node result and earlier drug treatment", () => {
    const tool = toolById("vulvar-cancer-decision")!;
    const base = { histology: "squamous", setting: "early", "early-tumour": "yes", sentinel: "not-done", prior: "no" };
    expect(tool.decide(base)).toEqual(["vul-sentinel"]);
    expect(tool.decide({ ...base, sentinel: "micro" })).toEqual(["vul-groin-radiotherapy"]);
    expect(tool.decide({ ...base, sentinel: "macro" })).toEqual(["vul-groin-dissection", "vul-macro-radiotherapy-warning"]);
    expect(tool.decide({ ...base, "early-tumour": "no" })).toEqual([GAP_CARD_ID]);
    expect(tool.decide({ ...base, histology: "other" })).toEqual([GAP_CARD_ID]);
    expect(tool.decide({ ...base, setting: "nodes" })).toEqual(["vul-adjuvant-radiotherapy"]);
    const spread = { ...base, setting: "spread", prior: "yes" };
    expect(tool.decide(spread)).toContain("vul-pembrolizumab");
    expect(tool.decide(spread)).not.toContain("vul-cisplatin-vinorelbine");
    expect(tool.decide({ ...spread, prior: "no" })).toContain("vul-cisplatin-vinorelbine");
    expect(tool.compiled!.status({ ...spread, prior: "unknown" })["vul-pembrolizumab"].eligibility).toBe("undetermined");
    const unstaged = tool.compiled!.status({ ...base, sentinel: "unknown" });
    expect(unstaged["vul-groin-radiotherapy"].eligibility).toBe("undetermined");
    expect(unstaged["vul-groin-dissection"].eligibility).toBe("undetermined");
  });

  it("distinguishes GIST mutations, an untested tumour and the actual previous treatments", () => {
    const t = toolById("gist-treatment-decision")!;
    const first = { setting: "first", mutation: "exon-11" };
    expect(t.decide(first)).toEqual(["gist-imatinib-standard"]);
    expect(t.decide({ ...first, mutation: "exon-9" })).toEqual(["gist-imatinib-high"]);
    expect(t.decide({ ...first, mutation: "d842v" })).toEqual(["gist-avapritinib"]);
    expect(t.decide({ ...first, mutation: "wild-type" })).toEqual([GAP_CARD_ID]);
    expect(t.compiled!.status({ ...first, mutation: "unknown" })["gist-avapritinib"].eligibility).toBe("undetermined");
    expect(t.decide({ ...first, setting: "second" })).toEqual(["gist-sunitinib", "gist-ripretinib-second"]);
    expect(t.decide({ ...first, setting: "fourth" })).toEqual(["gist-ripretinib-fourth"]);
  });

  it("keeps the two MPN diagnoses separate even when the other questions have answers", () => {
    const t = toolById("mpn-treatment-decision")!;
    const a = { diagnosis: "mf", risk: "high", platelets: "below-50", anaemia: "yes", jak: "yes", hydroxyurea: "failed", phlebotomy: "yes" };
    expect(t.decide(a)).toEqual(["mpn-momelotinib", "mpn-danazol", "mpn-pacritinib"]);
    expect(t.decide({ ...a, platelets: "100-plus" })).toEqual(["mpn-fedratinib", "mpn-momelotinib", "mpn-danazol"]);
    expect(t.decide({ ...a, diagnosis: "pv" })).toEqual([
      "mpn-haematocrit-below-45", "mpn-haematocrit-45-to-50", "mpn-ruxolitinib-polycythaemia",
      "mpn-best-available-after-hydroxyurea", "mpn-rusfertide",
    ]);
    expect(t.compiled!.status({ ...a, diagnosis: "unknown" })["mpn-pacritinib"].eligibility).toBe("undetermined");
  });

  it("requires the induction drugs before showing the small-cell maintenance comparison", () => {
    const t = toolById("sclc-treatment-decision")!;
    const a = { setting: "maintenance", response: "stable", brain: "none", ecog: "0-1" };
    const pair = ["sclc-lurbinectedin-maintenance", "sclc-atezolizumab-maintenance"];
    expect(t.decide(a)).toEqual(pair);
    for (const id of pair) {
      expect(t.decide({ ...a, setting: "other-maintenance" })).not.toContain(id);
      expect(t.compiled!.status({ ...a, setting: "unknown" })[id].eligibility).toBe("undetermined");
    }
  });

  it("uses the named Hodgkin trial risk group when interpreting an interim PET scan", () => {
    const t = toolById("hodgkin-lymphoma-decision")!;
    const a = { setting: "eortc-f", stage: "early", age: "18-60", pet: "negative", bv: "none", checkpoint: "none", ecog: "0-1" };
    expect(t.decide(a)).toEqual(["chl-omit-node-f", "chl-inrt-f"]);
    expect(t.decide({ ...a, pet: "positive" })).toEqual(["chl-escalate", "chl-pet-positive-abvd"]);
    expect(t.decide({ ...a, setting: "ghsg" })).toEqual(["chl-short-combined", "chl-omit-field"]);
  });

  it("limits radioactive iodine options to papillary and follicular thyroid cancer", () => {
    const t = toolById("thyroid-treatment-decision")!;
    const a = { phase: "after", surgery: "total", tumour: "t1b", nodes: "n0-nx", course: "stable", iodine: "unknown", prior: "none", ret: "unknown" };
    for (const type of ["papillary", "follicular"]) {
      expect(t.decide({ ...a, type })).toEqual(["thy-no-radioiodine", "thy-low-activity-radioiodine"]);
    }
    for (const type of ["medullary", "anaplastic"]) expect(t.decide({ ...a, type })).toEqual([GAP_CARD_ID]);
  });

  it("distinguishes a missing scan from a negative scan and leaves CABINET history open", () => {
    const t = toolById("neuroendocrine-treatment-decision")!;
    const a = { setting: "metastatic-first", site: "pancreas", grade: "g2", ki67: "middle", receptors: "unknown",
      hormones: "no", octreotide: "other", prrt: "untreated", ecog: "0-1" };
    const id = "net-first-line-dotatate";
    expect(t.compiled!.status(a)[id].eligibility).toBe("undetermined");
    expect(t.compiled!.status({ ...a, receptors: "positive" })[id].eligibility).toBe("applies");
    expect(t.decide({ ...a, receptors: "mixed" })).not.toContain(id);
    const later = { ...a, setting: "metastatic-growth", prrt: "treated" };
    expect(t.compiled!.status(later)["net-pancreatic-cabozantinib"]).toMatchObject({
      eligibility: "undetermined", dependsOn: [t.compiled!.unasked.find(u => u.dimension === "netCabinetPrior")!.label],
    });
  });

  it("separates a stage III lung cancer review from treatment after chemoradiotherapy", () => {
    const t = toolById("nsclc-stage3-decision")!;
    const a = { surgery: "no", treatment: "together", driver: "neither", pdl1: "mid" };
    expect(t.decide(a)).toContain("siii-pacific");
    expect(t.decide({ ...a, pdl1: "negative" })).toContain("siii-low");
    expect(t.decide({ ...a, driver: "alk" })).toEqual(["siii-review-pathway", "siii-alk"]);
    expect(t.decide({ ...a, driver: "egfr", treatment: "separate" })).toContain("siii-laura");
    expect(t.decide({ ...a, treatment: "progressed" })).toEqual(["siii-review-pathway"]);
    expect(t.decide({ ...a, surgery: "yes" })).toEqual(["siii-review-pathway"]);
  });

  it("checks surgical fitness and prior checkpoint treatment at distinct mesothelioma visits", () => {
    const t = toolById("pleural-mesothelioma-decision")!;
    const a = { setting: "surgery", type: "epithelioid", ecog: "0-1", bevacizumab: "no", fitness: "fit", checkpoint: "none" };
    expect(t.decide(a)).toEqual(["meso-surgery", "meso-no-surgery"]);
    expect(t.decide({ ...a, fitness: "unfit" })).toEqual(["meso-no-surgery"]);
    expect(t.decide({ ...a, setting: "progression" })).toEqual(["meso-salvage"]);
    expect(t.decide({ ...a, setting: "progression", checkpoint: "prior" })).toEqual([GAP_CARD_ID]);
  });

  it("keeps the age limits and negative residual disease test in the ALL comparisons", () => {
    const t = toolById("all-treatment-decision")!;
    const a = { setting: "consolidation", age: "30-31", lineage: "b", ph: "negative", mrd: "negative" };
    expect(t.decide(a)).toEqual(["all-blina-consolidation", "all-chemo-consolidation"]);
    expect(t.decide({ ...a, mrd: "positive" })).toEqual([GAP_CARD_ID]);
    expect(t.compiled!.status({ ...a, mrd: "unknown" })["all-blina-consolidation"].eligibility).toBe("undetermined");
    expect(t.decide({ ...a, age: "26-29" })).toEqual([GAP_CARD_ID]);
    expect(t.decide({ ...a, setting: "relapse", age: "25" })).toContain("all-tisa");
    expect(t.decide({ ...a, setting: "relapse", age: "26-29" })).not.toContain("all-tisa");
  });

  it("keeps resected stage IIB or IIC separate from advanced melanoma", () => {
    const t = toolById("melanoma-io-decision")!;
    const a = { stage: "ii", line: "adjuvant", primary: "cutaneous", braf: "unknown", prior: "none" };
    expect(situationFor(modelOf(t)!, compiledToolConfig(t.id)!.questions, a)).toMatchObject({
      clinicalStage: ["II"], phase: ["adjuvant-after-primary-surgery"], melanomaPrimary: ["cutaneous"],
    });
    const pair = ["opt-mel-ii-pembrolizumab", "opt-mel-ii-nivolumab"];
    expect(t.decide(a)).toEqual(pair);
    for (const id of pair) expect(t.compiled!.status(a)[id].eligibility).toBe("applies");
    const meta = metaFor(t);
    expect(meta[pair[0]].papers.map(p => p.pmid)).toContain("38452313");
    expect(meta[pair[1]].claims.map(c => c.id)).toContain("mel-ii-nivolumab-guidance");
    expect(t.compiled!.incomparable).toContainEqual(pair);
    for (const primary of ["unknown-primary", "mucosal", "uveal"]) expect(t.decide({ ...a, primary })).toEqual([GAP_CARD_ID]);
    for (const line of ["first", "later"]) expect(t.decide({ ...a, line })).toEqual([GAP_CARD_ID]);
    for (const stage of ["iii", "iv"]) {
      expect(t.decide({ ...a, stage })).toEqual([GAP_CARD_ID]);
      expect(t.decide({ ...a, stage, line: "first" })).toContain("opt-mel-first-nivo-ipi");
    }
  });

  it("separates first-line leiomyosarcoma, STRASS and later liposarcoma regimens", () => {
    const t = toolById("soft-tissue-sarcoma-decision")!;
    const a = { type: "lms", setting: "first", angiogenesis: "no", prior: "unknown", hla: "unknown", mage: "unknown" };
    expect(t.decide(a)).toEqual(["sts-doxorubicin", "sts-ifosfamide", "sts-lms-combination", "sts-geddis"]);
    expect(t.compiled!.status(a)["sts-lms-combination"].eligibility).toBe("applies");
    const lipo = { ...a, type: "lipo", setting: "retro" };
    expect(t.decide(lipo)).toEqual(["sts-surgery", "sts-radiotherapy"]);
    expect(metaFor(t)["sts-radiotherapy"].claims.map(c => c.id)).toContain("sts-strass-rfs");
    // One prior regimen alone does not meet the later-line trials' entry criteria.
    expect(t.decide({ ...lipo, setting: "after" })).toEqual([GAP_CARD_ID]);
    expect(t.decide({ ...lipo, setting: "later" })).toEqual(["sts-trabectedin", "sts-dacarbazine", "sts-eribulin"]);
    expect(t.decide({ ...a, setting: "after" })).toEqual(["sts-pazopanib"]);
    expect(t.decide({ ...a, setting: "after", angiogenesis: "yes" })).toEqual([GAP_CARD_ID]);
  });

  it("keeps afami-cel conditional until prior chemotherapy and both synovial sarcoma tests are confirmed", () => {
    const t = toolById("soft-tissue-sarcoma-decision")!;
    const a = { type: "synovial", setting: "after", angiogenesis: "no", prior: "yes", hla: "yes", mage: "positive" };
    const id = "sts-afami-cel";
    expect(t.decide(a)).toEqual(["sts-pazopanib", id]);
    expect(t.compiled!.status(a)[id].eligibility).toBe("applies");
    for (const [field, negative] of Object.entries({ prior: "no", hla: "no", mage: "negative" })) {
      expect(t.decide({ ...a, [field]: negative })).not.toContain(id);
      expect(t.compiled!.status({ ...a, [field]: "unknown" })[id]).toMatchObject({
        eligibility: "undetermined", dependsOn: [t.inputs.find(i => i.id === field)!.label],
      });
    }
    expect(t.decide({ ...a, type: "myxoid" })).not.toContain(id);
  });

  it("keeps C-POST, preoperative cemiplimab and advanced cSCC evidence distinct", () => {
    const t = toolById("cutaneous-scc-decision")!;
    const after = { setting: "after", risk: "high" };
    const adjuvant = "csccm-adjuvant-cemiplimab";
    expect(t.decide(after)).toEqual([adjuvant]);
    expect(t.compiled!.status(after)[adjuvant].eligibility).toBe("applies");
    expect(t.decide({ ...after, risk: "no" })).toEqual([GAP_CARD_ID]);
    const unsure = { ...after, risk: "unknown" };
    expect(t.decide(unsure)).toEqual([adjuvant]);
    expect(t.compiled!.status(unsure)[adjuvant].eligibility).toBe("undetermined");
    expect(t.decide({ setting: "before", risk: "unknown" })).toEqual(["csccm-neoadjuvant-cemiplimab"]);
    const pair = ["csccm-cemiplimab-advanced", "csccm-pembrolizumab-advanced"];
    for (const setting of ["local", "spread"]) expect(t.decide({ setting, risk: "unknown" })).toEqual(pair);
    expect(t.compiled!.incomparable).toContainEqual(pair);
    const meta = metaFor(t);
    expect(meta[adjuvant].claims.map(c => c.id)).toContain("csccm-cpost-dfs");
    expect(meta[pair[0]].claims.map(c => c.id)).toContain("csccm-emp-final-orr");
    expect(meta[pair[1]].claims.map(c => c.id)).toContain("csccm-kn629-rm-orr");
  });

  it("separates ADMEC-O and both JAVELIN Merkel 200 cohorts without ranking first-line antibodies", () => {
    const t = toolById("merkel-cell-decision")!;
    const first = { setting: "metastatic", prior: "none" };
    const pair = ["csccm-avelumab-first-line", "csccm-pembrolizumab-first-line"];
    expect(t.decide(first)).toEqual([...pair, "csccm-retifanlimab-first-line"]);
    expect(t.compiled!.incomparable).toContainEqual(pair);
    expect(t.decide({ ...first, setting: "local" })).toEqual([pair[1], "csccm-retifanlimab-first-line"]);
    expect(t.decide({ ...first, prior: "chemo" })).toEqual(["csccm-avelumab-after-chemotherapy"]);
    expect(t.decide({ setting: "resected", prior: "unknown" })).toEqual(["csccm-adjuvant-nivolumab-merkel"]);
    const meta = metaFor(t);
    expect(meta["csccm-adjuvant-nivolumab-merkel"].claims.map(c => c.id)).toContain("csccm-admec-dfs");
    expect(meta[pair[0]].claims.map(c => c.id)).toContain("csccm-jav-b-orr");
    expect(meta["csccm-avelumab-after-chemotherapy"].claims.map(c => c.id)).toContain("csccm-jav-a-orr");
  });

  it("separates first-line CML, ASCEMBL and the two separate T315I studies", () => {
    const t = toolById("cml-treatment-decision")!;
    const first = { setting: "first", mutation: "unknown", response: "unknown", monitoring: "unknown" };
    expect(t.decide(first)).toEqual(["cml-imatinib", "cml-dasatinib", "cml-nilotinib", "cml-bosutinib", "cml-asciminib-first"]);
    const later = { ...first, setting: "later", mutation: "neither" };
    expect(t.decide(later)).toEqual(["cml-asciminib-later", "cml-bosutinib-later", "cml-ponatinib-later"]);
    expect(t.decide({ ...later, setting: "second" })).toEqual([GAP_CARD_ID]);
    expect(t.decide({ ...later, mutation: "v299l" })).toEqual(["cml-ponatinib-later"]);
    expect(t.compiled!.status({ ...later, mutation: "unknown" })["cml-asciminib-later"].eligibility).toBe("undetermined");
    const pair = ["cml-ponatinib-t315i", "cml-asciminib-t315i-option"];
    for (const setting of ["second", "later"]) expect(t.decide({ ...later, setting, mutation: "t315i" })).toEqual(pair);
    expect(t.compiled!.incomparable).toContainEqual(pair);
    const meta = metaFor(t);
    expect(meta["cml-asciminib-first"].claims.map(c => c.id)).toContain("cml-asc4first-mmr");
    expect(meta["cml-asciminib-later"].claims.map(c => c.id)).toContain("cml-ascembl-96w");
    expect(meta[pair[0]].claims.map(c => c.id)).toContain("cml-optic-t315i");
    expect(meta[pair[1]].claims.map(c => c.id)).toContain("cml-asciminib-t315i");
  });

  it("requires monitoring for both EURO-SKI and STIM1 withdrawal histories", () => {
    const t = toolById("cml-treatment-decision")!;
    const stop = { setting: "stop", mutation: "unknown", response: "insufficient", monitoring: "yes" };
    expect(t.decide(stop)).toEqual([GAP_CARD_ID]);
    for (const [response, card] of [["euro", "cml-tfr"], ["stim", "cml-tfr-imatinib"]]) {
      const a = { ...stop, response };
      expect(t.decide(a)).toEqual([card]);
      expect(t.compiled!.status(a)[card].eligibility).toBe("applies");
      expect(t.decide({ ...a, monitoring: "no" })).toEqual([GAP_CARD_ID]);
      expect(t.compiled!.status({ ...a, monitoring: "unknown" })[card].eligibility).toBe("undetermined");
    }
  });

  it("uses the presenting NPC stage for GEM2012 and CONTINUUM and the completed regimen for DIPPER", () => {
    const t = toolById("nasopharyngeal-carcinoma-decision")!;
    const local = { setting: "local", stage: "high", prior: "unknown", checkpoint: "none" };
    const induction = ["npc-cisplatin-radiotherapy", "npc-gp-induction"];
    expect(t.decide(local)).toEqual([...induction, "npc-sintilimab-curative"]);
    expect(t.decide({ ...local, stage: "t3n1" })).toEqual(induction);
    expect(t.decide({ ...local, stage: "other" })).toEqual(["npc-cisplatin-radiotherapy"]);
    const after = { ...local, setting: "after" };
    const card = "npc-camrelizumab-adjuvant";
    expect(t.decide(after)).toEqual([card]);
    expect(t.compiled!.status(after)[card].eligibility).toBe("applies");
    expect(t.compiled!.status({ ...after, setting: "after-unknown" })[card].eligibility).toBe("undetermined");
    expect(t.decide({ ...after, stage: "t3n1" })).toEqual([GAP_CARD_ID]);
    expect(t.decide({ ...after, setting: "other" })).toEqual([GAP_CARD_ID]);
    const meta = metaFor(t);
    expect(meta["npc-gp-induction"].claims.map(c => c.id)).toContain("npc-gem2012-rfs-hr");
    expect(meta["npc-sintilimab-curative"].claims.map(c => c.id)).toContain("npc-cont-efs-hr");
    expect(meta[card].claims.map(c => c.id)).toContain("npc-dipper-efs-hr");
  });

  it("separates JUPITER-02, CAPTAIN-1st and RATIONALE-309 from KEYNOTE-122 and POLARIS-02 after platinum", () => {
    const t = toolById("nasopharyngeal-carcinoma-decision")!;
    const first = { setting: "spread", stage: "unknown", prior: "none", checkpoint: "none" };
    expect(t.decide(first)).toEqual(["npc-gp-first-line", "npc-toripalimab-gp", "npc-camrelizumab-gp", "npc-tislelizumab-gp"]);
    expect(t.decide({ ...first, checkpoint: "given" })).toEqual(["npc-gp-first-line"]);
    const later = { ...first, prior: "platinum" };
    expect(t.decide(later)).toEqual(["npc-pembrolizumab-later", "npc-toripalimab-later"]);
    expect(t.decide({ ...later, checkpoint: "given" })).toEqual([GAP_CARD_ID]);
    expect(t.compiled!.status({ ...later, checkpoint: "unknown" })["npc-toripalimab-later"].eligibility).toBe("undetermined");
    const meta = metaFor(t);
    for (const [card, claim] of [
      ["npc-toripalimab-gp", "npc-jup-os-hr"], ["npc-camrelizumab-gp", "npc-cap-os-hr"], ["npc-tislelizumab-gp", "npc-r309-pfs-hr"],
      ["npc-pembrolizumab-later", "npc-kn122-os-hr"], ["npc-toripalimab-later", "npc-polaris-orr"],
    ]) expect(meta[card].claims.map(c => c.id), card).toContain(claim);
  });

  it("keeps ANCHOR separate from invasive anal cancer and checks prior PD-1 therapy and extent at relapse", () => {
    const t = toolById("anal-scc-decision")!;
    const first = { setting: "metastatic", line: "first", ecog: "0-1", checkpoint: "none", anchor: "yes" };
    const hsil = { ...first, setting: "hsil" };
    expect(t.decide(hsil)).toEqual(["anal-scc-treat-hsil"]);
    expect(t.decide({ ...hsil, anchor: "no" })).toEqual([GAP_CARD_ID]);
    expect(t.decide({ ...first, setting: "local" })).toEqual(["anal-scc-mitomycin-crt", "anal-scc-cisplatin-crt", "anal-scc-rt-alone"]);
    const chemo = ["anal-scc-carboplatin-paclitaxel", "anal-scc-cisplatin-fu"];
    expect(t.decide(first)).toEqual(["anal-scc-retifanlimab-cp", ...chemo]);
    expect(t.decide({ ...first, ecog: "2" })).toEqual(chemo);
    expect(t.decide({ ...first, checkpoint: "given" })).toEqual(chemo);
    const later = { ...first, line: "later" };
    expect(t.decide(later)).toEqual(["anal-scc-nivolumab", "anal-scc-pembrolizumab"]);
    expect(t.decide({ ...later, setting: "recurrent" })).toEqual(["anal-scc-pembrolizumab"]);
    expect(t.decide({ ...later, setting: "operable" })).toEqual([GAP_CARD_ID]);
    expect(t.decide({ ...later, checkpoint: "given" })).toEqual([GAP_CARD_ID]);
    expect(t.compiled!.status({ ...later, checkpoint: "unknown" })["anal-scc-nivolumab"].eligibility).toBe("undetermined");
  });

  it("excludes GCNIS and separates testicular histology, IGCCCG risk, marker decline and relapse", () => {
    const t = toolById("testicular-gct-decision")!;
    const sem = { type: "seminoma", setting: "one", invasion: "yes", nodes: "small", risk: "good", markers: "slow", bleomycin: "yes" };
    const non = { ...sem, type: "non-seminoma" };
    expect(t.decide({ ...sem, type: "gcnis" })).toEqual([GAP_CARD_ID]);
    expect(t.decide(sem)).toEqual(["tgct-surveillance-seminoma", "tgct-carboplatin-seminoma", "tgct-radiotherapy-seminoma"]);
    expect(t.decide(non)).toEqual(["tgct-surveillance-non-seminoma", "tgct-bep-one-cycle"]);
    expect(t.decide({ ...non, invasion: "no" })).toEqual(["tgct-surveillance-non-seminoma"]);
    expect(t.decide({ ...sem, setting: "two" })).toEqual(["tgct-rplnd-seminoma", "tgct-carboplatin-node-radiotherapy"]);
    expect(t.decide({ ...sem, setting: "two", nodes: "larger" })).toEqual(["tgct-carboplatin-node-radiotherapy"]);
    const met = { ...non, setting: "metastatic" };
    expect(t.decide(met)).toEqual(["tgct-bep-three-cycles", "tgct-ep-four-cycles"]);
    expect(t.decide({ ...met, bleomycin: "no" })).toEqual(["tgct-ep-four-cycles"]);
    expect(t.decide({ ...met, risk: "intermediate" })).toEqual(["tgct-bep-four-cycles"]);
    const poor = { ...met, risk: "poor" };
    expect(t.decide({ ...poor, type: "seminoma" })).toEqual([GAP_CARD_ID]);
    expect(t.decide(poor)).toEqual(["tgct-bep-four-cycles", "tgct-dose-dense"]);
    expect(t.decide({ ...poor, markers: "expected" })).toEqual(["tgct-bep-four-cycles"]);
    expect(t.compiled!.status({ ...poor, markers: "unknown" })["tgct-dose-dense"].eligibility).toBe("undetermined");
    expect(t.decide({ ...non, setting: "relapse" })).toEqual(["tgct-tip-second-line"]);
    expect(t.decide({ ...non, setting: "incomplete" })).toEqual([GAP_CARD_ID]);
  });

  it("keeps osteosarcoma and Ewing sarcoma options apart, by setting and by the CABONE and REGOBONE age and fitness limits", () => {
    const t = toolById("bone-sarcoma-decision")!;
    const model = modelOf(t)!;
    const of = (cancer: string) => new Set(model.options.filter((o) => optionSituations(o).every((b) => b.cancer === cancer)).map((o) => o.id));
    const osteo = of("osteosarcoma"), ewing = of("ewing-sarcoma");
    expect(osteo.size + ewing.size).toBe(model.options.length);
    for (const a of enumerateAnswers(t)) {
      const ids = t.decide(a);
      if (a.type === "osteosarcoma") expect(ids.filter((id) => ewing.has(id)), JSON.stringify(a)).toEqual([]);
      if (a.type === "ewing") expect(ids.filter((id) => osteo.has(id)), JSON.stringify(a)).toEqual([]);
    }
    const id = (key: string) => `bone-sarcoma-${key}`;
    const post = { type: "osteosarcoma", setting: "after-surgery", response: "poor", mifamurtide: "yes", age: "adult", ecog: "0-1" };
    expect(t.decide(post)).toEqual([id("map-poor"), id("mapie"), id("mtp")]);
    expect(t.decide({ ...post, response: "good", mifamurtide: "no" })).toEqual([id("map-good")]);
    expect(t.decide({ ...post, setting: "new-local" })).toEqual([GAP_CARD_ID]);
    const ew = { ...post, type: "ewing", setting: "new-local", response: "unknown", mifamurtide: "unknown" };
    expect(t.decide(ew)).toEqual([id("vdc-ie"), id("three-week"), id("vide")]);
    expect(t.decide({ ...ew, setting: "new-metastatic" })).toEqual([id("vide"), id("metastatic-vdc-ie")]);
    expect(t.decide({ ...ew, setting: "high-risk" })).toEqual([id("bumel")]);
    expect(t.decide({ ...ew, setting: "lung-only" })).toEqual([id("vai-lung")]);
    expect(t.decide({ ...ew, setting: "after-surgery" })).toEqual([GAP_CARD_ID]);
    const progressive = { ...post, setting: "progressive", response: "unknown", mifamurtide: "unknown" };
    expect(t.decide(progressive)).toEqual([id("regorafenib"), id("cabo-osteo")]);
    expect(t.decide({ ...progressive, age: "12-to-17" })).toEqual([id("cabo-osteo")]);
    expect(t.decide({ ...progressive, age: "under-12" })).toEqual([GAP_CARD_ID]);
    expect(t.decide({ ...progressive, ecog: "2" })).toEqual([GAP_CARD_ID]);
    expect(t.decide({ ...progressive, type: "ewing" })).toEqual([id("cabo-ewing")]);
    // Without a diagnosis, the three progressive-disease options all wait on it.
    const unknown = { ...progressive, type: "unknown" };
    expect(t.decide(unknown)).toEqual([id("regorafenib"), id("cabo-osteo"), id("cabo-ewing")]);
    for (const key of ["regorafenib", "cabo-osteo", "cabo-ewing"]) {
      expect(t.compiled!.status(unknown)[id(key)], key).toEqual({ eligibility: "undetermined", dependsOn: ["What does the pathology report say?"] });
    }
  });

  it("separates grade 2 INDIGO from RTOG 9802, and grade 3 CATNON from RTOG 9402 and EORTC 26951, by IDH-mutant tumour type", () => {
    const t = toolById("idh-mutant-glioma-decision")!;
    const id = (key: string) => `idhg-${key}`;
    const cited = (key: string) => t.cards.find((c) => c.id === id(key))!.quotes.map((q) => q.source.url.match(/\/((?:PMC)?\d+)\/$/)![1]);
    const INDIGO = ["37272516", "41175888", "PMC11445763"], RTOG_9802 = ["27050206", "32706640"], CATNON = ["28801186", "34000245", "PMC8191233"], CODELETED = ["35731991", "23071247", "23071237"];
    const wait = { type: "astrocytoma", grade: "2", prior: "surgery", remaining: "yes", need: "wait", risk: "unknown" };
    expect(t.decide(wait)).toEqual([id("vorasidenib-astrocytoma"), id("surveillance-astrocytoma")]);
    expect(t.decide({ ...wait, type: "oligodendroglioma" })).toEqual([id("vorasidenib-oligodendroglioma"), id("surveillance-oligodendroglioma")]);
    expect(t.decide({ ...wait, remaining: "no" })).toEqual([GAP_CARD_ID]);
    const now = { ...wait, need: "now", risk: "high" };
    expect(t.decide(now)).toEqual([id("rt-pcv-astrocytoma"), id("rt-alone-astrocytoma"), id("tmz-alone-astrocytoma")]);
    expect(t.decide({ ...now, type: "oligodendroglioma" })).toEqual([id("rt-pcv-oligodendroglioma"), id("rt-alone-oligodendroglioma"), id("tmz-alone-oligodendroglioma")]);
    expect(t.decide({ ...now, risk: "lower" })).toEqual([GAP_CARD_ID]);
    const g3 = { ...wait, grade: "3" };
    expect(t.decide(g3)).toEqual([id("rt-adjuvant-tmz-grade3-astrocytoma"), id("rt-alone-grade3-astrocytoma")]);
    expect(t.decide({ ...g3, type: "oligodendroglioma" })).toEqual([id("rt-pcv-grade3-oligodendroglioma"), id("rt-alone-grade3-oligodendroglioma"), id("tmz-alone-grade3-oligodendroglioma")]);
    expect(t.decide({ ...g3, grade: "4" })).toEqual([GAP_CARD_ID]);
    expect(t.decide({ ...g3, prior: "treated" })).toEqual([GAP_CARD_ID]);
    // Each card quotes its own trial: INDIGO at grade 2 when treatment can wait, RTOG 9802 when it cannot, CATNON for
    // grade 3 astrocytoma, and the long-term RTOG 9402 and EORTC 26951 results for grade 3 oligodendroglioma.
    for (const key of ["vorasidenib-astrocytoma", "vorasidenib-oligodendroglioma"]) expect(cited(key).every((p) => INDIGO.includes(p)), key).toBe(true);
    for (const key of ["rt-pcv-astrocytoma", "rt-pcv-oligodendroglioma"]) expect(cited(key).every((p) => RTOG_9802.includes(p)), key).toBe(true);
    expect(cited("rt-adjuvant-tmz-grade3-astrocytoma").every((p) => CATNON.includes(p))).toBe(true);
    expect(cited("rt-pcv-grade3-oligodendroglioma").every((p) => CODELETED.includes(p))).toBe(true);
    for (const key of ["vorasidenib-astrocytoma", "rt-pcv-astrocytoma", "rt-adjuvant-tmz-grade3-astrocytoma", "rt-pcv-grade3-oligodendroglioma"]) expect(cited(key).length, key).toBeGreaterThan(0);
  });

  it("separates monitoring, MYD88 groups and prior BTK inhibition in Waldenström disease", () => {
    const t = toolById("waldenstrom-treatment-decision")!;
    const a = { setting: "before-btk", myd88: "l265p", ecog: "2" };
    expect(t.decide({ ...a, setting: "monitoring" })).toEqual(["wm-watchful-waiting"]);
    expect(t.decide(a)).toEqual(["wm-zanubrutinib", "wm-ibrutinib"]);
    expect(t.decide({ ...a, myd88: "wild" })).toEqual(["wm-zanubrutinib-wild"]);
    expect(t.compiled!.status({ ...a, myd88: "unknown" })["wm-zanubrutinib-wild"].eligibility).toBe("undetermined");
    expect(t.decide({ ...a, setting: "after-btk" })).toEqual(["wm-pirtobrutinib", "wm-venetoclax"]);
  });

  it("separates eye treatment, HLA type and the limits of liver perfusion", () => {
    const t = toolById("uveal-melanoma-decision")!;
    const a = { setting: "spread", size: "medium", prior: "first", hla: "positive", spread: "liver", amount: "half", ecog: "0-1" };
    expect(t.decide({ ...a, setting: "local" })).toEqual(["um-plaque-brachytherapy", "um-enucleation"]);
    expect(t.decide(a)).toContain("um-isolated-perfusion");
    expect(t.decide({ ...a, spread: "mainly" })).not.toContain("um-isolated-perfusion");
    expect(t.decide({ ...a, amount: "more" })).toEqual(["um-tebentafusp", "um-investigators-choice"]);
    expect(t.decide({ ...a, amount: "more", hla: "negative" })).toEqual(["um-nivolumab-ipilimumab"]);
    expect(t.compiled!.status({ ...a, hla: "unknown" })["um-tebentafusp"].eligibility).toBe("undetermined");
  });

  it("keeps skin lymphoma separate from systemic disease and checks earlier radiation alone by subtype", () => {
    const t = toolById("t-cell-lymphoma-decision")!;
    const a = { type: "skin-alcl", setting: "radiation", age: "18-60", cd30: "positive", transplant: "yes", stage: "ib-iva", bexarotene: "no", ecog: "0-1" };
    const skin = ["tcl-bv-skin", "tcl-skin-choice"];
    expect(t.decide(a)).toEqual(skin);
    expect(t.decide({ ...a, type: "mf" })).toEqual([GAP_CARD_ID]);
    expect(t.decide({ ...a, type: "sezary", setting: "one" })).toEqual(["tcl-mogamulizumab", "tcl-vorinostat-control"]);
    expect(t.decide({ ...a, setting: "unknown" })).toEqual(skin);
    expect(decideClient(clientTool(t), { ...a, setting: "unknown" }).map(d => d.card.id)).toEqual(skin);
    expect(t.decide({ ...a, type: "tfh", setting: "unknown" })).not.toContain("tcl-bv-skin");
    expect(t.decide({ ...a, type: "tfh", setting: "consolidation" })).toEqual(["tcl-allo", "tcl-auto"]);
  });

  it("recognises overlapping adrenal risk groups and prior platinum exposure", () => {
    const t = toolById("adrenocortical-carcinoma-decision")!;
    const a = { setting: "surgery", margin: "clear", ki67: "low", stage: "i-ii", platinum: "no" };
    const lower = ["acc-surveillance-low-risk", "acc-mitotane-low-risk"];
    expect(t.decide(a)).toEqual(lower);
    expect(t.decide({ ...a, stage: "iii" })).toEqual([...lower, "acc-mitotane-high-risk"]);
    expect(t.decide({ ...a, margin: "positive" })).toEqual(["acc-mitotane-high-risk"]);
    expect(t.decide({ ...a, setting: "later" })).not.toContain("acc-avelumab");
    expect(t.decide({ ...a, setting: "later", platinum: "yes" })).toContain("acc-avelumab");
  });

  it("checks response, age and fitness independently for primary CNS lymphoma", () => {
    const t = toolById("pcnsl-treatment-decision")!;
    const a = { setting: "consolidation", age: "66-70", fitness: "transplant", ecog: "2", induction: "matrix", response: "response" };
    expect(t.decide(a)).toEqual(["pcnsl-asct", "pcnsl-r-devic", "pcnsl-wbrt"]);
    expect(t.decide({ ...a, response: "stable" })).toEqual(["pcnsl-other-asct", "pcnsl-wbrt"]);
    expect(t.decide({ ...a, ecog: "3-4" })).toEqual([GAP_CARD_ID]);
    expect(t.decide({ ...a, fitness: "methotrexate", setting: "first" })).toEqual(["pcnsl-mpva", "pcnsl-mtx-tmz"]);
    expect(t.decide({ ...a, setting: "relapse" })).toEqual(["pcnsl-ibrutinib"]);
  });

  it("separates Kaposi sarcoma after transplant from HIV-associated and classic disease", () => {
    const t = toolById("kaposi-sarcoma-decision")!;
    const a = { type: "transplant", graft: "kidney", stage: "t0", art: "starting", extent: "local", prior: "no" };
    expect(t.decide(a)).toEqual(["ks-immunosuppression-reduction", "ks-sirolimus-switch"]);
    expect(t.decide({ ...a, graft: "liver" })).toEqual(["ks-immunosuppression-reduction"]);
    expect(t.compiled!.status({ ...a, graft: "unknown" })["ks-sirolimus-switch"].eligibility).toBe("undetermined");
    expect(t.decide({ ...a, type: "hiv" })).toEqual(["ks-art-alone", "ks-art-immediate-etoposide"]);
    expect(t.decide({ ...a, type: "hiv", art: "persistent" })).toContain("ks-art-pld");
    expect(t.decide({ ...a, type: "classic" })).toEqual(["ks-local-therapy"]);
  });

  it("makes each option a card that quotes its cited results word for word", () => {
    for (const t of OPTION_TOOLS) {
      const model = modelOf(t)!;
      for (const o of model.options) {
        const card = t.cards.find((c) => c.id === o.id)!;
        expect(card.title).toBe(o.label);
        expect(card.quotes.length, o.id).toBeGreaterThan(0);
        const claims = [...o.argumentsFor, ...o.argumentsAgainst].map((a) => g.claims.get(a.claim)!);
        const verbatim = new Set(claims.flatMap((c) => c.evidence.flatMap((l) => (l.quote ? [l.quote.text] : l.result ? [g.results.get(l.result)?.result.source.text ?? ""] : []))));
        for (const q of card.quotes) {
          expect(q.text.trim().length, o.id).toBeGreaterThan(0);
          expect(verbatim.has(q.text), `${o.id}: ${q.text.slice(0, 60)}`).toBe(true);
          expect(q.source.url).toMatch(/^https:\/\//);
        }
        for (const a of [...o.argumentsFor, ...o.argumentsAgainst]) expect(card.meaning).toContain(a.summary);
      }
      const gap = t.cards.find((c) => c.id === GAP_CARD_ID);
      if (gap) { expect(gap.quotes).toEqual([]); expect(gap.tone).toBe("refer"); expect(t.compiled?.gapCard).toBe(GAP_CARD_ID); }
    }
  });

  it("never prints a number that the claims under a card do not carry", () => {
    for (const t of COMPILED_DECISION_TOOLS) {
      for (const card of t.cards) {
        // The options a card shows, of its home model: by its binding when compiled with card specs, else the option of its id.
        const model = decisionModels.find((m) => m.id === bindingModel(t.compiled!, card.id))!;
        const binding = t.compiled!.cards?.[card.id] as CompiledCardBinding | undefined;
        const os = (binding ? bindingOptions(binding) : [card.id]).flatMap((id) => model.options.filter((x) => x.id === id));
        const allowed = new Set<string>();
        const put = (n: number) => [String(n), n.toFixed(1), n.toFixed(2)].forEach((f) => allowed.add(f));
        const allow = (id: string) => {
          const c = g.claims.get(id)!;
          allowedNumbers(g, c).forEach((f) => allowed.add(f));
          statementNumbers(c.statement).forEach(put);
        };
        for (const id of binding?.claims ?? []) allow(id);
        for (const o of os) {
          for (const id of [...o.argumentsFor, ...o.argumentsAgainst].map((a) => a.claim).concat(o.uncertainties)) allow(id);
          // The bands that define who the option is for ("PD-L1 of at least 50%") are its own eligibility values.
          for (const b of optionSituations(o)) for (const v of Object.values(b).flat()) for (const m of String(v).matchAll(/\d+/g)) put(Number(m[0]));
        }
        if (!os.length) statementNumbers(model.title).forEach(put);
        for (const q of card.quotes) statementNumbers(q.text).forEach(put);
        // A rate a card restates on another base ("5 in 100" for NG101's "50 women per 1,000", or "86 of 100" for
        // "86%") is the quoted rate: its base is a unit, and its count is allowed only where the ratio matches a quote.
        const num = (s: string) => Number(s.replace(/,/g, ""));
        const rates = card.quotes.flatMap((q) => [
          ...[...q.text.matchAll(/(\d[\d,]*)\s+(?:[a-z]+\s+){0,2}(?:per|in)\s+(\d[\d,]*)/g)].map((m) => num(m[1]) / num(m[2])),
          ...[...q.text.matchAll(/(\d+(?:\.\d+)?)%/g)].map((m) => Number(m[1]) / 100),
        ]);
        for (const m of `${card.title} ${card.meaning}`.matchAll(/(\d[\d,]*)\s+(?:in|of)\s+(\d[\d,]*)/g))
          if (rates.some((r) => Math.abs(r - num(m[1]) / num(m[2])) < 1e-9)) { put(num(m[1])); put(num(m[2])); }
        const printed = statementNumbers(`${card.title} ${card.meaning}`);
        expect(printed.filter((n) => !allowed.has(String(n))), `${t.id}#${card.id}`).toEqual([]);
      }
    }
  });

  // One test per aid: each walks up to EXHAUSTIVE_LIMIT combinations against the engine, and each keeps its own guard.
  for (const t of OPTION_TOOLS) it(`shows an option exactly when evaluateDecision does not rule it out and its prerequisites can be met: ${t.id}`, () => {
    const model = modelOf(t)!;
    const config = compiledToolConfig(t.id)!;
    const reached = new Set<string>();
    for (const a of answersOf(t)) {
      const ids = t.decide(a);
      const status = t.compiled!.status(a);
      expect(ids.length, `${t.id}: ${JSON.stringify(a)}`).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
      ids.forEach((id) => reached.add(id));
      if (ids[0] === GAP_CARD_ID) expect(ids).toEqual([GAP_CARD_ID]);
      const patient = patientFor(model, config, a);
      const prior = priorDrugsFor(config.questions, a);
      const evaluated = new Map(evaluateDecision(g, model, patient).map((e) => [e.id, e]));
      const historyUnknown = config.questions.some((q) => q.options.find((x) => x.value === a[q.id])?.priorUnknown);
      for (const o of model.options) {
        const e = evaluated.get(o.id)!;
        const met = priorsMet(o, prior);
        if (e.eligibility === "ineligible") expect(ids, o.id).not.toContain(o.id);
        else if (met) {
          expect(ids, `${o.id} ${JSON.stringify(a)}`).toContain(o.id);
          expect(status[o.id].eligibility).toBe(e.eligibility);
        } else if (!historyUnknown) expect(ids, o.id).not.toContain(o.id);
        if (ids.includes(o.id) && !met) expect(status[o.id].eligibility).toBe("undetermined");
      }
      // Applying options come before those that may apply.
      const firstMaybe = ids.findIndex((id) => status[id].eligibility === "undetermined");
      if (firstMaybe >= 0) expect(ids.slice(firstMaybe).every((id) => status[id].eligibility === "undetermined")).toBe(true);
    }
    expect(t.cards.map((c) => c.id).filter((id) => !reached.has(id)), `${t.id}: unreachable`).toEqual([]);
  }, 120_000);

  it("reads prerequisites as validatePlan does", () => {
    for (const t of OPTION_TOOLS) {
      const model = modelOf(t)!;
      const config = compiledToolConfig(t.id)!;
      for (const a of answersOf(t).filter((_, i) => i % 7 === 0)) {
        const status = t.compiled!.status(a);
        const patient = patientFor(model, config, a);
        const prior = priorDrugsFor(config.questions, a);
        for (const id of t.decide(a)) {
          if (status[id]?.eligibility !== "applies") continue;
          const issues = validatePlan(g, model, patient, [id], prior).issues.filter((x) => x.option === id && x.kind === "requires-prior");
          expect(issues, `${id} ${JSON.stringify(a)}`).toEqual([]);
        }
      }
    }
  }, 120_000);
});

describe("decision compiler v2: large answer spaces, incomparable pairs, the narrowed cancer, lineage", () => {
  it("proves every card reachable by a witness that decide confirms, and agrees with enumeration on the gap card", () => {
    for (const t of COMPILED_DECISION_TOOLS) {
      const c = t.compiled!;
      expect(c.space, t.id).toBe(answerSpace(t));
      expect(Object.keys(c.witnesses).sort(), t.id).toEqual(t.cards.map((x) => x.id).sort());
      for (const [card, a] of Object.entries(c.witnesses)) {
        expect(t.inputs.every((i) => i.options.some((o) => o.value === a[i.id])), `${t.id}#${card}`).toBe(true);
        if (card === GAP_CARD_ID) expect(t.decide(a), t.id).toEqual([GAP_CARD_ID]);
        else expect(t.decide(a), `${t.id}#${card}`).toContain(card);
      }
      // Below the limit the compiler enumerates; the gap card is there exactly when some combination reaches it.
      if (c.space <= EXHAUSTIVE_LIMIT) expect(Boolean(c.gapCard), t.id).toBe(enumerateAnswers(t).some((a) => t.decide(a)[0] === GAP_CARD_ID));
    }
  }, 120_000);

  it("compiles a model asked one dimension at a time, beyond what can be enumerated, by search alone", () => {
    // Every distinguishing dimension of the radiotherapy model as its own question, each value an answer, plus "not
    // known": millions of combinations. The compile must still prove each card reachable, and the browser's program
    // must still agree with decide, checked on a stride and on the witnesses.
    const model = decisionModels.find((m) => m.id === "breast-radiotherapy-decision")!;
    const dims = distinguishingDimensions(model);
    expect(dims.length).toBeGreaterThanOrEqual(6);
    const questions: CompiledQuestion[] = dims.map((d) => ({
      id: d, label: `Dimension ${d}`, icon: "question",
      options: [...(DIMENSIONS[d] as readonly string[]).map((v) => ({ value: v, label: v, set: { [d]: [v] } })), { value: "unknown", label: "Not known" }],
    }));
    const config: CompileConfig = { ...compiledToolConfig("breast-radiotherapy-decision")!, questions, unasked: [] };
    const started = Date.now();
    const t = compileDecisionModelToTool(g, model, config);
    expect(Date.now() - started).toBeLessThan(30_000);
    const space = answerSpace(t);
    expect(space).toBeGreaterThan(1_000_000);
    expect(() => enumerateAnswers(t)).toThrow(/sample them with answerAt/);
    expect(Object.keys(t.compiled!.witnesses).sort()).toEqual(t.cards.map((c) => c.id).sort());
    for (const [card, a] of Object.entries(t.compiled!.witnesses)) expect(t.decide(a), card).toEqual(card === GAP_CARD_ID ? [GAP_CARD_ID] : expect.arrayContaining([card]));
    const ct = clientTool(t);
    for (const a of answersOf(t)) {
      const status = t.compiled!.status(a);
      expect(decideClient(ct, a).map((d) => [d.card.id, d.status.eligibility, d.status.dependsOn]), JSON.stringify(a))
        .toEqual(t.decide(a).map((id) => [id, status[id].eligibility, status[id].dependsOn]));
    }
  }, 120_000);

  it("refuses a question that leaves an option unreachable, or narrows the cancer outside the model", () => {
    const model = decisionModels.find((m) => m.id === "melanoma-io-decision")!;
    const base = compiledToolConfig("melanoma-io-decision")!;
    const noFirstLine: CompileConfig = { ...base, questions: base.questions.map((q) => (q.id === "line" ? { ...q, options: q.options.filter((o) => o.value === "later") .concat([{ value: "x", label: "Later again", set: { phase: ["metastatic-later-line"] } }]) } : q)) };
    expect(() => compileDecisionModelToTool(g, model, noFirstLine)).toThrow(/no combination of answers shows option/);
    const wrongCancer: CompileConfig = { ...base, questions: base.questions.map((q, i) => (i === 0 ? { ...q, options: q.options.map((o, k) => (k === 0 ? { ...o, cancer: "rcc" } : o)) } : q)) };
    expect(() => compileDecisionModelToTool(g, model, wrongCancer)).toThrow(/not melanoma or a cancer within it/);
  });

  it("narrows the cancer by an answer: bladder options show only for muscle-invasive bladder cancer", () => {
    const t = toolById("urothelial-treatment-decision")!;
    const model = modelOf(t)!;
    const config = compiledToolConfig(t.id)!;
    const mibc = new Set(model.options.filter((o) => optionSituations(o).every((b) => b.cancer === "muscle-invasive-bladder-cancer")).map((o) => o.id));
    expect(mibc.size).toBeGreaterThan(0);
    for (const a of enumerateAnswers(t)) {
      const cancer = patientFor(model, config, a).cancer;
      for (const id of t.decide(a)) if (mibc.has(id)) expect(cancer, `${id} ${JSON.stringify(a)}`).toBe("muscle-invasive-bladder-cancer");
    }
  }, 120_000);

  it("lists as incomparable only alternatives that no claim compares head to head, for any answers", () => {
    let pairs = 0;
    for (const t of OPTION_TOOLS) {
      const model = modelOf(t)!;
      const config = compiledToolConfig(t.id)!;
      const listed = t.compiled!.incomparable;
      expect(listed).toEqual(incomparablePairs(g, model));
      pairs += listed.length;
      const ids = new Set(model.options.map((o) => o.id));
      for (const [a, b] of listed) { expect(ids.has(a) && ids.has(b) && a !== b, `${t.id}: ${a} ${b}`).toBe(true); }
      // Narrower readers never gain a head-to-head claim for a listed pair: check on each witness.
      for (const a of Object.values(t.compiled!.witnesses)) {
        const h2h = compareOptions(g, model, patientFor(model, config, a)).pairs.filter((p) => p.relation === "head-to-head");
        for (const [x, y] of listed) expect(h2h.some((p) => (p.a === x && p.b === y) || (p.a === y && p.b === x)), `${t.id}: ${x} vs ${y}`).toBe(false);
      }
      // The view names a pair only when both cards apply, in the order the cards are shown.
      const ct = clientTool(t);
      expect(ct.compiled!.incomparable).toEqual(listed);
      for (const a of answersOf(t).filter((_, i) => i % 11 === 0)) {
        const decided = decideClient(ct, a);
        const applying = decided.filter((d) => d.status.eligibility === "applies").map((d) => d.card.id);
        for (const [x, y] of incomparableShown(ct, decided)) {
          expect(applying.indexOf(x.id)).toBeLessThan(applying.indexOf(y.id));
          expect(listed.some(([p, q]) => (p === x.id && q === y.id) || (p === y.id && q === x.id))).toBe(true);
        }
      }
    }
    expect(pairs).toBeGreaterThan(50);
    for (const t of CLASSIC_DECISION_TOOLS) expect(clientTool(t).compiled).toBeUndefined();
  }, 120_000);

  it("links every traced card of a compiled aid to its decision model in the argument graph explorer", () => {
    for (const t of COMPILED_DECISION_TOOLS) {
      const meta = metaFor(t);
      for (const m of Object.values(meta)) {
        // A card links to its options' home model: the primary, or the one its binding names (G4).
        if (m.claims.length) expect(m.lineage, `${t.id}#${m.card}`).toBe(`/reasoning/?decision=${bindingModel(t.compiled!, m.card)}`);
        else expect(m.lineage).toBeUndefined();
      }
    }
    expect(lineageHref("rcc-treatment-decision")).toBe("/reasoning/?decision=rcc-treatment-decision");
    for (const t of CLASSIC_DECISION_TOOLS) for (const m of Object.values(metaFor(t))) expect(m.lineage).toBeUndefined();
  });
});

describe("decision compiler: what reaches the browser", () => {
  it("sends each aid as JSON whose program or table gives the same cards as decide, on every combination", () => {
    for (const t of DECISION_TOOLS) {
      const ct = clientTool(t);
      expect(JSON.parse(JSON.stringify(ct)), t.id).toEqual(ct);
      expect(ct.logic.kind).toBe(t.compiled ? "program" : "table");
      expect(JSON.stringify(ct.logic).length, `${t.id}: decision logic`).toBeLessThan(8 * 1024);
      for (const a of t.compiled ? answersOf(t) : enumerateAnswers(t)) {
        const status = t.compiled?.status(a);
        const server = t.decide(a).map((id) => [id, status?.[id]?.eligibility ?? "applies", status?.[id]?.dependsOn ?? []]);
        const browser = decideClient(ct, a).map((d) => [d.card.id, d.status.eligibility, d.status.dependsOn]);
        expect(browser, `${t.id}: ${JSON.stringify(a)}`).toEqual(server);
      }
    }
  }, 120_000);

  it("keeps the registry and the graph out of the interactive view", () => {
    for (const f of ["src/components/DecisionToolView.tsx", "src/components/CardEvidenceProvenance.tsx", "src/lib/decision-tool-core.ts"]) {
      const src = readFileSync(f, "utf8");
      const imports = [...src.matchAll(/^\s*import\s+(?!type\b)[^;]*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]);
      expect(imports.filter((i) => /decision-tools$|data\/reasoning|lib\/graph|paper-results|reasoning\//.test(i)), f).toEqual([]);
    }
  });
});
